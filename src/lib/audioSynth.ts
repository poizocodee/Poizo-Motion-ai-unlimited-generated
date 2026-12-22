import type { AudioTrackState, MotionScene, MusicPreset } from '../types/studio';

export const MUSIC_PRESET_LABELS: Record<MusicPreset, { name: string; desc: string }> = {
  cinematic: { name: 'Sinematik Pulse', desc: 'Pad hangat, bass dalam & denyut pelan' },
  tech: { name: 'Tech Minimal', desc: 'Arpeggio tajam, pulse ritmis bersih' },
  ambient: { name: 'Ambient Ruang', desc: 'Atmosfer luas, harmonik tenang' },
  energetic: { name: 'Energi Beat', desc: 'Kick tegas, bass synth & tempo cepat' },
  minimal: { name: 'Minimal Halus', desc: 'Nada lembut & ketukan subtle' },
  none: { name: 'Tanpa Musik', desc: 'Hanya narasi suara atau audio upload' },
};

function scheduleMusicGraph(
  ctx: BaseAudioContext,
  destination: AudioNode,
  preset: MusicPreset,
  duration: number,
  startOffset = 0,
  volume = 0.45,
) {
  if (preset === 'none' || volume <= 0.001) return;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, 0);
  master.gain.linearRampToValueAtTime(volume, Math.min(0.6, duration * 0.15));
  const fadeStart = Math.max(0.2, duration - 1.0);
  master.gain.setValueAtTime(volume, fadeStart);
  master.gain.linearRampToValueAtTime(0.0001, duration);
  master.connect(destination);

  const now = 0;

  if (preset === 'cinematic') {
    // Deep warm pad chord (A minor 9)
    const freqs = [110, 164.81, 220, 261.63, 329.63];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1400, duration * 0.55);
    filter.frequency.exponentialRampToValueAtTime(380, duration);
    filter.connect(master);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 2) * 5;
      const g = ctx.createGain();
      g.gain.value = 0.095 / (idx * 0.25 + 1);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(duration + 0.1);
    });

    // Heartbeat bass pulse
    const beat = 1.0;
    for (let t = Math.max(0, Math.floor(startOffset / beat) * beat - startOffset); t < duration; t += beat) {
      if (t < 0) continue;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(74, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.35);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.5);
    }
  } else if (preset === 'tech') {
    const notes = [220, 261.63, 329.63, 392, 440, 392, 329.63, 293.66];
    const step = 0.25;
    let idx = 0;
    for (let t = 0; t < duration; t += step) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = notes[idx % notes.length];
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + step * 0.85);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + step);
      idx++;
    }
    // Crisp sub bass on bars
    for (let t = 0; t < duration; t += 1.0) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(55, t);
      osc.frequency.exponentialRampToValueAtTime(41.2, t + 0.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.85);
    }
  } else if (preset === 'ambient') {
    const chord = [130.81, 196.0, 246.94, 293.66, 392.0];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 650;
    filter.connect(master);

    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.04, 0);
      g.gain.linearRampToValueAtTime(0.14 / (idx * 0.35 + 1), duration * 0.4);
      g.gain.linearRampToValueAtTime(0.04, duration);
      osc.connect(g);
      g.connect(filter);
      osc.start(0);
      osc.stop(duration + 0.1);
    });
  } else if (preset === 'energetic') {
    const beat = 0.46; // ~130 BPM
    const bassNotes = [55, 55, 65.41, 73.42];
    let step = 0;
    for (let t = 0; t < duration; t += beat) {
      // Kick
      const kick = ctx.createOscillator();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(140, t);
      kick.frequency.exponentialRampToValueAtTime(42, t + 0.16);
      const kg = ctx.createGain();
      kg.gain.setValueAtTime(0.45, t);
      kg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      kick.connect(kg);
      kg.connect(master);
      kick.start(t);
      kick.stop(t + 0.25);

      // Offbeat bass
      const b = ctx.createOscillator();
      b.type = 'sawtooth';
      const bf = ctx.createBiquadFilter();
      bf.type = 'lowpass';
      bf.frequency.value = 540;
      b.frequency.value = bassNotes[Math.floor(step / 2) % bassNotes.length];
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.15, t + beat * 0.5);
      bg.gain.exponentialRampToValueAtTime(0.001, t + beat * 0.96);
      b.connect(bf);
      bf.connect(bg);
      bg.connect(master);
      b.start(t + beat * 0.5);
      b.stop(t + beat);
      step++;
    }
  } else if (preset === 'minimal') {
    const notes = [196, 246.94, 293.66, 392];
    const interval = 1.25;
    let i = 0;
    for (let t = 0; t < duration; t += interval) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = notes[i % notes.length];
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + interval * 0.92);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + interval);
      i++;
    }
  }
}

function scheduleSfxCues(
  ctx: BaseAudioContext,
  destination: AudioNode,
  duration: number,
  volume: number,
  customCueTimes?: number[],
) {
  if (volume <= 0.001) return;

  const master = ctx.createGain();
  master.gain.value = volume;
  master.connect(destination);

  // Create reusable white noise buffer for whooshes
  const sampleRate = ctx.sampleRate;
  const noiseLen = Math.floor(sampleRate * 0.9);
  const noiseBuf = ctx.createBuffer(1, noiseLen, sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) {
    data[i] = Math.sin(i * 12.9898) * 43758.5453;
    data[i] = (data[i] - Math.floor(data[i])) * 2 - 1;
  }

  const cueTimes =
    customCueTimes && customCueTimes.length > 0
      ? customCueTimes.filter((ct) => ct >= 0 && ct < duration - 0.15)
      : [0.05];
  cueTimes.forEach((time, idx) => {
    if (time >= duration - 0.1) return;
    // Soft whoosh
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(idx === 0 ? 220 : 320, time);
    filter.frequency.exponentialRampToValueAtTime(idx === 0 ? 1800 : 1400, time + 0.35);
    filter.frequency.exponentialRampToValueAtTime(200, time + 0.72);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(0.22, time + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.75);

    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(time);
    src.stop(time + 0.8);

    // Sub impact hit
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(idx === 0 ? 115 : 95, time + 0.18);
    sub.frequency.exponentialRampToValueAtTime(34, time + 0.7);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.32, time + 0.18);
    sg.gain.exponentialRampToValueAtTime(0.001, time + 0.75);
    sub.connect(sg);
    sg.connect(master);
    sub.start(time + 0.18);
    sub.stop(time + 0.8);
  });
}

export async function renderMixedAudioBuffer(
  audioState: AudioTrackState,
  duration: number,
  sampleRate = 48000,
  sceneCutTimes?: number[],
): Promise<AudioBuffer | null> {
  const hasAnyAudio =
    !audioState.muted &&
    ((audioState.musicPreset !== 'none' && audioState.musicVolume > 0.01) ||
      (audioState.sfxEnabled && audioState.sfxVolume > 0.01) ||
      (audioState.ttsBuffer !== null && audioState.ttsVolume > 0.01) ||
      (audioState.customBuffer !== null && audioState.customVolume > 0.01));

  if (!hasAnyAudio) return null;

  const length = Math.max(1, Math.ceil(duration * sampleRate));
  const offline = new OfflineAudioContext(2, length, sampleRate);

  if (audioState.musicPreset !== 'none') {
    scheduleMusicGraph(
      offline,
      offline.destination,
      audioState.musicPreset,
      duration,
      0,
      audioState.musicVolume * 0.55,
    );
  }

  if (audioState.sfxEnabled) {
    scheduleSfxCues(
      offline,
      offline.destination,
      duration,
      audioState.sfxVolume * 0.65,
      sceneCutTimes,
    );
  }

  if (audioState.ttsBuffer && audioState.ttsVolume > 0.01) {
    const src = offline.createBufferSource();
    src.buffer = audioState.ttsBuffer;
    const g = offline.createGain();
    g.gain.value = audioState.ttsVolume;
    src.connect(g);
    g.connect(offline.destination);
    src.start(Math.max(0, audioState.ttsOffset));
  }

  if (audioState.customBuffer && audioState.customVolume > 0.01) {
    const src = offline.createBufferSource();
    src.buffer = audioState.customBuffer;
    const g = offline.createGain();
    g.gain.value = audioState.customVolume;
    src.connect(g);
    g.connect(offline.destination);
    src.start(0);
  }

  return offline.startRendering();
}

export function fitScenesToChapterAudios(
  scenes: MotionScene[],
  buffersById: Record<string, AudioBuffer | undefined>,
  leadPad = 0.12,
  tailPad = 0.45,
): {
  scenes: MotionScene[];
  totalDuration: number;
  chapterAudios: Array<{ buffer: AudioBuffer; startTime: number }>;
} {
  let cursor = 0;
  const chapterAudios: Array<{ buffer: AudioBuffer; startTime: number }> = [];
  const nextScenes = scenes.map((sc) => {
    const origDur = Math.max(1.5, sc.endTime - sc.startTime);
    const buf = buffersById[sc.id];
    const neededDur = buf ? Math.max(origDur, buf.duration + leadPad + tailPad) : origDur;
    const finalDur = Number(neededDur.toFixed(2));
    const scale = finalDur / origDur;
    const startTime = Number(cursor.toFixed(2));
    const endTime = Number((cursor + finalDur).toFixed(2));
    if (buf) {
      chapterAudios.push({ buffer: buf, startTime: startTime + leadPad });
    }
    const scaledLayers = sc.layers.map((l) => {
      const s = Number(Math.max(0, Math.min(finalDur - 0.2, l.startTime * scale)).toFixed(2));
      const e = Number(Math.max(s + 0.2, Math.min(finalDur, l.endTime * scale)).toFixed(2));
      return { ...l, startTime: s, endTime: e };
    });
    cursor += finalDur;
    return {
      ...sc,
      startTime,
      endTime,
      layers: scaledLayers,
    };
  });
  return {
    scenes: nextScenes,
    totalDuration: Number(Math.max(4, cursor).toFixed(2)),
    chapterAudios,
  };
}

export async function stitchChapterAudioBuffers(
  chapters: Array<{ buffer: AudioBuffer; startTime: number }>,
  totalDuration: number,
  sampleRate = 48000,
): Promise<AudioBuffer | null> {
  if (chapters.length === 0) return null;
  // Guarantee non-overlapping sequential placement even if raw timestamps are tight
  const sorted = [...chapters].sort((a, b) => a.startTime - b.startTime);
  const placements: Array<{ buffer: AudioBuffer; start: number }> = [];
  let cursor = 0;
  for (const ch of sorted) {
    const start = Math.max(cursor, Math.max(0, ch.startTime));
    placements.push({ buffer: ch.buffer, start });
    cursor = start + ch.buffer.duration + 0.16;
  }
  const maxEnd = Math.max(totalDuration, cursor + 0.25);
  const length = Math.max(1, Math.ceil(Math.min(3600, maxEnd) * sampleRate));
  const offline = new OfflineAudioContext(2, length, sampleRate);
  for (const pl of placements) {
    const src = offline.createBufferSource();
    src.buffer = pl.buffer;
    src.connect(offline.destination);
    src.start(pl.start);
  }
  return offline.startRendering();
}

export async function decodeBase64ToAudioBuffer(
  base64: string,
  mimeType: string,
): Promise<AudioBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  const arrayBuffer = await blob.arrayBuffer();
  const ctx = new AudioContext();
  try {
    return await ctx.decodeAudioData(arrayBuffer);
  } finally {
    await ctx.close();
  }
}

export async function decodeFileToAudioBuffer(file: File): Promise<AudioBuffer> {
  const arrayBuffer = await file.arrayBuffer();
  const ctx = new AudioContext();
  try {
    return await ctx.decodeAudioData(arrayBuffer);
  } finally {
    await ctx.close();
  }
}

export class LiveAudioPreview {
  private ctx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private cachedBuffer: AudioBuffer | null = null;
  private cachedKey = '';
  private playSeq = 0;
  private startCtxTime = 0;
  private startOffset = 0;
  private active = false;

  invalidate() {
    this.cachedBuffer = null;
    this.cachedKey = '';
  }

  getPlaybackTime(): number | null {
    if (!this.active || !this.ctx || this.ctx.state !== 'running') return null;
    const elapsed = this.ctx.currentTime - this.startCtxTime;
    if (!Number.isFinite(elapsed) || elapsed < 0) return this.startOffset;
    return this.startOffset + elapsed;
  }

  async play(
    audioState: AudioTrackState,
    duration: number,
    startAt = 0,
    sceneCutTimes?: number[],
    onReady?: (actualOffset: number) => void,
  ) {
    this.stop();
    if (audioState.muted) return;
    const mySeq = this.playSeq;

    const cutKey = sceneCutTimes && sceneCutTimes.length > 0 ? sceneCutTimes.map((c) => c.toFixed(1)).join(',') : '';
    const key = [
      audioState.musicPreset,
      audioState.musicVolume.toFixed(2),
      audioState.sfxEnabled ? 1 : 0,
      audioState.sfxVolume.toFixed(2),
      audioState.ttsVolume.toFixed(2),
      audioState.ttsOffset.toFixed(2),
      audioState.ttsBuffer?.length ?? 0,
      audioState.customVolume.toFixed(2),
      audioState.customBuffer?.length ?? 0,
      Math.round(duration * 10),
      cutKey,
    ].join('|');

    if (!this.cachedBuffer || this.cachedKey !== key) {
      const safeDur = Math.min(180, duration);
      const mixed = await renderMixedAudioBuffer(audioState, safeDur, 44100, sceneCutTimes);
      if (mySeq !== this.playSeq || !mixed) return;
      this.cachedBuffer = mixed;
      this.cachedKey = key;
    }

    if (mySeq !== this.playSeq || !this.cachedBuffer) return;

    const ctx = new AudioContext();
    if (mySeq !== this.playSeq) {
      void ctx.close();
      return;
    }
    this.ctx = ctx;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (mySeq !== this.playSeq) {
      void ctx.close();
      if (this.ctx === ctx) this.ctx = null;
      return;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.cachedBuffer;
    src.connect(ctx.destination);
    const offset = Math.max(0, Math.min(startAt, Math.max(0, this.cachedBuffer.duration - 0.01)));
    this.startOffset = offset;
    this.startCtxTime = ctx.currentTime;
    this.active = true;
    src.onended = () => {
      if (this.activeSource === src) {
        this.active = false;
      }
    };
    src.start(0, offset);
    this.activeSource = src;
    onReady?.(offset);
  }

  stop() {
    this.playSeq++;
    this.active = false;
    if (this.activeSource) {
      try {
        this.activeSource.stop();
      } catch {
        // Ignore already stopped source
      }
      this.activeSource = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
