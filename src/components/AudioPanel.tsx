import React, { useRef, useState } from 'react';
import { CheckCircle2, Loader2, Mic, Music, Play, Square, Trash2, Upload, Volume2, Wand2 } from 'lucide-react';
import { MUSIC_PRESET_LABELS, decodeFileToAudioBuffer } from '../lib/audioSynth';
import type { AiProvider, AudioTrackState, MusicPreset, TtsEngine } from '../types/studio';

interface AudioPanelProps {
  audioState: AudioTrackState;
  provider: AiProvider;
  title: string;
  code: string;
  duration: number;
  onChange: (patch: Partial<AudioTrackState>) => void;
  onGenerateTts: (textOverride?: string) => Promise<void>;
  isGeneratingTts: boolean;
  onPreviewMix: () => void;
  onStopMix: () => void;
  isPreviewingMix: boolean;
}

const EDGE_VOICES_ID = [
  { id: 'id-ID-GadisNeural', label: 'Gadis Neural (Indonesia — Perempuan)' },
  { id: 'id-ID-ArdiNeural', label: 'Ardi Neural (Indonesia — Laki-laki)' },
];

const EDGE_VOICES_EN = [
  { id: 'en-US-AriaNeural', label: 'Aria Neural (English US)' },
  { id: 'en-US-AndrewNeural', label: 'Andrew Neural (English US)' },
  { id: 'en-US-BrianNeural', label: 'Brian Neural (English US)' },
  { id: 'en-GB-SoniaNeural', label: 'Sonia Neural (English UK)' },
];

const GEMINI_VOICES = [
  { id: 'Kore', label: 'Kore — Jernih & Profesional' },
  { id: 'Puck', label: 'Puck — Antusias & Cerah' },
  { id: 'Charon', label: 'Charon — Berat & Sinematik' },
  { id: 'Fenrir', label: 'Fenrir — Tegas & Berenergi' },
  { id: 'Zephyr', label: 'Zephyr — Lembut & Tenang' },
];

export const AudioPanel: React.FC<AudioPanelProps> = ({
  audioState,
  provider,
  title,
  code,
  duration,
  onChange,
  onGenerateTts,
  isGeneratingTts,
  onPreviewMix,
  onStopMix,
  isPreviewingMix,
}) => {
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const edgeVoices = audioState.ttsLang === 'en-US' ? EDGE_VOICES_EN : EDGE_VOICES_ID;

  const ttsAudioUrl = React.useMemo(() => {
    if (!audioState.ttsBase64 || !audioState.ttsMimeType) return null;
    try {
      const bin = atob(audioState.ttsBase64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return URL.createObjectURL(new Blob([arr], { type: audioState.ttsMimeType }));
    } catch {
      return null;
    }
  }, [audioState.ttsBase64, audioState.ttsMimeType]);

  React.useEffect(() => {
    return () => {
      if (ttsAudioUrl) URL.revokeObjectURL(ttsAudioUrl);
    };
  }, [ttsAudioUrl]);

  const handleEngineChange = (engine: TtsEngine) => {
    let nextVoice = audioState.ttsVoice;
    if (engine === 'gemini' && !GEMINI_VOICES.some((v) => v.id === nextVoice)) {
      nextVoice = 'Kore';
    } else if (engine === 'edge' && !edgeVoices.some((v) => v.id === nextVoice)) {
      nextVoice = edgeVoices[0].id;
    }
    onChange({ ttsEngine: engine, ttsVoice: nextVoice });
  };

  const handleLangChange = (lang: 'id-ID' | 'en-US') => {
    const nextEdgeVoices = lang === 'en-US' ? EDGE_VOICES_EN : EDGE_VOICES_ID;
    const nextVoice = audioState.ttsEngine === 'edge' ? nextEdgeVoices[0].id : audioState.ttsVoice;
    onChange({ ttsLang: lang, ttsVoice: nextVoice });
  };

  const handleWriteScript = async () => {
    setError(null);
    setIsGeneratingScript(true);
    try {
      const resp = await fetch('/api/ai/script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          code,
          duration,
          lang: audioState.ttsLang,
          provider,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal membuat naskah.');
      if (data.script) {
        onChange({ ttsText: data.script });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membuat naskah AI.');
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const handleGenerateClick = async () => {
    setError(null);
    try {
      await onGenerateTts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membuat suara.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const buf = await decodeFileToAudioBuffer(file);
      onChange({ customBuffer: buf, customFileName: file.name });
    } catch {
      setError('Format audio tidak didukung. Gunakan file MP3, WAV, atau OGG.');
    }
    e.target.value = '';
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto px-3.5 py-4 space-y-5">
      {error && (
        <div className="px-3 py-2 rounded-lg bg-[#1F1215] border border-[#7F1D1D] text-xs text-[#FECACA] leading-snug">
          {error}
        </div>
      )}

      {/* Section 1: AI Voiceover TTS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5 text-[#E8A838]" />
            <h3 className="text-xs font-semibold text-[#F1F5F9]">Suara Narasi (Otomatis Sambung)</h3>
          </div>
          <button
            onClick={handleWriteScript}
            disabled={isGeneratingScript}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E8A838] hover:text-[#FDE68A] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isGeneratingScript ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Wand2 className="w-3 h-3" />
            )}
            Tulis Naskah AI
          </button>
        </div>

        <label className="flex items-center gap-2 text-[11px] text-[#CBD5E1] cursor-pointer">
          <input
            type="checkbox"
            checked={audioState.autoSyncTts}
            onChange={(e) => onChange({ autoSyncTts: e.target.checked })}
            className="accent-[#E8A838] rounded"
          />
          Otomatis buat suara &amp; sambungkan ke video saat AI selesai
        </label>

        <textarea
          value={audioState.ttsText}
          onChange={(e) => onChange({ ttsText: e.target.value })}
          rows={3}
          placeholder="Tulis teks narasi yang langsung terhubung ke video..."
          className="w-full resize-none rounded-lg bg-[#0D0F12] border border-[#252A34] focus:border-[#E8A838] px-3 py-2 text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none leading-relaxed"
        />

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-[#94A3B8] mb-1">Mesin TTS Gratis</label>
            <select
              value={audioState.ttsEngine}
              onChange={(e) => handleEngineChange(e.target.value as TtsEngine)}
              className="w-full rounded-md bg-[#0D0F12] border border-[#252A34] px-2 py-1.5 text-xs text-[#E2E8F0] focus:outline-none focus:border-[#E8A838]"
            >
              <option value="edge">Edge Neural (Tanpa Key)</option>
              <option value="gtranslate">Google Free TTS (Instan)</option>
              <option value="gemini">Gemini Flash Lite TTS</option>
              <option value="browser">Web Speech Browser</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-[#94A3B8] mb-1">Bahasa</label>
            <select
              value={audioState.ttsLang}
              onChange={(e) => handleLangChange(e.target.value as 'id-ID' | 'en-US')}
              className="w-full rounded-md bg-[#0D0F12] border border-[#252A34] px-2 py-1.5 text-xs text-[#E2E8F0] focus:outline-none focus:border-[#E8A838]"
            >
              <option value="id-ID">Bahasa Indonesia</option>
              <option value="en-US">English (US/UK)</option>
            </select>
          </div>
        </div>

        {(audioState.ttsEngine === 'edge' || audioState.ttsEngine === 'gemini') && (
          <div>
            <label className="block text-[10px] text-[#94A3B8] mb-1">Karakter Suara</label>
            <select
              value={audioState.ttsVoice}
              onChange={(e) => onChange({ ttsVoice: e.target.value })}
              className="w-full rounded-md bg-[#0D0F12] border border-[#252A34] px-2 py-1.5 text-xs text-[#E2E8F0] focus:outline-none focus:border-[#E8A838]"
            >
              {(audioState.ttsEngine === 'edge' ? edgeVoices : GEMINI_VOICES).map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          onClick={handleGenerateClick}
          disabled={isGeneratingTts || !audioState.ttsText.trim()}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#E8A838] hover:bg-[#F0B84F] disabled:opacity-40 disabled:cursor-not-allowed text-[#0D0F12] text-xs font-semibold transition-colors"
        >
          {isGeneratingTts ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Menyambungkan suara ke video...
            </>
          ) : (
            <>
              <Mic className="w-3.5 h-3.5" />
              Buat &amp; Sambung Suara ke Video
            </>
          )}
        </button>

        {audioState.ttsNote && (
          <p className="text-[11px] text-[#FDE68A] leading-snug">{audioState.ttsNote}</p>
        )}

        {audioState.ttsBuffer && (
          <div className="space-y-2.5 p-2.5 rounded-lg bg-[#0D0F12] border border-[#252A34]">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[#34D399] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Tersambung · {audioState.ttsBuffer.duration.toFixed(1)}s
              </span>
              <button
                onClick={() =>
                  onChange({
                    ttsBuffer: null,
                    ttsBase64: null,
                    ttsMimeType: null,
                    ttsEngineUsed: null,
                  })
                }
                className="text-[#94A3B8] hover:text-[#F87171] inline-flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                Hapus
              </button>
            </div>
            {ttsAudioUrl && (
              <audio controls src={ttsAudioUrl} className="w-full h-8 accent-[#E8A838]" />
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
                  <span>Volume</span>
                  <span className="font-mono-tabular">{Math.round(audioState.ttsVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={audioState.ttsVolume}
                  onChange={(e) => onChange({ ttsVolume: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
                  <span>Mulai (detik)</span>
                  <span className="font-mono-tabular">{audioState.ttsOffset.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, duration - 1)}
                  step={0.1}
                  value={Math.min(audioState.ttsOffset, Math.max(0, duration - 1))}
                  onChange={(e) => onChange({ ttsOffset: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="border-t border-[#252A34]" />

      {/* Section 2: Procedural Music & SFX */}
      <section className="space-y-3">
        <div className="flex items-center gap-1.5">
          <Music className="w-3.5 h-3.5 text-[#E8A838]" />
          <h3 className="text-xs font-semibold text-[#F1F5F9]">Musik &amp; SFX Prosedural</h3>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(MUSIC_PRESET_LABELS) as MusicPreset[]).map((key) => {
            const active = audioState.musicPreset === key;
            return (
              <button
                key={key}
                onClick={() => onChange({ musicPreset: key })}
                className={`text-left px-2.5 py-2 rounded-md border transition-colors ${
                  active
                    ? 'bg-[#252A34] border-[#E8A838] text-[#F8FAFC]'
                    : 'bg-[#0D0F12] border-[#252A34] text-[#94A3B8] hover:border-[#3A4252] hover:text-[#E2E8F0]'
                }`}
              >
                <div className="text-[11px] font-medium truncate">{MUSIC_PRESET_LABELS[key].name}</div>
                <div className="text-[10px] text-[#64748B] truncate">{MUSIC_PRESET_LABELS[key].desc}</div>
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          <div>
            <div className="flex justify-between text-[10px] text-[#94A3B8] mb-1">
              <span>Volume Musik</span>
              <span className="font-mono-tabular">{Math.round(audioState.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audioState.musicVolume}
              onChange={(e) => onChange({ musicVolume: Number(e.target.value) })}
              className="w-full studio-slider"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={audioState.sfxEnabled}
                onChange={(e) => onChange({ sfxEnabled: e.target.checked })}
                className="accent-[#E8A838] rounded"
              />
              SFX Whoosh &amp; Impact transisi
            </label>
            <span className="text-[10px] font-mono-tabular text-[#94A3B8]">
              {Math.round(audioState.sfxVolume * 100)}%
            </span>
          </div>
        </div>
      </section>

      <div className="border-t border-[#252A34]" />

      {/* Section 3: Custom Audio Upload */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-1.5">
          <Volume2 className="w-3.5 h-3.5 text-[#E8A838]" />
          <h3 className="text-xs font-semibold text-[#F1F5F9]">Upload Audio Sendiri</h3>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFileUpload}
          className="hidden"
        />

        {audioState.customBuffer ? (
          <div className="space-y-2 p-2.5 rounded-lg bg-[#0D0F12] border border-[#252A34]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#E2E8F0] truncate">{audioState.customFileName}</span>
              <button
                onClick={() => onChange({ customBuffer: null, customFileName: null })}
                className="text-[#94A3B8] hover:text-[#F87171] shrink-0"
                title="Hapus file audio"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audioState.customVolume}
              onChange={(e) => onChange({ customVolume: Number(e.target.value) })}
              className="w-full studio-slider"
            />
          </div>
        ) : (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-dashed border-[#333B49] hover:border-[#E8A838] text-xs text-[#94A3B8] hover:text-[#F1F5F9] transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            Pilih MP3, WAV, atau OGG
          </button>
        )}
      </section>

      <button
        onClick={isPreviewingMix ? onStopMix : onPreviewMix}
        className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#1E232B] hover:bg-[#272D38] border border-[#2F3744] text-xs font-medium text-[#F1F5F9] transition-colors"
      >
        {isPreviewingMix ? (
          <>
            <Square className="w-3 h-3 fill-current text-[#E8A838]" />
            Hentikan Pratinjau Audio
          </>
        ) : (
          <>
            <Play className="w-3 h-3 fill-current text-[#E8A838]" />
            Putar Video + Semua Audio
          </>
        )}
      </button>
    </div>
  );
};
