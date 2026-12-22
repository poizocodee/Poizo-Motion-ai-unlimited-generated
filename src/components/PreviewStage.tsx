import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Maximize2, Minimize2, RotateCw } from 'lucide-react';
import {
  renderEditableLayers,
  type LayerHitBox,
  type SnapGuides,
} from '../lib/layerRenderer';
import {
  buildHtmlSandboxDoc,
  compileMotionScene,
  detectCodeMode,
  loadAssetsAsImages,
  type CompiledScene,
} from '../lib/sceneCompiler';
import type { EditableLayer, RenderMode, UploadedAsset } from '../types/studio';

interface PreviewStageProps {
  sceneKey?: string;
  code: string;
  mode: RenderMode;
  width: number;
  height: number;
  duration: number;
  currentTime: number;
  runNonce: number;
  assets: UploadedAsset[];
  layers: EditableLayer[];
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  onMoveLayer: (id: string, x: number, y: number) => void;
  onPatchLayer?: (id: string, patch: Partial<EditableLayer>) => void;
  onError: (err: string | null) => void;
  onReload: () => void;
  isGenerating?: boolean;
  generationStatus?: string | null;
}

type DragState =
  | {
      kind: 'move';
      id: string;
      startClientX: number;
      startClientY: number;
      startX: number;
      startY: number;
    }
  | {
      kind: 'resize';
      id: string;
      centerClientX: number;
      centerClientY: number;
      startDist: number;
      startFontSize: number;
      startScale: number;
      startWidth: number;
      startHeight: number;
      type: EditableLayer['type'];
    };

export const PreviewStage: React.FC<PreviewStageProps> = ({
  sceneKey = 'default',
  code,
  mode,
  width,
  height,
  duration,
  currentTime,
  runNonce,
  assets,
  layers,
  selectedLayerId,
  onSelectLayer,
  onMoveLayer,
  onPatchLayer,
  onError,
  onReload,
  isGenerating = false,
  generationStatus = null,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const sceneRef = useRef<CompiledScene | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});
  const hitBoxesRef = useRef<LayerHitBox[]>([]);
  const dragRef = useRef<DragState | null>(null);
  const guidesRef = useRef<SnapGuides | undefined>(undefined);
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;

  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [inlineEdit, setInlineEdit] = useState<{
    id: string;
    value: string;
    leftPct: number;
    topPct: number;
    widthPct: number;
  } | null>(null);

  const assetKey = useMemo(
    () => assets.map((a) => `${a.id}:${a.sizeBytes}`).join('|'),
    [assets],
  );

  const hasCode = code.trim().length > 0;
  const effectiveMode = useMemo(() => detectCodeMode(code, mode), [code, mode]);

  const htmlDoc = useMemo(() => {
    if (effectiveMode !== 'html' || !hasCode) return '';
    return buildHtmlSandboxDoc(code, duration, assets);
  }, [code, effectiveMode, duration, assets, runNonce, hasCode]);

  const redrawOverlay = (
    t = currentTimeRef.current,
    selId = selectedLayerId,
    imgMap = imagesRef.current,
  ) => {
    const ov = overlayCanvasRef.current;
    if (!ov) return;
    const ctx = ov.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    hitBoxesRef.current = renderEditableLayers(
      ctx,
      t,
      width,
      height,
      layers,
      imgMap,
      selId,
      true,
      guidesRef.current,
    );
  };

  // Keep decoded images cached in ref for both base scene & editable overlay
  useEffect(() => {
    let cancelled = false;
    void loadAssetsAsImages(assets).then((map) => {
      if (!cancelled) {
        imagesRef.current = map;
        redrawOverlay(currentTimeRef.current, selectedLayerId, map);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetKey]);

  // Compile Canvas 2D / Three.js scene
  useEffect(() => {
    if (effectiveMode === 'html' || !hasCode) {
      sceneRef.current?.dispose();
      sceneRef.current = null;
      setRuntimeError(null);
      onError(null);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    sceneRef.current?.dispose();
    sceneRef.current = null;

    let cancelled = false;
    const init = async () => {
      const images = await loadAssetsAsImages(assets);
      imagesRef.current = images;
      if (cancelled) return;
      try {
        const compiled = compileMotionScene({
          code,
          mode: effectiveMode,
          canvas,
          width,
          height,
          duration,
          images,
        });
        if (cancelled) {
          compiled.dispose();
          return;
        }
        sceneRef.current = compiled;
        compiled.render(currentTimeRef.current);
        setRuntimeError(null);
        onError(null);
      } catch (err: unknown) {
        try {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#0D0F12';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
        } catch {
          // Ignore WebGL context access errors
        }
        const msg = err instanceof Error ? err.message : 'Gagal mengompilasi kode animasi.';
        setRuntimeError(msg);
        onError(msg);
      }
    };

    void init();

    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey, code, effectiveMode, width, height, duration, assetKey, runNonce, hasCode]);

  // Render base scene frame + editable layers overlay frame on every change
  useEffect(() => {
    if (effectiveMode === 'html') {
      try {
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'gerak-seek', t: currentTime },
          '*',
        );
      } catch {
        // Ignore cross-origin frame init race
      }
    } else if (sceneRef.current) {
      try {
        sceneRef.current.render(currentTime);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Kesalahan saat merender frame.';
        setRuntimeError(msg);
        onError(msg);
      }
    }

    redrawOverlay(currentTime, selectedLayerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTime, effectiveMode, width, height, layers, selectedLayerId, onError]);

  const computeSnappedPos = (rawX: number, rawY: number, movingId: string) => {
    const threshold = 0.018;
    const xTargets = [0.5, 0.333, 0.667, 0.25, 0.75];
    const yTargets = [0.5, 0.333, 0.667, 0.16, 0.82];
    for (const l of layers) {
      if (l.id === movingId || !l.visible) continue;
      xTargets.push(l.x);
      yTargets.push(l.y);
    }

    let snappedX = rawX;
    let snappedY = rawY;
    const gx: number[] = [];
    const gy: number[] = [];

    for (const tx of xTargets) {
      if (Math.abs(rawX - tx) < threshold) {
        snappedX = tx;
        gx.push(tx);
        break;
      }
    }
    for (const ty of yTargets) {
      if (Math.abs(rawY - ty) < threshold) {
        snappedY = ty;
        gy.push(ty);
        break;
      }
    }
    guidesRef.current = gx.length > 0 || gy.length > 0 ? { x: gx, y: gy } : undefined;
    return {
      x: Math.max(0.06, Math.min(0.94, snappedX)),
      y: Math.max(0.06, Math.min(0.94, snappedY)),
    };
  };

  // Pointer interactions: corner resize, smart snap drag-to-move, click-to-select
  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (inlineEdit) return;
    const ov = overlayCanvasRef.current;
    if (!ov) return;
    const rect = ov.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * width;
    const py = ((e.clientY - rect.top) / rect.height) * height;
    const boxes = hitBoxesRef.current;

    // 1. Check corner resize handles on currently selected layer first
    if (selectedLayerId && onPatchLayer) {
      const selBox = boxes.find((b) => b.id === selectedLayerId);
      const selLayer = layers.find((l) => l.id === selectedLayerId);
      if (selBox && selLayer) {
        const hw = selBox.w / 2 + 5;
        const hh = selBox.h / 2 + 5;
        const corners = [
          [selBox.cx - hw, selBox.cy - hh],
          [selBox.cx + hw, selBox.cy - hh],
          [selBox.cx - hw, selBox.cy + hh],
          [selBox.cx + hw, selBox.cy + hh],
        ];
        const hitRadius = Math.max(16, Math.min(width, height) * 0.032);
        const hitCorner = corners.some(([cx, cy]) => Math.hypot(px - cx, py - cy) <= hitRadius);
        if (hitCorner) {
          const centerClientX = rect.left + (selBox.cx / width) * rect.width;
          const centerClientY = rect.top + (selBox.cy / height) * rect.height;
          dragRef.current = {
            kind: 'resize',
            id: selLayer.id,
            centerClientX,
            centerClientY,
            startDist: Math.max(18, Math.hypot(e.clientX - centerClientX, e.clientY - centerClientY)),
            startFontSize: selLayer.fontSize ?? 6.5,
            startScale: selLayer.scale ?? 0.45,
            startWidth: selLayer.width ?? 0.4,
            startHeight: selLayer.height ?? 0.16,
            type: selLayer.type,
          };
          ov.setPointerCapture(e.pointerId);
          return;
        }
      }
    }

    // 2. Hit test top-most layer body
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (px >= b.x - 10 && px <= b.x + b.w + 10 && py >= b.y - 10 && py <= b.y + b.h + 10) {
        const layer = layers.find((l) => l.id === b.id);
        if (layer) {
          onSelectLayer(layer.id);
          dragRef.current = {
            kind: 'move',
            id: layer.id,
            startClientX: e.clientX,
            startClientY: e.clientY,
            startX: layer.x,
            startY: layer.y,
          };
          ov.setPointerCapture(e.pointerId);
          return;
        }
      }
    }
    guidesRef.current = undefined;
    onSelectLayer(null);
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const ov = overlayCanvasRef.current;
    if (!drag || !ov) return;

    if (drag.kind === 'move') {
      const rect = ov.getBoundingClientRect();
      const dx = (e.clientX - drag.startClientX) / rect.width;
      const dy = (e.clientY - drag.startClientY) / rect.height;
      const snapped = computeSnappedPos(drag.startX + dx, drag.startY + dy, drag.id);
      onMoveLayer(drag.id, Number(snapped.x.toFixed(3)), Number(snapped.y.toFixed(3)));
    } else if (drag.kind === 'resize' && onPatchLayer) {
      const curDist = Math.max(
        18,
        Math.hypot(e.clientX - drag.centerClientX, e.clientY - drag.centerClientY),
      );
      const ratio = Math.max(0.3, Math.min(3.5, curDist / drag.startDist));
      if (drag.type === 'text') {
        const nextSize = Math.max(2, Math.min(20, Number((drag.startFontSize * ratio).toFixed(1))));
        onPatchLayer(drag.id, { fontSize: nextSize });
      } else if (drag.type === 'image') {
        const nextScale = Math.max(0.08, Math.min(1.5, Number((drag.startScale * ratio).toFixed(2))));
        onPatchLayer(drag.id, { scale: nextScale });
      } else {
        onPatchLayer(drag.id, {
          width: Math.max(0.05, Math.min(0.95, Number((drag.startWidth * ratio).toFixed(2)))),
          height: Math.max(0.03, Math.min(0.9, Number((drag.startHeight * ratio).toFixed(2)))),
        });
      }
    }
  };

  const handleOverlayPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      guidesRef.current = undefined;
      overlayCanvasRef.current?.releasePointerCapture(e.pointerId);
      redrawOverlay();
    }
  };

  const handleOverlayDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onPatchLayer) return;
    const ov = overlayCanvasRef.current;
    if (!ov) return;
    const rect = ov.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * width;
    const py = ((e.clientY - rect.top) / rect.height) * height;
    const boxes = hitBoxesRef.current;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (px >= b.x - 10 && px <= b.x + b.w + 10 && py >= b.y - 10 && py <= b.y + b.h + 10) {
        const layer = layers.find((l) => l.id === b.id);
        if (layer && layer.type === 'text') {
          onSelectLayer(layer.id);
          setInlineEdit({
            id: layer.id,
            value: layer.text ?? '',
            leftPct: Math.max(5, Math.min(80, (b.cx / width) * 100)),
            topPct: Math.max(8, Math.min(88, (b.cy / height) * 100)),
            widthPct: Math.max(28, Math.min(84, (b.w / width) * 100 + 8)),
          });
          return;
        }
      }
    }
  };

  const commitInlineEdit = () => {
    if (inlineEdit && onPatchLayer) {
      onPatchLayer(inlineEdit.id, { text: inlineEdit.value });
    }
    setInlineEdit(null);
  };

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === 'gerak-error' && e.data?.message) {
        const msg = String(e.data.message);
        setRuntimeError(msg);
        onError(msg);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onError]);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      try {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } catch {
        // Ignore unsupported fullscreen
      }
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const aspectRatioCss = `${width} / ${height}`;

  return (
    <div
      ref={containerRef}
      className="relative flex flex-1 min-h-0 items-center justify-center overflow-hidden stage-backdrop p-4 sm:p-6"
    >
      <div
        className="relative flex items-center justify-center bg-[#090B0F] shadow-2xl border border-[#252A34] overflow-hidden"
        style={{
          aspectRatio: aspectRatioCss,
          maxWidth: '100%',
          maxHeight: '100%',
          width: width >= height ? '100%' : 'auto',
          height: height > width ? '100%' : 'auto',
        }}
      >
        {!hasCode ? (
          <div className="flex flex-col items-center justify-center text-center px-6 gap-2 text-[#94A3B8]">
            <p className="text-sm font-medium text-[#E2E8F0]">Kanvas siap digunakan</p>
            <p className="text-xs max-w-sm">
              Pilih durasi, gaya visual, lalu tulis prompt di panel kiri untuk membuat animasi.
            </p>
          </div>
        ) : effectiveMode === 'html' ? (
          <iframe
            key={`${sceneKey}-${runNonce}`}
            ref={iframeRef}
            title="Pratinjau Animasi HTML"
            sandbox="allow-scripts"
            srcDoc={htmlDoc}
            className="w-full h-full border-0 bg-[#090B0F]"
          />
        ) : (
          <canvas
            key={`${sceneKey}-${effectiveMode}-${runNonce}`}
            ref={canvasRef}
            width={width}
            height={height}
            className="w-full h-full block"
          />
        )}

        {/* Interactive Editable Layers Overlay Canvas */}
        <canvas
          ref={overlayCanvasRef}
          width={width}
          height={height}
          onPointerDown={handleOverlayPointerDown}
          onPointerMove={handleOverlayPointerMove}
          onPointerUp={handleOverlayPointerUp}
          onDoubleClick={handleOverlayDoubleClick}
          className="absolute inset-0 w-full h-full cursor-move"
          style={{ touchAction: 'none' }}
        />

        {/* Inline double-click text editor floating right over the selected layer */}
        {inlineEdit && (
          <div
            className="absolute z-20"
            style={{
              left: `${inlineEdit.leftPct}%`,
              top: `${inlineEdit.topPct}%`,
              width: `${inlineEdit.widthPct}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <input
              type="text"
              autoFocus
              value={inlineEdit.value}
              onChange={(e) => setInlineEdit({ ...inlineEdit, value: e.target.value })}
              onBlur={commitInlineEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitInlineEdit();
                } else if (e.key === 'Escape') {
                  setInlineEdit(null);
                }
              }}
              className="w-full rounded-md bg-[#0D0F12]/95 border-2 border-[#E8A838] px-3 py-1.5 text-center text-sm font-semibold text-[#FFFFFF] shadow-xl focus:outline-none"
            />
          </div>
        )}

        {isGenerating && (
          <div className="absolute inset-0 bg-[#0D0F12]/90 backdrop-blur-sm flex flex-col items-center justify-center gap-3 z-30 px-6 text-center">
            <div className="w-7 h-7 rounded-full border-2 border-[#E8A838] border-t-transparent animate-spin" />
            <div className="text-sm font-medium text-[#F1F5F9]">
              {generationStatus || 'Menyusun adegan baru sesuai prompt...'}
            </div>
            <div className="text-[11px] text-[#94A3B8]">
              Layar akan otomatis beralih begitu babak pertama selesai dibuat.
            </div>
          </div>
        )}

        {runtimeError && (
          <div className="absolute inset-x-3 bottom-3 bg-[#1F1215] border border-[#7F1D1D] text-[#FECACA] px-3.5 py-2.5 rounded-lg flex items-start gap-2.5 text-xs shadow-lg z-20">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#F87171] mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-[#FCA5A5] mb-0.5">Kesalahan Kode</div>
              <div className="font-mono-tabular break-words opacity-90">{runtimeError}</div>
            </div>
            <button
              onClick={onReload}
              className="px-2 py-1 rounded bg-[#7F1D1D]/50 hover:bg-[#7F1D1D] text-[#FEE2E2] whitespace-nowrap shrink-0"
            >
              Muat Ulang
            </button>
          </div>
        )}
      </div>

      <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
        <button
          onClick={onReload}
          title="Muat ulang scene"
          className="p-2 rounded-md bg-[#14171C] border border-[#252A34] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#3A4252] transition-colors"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
          className="p-2 rounded-md bg-[#14171C] border border-[#252A34] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#3A4252] transition-colors"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};
