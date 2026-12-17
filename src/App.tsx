import { useCallback, useEffect, useState } from 'react';
import { Download, ImageDown, Loader2, Smartphone } from 'lucide-react';
import { EditorWorkspace } from './components/EditorWorkspace';
import { SwipePreview } from './components/SwipePreview';
import { DEFAULT_STEPS, REAL_ASSET_BY_STEP_ID } from './data/defaultSteps';
import { AppMode, STORAGE_KEY, TutorialStep } from './types/tutorial';
import {
  generateStandaloneHtml,
  inlineStepImages,
  normalizeSteps,
  triggerDownloadHtml,
} from './utils/exportImport';
import { exportAllStepsAsJpg } from './utils/exportJpg';

function loadSavedSteps(): TutorialStep[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STEPS;
    const parsed = JSON.parse(raw);
    const candidate = Array.isArray(parsed) ? parsed : parsed?.steps;
    const normalized = normalizeSteps(candidate);
    if (!normalized) return DEFAULT_STEPS;

    const hasOnlyLegacyPlaceholders = normalized.every((s) =>
      s.src.startsWith('./assets/step')
    );
    if (hasOnlyLegacyPlaceholders) {
      return DEFAULT_STEPS;
    }

    const defaultAnnoById = new Map(
      DEFAULT_STEPS.flatMap((s) => s.annotations.map((a) => [a.id, a]))
    );

    return normalized.map((step) => {
      const upgradedSrc =
        step.src.startsWith('./assets/step') && REAL_ASSET_BY_STEP_ID[step.id]
          ? REAL_ASSET_BY_STEP_ID[step.id]
          : step.src;
      const upgradedAnnotations = step.annotations.map((a) => {
        const def = defaultAnnoById.get(a.id);
        if (def && a.type === 'text' && (a.fontSize ?? 13) >= 11) {
          return { ...a, x: def.x, y: def.y, text: def.text, fontSize: def.fontSize };
        }
        return a;
      });
      return { ...step, src: upgradedSrc, annotations: upgradedAnnotations };
    });
  } catch {
    return DEFAULT_STEPS;
  }
}

function isReadOnlyShareUrl(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('share') === '1' ||
      params.get('view') === '1' ||
      window.location.hash === '#guide'
    );
  } catch {
    return false;
  }
}

export default function App() {
  const [isShareMode] = useState<boolean>(() => isReadOnlyShareUrl());
  const [mode, setMode] = useState<AppMode>('preview');
  const [steps, setSteps] = useState<TutorialStep[]>(() => loadSavedSteps());
  const [history, setHistory] = useState<TutorialStep[][]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [exportProgress, setExportProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  const notify = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist to localStorage (`winghr_tutorial_editor_v2`)
  useEffect(() => {
    if (isShareMode) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(steps));
    } catch {
      notify('圖片檔案較大，本機自動儲存空間不足，建議完成後立即匯出 HTML 備份。', 'error');
    }
  }, [steps, isShareMode, notify]);

  const recordHistorySnapshot = useCallback(() => {
    setHistory((prev) => [...prev.slice(-24), steps]);
  }, [steps]);

  const handleUpdateSteps = useCallback(
    (nextSteps: TutorialStep[], recordHistory = true) => {
      if (recordHistory) {
        setHistory((prev) => [...prev.slice(-24), steps]);
      }
      setSteps(nextSteps);
    },
    [steps]
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setSteps(last);
      setCurrentIndex((idx) => Math.max(0, Math.min(idx, last.length - 1)));
      return prev.slice(0, -1);
    });
    notify('已復原上一步變更');
  }, [notify]);

  const handleResetDefaults = useCallback(() => {
    setHistory((prev) => [...prev.slice(-24), steps]);
    setSteps(DEFAULT_STEPS);
    setCurrentIndex(0);
    notify('已重設為預設 6 步驟教學');
  }, [steps, notify]);

  const handleExportHtml = useCallback(async () => {
    const embeddedSteps = await inlineStepImages(steps);
    const html = generateStandaloneHtml(embeddedSteps);
    triggerDownloadHtml(html, 'WingHR_Update_Guide.html');
    notify('已匯出獨立分享網頁 WingHR_Update_Guide.html');
  }, [steps, notify]);

  const handleExportAllJpg = useCallback(async () => {
    if (exportProgress) return;
    try {
      const count = await exportAllStepsAsJpg(steps, (current, total) => {
        setExportProgress({ current, total });
      });
      notify(`已匯出全部 ${count} 張步驟 JPG`);
    } catch {
      notify('匯出 JPG 時發生錯誤，請再試一次。', 'error');
    } finally {
      setExportProgress(null);
    }
  }, [steps, exportProgress, notify]);

  // Default Preview & Share Mode: Clean, maximized full-viewport mobile card
  if (isShareMode || mode === 'preview') {
    return (
      <>
        <SwipePreview
          steps={steps}
          currentIndex={currentIndex}
          onChangeIndex={setCurrentIndex}
          onExportAllJpg={handleExportAllJpg}
          exportProgress={exportProgress}
          onOpenEditor={!isShareMode ? () => setMode('edit') : undefined}
          isShareMode={isShareMode}
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-14 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2 text-xs font-semibold shadow-lg whitespace-nowrap ${
              toast.tone === 'error'
                ? 'bg-red-700 text-white'
                : 'bg-slate-900/95 text-white border border-slate-700'
            }`}
          >
            {toast.text}
          </div>
        )}
      </>
    );
  }

  // Traditional Chinese Editor Studio Mode
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            WingHR 教學編輯器
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMode('preview')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Smartphone className="h-3.5 w-3.5" />
              返回手機預覽
            </button>

            <button
              type="button"
              onClick={handleExportAllJpg}
              disabled={exportProgress !== null}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {exportProgress ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  匯出 JPG ({exportProgress.current}/{exportProgress.total})
                </>
              ) : (
                <>
                  <ImageDown className="h-3.5 w-3.5 text-blue-700" />
                  匯出全部 JPG
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportHtml}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              匯出分享網頁
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <EditorWorkspace
          steps={steps}
          currentIndex={currentIndex}
          canUndo={history.length > 0}
          onChangeIndex={setCurrentIndex}
          onUpdateSteps={handleUpdateSteps}
          onRecordHistorySnapshot={recordHistorySnapshot}
          onUndo={handleUndo}
          onResetDefaults={handleResetDefaults}
          onNotify={notify}
        />
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg ${
            toast.tone === 'error'
              ? 'bg-red-700 text-white'
              : 'bg-slate-900 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
