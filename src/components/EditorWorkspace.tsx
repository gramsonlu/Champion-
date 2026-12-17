import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Circle,
  FileUp,
  ImagePlus,
  Images,
  MousePointer2,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { getFallbackScreen } from '../data/mockScreens';
import {
  Annotation,
  BADGE_STYLES,
  BadgeStyle,
  EditorTool,
  TutorialStep,
} from '../types/tutorial';
import {
  matchUploadedImagesToSteps,
  parseImportedContent,
  readImageAsOptimizedDataUrl,
} from '../utils/exportImport';
import { StepStage } from './StepStage';

interface EditorWorkspaceProps {
  steps: TutorialStep[];
  currentIndex: number;
  canUndo: boolean;
  onChangeIndex: (index: number) => void;
  onUpdateSteps: (nextSteps: TutorialStep[], recordHistory?: boolean) => void;
  onRecordHistorySnapshot: () => void;
  onUndo: () => void;
  onResetDefaults: () => void;
  onNotify: (message: string, tone?: 'info' | 'error') => void;
}

export const EditorWorkspace: React.FC<EditorWorkspaceProps> = ({
  steps,
  currentIndex,
  canUndo,
  onChangeIndex,
  onUpdateSteps,
  onRecordHistorySnapshot,
  onUndo,
  onResetDefaults,
  onNotify,
}) => {
  const [activeTool, setActiveTool] = useState<EditorTool>('select');
  const [selectedAnnoId, setSelectedAnnoId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const singleImageInputRef = useRef<HTMLInputElement>(null);
  const batchImagesInputRef = useRef<HTMLInputElement>(null);
  const importHtmlInputRef = useRef<HTMLInputElement>(null);

  const safeIndex = Math.max(0, Math.min(steps.length - 1, currentIndex));
  const step = steps[safeIndex];
  const selectedAnno =
    step?.annotations.find((a) => a.id === selectedAnnoId) ?? null;

  useEffect(() => {
    setSelectedAnnoId(null);
  }, [safeIndex]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isEditingInput && canUndo) {
          e.preventDefault();
          onUndo();
        }
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && !isEditingInput && selectedAnnoId) {
        e.preventDefault();
        deleteAnnotation(selectedAnnoId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!step) return null;

  const updateCurrentStep = (
    updater: (current: TutorialStep) => TutorialStep,
    recordHistory = true
  ) => {
    const next = steps.map((item, idx) => (idx === safeIndex ? updater(item) : item));
    onUpdateSteps(next, recordHistory);
  };

  const handleCreateAnnotation = (anno: Annotation) => {
    updateCurrentStep((curr) => ({
      ...curr,
      annotations: [...curr.annotations, anno],
    }));
    setSelectedAnnoId(anno.id);
    setActiveTool('select');
  };

  const handleUpdateAnnotation = (
    id: string,
    patch: Partial<Annotation>,
    recordHistory = true
  ) => {
    updateCurrentStep(
      (curr) => ({
        ...curr,
        annotations: curr.annotations.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      }),
      recordHistory
    );
  };

  const deleteAnnotation = (id: string) => {
    updateCurrentStep((curr) => ({
      ...curr,
      annotations: curr.annotations.filter((a) => a.id !== id),
    }));
    if (selectedAnnoId === id) setSelectedAnnoId(null);
  };

  const clearStepAnnotations = () => {
    if (step.annotations.length === 0) return;
    updateCurrentStep((curr) => ({ ...curr, annotations: [] }));
    setSelectedAnnoId(null);
    onNotify('已清空本步驟所有標註');
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    const next = [...steps];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onUpdateSteps(next, true);
    onChangeIndex(target);
  };

  const addNewStep = () => {
    const nextNum = steps.length + 1;
    const created: TutorialStep = {
      id: `step-${Date.now()}`,
      src: '',
      title: `Step ${nextNum}: Next Instruction`,
      desc: 'Describe what to verify or tap in this step.',
      annotations: [],
    };
    const next = [...steps, created];
    onUpdateSteps(next, true);
    onChangeIndex(next.length - 1);
    onNotify(`已新增 Step ${nextNum}`);
  };

  const deleteStep = (index: number) => {
    if (steps.length <= 1) return;
    const next = steps.filter((_, idx) => idx !== index);
    onUpdateSteps(next, true);
    onChangeIndex(Math.max(0, Math.min(index, next.length - 1)));
    onNotify('已刪除步驟');
  };

  const handleSingleImageReplace = async (file: File) => {
    try {
      const dataUrl = await readImageAsOptimizedDataUrl(file);
      updateCurrentStep((curr) => ({ ...curr, src: dataUrl }), true);
      onNotify(`已替換 Step ${safeIndex + 1} 截圖（${file.name}）`);
    } catch {
      onNotify('圖片讀取失敗，請重試。', 'error');
    }
  };

  const handleBatchImagesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const { updatedSteps, matchedCount } = await matchUploadedImagesToSteps(files, steps);
      if (matchedCount > 0) {
        onUpdateSteps(updatedSteps, true);
        onNotify(`已成功匯入並對應 ${matchedCount} 張截圖`);
      } else {
        onNotify('未偵測到有效的圖片檔案。', 'error');
      }
    } catch {
      onNotify('批次匯入截圖時發生錯誤。', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleImportHtmlChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { steps: importedSteps, error } = parseImportedContent(text);
      if (importedSteps) {
        onUpdateSteps(importedSteps, true);
        onChangeIndex(0);
        setSelectedAnnoId(null);
        onNotify(`已匯入 ${importedSteps.length} 個步驟與標註（${file.name}）`);
      } else {
        onNotify(error || '無法解析檔案內容。', 'error');
      }
    } catch {
      onNotify('檔案讀取失敗。', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const tools: { id: EditorTool; label: string; icon: React.ReactNode }[] = [
    { id: 'select', label: '選取移動', icon: <MousePointer2 className="h-4 w-4" /> },
    { id: 'circle', label: '畫紅圈', icon: <Circle className="h-4 w-4 text-red-600" /> },
    { id: 'rect', label: '畫紅框', icon: <Square className="h-4 w-4 text-red-600" /> },
    { id: 'text', label: '加文字', icon: <Type className="h-4 w-4 text-red-600" /> },
  ];

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-5 sm:px-6 lg:py-6">
      {/* Hidden File Inputs */}
      <input
        ref={singleImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleSingleImageReplace(file);
          e.target.value = '';
        }}
      />
      <input
        ref={batchImagesInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleBatchImagesChange}
      />
      <input
        ref={importHtmlInputRef}
        type="file"
        accept=".html,.htm,.json,text/html,application/json"
        className="hidden"
        onChange={handleImportHtmlChange}
      />

      {/* Top Editor Action Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tools.map((t) => {
            const active = activeTool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTool(t.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}

          <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="復原上一步 (Ctrl+Z)"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Undo2 className="h-4 w-4" />
            復原
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => batchImagesInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Images className="h-4 w-4 text-blue-700" />
            批次匯入 6 張截圖
          </button>

          <button
            type="button"
            onClick={() => importHtmlInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileUp className="h-4 w-4 text-blue-700" />
            匯入既有 HTML / JSON
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setConfirmReset(false);
                }}
                className="inline-flex min-h-[40px] items-center rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap shrink-0"
              >
                確認重設
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                取消
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重設預設
            </button>
          )}
        </div>
      </div>

      {/* 3-Column Studio Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Step List & Reordering */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-3">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">步驟清單</h2>
              <p className="text-xs text-slate-500 tabular-nums">共 {steps.length} 步 · 自動儲存本機</p>
            </div>
            <button
              type="button"
              onClick={addNewStep}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-slate-100 px-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              新增步驟
            </button>
          </div>

          <ul className="mt-3 space-y-2">
            {steps.map((item, idx) => {
              const active = idx === safeIndex;
              return (
                <li
                  key={item.id}
                  className={`rounded-xl border p-2.5 transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onChangeIndex(idx)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <div className="h-12 w-7 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-100">
                        <img
                          src={item.src || getFallbackScreen(item.id, idx)}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const fallback = getFallbackScreen(item.id, idx);
                            if (e.currentTarget.src !== fallback) {
                              e.currentTarget.src = fallback;
                            }
                          }}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 tabular-nums">
                          <span>Step {idx + 1}</span>
                          <span className="text-slate-300">·</span>
                          <span className="font-normal text-slate-500">
                            {item.annotations.length} 個標註
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-600">
                          {item.title.replace(/^Step\s+\d+\s*:\s*/i, '')}
                        </p>
                      </div>
                    </button>

                    <div className="flex flex-col gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveStep(idx, -1)}
                        disabled={idx === 0}
                        aria-label="上移步驟"
                        className="flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStep(idx, 1)}
                        disabled={idx === steps.length - 1}
                        aria-label="下移步驟"
                        className="flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Center Column: Interactive Annotation Canvas */}
        <section className="flex flex-col items-center lg:col-span-5">
          <div className="mb-3 flex w-full max-w-[380px] items-center justify-between gap-2 text-xs text-slate-600">
            <span className="font-medium">
              {activeTool === 'select' && '拖曳標註移動，拖曳藍點縮放大小'}
              {activeTool === 'circle' && '在截圖上按住拖曳以畫出紅圈'}
              {activeTool === 'rect' && '在截圖上按住拖曳以畫出紅框'}
              {activeTool === 'text' && '點擊截圖任意位置新增文字標籤'}
            </span>
            <button
              type="button"
              onClick={() => singleImageInputRef.current?.click()}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              替換截圖
            </button>
          </div>

          <div className="w-full max-w-[380px]">
            <StepStage
              step={step}
              stepIndex={safeIndex}
              mode="edit"
              activeTool={activeTool}
              selectedId={selectedAnnoId}
              onSelectAnnotation={setSelectedAnnoId}
              onUpdateAnnotation={handleUpdateAnnotation}
              onCreateAnnotation={handleCreateAnnotation}
              onCommitDragHistory={onRecordHistorySnapshot}
              onDropImageFile={handleSingleImageReplace}
            />
          </div>

          <div className="mt-3 flex w-full max-w-[380px] items-center justify-between text-xs text-slate-500">
            <span>座標皆為百分比 (0–100%)，各手機尺寸自動等比縮放</span>
            {step.annotations.length > 0 && (
              <button
                type="button"
                onClick={clearStepAnnotations}
                className="font-medium text-red-600 hover:text-red-700 whitespace-nowrap shrink-0"
              >
                清空標註
              </button>
            )}
          </div>
        </section>

        {/* Right Column: Step Copy (English) & Annotation Inspector */}
        <aside className="flex flex-col gap-5 lg:col-span-4">
          {/* Selected Annotation Properties */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">標註屬性</h2>
              {selectedAnno && (
                <button
                  type="button"
                  onClick={() => deleteAnnotation(selectedAnno.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  刪除
                </button>
              )}
            </div>

            {selectedAnno ? (
              <div className="mt-4 space-y-4">
                {selectedAnno.type === 'text' ? (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        標註文字（建議英文）
                      </label>
                      <input
                        type="text"
                        value={selectedAnno.text ?? ''}
                        onChange={(e) =>
                          handleUpdateAnnotation(selectedAnno.id, { text: e.target.value })
                        }
                        placeholder="Tap here"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                        <span>字體大小</span>
                        <span className="font-mono-tabular text-slate-500">
                          {selectedAnno.fontSize ?? 10}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={20}
                        step={1}
                        value={selectedAnno.fontSize ?? 10}
                        onChange={(e) =>
                          handleUpdateAnnotation(selectedAnno.id, {
                            fontSize: Number(e.target.value),
                          })
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-slate-700 mb-2">
                        標籤配色（4 種樣式）
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {BADGE_STYLES.map((theme) => {
                          const isCurrent = (selectedAnno.style ?? 'red-white') === theme.id;
                          return (
                            <button
                              key={theme.id}
                              type="button"
                              onClick={() =>
                                handleUpdateAnnotation(selectedAnno.id, {
                                  style: theme.id as BadgeStyle,
                                })
                              }
                              className={`flex min-h-[40px] items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                                isCurrent
                                  ? 'border-blue-600 ring-2 ring-blue-600/20'
                                  : 'border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <span className="text-slate-700">{theme.labelZh}</span>
                              <span className={`rounded px-1.5 py-0.5 text-[10px] ${theme.className}`}>
                                Aa
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                        <span>框線粗細</span>
                        <span className="font-mono-tabular text-slate-500">
                          {selectedAnno.stroke ?? 4}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={8}
                        step={1}
                        value={selectedAnno.stroke ?? 4}
                        onChange={(e) =>
                          handleUpdateAnnotation(selectedAnno.id, {
                            stroke: Number(e.target.value),
                          })
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                          <span>寬度 W</span>
                          <span className="font-mono-tabular">{selectedAnno.w ?? 22}%</span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={95}
                          step={0.5}
                          value={selectedAnno.w ?? 22}
                          onChange={(e) =>
                            handleUpdateAnnotation(selectedAnno.id, {
                              w: Number(e.target.value),
                            })
                          }
                          className="w-full accent-blue-700"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                          <span>高度 H</span>
                          <span className="font-mono-tabular">{selectedAnno.h ?? 10}%</span>
                        </div>
                        <input
                          type="range"
                          min={3}
                          max={90}
                          step={0.5}
                          value={selectedAnno.h ?? 10}
                          onChange={(e) =>
                            handleUpdateAnnotation(selectedAnno.id, {
                              h: Number(e.target.value),
                            })
                          }
                          className="w-full accent-blue-700"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 font-mono-tabular">
                  <span>中心座標</span>
                  <span>
                    X: {selectedAnno.x}% · Y: {selectedAnno.y}%
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-3 text-xs leading-relaxed text-slate-500">
                點擊截圖上的任一標註即可微調樣式與位置；或點選上方工具列新增紅圈、紅框與英文提示文字。
              </div>
            )}

            {/* Quick list of annotations on this step */}
            {step.annotations.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="mb-2 text-xs font-semibold text-slate-600">
                  本頁標註項目（{step.annotations.length}）
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {step.annotations.map((a, idx) => {
                    const active = a.id === selectedAnnoId;
                    const label =
                      a.type === 'circle'
                        ? `紅圈 ${idx + 1}`
                        : a.type === 'rect'
                          ? `紅框 ${idx + 1}`
                          : a.text || `文字 ${idx + 1}`;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setSelectedAnnoId(a.id);
                          setActiveTool('select');
                        }}
                        className={`max-w-[160px] truncate rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Step English Copy Editor */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">
                Step {safeIndex + 1} 英文說明文案
              </h2>
              <button
                type="button"
                onClick={() => deleteStep(safeIndex)}
                disabled={steps.length <= 1}
                className="text-xs font-medium text-slate-400 hover:text-red-600 disabled:opacity-30"
              >
                刪除此步驟
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  步驟標題（English）
                </label>
                <input
                  type="text"
                  value={step.title}
                  onChange={(e) =>
                    updateCurrentStep((curr) => ({ ...curr, title: e.target.value }), false)
                  }
                  onFocus={onRecordHistorySnapshot}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  步驟說明（English）
                </label>
                <textarea
                  rows={4}
                  value={step.desc}
                  onChange={(e) =>
                    updateCurrentStep((curr) => ({ ...curr, desc: e.target.value }), false)
                  }
                  onFocus={onRecordHistorySnapshot}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
