import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Code2,
  Film,
  Image as ImageIcon,
  Layers,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AiAssistantPanel } from './components/AiAssistantPanel';
import { AudioPanel } from './components/AudioPanel';
import { CodeEditorPanel } from './components/CodeEditorPanel';
import { ExportModal } from './components/ExportModal';
import { LayerEditorPanel } from './components/LayerEditorPanel';
import { MediaAssetsPanel } from './components/MediaAssetsPanel';
import { PresetGalleryModal } from './components/PresetGalleryModal';
import { PreviewStage } from './components/PreviewStage';
import { MOTION_PRESETS } from './data/presets';
import {
  LiveAudioPreview,
  decodeBase64ToAudioBuffer,
  fitScenesToChapterAudios,
  stitchChapterAudioBuffers,
} from './lib/audioSynth';
import { detectCodeMode } from './lib/sceneCompiler';
import {
  HF_OPEN_MODELS,
  RESOLUTION_SPECS,
  VISUAL_STYLE_LABELS,
  recommendSceneCount,
  type AiProvider,
  type AiTargetMode,
  type AspectPreset,
  type AudioTrackState,
  type ChatMessage,
  type CustomAiConfig,
  type EditableLayer,
  type MotionPreset,
  type MotionScene,
  type MusicPreset,
  type RenderMode,
  type UploadedAsset,
  type VisualStyle,
} from './types/studio';

type LeftTab = 'ai' | 'layers' | 'media' | 'code' | 'audio';

function formatTimecode(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const cs = Math.floor((s % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

async function readImageFileAsAsset(file: File, id: string): Promise<UploadedAsset | null> {
  if (!file.type.startsWith('image/')) return null;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Format gambar tidak valid.'));
    el.src = dataUrl;
  });

  const origW = img.naturalWidth || 1000;
  const origH = img.naturalHeight || 1000;

  let finalDataUrl = dataUrl;
  let finalMime = file.type;
  let finalW = origW;
  let finalH = origH;

  if (file.type !== 'image/svg+xml' && Math.max(origW, origH) > 1600) {
    const scale = 1600 / Math.max(origW, origH);
    finalW = Math.round(origW * scale);
    finalH = Math.round(origH * scale);
    const canvas = document.createElement('canvas');
    canvas.width = finalW;
    canvas.height = finalH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, finalW, finalH);
      finalMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      finalDataUrl = canvas.toDataURL(finalMime, 0.9);
    }
  }

  const base64 = finalDataUrl.split(',')[1] || '';

  return {
    id,
    name: file.name,
    mimeType: finalMime,
    dataUrl: finalDataUrl,
    dataBase64: base64,
    width: finalW,
    height: finalH,
    sizeBytes: Math.round((base64.length * 3) / 4),
    attachedToAi: true,
  };
}

const DEFAULT_PRESET = MOTION_PRESETS.find((p) => p.id === 'kacaurus-forest-story') ?? MOTION_PRESETS[0];
const STORAGE_KEY = 'gerak-studio-project-v5';

interface SavedProject {
  title: string;
  code: string;
  layers: EditableLayer[];
  scenes: MotionScene[];
  mode: RenderMode;
  style: VisualStyle;
  provider: AiProvider;
  aspect: AspectPreset;
  customWidth: number;
  customHeight: number;
  duration: number;
  fps: number;
  ttsText: string;
  musicPreset: MusicPreset;
}

function sanitizeLoadedLayer(raw: unknown, maxDur: number): EditableLayer | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<EditableLayer>;
  if (!obj.id || (obj.type !== 'text' && obj.type !== 'image' && obj.type !== 'shape')) {
    return null;
  }
  const num = (v: unknown, fallback: number, min: number, max: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };
  const startTime = num(obj.startTime, 0, 0, maxDur);
  const endTime = num(obj.endTime, maxDur, Math.min(maxDur, startTime + 0.2), maxDur);
  return {
    ...obj,
    id: String(obj.id),
    type: obj.type,
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name : obj.type === 'text' ? 'Teks' : obj.type === 'image' ? 'Gambar' : 'Kartu',
    visible: obj.visible !== false,
    x: num(obj.x, 0.5, 0.05, 0.95),
    y: num(obj.y, 0.5, 0.05, 0.95),
    startTime,
    endTime: Math.max(startTime + 0.2, endTime),
    opacity: num(obj.opacity, 1, 0.05, 1),
    rotation: num(obj.rotation, 0, -180, 180),
    animation: obj.animation || 'fade',
  };
}

function loadSavedProject(): SavedProject | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedProject>;
    const hasScenes = Array.isArray(parsed.scenes) && parsed.scenes.some((s) => s && typeof s.code === 'string' && s.code.trim().length > 0);
    if ((!parsed.code || typeof parsed.code !== 'string') && !hasScenes) return null;
    const validAspects: AspectPreset[] = ['16:9', '9:16', '1:1', '4:5', '21:9', 'custom'];
    const validProviders: AiProvider[] = ['gemini', 'huggingface', 'pollinations', 'custom'];
    const safeDuration = Math.min(3600, Math.max(4, Number(parsed.duration) || DEFAULT_PRESET.duration));
    const safeStyle: VisualStyle =
      parsed.style && parsed.style in VISUAL_STYLE_LABELS
        ? parsed.style
        : DEFAULT_PRESET.style || 'bebas';
    const safeLayers = Array.isArray(parsed.layers)
      ? parsed.layers
          .map((l) => sanitizeLoadedLayer(l, safeDuration))
          .filter((l): l is EditableLayer => l !== null)
      : DEFAULT_PRESET.layers || [];
    const safeScenes = Array.isArray(parsed.scenes)
      ? parsed.scenes
          .filter((sc): sc is MotionScene => !!sc && typeof sc === 'object' && typeof sc.id === 'string')
          .map((sc) => {
            const scDur = Math.max(0.5, (Number(sc.endTime) || safeDuration) - (Number(sc.startTime) || 0));
            return {
              ...sc,
              mode: sc.mode === 'threejs' || sc.mode === 'html' ? sc.mode : 'canvas2d',
              layers: Array.isArray(sc.layers)
                ? sc.layers
                    .map((l) => sanitizeLoadedLayer(l, scDur))
                    .filter((l): l is EditableLayer => l !== null)
                : [],
            } as MotionScene;
          })
      : [];
    return {
      title: parsed.title || DEFAULT_PRESET.title,
      code: typeof parsed.code === 'string' ? parsed.code : '',
      layers: safeLayers,
      scenes: safeScenes,
      mode: parsed.mode === 'threejs' || parsed.mode === 'html' ? parsed.mode : 'canvas2d',
      style: safeStyle,
      provider: validProviders.includes(parsed.provider as AiProvider)
        ? (parsed.provider as AiProvider)
        : 'gemini',
      aspect: validAspects.includes(parsed.aspect as AspectPreset)
        ? (parsed.aspect as AspectPreset)
        : '16:9',
      customWidth: Math.min(3840, Math.max(240, Number(parsed.customWidth) || 1280)),
      customHeight: Math.min(3840, Math.max(240, Number(parsed.customHeight) || 720)),
      duration: safeDuration,
      fps: [24, 30, 60].includes(Number(parsed.fps)) ? Number(parsed.fps) : 30,
      ttsText: parsed.ttsText ?? DEFAULT_PRESET.narrationSuggestion,
      musicPreset: parsed.musicPreset ?? DEFAULT_PRESET.musicPreset,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const initial = useMemo(() => loadSavedProject(), []);

  const [leftTab, setLeftTab] = useState<LeftTab>('ai');
  const [title, setTitle] = useState(initial?.title ?? DEFAULT_PRESET.title);
  const [code, setCode] = useState(initial?.code ?? DEFAULT_PRESET.code);
  const [layers, setLayers] = useState<EditableLayer[]>(initial?.layers ?? DEFAULT_PRESET.layers ?? []);
  const [scenes, setScenes] = useState<MotionScene[]>(
    initial?.scenes ?? (DEFAULT_PRESET.scenes ? DEFAULT_PRESET.scenes.map((s) => ({ ...s, layers: s.layers.map((l) => ({ ...l })) })) : []),
  );
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);

  const [mode, setMode] = useState<RenderMode>(initial?.mode ?? DEFAULT_PRESET.mode);
  const [aiTargetMode, setAiTargetMode] = useState<AiTargetMode>(initial?.mode ?? DEFAULT_PRESET.mode);
  const [style, setStyle] = useState<VisualStyle>(initial?.style ?? DEFAULT_PRESET.style ?? 'bebas');
  const [provider, setProvider] = useState<AiProvider>(initial?.provider ?? 'gemini');
  const [customConfig, setCustomConfig] = useState<CustomAiConfig>({
    endpointUrl: '',
    model: 'qwen2.5-coder:7b',
    apiKey: '',
    hfToken: '',
    hfModel: HF_OPEN_MODELS[0].id,
  });

  const [aspect, setAspect] = useState<AspectPreset>(initial?.aspect ?? DEFAULT_PRESET.aspect);
  const [customWidth, setCustomWidth] = useState<number>(initial?.customWidth ?? 1280);
  const [customHeight, setCustomHeight] = useState<number>(initial?.customHeight ?? 720);
  const [duration, setDuration] = useState<number>(initial?.duration ?? DEFAULT_PRESET.duration);
  const [sceneCount, setSceneCount] = useState<number>(() =>
    recommendSceneCount(initial?.duration ?? DEFAULT_PRESET.duration),
  );
  const [fps, setFps] = useState<number>(initial?.fps ?? 30);

  const [assets, setAssets] = useState<UploadedAsset[]>([]);
  const nextAssetIdxRef = useRef(1);
  const [prefillPrompt, setPrefillPrompt] = useState<string | null>(null);

  const [currentTime, setCurrentTime] = useState(2.2);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [runNonce, setRunNonce] = useState(0);
  const [, setStageError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<string | null>(null);
  const [isGeneratingTts, setIsGeneratingTts] = useState(false);

  const [exportOpen, setExportOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryTab, setGalleryTab] = useState<'presets' | 'stack'>('presets');
  const [isPreviewingMix, setIsPreviewingMix] = useState(false);

  const [audioState, setAudioState] = useState<AudioTrackState>({
    ttsText: initial?.ttsText ?? DEFAULT_PRESET.narrationSuggestion,
    ttsEngine: 'edge',
    ttsVoice: 'id-ID-GadisNeural',
    ttsLang: 'id-ID',
    ttsStyle: 'Narator edukasi sains modern, antusias, jernih, dan natural',
    ttsBuffer: null,
    ttsMimeType: null,
    ttsBase64: null,
    ttsVolume: 1.0,
    ttsOffset: 0.2,
    ttsEngineUsed: null,
    ttsNote: null,
    autoSyncTts: true,
    musicPreset: initial?.musicPreset ?? DEFAULT_PRESET.musicPreset,
    musicVolume: 0.45,
    sfxEnabled: true,
    sfxVolume: 0.6,
    customBuffer: null,
    customFileName: null,
    customVolume: 0.8,
    muted: false,
  });

  const liveAudioRef = useRef<LiveAudioPreview | null>(null);
  const chapterTtsCacheRef = useRef<Record<string, { narration: string; buffer: AudioBuffer }>>({});
  const playStartPerfRef = useRef<number>(0);
  const playStartTimeRef = useRef<number>(0);
  const isPlayingRef = useRef(isPlaying);
  const durationRef = useRef(duration);
  const loopRef = useRef(loop);
  const audioStateRef = useRef(audioState);
  const scenesRef = useRef<MotionScene[]>(scenes);
  const activePresetRef = useRef<MotionPreset>(DEFAULT_PRESET);
  const lastTopicRef = useRef<string>('');

  isPlayingRef.current = isPlaying;
  durationRef.current = duration;
  loopRef.current = loop;
  audioStateRef.current = audioState;
  scenesRef.current = scenes;

  const getSceneCutTimes = useCallback((): number[] | undefined => {
    const cur = scenesRef.current;
    return cur.length > 0 ? cur.map((s) => s.startTime) : undefined;
  }, []);

  const readyScenes = useMemo(
    () => scenes.filter((s) => s.code && s.code.trim().length > 0),
    [scenes],
  );

  // Determine which chapter is active at currentTime
  const activeScene = useMemo(() => {
    if (readyScenes.length === 0) return null;
    for (let i = 0; i < readyScenes.length; i++) {
      const s = readyScenes[i];
      if (currentTime >= s.startTime && (currentTime < s.endTime || i === readyScenes.length - 1)) {
        return s;
      }
    }
    return readyScenes[readyScenes.length - 1];
  }, [readyScenes, currentTime]);

  const stageCode = activeScene ? activeScene.code : code;
  const stageMode = activeScene ? activeScene.mode : mode;
  const stageLayers = activeScene ? activeScene.layers : layers;
  const stageDuration = activeScene
    ? Math.max(0.2, activeScene.endTime - activeScene.startTime)
    : duration;
  const stageTime = activeScene
    ? Math.max(0, Math.min(stageDuration, currentTime - activeScene.startTime))
    : currentTime;

  const stageWidth =
    aspect === 'custom'
      ? Math.min(3840, Math.max(240, customWidth))
      : RESOLUTION_SPECS[aspect].width720;
  const stageHeight =
    aspect === 'custom'
      ? Math.min(3840, Math.max(240, customHeight))
      : RESOLUTION_SPECS[aspect].height720;

  useEffect(() => {
    try {
      const payload: SavedProject = {
        title,
        code,
        layers,
        scenes: scenes.slice(0, 12),
        mode,
        style,
        provider,
        aspect,
        customWidth,
        customHeight,
        duration,
        fps,
        ttsText: audioState.ttsText,
        musicPreset: audioState.musicPreset,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [title, code, layers, scenes, mode, style, provider, aspect, customWidth, customHeight, duration, fps, audioState.ttsText, audioState.musicPreset]);

  useEffect(() => {
    liveAudioRef.current = new LiveAudioPreview();
    return () => {
      liveAudioRef.current?.stop();
    };
  }, []);

  // Playback clock (uses hardware AudioContext clock whenever audio is playing for zero drift!)
  useEffect(() => {
    if (!isPlaying) return;
    playStartPerfRef.current = performance.now();
    playStartTimeRef.current = currentTime >= duration - 0.02 ? 0 : currentTime;

    let rafId = 0;
    const step = (now: number) => {
      if (!isPlayingRef.current) return;
      const audioTime = liveAudioRef.current?.getPlaybackTime();
      const next =
        audioTime !== null && audioTime !== undefined
          ? audioTime
          : playStartTimeRef.current + (now - playStartPerfRef.current) / 1000;
      if (next >= durationRef.current) {
        if (loopRef.current) {
          playStartPerfRef.current = now;
          playStartTimeRef.current = 0;
          setCurrentTime(0);
          if (!audioStateRef.current.muted) {
            void liveAudioRef.current?.play(
              audioStateRef.current,
              durationRef.current,
              0,
              getSceneCutTimes(),
              (offset) => {
                playStartPerfRef.current = performance.now();
                playStartTimeRef.current = offset;
              },
            );
          }
        } else {
          setCurrentTime(durationRef.current);
          setIsPlaying(false);
          liveAudioRef.current?.stop();
          setIsPreviewingMix(false);
          return;
        }
      } else {
        setCurrentTime(next);
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, duration]);

  const stopAudio = useCallback(() => {
    liveAudioRef.current?.stop();
    setIsPreviewingMix(false);
  }, []);

  const startSyncedAudio = useCallback(
    (state: AudioTrackState, dur: number, startAt: number) => {
      if (state.muted) return;
      setIsPreviewingMix(true);
      void liveAudioRef.current?.play(state, dur, startAt, getSceneCutTimes(), (offset) => {
        playStartPerfRef.current = performance.now();
        playStartTimeRef.current = offset;
      });
    },
    [getSceneCutTimes],
  );

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      stopAudio();
    } else {
      const startFrom = currentTime >= duration - 0.05 ? 0 : currentTime;
      setCurrentTime(startFrom);
      playStartPerfRef.current = performance.now();
      playStartTimeRef.current = startFrom;
      setIsPlaying(true);
      startSyncedAudio(audioStateRef.current, duration, startFrom);
    }
  }, [isPlaying, currentTime, duration, stopAudio, startSyncedAudio]);

  const handleRestart = useCallback(() => {
    setCurrentTime(0);
    playStartPerfRef.current = performance.now();
    playStartTimeRef.current = 0;
    setIsPlaying(true);
    startSyncedAudio(audioStateRef.current, duration, 0);
  }, [duration, startSyncedAudio]);

  const handleScrub = (val: number) => {
    setCurrentTime(val);
    playStartPerfRef.current = performance.now();
    playStartTimeRef.current = val;
    if (isPlaying) {
      startSyncedAudio(audioStateRef.current, duration, val);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      handleTogglePlay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay]);

  const synthesizeSingleTts = async (text: string): Promise<{ buffer: AudioBuffer; base64: string; mimeType: string; engineUsed: string } | null> => {
    const clean = text.trim();
    if (!clean) return null;
    if (audioStateRef.current.ttsEngine === 'browser') return null;

    const resp = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: clean,
        engine: audioStateRef.current.ttsEngine,
        voice: audioStateRef.current.ttsVoice,
        style: audioStateRef.current.ttsStyle,
        lang: audioStateRef.current.ttsLang,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Gagal membuat suara TTS.');
    const buffer = await decodeBase64ToAudioBuffer(data.audioBase64, data.mimeType);
    return {
      buffer,
      base64: data.audioBase64,
      mimeType: data.mimeType,
      engineUsed: data.engineUsed,
    };
  };

  const handleGenerateAndConnectTts = useCallback(
    async (textOverride?: string, targetDuration?: number) => {
      const currentScenes = scenesRef.current;
      const useChapterMode =
        !textOverride &&
        currentScenes.length > 0 &&
        currentScenes.some((s) => s.narration && s.narration.trim().length > 0);

      const text = (textOverride ?? audioStateRef.current.ttsText).trim();
      if (!text && !useChapterMode) return;

      if (audioStateRef.current.ttsEngine === 'browser') {
        const speakText = useChapterMode
          ? currentScenes.map((s) => s.narration).filter(Boolean).join(' ')
          : text;
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(speakText);
          utter.lang = audioStateRef.current.ttsLang;
          window.speechSynthesis.speak(utter);
          setAudioState((prev) => ({
            ...prev,
            ttsText: speakText,
            ttsEngineUsed: 'browser',
            ttsNote: 'Web Speech diputar lokal. Untuk ikut masuk ke file MP4 & sinkron per babak, pilih Edge Neural atau Google Free TTS.',
          }));
        }
        return;
      }

      setIsGeneratingTts(true);
      stopAudio();
      setIsPlaying(false);
      try {
        if (useChapterMode) {
          const buffersById: Record<string, AudioBuffer | undefined> = {};
          for (let i = 0; i < currentScenes.length; i++) {
            const sc = currentScenes[i];
            if (!sc.narration?.trim()) continue;
            const cached = chapterTtsCacheRef.current[sc.id];
            if (cached && cached.narration === sc.narration.trim()) {
              buffersById[sc.id] = cached.buffer;
              continue;
            }
            const res = await synthesizeSingleTts(sc.narration);
            if (res) {
              chapterTtsCacheRef.current[sc.id] = { narration: sc.narration.trim(), buffer: res.buffer };
              buffersById[sc.id] = res.buffer;
            }
          }
          const fitted = fitScenesToChapterAudios(currentScenes, buffersById);
          if (fitted.chapterAudios.length === 0) return;
          const stitched = await stitchChapterAudioBuffers(
            fitted.chapterAudios,
            fitted.totalDuration,
            48000,
          );
          if (!stitched) return;
          scenesRef.current = fitted.scenes;
          setScenes(fitted.scenes);
          setDuration(fitted.totalDuration);
          const combinedText = fitted.scenes.map((s) => s.narration).filter(Boolean).join(' ');
          const nextAudioState: AudioTrackState = {
            ...audioStateRef.current,
            ttsText: combinedText,
            ttsBuffer: stitched,
            ttsBase64: null,
            ttsMimeType: null,
            ttsOffset: 0,
            ttsEngineUsed: `${audioStateRef.current.ttsEngine}-per-babak`,
            ttsNote: `Tersinkron ke ${fitted.chapterAudios.length} babak (${fitted.totalDuration.toFixed(1)} dtk, tanpa tumpang tindih).`,
            muted: false,
          };
          setAudioState(nextAudioState);
          liveAudioRef.current?.invalidate();
          setCurrentTime(0);
          playStartPerfRef.current = performance.now();
          playStartTimeRef.current = 0;
          setIsPlaying(true);
          startSyncedAudio(nextAudioState, fitted.totalDuration, 0);
          return;
        }

        const res = await synthesizeSingleTts(text);
        if (!res) return;
        const curDur = targetDuration ?? durationRef.current;
        const offset = Math.max(0, audioStateRef.current.ttsOffset);
        const neededDur = Math.ceil(offset + res.buffer.duration + 0.6);
        const finalDur = neededDur > curDur ? Math.min(3600, neededDur) : curDur;
        if (finalDur > curDur) setDuration(finalDur);

        const nextAudioState: AudioTrackState = {
          ...audioStateRef.current,
          ttsText: text,
          ttsBuffer: res.buffer,
          ttsBase64: res.base64,
          ttsMimeType: res.mimeType,
          ttsEngineUsed: res.engineUsed,
          ttsNote: `Tersambung (${res.buffer.duration.toFixed(1)} dtk).`,
          muted: false,
        };
        setAudioState(nextAudioState);
        liveAudioRef.current?.invalidate();

        setCurrentTime(0);
        playStartPerfRef.current = performance.now();
        playStartTimeRef.current = 0;
        setIsPlaying(true);
        startSyncedAudio(nextAudioState, finalDur, 0);
      } finally {
        setIsGeneratingTts(false);
      }
    },
    [stopAudio, startSyncedAudio],
  );

  // Undo / Redo history per active scene key
  const [layerHistoryMap, setLayerHistoryMap] = useState<
    Record<string, { past: EditableLayer[][]; future: EditableLayer[][] }>
  >({});
  const stageLayersRef = useRef<EditableLayer[]>(stageLayers);
  const lastUndoPushRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  stageLayersRef.current = stageLayers;

  const historyKey = activeScene?.id ?? 'single';
  const curHistory = layerHistoryMap[historyKey];
  const canUndoLayers = (curHistory?.past.length ?? 0) > 0;
  const canRedoLayers = (curHistory?.future.length ?? 0) > 0;

  const pushLayerUndoSnapshot = useCallback(
    (forceImmediate: boolean) => {
      const now = Date.now();
      const prevMeta = lastUndoPushRef.current;
      if (!forceImmediate && prevMeta.key === historyKey && now - prevMeta.ts < 650) {
        return;
      }
      lastUndoPushRef.current = { key: historyKey, ts: now };
      const snapshot = stageLayersRef.current.map((l) => ({ ...l }));
      setLayerHistoryMap((prev) => {
        const entry = prev[historyKey] ?? { past: [], future: [] };
        const past = [...entry.past.slice(-29), snapshot];
        return { ...prev, [historyKey]: { past, future: [] } };
      });
    },
    [historyKey],
  );

  // Layer editing routes cleanly into activeScene (if multi-scene) or single-scene state
  const updateActiveSceneLayers = useCallback(
    (updater: (prev: EditableLayer[]) => EditableLayer[], opts?: { immediateUndo?: boolean }) => {
      pushLayerUndoSnapshot(Boolean(opts?.immediateUndo));
      if (activeScene) {
        const targetId = activeScene.id;
        setScenes((prev) =>
          prev.map((sc) => (sc.id === targetId ? { ...sc, layers: updater(sc.layers) } : sc)),
        );
      } else {
        setLayers(updater);
      }
    },
    [activeScene, pushLayerUndoSnapshot],
  );

  const handleUndoLayers = useCallback(() => {
    const entry = layerHistoryMap[historyKey];
    if (!entry || entry.past.length === 0) return;
    const previous = entry.past[entry.past.length - 1];
    const currentSnapshot = stageLayersRef.current.map((l) => ({ ...l }));
    setLayerHistoryMap((prev) => ({
      ...prev,
      [historyKey]: {
        past: entry.past.slice(0, -1),
        future: [currentSnapshot, ...entry.future.slice(0, 29)],
      },
    }));
    if (activeScene) {
      const targetId = activeScene.id;
      setScenes((prev) => prev.map((sc) => (sc.id === targetId ? { ...sc, layers: previous } : sc)));
    } else {
      setLayers(previous);
    }
  }, [activeScene, historyKey, layerHistoryMap]);

  const handleRedoLayers = useCallback(() => {
    const entry = layerHistoryMap[historyKey];
    if (!entry || entry.future.length === 0) return;
    const next = entry.future[0];
    const currentSnapshot = stageLayersRef.current.map((l) => ({ ...l }));
    setLayerHistoryMap((prev) => ({
      ...prev,
      [historyKey]: {
        past: [...entry.past.slice(-29), currentSnapshot],
        future: entry.future.slice(1),
      },
    }));
    if (activeScene) {
      const targetId = activeScene.id;
      setScenes((prev) => prev.map((sc) => (sc.id === targetId ? { ...sc, layers: next } : sc)));
    } else {
      setLayers(next);
    }
  }, [activeScene, historyKey, layerHistoryMap]);

  const handleChangeLayer = useCallback(
    (id: string, patch: Partial<EditableLayer>) => {
      updateActiveSceneLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    },
    [updateActiveSceneLayers],
  );

  const handleMoveLayer = useCallback(
    (id: string, x: number, y: number) => {
      updateActiveSceneLayers((prev) => prev.map((l) => (l.id === id ? { ...l, x, y } : l)));
    },
    [updateActiveSceneLayers],
  );

  const handleAutoTidyLayers = useCallback(() => {
    updateActiveSceneLayers(
      (prev) => {
        const visibleForeground = prev.filter((l) => l.visible && l.type !== 'shape');
        if (visibleForeground.length === 0) return prev;
        const ordered = [...visibleForeground].sort((a, b) => {
          if (a.type !== b.type) {
            if (a.type === 'image') return -1;
            if (b.type === 'image') return 1;
          }
          return (b.fontSize ?? 6) - (a.fontSize ?? 6);
        });
        const count = ordered.length;
        const top = count === 1 ? 0.5 : count === 2 ? 0.36 : 0.2;
        const bottom = count === 1 ? 0.5 : count === 2 ? 0.64 : 0.8;
        const step = count === 1 ? 0 : (bottom - top) / (count - 1);
        const posMap = new Map<string, { x: number; y: number }>();
        ordered.forEach((layer, idx) => {
          posMap.set(layer.id, {
            x: 0.5,
            y: Number((top + idx * step).toFixed(3)),
          });
        });
        return prev.map((l) => {
          const pos = posMap.get(l.id);
          if (!pos) return l;
          return {
            ...l,
            x: pos.x,
            y: pos.y,
            align: l.type === 'text' ? 'center' : l.align,
            rotation: 0,
          };
        });
      },
      { immediateUndo: true },
    );
  }, [updateActiveSceneLayers]);

  const handleApplyTextStyleToAll = useCallback(
    (sourceId: string) => {
      updateActiveSceneLayers(
        (prev) => {
          const src = prev.find((l) => l.id === sourceId && l.type === 'text');
          if (!src) return prev;
          return prev.map((l) => {
            if (l.type !== 'text' || l.id === sourceId) return l;
            return {
              ...l,
              fontFamily: src.fontFamily,
              textStyle: src.textStyle,
              color: src.color,
              accentColor: src.accentColor,
              bgColor: src.bgColor,
              borderColor: src.borderColor,
              fontWeight: src.fontWeight,
            };
          });
        },
        { immediateUndo: true },
      );
    },
    [updateActiveSceneLayers],
  );

  const handleAddLayer = (type: 'text' | 'image' | 'shape') => {
    const id = `${type}-${Date.now().toString(36)}`;
    const maxDur = activeScene ? Math.max(1, activeScene.endTime - activeScene.startTime) : duration;
    const newLayer: EditableLayer =
      type === 'text'
        ? {
            id,
            type: 'text',
            name: 'Teks Baru',
            visible: true,
            x: 0.5,
            y: 0.5,
            startTime: 0,
            endTime: maxDur,
            opacity: 1,
            rotation: 0,
            animation: 'slide-up',
            text: 'Teks Kamu Di Sini',
            subtext: 'Edit teks, warna & waktu di panel kiri',
            fontSize: 6.5,
            fontWeight: 700,
            color: '#FFFFFF',
            bgColor: 'rgba(10, 14, 28, 0.72)',
            borderColor: '#E8A838',
            align: 'center',
          }
        : type === 'image'
          ? {
              id,
              type: 'image',
              name: assets[0]?.name || 'Layer Gambar',
              visible: true,
              x: 0.5,
              y: 0.45,
              startTime: 0,
              endTime: maxDur,
              opacity: 1,
              rotation: 0,
              animation: 'ken-burns',
              assetId: assets[0]?.id || '',
              scale: 0.45,
              borderRadius: 16,
              borderColor: '#E8A838',
            }
          : {
              id,
              type: 'shape',
              name: 'Kartu Latar',
              visible: true,
              x: 0.5,
              y: 0.5,
              startTime: 0,
              endTime: maxDur,
              opacity: 0.85,
              rotation: 0,
              animation: 'fade',
              shape: 'card',
              width: 0.45,
              height: 0.18,
              bgColor: 'rgba(15, 20, 40, 0.8)',
              borderColor: '#E8A838',
              borderRadius: 20,
            };
    updateActiveSceneLayers((prev) => [...prev, newLayer], { immediateUndo: true });
    setSelectedLayerId(id);
    setLeftTab('layers');
  };

  const handleDeleteLayer = useCallback(
    (id: string) => {
      updateActiveSceneLayers((prev) => prev.filter((l) => l.id !== id), { immediateUndo: true });
      setSelectedLayerId((cur) => (cur === id ? null : cur));
    },
    [updateActiveSceneLayers],
  );

  const handleDuplicateLayer = (id: string) => {
    const list = stageLayers;
    const src = list.find((l) => l.id === id);
    if (!src) return;
    const copy: EditableLayer = {
      ...src,
      id: `${src.type}-${Date.now().toString(36)}`,
      name: `${src.name} (Salin)`,
      x: Math.min(0.9, src.x + 0.04),
      y: Math.min(0.9, src.y + 0.04),
    };
    updateActiveSceneLayers((prev) => [...prev, copy], { immediateUndo: true });
    setSelectedLayerId(copy.id);
  };

  const handleReorderLayer = (id: string, dir: 'up' | 'down') => {
    updateActiveSceneLayers(
      (prev) => {
        const idx = prev.findIndex((l) => l.id === id);
        if (idx < 0) return prev;
        const target = dir === 'up' ? idx - 1 : idx + 1;
        if (target < 0 || target >= prev.length) return prev;
        const next = [...prev];
        const [item] = next.splice(idx, 1);
        next.splice(target, 0, item);
        return next;
      },
      { immediateUndo: true },
    );
  };

  // Smart keyboard shortcuts for layer editing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        !target ||
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;
      if (isEditable) return;

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedoLayers();
        else handleUndoLayers();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedoLayers();
        return;
      }
      if (!selectedLayerId) return;
      if (e.key === 'Escape') {
        setSelectedLayerId(null);
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteLayer(selectedLayerId);
        return;
      }
      const step = e.shiftKey ? 0.04 : 0.01;
      const cur = stageLayersRef.current.find((l) => l.id === selectedLayerId);
      if (!cur) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleMoveLayer(selectedLayerId, Math.max(0.05, Number((cur.x - step).toFixed(3))), cur.y);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleMoveLayer(selectedLayerId, Math.min(0.95, Number((cur.x + step).toFixed(3))), cur.y);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleMoveLayer(selectedLayerId, cur.x, Math.max(0.05, Number((cur.y - step).toFixed(3))));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleMoveLayer(selectedLayerId, cur.x, Math.min(0.95, Number((cur.y + step).toFixed(3))));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedLayerId, handleDeleteLayer, handleMoveLayer, handleUndoLayers, handleRedoLayers]);

  const handleSelectLayerFromCanvas = (id: string | null) => {
    setSelectedLayerId(id);
    if (id && leftTab !== 'layers') {
      setLeftTab('layers');
    }
  };

  const handleAddAssets = async (files: FileList | File[]) => {
    const list = Array.from(files).slice(0, 6);
    const added: UploadedAsset[] = [];
    for (const file of list) {
      const id = `img${nextAssetIdxRef.current++}`;
      const asset = await readImageFileAsAsset(file, id);
      if (asset) added.push(asset);
    }
    if (added.length > 0) {
      setAssets((prev) => [...prev, ...added].slice(-6));
    }
  };

  const handleRemoveAsset = (id: string) => {
    setAssets((prev) => prev.filter((a) => a.id !== id));
  };

  const handleToggleAssetAttach = (id: string) => {
    setAssets((prev) =>
      prev.map((a) => (a.id === id ? { ...a, attachedToAi: !a.attachedToAi } : a)),
    );
  };

  const handleUseAssetWithAi = (asset: UploadedAsset) => {
    setAssets((prev) =>
      prev.map((a) => (a.id === asset.id ? { ...a, attachedToAi: true } : a)),
    );
    setPrefillPrompt(
      `Masukkan gambar images.${asset.id} ("${asset.name}") ke dalam layer animasi yang relevan dengan efek gerak halus, tambah judul dan fakta menarik.`,
    );
    setLeftTab('ai');
  };

  const handleSelectPreset = (preset: MotionPreset) => {
    activePresetRef.current = preset;
    stopAudio();
    chapterTtsCacheRef.current = {};
    liveAudioRef.current?.invalidate();
    setTitle(preset.title);
    setCode(preset.code);
    setLayers(preset.layers ? preset.layers.map((l) => ({ ...l })) : []);
    setScenes(preset.scenes ? preset.scenes.map((s) => ({ ...s, layers: s.layers.map((l) => ({ ...l })) })) : []);
    setSelectedLayerId(null);
    setMode(preset.mode);
    setAiTargetMode(preset.mode);
    if (preset.style) setStyle(preset.style);
    setAspect(preset.aspect);
    setDuration(preset.duration);
    setSceneCount(recommendSceneCount(preset.duration));
    // Clear old voiceover so previous video's audio NEVER bleeds onto the new preset!
    setAudioState((prev) => ({
      ...prev,
      ttsText: preset.narrationSuggestion,
      ttsBuffer: null,
      ttsBase64: null,
      ttsMimeType: null,
      ttsOffset: 0.15,
      ttsEngineUsed: null,
      ttsNote: preset.scenes && preset.scenes.length > 0
        ? 'Klik "Buat & Sambung Suara TTS" di tab Suara untuk menyinkronkan narasi ke setiap babak.'
        : null,
      musicPreset: preset.musicPreset,
    }));
    setCurrentTime(0);
    setRunNonce((n) => n + 1);
    setIsPlaying(true);
  };

  const handleStageCodeChange = (nextCode: string) => {
    if (activeScene) {
      const targetId = activeScene.id;
      setScenes((prev) =>
        prev.map((s) => (s.id === targetId ? { ...s, code: nextCode } : s)),
      );
    } else {
      setCode(nextCode);
    }
  };

  const handleRunCode = () => {
    const detected = detectCodeMode(stageCode, stageMode);
    if (activeScene) {
      const targetId = activeScene.id;
      setScenes((prev) =>
        prev.map((s) => (s.id === targetId ? { ...s, mode: detected } : s)),
      );
    } else if (detected !== mode) {
      setMode(detected);
    }
    setRunNonce((n) => n + 1);
  };

  const handleResetCode = () => {
    handleSelectPreset(activePresetRef.current);
  };

  const handleSelectScene = (sceneId: string) => {
    const target = scenes.find((s) => s.id === sceneId);
    if (!target) return;
    handleScrub(target.startTime + 0.01);
    setSelectedLayerId(target.layers[0]?.id ?? null);
  };

  // Real Direct Scene / Revision OR Multi-Scene Storyboard -> Per-Chapter Code + Per-Chapter TTS Sync!
  const handleSendPrompt = async (prompt: string, action: 'new' | 'edit' = 'new') => {
    const attached = assets.filter((a) => a.attachedToAi);
    lastTopicRef.current = prompt;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
      attachedImages: attached.map((a) => ({ id: a.id, name: a.name, dataUrl: a.dataUrl })),
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsPlaying(false);
    stopAudio();
    setSelectedLayerId(null);

    const assetPayload = attached.map((a) => ({
      id: a.id,
      name: a.name,
      mimeType: a.mimeType,
      dataBase64: a.dataBase64,
      width: a.width,
      height: a.height,
    }));

    // Direct /api/ai/generate path: used when revising the active scene OR when sceneCount === 1
    // so the user's exact words are NEVER distorted or thrown away by a storyboard rewrite!
    if (action === 'edit' || sceneCount === 1) {
      const editingScene = action === 'edit' ? activeScene : null;
      const targetDuration = editingScene
        ? Math.max(2, Number((editingScene.endTime - editingScene.startTime).toFixed(2)))
        : duration;
      const requestedMode =
        editingScene?.mode || (aiTargetMode === 'mixed' ? 'canvas2d' : aiTargetMode);

      if (action === 'new') {
        setScenes([]);
        chapterTtsCacheRef.current = {};
        liveAudioRef.current?.invalidate();
        setAudioState((prev) => ({
          ...prev,
          ttsBuffer: null,
          ttsBase64: null,
          ttsMimeType: null,
          ttsEngineUsed: null,
          ttsNote: null,
        }));
      }
      setIsGenerating(true);
      setGenerationStatus(
        action === 'edit'
          ? `Merevisi babak "${editingScene?.title || title}" sesuai prompt...`
          : `Membuat adegan fokus sesuai prompt (${targetDuration} detik)...`,
      );

      try {
        const resp = await fetch('/api/ai/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            currentCode: action === 'edit' ? stageCode : '',
            currentLayers: action === 'edit' ? stageLayers : [],
            mode: requestedMode,
            style,
            provider,
            customConfig,
            duration: targetDuration,
            width: stageWidth,
            height: stageHeight,
            history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
            assets: assetPayload,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Gagal membuat animasi.');

        const detected = detectCodeMode(data.code || '', data.mode || requestedMode);
        const nextLayers = Array.isArray(data.layers) ? data.layers : [];
        const nextNarration = String(data.narrationSuggestion || '');

        if (editingScene) {
          setScenes((prev) =>
            prev.map((sc) =>
              sc.id === editingScene.id
                ? {
                    ...sc,
                    title: data.title || sc.title,
                    code: data.code,
                    mode: detected,
                    layers: nextLayers,
                    narration: nextNarration || sc.narration,
                    providerUsed: data.providerUsed,
                    status: 'ready',
                    error: undefined,
                  }
                : sc,
            ),
          );
          setCurrentTime(editingScene.startTime + 0.05);
        } else {
          setTitle(data.title || title);
          setCode(data.code);
          setLayers(nextLayers);
          setMode(detected);
          if (aiTargetMode !== 'mixed') setAiTargetMode(detected);
          setScenes([
            {
              id: `scene-1-${Date.now().toString(36).slice(-4)}`,
              title: data.title || 'Adegan Utama',
              visualPrompt: prompt,
              narration: nextNarration,
              startTime: 0,
              endTime: duration,
              mode: detected,
              code: data.code,
              layers: nextLayers,
              providerUsed: data.providerUsed,
              status: 'ready',
            },
          ]);
          if (nextNarration) {
            setAudioState((prev) => ({
              ...prev,
              ttsText: nextNarration,
              musicPreset: data.musicPreset || prev.musicPreset,
            }));
          } else if (data.musicPreset) {
            setAudioState((prev) => ({ ...prev, musicPreset: data.musicPreset }));
          }
          setCurrentTime(0);
        }
        setRunNonce((n) => n + 1);
        setIsPlaying(true);

        if (audioStateRef.current.autoSyncTts && audioStateRef.current.ttsEngine !== 'browser' && nextNarration) {
          try {
            const ttsRes = await synthesizeSingleTts(nextNarration);
            if (ttsRes) {
              if (editingScene) {
                // Keep all other chapters' cached audio intact and re-fit/re-stitch cleanly!
                chapterTtsCacheRef.current[editingScene.id] = {
                  narration: nextNarration.trim(),
                  buffer: ttsRes.buffer,
                };
                const updatedScenes = scenesRef.current.map((s) =>
                  s.id === editingScene.id ? { ...s, narration: nextNarration } : s,
                );
                const buffersById: Record<string, AudioBuffer | undefined> = {};
                for (const sc of updatedScenes) {
                  const cached = chapterTtsCacheRef.current[sc.id];
                  if (cached) buffersById[sc.id] = cached.buffer;
                }
                const fitted = fitScenesToChapterAudios(updatedScenes, buffersById);
                const stitched = await stitchChapterAudioBuffers(
                  fitted.chapterAudios,
                  fitted.totalDuration,
                  48000,
                );
                if (stitched) {
                  scenesRef.current = fitted.scenes;
                  setScenes(fitted.scenes);
                  setDuration(fitted.totalDuration);
                  const newEdited = fitted.scenes.find((s) => s.id === editingScene.id);
                  const startAt = newEdited ? newEdited.startTime : 0;
                  const nextAudio: AudioTrackState = {
                    ...audioStateRef.current,
                    ttsText: fitted.scenes.map((s) => s.narration).filter(Boolean).join(' '),
                    ttsBuffer: stitched,
                    ttsBase64: null,
                    ttsMimeType: null,
                    ttsOffset: 0,
                    ttsEngineUsed: `${ttsRes.engineUsed}-per-babak`,
                    ttsNote: `Babak direvisi & suara semua babak tersinkron (${fitted.totalDuration.toFixed(1)} dtk).`,
                    muted: false,
                  };
                  setAudioState(nextAudio);
                  liveAudioRef.current?.invalidate();
                  setCurrentTime(startAt);
                  playStartPerfRef.current = performance.now();
                  playStartTimeRef.current = startAt;
                  startSyncedAudio(nextAudio, fitted.totalDuration, startAt);
                }
              } else {
                const offset = 0.12;
                const neededDur = Math.ceil(offset + ttsRes.buffer.duration + 0.6);
                const finalDur = neededDur > durationRef.current ? Math.min(3600, neededDur) : durationRef.current;
                if (finalDur > durationRef.current) setDuration(finalDur);
                const nextAudio: AudioTrackState = {
                  ...audioStateRef.current,
                  ttsText: nextNarration,
                  ttsBuffer: ttsRes.buffer,
                  ttsBase64: ttsRes.base64,
                  ttsMimeType: ttsRes.mimeType,
                  ttsOffset: offset,
                  ttsEngineUsed: ttsRes.engineUsed,
                  ttsNote: `Suara tersambung (${ttsRes.buffer.duration.toFixed(1)} dtk).`,
                  muted: false,
                };
                setAudioState(nextAudio);
                liveAudioRef.current?.invalidate();
                setCurrentTime(0);
                playStartPerfRef.current = performance.now();
                playStartTimeRef.current = 0;
                startSyncedAudio(nextAudio, finalDur, 0);
              }
            }
          } catch {
            // Non-blocking TTS error
          }
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            title: data.title || title,
            content: data.summary || (action === 'edit' ? 'Babak berhasil direvisi sesuai permintaan.' : 'Adegan selesai dibuat sesuai prompt.'),
            mode: detected,
            style,
            providerUsed: data.providerUsed,
            layerCount: nextLayers.length,
            sceneCount: editingScene ? scenes.length : 1,
            narrationSuggestion: nextNarration,
            musicPreset: data.musicPreset,
            timestamp: Date.now(),
          },
        ]);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Gagal menghubungi AI.';
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            content: msg,
            timestamp: Date.now(),
            isError: true,
          },
        ]);
      } finally {
        setIsGenerating(false);
        setGenerationStatus(null);
      }
      return;
    }

    setScenes([]);
    chapterTtsCacheRef.current = {};
    liveAudioRef.current?.invalidate();
    setAudioState((prev) => ({
      ...prev,
      ttsBuffer: null,
      ttsBase64: null,
      ttsMimeType: null,
      ttsEngineUsed: null,
      ttsNote: null,
    }));
    setIsGenerating(true);
    setGenerationStatus(`Menyusun storyboard ${sceneCount} babak unik...`);

    try {
      // Step 1: Plan N distinct non-repeating scenes covering 0..duration
      const sbResp = await fetch('/api/ai/storyboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          duration,
          sceneCount,
          mode: aiTargetMode,
          style,
          provider,
          customConfig,
          assets: assetPayload,
          lang: audioStateRef.current.ttsLang,
        }),
      });
      const sbData = await sbResp.json();
      if (!sbResp.ok) throw new Error(sbData.error || 'Gagal menyusun storyboard.');

      const planned: MotionScene[] = (sbData.scenes || []).map((s: MotionScene) => ({
        ...s,
        code: '',
        layers: [],
        status: 'planned' as const,
      }));
      if (planned.length === 0) throw new Error('Storyboard kosong.');

      setTitle(sbData.title || title);
      if (sbData.musicPreset) {
        setAudioState((prev) => ({ ...prev, musicPreset: sbData.musicPreset }));
      }
      setScenes(planned);

      // Step 2: Generate REAL unique animation code + editable layers for EVERY single chapter
      const completed: MotionScene[] = [...planned];
      const previousTitles: string[] = [];
      let lastProviderUsed = sbData.providerUsed || provider;

      for (let i = 0; i < completed.length; i++) {
        const sc = completed[i];
        const scDur = Math.max(2, Number((sc.endTime - sc.startTime).toFixed(2)));
        setGenerationStatus(`Membuat Babak ${i + 1}/${completed.length}: ${sc.title}...`);

        completed[i] = { ...sc, status: 'generating' };
        setScenes([...completed]);

        try {
          const scResp = await fetch('/api/ai/scene', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sceneTitle: sc.title,
              visualPrompt: sc.visualPrompt || prompt,
              narration: sc.narration,
              overallTopic: prompt,
              sceneIndex: i,
              totalScenes: completed.length,
              previousTitles,
              mode: sc.mode || aiTargetMode,
              style,
              duration: scDur,
              width: stageWidth,
              height: stageHeight,
              provider,
              customConfig,
              assets: assetPayload,
            }),
          });
          const scData = await scResp.json();
          if (!scResp.ok) throw new Error(scData.error || 'Gagal membuat babak.');

          const detected = detectCodeMode(scData.code || '', scData.mode || sc.mode);
          lastProviderUsed = scData.providerUsed || lastProviderUsed;
          completed[i] = {
            ...sc,
            title: scData.title || sc.title,
            summary: scData.summary,
            mode: detected,
            code: scData.code,
            layers: Array.isArray(scData.layers) ? scData.layers : [],
            narration: scData.narrationSuggestion || sc.narration,
            providerUsed: scData.providerUsed,
            status: 'ready',
            error: undefined,
          };
          previousTitles.push(completed[i].title);
          setScenes([...completed]);

          if (i === 0) {
            setCode(completed[0].code);
            setLayers(completed[0].layers);
            setMode(completed[0].mode);
            if (aiTargetMode !== 'mixed') {
              setAiTargetMode(completed[0].mode);
            }
            setCurrentTime(0);
            setRunNonce((n) => n + 1);
          }
        } catch (scErr: unknown) {
          const msg = scErr instanceof Error ? scErr.message : 'Gagal membuat kode babak.';
          completed[i] = { ...sc, status: 'error', error: msg };
          setScenes([...completed]);
        }
      }

      const readyCount = completed.filter((s) => s.status === 'ready').length;
      if (readyCount === 0) {
        const firstErr = completed.find((s) => s.error)?.error || 'Semua babak gagal dibuat oleh AI.';
        throw new Error(firstErr);
      }

      const combinedNarration = completed.map((s) => s.narration).filter(Boolean).join(' ');
      if (combinedNarration) {
        setAudioState((prev) => ({ ...prev, ttsText: combinedNarration }));
      }

      // Step 3: Real per-chapter TTS stitching with auto-fitted visual durations (ZERO overlap & ZERO cut-off!)
      if (audioStateRef.current.autoSyncTts && audioStateRef.current.ttsEngine !== 'browser' && readyCount > 0) {
        const buffersById: Record<string, AudioBuffer | undefined> = {};
        for (let i = 0; i < completed.length; i++) {
          const sc = completed[i];
          if (!sc.narration?.trim()) continue;
          setGenerationStatus(`Menyambung suara TTS Babak ${i + 1}/${completed.length}...`);
          try {
            const ttsRes = await synthesizeSingleTts(sc.narration);
            if (ttsRes) {
              chapterTtsCacheRef.current[sc.id] = {
                narration: sc.narration.trim(),
                buffer: ttsRes.buffer,
              };
              buffersById[sc.id] = ttsRes.buffer;
            }
          } catch {
            // Skip failed single chapter TTS without blocking video
          }
        }

        const fitted = fitScenesToChapterAudios(completed, buffersById);
        if (fitted.chapterAudios.length > 0) {
          const stitched = await stitchChapterAudioBuffers(
            fitted.chapterAudios,
            fitted.totalDuration,
            48000,
          );
          if (stitched) {
            scenesRef.current = fitted.scenes;
            setScenes(fitted.scenes);
            setDuration(fitted.totalDuration);
            const nextAudio: AudioTrackState = {
              ...audioStateRef.current,
              ttsText: combinedNarration,
              ttsBuffer: stitched,
              ttsBase64: null,
              ttsMimeType: null,
              ttsOffset: 0,
              ttsEngineUsed: `${audioStateRef.current.ttsEngine}-per-babak`,
              ttsNote: `Suara tersinkron ke ${fitted.chapterAudios.length} babak (${fitted.totalDuration.toFixed(1)} dtk, tanpa tumpang tindih).`,
              muted: false,
            };
            setAudioState(nextAudio);
            liveAudioRef.current?.invalidate();
            setCurrentTime(0);
            playStartPerfRef.current = performance.now();
            playStartTimeRef.current = 0;
            setIsPlaying(true);
            startSyncedAudio(nextAudio, fitted.totalDuration, 0);
          }
        } else {
          setCurrentTime(0);
          setIsPlaying(true);
        }
      } else {
        setCurrentTime(0);
        setIsPlaying(true);
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        title: sbData.title || title,
        content: `${readyCount} dari ${completed.length} babak unik berhasil dibuat sesuai durasi ${duration} detik tanpa pengulangan adegan.`,
        mode: completed[0]?.mode || (aiTargetMode === 'mixed' ? 'canvas2d' : aiTargetMode),
        style,
        providerUsed: lastProviderUsed,
        sceneCount: readyCount,
        narrationSuggestion: combinedNarration,
        musicPreset: sbData.musicPreset,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi AI.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: msg,
          timestamp: Date.now(),
          isError: true,
        },
      ]);
    } finally {
      setIsGenerating(false);
      setGenerationStatus(null);
    }
  };

  const handleRegenerateScene = async (sceneId: string) => {
    const idx = scenes.findIndex((s) => s.id === sceneId);
    if (idx < 0 || isGenerating) return;
    const sc = scenes[idx];
    const scDur = Math.max(2, Number((sc.endTime - sc.startTime).toFixed(2)));
    const attached = assets.filter((a) => a.attachedToAi);

    setIsGenerating(true);
    setGenerationStatus(`Membuat ulang Babak ${idx + 1}: ${sc.title}...`);
    setScenes((prev) => prev.map((s) => (s.id === sceneId ? { ...s, status: 'generating', error: undefined } : s)));

    try {
      const resp = await fetch('/api/ai/scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sceneTitle: sc.title,
          visualPrompt: `${sc.visualPrompt || sc.title} (buat variasi visual yang lebih segar & berbeda)`,
          narration: sc.narration,
          overallTopic: lastTopicRef.current || title,
          sceneIndex: idx,
          totalScenes: scenes.length,
          previousTitles: scenes.filter((_, i) => i !== idx).map((s) => s.title),
          mode: sc.mode || aiTargetMode,
          style,
          duration: scDur,
          width: stageWidth,
          height: stageHeight,
          provider,
          customConfig,
          assets: attached.map((a) => ({
            id: a.id,
            name: a.name,
            mimeType: a.mimeType,
            dataBase64: a.dataBase64,
            width: a.width,
            height: a.height,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal membuat ulang babak.');

      const detected = detectCodeMode(data.code || '', data.mode || sc.mode);
      setScenes((prev) =>
        prev.map((s) =>
          s.id === sceneId
            ? {
                ...s,
                title: data.title || s.title,
                code: data.code,
                mode: detected,
                layers: Array.isArray(data.layers) ? data.layers : [],
                narration: data.narrationSuggestion || s.narration,
                providerUsed: data.providerUsed,
                status: 'ready',
                error: undefined,
              }
            : s,
        ),
      );
      setCurrentTime(sc.startTime + 0.05);
      setRunNonce((n) => n + 1);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat ulang babak.';
      setScenes((prev) => prev.map((s) => (s.id === sceneId ? { ...s, status: 'error', error: msg } : s)));
    } finally {
      setIsGenerating(false);
      setGenerationStatus(null);
    }
  };

  const handleApplyNarration = (text: string, musicPreset?: MusicPreset) => {
    setAudioState((prev) => ({
      ...prev,
      ttsText: text,
      musicPreset: musicPreset ?? prev.musicPreset,
    }));
    setLeftTab('audio');
  };

  const handleAudioChange = (patch: Partial<AudioTrackState>) => {
    setAudioState((prev) => ({ ...prev, ...patch }));
  };

  const handlePreviewMix = async () => {
    setCurrentTime(0);
    playStartPerfRef.current = performance.now();
    playStartTimeRef.current = 0;
    setIsPlaying(true);
    startSyncedAudio(audioState, duration, 0);
  };

  const handleOpenExport = () => {
    stopAudio();
    setIsPlaying(false);
    setExportOpen(true);
  };

  const ttsStartPct = Math.min(100, (audioState.ttsOffset / Math.max(0.1, duration)) * 100);
  const ttsWidthPct = audioState.ttsBuffer
    ? Math.min(100 - ttsStartPct, (audioState.ttsBuffer.duration / Math.max(0.1, duration)) * 100)
    : 0;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#0D0F12] text-[#F1F5F9]">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-8 px-5 h-13 border-b border-[#252A34] bg-[#111419] shrink-0">
        <a
          href="#studio"
          onClick={(e) => {
            e.preventDefault();
            setGalleryOpen(false);
          }}
          className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0"
        >
          Gerak Studio
        </a>

        <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#94A3B8]">
          <button
            onClick={() => setGalleryOpen(false)}
            className="text-[#F1F5F9] hover:text-[#E8A838] transition-colors whitespace-nowrap shrink-0"
          >
            Studio
          </button>
          <button
            onClick={() => {
              setGalleryTab('presets');
              setGalleryOpen(true);
            }}
            className="hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
          >
            Preset
          </button>
          <button
            onClick={() => {
              setGalleryTab('stack');
              setGalleryOpen(true);
            }}
            className="hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
          >
            Stack Gratis
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleOpenExport}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#E8A838] hover:bg-[#F0B84F] text-[#0D0F12] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Film className="w-3.5 h-3.5" />
            Ekspor MP4
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex flex-1 min-h-0 flex-col lg:flex-row overflow-hidden">
        <aside className="flex flex-col w-full lg:w-[420px] xl:w-[455px] h-[45vh] lg:h-full border-b lg:border-b-0 lg:border-r border-[#252A34] bg-[#14171C] shrink-0 min-h-0">
          <div className="grid grid-cols-5 gap-0.5 p-1.5 border-b border-[#252A34] shrink-0">
            <button
              onClick={() => setLeftTab('ai')}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 rounded-md text-[10px] sm:text-[11px] font-medium transition-colors whitespace-nowrap ${
                leftTab === 'ai' ? 'bg-[#252A34] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E8A838] shrink-0" />
              AI
            </button>
            <button
              onClick={() => setLeftTab('layers')}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 rounded-md text-[10px] sm:text-[11px] font-medium transition-colors whitespace-nowrap ${
                leftTab === 'layers' ? 'bg-[#252A34] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-[#E8A838] shrink-0" />
              Layer
            </button>
            <button
              onClick={() => setLeftTab('media')}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 rounded-md text-[10px] sm:text-[11px] font-medium transition-colors whitespace-nowrap ${
                leftTab === 'media' ? 'bg-[#252A34] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 text-[#E8A838] shrink-0" />
              Foto{assets.length > 0 ? ` ${assets.length}` : ''}
            </button>
            <button
              onClick={() => setLeftTab('code')}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 rounded-md text-[10px] sm:text-[11px] font-medium transition-colors whitespace-nowrap ${
                leftTab === 'code' ? 'bg-[#252A34] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 text-[#E8A838] shrink-0" />
              Kode
            </button>
            <button
              onClick={() => setLeftTab('audio')}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 rounded-md text-[10px] sm:text-[11px] font-medium transition-colors whitespace-nowrap ${
                leftTab === 'audio' ? 'bg-[#252A34] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5 text-[#E8A838] shrink-0" />
              Suara
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-hidden">
            {leftTab === 'ai' && (
              <AiAssistantPanel
                messages={messages}
                scenes={scenes}
                activeSceneId={activeScene?.id ?? null}
                targetMode={aiTargetMode}
                style={style}
                provider={provider}
                customConfig={customConfig}
                aspect={aspect}
                customWidth={customWidth}
                customHeight={customHeight}
                stageWidth={stageWidth}
                stageHeight={stageHeight}
                duration={duration}
                sceneCount={sceneCount}
                autoSyncTts={audioState.autoSyncTts}
                assets={assets}
                isGenerating={isGenerating}
                generationStatus={generationStatus}
                hasGeneratedResult={readyScenes.length > 0 || messages.some((m) => m.role === 'assistant' && !m.isError)}
                prefillPrompt={prefillPrompt}
                onClearPrefill={() => setPrefillPrompt(null)}
                onTargetModeChange={setAiTargetMode}
                onStyleChange={setStyle}
                onProviderChange={setProvider}
                onCustomConfigChange={(patch) => setCustomConfig((p) => ({ ...p, ...patch }))}
                onAspectChange={setAspect}
                onCustomWidthChange={setCustomWidth}
                onCustomHeightChange={setCustomHeight}
                onDurationChange={(v) => {
                  setDuration(v);
                  if (currentTime > v) setCurrentTime(v);
                }}
                onSceneCountChange={setSceneCount}
                onAutoSyncTtsChange={(val) => handleAudioChange({ autoSyncTts: val })}
                onAddAssets={handleAddAssets}
                onToggleAssetAttach={handleToggleAssetAttach}
                onSendPrompt={handleSendPrompt}
                onSelectScene={handleSelectScene}
                onRegenerateScene={handleRegenerateScene}
                onOpenLayers={() => setLeftTab('layers')}
                onOpenExport={handleOpenExport}
                onApplyNarration={handleApplyNarration}
              />
            )}
            {leftTab === 'layers' && (
              <LayerEditorPanel
                layers={stageLayers}
                selectedLayerId={selectedLayerId}
                assets={assets}
                duration={stageDuration}
                currentTime={stageTime}
                chapterTitle={activeScene?.title}
                canUndo={canUndoLayers}
                canRedo={canRedoLayers}
                onUndo={handleUndoLayers}
                onRedo={handleRedoLayers}
                onAutoTidy={handleAutoTidyLayers}
                onApplyStyleToAll={handleApplyTextStyleToAll}
                onSelect={setSelectedLayerId}
                onChangeLayer={handleChangeLayer}
                onAddLayer={handleAddLayer}
                onDeleteLayer={handleDeleteLayer}
                onDuplicateLayer={handleDuplicateLayer}
                onReorderLayer={handleReorderLayer}
                onJumpToTime={(localT) =>
                  handleScrub(activeScene ? activeScene.startTime + localT : localT)
                }
                onGoToMedia={() => setLeftTab('media')}
              />
            )}
            {leftTab === 'media' && (
              <MediaAssetsPanel
                assets={assets}
                onAddAssets={handleAddAssets}
                onRemoveAsset={handleRemoveAsset}
                onToggleAttach={handleToggleAssetAttach}
                onUseWithAi={handleUseAssetWithAi}
              />
            )}
            {leftTab === 'code' && (
              <CodeEditorPanel
                code={stageCode}
                mode={stageMode}
                onChange={handleStageCodeChange}
                onModeChange={(next) => {
                  const detected = detectCodeMode(stageCode, stageMode);
                  if (next !== detected) {
                    const match = MOTION_PRESETS.find((p) => p.mode === next);
                    if (match) {
                      handleSelectPreset(match);
                      return;
                    }
                  }
                  if (activeScene) {
                    setScenes((prev) =>
                      prev.map((s) => (s.id === activeScene.id ? { ...s, mode: next } : s)),
                    );
                  } else {
                    setMode(next);
                  }
                  setAiTargetMode(next);
                  setRunNonce((n) => n + 1);
                }}
                onRun={handleRunCode}
                onReset={handleResetCode}
              />
            )}
            {leftTab === 'audio' && (
              <AudioPanel
                audioState={audioState}
                provider={provider}
                title={title}
                code={stageCode}
                duration={duration}
                onChange={handleAudioChange}
                onGenerateTts={handleGenerateAndConnectTts}
                isGeneratingTts={isGeneratingTts}
                onPreviewMix={handlePreviewMix}
                onStopMix={stopAudio}
                isPreviewingMix={isPreviewingMix}
              />
            )}
          </div>
        </aside>

        {/* Right Stage & Timeline */}
        <section className="flex flex-col flex-1 min-w-0 min-h-0 bg-[#0D0F12]">
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2 border-b border-[#252A34] bg-[#111419] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="Judul proyek"
                className="bg-transparent text-xs font-semibold text-[#F1F5F9] focus:outline-none focus:border-b focus:border-[#E8A838] truncate max-w-[160px] sm:max-w-[220px]"
              />
              {activeScene && (
                <span className="text-[11px] text-[#FDE68A] truncate hidden md:inline">
                  · {activeScene.title}
                </span>
              )}
              <span className="text-[11px] text-[#64748B] whitespace-nowrap hidden xl:inline font-mono-tabular">
                {stageWidth}×{stageHeight}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                value={aspect}
                onChange={(e) => setAspect(e.target.value as AspectPreset)}
                aria-label="Rasio layar"
                className="bg-[#0D0F12] border border-[#252A34] rounded-md px-2 py-1 text-[11px] font-medium text-[#E2E8F0] focus:outline-none focus:border-[#E8A838]"
              >
                <option value="16:9">16:9 YouTube</option>
                <option value="9:16">9:16 Reels/Shorts</option>
                <option value="1:1">1:1 Kotak</option>
                <option value="4:5">4:5 Feed</option>
                <option value="21:9">21:9 Bioskop</option>
                <option value="custom">Kustom W×H</option>
              </select>

              {aspect === 'custom' && (
                <div className="flex items-center gap-1 bg-[#0D0F12] border border-[#252A34] rounded-md px-2 py-1 text-[11px] font-mono-tabular">
                  <input
                    type="number"
                    min={240}
                    max={3840}
                    value={customWidth}
                    onChange={(e) => setCustomWidth(Math.min(3840, Math.max(240, Number(e.target.value) || 1280)))}
                    aria-label="Lebar piksel kustom"
                    className="w-12 bg-transparent text-[#E2E8F0] text-center focus:outline-none"
                  />
                  <span className="text-[#64748B]">×</span>
                  <input
                    type="number"
                    min={240}
                    max={3840}
                    value={customHeight}
                    onChange={(e) => setCustomHeight(Math.min(3840, Math.max(240, Number(e.target.value) || 720)))}
                    aria-label="Tinggi piksel kustom"
                    className="w-12 bg-transparent text-[#E2E8F0] text-center focus:outline-none"
                  />
                </div>
              )}

              <select
                value={fps}
                onChange={(e) => setFps(Number(e.target.value))}
                aria-label="Frame rate"
                className="bg-[#0D0F12] border border-[#252A34] rounded-md px-2 py-1 text-[11px] font-mono-tabular text-[#E2E8F0] focus:outline-none focus:border-[#E8A838]"
              >
                <option value={24}>24 fps</option>
                <option value={30}>30 fps</option>
                <option value={60}>60 fps</option>
              </select>

              <div className="flex items-center gap-1 bg-[#0D0F12] border border-[#252A34] rounded-md px-2 py-1 text-[11px]">
                <input
                  type="number"
                  min={4}
                  max={3600}
                  step={1}
                  value={duration}
                  onChange={(e) => {
                    const v = Math.min(3600, Math.max(4, Number(e.target.value) || 10));
                    setDuration(v);
                    setSceneCount(recommendSceneCount(v));
                    if (currentTime > v) setCurrentTime(v);
                  }}
                  aria-label="Durasi video bebas dalam detik"
                  className="w-11 bg-transparent font-mono-tabular text-[#E2E8F0] text-center focus:outline-none"
                />
                <span className="text-[#64748B]">dtk</span>
              </div>
            </div>
          </div>

          <PreviewStage
            sceneKey={activeScene?.id ?? 'single'}
            code={stageCode}
            mode={stageMode}
            width={stageWidth}
            height={stageHeight}
            duration={stageDuration}
            currentTime={stageTime}
            runNonce={runNonce}
            assets={assets}
            layers={stageLayers}
            selectedLayerId={selectedLayerId}
            onSelectLayer={handleSelectLayerFromCanvas}
            onMoveLayer={handleMoveLayer}
            onPatchLayer={handleChangeLayer}
            onError={setStageError}
            onReload={() => setRunNonce((n) => n + 1)}
            isGenerating={isGenerating && readyScenes.length === 0}
            generationStatus={generationStatus}
          />

          <div className="px-4 py-3 border-t border-[#252A34] bg-[#111419] shrink-0 space-y-2">
            {/* Multi-scene interactive chapter strip */}
            {scenes.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {scenes.map((sc, idx) => {
                  const pct = Math.max(6, ((sc.endTime - sc.startTime) / Math.max(0.1, duration)) * 100);
                  const active = activeScene?.id === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleSelectScene(sc.id)}
                      title={`Babak ${idx + 1}: ${sc.title} (${sc.mode === 'threejs' ? '3D' : '2D'})`}
                      style={{ flexGrow: pct, flexBasis: 0 }}
                      className={`min-w-[54px] h-6 px-2 rounded text-[10px] font-medium truncate border transition-colors ${
                        active
                          ? 'bg-[#E8A838]/20 border-[#E8A838] text-[#FDE68A]'
                          : sc.status === 'ready' || sc.code
                            ? 'bg-[#181C23] border-[#252A34] text-[#CBD5E1] hover:border-[#3A4252]'
                            : sc.status === 'generating'
                              ? 'bg-[#181C23] border-[#E8A838]/40 text-[#E8A838]'
                              : sc.status === 'error'
                                ? 'bg-[#1F1215] border-[#7F1D1D] text-[#FCA5A5]'
                                : 'bg-[#0D0F12] border-[#252A34] text-[#64748B]'
                      }`}
                    >
                      {idx + 1}. {sc.title}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? 'Jeda' : 'Putar'}
                  className="w-8 h-8 flex items-center justify-center rounded-md bg-[#E8A838] hover:bg-[#F0B84F] text-[#0D0F12] transition-colors"
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                </button>
                <button
                  onClick={handleRestart}
                  title="Ulangi dari awal bersama audio"
                  className="p-2 rounded-md text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1E232B] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setLoop((l) => !l)}
                  title={loop ? 'Loop aktif' : 'Loop nonaktif'}
                  className={`p-2 rounded-md transition-colors ${
                    loop ? 'text-[#E8A838] bg-[#252A34]' : 'text-[#64748B] hover:text-[#CBD5E1]'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    const nextMuted = !audioState.muted;
                    handleAudioChange({ muted: nextMuted });
                    if (nextMuted) stopAudio();
                  }}
                  title={audioState.muted ? 'Aktifkan suara' : 'Bisukan suara'}
                  className={`p-2 rounded-md transition-colors ${
                    audioState.muted ? 'text-[#F87171]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {audioState.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="font-mono-tabular text-xs text-[#E2E8F0] whitespace-nowrap shrink-0">
                <span>{formatTimecode(currentTime)}</span>
                <span className="text-[#475569] mx-1">/</span>
                <span className="text-[#94A3B8]">{formatTimecode(duration)}</span>
              </div>

              <div className="flex-1 relative flex items-center min-w-0">
                <input
                  type="range"
                  min={0}
                  max={duration}
                  step={Math.max(0.02, duration / 1000)}
                  value={currentTime}
                  onChange={(e) => handleScrub(Number(e.target.value))}
                  aria-label="Timeline waktu animasi"
                  className="w-full studio-slider relative z-10"
                />
              </div>

              <button
                onClick={() => {
                  setGalleryTab('presets');
                  setGalleryOpen(true);
                }}
                className="sm:hidden px-2.5 py-1.5 rounded-md border border-[#252A34] text-[11px] text-[#CBD5E1] whitespace-nowrap shrink-0"
              >
                Preset
              </button>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-[#64748B]">
              <span className="w-12 shrink-0">Trek</span>
              <div className="flex-1 h-2 rounded-sm bg-[#1A1F28] relative overflow-hidden">
                {!audioState.muted && audioState.musicPreset !== 'none' && (
                  <div className="absolute inset-0 bg-[#3B4252]/60" />
                )}
                {!audioState.muted && audioState.ttsBuffer && (
                  <div
                    className="absolute top-0 bottom-0 bg-[#E8A838]/85 rounded-sm"
                    style={{ left: `${ttsStartPct}%`, width: `${ttsWidthPct}%` }}
                  />
                )}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[#F8FAFC]"
                  style={{ left: `${Math.min(100, (currentTime / Math.max(0.1, duration)) * 100)}%` }}
                />
              </div>
              <span className="shrink-0 truncate max-w-[220px]">
                {readyScenes.length > 0 ? `${readyScenes.length} babak · ` : ''}
                {stageLayers.length > 0 ? `${stageLayers.length} layer · ` : ''}
                {audioState.ttsBuffer
                  ? `TTS ${audioState.ttsBuffer.duration.toFixed(1)}s`
                  : audioState.musicPreset !== 'none'
                    ? `Musik ${audioState.musicPreset}`
                    : 'Bisu'}
              </span>
            </div>
          </div>
        </section>
      </main>

      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={title}
        code={stageCode}
        mode={stageMode}
        scenes={readyScenes.length > 0 ? readyScenes : undefined}
        aspect={aspect}
        customWidth={customWidth}
        customHeight={customHeight}
        fps={fps}
        duration={duration}
        audioState={audioState}
        assets={assets}
        layers={stageLayers}
      />

      <PresetGalleryModal
        isOpen={galleryOpen}
        initialTab={galleryTab}
        onClose={() => setGalleryOpen(false)}
        onSelectPreset={handleSelectPreset}
      />
    </div>
  );
}
