import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Pencil,
  X,
} from 'lucide-react';
import { getFallbackScreen } from '../data/mockScreens';
import { BADGE_STYLES, TutorialStep } from '../types/tutorial';

interface SwipePreviewProps {
  steps: TutorialStep[];
  currentIndex: number;
  onChangeIndex: (index: number) => void;
  onExportAllJpg: () => void;
  exportProgress: { current: number; total: number } | null;
  onOpenEditor?: () => void;
  isShareMode?: boolean;
}

function getBadgeClass(style?: string): string {
  const found = BADGE_STYLES.find((s) => s.id === style);
  return found ? found.className : BADGE_STYLES[0].className;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export const SwipePreview: React.FC<SwipePreviewProps> = ({
  steps,
  currentIndex,
  onChangeIndex,
  onExportAllJpg,
  exportProgress,
  onOpenEditor,
  isShareMode = false,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 360, h: 660 });
  const [aspectMap, setAspectMap] = useState<Record<string, number>>({});
  const [fallbackMap, setFallbackMap] = useState<Record<string, boolean>>({});
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  const gestureRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
    lockedAxis: 'x' | 'y' | null;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    lastX: 0,
    lockedAxis: null,
  });

  const safeIndex = Math.max(0, Math.min(steps.length - 1, currentIndex));
  const total = steps.length;
  const activeStep = steps[safeIndex];

  // Measure stage container to maximize screenshot area cleanly
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Strictly block pinch-zoom and Safari gesture zoom
  useEffect(() => {
    const preventGesture = (e: Event) => {
      e.preventDefault();
    };
    const preventMultiTouch = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };
    const preventCtrlWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
      }
    };

    document.addEventListener('gesturestart', preventGesture, { passive: false });
    document.addEventListener('gesturechange', preventGesture, { passive: false });
    document.addEventListener('gestureend', preventGesture, { passive: false });
    document.addEventListener('touchstart', preventMultiTouch, { passive: false });
    document.addEventListener('touchmove', preventMultiTouch, { passive: false });
    window.addEventListener('wheel', preventCtrlWheel, { passive: false });

    return () => {
      document.removeEventListener('gesturestart', preventGesture);
      document.removeEventListener('gesturechange', preventGesture);
      document.removeEventListener('gestureend', preventGesture);
      document.removeEventListener('touchstart', preventMultiTouch);
      document.removeEventListener('touchmove', preventMultiTouch);
      window.removeEventListener('wheel', preventCtrlWheel);
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' && safeIndex < total - 1) {
        onChangeIndex(safeIndex + 1);
      } else if (e.key === 'ArrowLeft' && safeIndex > 0) {
        onChangeIndex(safeIndex - 1);
      } else if (e.key === 'Escape' && showInstructions) {
        setShowInstructions(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [safeIndex, total, onChangeIndex, showInstructions]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (gestureRef.current.pointerId !== null) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      lastX: e.clientX,
      lockedAxis: null,
    };
    setIsDragging(true);
    setDragOffset(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (g.pointerId !== e.pointerId) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    g.lastX = e.clientX;

    if (!g.lockedAxis) {
      if (Math.abs(dx) > 4 || Math.abs(dy) > 8) {
        g.lockedAxis = Math.abs(dx) >= Math.abs(dy) * 0.75 ? 'x' : 'y';
      } else {
        return;
      }
    }

    if (g.lockedAxis !== 'x') return;

    const atStartPullRight = safeIndex === 0 && dx > 0;
    const atEndPullLeft = safeIndex === total - 1 && dx < 0;
    const dampedDx = atStartPullRight || atEndPullLeft ? dx * 0.25 : dx;
    setDragOffset(dampedDx);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (g.pointerId !== e.pointerId) return;

    const dx = g.lastX - g.startX;
    const dt = Math.max(1, performance.now() - g.startTime);
    const velocity = dx / dt;

    gestureRef.current.pointerId = null;
    const locked = g.lockedAxis;
    gestureRef.current.lockedAxis = null;
    setIsDragging(false);

    const threshold = Math.min(28, stageSize.w * 0.08);
    const isFlick = Math.abs(dx) >= 12 && Math.abs(velocity) > 0.12;
    if (locked === 'x' || isFlick) {
      if ((dx < -threshold || (dx <= -12 && velocity < -0.12)) && safeIndex < total - 1) {
        onChangeIndex(safeIndex + 1);
      } else if ((dx > threshold || (dx >= 12 && velocity > 0.12)) && safeIndex > 0) {
        onChangeIndex(safeIndex - 1);
      }
    }

    setDragOffset(0);
  };

  if (!activeStep) return null;

  const isExporting = exportProgress !== null;
  const virtualIndex =
    stageSize.w > 0 ? safeIndex - dragOffset / stageSize.w : safeIndex;

  return (
    <div className="fixed inset-0 flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-slate-950 sm:p-2.5">
      {/* Main Full-Viewport Mobile Card */}
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-slate-950 sm:h-[min(96dvh,920px)] sm:max-w-[440px] sm:rounded-[22px] sm:border sm:border-slate-800/80 sm:shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        {/* Ultra-Slim Single-Row Top Bar (Maximizes Screenshot Height) */}
        <header className="relative z-30 shrink-0 border-b border-slate-800/90 bg-slate-900 px-3 pt-safe pb-2 text-white sm:pt-2.5">
          <div className="flex items-center justify-between gap-2">
            {/* Left: Step Badge + Clean Brand Label (Zero Clipping) */}
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums whitespace-nowrap">
                {safeIndex + 1} / {total}
              </span>
              <span className="text-[13px] font-bold tracking-tight text-slate-100 whitespace-nowrap">
                WingHR Guide
              </span>
            </div>

            {/* Right: Top Guide Toggle Button + Small JPG Export + Subtle Edit */}
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowInstructions((prev) => !prev)}
                aria-expanded={showInstructions}
                aria-label="Toggle step instructions"
                className={`inline-flex h-[28px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition-colors active:scale-95 whitespace-nowrap ${
                  showInstructions
                    ? 'border-blue-400 bg-blue-600 text-white'
                    : 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                }`}
              >
                <FileText className="h-3 w-3 shrink-0" />
                <span>Guide</span>
              </button>

              <button
                type="button"
                onClick={onExportAllJpg}
                disabled={isExporting}
                title="匯出所有步驟 JPG"
                aria-label="Export all steps as JPG"
                className="inline-flex h-[28px] items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-2.5 text-[11px] font-semibold text-slate-100 transition-colors hover:bg-slate-700 active:scale-95 disabled:opacity-60 whitespace-nowrap"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                    <span className="tabular-nums">
                      {exportProgress.current}/{exportProgress.total}
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="h-3 w-3 shrink-0" />
                    <span>JPG</span>
                  </>
                )}
              </button>

              {!isShareMode && onOpenEditor && (
                <button
                  type="button"
                  onClick={onOpenEditor}
                  title="進入編輯模式"
                  aria-label="Edit guide"
                  className="inline-flex h-[28px] w-[28px] items-center justify-center rounded-full border border-slate-700 bg-slate-800/80 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white active:scale-95"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Maximized Screenshot Stage (Takes ~88-90% of Full Screen Height) */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="relative flex-1 min-h-0 w-full overflow-hidden bg-slate-950 select-none"
          style={{ touchAction: 'none' }}
        >
          {/* Toggleable Top Instruction Overlay (Hidden by Default, Zero Layout Shift) */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            aria-hidden={!showInstructions}
            className={`absolute inset-x-0 top-0 z-20 px-2.5 pt-2 transition-all duration-250 ease-out ${
              showInstructions
                ? 'translate-y-0 opacity-100 pointer-events-auto'
                : '-translate-y-3 opacity-0 pointer-events-none'
            }`}
          >
            <div className="rounded-2xl border border-slate-200/95 bg-white/97 p-3.5 text-slate-900 shadow-[0_14px_34px_rgba(2,6,23,0.45)] backdrop-blur-md">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-blue-700 tabular-nums">
                    Step {safeIndex + 1} of {total} · Deadline: Dec 24, 2026
                  </div>
                  <h1 className="mt-1 text-[14px] font-bold leading-snug text-slate-900 whitespace-normal break-words">
                    {activeStep.title}
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInstructions(false)}
                  aria-label="Close instructions"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-slate-600 whitespace-normal break-words">
                {activeStep.desc}
              </p>
            </div>
          </div>

          {/* Horizontal Sliding Card Track */}
          <div
            className="flex h-full w-full will-change-transform"
            style={{
              transform: `translate3d(calc(${-safeIndex * 100}% + ${dragOffset}px), 0, 0)`,
              transition: isDragging
                ? 'none'
                : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {steps.map((step, idx) => {
              const distance = Math.abs(idx - virtualIndex);
              const clampedDist = Math.min(1, distance);
              const cardScale = 1 - clampedDist * 0.06;
              const cardOpacity = 1 - clampedDist * 0.42;

              // Ultra-minimal padding to maximize screenshot display size
              const padX = 6;
              const padY = 6;
              const availW = Math.max(120, stageSize.w - padX * 2);
              const availH = Math.max(180, stageSize.h - padY * 2);
              const aspect = aspectMap[step.id] ?? 9 / 19.5;

              let fitW = availW;
              let fitH = fitW / aspect;
              if (fitH > availH) {
                fitH = availH;
                fitW = fitH * aspect;
              }

              const fallbackUrl = getFallbackScreen(step.id, idx);
              const imgSrc = fallbackMap[step.id] || !step.src ? fallbackUrl : step.src;

              return (
                <div
                  key={step.id}
                  className="flex h-full w-full shrink-0 items-center justify-center p-1"
                >
                  <div
                    className="relative overflow-hidden rounded-[12px] bg-slate-900 shadow-[0_12px_36px_rgba(0,0,0,0.5)] will-change-transform"
                    style={{
                      width: `${Math.round(fitW)}px`,
                      height: `${Math.round(fitH)}px`,
                      transform: `scale(${cardScale.toFixed(4)})`,
                      opacity: Number(cardOpacity.toFixed(3)),
                      transition: isDragging
                        ? 'none'
                        : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease-out',
                    }}
                  >
                    <img
                      src={imgSrc}
                      alt={step.title || `Step ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onLoad={(e) => {
                        const imgEl = e.currentTarget;
                        if (imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0) {
                          const nextAspect = imgEl.naturalWidth / imgEl.naturalHeight;
                          setAspectMap((prev) =>
                            Math.abs((prev[step.id] ?? 0) - nextAspect) < 0.002
                              ? prev
                              : { ...prev, [step.id]: nextAspect }
                          );
                        }
                      }}
                      onError={() => {
                        if (!fallbackMap[step.id]) {
                          setFallbackMap((prev) => ({ ...prev, [step.id]: true }));
                        }
                      }}
                      className="block h-full w-full object-contain pointer-events-none"
                    />

                    {/* Edge-Safe Percentage-Locked Annotation Overlay (Zero Text Clipping) */}
                    <div className="pointer-events-none absolute inset-0">
                      {step.annotations.map((anno) => {
                        if (anno.type === 'text') {
                          const safeX = clamp(anno.x, 2, 98);
                          return (
                            <div
                              key={anno.id}
                              style={{
                                left: `${safeX}%`,
                                top: `${anno.y}%`,
                                transform: `translate(-${safeX}%, -50%)`,
                                fontSize: `${anno.fontSize ?? 10}px`,
                              }}
                              className={`absolute rounded-full px-2 py-[2.5px] text-center font-semibold leading-none tracking-tight whitespace-nowrap max-w-[94%] overflow-hidden text-ellipsis ${getBadgeClass(
                                anno.style
                              )}`}
                            >
                              {anno.text || 'Tap here'}
                            </div>
                          );
                        }

                        const isCircle = anno.type === 'circle';
                        return (
                          <div
                            key={anno.id}
                            style={{
                              left: `${anno.x}%`,
                              top: `${anno.y}%`,
                              width: `${anno.w ?? 22}%`,
                              height: `${anno.h ?? 10}%`,
                              borderWidth: `${anno.stroke ?? 4}px`,
                            }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 border-red-500 bg-red-500/8 ${
                              isCircle ? 'rounded-full' : 'rounded-[10px]'
                            } ${idx === safeIndex ? 'animate-tap-target' : ''}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Subtle On-Screen Edge Swipe Cues */}
          {safeIndex > 0 && (
            <button
              type="button"
              onClick={() => onChangeIndex(safeIndex - 1)}
              aria-label="Previous step"
              className="absolute left-1.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/55 text-white/80 backdrop-blur-xs transition-opacity hover:bg-slate-900/80 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          {safeIndex < total - 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex(safeIndex + 1)}
              aria-label="Next step"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/55 text-white/80 backdrop-blur-xs transition-opacity hover:bg-slate-900/80 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Ultra-Slim Bottom Dots + Swipe Hint Bar (Instructions Hidden by Default) */}
        <footer className="shrink-0 border-t border-slate-800/80 bg-slate-900/95 px-3.5 pt-1.5 pb-safe sm:pb-2">
          <div className="flex items-center justify-between gap-3">
            {/* Progress Dots */}
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Tutorial steps">
              {steps.map((s, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Go to step ${idx + 1}`}
                    onClick={() => onChangeIndex(idx)}
                    className="flex h-5 items-center justify-center px-0.5"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all duration-200 ${
                        active ? 'w-5 bg-blue-500' : 'w-1.5 bg-slate-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Subtle Swipe Left / Right Hint */}
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400 whitespace-nowrap">
              <ChevronLeft className="h-3 w-3 text-slate-400" />
              <span>Swipe left or right</span>
              <ChevronRight className="h-3 w-3 text-slate-400 animate-swipe-nudge" />
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
