import { FALLBACK_SCREENS, getFallbackScreen } from '../data/mockScreens';
import { Annotation, BadgeStyle, TutorialStep } from '../types/tutorial';

const VALID_STYLES: BadgeStyle[] = ['red-white', 'white-red', 'dark-white', 'yellow-dark'];

function normalizeAnnotation(raw: unknown, idx: number): Annotation | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const type = obj.type === 'circle' || obj.type === 'rect' || obj.type === 'text' ? obj.type : null;
  if (!type) return null;

  const x = typeof obj.x === 'number' && Number.isFinite(obj.x) ? Math.min(100, Math.max(0, obj.x)) : 50;
  const y = typeof obj.y === 'number' && Number.isFinite(obj.y) ? Math.min(100, Math.max(0, obj.y)) : 50;

  const base: Annotation = {
    id: typeof obj.id === 'string' && obj.id ? obj.id : `anno-${Date.now()}-${idx}`,
    type,
    x,
    y,
  };

  if (type === 'text') {
    base.text = typeof obj.text === 'string' ? obj.text : 'Tap here';
    base.style = VALID_STYLES.includes(obj.style as BadgeStyle) ? (obj.style as BadgeStyle) : 'red-white';
    base.fontSize =
      typeof obj.fontSize === 'number' && Number.isFinite(obj.fontSize)
        ? Math.min(24, Math.max(8, obj.fontSize))
        : 10;
  } else {
    base.w =
      typeof obj.w === 'number' && Number.isFinite(obj.w) ? Math.min(100, Math.max(4, obj.w)) : 24;
    base.h =
      typeof obj.h === 'number' && Number.isFinite(obj.h) ? Math.min(100, Math.max(3, obj.h)) : 10;
    base.stroke =
      typeof obj.stroke === 'number' && Number.isFinite(obj.stroke)
        ? Math.min(10, Math.max(2, obj.stroke))
        : 4;
  }

  return base;
}

export function normalizeSteps(raw: unknown): TutorialStep[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const normalized: TutorialStep[] = [];

  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const rawAnnos = Array.isArray(obj.annotations) ? obj.annotations : [];
    const annotations = rawAnnos
      .map((a, aIdx) => normalizeAnnotation(a, aIdx))
      .filter((a): a is Annotation => a !== null);

    normalized.push({
      id: typeof obj.id === 'string' && obj.id ? obj.id : `step-${index + 1}`,
      src: typeof obj.src === 'string' && obj.src ? obj.src : `./assets/step${index + 1}.png`,
      title: typeof obj.title === 'string' ? obj.title : `Step ${index + 1}`,
      desc: typeof obj.desc === 'string' ? obj.desc : '',
      annotations,
    });
  });

  return normalized.length > 0 ? normalized : null;
}

function extractBalancedArray(source: string, startBracketIndex: number): string | null {
  let depth = 0;
  let inString: '"' | "'" | '`' | null = null;
  let escaped = false;

  for (let i = startBracketIndex; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === inString) {
        inString = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      inString = ch;
    } else if (ch === '[') {
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth === 0) {
        return source.slice(startBracketIndex, i + 1);
      }
    }
  }
  return null;
}

export function parseImportedContent(content: string): {
  steps: TutorialStep[] | null;
  error?: string;
} {
  const trimmed = content.trim();

  // 1. Direct JSON file
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const candidate = Array.isArray(parsed) ? parsed : parsed?.steps;
      const normalized = normalizeSteps(candidate);
      if (normalized) return { steps: normalized };
      return { steps: null, error: 'JSON 檔案內找不到有效的步驟陣列。' };
    } catch {
      return { steps: null, error: 'JSON 格式解析失敗，請確認檔案完整。' };
    }
  }

  // 2. HTML file with const STEPS = [...] (or let/var)
  const declRegex = /(?:const|let|var)\s+STEPS\s*=\s*/g;
  const match = declRegex.exec(content);
  if (!match) {
    return {
      steps: null,
      error: '在匯入的 HTML 中找不到 const STEPS = [...] 資料結構。',
    };
  }

  const afterEquals = match.index + match[0].length;
  const openBracket = content.indexOf('[', afterEquals);
  if (openBracket === -1) {
    return { steps: null, error: '找不到 STEPS 陣列的起始符號 [。' };
  }

  const arrayLiteral = extractBalancedArray(content, openBracket);
  if (!arrayLiteral) {
    return { steps: null, error: 'STEPS 陣列結構不完整，無法擷取。' };
  }

  try {
    const parsed = JSON.parse(arrayLiteral);
    const normalized = normalizeSteps(parsed);
    if (normalized) return { steps: normalized };
    return { steps: null, error: '擷取到的 STEPS 陣列為空或格式不相容。' };
  } catch {
    // Attempt gentle JSON normalization for hand-edited JS literals (trailing commas)
    try {
      const cleaned = arrayLiteral.replace(/,\s*([}\]])/g, '$1');
      const parsed = JSON.parse(cleaned);
      const normalized = normalizeSteps(parsed);
      if (normalized) return { steps: normalized };
    } catch {
      // Fall through to error
    }
    return {
      steps: null,
      error: 'STEPS 陣列不是標準 JSON 格式，請確認檔案為匯出之 WingHR_Update_Guide.html。',
    };
  }
}

export function readImageAsOptimizedDataUrl(file: File, maxDimension = 1440): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const { width, height } = img;
        if (width <= maxDimension && height <= maxDimension) {
          resolve(rawUrl);
          return;
        }
        const scale = Math.min(maxDimension / width, maxDimension / height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const isPng = file.type === 'image/png';
        resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.9));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

const KNOWN_FILE_PATTERNS: { stepIndex: number; patterns: RegExp[] }[] = [
  { stepIndex: 0, patterns: [/4562/i, /step[\s_-]?1\b/i] },
  { stepIndex: 1, patterns: [/4563/i, /step[\s_-]?2\b/i] },
  { stepIndex: 2, patterns: [/4564/i, /step[\s_-]?3\b/i] },
  { stepIndex: 3, patterns: [/4566/i, /step[\s_-]?4\b/i] },
  { stepIndex: 4, patterns: [/4567/i, /step[\s_-]?5\b/i] },
  { stepIndex: 5, patterns: [/4568/i, /step[\s_-]?6\b/i] },
];

export async function matchUploadedImagesToSteps(
  fileList: FileList | File[],
  steps: TutorialStep[]
): Promise<{ updatedSteps: TutorialStep[]; matchedCount: number }> {
  const files = Array.from(fileList)
    .filter((f) => f.type.startsWith('image/'))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  if (files.length === 0) {
    return { updatedSteps: steps, matchedCount: 0 };
  }

  const nextSteps = steps.map((s) => ({ ...s }));
  const assignedIndices = new Set<number>();
  const unmatchedFiles: File[] = [];

  for (const file of files) {
    let matchedIdx = -1;
    for (const rule of KNOWN_FILE_PATTERNS) {
      if (
        rule.stepIndex < nextSteps.length &&
        !assignedIndices.has(rule.stepIndex) &&
        rule.patterns.some((p) => p.test(file.name))
      ) {
        matchedIdx = rule.stepIndex;
        break;
      }
    }

    if (matchedIdx !== -1) {
      const dataUrl = await readImageAsOptimizedDataUrl(file);
      nextSteps[matchedIdx] = { ...nextSteps[matchedIdx], src: dataUrl };
      assignedIndices.add(matchedIdx);
    } else {
      unmatchedFiles.push(file);
    }
  }

  // Assign remaining unmatched files sequentially to unassigned steps
  let cursor = 0;
  for (const file of unmatchedFiles) {
    while (cursor < nextSteps.length && assignedIndices.has(cursor)) {
      cursor++;
    }
    if (cursor >= nextSteps.length) break;
    const dataUrl = await readImageAsOptimizedDataUrl(file);
    nextSteps[cursor] = { ...nextSteps[cursor], src: dataUrl };
    assignedIndices.add(cursor);
    cursor++;
  }

  return { updatedSteps: nextSteps, matchedCount: assignedIndices.size };
}

async function urlToDataUrl(url: string): Promise<string> {
  if (!url || url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : url);
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

export async function inlineStepImages(steps: TutorialStep[]): Promise<TutorialStep[]> {
  return Promise.all(
    steps.map(async (step) => ({
      ...step,
      src: await urlToDataUrl(step.src),
    }))
  );
}

export function generateStandaloneHtml(steps: TutorialStep[]): string {
  const safeJson = JSON.stringify(steps, null, 2).replace(/<\//g, '<\\/');
  const fallbacksMap: Record<string, string> = {};
  steps.forEach((step, idx) => {
    fallbacksMap[step.id] = FALLBACK_SCREENS[step.id] || getFallbackScreen(step.id, idx);
  });
  const safeFallbacks = JSON.stringify(fallbacksMap).replace(/<\//g, '<\\/');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>WingHR Annual Personal Info Update Guide</title>
  <meta name="description" content="Swipe left or right to follow the step-by-step WingHR Annual Personal Data Update guide. Deadline: December 24, 2026." />
  <meta property="og:title" content="WingHR Annual Personal Info Update Guide" />
  <meta property="og:description" content="Complete your WingHR personal data verification by December 24, 2026. Swipe left or right to navigate." />
  <meta property="og:type" content="website" />
  <meta name="theme-color" content="#0f172a" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #020617;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "Segoe UI", Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
      -webkit-tap-highlight-color: transparent;
      -webkit-text-size-adjust: 100%;
      overscroll-behavior: none;
      touch-action: manipulation;
      overflow: hidden;
    }
    .shell {
      position: fixed;
      inset: 0;
      height: 100dvh;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #020617;
    }
    .card {
      position: relative;
      width: 100%;
      height: 100%;
      background: #020617;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    @media (min-width: 640px) {
      .shell { padding: 10px; }
      .card {
        max-width: 440px;
        height: min(96dvh, 920px);
        border-radius: 22px;
        border: 1px solid rgba(51, 65, 85, 0.7);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
      }
    }
    .header {
      position: relative;
      z-index: 30;
      flex-shrink: 0;
      background: #0f172a;
      border-bottom: 1px solid rgba(30, 41, 59, 0.9);
      color: #fff;
      padding: max(8px, env(safe-area-inset-top)) 12px 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .brand {
      font-size: 13px;
      font-weight: 700;
      color: #f1f5f9;
      white-space: nowrap;
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .badge {
      background: #2563eb;
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .pill-btn {
      height: 28px;
      padding: 0 10px;
      border-radius: 999px;
      border: 1px solid #334155;
      background: #1e293b;
      color: #f1f5f9;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .pill-btn.active {
      background: #2563eb;
      border-color: #60a5fa;
      color: #ffffff;
    }
    .pill-btn:disabled { opacity: 0.6; cursor: default; }
    .stage-wrap {
      position: relative;
      flex: 1;
      min-height: 0;
      width: 100%;
      overflow: hidden;
      background: #020617;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
    }
    .notes-panel {
      position: absolute;
      left: 0;
      right: 0;
      top: 0;
      z-index: 20;
      padding: 8px 10px 0;
      transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease;
      transform: translateY(-12px);
      opacity: 0;
      pointer-events: none;
    }
    .notes-panel.open {
      transform: translateY(0);
      opacity: 1;
      pointer-events: auto;
    }
    .notes-card {
      background: rgba(255, 255, 255, 0.97);
      border: 1px solid rgba(226, 232, 240, 0.95);
      border-radius: 16px;
      padding: 14px;
      box-shadow: 0 14px 34px rgba(2, 6, 23, 0.45);
    }
    .notes-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
    }
    .notes-kicker {
      font-size: 11px;
      font-weight: 600;
      color: #1d4ed8;
    }
    .notes-title {
      margin: 4px 0 0;
      font-size: 14px;
      font-weight: 700;
      line-height: 1.35;
      color: #0f172a;
      word-break: break-word;
    }
    .notes-close {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      border: none;
      background: #f1f5f9;
      color: #475569;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      flex-shrink: 0;
    }
    .notes-desc {
      margin: 8px 0 0;
      font-size: 13px;
      line-height: 1.55;
      color: #475569;
      word-break: break-word;
    }
    .track {
      display: flex;
      height: 100%;
      width: 100%;
      will-change: transform;
      transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .track.dragging { transition: none; }
    .slide {
      flex-shrink: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 4px;
    }
    .frame {
      position: relative;
      border-radius: 12px;
      overflow: hidden;
      background: #0f172a;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.5);
      will-change: transform, opacity;
      transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease-out;
    }
    .track.dragging .frame { transition: none; }
    .frame img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
      pointer-events: none;
    }
    .overlay {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    .anno-shape {
      position: absolute;
      transform: translate(-50%, -50%);
      border-style: solid;
      border-color: #ef4444;
      background: rgba(239, 68, 68, 0.08);
      box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.8), 0 4px 12px rgba(239, 68, 68, 0.35);
      box-sizing: border-box;
    }
    .anno-shape.circle { border-radius: 9999px; }
    .anno-shape.rect { border-radius: 10px; }
    .anno-pulse { animation: pulseRing 1.85s ease-in-out infinite; }
    @keyframes pulseRing {
      0%, 100% { transform: translate(-50%, -50%) scale(1); }
      50% { transform: translate(-50%, -50%) scale(1.03); }
    }
    @media (prefers-reduced-motion: reduce) {
      .anno-pulse { animation: none; }
    }
    .anno-text {
      position: absolute;
      padding: 2.5px 8px;
      border-radius: 9999px;
      font-weight: 600;
      line-height: 1;
      letter-spacing: -0.01em;
      text-align: center;
      white-space: nowrap;
      max-width: 94%;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .footer {
      flex-shrink: 0;
      border-top: 1px solid rgba(30, 41, 59, 0.85);
      background: rgba(15, 23, 42, 0.96);
      padding: 6px 14px max(8px, env(safe-area-inset-bottom));
    }
    .meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .dots { display: flex; align-items: center; gap: 6px; }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      border: none;
      padding: 0;
      background: #475569;
      cursor: pointer;
      transition: all 200ms ease;
    }
    .dot.active { width: 20px; background: #3b82f6; }
    .hint {
      font-size: 11px;
      font-weight: 500;
      color: #94a3b8;
      white-space: nowrap;
    }
  </style>
</head>
<body>
  <div class="shell">
    <div class="card">
      <header class="header">
        <div class="header-left">
          <div class="badge" id="stepCounter">1 / 6</div>
          <div class="brand">WingHR Guide</div>
        </div>
        <div class="header-actions">
          <button type="button" class="pill-btn" id="guideBtn">Guide</button>
          <button type="button" class="pill-btn" id="exportJpgBtn" title="Export all steps as JPG">&#8595; JPG</button>
        </div>
      </header>

      <div class="stage-wrap" id="stageWrap">
        <div class="notes-panel" id="notesPanel">
          <div class="notes-card">
            <div class="notes-head">
              <div>
                <div class="notes-kicker" id="notesKicker">Step 1 of 6 · Deadline: Dec 24, 2026</div>
                <div class="notes-title" id="stepTitle"></div>
              </div>
              <button type="button" class="notes-close" id="notesClose" aria-label="Close">&times;</button>
            </div>
            <p class="notes-desc" id="stepDesc"></p>
          </div>
        </div>
        <div class="track" id="track"></div>
      </div>

      <footer class="footer">
        <div class="meta-row">
          <div class="dots" id="dots"></div>
          <div class="hint">&lsaquo; Swipe left or right &rsaquo;</div>
        </div>
      </footer>
    </div>
  </div>

  <script>
    const STEPS = ${safeJson};
    const FALLBACKS = ${safeFallbacks};

    const BADGE_CSS = {
      'red-white': 'background:#dc2626;color:#ffffff;border:1px solid #b91c1c;box-shadow:0 4px 12px rgba(220,38,38,0.28);',
      'white-red': 'background:#ffffff;color:#dc2626;border:2px solid #dc2626;box-shadow:0 4px 12px rgba(15,23,42,0.16);',
      'dark-white': 'background:#0f172a;color:#ffffff;border:1px solid #334155;box-shadow:0 4px 12px rgba(15,23,42,0.28);',
      'yellow-dark': 'background:#fcd34d;color:#020617;border:1px solid #f59e0b;box-shadow:0 4px 12px rgba(15,23,42,0.18);'
    };

    let currentIndex = 0;
    let dragOffset = 0;
    let isDragging = false;
    let showNotes = false;
    const aspectById = {};
    const frames = [];

    const stageWrap = document.getElementById('stageWrap');
    const track = document.getElementById('track');
    const stepTitle = document.getElementById('stepTitle');
    const stepCounter = document.getElementById('stepCounter');
    const notesKicker = document.getElementById('notesKicker');
    const stepDesc = document.getElementById('stepDesc');
    const dotsEl = document.getElementById('dots');
    const exportJpgBtn = document.getElementById('exportJpgBtn');
    const guideBtn = document.getElementById('guideBtn');
    const notesPanel = document.getElementById('notesPanel');
    const notesClose = document.getElementById('notesClose');

    function setNotesOpen(open) {
      showNotes = open;
      notesPanel.classList.toggle('open', open);
      guideBtn.classList.toggle('active', open);
    }
    guideBtn.addEventListener('click', function () { setNotesOpen(!showNotes); });
    notesClose.addEventListener('click', function () { setNotesOpen(false); });
    notesPanel.addEventListener('pointerdown', function (e) { e.stopPropagation(); });

    // Prevent pinch zoom & Safari gesture zoom
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) {
      document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
    });
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length > 1) e.preventDefault();
    }, { passive: false });
    document.addEventListener('touchmove', function (e) {
      if (e.touches.length > 1) e.preventDefault();
    }, { passive: false });
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey) e.preventDefault();
    }, { passive: false });

    function buildSlides() {
      track.innerHTML = '';
      frames.length = 0;
      STEPS.forEach(function (step, idx) {
        const slide = document.createElement('div');
        slide.className = 'slide';

        const frame = document.createElement('div');
        frame.className = 'frame';

        const img = document.createElement('img');
        img.alt = step.title || ('Step ' + (idx + 1));
        img.draggable = false;
        img.onload = function () {
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            aspectById[step.id] = img.naturalWidth / img.naturalHeight;
            layoutFrames();
          }
        };
        img.onerror = function () {
          if (FALLBACKS[step.id] && img.src !== FALLBACKS[step.id]) {
            img.src = FALLBACKS[step.id];
          }
        };
        img.src = step.src || FALLBACKS[step.id] || '';

        const overlay = document.createElement('div');
        overlay.className = 'overlay';
        (step.annotations || []).forEach(function (a) {
          const el = document.createElement('div');
          if (a.type === 'text') {
            const safeX = Math.min(98, Math.max(2, a.x));
            el.className = 'anno-text';
            el.style.cssText = 'left:' + safeX + '%;top:' + a.y + '%;transform:translate(-' + safeX + '%,-50%);font-size:' + (a.fontSize || 10) + 'px;' + (BADGE_CSS[a.style] || BADGE_CSS['red-white']);
            el.textContent = a.text || '';
          } else {
            el.className = 'anno-shape ' + (a.type === 'circle' ? 'circle' : 'rect') + ' anno-pulse';
            el.style.left = a.x + '%';
            el.style.top = a.y + '%';
            el.style.width = (a.w || 22) + '%';
            el.style.height = (a.h || 10) + '%';
            el.style.borderWidth = (a.stroke || 4) + 'px';
          }
          overlay.appendChild(el);
        });

        frame.appendChild(img);
        frame.appendChild(overlay);
        slide.appendChild(frame);
        track.appendChild(slide);
        frames.push({ frame: frame, id: step.id });
      });
    }

    function layoutFrames() {
      const rect = stageWrap.getBoundingClientRect();
      const availW = Math.max(120, rect.width - 10);
      const availH = Math.max(180, rect.height - 10);
      frames.forEach(function (item) {
        const aspect = aspectById[item.id] || (9 / 19.5);
        let w = availW;
        let h = w / aspect;
        if (h > availH) { h = availH; w = h * aspect; }
        item.frame.style.width = Math.round(w) + 'px';
        item.frame.style.height = Math.round(h) + 'px';
      });
    }

    function updateTransforms() {
      const rect = stageWrap.getBoundingClientRect();
      const stageW = Math.max(1, rect.width);
      track.style.transform = 'translate3d(calc(' + (-currentIndex * 100) + '% + ' + dragOffset + 'px), 0, 0)';
      const virtualIdx = currentIndex - dragOffset / stageW;
      frames.forEach(function (item, idx) {
        const dist = Math.min(1, Math.abs(idx - virtualIdx));
        item.frame.style.transform = 'scale(' + (1 - dist * 0.06).toFixed(4) + ')';
        item.frame.style.opacity = (1 - dist * 0.42).toFixed(3);
      });
    }

    function renderMeta() {
      const step = STEPS[currentIndex];
      stepTitle.textContent = step.title || '';
      stepDesc.textContent = step.desc || '';
      stepCounter.textContent = (currentIndex + 1) + ' / ' + STEPS.length;
      notesKicker.textContent = 'Step ' + (currentIndex + 1) + ' of ' + STEPS.length + ' · Deadline: Dec 24, 2026';

      dotsEl.innerHTML = '';
      STEPS.forEach(function (_, idx) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'dot' + (idx === currentIndex ? ' active' : '');
        dot.setAttribute('aria-label', 'Go to step ' + (idx + 1));
        dot.addEventListener('click', function () { goTo(idx); });
        dotsEl.appendChild(dot);
      });
      updateTransforms();
    }

    function goTo(index) {
      currentIndex = Math.max(0, Math.min(STEPS.length - 1, index));
      dragOffset = 0;
      renderMeta();
    }

    let pointerId = null, startX = 0, startY = 0, startTime = 0, lastX = 0, axis = null;
    stageWrap.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (pointerId !== null) return;
      pointerId = e.pointerId;
      stageWrap.setPointerCapture(e.pointerId);
      startX = lastX = e.clientX;
      startY = e.clientY;
      startTime = performance.now();
      axis = null;
      isDragging = true;
      track.classList.add('dragging');
    });

    stageWrap.addEventListener('pointermove', function (e) {
      if (pointerId !== e.pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      lastX = e.clientX;
      if (!axis) {
        if (Math.abs(dx) > 4 || Math.abs(dy) > 8) {
          axis = Math.abs(dx) >= Math.abs(dy) * 0.75 ? 'x' : 'y';
        } else return;
      }
      if (axis !== 'x') return;
      const resisting = (currentIndex === 0 && dx > 0) || (currentIndex === STEPS.length - 1 && dx < 0);
      dragOffset = resisting ? dx * 0.25 : dx;
      updateTransforms();
    });

    function finishPointer(e) {
      if (pointerId !== e.pointerId) return;
      const dx = lastX - startX;
      const velocity = dx / Math.max(1, performance.now() - startTime);
      pointerId = null;
      isDragging = false;
      track.classList.remove('dragging');
      const threshold = Math.min(28, stageWrap.getBoundingClientRect().width * 0.08);
      const isFlick = Math.abs(dx) >= 12 && Math.abs(velocity) > 0.12;
      if (axis === 'x' || isFlick) {
        if ((dx < -threshold || (dx <= -12 && velocity < -0.12)) && currentIndex < STEPS.length - 1) currentIndex++;
        else if ((dx > threshold || (dx >= 12 && velocity > 0.12)) && currentIndex > 0) currentIndex--;
      }
      axis = null;
      dragOffset = 0;
      renderMeta();
    }
    stageWrap.addEventListener('pointerup', finishPointer);
    stageWrap.addEventListener('pointercancel', finishPointer);

    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' && currentIndex < STEPS.length - 1) goTo(currentIndex + 1);
      else if (e.key === 'ArrowLeft' && currentIndex > 0) goTo(currentIndex - 1);
      else if (e.key === 'Escape' && showNotes) setNotesOpen(false);
    });
    window.addEventListener('resize', function () { layoutFrames(); updateTransforms(); });

    // Standalone JPG Export All Steps
    function drawRoundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
    function wrapText(ctx, text, maxW) {
      const words = (text || '').split(/\s+/);
      const lines = [];
      let line = '';
      words.forEach(function (w) {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) line = test;
        else { if (line) lines.push(line); line = w; }
      });
      if (line) lines.push(line);
      return lines.length ? lines : [''];
    }
    function loadImg(src) {
      return new Promise(function (resolve, reject) {
        const i = new Image();
        i.crossOrigin = 'anonymous';
        i.onload = function () { resolve(i); };
        i.onerror = reject;
        i.src = src;
      });
    }
    function crc32(data) {
      let c = 0xffffffff;
      for (let i = 0; i < data.length; i++) {
        c ^= data[i];
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      return (c ^ 0xffffffff) >>> 0;
    }
    function buildZip(files) {
      const enc = new TextEncoder();
      const locals = [], centrals = [];
      let off = 0;
      files.forEach(function (f) {
        const nb = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
        const lh = new Uint8Array(30 + nb.length), lv = new DataView(lh.buffer);
        lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true);
        lv.setUint32(14, crc, true); lv.setUint32(18, sz, true); lv.setUint32(22, sz, true); lv.setUint16(26, nb.length, true);
        lh.set(nb, 30); locals.push(lh, f.data);
        const ch = new Uint8Array(46 + nb.length), cv = new DataView(ch.buffer);
        cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
        cv.setUint32(16, crc, true); cv.setUint32(20, sz, true); cv.setUint32(24, sz, true); cv.setUint16(28, nb.length, true); cv.setUint32(42, off, true);
        ch.set(nb, 46); centrals.push(ch); off += lh.length + sz;
      });
      const cdSize = centrals.reduce(function (s, p) { return s + p.length; }, 0);
      const eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
      ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
      ev.setUint32(12, cdSize, true); ev.setUint32(16, off, true);
      return new Blob(locals.concat(centrals, [eocd]), { type: 'application/zip' });
    }
    async function exportAllJpg() {
      exportJpgBtn.disabled = true;
      try {
        const entries = [];
        for (let idx = 0; idx < STEPS.length; idx++) {
          exportJpgBtn.textContent = (idx + 1) + '/' + STEPS.length;
          const step = STEPS[idx];
          let img;
          try { img = await loadImg(step.src || FALLBACKS[step.id]); }
          catch { img = await loadImg(FALLBACKS[step.id]); }
          const W = 1080, pad = 40, font = '-apple-system, BlinkMacSystemFont, sans-serif';
          const mc = document.createElement('canvas').getContext('2d');
          mc.font = '700 34px ' + font;
          const tLines = wrapText(mc, step.title, W - pad * 2 - 140);
          mc.font = '500 28px ' + font;
          const dLines = wrapText(mc, step.desc, W - pad * 2);
          const headerH = 72 + tLines.length * 44 + 24;
          const aspect = img.naturalHeight ? img.naturalWidth / img.naturalHeight : 9 / 19.5;
          let drawW = W - pad * 2, drawH = Math.round(drawW / aspect);
          if (drawH > 1620) { drawH = 1620; drawW = Math.round(drawH * aspect); }
          const stageH = drawH + 56, footerH = 40 + dLines.length * 40 + 48;
          const canvas = document.createElement('canvas');
          canvas.width = W; canvas.height = headerH + stageH + footerH;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, headerH);
          ctx.fillStyle = '#94a3b8'; ctx.font = '600 22px ' + font; ctx.textBaseline = 'top';
          ctx.fillText('WingHR Annual Personal Info Update Guide', pad, 28);
          ctx.fillStyle = '#fff'; ctx.font = '700 34px ' + font;
          tLines.forEach(function (l, i) { ctx.fillText(l, pad, 66 + i * 44); });
          ctx.fillStyle = '#020617'; ctx.fillRect(0, headerH, W, stageH);
          const ix = Math.round((W - drawW) / 2), iy = headerH + 28;
          ctx.save(); drawRoundRect(ctx, ix, iy, drawW, drawH, 22); ctx.clip();
          ctx.drawImage(img, ix, iy, drawW, drawH); ctx.restore();
          const sc = drawW / 340;
          (step.annotations || []).forEach(function (a) {
            const cx = ix + (a.x / 100) * drawW, cy = iy + (a.y / 100) * drawH;
            if (a.type === 'text') {
              const fs = Math.round((a.fontSize || 10) * sc);
              ctx.font = '600 ' + fs + 'px ' + font;
              const tw = ctx.measureText(a.text || '').width;
              const bw = Math.min(drawW * 0.92, tw + 16 * sc), bh = fs * 1.15 + 6 * sc;
              const sx = Math.min(98, Math.max(2, a.x));
              const bx = Math.max(ix + 4, Math.min(ix + drawW - bw - 4, ix + (sx / 100) * drawW - (sx / 100) * bw));
              const by = Math.max(iy + 4, Math.min(iy + drawH - bh - 4, cy - bh / 2));
              drawRoundRect(ctx, bx, by, bw, bh, bh / 2);
              ctx.fillStyle = a.style === 'white-red' ? '#fff' : a.style === 'dark-white' ? '#0f172a' : a.style === 'yellow-dark' ? '#fcd34d' : '#dc2626';
              ctx.fill();
              ctx.strokeStyle = a.style === 'white-red' ? '#dc2626' : '#fff'; ctx.lineWidth = Math.max(2, 1.8 * sc); ctx.stroke();
              ctx.fillStyle = a.style === 'white-red' ? '#dc2626' : a.style === 'yellow-dark' ? '#020617' : '#fff';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText(a.text || '', bx + bw / 2, by + bh / 2 + 1, bw - 14 * sc);
            } else {
              const aw = ((a.w || 22) / 100) * drawW, ah = ((a.h || 10) / 100) * drawH;
              const sw = Math.max(3, Math.round((a.stroke || 4) * sc));
              ctx.strokeStyle = '#ef4444'; ctx.lineWidth = sw;
              if (a.type === 'circle') { ctx.beginPath(); ctx.ellipse(cx, cy, aw / 2, ah / 2, 0, 0, Math.PI * 2); ctx.stroke(); }
              else { drawRoundRect(ctx, cx - aw / 2, cy - ah / 2, aw, ah, 10 * sc); ctx.stroke(); }
            }
          });
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillStyle = '#fff'; ctx.fillRect(0, headerH + stageH, W, footerH);
          ctx.fillStyle = '#334155'; ctx.font = '500 28px ' + font;
          dLines.forEach(function (l, i) { ctx.fillText(l, pad, headerH + stageH + 34 + i * 40); });
          const blob = await new Promise(function (res) { canvas.toBlob(res, 'image/jpeg', 0.92); });
          entries.push({ name: 'WingHR_Step_' + (idx + 1) + '.jpg', data: new Uint8Array(await blob.arrayBuffer()) });
        }
        const zipBlob = buildZip(entries);
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        link.href = url; link.download = 'WingHR_Update_Guide_JPGs.zip';
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      } finally {
        exportJpgBtn.disabled = false;
        exportJpgBtn.innerHTML = '&#8595; JPG';
      }
    }
    exportJpgBtn.addEventListener('click', exportAllJpg);

    buildSlides();
    layoutFrames();
    renderMeta();
  </script>
</body>
</html>`;
}

export function triggerDownloadHtml(html: string, filename = 'WingHR_Update_Guide.html'): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
