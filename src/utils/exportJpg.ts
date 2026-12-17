import { getFallbackScreen } from '../data/mockScreens';
import { Annotation, BadgeStyle, TutorialStep } from '../types/tutorial';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function drawAnnotationOnCanvas(
  ctx: CanvasRenderingContext2D,
  anno: Annotation,
  imgX: number,
  imgY: number,
  imgW: number,
  imgH: number
) {
  const scaleFactor = imgW / 340;
  const cx = imgX + (anno.x / 100) * imgW;
  const cy = imgY + (anno.y / 100) * imgH;

  if (anno.type === 'text') {
    const fontSize = Math.round((anno.fontSize ?? 10) * scaleFactor);
    const label = anno.text || 'Tap here';
    const style: BadgeStyle = anno.style ?? 'red-white';

    ctx.save();
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    const padX = Math.round(8 * scaleFactor);
    const padY = Math.round(3 * scaleFactor);
    const textW = ctx.measureText(label).width;
    const maxBoxW = imgW * 0.92;
    const boxW = Math.min(maxBoxW, textW + padX * 2);
    const boxH = fontSize * 1.15 + padY * 2;
    const safeX = Math.min(98, Math.max(2, anno.x));
    const bx = Math.max(
      imgX + 4,
      Math.min(imgX + imgW - boxW - 4, imgX + (safeX / 100) * imgW - (safeX / 100) * boxW)
    );
    const by = Math.max(imgY + 4, Math.min(imgY + imgH - boxH - 4, cy - boxH / 2));

    let bg = '#dc2626';
    let fg = '#ffffff';
    let border = '#ffffff';
    if (style === 'white-red') {
      bg = '#ffffff';
      fg = '#dc2626';
      border = '#dc2626';
    } else if (style === 'dark-white') {
      bg = '#0f172a';
      fg = '#ffffff';
      border = '#475569';
    } else if (style === 'yellow-dark') {
      bg = '#fcd34d';
      fg = '#020617';
      border = '#f59e0b';
    }

    ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
    ctx.shadowBlur = Math.round(8 * scaleFactor);
    ctx.shadowOffsetY = Math.round(2 * scaleFactor);

    drawRoundedRectPath(ctx, bx, by, boxW, boxH, boxH / 2);
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.lineWidth = Math.max(2, Math.round(1.8 * scaleFactor));
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + boxW / 2, by + boxH / 2 + 1, boxW - padX * 1.5);
    ctx.restore();
    return;
  }

  const w = ((anno.w ?? 22) / 100) * imgW;
  const h = ((anno.h ?? 10) / 100) * imgH;
  const strokeW = Math.max(3, Math.round((anno.stroke ?? 4) * scaleFactor));

  ctx.save();
  if (anno.type === 'circle') {
    // Subtle translucent red tint inside
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.08)';
    ctx.fill();

    // Outer crisp white halo
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2 + strokeW * 0.45, h / 2 + strokeW * 0.45, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = Math.max(2, Math.round(2 * scaleFactor));
    ctx.stroke();

    // Primary red ring
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = strokeW;
    ctx.stroke();
  } else {
    const x = cx - w / 2;
    const y = cy - h / 2;
    const radius = Math.round(10 * scaleFactor);

    drawRoundedRectPath(ctx, x, y, w, h, radius);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.08)';
    ctx.fill();

    const haloPad = Math.max(2, Math.round(2 * scaleFactor));
    drawRoundedRectPath(
      ctx,
      x - haloPad,
      y - haloPad,
      w + haloPad * 2,
      h + haloPad * 2,
      radius + haloPad
    );
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = Math.max(2, Math.round(2 * scaleFactor));
    ctx.stroke();

    drawRoundedRectPath(ctx, x, y, w, h, radius);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = strokeW;
    ctx.stroke();
  }
  ctx.restore();
}

export async function renderStepCardToJpgBlob(
  step: TutorialStep,
  index: number,
  total: number
): Promise<Blob> {
  const fallbackSrc = getFallbackScreen(step.id, index);
  let img: HTMLImageElement;
  try {
    img = await loadImage(step.src || fallbackSrc);
  } catch {
    img = await loadImage(fallbackSrc);
  }

  const canvasW = 1080;
  const sidePad = 40;
  const fontFamily = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';

  // Measure title & description wrapping using a temporary context
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d')!;

  mctx.font = `700 34px ${fontFamily}`;
  const titleLines = wrapTextLines(mctx, step.title || `Step ${index + 1}`, canvasW - sidePad * 2 - 140);

  mctx.font = `500 28px ${fontFamily}`;
  const descLines = wrapTextLines(mctx, step.desc || '', canvasW - sidePad * 2);

  const headerH = 72 + titleLines.length * 44 + 24;
  const imgDisplayW = canvasW - sidePad * 2;
  const aspect = img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 9 / 19.5;
  // Cap screenshot height so very tall screens stay nicely proportioned
  const rawImgH = Math.round(imgDisplayW / aspect);
  const maxImgH = 1620;
  let drawW = imgDisplayW;
  let drawH = rawImgH;
  if (drawH > maxImgH) {
    drawH = maxImgH;
    drawW = Math.round(drawH * aspect);
  }

  const stagePadY = 28;
  const stageH = drawH + stagePadY * 2;
  const footerH = 40 + descLines.length * 40 + 48;
  const canvasH = headerH + stageH + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d')!;

  // 1. Dark Header (#0f172a)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvasW, headerH);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `600 22px ${fontFamily}`;
  ctx.textBaseline = 'top';
  ctx.fillText('WingHR Annual Personal Info Update Guide', sidePad, 28);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 34px ${fontFamily}`;
  titleLines.forEach((line, i) => {
    ctx.fillText(line, sidePad, 66 + i * 44);
  });

  // Step Counter Badge (top-right)
  const badgeText = `${index + 1} / ${total}`;
  ctx.font = `700 24px ${fontFamily}`;
  const badgeTextW = ctx.measureText(badgeText).width;
  const badgeW = badgeTextW + 38;
  const badgeH = 44;
  const badgeX = canvasW - sidePad - badgeW;
  const badgeY = Math.round((headerH - badgeH) / 2);
  drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 22);
  ctx.fillStyle = '#2563eb';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);

  // 2. Dark Stage (#020617) & Screenshot
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, headerH, canvasW, stageH);

  const imgX = Math.round((canvasW - drawW) / 2);
  const imgY = headerH + stagePadY;

  ctx.save();
  drawRoundedRectPath(ctx, imgX, imgY, drawW, drawH, 22);
  ctx.clip();
  ctx.drawImage(img, imgX, imgY, drawW, drawH);
  ctx.restore();

  // Draw baked annotations on top of screenshot
  step.annotations.forEach((anno) => {
    drawAnnotationOnCanvas(ctx, anno, imgX, imgY, drawW, drawH);
  });

  // 3. White Footer Description
  const footerY = headerH + stageH;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, footerY, canvasW, footerH);

  ctx.fillStyle = '#334155';
  ctx.font = `500 28px ${fontFamily}`;
  descLines.forEach((line, i) => {
    ctx.fillText(line, sidePad, footerY + 34 + i * 40);
  });

  ctx.fillStyle = '#94a3b8';
  ctx.font = `600 20px ${fontFamily}`;
  ctx.fillText(
    `Deadline: December 24, 2026  ·  Step ${index + 1} of ${total}`,
    sidePad,
    canvasH - 36
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas JPG encoding failed'));
      },
      'image/jpeg',
      0.92
    );
  });
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function getDosDateTime(): { time: number; date: number } {
  const now = new Date();
  const time =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((Math.floor(now.getSeconds() / 2)) & 0x1f);
  const year = Math.max(1980, now.getFullYear()) - 1980;
  const date =
    ((year & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);
  return { time, date };
}

function createStoreZipBlob(files: { name: string; data: Uint8Array<ArrayBuffer> }[]): Blob {
  const encoder = new TextEncoder();
  const { time, date } = getDosDateTime();

  const localParts: Uint8Array<ArrayBuffer>[] = [];
  const centralParts: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const crc = computeCrc32(file.data);
    const size = file.data.length;

    // Local file header (30 bytes + filename)
    const local = new Uint8Array(new ArrayBuffer(30 + nameBytes.length));
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed 2.0
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // compression method: Store (JPG already compressed)
    lv.setUint16(10, time, true);
    lv.setUint16(12, date, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    localParts.push(local, file.data);

    // Central directory header (46 bytes + filename)
    const central = new Uint8Array(new ArrayBuffer(46 + nameBytes.length));
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Store
    cv.setUint16(12, time, true);
    cv.setUint16(14, date, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    centralParts.push(central);
    offset += local.length + size;
  }

  const centralDirSize = centralParts.reduce((sum, p) => sum + p.length, 0);

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(new ArrayBuffer(22));
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralDirSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd], {
    type: 'application/zip',
  });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function exportAllStepsAsJpg(
  steps: TutorialStep[],
  onProgress?: (completed: number, total: number) => void
): Promise<number> {
  const total = steps.length;
  const entries: { name: string; data: Uint8Array<ArrayBuffer> }[] = [];

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total);
    const blob = await renderStepCardToJpgBlob(steps[i], i, total);
    const buf = await blob.arrayBuffer();
    entries.push({
      name: `WingHR_Step_${i + 1}.jpg`,
      data: new Uint8Array(buf),
    });
  }

  const zipBlob = createStoreZipBlob(entries);
  triggerBlobDownload(zipBlob, 'WingHR_Update_Guide_JPGs.zip');
  return total;
}
