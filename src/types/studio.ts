export type RenderMode = 'canvas2d' | 'threejs' | 'html';

export type AiTargetMode = RenderMode | 'mixed';

export type AiProvider = 'gemini' | 'huggingface' | 'pollinations' | 'custom';

export type VisualStyle =
  | 'bebas'
  | 'kacaurus'
  | 'kinetic'
  | 'sinematik'
  | 'keynote'
  | 'data'
  | 'synthwave'
  | 'blueprint'
  | 'komik'
  | 'alam'
  | 'minimalis'
  | 'reels';

export interface VisualStyleMeta {
  name: string;
  desc: string;
  tag: string;
  swatches: [string, string, string];
}

export const VISUAL_STYLE_LABELS: Record<VisualStyle, VisualStyleMeta> = {
  bebas: {
    name: 'Otomatis',
    desc: 'AI merancang palet & komposisi paling unik sesuai topik',
    tag: 'Adaptif',
    swatches: ['#1E293B', '#F59E0B', '#38BDF8'],
  },
  kacaurus: {
    name: 'Ilustrasi Sains',
    desc: 'Flat-vector berlapis warna kaya ala Kurzgesagt',
    tag: 'Vektor',
    swatches: ['#0B1026', '#2EC4B6', '#FF6B6B'],
  },
  kinetic: {
    name: 'Kinetic Type',
    desc: 'Tipografi raksasa energik, wipe tajam & ritme cepat',
    tag: 'Energik',
    swatches: ['#0A0A0A', '#D9FF3E', '#FFFFFF'],
  },
  sinematik: {
    name: 'Sinematik',
    desc: 'Atmosfer film anamorphic, cahaya dramatis & bokeh',
    tag: 'Film',
    swatches: ['#121016', '#E59866', '#5D6D7E'],
  },
  keynote: {
    name: 'Keynote Produk',
    desc: 'Spotlight matte elegan, depth lembut & presisi mewah',
    tag: 'Elegan',
    swatches: ['#0E1117', '#CBD5E1', '#60A5FA'],
  },
  data: {
    name: 'Infografis',
    desc: 'Grafik bergerak, counter angka, diagram & alur jelas',
    tag: 'Analitik',
    swatches: ['#0F172A', '#10B981', '#F43F5E'],
  },
  synthwave: {
    name: 'Synthwave Neon',
    desc: 'Grid perspektif retro 80-an, matahari horizon & neon glow',
    tag: 'Retro 80s',
    swatches: ['#120428', '#FF2E97', '#00F0FF'],
  },
  blueprint: {
    name: 'Blueprint Teknis',
    desc: 'Skema arsitektur cyan garis putih, anotasi & dimensi presisi',
    tag: 'Skema',
    swatches: ['#0A2342', '#64B5F6', '#E3F2FD'],
  },
  komik: {
    name: 'Pop-Art Komik',
    desc: 'Halftone dots, panel miring, outline tebal & garis aksi',
    tag: 'Ekspresif',
    swatches: ['#FFF3CD', '#FF3B30', '#1D4ED8'],
  },
  alam: {
    name: 'Organik Alam',
    desc: 'Cahaya hangat berlapis, dedaunan, air & tekstur lembut',
    tag: 'Hangat',
    swatches: ['#1B3B2B', '#E9C46A', '#F4A261'],
  },
  minimalis: {
    name: 'Swiss Editorial',
    desc: 'Blok warna asimetris, grid ketat & ruang kosong berani',
    tag: 'Editorial',
    swatches: ['#F4F1EA', '#111111', '#E63946'],
  },
  reels: {
    name: 'Fast-Cut Reels',
    desc: 'Transisi cepat punchy, stiker kontras & gerak dinamis',
    tag: 'Sosmed',
    swatches: ['#18181B', '#A855F7', '#FACC15'],
  },
};

export const AI_PROVIDER_LABELS: Record<AiProvider, { name: string; desc: string }> = {
  gemini: { name: 'Otomatis Tanpa Key (Bawaan)', desc: 'Aktif langsung: Gemini server + backup Pollinations (0 API key)' },
  pollinations: { name: 'Pollinations Open-Source (Tanpa Key)', desc: 'Gratis dari GitHub pollinations.ai · model gpt-oss/openai-fast' },
  huggingface: { name: 'Hugging Face Router (Opsional Token)', desc: 'Qwen/Llama/DeepSeek jika kamu punya token hf_...' },
  custom: { name: 'Ollama Lokal / Custom URL (Opsional)', desc: 'Jalankan model open-source lokal tanpa bayar' },
};

export const HF_OPEN_MODELS = [
  { id: 'Qwen/Qwen2.5-Coder-32B-Instruct:fastest', label: 'Qwen 2.5 Coder 32B (Kode terbaik)' },
  { id: 'deepseek-ai/DeepSeek-V3-0324:fastest', label: 'DeepSeek V3 (Kreatif & akurat)' },
  { id: 'meta-llama/Llama-3.3-70B-Instruct:fastest', label: 'Llama 3.3 70B Instruct' },
  { id: 'mistralai/Mistral-Small-24B-Instruct-2501:fastest', label: 'Mistral Small 24B (Cepat)' },
];

export type MusicPreset = 'cinematic' | 'tech' | 'ambient' | 'energetic' | 'minimal' | 'none';

export type TtsEngine = 'edge' | 'gtranslate' | 'gemini' | 'browser';

export type AspectPreset = '16:9' | '9:16' | '1:1' | '4:5' | '21:9' | 'custom';

export type ExportQuality = '720p' | '1080p';

export type LayerType = 'text' | 'image' | 'shape';

export type LayerFontFamily = 'display' | 'sans' | 'mono' | 'serif';

export type LayerTextStyle =
  | 'clean'
  | 'shadow'
  | 'glow'
  | 'outline'
  | 'underline'
  | 'pill'
  | 'editorial'
  | 'card';

export type LayerAnimation =
  | 'none'
  | 'fade'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'pop'
  | 'zoom-out'
  | 'typewriter'
  | 'ken-burns'
  | 'float';

export interface EditableLayer {
  id: string;
  type: LayerType;
  name: string;
  visible: boolean;
  x: number; // 0..1 normalized center X
  y: number; // 0..1 normalized center Y
  startTime: number; // seconds (local to its scene)
  endTime: number; // seconds (local to its scene)
  opacity: number; // 0..1
  rotation: number; // degrees
  animation: LayerAnimation;
  // Text properties
  text?: string;
  subtext?: string;
  fontSize?: number; // relative to min(width, height) * 100
  fontWeight?: 400 | 500 | 600 | 700;
  fontFamily?: LayerFontFamily;
  textStyle?: LayerTextStyle;
  accentColor?: string;
  color?: string;
  bgColor?: string;
  borderColor?: string;
  align?: 'left' | 'center' | 'right';
  // Image properties
  assetId?: string;
  scale?: number;
  borderRadius?: number;
  // Shape properties
  shape?: 'card' | 'circle' | 'pill' | 'line';
  width?: number;
  height?: number;
}

export interface MotionScene {
  id: string;
  title: string;
  summary?: string;
  visualPrompt?: string;
  startTime: number; // global timeline seconds
  endTime: number; // global timeline seconds
  mode: RenderMode;
  code: string;
  layers: EditableLayer[];
  narration: string;
  ttsStatus?: 'idle' | 'loading' | 'ready' | 'error';
  providerUsed?: string;
  status?: 'planned' | 'generating' | 'ready' | 'error';
  error?: string;
}

export interface ResolutionSpec {
  aspect: Exclude<AspectPreset, 'custom'>;
  label: string;
  width720: number;
  height720: number;
  width1080: number;
  height1080: number;
}

export const RESOLUTION_SPECS: Record<Exclude<AspectPreset, 'custom'>, ResolutionSpec> = {
  '16:9': {
    aspect: '16:9',
    label: 'YouTube 16:9',
    width720: 1280,
    height720: 720,
    width1080: 1920,
    height1080: 1080,
  },
  '9:16': {
    aspect: '9:16',
    label: 'Reels / Shorts 9:16',
    width720: 720,
    height720: 1280,
    width1080: 1080,
    height1080: 1920,
  },
  '1:1': {
    aspect: '1:1',
    label: 'Kotak 1:1',
    width720: 720,
    height720: 720,
    width1080: 1080,
    height1080: 1080,
  },
  '4:5': {
    aspect: '4:5',
    label: 'Feed 4:5',
    width720: 720,
    height720: 900,
    width1080: 1080,
    height1080: 1350,
  },
  '21:9': {
    aspect: '21:9',
    label: 'Bioskop 21:9',
    width720: 1680,
    height720: 720,
    width1080: 2520,
    height1080: 1080,
  },
};

export interface UploadedAsset {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  dataBase64: string;
  width: number;
  height: number;
  sizeBytes: number;
  attachedToAi: boolean;
}

export interface MotionPreset {
  id: string;
  title: string;
  category: string;
  mode: RenderMode;
  style?: VisualStyle;
  aspect: Exclude<AspectPreset, 'custom'>;
  duration: number;
  description: string;
  musicPreset: MusicPreset;
  narrationSuggestion: string;
  code: string;
  layers?: EditableLayer[];
  scenes?: MotionScene[];
  accentColor: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  title?: string;
  mode?: RenderMode;
  style?: VisualStyle;
  providerUsed?: string;
  layerCount?: number;
  sceneCount?: number;
  attachedImages?: Array<{ id: string; name: string; dataUrl: string }>;
  narrationSuggestion?: string;
  musicPreset?: MusicPreset;
  timestamp: number;
  isError?: boolean;
}

export interface CustomAiConfig {
  endpointUrl: string;
  model: string;
  apiKey: string;
  hfToken?: string;
  hfModel?: string;
}

export interface AudioTrackState {
  ttsText: string;
  ttsEngine: TtsEngine;
  ttsVoice: string;
  ttsLang: 'id-ID' | 'en-US';
  ttsStyle: string;
  ttsBuffer: AudioBuffer | null;
  ttsMimeType: string | null;
  ttsBase64: string | null;
  ttsVolume: number;
  ttsOffset: number;
  ttsEngineUsed: string | null;
  ttsNote: string | null;
  autoSyncTts: boolean;
  musicPreset: MusicPreset;
  musicVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  customBuffer: AudioBuffer | null;
  customFileName: string | null;
  customVolume: number;
  muted: boolean;
}

export interface ExportProgress {
  phase: 'preparing' | 'audio' | 'encoding' | 'muxing' | 'done' | 'error';
  currentFrame: number;
  totalFrames: number;
  percent: number;
  message: string;
  encoderUsed?: string;
  fileSizeBytes?: number;
  error?: string;
}

export interface ExportResult {
  blob: Blob;
  url: string;
  filename: string;
  encoderUsed: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
}

export function recommendSceneCount(duration: number): number {
  if (duration <= 12) return 2;
  if (duration <= 24) return 3;
  if (duration <= 45) return 4;
  if (duration <= 75) return 5;
  if (duration <= 150) return 6;
  if (duration <= 240) return 8;
  if (duration <= 420) return 10;
  return 12;
}
