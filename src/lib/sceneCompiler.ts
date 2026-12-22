import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { RenderMode, UploadedAsset } from '../types/studio';

export interface CompiledScene {
  render: (t: number) => void;
  dispose: () => void;
  mode: RenderMode;
}

export async function loadAssetsAsImages(
  assets: UploadedAsset[],
): Promise<Record<string, HTMLImageElement>> {
  const map: Record<string, HTMLImageElement> = {};
  await Promise.all(
    assets.map(
      (asset) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            map[asset.id] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = asset.dataUrl;
        }),
    ),
  );
  return map;
}

export function detectCodeMode(code: string, fallback: RenderMode): RenderMode {
  const trimmed = code.trim();
  if (/<!doctype\s+html|<html[\s>]|<body[\s>]/i.test(trimmed)) {
    return 'html';
  }
  if (
    /(?:export\s+)?(?:function\s+createMotionScene|const\s+createMotionScene\s*=|let\s+createMotionScene\s*=|var\s+createMotionScene\s*=|window\.createMotionScene\s*=)/.test(
      trimmed,
    )
  ) {
    return 'threejs';
  }
  if (
    /(?:export\s+)?(?:function\s+renderFrame|const\s+renderFrame\s*=|let\s+renderFrame\s*=|var\s+renderFrame\s*=|window\.renderFrame\s*=)/.test(
      trimmed,
    )
  ) {
    return 'canvas2d';
  }
  return fallback;
}

function sanitizeSceneCode(raw: string): string {
  return raw
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+(?=(?:function|const|let|var)\s)/gm, '')
    .replace(/^\s*import\s+[^;]+;?\s*$/gm, '')
    .trim();
}

export function compileMotionScene(params: {
  code: string;
  mode: RenderMode;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  duration: number;
  images?: Record<string, HTMLImageElement>;
}): CompiledScene {
  const { code, mode, canvas, width, height, duration, images = {} } = params;
  const cleanCode = sanitizeSceneCode(code);
  const resolvedMode = detectCodeMode(cleanCode, mode);

  if (resolvedMode === 'canvas2d') {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Tidak dapat membuat konteks Canvas 2D.');
    }

    const factory = new Function(
      `${cleanCode}\n;const __rf = typeof renderFrame === 'function' ? renderFrame : (typeof window !== 'undefined' && typeof window.renderFrame === 'function' ? window.renderFrame : null);\nif (!__rf) { throw new Error('Fungsi renderFrame(ctx, t, duration, width, height, images) tidak ditemukan.'); }\nreturn __rf;`,
    );
    const renderFrameFn = factory() as (
      ctx: CanvasRenderingContext2D,
      t: number,
      duration: number,
      width: number,
      height: number,
      images: Record<string, HTMLImageElement>,
    ) => void;

    return {
      mode: 'canvas2d',
      render: (t: number) => {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        renderFrameFn(ctx, Math.max(0, Math.min(duration, t)), duration, width, height, images);
        ctx.restore();
      },
      dispose: () => {
        // Canvas 2D needs no explicit GPU teardown
      },
    };
  }

  if (resolvedMode === 'threejs') {
    canvas.width = width;
    canvas.height = height;

    const factory = new Function(
      'THREE',
      'RoomEnvironment',
      `${cleanCode}\n;const __cms = typeof createMotionScene === 'function' ? createMotionScene : (typeof window !== 'undefined' && typeof window.createMotionScene === 'function' ? window.createMotionScene : null);\nif (!__cms) { throw new Error('Fungsi createMotionScene({ THREE, RoomEnvironment, canvas, width, height, duration, images }) tidak ditemukan.'); }\nreturn __cms;`,
    );
    const createSceneFn = factory(THREE, RoomEnvironment) as (args: {
      THREE: typeof THREE;
      RoomEnvironment: typeof RoomEnvironment;
      canvas: HTMLCanvasElement;
      width: number;
      height: number;
      duration: number;
      images: Record<string, HTMLImageElement>;
    }) => {
      render: (t: number) => void;
      dispose?: () => void;
    };

    const instance = createSceneFn({
      THREE,
      RoomEnvironment,
      canvas,
      width,
      height,
      duration,
      images,
    });

    if (!instance || typeof instance.render !== 'function') {
      throw new Error('createMotionScene harus mengembalikan objek dengan fungsi render(t).');
    }

    return {
      mode: 'threejs',
      render: (t: number) => {
        instance.render(Math.max(0, Math.min(duration, t)));
      },
      dispose: () => {
        try {
          instance.dispose?.();
        } catch {
          // Ignore disposal errors on already-released WebGL contexts
        }
        try {
          const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
          gl?.getExtension('WEBGL_lose_context')?.loseContext();
        } catch {
          // Ignore unsupported loseContext extension
        }
      },
    };
  }

  throw new Error('Mode HTML dirender melalui iframe sandbox.');
}

export function buildHtmlSandboxDoc(
  code: string,
  duration: number,
  assets: UploadedAsset[] = [],
): string {
  const imageMapJson = JSON.stringify(
    Object.fromEntries(assets.map((a) => [a.id, a.dataUrl])),
  );

  const bridge = `<script>
window.__GERAK_DURATION__ = ${Number(duration) || 8};
window.__GERAK_IMAGES__ = ${imageMapJson};
window.addEventListener('message', function(e) {
  if (!e.data || e.data.type !== 'gerak-seek') return;
  if (typeof window.setFrameTime === 'function') {
    try { window.setFrameTime(e.data.t); } catch (err) { console.error(err); }
  }
});
window.addEventListener('error', function(e) {
  parent.postMessage({ type: 'gerak-error', message: e.message || 'Kesalahan runtime HTML' }, '*');
});
</script>`;

  if (/<\/head>/i.test(code)) {
    return code.replace(/<\/head>/i, `${bridge}</head>`);
  }
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#090b0f;}</style>
${bridge}
</head>
<body>${code}</body>
</html>`;
}
