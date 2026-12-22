import React from 'react';
import { ArrowUpRight, Box, Layers, Sparkles, Volume2, X } from 'lucide-react';
import { MOTION_PRESETS } from '../data/presets';
import type { MotionPreset } from '../types/studio';

interface PresetGalleryModalProps {
  isOpen: boolean;
  initialTab?: 'presets' | 'stack';
  onClose: () => void;
  onSelectPreset: (preset: MotionPreset) => void;
}

export const PresetGalleryModal: React.FC<PresetGalleryModalProps> = ({
  isOpen,
  initialTab = 'presets',
  onClose,
  onSelectPreset,
}) => {
  const [tab, setTab] = React.useState<'presets' | 'stack'>(initialTab);

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-xl bg-[#14171C] border border-[#252A34] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#252A34] shrink-0">
          <div className="flex items-center gap-1 bg-[#0D0F12] p-0.5 rounded-lg border border-[#252A34]">
            <button
              onClick={() => setTab('presets')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === 'presets'
                  ? 'bg-[#252A34] text-[#F1F5F9]'
                  : 'text-[#94A3B8] hover:text-[#E2E8F0]'
              }`}
            >
              Galeri Preset ({MOTION_PRESETS.length})
            </button>
            <button
              onClick={() => setTab('stack')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === 'stack'
                  ? 'bg-[#252A34] text-[#F1F5F9]'
                  : 'text-[#94A3B8] hover:text-[#E2E8F0]'
              }`}
            >
              API &amp; Engine Gratis
            </button>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup galeri"
            className="p-1.5 rounded text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1E232B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'presets' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {MOTION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => {
                    onSelectPreset(preset);
                    onClose();
                  }}
                  className="group text-left p-4 rounded-xl bg-[#0D0F12] border border-[#252A34] hover:border-[#E8A838] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#94A3B8]">
                        {preset.category} · {preset.mode === 'threejs' ? 'Three.js 3D' : 'Canvas 2D'} · {preset.aspect}
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: preset.accentColor }}
                      />
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#F1F5F9] group-hover:text-[#FDE68A] transition-colors">
                      {preset.title}
                    </h3>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      {preset.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#1D2129] text-[11px]">
                    <span className="font-mono-tabular text-[#64748B]">
                      {preset.duration} detik{preset.scenes && preset.scenes.length > 0 ? ` · ${preset.scenes.length} babak` : ''}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#E8A838]">
                      Gunakan Preset
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#F1F5F9] mb-1">
                  Stack Open-Source &amp; Tanpa Biaya Langganan
                </h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Seluruh alur dari pembuatan kode, pratinjau 3D, narasi suara, musik latar, hingga ekspor MP4 dirancang agar benar-benar berfungsi tanpa kartu kredit atau langganan berbayar.
                </p>
              </div>

              <div className="divide-y divide-[#252A34] border-y border-[#252A34]">
                <div className="py-3.5 flex items-start gap-3">
                  <Layers className="w-4 h-4 text-[#E8A838] mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#F1F5F9]">
                      Multi-Babak Anti-Loop &amp; Ekspor MP4 (WebCodecs + mp4-muxer)
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      Durasi panjang (1–10 menit) dipecah otomatis menjadi beberapa babak dengan kode animasi, layer teks/foto, dan narasi TTS berbeda di tiap babak — tidak sekadar mengulang 1 adegan. Seluruh babak digabung berurutan ke MP4 H.264/AAC melalui <span className="font-mono-tabular text-[#CBD5E1]">Vanilagy/mp4-muxer</span>.
                    </p>
                  </div>
                </div>

                <div className="py-3.5 flex items-start gap-3">
                  <Box className="w-4 h-4 text-[#60A5FA] mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#F1F5F9]">
                      Grafis 3D &amp; 2D: Three.js (MIT) + HTML5 Canvas
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      Three.js dibundel lokal bersama <span className="font-mono-tabular text-[#CBD5E1]">RoomEnvironment</span> untuk pantulan PBR studio, tekstur gambar pengguna, dan pelepasan konteks WebGL otomatis saat berpindah antar babak 2D &amp; 3D.
                    </p>
                  </div>
                </div>

                <div className="py-3.5 flex items-start gap-3">
                  <Sparkles className="w-4 h-4 text-[#E8A838] mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#F1F5F9]">
                      AI Multi-Provider (Hugging Face Open Source &amp; Lainnya)
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      Mendukung <span className="font-mono-tabular text-[#CBD5E1]">Hugging Face Router</span> (Qwen 2.5 Coder 32B, DeepSeek V3, Llama 3.3 70B — butuh token gratis <span className="font-mono-tabular">hf_...</span>), <span className="font-mono-tabular text-[#CBD5E1]">Gemini 3.5 Flash Lite</span> server-side, <span className="font-mono-tabular text-[#CBD5E1]">Ollama/Custom URL</span>, serta <span className="font-mono-tabular text-[#CBD5E1]">Pollinations</span> (tanpa key, batas 1 req / 45 dtk).
                    </p>
                  </div>
                </div>

                <div className="py-3.5 flex items-start gap-3">
                  <Volume2 className="w-4 h-4 text-[#34D399] mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#F1F5F9]">
                      Suara &amp; Narasi Tersambung per Babak: Edge Neural + Google Free TTS + Web Audio
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      Narasi dibuat untuk setiap babak menggunakan <span className="font-mono-tabular text-[#CBD5E1]">msedge-tts</span> (Gadis/Ardi Neural), <span className="font-mono-tabular text-[#CBD5E1]">Google Free TTS</span>, atau <span className="font-mono-tabular text-[#CBD5E1]">gemini-3.8-flash-lite-tts</span>, lalu digabung tepat pada timestamp awal masing-masing babak.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
