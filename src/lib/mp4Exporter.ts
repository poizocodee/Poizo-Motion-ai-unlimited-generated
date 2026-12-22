import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { compileMotionScene, detectCodeMode, loadAssetsAsImages, type CompiledScene } from './sceneCompiler';
import { renderEditableLayers } from './layerRenderer';
import { renderMixedAudioBuffer } from './audioSynth';
import type {
  AudioTrackState,
  EditableLayer,
  ExportProgress,
  ExportResult,
  MotionScene,
  RenderMode,
  UploadedAsset,
} from '../types/studio';

interface ExportOptions {
  code: string;
  mode: RenderMode;
  scenes?: MotionScene[];
  width: number;
  height: number;
  fps: number;
  duration: number;
  title: string;
  audioState: AudioTrackState;
  assets?: UploadedAsset[];
  layers?: EditableLayer[];
  onProgress: (progress: ExportProgress) => void;
  signal?: AbortSignal;
}

function sanitizeFilename(title: string, ext: string): string {
  const clean = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${clean || 'gerak-studio'}.${ext}`;
}

async function pickSupportedVideoConfig(
  width: number,
  height: number,
  fps: number,
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null;

  const bitrate = width >= 1920 || height >= 1920 ? 8_000_000 : 5_000_000;
  const candidates = [
    'avc1.64002a',
    'avc1.4d002a',
    'avc1.4d0028',
    'avc1.420028',
    'avc1.42001f',
  ];

  for (const codec of candidates) {
    try {
      const cfg: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
        hardwareAcceleration: 'prefer-hardware',
        latencyMode: 'quality',
      };
      const support = await VideoEncoder.isConfigSupported(cfg);
      if (support.supported) return cfg;

      const softCfg: VideoEncoderConfig = {
        ...cfg,
        hardwareAcceleration: 'prefer-software',
      };
      const softSupport = await VideoEncoder.isConfigSupported(softCfg);
      if (softSupport.supported) return softCfg;
    } catch {
      // Try next profile
    }
  }
  return null;
}

async function pickSupportedAudioConfig(sampleRate: number, channels: number): Promise<AudioEncoderConfig | null> {
  if (typeof AudioEncoder === 'undefined') return null;
  try {
    const cfg: AudioEncoderConfig = {
      codec: 'mp4a.40.2',
      sampleRate,
      numberOfChannels: channels,
      bitrate: 128_000,
    };
    const res = await AudioEncoder.isConfigSupported(cfg);
    return res.supported ? cfg : null;
  } catch {
    return null;
  }
}

async function encodeAudioBufferToAac(audioEncoder: AudioEncoder, buffer: AudioBuffer) {
  const sampleRate = buffer.sampleRate;
  const channels = Math.min(2, buffer.numberOfChannels);
  const totalFrames = buffer.length;
  const chunkSize = 1024;
  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : ch0;

  for (let offset = 0; offset < totalFrames; offset += chunkSize) {
    const count = Math.min(chunkSize, totalFrames - offset);
    const data = new Float32Array(count * channels);
    data.set(ch0.subarray(offset, offset + count), 0);
    if (channels === 2) {
      data.set(ch1.subarray(offset, offset + count), count);
    }

    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate,
      numberOfFrames: count,
      numberOfChannels: channels,
      timestamp: Math.round((offset / sampleRate) * 1_000_000),
      data,
    });
    audioEncoder.encode(audioData);
    audioData.close();
  }
}

function normalizeScenesForExport(options: ExportOptions): MotionScene[] {
  const ready = (options.scenes ?? []).filter((s) => s.code && s.code.trim().length > 0);
  if (ready.length > 0) {
    return ready;
  }
  return [
    {
      id: 'single',
      title: options.title,
      startTime: 0,
      endTime: options.duration,
      mode: detectCodeMode(options.code, options.mode),
      code: options.code,
      layers: options.layers ?? [],
      narration: options.audioState.ttsText,
    },
  ];
}

function findSceneAtTime(scenes: MotionScene[], t: number): MotionScene {
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    if (t >= s.startTime && (t < s.endTime || i === scenes.length - 1)) {
      return s;
    }
  }
  return scenes[scenes.length - 1];
}

class MultiSceneExportRenderer {
  private scenes: MotionScene[];
  private width: number;
  private height: number;
  private images: Record<string, HTMLImageElement>;
  private activeId: string | null = null;
  private activeCompiled: CompiledScene | null = null;
  private activeCanvas: HTMLCanvasElement | null = null;

  constructor(
    scenes: MotionScene[],
    width: number,
    height: number,
    images: Record<string, HTMLImageElement>,
  ) {
    this.scenes = scenes;
    this.width = width;
    this.height = height;
    this.images = images;
  }

  renderAt(compCtx: CanvasRenderingContext2D, globalT: number) {
    const scene = findSceneAtTime(this.scenes, globalT);
    const sceneDur = Math.max(0.2, scene.endTime - scene.startTime);
    const localT = Math.max(0, Math.min(sceneDur, globalT - scene.startTime));

    if (this.activeId !== scene.id || !this.activeCompiled || !this.activeCanvas) {
      this.dispose();
      // Fresh canvas per scene so switching between Canvas 2D and Three.js WebGL never conflicts
      const nextCanvas = document.createElement('canvas');
      nextCanvas.width = this.width;
      nextCanvas.height = this.height;
      const mode = detectCodeMode(scene.code, scene.mode);
      if (mode === 'html') {
        throw new Error(`Babak "${scene.title}" memakai mode HTML. Minta AI mengonversi ke Canvas 2D atau Three.js agar bisa diekspor ke MP4.`);
      }
      this.activeCompiled = compileMotionScene({
        code: scene.code,
        mode,
        canvas: nextCanvas,
        width: this.width,
        height: this.height,
        duration: sceneDur,
        images: this.images,
      });
      this.activeCanvas = nextCanvas;
      this.activeId = scene.id;
    }

    this.activeCompiled.render(localT);
    compCtx.clearRect(0, 0, this.width, this.height);
    compCtx.drawImage(this.activeCanvas, 0, 0, this.width, this.height);

    if (scene.layers && scene.layers.length > 0) {
      renderEditableLayers(compCtx, localT, this.width, this.height, scene.layers, this.images, null, false);
    }

    // Subtle fade-in/fade-out transition at real chapter boundaries for smooth storytelling
    if (this.scenes.length > 1) {
      const fadeDur = Math.min(0.25, sceneDur * 0.12);
      let fadeAlpha = 0;
      if (localT < fadeDur && scene !== this.scenes[0]) {
        fadeAlpha = 1 - localT / fadeDur;
      } else if (sceneDur - localT < fadeDur && scene !== this.scenes[this.scenes.length - 1]) {
        fadeAlpha = 1 - (sceneDur - localT) / fadeDur;
      }
      if (fadeAlpha > 0.01) {
        compCtx.fillStyle = `rgba(9, 11, 16, ${Math.min(0.92, fadeAlpha)})`;
        compCtx.fillRect(0, 0, this.width, this.height);
      }
    }

    return scene;
  }

  dispose() {
    this.activeCompiled?.dispose();
    this.activeCompiled = null;
    this.activeCanvas = null;
    this.activeId = null;
  }
}

async function exportWithMediaRecorder(options: ExportOptions): Promise<ExportResult> {
  const { width, height, fps, duration, title, audioState, assets = [], onProgress, signal } = options;
  const exportScenes = normalizeScenesForExport(options);

  const compCanvas = document.createElement('canvas');
  compCanvas.width = width;
  compCanvas.height = height;
  const compCtx = compCanvas.getContext('2d', { alpha: false });
  if (!compCtx) throw new Error('Gagal membuat canvas komposit.');

  const images = await loadAssetsAsImages(assets);
  const renderer = new MultiSceneExportRenderer(exportScenes, width, height, images);

  const stream = compCanvas.captureStream(fps);
  let audioCtx: AudioContext | null = null;
  let audioSrc: AudioBufferSourceNode | null = null;

  onProgress({
    phase: 'audio',
    currentFrame: 0,
    totalFrames: Math.ceil(duration * fps),
    percent: 8,
    message: 'Menyiapkan trek suara & musik...',
  });

  const sceneCutTimes = options.scenes && options.scenes.length > 0 ? options.scenes.map((s) => s.startTime) : undefined;
  const mixedBuffer = await renderMixedAudioBuffer(audioState, duration, 48000, sceneCutTimes);
  if (mixedBuffer) {
    audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') await audioCtx.resume();
    const dest = audioCtx.createMediaStreamDestination();
    audioSrc = audioCtx.createBufferSource();
    audioSrc.buffer = mixedBuffer;
    audioSrc.connect(dest);
    dest.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
  }

  const mimeCandidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const chosenMime =
    mimeCandidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ||
    'video/webm';
  const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';

  const recorder = new MediaRecorder(stream, {
    mimeType: chosenMime,
    videoBitsPerSecond: 6_000_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stoppedPromise = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error('MediaRecorder mengalami kesalahan saat merekam.'));
  });

  const totalFrames = Math.ceil(duration * fps);
  renderer.renderAt(compCtx, 0);
  recorder.start(100);
  audioSrc?.start(0);

  const startTime = performance.now();
  await new Promise<void>((resolve, reject) => {
    const tick = () => {
      if (signal?.aborted) {
        recorder.stop();
        reject(new Error('Ekspor dibatalkan oleh pengguna.'));
        return;
      }
      const elapsed = (performance.now() - startTime) / 1000;
      const t = Math.min(duration, elapsed);
      const active = renderer.renderAt(compCtx, t);
      const curFrame = Math.min(totalFrames, Math.floor(t * fps));
      onProgress({
        phase: 'encoding',
        currentFrame: curFrame,
        totalFrames,
        percent: Math.round(10 + (t / duration) * 85),
        message: `Merekam "${active.title}" (${ext.toUpperCase()})...`,
        encoderUsed: `MediaRecorder (${chosenMime.split(';')[0]})`,
      });
      if (elapsed >= duration) {
        recorder.stop();
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  await stoppedPromise;
  audioSrc?.stop();
  await audioCtx?.close();
  renderer.dispose();

  const blob = new Blob(chunks, { type: chosenMime });
  const url = URL.createObjectURL(blob);
  const filename = sanitizeFilename(title, ext);

  onProgress({
    phase: 'done',
    currentFrame: totalFrames,
    totalFrames,
    percent: 100,
    message: `Video ${ext.toUpperCase()} siap diunduh.`,
    encoderUsed: `MediaRecorder (${ext.toUpperCase()})`,
    fileSizeBytes: blob.size,
  });

  return {
    blob,
    url,
    filename,
    encoderUsed: `MediaRecorder (${chosenMime.split(';')[0]})`,
    mimeType: chosenMime,
    sizeBytes: blob.size,
    durationSec: duration,
  };
}

export async function exportMotionToMp4(options: ExportOptions): Promise<ExportResult> {
  const { width, height, fps, duration, title, audioState, assets = [], onProgress, signal } = options;

  const encW = width % 2 === 0 ? width : width - 1;
  const encH = height % 2 === 0 ? height : height - 1;
  const totalFrames = Math.ceil(duration * fps);
  const exportScenes = normalizeScenesForExport(options);

  if (exportScenes.every((s) => detectCodeMode(s.code, s.mode) === 'html')) {
    throw new Error('Ekspor MP4 frame-akurat mendukung Canvas 2D dan Three.js 3D. Untuk kode HTML, minta AI mengonversi ke Canvas 2D.');
  }

  onProgress({
    phase: 'preparing',
    currentFrame: 0,
    totalFrames,
    percent: 2,
    message: 'Memeriksa akselerasi WebCodecs H.264...',
  });

  const videoConfig = await pickSupportedVideoConfig(encW, encH, fps);
  if (!videoConfig) {
    return exportWithMediaRecorder({ ...options, width: encW, height: encH });
  }

  onProgress({
    phase: 'audio',
    currentFrame: 0,
    totalFrames,
    percent: 6,
    message: 'Merender campuran narasi TTS, musik & SFX...',
  });

  const sceneCutTimes = options.scenes && options.scenes.length > 0 ? options.scenes.map((s) => s.startTime) : undefined;
  const mixedAudio = await renderMixedAudioBuffer(audioState, duration, 48000, sceneCutTimes);
  const audioConfig = mixedAudio
    ? await pickSupportedAudioConfig(mixedAudio.sampleRate, Math.min(2, mixedAudio.numberOfChannels))
    : null;

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: 'avc', width: encW, height: encH },
    audio: audioConfig
      ? {
          codec: 'aac',
          numberOfChannels: audioConfig.numberOfChannels,
          sampleRate: audioConfig.sampleRate,
        }
      : undefined,
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      encodeError = e instanceof Error ? e : new Error(String(e));
    },
  });
  videoEncoder.configure(videoConfig);

  let audioEncoder: AudioEncoder | null = null;
  if (mixedAudio && audioConfig) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (e) => {
        encodeError = e instanceof Error ? e : new Error(String(e));
      },
    });
    audioEncoder.configure(audioConfig);
  }

  const compCanvas = document.createElement('canvas');
  compCanvas.width = encW;
  compCanvas.height = encH;
  const compCtx = compCanvas.getContext('2d', { alpha: false });
  if (!compCtx) throw new Error('Gagal membuat canvas komposit MP4.');

  const images = await loadAssetsAsImages(assets);
  const renderer = new MultiSceneExportRenderer(exportScenes, encW, encH, images);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const frameDurationUs = Math.round(1_000_000 / fps);
    for (let i = 0; i < totalFrames; i++) {
      if (signal?.aborted) throw new Error('Ekspor dibatalkan oleh pengguna.');
      if (encodeError) throw encodeError;

      const t = i / fps;
      const active = renderer.renderAt(compCtx, t);

      const frame = new VideoFrame(compCanvas, {
        timestamp: i * frameDurationUs,
        duration: frameDurationUs,
      });

      videoEncoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();

      if (videoEncoder.encodeQueueSize > 8) {
        await new Promise<void>((r) => setTimeout(r, 8));
      }

      if (i % 2 === 0 || i === totalFrames - 1) {
        onProgress({
          phase: 'encoding',
          currentFrame: i + 1,
          totalFrames,
          percent: Math.round(10 + ((i + 1) / totalFrames) * 76),
          message: `Babak "${active.title}" · frame ${i + 1}/${totalFrames}`,
          encoderUsed: `WebCodecs H.264 (${videoConfig.codec})`,
        });
        await new Promise<void>((r) => setTimeout(r, 0));
      }
    }

    if (audioEncoder && mixedAudio) {
      onProgress({
        phase: 'audio',
        currentFrame: totalFrames,
        totalFrames,
        percent: 89,
        message: 'Mengenkode trek audio AAC stereo...',
      });
      await encodeAudioBufferToAac(audioEncoder, mixedAudio);
      await audioEncoder.flush();
      audioEncoder.close();
    }

    onProgress({
      phase: 'muxing',
      currentFrame: totalFrames,
      totalFrames,
      percent: 95,
      message: 'Menyusun kontainer MP4 (mp4-muxer)...',
    });

    await videoEncoder.flush();
    videoEncoder.close();
    muxer.finalize();

    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    const url = URL.createObjectURL(blob);
    const filename = sanitizeFilename(title, 'mp4');

    onProgress({
      phase: 'done',
      currentFrame: totalFrames,
      totalFrames,
      percent: 100,
      message: 'Video MP4 siap diunduh.',
      encoderUsed: `WebCodecs H.264 + mp4-muxer${audioConfig ? ' + AAC' : ''} (${exportScenes.length} babak)`,
      fileSizeBytes: blob.size,
    });

    return {
      blob,
      url,
      filename,
      encoderUsed: `WebCodecs H.264 + mp4-muxer${audioConfig ? ' + AAC' : ''} (${exportScenes.length} babak)`,
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: duration,
    };
  } finally {
    renderer.dispose();
  }
}
