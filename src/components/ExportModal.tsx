import React, { useRef, useState } from 'react';
import { CheckCircle2, Download, Film, Loader2, X } from 'lucide-react';
import { exportMotionToMp4 } from '../lib/mp4Exporter';
import {
  RESOLUTION_SPECS,
  type AspectPreset,
  type AudioTrackState,
  type EditableLayer,
  type ExportProgress,
  type ExportQuality,
  type ExportResult,
  type MotionScene,
  type RenderMode,
  type UploadedAsset,
} from '../types/studio';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  code: string;
  mode: RenderMode;
  scenes?: MotionScene[];
  aspect: AspectPreset;
  customWidth: number;
  customHeight: number;
  fps: number;
  duration: number;
  audioState: AudioTrackState;
  assets: UploadedAsset[];
  layers: EditableLayer[];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDurationLabel(sec: number): string {
  if (sec < 60) return `${sec.toFixed(1)} dtk`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m} mnt ${s} dtk`;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  title,
  code,
  mode,
  scenes,
  aspect,
  customWidth,
  customHeight,
  fps: defaultFps,
  duration,
  audioState,
  assets,
  layers,
}) => {
  const [quality, setQuality] = useState<ExportQuality>('720p');
  const [fps, setFps] = useState<number>(defaultFps);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  if (!isOpen) return null;

  const isCustom = aspect === 'custom';
  const width = isCustom
    ? Math.max(240, Math.min(3840, customWidth))
    : quality === '1080p'
      ? RESOLUTION_SPECS[aspect].width1080
      : RESOLUTION_SPECS[aspect].width720;
  const height = isCustom
    ? Math.max(240, Math.min(3840, customHeight))
    : quality === '1080p'
      ? RESOLUTION_SPECS[aspect].height1080
      : RESOLUTION_SPECS[aspect].height720;

  const totalFrames = Math.ceil(duration * fps);
  const hasAudio =
    !audioState.muted &&
    (audioState.musicPreset !== 'none' ||
      audioState.sfxEnabled ||
      audioState.ttsBuffer !== null ||
      audioState.customBuffer !== null);

  const handleStartExport = async () => {
    setError(null);
    if (result) {
      URL.revokeObjectURL(result.url);
      setResult(null);
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setIsExporting(true);
    try {
      const res = await exportMotionToMp4({
        code,
        mode,
        scenes,
        width,
        height,
        fps,
        duration,
        title,
        audioState,
        assets,
        layers,
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
      });
      setResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ekspor video gagal.');
      setProgress(null);
    } finally {
      setIsExporting(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleClose = () => {
    if (isExporting) {
      abortRef.current?.abort();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#14171C] border border-[#252A34] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#252A34]">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-[#E8A838]" />
            <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Ekspor Video MP4</h2>
          </div>
          <button
            onClick={handleClose}
            aria-label="Tutup dialog ekspor"
            className="p-1.5 rounded text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1E232B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {!result && !isExporting && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#94A3B8] mb-1.5">
                    {isCustom ? 'Resolusi Kustom' : 'Resolusi'}
                  </label>
                  {isCustom ? (
                    <div className="py-2 px-3 rounded-lg bg-[#0D0F12] border border-[#252A34] text-xs font-mono-tabular text-[#F1F5F9]">
                      {width} × {height} px
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1 bg-[#0D0F12] p-1 rounded-lg border border-[#252A34]">
                      {(['720p', '1080p'] as ExportQuality[]).map((q) => (
                        <button
                          key={q}
                          onClick={() => setQuality(q)}
                          className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                            quality === q
                              ? 'bg-[#252A34] text-[#F1F5F9]'
                              : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                          }`}
                        >
                          {q === '1080p' ? 'Full HD' : 'HD 720p'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#94A3B8] mb-1.5">Frame Rate</label>
                  <div className="grid grid-cols-3 gap-1 bg-[#0D0F12] p-1 rounded-lg border border-[#252A34]">
                    {[24, 30, 60].map((val) => (
                      <button
                        key={val}
                        onClick={() => setFps(val)}
                        className={`py-1.5 text-xs font-mono-tabular font-medium rounded-md transition-colors ${
                          fps === val
                            ? 'bg-[#252A34] text-[#F1F5F9]'
                            : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 py-3 border-y border-[#252A34] text-xs">
                <div>
                  <div className="text-[#64748B] text-[10px]">Dimensi</div>
                  <div className="font-mono-tabular text-[#E2E8F0] font-medium mt-0.5">
                    {width}×{height}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[10px]">Durasi</div>
                  <div className="font-mono-tabular text-[#E2E8F0] font-medium mt-0.5">
                    {formatDurationLabel(duration)}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[10px]">Frame</div>
                  <div className="font-mono-tabular text-[#E2E8F0] font-medium mt-0.5">
                    {totalFrames.toLocaleString('id-ID')}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[10px]">Isi Video</div>
                  <div className="text-[#E2E8F0] font-medium mt-0.5">
                    {scenes && scenes.length > 0 ? `${scenes.length} babak` : '1 babak'} · {hasAudio ? 'Audio' : 'Bisu'}
                  </div>
                </div>
              </div>

              {duration > 120 && (
                <div className="px-3 py-2 rounded-lg bg-[#231C0F] border border-[#71551E] text-[11px] text-[#FDE68A] leading-snug">
                  Video berdurasi panjang ({formatDurationLabel(duration)}) akan memerlukan waktu render dan memori browser lebih besar. Disarankan memakai 720p dan 24/30 fps agar stabil.
                </div>
              )}

              <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                Video dirender frame-demi-frame langsung di browser menggunakan{' '}
                <span className="text-[#E2E8F0]">WebCodecs H.264</span> dan open-source{' '}
                <span className="text-[#E2E8F0]">mp4-muxer</span> — gratis tanpa server berbayar.
                Semua gambar yang kamu unggah ikut dirender otomatis.
              </p>

              {error && (
                <div className="px-3 py-2.5 rounded-lg bg-[#1F1215] border border-[#7F1D1D] text-xs text-[#FECACA]">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={handleClose}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#CBD5E1] hover:bg-[#1E232B] transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleStartExport}
                  className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#E8A838] hover:bg-[#F0B84F] text-[#0D0F12] text-xs font-semibold transition-colors"
                >
                  <Film className="w-3.5 h-3.5" />
                  Mulai Render MP4
                </button>
              </div>
            </>
          )}

          {isExporting && progress && (
            <div className="space-y-4 py-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-[#F1F5F9] font-medium">
                  <Loader2 className="w-4 h-4 animate-spin text-[#E8A838]" />
                  <span>{progress.message}</span>
                </div>
                <span className="font-mono-tabular text-[#E8A838] font-semibold">
                  {progress.percent}%
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-[#252A34] overflow-hidden">
                <div
                  className="h-full bg-[#E8A838] transition-[width] duration-150"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                <span className="font-mono-tabular">
                  Frame {progress.currentFrame} / {progress.totalFrames}
                </span>
                <span>{progress.encoderUsed || 'Menyiapkan encoder...'}</span>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  onClick={handleCancel}
                  className="px-3.5 py-1.5 rounded-lg border border-[#333B49] text-xs text-[#CBD5E1] hover:bg-[#1E232B]"
                >
                  Batalkan
                </button>
              </div>
            </div>
          )}

          {result && !isExporting && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#34D399]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Video selesai dirender dan siap diunduh.</span>
              </div>

              <video
                src={result.url}
                controls
                autoPlay
                loop
                className="w-full max-h-60 rounded-lg bg-black border border-[#252A34]"
              />

              <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                <span className="truncate max-w-[60%] font-mono-tabular">{result.filename}</span>
                <span className="font-mono-tabular">
                  {formatBytes(result.sizeBytes)} · {formatDurationLabel(result.durationSec)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[10px] text-[#64748B] truncate">{result.encoderUsed}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      URL.revokeObjectURL(result.url);
                      setResult(null);
                    }}
                    className="px-3 py-2 rounded-lg text-xs text-[#CBD5E1] hover:bg-[#1E232B]"
                  >
                    Render Ulang
                  </button>
                  <a
                    href={result.url}
                    download={result.filename}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E8A838] hover:bg-[#F0B84F] text-[#0D0F12] text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh Video
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
