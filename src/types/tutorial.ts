export type AnnotationType = 'circle' | 'rect' | 'text';

export type BadgeStyle = 'red-white' | 'white-red' | 'dark-white' | 'yellow-dark';

export type EditorTool = 'select' | 'circle' | 'rect' | 'text';

export type AppMode = 'preview' | 'edit';

export interface Annotation {
  id: string;
  type: AnnotationType;
  x: number; // Center X in percentage (0-100)
  y: number; // Center Y in percentage (0-100)
  w?: number; // Width in percentage (0-100) for circle/rect
  h?: number; // Height in percentage (0-100) for circle/rect
  stroke?: number; // Border stroke width in px
  text?: string; // Text label for text callout
  style?: BadgeStyle; // Theme for text callout
  fontSize?: number; // Font size in px for text callout
}

export interface TutorialStep {
  id: string;
  src: string;
  title: string;
  desc: string;
  annotations: Annotation[];
}

export const STORAGE_KEY = 'winghr_tutorial_editor_v2';

export const BADGE_STYLES: {
  id: BadgeStyle;
  labelZh: string;
  className: string;
  inlineCss: string;
}[] = [
  {
    id: 'red-white',
    labelZh: '紅底白字',
    className: 'bg-red-600 text-white border border-red-700 shadow-md',
    inlineCss: 'background:#dc2626;color:#ffffff;border:1px solid #b91c1c;box-shadow:0 4px 12px rgba(220,38,38,0.28);',
  },
  {
    id: 'white-red',
    labelZh: '白底紅框',
    className: 'bg-white text-red-600 border-2 border-red-600 shadow-md',
    inlineCss: 'background:#ffffff;color:#dc2626;border:2px solid #dc2626;box-shadow:0 4px 12px rgba(15,23,42,0.16);',
  },
  {
    id: 'dark-white',
    labelZh: '深底白字',
    className: 'bg-slate-900 text-white border border-slate-700 shadow-md',
    inlineCss: 'background:#0f172a;color:#ffffff;border:1px solid #334155;box-shadow:0 4px 12px rgba(15,23,42,0.28);',
  },
  {
    id: 'yellow-dark',
    labelZh: '黃底黑字',
    className: 'bg-amber-300 text-slate-950 border border-amber-500 shadow-md',
    inlineCss: 'background:#fcd34d;color:#020617;border:1px solid #f59e0b;box-shadow:0 4px 12px rgba(15,23,42,0.18);',
  },
];
