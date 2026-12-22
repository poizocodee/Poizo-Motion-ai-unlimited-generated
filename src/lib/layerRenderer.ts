import type { EditableLayer } from '../types/studio';

export interface LayerHitBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

export interface SnapGuides {
  x?: number[]; // normalized 0..1 vertical guide lines
  y?: number[]; // normalized 0..1 horizontal guide lines
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

function computeLayerTransform(layer: EditableLayer, t: number, unit: number) {
  const start = Math.max(0, layer.startTime);
  const end = Math.max(start + 0.1, layer.endTime);
  const fadeDur = Math.min(0.45, (end - start) * 0.25);

  if (t < start || t > end) {
    return null;
  }

  const localT = t - start;
  const enterP = fadeDur > 0 ? clamp01(localT / fadeDur) : 1;
  const exitP = fadeDur > 0 ? clamp01((end - t) / fadeDur) : 1;
  const lifeP = clamp01(localT / (end - start));

  let alpha = layer.opacity * Math.min(1, exitP * 1.15);
  let dx = 0;
  let dy = 0;
  let scaleMult = 1;
  let typewriterRatio = 1;

  switch (layer.animation) {
    case 'fade':
      alpha *= easeOutCubic(enterP);
      break;
    case 'slide-up':
      alpha *= easeOutCubic(enterP);
      dy = (1 - easeOutCubic(enterP)) * unit * 0.09;
      break;
    case 'slide-down':
      alpha *= easeOutCubic(enterP);
      dy = -(1 - easeOutCubic(enterP)) * unit * 0.09;
      break;
    case 'slide-left':
      alpha *= easeOutCubic(enterP);
      dx = (1 - easeOutCubic(enterP)) * unit * 0.14;
      break;
    case 'pop':
      alpha *= clamp01(enterP * 1.4);
      scaleMult = Math.max(0.05, easeOutBack(enterP));
      break;
    case 'zoom-out':
      alpha *= easeOutCubic(enterP);
      scaleMult = 1.25 - easeOutCubic(enterP) * 0.25;
      break;
    case 'typewriter':
      alpha *= clamp01(enterP * 2);
      typewriterRatio = clamp01(localT / Math.min(2.2, (end - start) * 0.65));
      break;
    case 'ken-burns':
      alpha *= easeOutCubic(enterP);
      scaleMult = 1 + lifeP * 0.14;
      dx = (lifeP - 0.5) * unit * 0.035;
      break;
    case 'float':
      alpha *= easeOutCubic(enterP);
      dy = Math.sin(t * 2.2) * unit * 0.018;
      break;
    case 'none':
    default:
      break;
  }

  return { alpha, dx, dy, scaleMult, typewriterRatio, enterP };
}

function resolveFontStack(family?: EditableLayer['fontFamily']): string {
  switch (family) {
    case 'mono':
      return '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
    case 'serif':
      return 'Georgia, "Times New Roman", serif';
    case 'sans':
      return '"Plus Jakarta Sans", system-ui, sans-serif';
    case 'display':
    default:
      return '"Bricolage Grotesque", system-ui, sans-serif';
  }
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(' ');
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current || lines.length === 0) {
      lines.push(current);
    }
  }
  return lines;
}

export function renderEditableLayers(
  ctx: CanvasRenderingContext2D,
  t: number,
  width: number,
  height: number,
  layers: EditableLayer[],
  images: Record<string, HTMLImageElement>,
  selectedLayerId?: string | null,
  drawSelectionBox = false,
  guides?: SnapGuides,
): LayerHitBox[] {
  const unit = Math.min(width, height);
  const hitBoxes: LayerHitBox[] = [];

  // Optional smart snap guide lines (editor overlay only — never baked into MP4!)
  if (drawSelectionBox && guides && ((guides.x && guides.x.length > 0) || (guides.y && guides.y.length > 0))) {
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 168, 56, 0.85)';
    ctx.lineWidth = Math.max(1.2, unit * 0.0022);
    ctx.setLineDash([6, 4]);
    for (const gx of guides.x ?? []) {
      const px = gx * width;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();
    }
    for (const gy of guides.y ?? []) {
      const py = gy * height;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  for (const layer of layers) {
    if (!layer.visible) continue;
    const anim = computeLayerTransform(layer, t, unit);
    if (!anim || anim.alpha <= 0.005) continue;

    const rawCx = layer.x * width + anim.dx;
    const rawCy = layer.y * height + anim.dy;
    const rad = (layer.rotation * Math.PI) / 180;
    const marginX = Math.max(12, width * 0.035);
    const marginY = Math.max(12, height * 0.035);

    ctx.save();
    ctx.globalAlpha = clamp01(anim.alpha);

    let boxW = unit * 0.2;
    let boxH = unit * 0.1;
    let clampedCx = rawCx;
    let clampedCy = rawCy;

    if (layer.type === 'shape') {
      const sw = Math.max(12, (layer.width ?? 0.3) * width);
      const sh = Math.max(6, (layer.height ?? 0.16) * height);
      const r = Math.min(sw, sh) * ((layer.borderRadius ?? 18) / 100) * 0.5;
      boxW = layer.shape === 'circle' ? Math.min(sw, sh) : sw;
      boxH = layer.shape === 'circle' ? Math.min(sw, sh) : sh;

      ctx.translate(clampedCx, clampedCy);
      ctx.rotate(rad);
      ctx.scale(anim.scaleMult, anim.scaleMult);

      ctx.fillStyle = layer.bgColor || layer.color || 'rgba(20, 23, 28, 0.78)';
      if (layer.shape === 'circle') {
        const radCircle = boxW / 2;
        ctx.beginPath();
        ctx.arc(0, 0, radCircle, 0, Math.PI * 2);
        ctx.fill();
        if (layer.borderColor) {
          ctx.strokeStyle = layer.borderColor;
          ctx.lineWidth = Math.max(1.5, unit * 0.004);
          ctx.stroke();
        }
      } else if (layer.shape === 'line') {
        ctx.fillRect(-sw / 2, -Math.max(2, sh * 0.08) / 2, sw, Math.max(2, sh * 0.08));
      } else {
        const radius = layer.shape === 'pill' ? sh / 2 : r;
        ctx.beginPath();
        ctx.roundRect(-sw / 2, -sh / 2, sw, sh, radius);
        ctx.fill();
        if (layer.borderColor) {
          ctx.strokeStyle = layer.borderColor;
          ctx.lineWidth = Math.max(1.5, unit * 0.004);
          ctx.stroke();
        }
      }
    } else if (layer.type === 'image') {
      const img = layer.assetId ? images[layer.assetId] : undefined;
      const targetDim = Math.max(32, (layer.scale ?? 0.36) * unit);
      if (img && img.complete && img.naturalWidth > 0) {
        const ratio = img.naturalWidth / img.naturalHeight;
        const dw = ratio >= 1 ? targetDim : targetDim * ratio;
        const dh = ratio >= 1 ? targetDim / ratio : targetDim;
        const br = Math.min(dw, dh) * ((layer.borderRadius ?? 12) / 100) * 0.5;
        boxW = dw;
        boxH = dh;

        ctx.translate(clampedCx, clampedCy);
        ctx.rotate(rad);
        ctx.scale(anim.scaleMult, anim.scaleMult);

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = unit * 0.03;
        ctx.shadowOffsetY = unit * 0.01;
        ctx.beginPath();
        ctx.roundRect(-dw / 2, -dh / 2, dw, dh, br);
        ctx.fillStyle = '#0D0F12';
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-dw / 2, -dh / 2, dw, dh, br);
        ctx.clip();
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();

        if (layer.borderColor) {
          ctx.strokeStyle = layer.borderColor;
          ctx.lineWidth = Math.max(2, unit * 0.004);
          ctx.beginPath();
          ctx.roundRect(-dw / 2, -dh / 2, dw, dh, br);
          ctx.stroke();
        }
      } else {
        // Placeholder outline so user sees missing image slot clearly and can swap it
        boxW = targetDim;
        boxH = targetDim * 0.65;
        ctx.translate(clampedCx, clampedCy);
        ctx.rotate(rad);
        ctx.scale(anim.scaleMult, anim.scaleMult);
        ctx.fillStyle = 'rgba(20, 23, 28, 0.85)';
        ctx.strokeStyle = '#E8A838';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 12);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#FDE68A';
        ctx.font = `600 ${Math.round(unit * 0.025)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(layer.assetId ? `Slot: ${layer.assetId}` : 'Pilih Gambar', 0, 0);
      }
    } else if (layer.type === 'text') {
      const fullText = layer.text ?? '';
      const visibleText =
        layer.animation === 'typewriter'
          ? fullText.slice(0, Math.ceil(fullText.length * anim.typewriterRatio))
          : fullText;
      let fontSize = Math.round(((layer.fontSize ?? 6.5) / 100) * unit);
      const weight = layer.fontWeight ?? 700;
      const maxTextW = width * 0.84;
      const fontStack = resolveFontStack(layer.fontFamily);
      const subFontStack =
        layer.fontFamily === 'mono'
          ? '"JetBrains Mono", ui-monospace, monospace'
          : '"Plus Jakarta Sans", system-ui, sans-serif';
      const hasBg = Boolean(layer.bgColor && layer.bgColor !== 'transparent');
      const inferredStyle = layer.textStyle
        ? layer.textStyle
        : hasBg
          ? 'card'
          : layer.borderColor
            ? 'card'
            : 'shadow';
      const accent = layer.accentColor || layer.borderColor || layer.color || '#38BDF8';
      const align = layer.align ?? 'center';
      const revealP = easeOutCubic(anim.enterP);

      // Gently shrink font if headline would wrap past 3 lines
      ctx.font = `${weight} ${fontSize}px ${fontStack}`;
      let lines = wrapTextLines(ctx, visibleText || ' ', maxTextW);
      if (lines.length > 3 && fontSize > unit * 0.036) {
        fontSize = Math.max(Math.round(unit * 0.036), Math.round(fontSize * 0.78));
        ctx.font = `${weight} ${fontSize}px ${fontStack}`;
        lines = wrapTextLines(ctx, visibleText || ' ', maxTextW);
      }

      const subSize = Math.round(fontSize * 0.44);
      const lineH = fontSize * 1.15;

      let widest = 0;
      for (const l of lines) {
        widest = Math.max(widest, ctx.measureText(l).width);
      }

      let subLines: string[] = [];
      if (layer.subtext) {
        ctx.font = `500 ${subSize}px ${subFontStack}`;
        subLines = wrapTextLines(ctx, layer.subtext, maxTextW);
        for (const sl of subLines) {
          widest = Math.max(widest, ctx.measureText(sl).width);
        }
      }

      const subLineH = subSize * 1.34;
      const totalTextH =
        lines.length * lineH + (subLines.length > 0 ? unit * 0.014 + subLines.length * subLineH : 0);

      const isPill = inferredStyle === 'pill';
      const isCard = inferredStyle === 'card';
      const isEditorial = inferredStyle === 'editorial';
      const barWidth = isEditorial ? Math.max(4, unit * 0.009) : 0;
      const barGap = isEditorial ? unit * 0.022 : 0;
      const padX = isPill
        ? unit * 0.044
        : isCard
          ? unit * 0.042
          : isEditorial
            ? unit * 0.03 + barWidth + barGap * 0.4
            : unit * 0.018;
      const padY = isPill
        ? unit * 0.018
        : isCard
          ? unit * 0.026
          : isEditorial
            ? unit * 0.02
            : unit * 0.012;
      boxW = widest + padX * 2;
      boxH = totalTextH + padY * 2;

      // Clamp box center inside viewport so left/right aligned titles NEVER get sliced off-screen!
      const halfW = (boxW * anim.scaleMult) / 2;
      const halfH = (boxH * anim.scaleMult) / 2;
      const minCx = marginX + halfW;
      const maxCx = width - marginX - halfW;
      const minCy = marginY + halfH;
      const maxCy = height - marginY - halfH;
      clampedCx = minCx <= maxCx ? Math.max(minCx, Math.min(maxCx, rawCx)) : width / 2;
      clampedCy = minCy <= maxCy ? Math.max(minCy, Math.min(maxCy, rawCy)) : height / 2;

      ctx.translate(clampedCx, clampedCy);
      ctx.rotate(rad);
      ctx.scale(anim.scaleMult, anim.scaleMult);

      if (isCard || isPill) {
        const radius = isPill ? boxH / 2 : Math.min(boxH * 0.3, unit * 0.022);
        ctx.beginPath();
        ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, radius);
        if (hasBg && layer.bgColor) {
          ctx.fillStyle = layer.bgColor;
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(10, 14, 24, 0.72)';
          ctx.fill();
        }
        if (layer.borderColor) {
          ctx.strokeStyle = layer.borderColor;
          ctx.lineWidth = Math.max(1.5, unit * 0.003);
          ctx.stroke();
        }
      } else if (isEditorial) {
        if (hasBg && layer.bgColor) {
          ctx.fillStyle = layer.bgColor;
          ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
        }
        const barX = align === 'right' ? boxW / 2 - barWidth : -boxW / 2;
        const barH = boxH * revealP;
        ctx.fillStyle = accent;
        ctx.fillRect(barX, -barH / 2, barWidth, barH);
      }

      ctx.textAlign = align;
      ctx.textBaseline = 'top';
      const anchorX = isEditorial
        ? align === 'right'
          ? boxW / 2 - barWidth - barGap
          : -boxW / 2 + barWidth + barGap
        : align === 'left'
          ? -widest / 2
          : align === 'right'
            ? widest / 2
            : 0;
      let cursorY = -totalTextH / 2;

      ctx.save();
      ctx.font = `${weight} ${fontSize}px ${fontStack}`;
      if (inferredStyle === 'shadow' || inferredStyle === 'editorial' || inferredStyle === 'underline') {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
        ctx.shadowBlur = unit * 0.028;
        ctx.shadowOffsetY = unit * 0.006;
      } else if (inferredStyle === 'glow') {
        ctx.shadowColor = accent;
        ctx.shadowBlur = unit * 0.036;
        ctx.shadowOffsetY = 0;
      }

      if (inferredStyle === 'outline') {
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(3, fontSize * 0.14);
        ctx.strokeStyle = layer.borderColor || '#0D0F12';
        for (const l of lines) {
          ctx.strokeText(l, anchorX, cursorY);
          cursorY += lineH;
        }
        cursorY = -totalTextH / 2;
      }

      ctx.fillStyle = layer.color || '#F8FAFC';
      for (const l of lines) {
        ctx.fillText(l, anchorX, cursorY);
        cursorY += lineH;
      }
      ctx.restore();

      if (inferredStyle === 'underline') {
        const lineW = widest * revealP;
        const lineHpx = Math.max(3, unit * 0.0075);
        const startX =
          align === 'left' ? anchorX : align === 'right' ? anchorX - lineW : -lineW / 2;
        ctx.fillStyle = accent;
        ctx.fillRect(startX, cursorY - lineH * 0.08, lineW, lineHpx);
        cursorY += lineHpx + unit * 0.006;
      }

      if (subLines.length > 0) {
        cursorY += unit * 0.014;
        ctx.save();
        if (inferredStyle === 'shadow' || inferredStyle === 'editorial') {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
          ctx.shadowBlur = unit * 0.018;
          ctx.shadowOffsetY = unit * 0.003;
        }
        ctx.font = `500 ${subSize}px ${subFontStack}`;
        ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
        for (const sl of subLines) {
          ctx.fillText(sl, anchorX, cursorY);
          cursorY += subLineH;
        }
        ctx.restore();
      }
    }

    // Optional selection bounding box with crisp resize handles (never baked into MP4!)
    if (drawSelectionBox && selectedLayerId === layer.id) {
      ctx.strokeStyle = '#E8A838';
      ctx.lineWidth = Math.max(2, unit * 0.0032);
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(-boxW / 2 - 5, -boxH / 2 - 5, boxW + 10, boxH + 10);
      ctx.setLineDash([]);
      const hw = boxW / 2 + 5;
      const hh = boxH / 2 + 5;
      const hr = Math.max(6, unit * 0.011);
      [
        [-hw, -hh],
        [hw, -hh],
        [-hw, hh],
        [hw, hh],
      ].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, hr, 0, Math.PI * 2);
        ctx.fillStyle = '#0D0F12';
        ctx.fill();
        ctx.strokeStyle = '#E8A838';
        ctx.lineWidth = Math.max(2, unit * 0.0035);
        ctx.stroke();
      });
    }

    ctx.restore();

    hitBoxes.push({
      id: layer.id,
      x: clampedCx - (boxW * anim.scaleMult) / 2,
      y: clampedCy - (boxH * anim.scaleMult) / 2,
      w: boxW * anim.scaleMult,
      h: boxH * anim.scaleMult,
      cx: clampedCx,
      cy: clampedCy,
    });
  }

  return hitBoxes;
}
