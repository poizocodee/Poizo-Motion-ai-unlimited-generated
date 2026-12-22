import React, { useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Palette,
  Plus,
  Redo2,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Wand2,
} from 'lucide-react';
import type {
  EditableLayer,
  LayerAnimation,
  LayerFontFamily,
  LayerTextStyle,
  UploadedAsset,
} from '../types/studio';

interface LayerEditorPanelProps {
  layers: EditableLayer[];
  selectedLayerId: string | null;
  assets: UploadedAsset[];
  duration: number;
  currentTime: number;
  chapterTitle?: string;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onAutoTidy?: () => void;
  onApplyStyleToAll?: (sourceLayerId: string) => void;
  onSelect: (id: string | null) => void;
  onChangeLayer: (id: string, patch: Partial<EditableLayer>) => void;
  onAddLayer: (type: 'text' | 'image' | 'shape') => void;
  onDeleteLayer: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onReorderLayer: (id: string, dir: 'up' | 'down') => void;
  onJumpToTime: (t: number) => void;
  onGoToMedia: () => void;
}

type InspectorTab = 'isi' | 'gaya' | 'posisi';

const ANIMATION_OPTIONS: { value: LayerAnimation; label: string }[] = [
  { value: 'none', label: 'Tanpa Animasi' },
  { value: 'fade', label: 'Fade Halus' },
  { value: 'slide-up', label: 'Geser Naik' },
  { value: 'slide-down', label: 'Geser Turun' },
  { value: 'slide-left', label: 'Geser Kiri' },
  { value: 'pop', label: 'Pop Pegas' },
  { value: 'zoom-out', label: 'Zoom Masuk' },
  { value: 'typewriter', label: 'Ketik Teks' },
  { value: 'ken-burns', label: 'Ken Burns (Foto)' },
  { value: 'float', label: 'Mengambang' },
];

interface TextStylePreset {
  id: string;
  label: string;
  previewBg: string;
  previewText: string;
  patch: Partial<EditableLayer>;
}

const TEXT_STYLE_PRESETS: TextStylePreset[] = [
  {
    id: 'sinematik',
    label: 'Sinematik',
    previewBg: '#121016',
    previewText: '#F8FAFC',
    patch: {
      fontFamily: 'serif',
      textStyle: 'shadow',
      color: '#F8FAFC',
      accentColor: '#E59866',
      bgColor: 'transparent',
      borderColor: '',
      fontWeight: 600,
    },
  },
  {
    id: 'neon',
    label: 'Neon',
    previewBg: '#120428',
    previewText: '#00F0FF',
    patch: {
      fontFamily: 'display',
      textStyle: 'glow',
      color: '#FFFFFF',
      accentColor: '#00F0FF',
      bgColor: 'transparent',
      borderColor: '',
      fontWeight: 700,
    },
  },
  {
    id: 'editorial',
    label: 'Editorial',
    previewBg: '#1E293B',
    previewText: '#FDE68A',
    patch: {
      fontFamily: 'sans',
      textStyle: 'editorial',
      color: '#FFFFFF',
      accentColor: '#E8A838',
      bgColor: 'transparent',
      borderColor: '',
      fontWeight: 700,
    },
  },
  {
    id: 'komik',
    label: 'Komik',
    previewBg: '#FEF08A',
    previewText: '#111827',
    patch: {
      fontFamily: 'display',
      textStyle: 'outline',
      color: '#FFFFFF',
      accentColor: '#111827',
      bgColor: 'transparent',
      borderColor: '#111827',
      fontWeight: 700,
    },
  },
  {
    id: 'minimal',
    label: 'Minimal',
    previewBg: '#0F172A',
    previewText: '#E2E8F0',
    patch: {
      fontFamily: 'sans',
      textStyle: 'underline',
      color: '#F8FAFC',
      accentColor: '#38BDF8',
      bgColor: 'transparent',
      borderColor: '',
      fontWeight: 600,
    },
  },
  {
    id: 'badge',
    label: 'Badge',
    previewBg: '#0A0E18',
    previewText: '#34D399',
    patch: {
      fontFamily: 'mono',
      textStyle: 'pill',
      color: '#FFFFFF',
      accentColor: '#34D399',
      bgColor: 'rgba(10, 14, 24, 0.82)',
      borderColor: '#34D399',
      fontWeight: 600,
    },
  },
];

const QUICK_COLORS = [
  '#FFFFFF',
  '#FDE68A',
  '#38BDF8',
  '#34D399',
  '#FF6B6B',
  '#A855F7',
  '#F97316',
  '#0F172A',
];

function safeHex(val: string | undefined, fallback: string): string {
  if (val && /^#[0-9a-fA-F]{6}$/.test(val)) return val;
  return fallback;
}

export const LayerEditorPanel: React.FC<LayerEditorPanelProps> = ({
  layers,
  selectedLayerId,
  assets,
  duration,
  currentTime,
  chapterTitle,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onAutoTidy,
  onApplyStyleToAll,
  onSelect,
  onChangeLayer,
  onAddLayer,
  onDeleteLayer,
  onDuplicateLayer,
  onReorderLayer,
  onJumpToTime,
  onGoToMedia,
}) => {
  const [tab, setTab] = useState<InspectorTab>('isi');
  const selected = layers.find((l) => l.id === selectedLayerId) || null;
  const safeDur = Math.max(0.2, duration || 1);
  const textLayerCount = layers.filter((l) => l.type === 'text').length;

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-[#111419]">
      {/* Top toolbar: Chapter + Undo/Redo + Auto-Tidy */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#252A34] shrink-0">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-[#F1F5F9] truncate">
            {chapterTitle ? `Babak: ${chapterTitle}` : `Editor Layer (${layers.length})`}
          </div>
          <div className="text-[10px] text-[#64748B] font-mono-tabular">
            {layers.length} layer · {safeDur.toFixed(1)} dtk
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Urungkan (Ctrl+Z)"
            className="p-1.5 rounded bg-[#181C23] border border-[#252A34] text-[#CBD5E1] hover:text-white hover:border-[#3A4252] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Ulangi (Ctrl+Shift+Z)"
            className="p-1.5 rounded bg-[#181C23] border border-[#252A34] text-[#CBD5E1] hover:text-white hover:border-[#3A4252] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          {onAutoTidy && (
            <button
              type="button"
              onClick={onAutoTidy}
              disabled={layers.filter((l) => l.visible).length < 2}
              title="Rapikan susunan layer otomatis agar tidak tumpang tindih"
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#E8A838]/15 border border-[#E8A838]/40 text-[10px] font-medium text-[#FDE68A] hover:bg-[#E8A838]/25 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            >
              <Wand2 className="w-3 h-3" />
              Rapikan
            </button>
          )}
        </div>
      </div>

      {/* Add layer bar */}
      <div className="grid grid-cols-3 gap-1.5 px-3 py-2 border-b border-[#252A34] shrink-0">
        <button
          type="button"
          onClick={() => {
            onAddLayer('text');
            setTab('isi');
          }}
          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-[#181C23] hover:bg-[#232934] border border-[#252A34] text-[11px] font-medium text-[#F1F5F9] transition-colors"
        >
          <Plus className="w-3 h-3 text-[#E8A838]" />
          Teks
        </button>
        <button
          type="button"
          onClick={() => {
            onAddLayer('image');
            setTab('isi');
          }}
          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-[#181C23] hover:bg-[#232934] border border-[#252A34] text-[11px] font-medium text-[#F1F5F9] transition-colors"
        >
          <Plus className="w-3 h-3 text-[#60A5FA]" />
          Gambar
        </button>
        <button
          type="button"
          onClick={() => {
            onAddLayer('shape');
            setTab('isi');
          }}
          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-[#181C23] hover:bg-[#232934] border border-[#252A34] text-[11px] font-medium text-[#F1F5F9] transition-colors"
        >
          <Plus className="w-3 h-3 text-[#34D399]" />
          Kartu
        </button>
      </div>

      {/* Scrollable Layer Stack + Inspector */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-3">
        {/* Layer stack list */}
        {layers.length === 0 ? (
          <div className="py-8 px-3 text-center text-xs text-[#64748B] leading-relaxed rounded-lg border border-dashed border-[#252A34]">
            Belum ada layer pada babak ini. Buat lewat tab{' '}
            <span className="text-[#E8A838] font-medium">AI</span> atau klik{' '}
            <span className="text-[#CBD5E1]">+ Teks / + Gambar / + Kartu</span> di atas.
          </div>
        ) : (
          <div className="space-y-1.5">
            {layers.map((layer, idx) => {
              const active = layer.id === selectedLayerId;
              const isVisibleNow =
                layer.visible && currentTime >= layer.startTime && currentTime <= layer.endTime;
              const startPct = Math.max(0, Math.min(100, (layer.startTime / safeDur) * 100));
              const endPct = Math.max(startPct + 2, Math.min(100, (layer.endTime / safeDur) * 100));
              const headPct = Math.max(0, Math.min(100, (currentTime / safeDur) * 100));
              const barColor =
                layer.type === 'text'
                  ? 'bg-[#E8A838]'
                  : layer.type === 'image'
                    ? 'bg-[#60A5FA]'
                    : 'bg-[#34D399]';

              return (
                <div
                  key={layer.id}
                  onClick={() => {
                    onSelect(layer.id);
                    if (currentTime < layer.startTime || currentTime > layer.endTime) {
                      onJumpToTime(Math.min(safeDur, layer.startTime + 0.35));
                    }
                  }}
                  className={`group rounded-lg border px-2.5 py-2 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#1D222D] border-[#E8A838]'
                      : 'bg-[#0D0F12] border-[#252A34] hover:border-[#3A4252]'
                  } ${!layer.visible ? 'opacity-55' : ''}`}
                >
                  <div className="flex items-center gap-2">
                    {layer.type === 'text' ? (
                      <Type className="w-3.5 h-3.5 text-[#E8A838] shrink-0" />
                    ) : layer.type === 'image' ? (
                      <ImageIcon className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-medium text-[#F1F5F9] truncate">
                        {layer.type === 'text' ? layer.text || layer.name : layer.name}
                      </div>
                    </div>

                    <div
                      className={`flex items-center gap-0.5 shrink-0 transition-opacity ${
                        active ? 'opacity-100' : 'opacity-65 group-hover:opacity-100'
                      }`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onChangeLayer(layer.id, { visible: !layer.visible })}
                        title={layer.visible ? 'Sembunyikan' : 'Tampilkan'}
                        className="p-1 rounded hover:bg-[#252A34] text-[#94A3B8] hover:text-[#F1F5F9]"
                      >
                        {layer.visible ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3 text-[#64748B]" />
                        )}
                      </button>
                      {active && (
                        <>
                          <button
                            type="button"
                            onClick={() => onReorderLayer(layer.id, 'up')}
                            disabled={idx === 0}
                            title="Kirim ke belakang"
                            className="p-1 rounded hover:bg-[#252A34] text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-25"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onReorderLayer(layer.id, 'down')}
                            disabled={idx === layers.length - 1}
                            title="Bawa ke depan"
                            className="p-1 rounded hover:bg-[#252A34] text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-25"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateLayer(layer.id)}
                            title="Duplikat layer"
                            className="p-1 rounded hover:bg-[#252A34] text-[#94A3B8] hover:text-[#E8A838]"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteLayer(layer.id)}
                            title="Hapus layer (Del)"
                            className="p-1 rounded hover:bg-[#252A34] text-[#94A3B8] hover:text-[#F87171]"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Mini timeline range bar */}
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="relative flex-1 h-1.5 rounded-full bg-[#1C212A] overflow-hidden">
                      <div
                        className={`absolute top-0 bottom-0 rounded-full ${barColor} ${
                          isVisibleNow ? 'opacity-90' : 'opacity-40'
                        }`}
                        style={{ left: `${startPct}%`, width: `${endPct - startPct}%` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-white/80"
                        style={{ left: `${headPct}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-mono-tabular text-[#64748B] shrink-0">
                      {layer.startTime.toFixed(1)}–{layer.endTime.toFixed(1)}s
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Selected layer inspector */}
        {selected ? (
          <div className="rounded-lg border border-[#252A34] bg-[#0D0F12] overflow-hidden">
            {/* Inspector header */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#252A34] bg-[#151921]">
              <span className="text-[11px] font-semibold text-[#FDE68A] truncate">
                {selected.name}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onDuplicateLayer(selected.id)}
                  title="Duplikat"
                  className="p-1 text-[#94A3B8] hover:text-[#E8A838]"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteLayer(selected.id)}
                  title="Hapus (Del)"
                  className="p-1 text-[#94A3B8] hover:text-[#F87171]"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* 3 clean tabs */}
            <div className="grid grid-cols-3 border-b border-[#252A34] bg-[#111419]">
              <button
                type="button"
                onClick={() => setTab('isi')}
                className={`flex items-center justify-center gap-1 py-2 text-[11px] font-medium border-b-2 transition-colors ${
                  tab === 'isi'
                    ? 'border-[#E8A838] text-[#FDE68A] bg-[#181C23]'
                    : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {selected.type === 'text' ? (
                  <Type className="w-3 h-3" />
                ) : selected.type === 'image' ? (
                  <ImageIcon className="w-3 h-3" />
                ) : (
                  <Square className="w-3 h-3" />
                )}
                Isi
              </button>
              <button
                type="button"
                onClick={() => setTab('gaya')}
                className={`flex items-center justify-center gap-1 py-2 text-[11px] font-medium border-b-2 transition-colors ${
                  tab === 'gaya'
                    ? 'border-[#E8A838] text-[#FDE68A] bg-[#181C23]'
                    : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Palette className="w-3 h-3" />
                Gaya
              </button>
              <button
                type="button"
                onClick={() => setTab('posisi')}
                className={`flex items-center justify-center gap-1 py-2 text-[11px] font-medium border-b-2 transition-colors ${
                  tab === 'posisi'
                    ? 'border-[#E8A838] text-[#FDE68A] bg-[#181C23]'
                    : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
                Posisi
              </button>
            </div>

            {/* Tab content */}
            <div className="p-3 space-y-3">
              {tab === 'isi' && (
                <>
                  <div>
                    <label className="block text-[10px] text-[#94A3B8] mb-1">Nama Layer</label>
                    <input
                      type="text"
                      value={selected.name}
                      onChange={(e) => onChangeLayer(selected.id, { name: e.target.value })}
                      className="w-full rounded-md bg-[#111419] border border-[#252A34] focus:border-[#E8A838] px-2.5 py-1.5 text-xs text-[#F1F5F9] focus:outline-none"
                    />
                  </div>

                  {selected.type === 'text' && (
                    <>
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          Teks Utama{' '}
                          <span className="text-[#64748B]">(2× klik di kanvas untuk edit cepat)</span>
                        </label>
                        <textarea
                          rows={2}
                          value={selected.text ?? ''}
                          onChange={(e) => onChangeLayer(selected.id, { text: e.target.value })}
                          className="w-full resize-none rounded-md bg-[#111419] border border-[#252A34] focus:border-[#E8A838] px-2.5 py-1.5 text-xs text-[#F1F5F9] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">Subteks</label>
                        <input
                          type="text"
                          value={selected.subtext ?? ''}
                          onChange={(e) => onChangeLayer(selected.id, { subtext: e.target.value })}
                          placeholder="Opsional..."
                          className="w-full rounded-md bg-[#111419] border border-[#252A34] focus:border-[#E8A838] px-2.5 py-1.5 text-xs text-[#F1F5F9] focus:outline-none"
                        />
                      </div>
                    </>
                  )}

                  {selected.type === 'image' && (
                    <>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] text-[#94A3B8]">Sumber Gambar</label>
                          <button
                            type="button"
                            onClick={onGoToMedia}
                            className="text-[10px] text-[#E8A838] hover:underline"
                          >
                            + Upload baru
                          </button>
                        </div>
                        <select
                          value={selected.assetId ?? ''}
                          onChange={(e) => onChangeLayer(selected.id, { assetId: e.target.value })}
                          className="w-full rounded-md bg-[#111419] border border-[#252A34] px-2 py-1.5 text-xs text-[#E2E8F0]"
                        >
                          <option value="">— Pilih gambar —</option>
                          {assets.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.id} — {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
                          <span>Ukuran Gambar</span>
                          <span className="font-mono-tabular">
                            {Math.round((selected.scale ?? 0.45) * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.1}
                          max={1.4}
                          step={0.02}
                          value={selected.scale ?? 0.45}
                          onChange={(e) =>
                            onChangeLayer(selected.id, { scale: Number(e.target.value) })
                          }
                          className="w-full studio-slider"
                        />
                      </div>
                    </>
                  )}

                  {selected.type === 'shape' && (
                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">Bentuk</label>
                        <select
                          value={selected.shape ?? 'card'}
                          onChange={(e) =>
                            onChangeLayer(selected.id, {
                              shape: e.target.value as 'card' | 'circle' | 'pill' | 'line',
                            })
                          }
                          className="w-full rounded-md bg-[#111419] border border-[#252A34] px-2 py-1.5 text-xs text-[#E2E8F0]"
                        >
                          <option value="card">Kartu</option>
                          <option value="pill">Kapsul</option>
                          <option value="circle">Lingkaran</option>
                          <option value="line">Garis</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
                            <span>Lebar</span>
                            <span className="font-mono-tabular">
                              {Math.round((selected.width ?? 0.45) * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.08}
                            max={0.95}
                            step={0.01}
                            value={selected.width ?? 0.45}
                            onChange={(e) =>
                              onChangeLayer(selected.id, { width: Number(e.target.value) })
                            }
                            className="w-full studio-slider"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
                            <span>Tinggi</span>
                            <span className="font-mono-tabular">
                              {Math.round((selected.height ?? 0.18) * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.02}
                            max={0.85}
                            step={0.01}
                            value={selected.height ?? 0.18}
                            onChange={(e) =>
                              onChangeLayer(selected.id, { height: Number(e.target.value) })
                            }
                            className="w-full studio-slider"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              {tab === 'gaya' && (
                <>
                  {selected.type === 'text' ? (
                    <>
                      {/* 1-click visual style presets */}
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1.5">
                          Preset Gaya Cepat
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {TEXT_STYLE_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => onChangeLayer(selected.id, preset.patch)}
                              className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-md border border-[#252A34] hover:border-[#E8A838] transition-colors"
                              style={{ backgroundColor: preset.previewBg }}
                            >
                              <span
                                className="text-[12px] font-bold leading-none"
                                style={{ color: preset.previewText }}
                              >
                                Aa
                              </span>
                              <span className="text-[9px] text-[#CBD5E1]/90">{preset.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-[#94A3B8] mb-1">Font</label>
                          <select
                            value={selected.fontFamily ?? 'display'}
                            onChange={(e) =>
                              onChangeLayer(selected.id, {
                                fontFamily: e.target.value as LayerFontFamily,
                              })
                            }
                            className="w-full h-7 rounded bg-[#111419] border border-[#252A34] px-1.5 text-[11px] text-[#E2E8F0]"
                          >
                            <option value="display">Display</option>
                            <option value="sans">Sans</option>
                            <option value="serif">Serif (Film)</option>
                            <option value="mono">Mono (Teknis)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#94A3B8] mb-1">Efek Teks</label>
                          <select
                            value={
                              selected.textStyle ??
                              (selected.bgColor && selected.bgColor !== 'transparent'
                                ? 'card'
                                : 'shadow')
                            }
                            onChange={(e) => {
                              const val = e.target.value as LayerTextStyle;
                              onChangeLayer(selected.id, {
                                textStyle: val,
                                bgColor:
                                  val === 'card' || val === 'pill'
                                    ? 'rgba(10, 14, 24, 0.78)'
                                    : 'transparent',
                                borderColor:
                                  val === 'card' || val === 'pill' || val === 'outline'
                                    ? selected.accentColor || selected.borderColor || '#38BDF8'
                                    : '',
                              });
                            }}
                            className="w-full h-7 rounded bg-[#111419] border border-[#252A34] px-1.5 text-[11px] text-[#E2E8F0]"
                          >
                            <option value="shadow">Shadow Halus</option>
                            <option value="clean">Polos</option>
                            <option value="glow">Neon Glow</option>
                            <option value="outline">Outline Tebal</option>
                            <option value="underline">Garis Bawah</option>
                            <option value="editorial">Bar Editorial</option>
                            <option value="pill">Kapsul</option>
                            <option value="card">Kartu</option>
                          </select>
                        </div>
                      </div>

                      {/* Align text + Size */}
                      <div className="grid grid-cols-2 gap-2 items-end">
                        <div>
                          <label className="block text-[10px] text-[#94A3B8] mb-1">Rata Teks</label>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { v: 'left', icon: AlignLeft, t: 'Kiri' },
                                { v: 'center', icon: AlignCenter, t: 'Tengah' },
                                { v: 'right', icon: AlignRight, t: 'Kanan' },
                              ] as const
                            ).map(({ v, icon: Icon, t }) => (
                              <button
                                key={v}
                                type="button"
                                title={t}
                                onClick={() => onChangeLayer(selected.id, { align: v })}
                                className={`h-7 flex items-center justify-center rounded border transition-colors ${
                                  (selected.align ?? 'center') === v
                                    ? 'bg-[#E8A838]/20 border-[#E8A838] text-[#FDE68A]'
                                    : 'bg-[#111419] border-[#252A34] text-[#94A3B8] hover:text-white'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
                            <span>Ukuran</span>
                            <span className="font-mono-tabular">
                              {(selected.fontSize ?? 6.5).toFixed(1)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={2}
                            max={18}
                            step={0.5}
                            value={selected.fontSize ?? 6.5}
                            onChange={(e) =>
                              onChangeLayer(selected.id, { fontSize: Number(e.target.value) })
                            }
                            className="w-full studio-slider"
                          />
                        </div>
                      </div>

                      {/* Colors & Quick Swatches */}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-[#94A3B8] mb-1">
                            Warna Teks
                          </label>
                          <input
                            type="color"
                            value={safeHex(selected.color, '#FFFFFF')}
                            onChange={(e) =>
                              onChangeLayer(selected.id, { color: e.target.value })
                            }
                            className="w-full h-7 rounded bg-[#111419] border border-[#252A34]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#94A3B8] mb-1">
                            Warna Aksen
                          </label>
                          <input
                            type="color"
                            value={safeHex(
                              selected.accentColor || selected.borderColor,
                              '#38BDF8',
                            )}
                            onChange={(e) =>
                              onChangeLayer(selected.id, {
                                accentColor: e.target.value,
                                borderColor:
                                  selected.textStyle === 'card' ||
                                  selected.textStyle === 'pill' ||
                                  selected.textStyle === 'outline'
                                    ? e.target.value
                                    : selected.borderColor,
                              })
                            }
                            className="w-full h-7 rounded bg-[#111419] border border-[#252A34]"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {QUICK_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            title={`Warna teks ${hex}`}
                            onClick={() => onChangeLayer(selected.id, { color: hex })}
                            className="w-5 h-5 rounded-full border border-[#252A34] hover:scale-110 transition-transform"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>

                      {onApplyStyleToAll && textLayerCount > 1 && (
                        <button
                          type="button"
                          onClick={() => onApplyStyleToAll(selected.id)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#181C23] hover:bg-[#252A34] border border-[#252A34] text-[11px] text-[#CBD5E1] transition-colors"
                        >
                          <Sparkles className="w-3 h-3 text-[#E8A838]" />
                          Terapkan Gaya ke Semua Teks ({textLayerCount})
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-[#94A3B8] mb-1">
                            Warna Garis
                          </label>
                          <input
                            type="color"
                            value={safeHex(selected.borderColor, '#E8A838')}
                            onChange={(e) =>
                              onChangeLayer(selected.id, { borderColor: e.target.value })
                            }
                            className="w-full h-7 rounded bg-[#111419] border border-[#252A34]"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
                            <span>Sudut Bulat</span>
                            <span className="font-mono-tabular">
                              {selected.borderRadius ?? 12}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={2}
                            value={selected.borderRadius ?? 12}
                            onChange={(e) =>
                              onChangeLayer(selected.id, {
                                borderRadius: Number(e.target.value),
                              })
                            }
                            className="w-full studio-slider"
                          />
                        </div>
                      </div>
                      {selected.type === 'shape' && (
                        <div>
                          <label className="block text-[10px] text-[#94A3B8] mb-1">
                            Warna Latar Kartu
                          </label>
                          <input
                            type="color"
                            value={safeHex(selected.bgColor, '#0F1428')}
                            onChange={(e) =>
                              onChangeLayer(selected.id, { bgColor: e.target.value })
                            }
                            className="w-full h-7 rounded bg-[#111419] border border-[#252A34]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
                      <span>Transparansi</span>
                      <span className="font-mono-tabular">
                        {Math.round(selected.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={selected.opacity}
                      onChange={(e) =>
                        onChangeLayer(selected.id, { opacity: Number(e.target.value) })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </>
              )}

              {tab === 'posisi' && (
                <>
                  {/* 1-click alignment bar */}
                  <div>
                    <label className="block text-[10px] text-[#94A3B8] mb-1">
                      Sejajarkan Cepat
                    </label>
                    <div className="grid grid-cols-6 gap-1">
                      <button
                        type="button"
                        title="Rata Kiri"
                        onClick={() =>
                          onChangeLayer(selected.id, {
                            x: selected.align === 'left' ? 0.3 : 0.22,
                          })
                        }
                        className="h-7 flex items-center justify-center rounded bg-[#111419] border border-[#252A34] text-[#94A3B8] hover:text-white hover:border-[#E8A838]"
                      >
                        <AlignStartVertical className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Tengah Horizontal"
                        onClick={() => onChangeLayer(selected.id, { x: 0.5 })}
                        className="h-7 flex items-center justify-center rounded bg-[#111419] border border-[#252A34] text-[#94A3B8] hover:text-white hover:border-[#E8A838]"
                      >
                        <AlignCenterVertical className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Rata Kanan"
                        onClick={() =>
                          onChangeLayer(selected.id, {
                            x: selected.align === 'right' ? 0.7 : 0.78,
                          })
                        }
                        className="h-7 flex items-center justify-center rounded bg-[#111419] border border-[#252A34] text-[#94A3B8] hover:text-white hover:border-[#E8A838]"
                      >
                        <AlignEndVertical className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Atas"
                        onClick={() => onChangeLayer(selected.id, { y: 0.2 })}
                        className="h-7 flex items-center justify-center rounded bg-[#111419] border border-[#252A34] text-[#94A3B8] hover:text-white hover:border-[#E8A838]"
                      >
                        <AlignStartHorizontal className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Tengah Vertikal"
                        onClick={() => onChangeLayer(selected.id, { y: 0.5 })}
                        className="h-7 flex items-center justify-center rounded bg-[#111419] border border-[#252A34] text-[#94A3B8] hover:text-white hover:border-[#E8A838]"
                      >
                        <AlignCenterHorizontal className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Bawah"
                        onClick={() => onChangeLayer(selected.id, { y: 0.8 })}
                        className="h-7 flex items-center justify-center rounded bg-[#111419] border border-[#252A34] text-[#94A3B8] hover:text-white hover:border-[#E8A838]"
                      >
                        <AlignEndHorizontal className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
                        <span>Posisi X</span>
                        <span className="font-mono-tabular">{Math.round(selected.x * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={0.95}
                        step={0.01}
                        value={selected.x}
                        onChange={(e) =>
                          onChangeLayer(selected.id, { x: Number(e.target.value) })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
                        <span>Posisi Y</span>
                        <span className="font-mono-tabular">{Math.round(selected.y * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={0.95}
                        step={0.01}
                        value={selected.y}
                        onChange={(e) =>
                          onChangeLayer(selected.id, { y: Number(e.target.value) })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px] text-[#94A3B8] mb-1">
                      <span>Rotasi</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-tabular">{selected.rotation}°</span>
                        {selected.rotation !== 0 && (
                          <button
                            type="button"
                            onClick={() => onChangeLayer(selected.id, { rotation: 0 })}
                            className="text-[9px] text-[#E8A838] hover:underline"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={selected.rotation}
                      onChange={(e) =>
                        onChangeLayer(selected.id, { rotation: Number(e.target.value) })
                      }
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-[#94A3B8] mb-1">Animasi Masuk</label>
                    <select
                      value={selected.animation}
                      onChange={(e) =>
                        onChangeLayer(selected.id, {
                          animation: e.target.value as LayerAnimation,
                        })
                      }
                      className="w-full rounded-md bg-[#111419] border border-[#252A34] px-2 py-1.5 text-xs text-[#E2E8F0]"
                    >
                      {ANIMATION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          Mulai (dtk)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={safeDur}
                          step={0.1}
                          value={Number(selected.startTime.toFixed(2))}
                          onChange={(e) =>
                            onChangeLayer(selected.id, {
                              startTime: Math.max(
                                0,
                                Math.min(selected.endTime - 0.2, Number(e.target.value) || 0),
                              ),
                            })
                          }
                          className="w-full rounded-md bg-[#111419] border border-[#252A34] px-2 py-1 text-xs font-mono-tabular text-[#E2E8F0]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#94A3B8] mb-1">
                          Selesai (dtk)
                        </label>
                        <input
                          type="number"
                          min={0.2}
                          max={safeDur}
                          step={0.1}
                          value={Number(selected.endTime.toFixed(2))}
                          onChange={(e) =>
                            onChangeLayer(selected.id, {
                              endTime: Math.max(
                                selected.startTime + 0.2,
                                Math.min(safeDur, Number(e.target.value) || safeDur),
                              ),
                            })
                          }
                          className="w-full rounded-md bg-[#111419] border border-[#252A34] px-2 py-1 text-xs font-mono-tabular text-[#E2E8F0]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLayer(selected.id, { startTime: 0, endTime: safeDur })
                        }
                        className="py-1 rounded bg-[#181C23] border border-[#252A34] text-[10px] text-[#CBD5E1] hover:border-[#E8A838]"
                      >
                        Penuh
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLayer(selected.id, {
                            startTime: 0,
                            endTime: Math.max(0.5, Number((safeDur * 0.5).toFixed(1))),
                          })
                        }
                        className="py-1 rounded bg-[#181C23] border border-[#252A34] text-[10px] text-[#CBD5E1] hover:border-[#E8A838]"
                      >
                        Awal 50%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLayer(selected.id, {
                            startTime: Math.max(0, Number((safeDur * 0.5).toFixed(1))),
                            endTime: safeDur,
                          })
                        }
                        className="py-1 rounded bg-[#181C23] border border-[#252A34] text-[10px] text-[#CBD5E1] hover:border-[#E8A838]"
                      >
                        Akhir 50%
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          layers.length > 0 && (
            <div className="px-3 py-2.5 rounded-lg border border-[#252A34] bg-[#0D0F12] text-[11px] text-[#94A3B8] text-center">
              Klik salah satu layer di atas atau langsung klik objek di layar video untuk mengedit.
            </div>
          )
        )}
      </div>

      {/* Compact smart shortcut footer */}
      <div className="px-3 py-1.5 border-t border-[#252A34] bg-[#0D0F12] text-[10px] text-[#64748B] shrink-0 text-center">
        Seret + Snap · Sudut=Ukuran · 2×Klik=Edit Teks · Panah/Del/Ctrl+Z
      </div>
    </div>
  );
};
