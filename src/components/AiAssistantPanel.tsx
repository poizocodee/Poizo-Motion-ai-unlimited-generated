import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Check,
  Clock,
  Film,
  ImagePlus,
  Layers,
  Loader2,
  Lock,
  Maximize2,
  Mic,
  RefreshCw,
  Settings2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  AI_PROVIDER_LABELS,
  HF_OPEN_MODELS,
  VISUAL_STYLE_LABELS,
  recommendSceneCount,
  type AiProvider,
  type AiTargetMode,
  type AspectPreset,
  type ChatMessage,
  type CustomAiConfig,
  type MotionScene,
  type MusicPreset,
  type UploadedAsset,
  type VisualStyle,
} from '../types/studio';

interface AiAssistantPanelProps {
  messages: ChatMessage[];
  scenes: MotionScene[];
  activeSceneId: string | null;
  targetMode: AiTargetMode;
  style: VisualStyle;
  provider: AiProvider;
  customConfig: CustomAiConfig;
  aspect: AspectPreset;
  customWidth: number;
  customHeight: number;
  stageWidth: number;
  stageHeight: number;
  duration: number;
  sceneCount: number;
  autoSyncTts: boolean;
  assets: UploadedAsset[];
  isGenerating: boolean;
  generationStatus: string | null;
  hasGeneratedResult: boolean;
  prefillPrompt?: string | null;
  onClearPrefill?: () => void;
  onTargetModeChange: (mode: AiTargetMode) => void;
  onStyleChange: (style: VisualStyle) => void;
  onProviderChange: (provider: AiProvider) => void;
  onCustomConfigChange: (patch: Partial<CustomAiConfig>) => void;
  onAspectChange: (aspect: AspectPreset) => void;
  onCustomWidthChange: (w: number) => void;
  onCustomHeightChange: (h: number) => void;
  onDurationChange: (duration: number) => void;
  onSceneCountChange: (count: number) => void;
  onAutoSyncTtsChange: (val: boolean) => void;
  onAddAssets: (files: FileList | File[]) => Promise<void>;
  onToggleAssetAttach: (id: string) => void;
  onSendPrompt: (prompt: string, action?: 'new' | 'edit') => void;
  onSelectScene: (sceneId: string) => void;
  onRegenerateScene: (sceneId: string) => void;
  onOpenLayers: () => void;
  onOpenExport: () => void;
  onApplyNarration: (text: string, musicPreset?: MusicPreset) => void;
}

const DURATION_PRESETS = [
  { value: 10, label: '10d' },
  { value: 15, label: '15d' },
  { value: 30, label: '30d' },
  { value: 60, label: '1 mnt' },
  { value: 180, label: '3 mnt' },
  { value: 300, label: '5 mnt' },
  { value: 600, label: '10 mnt' },
];

const ASPECT_OPTIONS: { value: AspectPreset; label: string; sub: string }[] = [
  { value: '16:9', label: '16:9', sub: 'YouTube' },
  { value: '9:16', label: '9:16', sub: 'Reels / Shorts' },
  { value: '1:1', label: '1:1', sub: 'Kotak' },
  { value: '4:5', label: '4:5', sub: 'Feed' },
  { value: '21:9', label: '21:9', sub: 'Bioskop' },
  { value: 'custom', label: 'Kustom', sub: 'W × H bebas' },
];

const QUICK_PROMPTS: { label: string; prompt: string; mode: AiTargetMode; style: VisualStyle }[] = [
  {
    label: 'Kacaurus (Kurzgesagt): Cara Kerja Otak',
    mode: 'canvas2d',
    style: 'kacaurus',
    prompt:
      'Video edukasi flat-vector ala Kurzgesagt tentang perjalanan sinyal saraf dan cara otak menyimpan memori jangka panjang. Setiap babak beda visual & warna, tanpa luar angkasa.',
  },
  {
    label: 'Film Sinematik: Kereta Malam 21:9',
    mode: 'canvas2d',
    style: 'sinematik',
    prompt:
      'Film pendek sinematik anamorphic: establishing shot kereta berlampu melintasi jembatan pegunungan senja, close-up jendela berhujan bokeh, lalu mercusuar menyapu laut malam.',
  },
  {
    label: 'Kota Neon Cyberpunk 2D+3D',
    mode: 'mixed',
    style: 'synthwave',
    prompt:
      'Trailer kota masa depan penuh neon magenta-cyan, mobil melaju di grid perspektif, lalu menara hologram 3D berputar dramatis.',
  },
  {
    label: 'Kinetic Typography: Promo Kopi',
    mode: 'canvas2d',
    style: 'kinetic',
    prompt:
      'Iklan brand kopi lokal berirama cepat: biji kopi sangrai, tuangan espresso panas, tipografi raksasa energik tanpa kotak.',
  },
  {
    label: 'Blueprint Teknis: Mesin Jet',
    mode: 'canvas2d',
    style: 'blueprint',
    prompt:
      'Animasi skematik blueprint teknis cara kerja mesin turbin jet: aliran udara masuk, kompresi, ruang bakar, dan dorongan.',
  },
  {
    label: 'Showcase Produk Three.js 3D',
    mode: 'threejs',
    style: 'keynote',
    prompt:
      'Presentasi Three.js 3D perangkat audio futuristik dengan pantulan studio, orbit kamera rendah, dan exploded view komponen inti.',
  },
];

function formatDurationBadge(seconds: number): string {
  if (seconds >= 60) {
    const mins = Math.floor(seconds / 60);
    const rem = Math.round(seconds % 60);
    return rem > 0 ? `${mins}m ${rem}d` : `${mins} mnt`;
  }
  return `${Math.round(seconds)} dtk`;
}

function formatRange(start: number, end: number): string {
  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${String(sec).padStart(2, '0')}`;
  };
  return `${fmt(start)}–${fmt(end)}`;
}

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({
  messages,
  scenes,
  activeSceneId,
  targetMode,
  style,
  provider,
  customConfig,
  aspect,
  customWidth,
  customHeight,
  stageWidth,
  stageHeight,
  duration,
  sceneCount,
  autoSyncTts,
  assets,
  isGenerating,
  generationStatus,
  hasGeneratedResult,
  prefillPrompt,
  onClearPrefill,
  onTargetModeChange,
  onStyleChange,
  onProviderChange,
  onCustomConfigChange,
  onAspectChange,
  onCustomWidthChange,
  onCustomHeightChange,
  onDurationChange,
  onSceneCountChange,
  onAutoSyncTtsChange,
  onAddAssets,
  onToggleAssetAttach,
  onSendPrompt,
  onSelectScene,
  onRegenerateScene,
  onOpenLayers,
  onOpenExport,
  onApplyNarration,
}) => {
  const [step, setStep] = useState<'setup' | 'prompt' | 'result'>('setup');
  const [setupConfirmed, setSetupConfirmed] = useState(false);
  const [composerAction, setComposerAction] = useState<'new' | 'edit'>('new');
  const [input, setInput] = useState('');
  const [showProviderSettings, setShowProviderSettings] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const prevGeneratingRef = useRef(isGenerating);

  React.useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      if (setupConfirmed) setStep('prompt');
      onClearPrefill?.();
    }
  }, [prefillPrompt, onClearPrefill, setupConfirmed]);

  React.useEffect(() => {
    if (prevGeneratingRef.current && !isGenerating && hasGeneratedResult) {
      const last = messages[messages.length - 1];
      if (last && last.role === 'assistant' && !last.isError) {
        setStep('result');
      }
    }
    prevGeneratingRef.current = isGenerating;
  }, [isGenerating, hasGeneratedResult, messages]);

  const attachedAssets = assets.filter((a) => a.attachedToAi);
  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant' && !m.isError);
  const avgSceneSec = duration / Math.max(1, sceneCount);
  const canEditActive = scenes.some((s) => s.code && s.code.trim().length > 0) || hasGeneratedResult;

  const handleConfirmSetup = () => {
    setSetupConfirmed(true);
    setStep('prompt');
    setTimeout(() => textareaRef.current?.focus(), 80);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isGenerating) return;
    if (!setupConfirmed) {
      setStep('setup');
      return;
    }
    onSendPrompt(trimmed, canEditActive ? composerAction : 'new');
    setInput('');
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  const modeLabel =
    targetMode === 'mixed'
      ? '2D + 3D'
      : targetMode === 'threejs'
        ? 'Three.js 3D'
        : targetMode === 'html'
          ? 'HTML'
          : 'Canvas 2D';

  const providerChip =
    provider === 'huggingface'
      ? 'HF (Token)'
      : provider === 'pollinations'
        ? 'Pollinations'
        : provider === 'custom'
          ? 'Ollama / Custom'
          : 'Otomatis (Tanpa Key)';

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* 3-Step Workflow Bar */}
      <div className="px-3 py-2 border-b border-[#252A34] bg-[#111419]/60 shrink-0 space-y-2">
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => setStep('setup')}
            className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-[10px] font-medium transition-colors whitespace-nowrap border ${
              step === 'setup'
                ? 'bg-[#E8A838]/15 border-[#E8A838] text-[#FDE68A]'
                : setupConfirmed
                  ? 'bg-[#181C23] border-[#2B313E] text-[#34D399]'
                  : 'bg-[#0D0F12] border-[#252A34] text-[#94A3B8]'
            }`}
          >
            <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-current/15 text-[9px] font-bold">
              {setupConfirmed && step !== 'setup' ? <Check className="w-2.5 h-2.5" /> : '1'}
            </span>
            Durasi &amp; Ukuran
          </button>

          <button
            type="button"
            onClick={() => setStep(setupConfirmed ? 'prompt' : 'setup')}
            className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-[10px] font-medium transition-colors whitespace-nowrap border ${
              step === 'prompt'
                ? 'bg-[#E8A838]/15 border-[#E8A838] text-[#FDE68A]'
                : setupConfirmed
                  ? 'bg-[#0D0F12] border-[#252A34] text-[#CBD5E1] hover:border-[#3A4252]'
                  : 'bg-[#0D0F12] border-[#252A34] text-[#64748B]'
            }`}
          >
            <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-current/15 text-[9px] font-bold">
              2
            </span>
            Prompt
          </button>

          <button
            type="button"
            onClick={() => setStep(scenes.length > 0 || hasGeneratedResult ? 'result' : setupConfirmed ? 'prompt' : 'setup')}
            className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-[10px] font-medium transition-colors whitespace-nowrap border ${
              step === 'result'
                ? 'bg-[#E8A838]/15 border-[#E8A838] text-[#FDE68A]'
                : scenes.length > 0 || hasGeneratedResult
                  ? 'bg-[#0D0F12] border-[#252A34] text-[#CBD5E1] hover:border-[#3A4252]'
                  : 'bg-[#0D0F12] border-[#252A34] text-[#64748B]'
            }`}
          >
            <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-current/15 text-[9px] font-bold">
              3
            </span>
            Hasil
          </button>
        </div>

        {/* Provider compact bar */}
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <span className="text-[#94A3B8] font-mono-tabular truncate">
            {formatDurationBadge(duration)} ({sceneCount} babak) · {stageWidth}×{stageHeight}
          </span>
          <button
            type="button"
            onClick={() => setShowProviderSettings((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0D0F12] border border-[#252A34] hover:border-[#E8A838] text-[#CBD5E1] whitespace-nowrap shrink-0"
          >
            <Settings2 className="w-3 h-3 text-[#E8A838]" />
            {providerChip}
          </button>
        </div>

        {showProviderSettings && (
          <div className="p-2.5 rounded-lg bg-[#0D0F12] border border-[#252A34] space-y-2 text-[11px]">
            <div>
              <label className="block text-[10px] text-[#94A3B8] mb-1">Provider AI (Pilih Jujur &amp; Terbuka)</label>
              <select
                value={provider}
                onChange={(e) => onProviderChange(e.target.value as AiProvider)}
                className="w-full rounded bg-[#14171C] border border-[#252A34] px-2 py-1.5 text-[11px] text-[#F1F5F9]"
              >
                {(Object.keys(AI_PROVIDER_LABELS) as AiProvider[]).map((key) => (
                  <option key={key} value={key}>
                    {AI_PROVIDER_LABELS[key].name} — {AI_PROVIDER_LABELS[key].desc}
                  </option>
                ))}
              </select>
            </div>

            {provider === 'huggingface' && (
              <div className="space-y-1.5">
                <select
                  value={customConfig.hfModel || HF_OPEN_MODELS[0].id}
                  onChange={(e) => onCustomConfigChange({ hfModel: e.target.value })}
                  className="w-full rounded bg-[#14171C] border border-[#252A34] px-2 py-1.5 text-[11px] text-[#F1F5F9]"
                >
                  {HF_OPEN_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <input
                  type="password"
                  value={customConfig.hfToken || ''}
                  onChange={(e) => onCustomConfigChange({ hfToken: e.target.value })}
                  placeholder="Token Hugging Face gratis (hf_...)"
                  className="w-full rounded bg-[#14171C] border border-[#252A34] px-2 py-1 text-[11px] text-[#F1F5F9] placeholder:text-[#64748B]"
                />
                <p className="text-[10px] text-[#64748B] leading-snug">
                  Memakai endpoint resmi <span className="font-mono-tabular text-[#CBD5E1]">router.huggingface.co/v1</span>. Buat token gratis di huggingface.co/settings/tokens.
                </p>
              </div>
            )}

            {provider === 'pollinations' && (
              <p className="text-[10px] text-[#FDE68A] leading-snug">
                Catatan jujur: endpoint gratis tanpa key dibatasi 1 permintaan / 45 detik dan kadang sibuk. Jika gagal, otomatis beralih ke Gemini server bila tersedia.
              </p>
            )}

            {provider === 'custom' && (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={customConfig.endpointUrl}
                  onChange={(e) => onCustomConfigChange({ endpointUrl: e.target.value })}
                  placeholder="http://localhost:11434/v1/chat/completions (Ollama)"
                  className="w-full rounded bg-[#14171C] border border-[#252A34] px-2 py-1 text-[11px] text-[#F1F5F9] placeholder:text-[#64748B]"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={customConfig.model}
                    onChange={(e) => onCustomConfigChange({ model: e.target.value })}
                    placeholder="Model (mis. qwen2.5-coder)"
                    className="w-full rounded bg-[#14171C] border border-[#252A34] px-2 py-1 text-[11px] text-[#F1F5F9] placeholder:text-[#64748B]"
                  />
                  <input
                    type="password"
                    value={customConfig.apiKey}
                    onChange={(e) => onCustomConfigChange({ apiKey: e.target.value })}
                    placeholder="Token (opsional)"
                    className="w-full rounded bg-[#14171C] border border-[#252A34] px-2 py-1 text-[11px] text-[#F1F5F9] placeholder:text-[#64748B]"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Content Area by Step */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3.5 space-y-4">
        {step === 'setup' ? (
          <div className="space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#F1F5F9] mb-1">
                1. Pilih durasi, babak &amp; ukuran dulu
              </h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Video panjang tidak akan diulang-ulang: AI memecah durasi menjadi beberapa babak unik dengan animasi &amp; narasi berbeda tiap babak.
              </p>
            </div>

            {/* Duration selector */}
            <section className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#E2E8F0]">
                  <Clock className="w-3.5 h-3.5 text-[#E8A838]" />
                  Durasi Video
                </span>
                <span className="font-mono-tabular text-[#FDE68A]">{formatDurationBadge(duration)}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {DURATION_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => {
                      onDurationChange(p.value);
                      onSceneCountChange(recommendSceneCount(p.value));
                    }}
                    className={`py-1.5 rounded-md text-[11px] font-medium border transition-colors ${
                      duration === p.value
                        ? 'bg-[#E8A838]/15 border-[#E8A838] text-[#FDE68A]'
                        : 'bg-[#0D0F12] border-[#252A34] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                <div className="flex items-center rounded-md bg-[#0D0F12] border border-[#252A34] px-1.5">
                  <input
                    type="number"
                    min={4}
                    max={3600}
                    value={duration}
                    onChange={(e) => {
                      const nextDur = Math.min(3600, Math.max(4, Number(e.target.value) || 10));
                      onDurationChange(nextDur);
                      onSceneCountChange(recommendSceneCount(nextDur));
                    }}
                    aria-label="Durasi kustom dalam detik"
                    className="w-full bg-transparent text-[11px] font-mono-tabular text-[#F1F5F9] text-center focus:outline-none"
                  />
                  <span className="text-[10px] text-[#64748B]">d</span>
                </div>
              </div>
            </section>

            {/* Scene count (real non-looping chapters) */}
            <section className="space-y-1.5 p-2.5 rounded-lg bg-[#0D0F12] border border-[#252A34]">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#E2E8F0]">Jumlah Babak Unik (Anti-Loop)</span>
                <span className="font-mono-tabular text-[#FDE68A]">
                  {sceneCount} babak · ~{avgSceneSec.toFixed(0)}d/babak
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={sceneCount}
                onChange={(e) => onSceneCountChange(Number(e.target.value))}
                className="w-full studio-slider"
              />
              <p className="text-[10px] text-[#64748B] leading-snug">
                {sceneCount === 1
                  ? 'Mode 1 adegan fokus: prompt dikirim langsung ke AI tanpa dipecah storyboard (paling akurat untuk ide tunggal).'
                  : `Setiap babak mendapat kode visual, layer teks/gambar, dan narasi TTS sendiri secara berurutan dari 0:00 sampai ${formatDurationBadge(duration)}.`}
              </p>
            </section>

            {/* Aspect / Resolution selector */}
            <section className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#E2E8F0]">
                  <Maximize2 className="w-3.5 h-3.5 text-[#E8A838]" />
                  Ukuran / Rasio Video
                </span>
                <span className="font-mono-tabular text-[#94A3B8]">
                  {stageWidth}×{stageHeight} px
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {ASPECT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onAspectChange(opt.value)}
                    className={`p-2 rounded-md border text-left transition-colors ${
                      aspect === opt.value
                        ? 'bg-[#E8A838]/15 border-[#E8A838] text-[#FDE68A]'
                        : 'bg-[#0D0F12] border-[#252A34] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <div className="text-[11px] font-semibold leading-tight">{opt.label}</div>
                    <div className="text-[10px] text-[#64748B] truncate">{opt.sub}</div>
                  </button>
                ))}
              </div>
              {aspect === 'custom' && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] text-[#94A3B8] mb-1">Lebar (px)</label>
                    <input
                      type="number"
                      min={240}
                      max={3840}
                      value={customWidth}
                      onChange={(e) =>
                        onCustomWidthChange(Math.min(3840, Math.max(240, Number(e.target.value) || 1280)))
                      }
                      className="w-full rounded-md bg-[#0D0F12] border border-[#252A34] px-2.5 py-1.5 text-xs font-mono-tabular text-[#F1F5F9] focus:outline-none focus:border-[#E8A838]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#94A3B8] mb-1">Tinggi (px)</label>
                    <input
                      type="number"
                      min={240}
                      max={3840}
                      value={customHeight}
                      onChange={(e) =>
                        onCustomHeightChange(Math.min(3840, Math.max(240, Number(e.target.value) || 720)))
                      }
                      className="w-full rounded-md bg-[#0D0F12] border border-[#252A34] px-2.5 py-1.5 text-xs font-mono-tabular text-[#F1F5F9] focus:outline-none focus:border-[#E8A838]"
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Engine & Visual Style */}
            <section className="space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#E2E8F0]">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#E8A838]" />
                Mesin Render
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'canvas2d', label: '2D' },
                    { id: 'threejs', label: '3D' },
                    { id: 'mixed', label: '2D+3D' },
                    { id: 'html', label: 'HTML' },
                  ] as { id: AiTargetMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onTargetModeChange(m.id)}
                    className={`py-1.5 px-1.5 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                      targetMode === m.id
                        ? 'bg-[#252A34] border-[#E8A838] text-[#FDE68A]'
                        : 'bg-[#0D0F12] border-[#252A34] text-[#94A3B8] hover:text-[#E2E8F0]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1">
                <span className="font-medium text-[#E2E8F0]">Arah Seni &amp; Gaya Animasi</span>
                <span className="text-[10px] text-[#E8A838]">
                  {(VISUAL_STYLE_LABELS[style] ?? VISUAL_STYLE_LABELS.bebas).name}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(VISUAL_STYLE_LABELS) as VisualStyle[]).map((key) => {
                  const meta = VISUAL_STYLE_LABELS[key];
                  const active = style === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onStyleChange(key)}
                      title={meta.desc}
                      className={`p-2 rounded-lg border text-left transition-colors ${
                        active
                          ? 'bg-[#1F2430] border-[#E8A838]'
                          : 'bg-[#0D0F12] border-[#252A34] hover:border-[#3A4252]'
                      }`}
                    >
                      <div className="flex items-center gap-1 mb-1.5">
                        {meta.swatches.map((hex, i) => (
                          <span
                            key={`${key}-${i}`}
                            className="h-2 flex-1 rounded-sm border border-white/10"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[11px] font-semibold leading-tight truncate ${
                            active ? 'text-[#FDE68A]' : 'text-[#E2E8F0]'
                          }`}
                        >
                          {meta.name}
                        </span>
                        <span className="text-[9px] text-[#64748B] shrink-0">{meta.tag}</span>
                      </div>
                      <p className="text-[9.5px] text-[#64748B] line-clamp-1 mt-0.5 leading-tight">
                        {meta.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            <button
              type="button"
              onClick={handleConfirmSetup}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#E8A838] hover:bg-[#F0B84F] text-[#0D0F12] text-xs font-semibold transition-colors"
            >
              Lanjut ke Prompt ({formatDurationBadge(duration)} · {sceneCount} babak)
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : step === 'result' ? (
          <div className="space-y-3.5">
            <div className="p-3.5 rounded-xl bg-[#181C23] border border-[#E8A838]/40 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-medium text-[#34D399]">
                    {scenes.length > 0 ? `${scenes.length} Babak Unik Siap` : 'Hasil Siap'}
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                    {lastAssistantMsg?.title || 'Storyboard Multi-Babak'}
                  </h3>
                </div>
                <span className="text-[10px] font-mono-tabular px-2 py-0.5 rounded bg-[#0D0F12] border border-[#252A34] text-[#CBD5E1] shrink-0">
                  {formatDurationBadge(duration)}
                </span>
              </div>

              {lastAssistantMsg?.content && (
                <p className="text-xs text-[#CBD5E1] leading-relaxed">{lastAssistantMsg.content}</p>
              )}

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onOpenLayers}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#0D0F12] hover:bg-[#1F2430] border border-[#2B313E] text-xs font-medium text-[#60A5FA]"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Edit Layer Babak
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onApplyNarration(
                      scenes.map((s) => s.narration).filter(Boolean).join(' ') ||
                        lastAssistantMsg?.narrationSuggestion ||
                        '',
                      lastAssistantMsg?.musicPreset,
                    )
                  }
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#0D0F12] hover:bg-[#1F2430] border border-[#2B313E] text-xs font-medium text-[#FDE68A]"
                >
                  <Mic className="w-3.5 h-3.5" />
                  Atur Suara
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenExport}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#E8A838] hover:bg-[#F0B84F] text-[#0D0F12] text-xs font-semibold transition-colors"
              >
                <Film className="w-3.5 h-3.5" />
                Ekspor Semua Babak ke MP4
              </button>
            </div>

            {/* Real per-chapter list */}
            {scenes.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#94A3B8]">
                  Daftar Babak (klik untuk lompat &amp; edit)
                </div>
                {scenes.map((sc, idx) => {
                  const active = sc.id === activeSceneId;
                  return (
                    <div
                      key={sc.id}
                      className={`p-2.5 rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#1F2430] border-[#E8A838]'
                          : 'bg-[#0D0F12] border-[#252A34] hover:border-[#3A4252]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectScene(sc.id)}
                          className="text-left min-w-0 flex-1"
                        >
                          <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular text-[#94A3B8]">
                            <span className="text-[#E8A838] font-semibold">#{idx + 1}</span>
                            <span>{formatRange(sc.startTime, sc.endTime)}</span>
                            <span>·</span>
                            <span>{sc.mode === 'threejs' ? 'Three.js 3D' : sc.mode === 'html' ? 'HTML' : 'Canvas 2D'}</span>
                          </div>
                          <div className="text-xs font-medium text-[#F1F5F9] truncate mt-0.5">
                            {sc.title}
                          </div>
                          {sc.narration && (
                            <p className="text-[10px] text-[#64748B] line-clamp-2 mt-0.5 leading-snug">
                              {sc.narration}
                            </p>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRegenerateScene(sc.id)}
                          disabled={isGenerating}
                          title="Buat ulang visual babak ini saja"
                          className="p-1.5 rounded bg-[#14171C] hover:bg-[#252A34] border border-[#252A34] text-[#CBD5E1] disabled:opacity-40 shrink-0"
                        >
                          <RefreshCw className={`w-3 h-3 ${sc.status === 'generating' ? 'animate-spin text-[#E8A838]' : ''}`} />
                        </button>
                      </div>
                      {sc.error && (
                        <div className="mt-1.5 text-[10px] text-[#FCA5A5]">{sc.error}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-xs pt-1">
              <button
                type="button"
                onClick={() => setStep('setup')}
                className="text-[#94A3B8] hover:text-[#F1F5F9] underline underline-offset-4"
              >
                Ubah Durasi &amp; Babak
              </button>
              <button
                type="button"
                onClick={() => setStep('prompt')}
                className="text-[#E8A838] hover:text-[#FDE68A] font-medium"
              >
                Buat Video Baru →
              </button>
            </div>
          </div>
        ) : (
          /* Step 2: Prompt & Live Progress */
          <>
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#0D0F12] border border-[#252A34] text-[11px]">
              <div className="text-[#CBD5E1] truncate">
                <span className="font-mono-tabular text-[#FDE68A]">{formatDurationBadge(duration)}</span> ·{' '}
                <span>{sceneCount} babak unik</span> · {modeLabel}
              </div>
              <button
                type="button"
                onClick={() => setStep('setup')}
                className="text-[#E8A838] hover:underline font-medium shrink-0"
              >
                Ubah
              </button>
            </div>

            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Tulis topik video kamu (bisa lampirkan foto). AI akan menyusun storyboard{' '}
                  <span className="text-[#FDE68A]">{sceneCount} babak berbeda</span>, menulis kode{' '}
                  <span className="text-[#FDE68A]">{modeLabel}</span> unik untuk setiap babak, dan menyambung narasi TTS ke tiap timestamp babak.
                </p>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[#64748B]">Contoh permintaan</div>
                  {QUICK_PROMPTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        onTargetModeChange(item.mode);
                        onStyleChange(item.style);
                        setInput(item.prompt);
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-lg bg-[#1A1E26] hover:bg-[#222731] border border-[#252A34] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-xs font-medium text-[#E2E8F0]">{item.label}</span>
                        <span className="text-[10px] text-[#64748B] shrink-0">
                          {item.mode === 'mixed'
                            ? '2D+3D'
                            : item.mode === 'threejs'
                              ? '3D'
                              : '2D'}{' '}
                          · {VISUAL_STYLE_LABELS[item.style].name}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] line-clamp-1">{item.prompt}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.role === 'user'
                      ? 'ml-5 space-y-1.5'
                      : msg.isError
                        ? 'mr-2 px-3.5 py-2.5 rounded-xl bg-[#1F1215] border border-[#7F1D1D] text-[#FECACA] text-xs leading-relaxed'
                        : 'mr-2 space-y-2'
                  }
                >
                  {msg.role === 'user' ? (
                    <div className="px-3.5 py-2.5 rounded-xl rounded-tr-sm bg-[#232833] text-[#F1F5F9] text-xs leading-relaxed space-y-2">
                      {msg.attachedImages && msg.attachedImages.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.attachedImages.map((img) => (
                            <img
                              key={img.id}
                              src={img.dataUrl}
                              alt={img.name}
                              className="w-10 h-10 rounded object-cover border border-[#3B4252]"
                            />
                          ))}
                        </div>
                      )}
                      <div>{msg.content}</div>
                    </div>
                  ) : !msg.isError ? (
                    <div className="px-3.5 py-3 rounded-xl rounded-tl-sm bg-[#181C23] border border-[#252A34] space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                        <span className="font-semibold text-[#E8A838]">
                          {msg.title || 'Animasi Diperbarui'}
                        </span>
                        <span className="font-mono-tabular text-[10px]">
                          {msg.providerUsed || msg.mode}
                        </span>
                      </div>
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">{msg.content}</p>
                      <button
                        type="button"
                        onClick={() => setStep('result')}
                        className="text-[11px] font-medium text-[#E8A838] hover:underline"
                      >
                        Lihat {msg.sceneCount || scenes.length} babak hasil →
                      </button>
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
              ))
            )}

            {isGenerating && (
              <div className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-[#181C23] border border-[#E8A838]/40 text-xs text-[#CBD5E1]">
                <Loader2 className="w-4 h-4 animate-spin text-[#E8A838] shrink-0" />
                <span>{generationStatus || `Menyusun ${sceneCount} babak unik...`}</span>
              </div>
            )}
            <div ref={endRef} />
          </>
        )}
      </div>

      {/* Prompt composer */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-[#252A34] shrink-0 space-y-2">
        {!setupConfirmed ? (
          <button
            type="button"
            onClick={handleConfirmSetup}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#1A1E26] border border-dashed border-[#E8A838]/60 hover:border-[#E8A838] text-xs text-[#FDE68A] transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            Konfirmasi durasi &amp; ukuran dulu untuk menulis prompt
          </button>
        ) : (
          <>
            {attachedAssets.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {attachedAssets.map((a) => (
                  <div
                    key={a.id}
                    className="relative shrink-0 flex items-center gap-1.5 pl-1 pr-1.5 py-1 rounded-md bg-[#1A1E26] border border-[#E8A838]/50"
                  >
                    <img src={a.dataUrl} alt={a.name} className="w-6 h-6 rounded object-cover" />
                    <span className="text-[10px] font-mono-tabular text-[#FDE68A]">{a.id}</span>
                    <button
                      type="button"
                      onClick={() => onToggleAssetAttach(a.id)}
                      title="Lepas dari prompt"
                      className="text-[#94A3B8] hover:text-[#F87171]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {canEditActive && (
              <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#0D0F12] border border-[#252A34]">
                <button
                  type="button"
                  onClick={() => setComposerAction('new')}
                  className={`py-1 rounded text-[10px] font-medium transition-colors ${
                    composerAction === 'new'
                      ? 'bg-[#252A34] text-[#FDE68A]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  Video Baru ({sceneCount} babak)
                </button>
                <button
                  type="button"
                  onClick={() => setComposerAction('edit')}
                  className={`py-1 rounded text-[10px] font-medium transition-colors ${
                    composerAction === 'edit'
                      ? 'bg-[#252A34] text-[#60A5FA]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  Revisi Babak Aktif
                </button>
              </div>
            )}

            <div className="relative bg-[#0D0F12] border border-[#2B313E] focus-within:border-[#E8A838] rounded-lg transition-colors">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onFocus={() => {
                  if (step !== 'prompt') setStep('prompt');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                rows={3}
                placeholder={
                  canEditActive && composerAction === 'edit'
                    ? 'Tulis revisi untuk babak yang sedang aktif (mis. ubah warna langit, perbesar objek, geser teks)...'
                    : sceneCount === 1
                      ? `Jelaskan adegan fokus ${formatDurationBadge(duration)} (${stageWidth}×${stageHeight})...`
                      : `Jelaskan video ${formatDurationBadge(duration)} (${sceneCount} babak unik, ${stageWidth}×${stageHeight})...`
                }
                disabled={isGenerating}
                className="w-full resize-none bg-transparent text-xs text-[#F1F5F9] placeholder:text-[#64748B] px-3 pt-2.5 pb-10 focus:outline-none leading-relaxed"
              />

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    void onAddAssets(e.target.files);
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />

              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    title="Upload & kirim gambar ke prompt AI"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-[#1E232B] transition-colors"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[#E8A838]" />
                    Foto
                  </button>
                  <label className="inline-flex items-center gap-1 text-[10px] text-[#94A3B8] cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={autoSyncTts}
                      onChange={(e) => onAutoSyncTtsChange(e.target.checked)}
                      className="accent-[#E8A838] rounded"
                    />
                    Auto-TTS
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={!input.trim() || isGenerating}
                  aria-label="Kirim prompt"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#E8A838] hover:bg-[#F0B84F] disabled:opacity-40 disabled:cursor-not-allowed text-[#0D0F12] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  {isGenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ArrowUp className="w-3.5 h-3.5" />
                  )}
                  {canEditActive && composerAction === 'edit'
                    ? 'Terapkan Revisi'
                    : sceneCount === 1
                      ? 'Buat Adegan'
                      : `Buat ${sceneCount} Babak`}
                </button>
              </div>
            </div>
          </>
        )}
      </form>
    </div>
  );
};
