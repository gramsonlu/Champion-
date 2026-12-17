import React, { useEffect, useRef, useState } from 'react';
import { getFallbackScreen } from '../data/mockScreens';
import { Annotation, BADGE_STYLES, EditorTool, TutorialStep } from '../types/tutorial';

interface StepStageProps {
  step: TutorialStep;
  stepIndex: number;
  mode: 'preview' | 'edit';
  activeTool?: EditorTool;
  selectedId?: string | null;
  onSelectAnnotation?: (id: string | null) => void;
  onUpdateAnnotation?: (id: string, patch: Partial<Annotation>, recordHistory?: boolean) => void;
  onCreateAnnotation?: (anno: Annotation) => void;
  onCommitDragHistory?: () => void;
  onDropImageFile?: (file: File) => void;
}

type DragState =
  | {
      kind: 'move';
      id: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      moved: boolean;
    }
  | {
      kind: 'resize';
      id: string;
      corner: 'nw' | 'ne' | 'sw' | 'se';
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
      moved: boolean;
    }
  | {
      kind: 'draw';
      tool: 'circle' | 'rect';
      startPctX: number;
      startPctY: number;
      curPctX: number;
      curPctY: number;
    };

function getBadgeClass(style?: string): string {
  const found = BADGE_STYLES.find((s) => s.id === style);
  return found ? found.className : BADGE_STYLES[0].className;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export const StepStage: React.FC<StepStageProps> = ({
  step,
  stepIndex,
  mode,
  activeTool = 'select',
  selectedId = null,
  onSelectAnnotation,
  onUpdateAnnotation,
  onCreateAnnotation,
  onCommitDragHistory,
  onDropImageFile,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [useFallback, setUseFallback] = useState(false);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [isDragOverFile, setIsDragOverFile] = useState(false);

  useEffect(() => {
    setUseFallback(false);
  }, [step.src, step.id]);

  const fallbackUrl = getFallbackScreen(step.id, stepIndex);
  const resolvedSrc = useFallback || !step.src ? fallbackUrl : step.src;
  const isUsingFallback = useFallback || !step.src;

  const getPercentCoords = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 50, y: 50 };
    }
    const x = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    const y = clamp(((clientY - rect.top) / rect.height) * 100, 0, 100);
    return { x: round1(x), y: round1(y) };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'edit') return;
    if (e.button !== 0) return;

    const pt = getPercentCoords(e.clientX, e.clientY);

    if (activeTool === 'text') {
      e.preventDefault();
      const newAnno: Annotation = {
        id: `anno-${Date.now()}`,
        type: 'text',
        x: pt.x,
        y: pt.y,
        text: 'Tap here',
        style: 'red-white',
        fontSize: 10,
      };
      onCreateAnnotation?.(newAnno);
      return;
    }

    if (activeTool === 'circle' || activeTool === 'rect') {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setDragState({
        kind: 'draw',
        tool: activeTool,
        startPctX: pt.x,
        startPctY: pt.y,
        curPctX: pt.x,
        curPctY: pt.y,
      });
      return;
    }

    // Select mode on empty canvas deselects current annotation
    onSelectAnnotation?.(null);
  };

  const handleAnnotationPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    anno: Annotation
  ) => {
    if (mode !== 'edit') return;
    if (activeTool !== 'select') return;
    e.stopPropagation();
    e.preventDefault();
    onSelectAnnotation?.(anno.id);
    containerRef.current?.setPointerCapture(e.pointerId);
    setDragState({
      kind: 'move',
      id: anno.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: anno.x,
      origY: anno.y,
      moved: false,
    });
  };

  const handleResizePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    anno: Annotation,
    corner: 'nw' | 'ne' | 'sw' | 'se'
  ) => {
    if (mode !== 'edit') return;
    e.stopPropagation();
    e.preventDefault();
    containerRef.current?.setPointerCapture(e.pointerId);
    setDragState({
      kind: 'resize',
      id: anno.id,
      corner,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: anno.x,
      origY: anno.y,
      origW: anno.w ?? 22,
      origH: anno.h ?? 10,
      moved: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState || mode !== 'edit') return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    if (dragState.kind === 'draw') {
      const pt = getPercentCoords(e.clientX, e.clientY);
      setDragState({ ...dragState, curPctX: pt.x, curPctY: pt.y });
      return;
    }

    const dxPct = ((e.clientX - dragState.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragState.startClientY) / rect.height) * 100;

    if (dragState.kind === 'move') {
      if (!dragState.moved && (Math.abs(dxPct) > 0.3 || Math.abs(dyPct) > 0.3)) {
        onCommitDragHistory?.();
        setDragState({ ...dragState, moved: true });
      }
      onUpdateAnnotation?.(
        dragState.id,
        {
          x: round1(clamp(dragState.origX + dxPct, 2, 98)),
          y: round1(clamp(dragState.origY + dyPct, 2, 98)),
        },
        false
      );
      return;
    }

    if (dragState.kind === 'resize') {
      if (!dragState.moved && (Math.abs(dxPct) > 0.3 || Math.abs(dyPct) > 0.3)) {
        onCommitDragHistory?.();
        setDragState({ ...dragState, moved: true });
      }
      const xDir = dragState.corner === 'ne' || dragState.corner === 'se' ? 1 : -1;
      const yDir = dragState.corner === 'sw' || dragState.corner === 'se' ? 1 : -1;

      const nextW = round1(clamp(dragState.origW + dxPct * xDir, 5, 96));
      const nextH = round1(clamp(dragState.origH + dyPct * yDir, 3, 96));
      const actualDw = nextW - dragState.origW;
      const actualDh = nextH - dragState.origH;

      const nextX = round1(clamp(dragState.origX + (actualDw / 2) * xDir, 2, 98));
      const nextY = round1(clamp(dragState.origY + (actualDh / 2) * yDir, 2, 98));

      onUpdateAnnotation?.(
        dragState.id,
        { x: nextX, y: nextY, w: nextW, h: nextH },
        false
      );
    }
  };

  const handlePointerUp = () => {
    if (!dragState) return;
    if (dragState.kind === 'draw') {
      const rawW = Math.abs(dragState.curPctX - dragState.startPctX);
      const rawH = Math.abs(dragState.curPctY - dragState.startPctY);
      const w = round1(rawW < 3 ? 24 : clamp(rawW, 5, 96));
      const h = round1(rawH < 2 ? 9 : clamp(rawH, 3.5, 96));
      const x = round1(
        rawW < 3 ? dragState.startPctX : (dragState.startPctX + dragState.curPctX) / 2
      );
      const y = round1(
        rawH < 2 ? dragState.startPctY : (dragState.startPctY + dragState.curPctY) / 2
      );
      onCreateAnnotation?.({
        id: `anno-${Date.now()}`,
        type: dragState.tool,
        x: clamp(x, 2, 98),
        y: clamp(y, 2, 98),
        w,
        h,
        stroke: 4,
      });
    }
    setDragState(null);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (mode !== 'edit' || !onDropImageFile) return;
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      setIsDragOverFile(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOverFile(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    setIsDragOverFile(false);
    if (mode !== 'edit' || !onDropImageFile) return;
    e.preventDefault();
    const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith('image/'));
    if (file) {
      onDropImageFile(file);
    }
  };

  const draftRect =
    dragState?.kind === 'draw'
      ? {
          x: (dragState.startPctX + dragState.curPctX) / 2,
          y: (dragState.startPctY + dragState.curPctY) / 2,
          w: Math.max(2, Math.abs(dragState.curPctX - dragState.startPctX)),
          h: Math.max(2, Math.abs(dragState.curPctY - dragState.startPctY)),
          tool: dragState.tool,
        }
      : null;

  const cursorClass =
    mode !== 'edit'
      ? 'cursor-default'
      : activeTool === 'select'
        ? 'cursor-default'
        : 'cursor-crosshair';

  return (
    <div
      ref={containerRef}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative select-none overflow-hidden rounded-[22px] border bg-white shadow-sm ${
        isDragOverFile ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-slate-200'
      } ${cursorClass}`}
      style={{ touchAction: mode === 'edit' ? 'none' : 'pan-y' }}
    >
      <img
        src={resolvedSrc}
        alt={step.title || `Step ${stepIndex + 1}`}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => {
          if (!useFallback) setUseFallback(true);
        }}
        className="block w-full h-auto object-contain bg-slate-100 pointer-events-none"
      />

      {mode === 'edit' && isUsingFallback && (
        <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
          預覽示意圖 · 可拖曳真實截圖至此替換
        </div>
      )}

      {isDragOverFile && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-blue-600/15 backdrop-blur-[1px]">
          <div className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-lg">
            放開以替換此步驟截圖
          </div>
        </div>
      )}

      {/* Annotations Layer */}
      <div className="absolute inset-0">
        {step.annotations.map((anno) => {
          const isSelected = mode === 'edit' && selectedId === anno.id;

          if (anno.type === 'text') {
            const safeX = clamp(anno.x, 2, 98);
            return (
              <div
                key={anno.id}
                onPointerDown={(e) => handleAnnotationPointerDown(e, anno)}
                style={{
                  left: `${safeX}%`,
                  top: `${anno.y}%`,
                  transform: `translate(-${safeX}%, -50%)`,
                  fontSize: `${anno.fontSize ?? 10}px`,
                }}
                className={`absolute rounded-full px-2 py-[2.5px] text-center font-semibold leading-none tracking-tight whitespace-nowrap max-w-[94%] overflow-hidden text-ellipsis ${getBadgeClass(
                  anno.style
                )} ${
                  mode === 'edit' && activeTool === 'select'
                    ? 'cursor-grab active:cursor-grabbing pointer-events-auto'
                    : 'pointer-events-none'
                } ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
              >
                {anno.text || 'Tap here'}
              </div>
            );
          }

          const isCircle = anno.type === 'circle';
          return (
            <div
              key={anno.id}
              onPointerDown={(e) => handleAnnotationPointerDown(e, anno)}
              style={{
                left: `${anno.x}%`,
                top: `${anno.y}%`,
                width: `${anno.w ?? 22}%`,
                height: `${anno.h ?? 10}%`,
                borderWidth: `${anno.stroke ?? 4}px`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 border-red-600 bg-red-600/8 ${
                isCircle ? 'rounded-full' : 'rounded-[10px]'
              } ${mode === 'preview' ? 'animate-tap-target pointer-events-none' : ''} ${
                mode === 'edit' && activeTool === 'select'
                  ? 'cursor-grab active:cursor-grabbing pointer-events-auto'
                  : 'pointer-events-none'
              } ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
            >
              {isSelected && activeTool === 'select' && (
                <>
                  {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => {
                    const posClass =
                      corner === 'nw'
                        ? '-top-2 -left-2 cursor-nwse-resize'
                        : corner === 'ne'
                          ? '-top-2 -right-2 cursor-nesw-resize'
                          : corner === 'sw'
                            ? '-bottom-2 -left-2 cursor-nesw-resize'
                            : '-bottom-2 -right-2 cursor-nwse-resize';
                    return (
                      <div
                        key={corner}
                        onPointerDown={(e) => handleResizePointerDown(e, anno, corner)}
                        className={`absolute h-4 w-4 rounded-full border-2 border-blue-600 bg-white shadow-sm ${posClass}`}
                      />
                    );
                  })}
                </>
              )}
            </div>
          );
        })}

        {draftRect && (
          <div
            style={{
              left: `${draftRect.x}%`,
              top: `${draftRect.y}%`,
              width: `${draftRect.w}%`,
              height: `${draftRect.h}%`,
              borderWidth: '3px',
            }}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 border-dashed border-red-600 bg-red-600/12 ${
              draftRect.tool === 'circle' ? 'rounded-full' : 'rounded-[10px]'
            }`}
          />
        )}
      </div>
    </div>
  );
};
