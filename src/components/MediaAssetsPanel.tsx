import React, { useRef, useState } from 'react';
import { Check, Copy, ImagePlus, Paperclip, Sparkles, Trash2 } from 'lucide-react';
import type { UploadedAsset } from '../types/studio';

interface MediaAssetsPanelProps {
  assets: UploadedAsset[];
  onAddAssets: (files: FileList | File[]) => Promise<void>;
  onRemoveAsset: (id: string) => void;
  onToggleAttach: (id: string) => void;
  onUseWithAi: (asset: UploadedAsset) => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const MediaAssetsPanel: React.FC<MediaAssetsPanelProps> = ({
  assets,
  onAddAssets,
  onRemoveAsset,
  onToggleAttach,
  onUseWithAi,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      await onAddAssets(files);
    } finally {
      setUploading(false);
    }
  };

  const handleCopySnippet = async (id: string) => {
    try {
      await navigator.clipboard.writeText(`images.${id}`);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto px-3.5 py-4 space-y-4">
      <div>
        <h3 className="text-xs font-semibold text-[#F1F5F9] mb-1">Aset Gambar &amp; Foto</h3>
        <p className="text-[11px] text-[#94A3B8] leading-relaxed">
          Upload foto, logo, karakter, atau ilustrasi. Gambar yang ditandai aktif akan langsung{' '}
          <span className="text-[#E2E8F0]">dilihat oleh AI</span> untuk diedit, dianimasikan, dan ikut dirender ke MP4.
        </p>
      </div>

      {/* Drag & drop zone */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`w-full py-5 px-4 rounded-xl border border-dashed transition-colors flex flex-col items-center gap-2 text-center ${
          dragging
            ? 'border-[#E8A838] bg-[#E8A838]/10 text-[#FDE68A]'
            : 'border-[#333B49] hover:border-[#E8A838] bg-[#0D0F12] text-[#94A3B8] hover:text-[#F1F5F9]'
        }`}
      >
        <ImagePlus className="w-5 h-5 text-[#E8A838]" />
        <div className="text-xs font-medium">
          {uploading ? 'Memuat gambar...' : 'Klik atau seret gambar ke sini'}
        </div>
        <div className="text-[10px] text-[#64748B]">PNG, JPG, WebP, atau SVG (maks 6 gambar)</div>
      </button>

      {/* Uploaded list */}
      {assets.length === 0 ? (
        <div className="py-6 text-center text-[11px] text-[#64748B] leading-relaxed">
          Belum ada gambar yang diunggah. Setelah diunggah, kamu bisa langsung menyuruh AI seperti:{' '}
          <span className="italic text-[#94A3B8]">
            &ldquo;Jadikan fotoku masuk bergaya zoom sinematik lalu muncul teks judul&rdquo;
          </span>
          .
        </div>
      ) : (
        <div className="space-y-2.5">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className={`rounded-xl bg-[#0D0F12] border overflow-hidden transition-colors ${
                asset.attachedToAi ? 'border-[#E8A838]/70' : 'border-[#252A34]'
              }`}
            >
              <div className="flex items-start gap-2.5 p-2.5">
                <img
                  src={asset.dataUrl}
                  alt={asset.name}
                  className="w-16 h-16 rounded-lg object-cover bg-[#14171C] border border-[#252A34] shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#F1F5F9] truncate">{asset.name}</div>
                      <div className="text-[10px] font-mono-tabular text-[#64748B]">
                        images.{asset.id} · {asset.width}×{asset.height} · {formatSize(asset.sizeBytes)}
                      </div>
                    </div>
                    <button
                      onClick={() => onRemoveAsset(asset.id)}
                      title="Hapus gambar"
                      className="p-1 text-[#64748B] hover:text-[#F87171] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      onClick={() => onToggleAttach(asset.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium transition-colors whitespace-nowrap ${
                        asset.attachedToAi
                          ? 'bg-[#E8A838]/20 text-[#FDE68A] border border-[#E8A838]/40'
                          : 'bg-[#1A1E26] text-[#94A3B8] border border-[#252A34] hover:text-[#E2E8F0]'
                      }`}
                    >
                      <Paperclip className="w-3 h-3" />
                      {asset.attachedToAi ? 'Dilampirkan ke AI' : 'Lampirkan ke AI'}
                    </button>

                    <button
                      onClick={() => handleCopySnippet(asset.id)}
                      title="Salin nama variabel"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1A1E26] hover:bg-[#232833] text-[10px] font-mono-tabular text-[#CBD5E1] transition-colors"
                    >
                      {copiedId === asset.id ? (
                        <Check className="w-3 h-3 text-[#34D399]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {asset.id}
                    </button>

                    <button
                      onClick={() => onUseWithAi(asset)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#252A34] hover:bg-[#313846] text-[10px] font-medium text-[#E8A838] transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="w-3 h-3" />
                      Edit dgn AI
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
