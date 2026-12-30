/**
 * Flutter -> NSH 1:1 parity models and layer registry for:
 * - `flutter/packages/venire_settings_kit/lib/src/venire_settings_live_preview_models.dart`
 * - `flutter/packages/venire_settings_kit/lib/src/venire_settings_preview_layers.dart`
 */

export * from "./settings_kit_preview_parity_painters";

/** 实时预览的三档响应式宽度布局形态（ADR-0029）。 */
export const VenireLivePreviewLayoutTier = {
  dualCallout: "dualCallout",
  singleCallout: "singleCallout",
  narrow: "narrow",
} as const;
export type VenireLivePreviewLayoutTier =
  (typeof VenireLivePreviewLayoutTier)[keyof typeof VenireLivePreviewLayoutTier];

/** 实时预览的用户可切换视图模式。 */
export const VenireLivePreviewDisplayMode = {
  auto: "auto",
  list: "list",
  canvas: "canvas",
} as const;
export type VenireLivePreviewDisplayMode =
  (typeof VenireLivePreviewDisplayMode)[keyof typeof VenireLivePreviewDisplayMode];

/** 预览元素的属性编辑器放不下时的溢出策略。 */
export const VenireLivePreviewOverflow = {
  auto: "auto",
  popover: "popover",
  callout: "callout",
} as const;
export type VenireLivePreviewOverflow =
  (typeof VenireLivePreviewOverflow)[keyof typeof VenireLivePreviewOverflow];

/** 单项的放置偏好，仅在 `VenireLivePreviewOverflow.auto` 下生效。 */
export const VenireLivePreviewPlacement = {
  auto: "auto",
  inline: "inline",
  callout: "callout",
} as const;
export type VenireLivePreviewPlacement =
  (typeof VenireLivePreviewPlacement)[keyof typeof VenireLivePreviewPlacement];

/** 预览元素的交互语义。 */
export const VenireLivePreviewInteraction = {
  editor: "editor",
  toggle: "toggle",
  cycle: "cycle",
} as const;
export type VenireLivePreviewInteraction =
  (typeof VenireLivePreviewInteraction)[keyof typeof VenireLivePreviewInteraction];

export interface VenireLivePreviewStringsInit {
  readonly show: string;
  readonly hidden: string;
  readonly close: string;
  readonly more?: string;
  readonly tapToToggle?: string;
  readonly tapToCycleHoldDetails?: string;
  readonly pin?: string;
  readonly modeCallout?: string;
  readonly modeCanvas?: string;
  readonly modeList?: string;
  readonly layerBreakdown?: string;
  readonly resetView?: string;
  readonly shuffleShapes?: string;
  readonly editLayout?: string;
  readonly doneLayout?: string;
  readonly resetLayout?: string;
  readonly stageWidgetTitle?: string;
}

/** 组件内所有面向用户的文案。 */
export class VenireLivePreviewStrings {
  readonly show: string;
  readonly hidden: string;
  readonly close: string;
  readonly more?: string;
  readonly tapToToggle?: string;
  readonly tapToCycleHoldDetails?: string;
  readonly pin?: string;
  readonly modeCallout: string;
  readonly modeCanvas: string;
  readonly modeList: string;
  readonly layerBreakdown: string;
  readonly resetView: string;
  readonly shuffleShapes: string;
  readonly editLayout: string;
  readonly doneLayout: string;
  readonly resetLayout: string;
  readonly stageWidgetTitle: string;

  constructor(init: VenireLivePreviewStringsInit) {
    this.show = init.show;
    this.hidden = init.hidden;
    this.close = init.close;
    this.more = init.more;
    this.tapToToggle = init.tapToToggle;
    this.tapToCycleHoldDetails = init.tapToCycleHoldDetails;
    this.pin = init.pin;
    this.modeCallout = init.modeCallout ?? "引线";
    this.modeCanvas = init.modeCanvas ?? "画布";
    this.modeList = init.modeList ?? "列表";
    this.layerBreakdown = init.layerBreakdown ?? "图层拆解";
    this.resetView = init.resetView ?? "重置视图";
    this.shuffleShapes = init.shuffleShapes ?? "换形";
    this.editLayout = init.editLayout ?? "定制布局";
    this.doneLayout = init.doneLayout ?? "完成布局";
    this.resetLayout = init.resetLayout ?? "恢复默认";
    this.stageWidgetTitle = init.stageWidgetTitle ?? "实时预览舞台";
  }
}

export function _emptyEditorBuilder(_context?: unknown): null {
  return null;
}

export type VenireLivePreviewEditorBuilder = (context?: unknown) => unknown;

export interface VenireLivePreviewItemInit {
  readonly id: string;
  readonly label: string;
  readonly visible: boolean;
  readonly entryId?: string;
  readonly icon?: string;
  readonly onVisibleChanged?: (visible: boolean) => void;
  readonly editorBuilder?: VenireLivePreviewEditorBuilder;
  readonly selfFramed?: boolean;
  readonly onOpenEditor?: () => void;
  readonly placement?: VenireLivePreviewPlacement;
  readonly interaction?: VenireLivePreviewInteraction;
  readonly onCycle?: () => void;
  readonly description?: string;
  readonly accentColor?: string;
  readonly bentoWeight?: number;
  readonly importance?: number;
}

/** 预览中一个可直接编辑的元素。 */
export class VenireLivePreviewItem {
  readonly id: string;
  readonly entryId?: string;
  readonly icon?: string;
  readonly label: string;
  readonly visible: boolean;
  readonly onVisibleChanged?: (visible: boolean) => void;
  readonly editorBuilder: VenireLivePreviewEditorBuilder;
  readonly selfFramed: boolean;
  readonly onOpenEditor?: () => void;
  readonly placement: VenireLivePreviewPlacement;
  readonly interaction: VenireLivePreviewInteraction;
  readonly onCycle?: () => void;
  readonly description?: string;
  readonly accentColor?: string;
  readonly bentoWeight?: number;
  readonly importance: number;

  constructor(init: VenireLivePreviewItemInit) {
    this.id = init.id;
    this.entryId = init.entryId;
    this.icon = init.icon;
    this.label = init.label;
    this.visible = init.visible;
    this.onVisibleChanged = init.onVisibleChanged;
    this.editorBuilder = init.editorBuilder ?? _emptyEditorBuilder;
    this.selfFramed = init.selfFramed ?? false;
    this.onOpenEditor = init.onOpenEditor;
    this.placement = init.placement ?? VenireLivePreviewPlacement.auto;
    this.interaction = init.interaction ?? VenireLivePreviewInteraction.editor;
    this.onCycle = init.onCycle;
    this.description = init.description;
    this.accentColor = init.accentColor;
    this.bentoWeight = init.bentoWeight;
    this.importance = init.importance ?? 1;
  }

  get hasEditor(): boolean {
    return this.editorBuilder !== _emptyEditorBuilder;
  }
}

/** 声明子树内的 `VenireSettingsLivePreview` 仅渲染「紧凑实时舞台」。 */
export class VenireLivePreviewStageOnlyScope {
  private static readonly scopeStack: VenireLivePreviewStageOnlyScope[] = [];
  readonly stageOnly: boolean;
  readonly child?: unknown;

  constructor(params: { readonly stageOnly: boolean; readonly child?: unknown }) {
    this.stageOnly = params.stageOnly;
    this.child = params.child;
  }

  static isStageOnly(context?: VenireLivePreviewStageOnlyScope | null): boolean {
    if (context) return context.stageOnly;
    const stack = VenireLivePreviewStageOnlyScope.scopeStack;
    return stack.length > 0 ? stack[stack.length - 1].stageOnly : false;
  }

  static withScope<T>(scope: VenireLivePreviewStageOnlyScope, fn: () => T): T {
    VenireLivePreviewStageOnlyScope.scopeStack.push(scope);
    try {
      return fn();
    } finally {
      VenireLivePreviewStageOnlyScope.scopeStack.pop();
    }
  }

  updateShouldNotify(oldScope: VenireLivePreviewStageOnlyScope): boolean {
    return oldScope.stageOnly !== this.stageOnly;
  }
}

export interface PreviewLayerFrame {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly content: unknown;
  readonly capturedAt: number;
}

/** Mirrors painted anchor subtrees from a responsive capture stage. */
export class VenirePreviewLayerRegistry {
  private readonly frames = new Map<string, PreviewLayerFrame>();
  private readonly listeners = new Set<() => void>();
  private disposed = false;

  contains(id: string): boolean {
    return this.frames.has(id);
  }

  getFrame(id: string): PreviewLayerFrame | null {
    return this.frames.get(id) ?? null;
  }

  listIds(): readonly string[] {
    return Array.from(this.frames.keys());
  }

  capture(id: string, width: number, height: number, content: unknown): void {
    if (this.disposed || width <= 0 || height <= 0) return;
    this.frames.set(id, { id, width, height, content, capturedAt: Date.now() });
    this.notifyListeners();
  }

  remove(id: string): void {
    if (this.disposed || !this.frames.has(id)) return;
    this.frames.delete(id);
    this.notifyListeners();
  }

  preview(id: string): PreviewLayerFrame | null {
    return this.frames.get(id) ?? null;
  }

  addListener(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  removeListener(listener: () => void): void {
    this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) listener();
  }

  dispose(): void {
    this.disposed = true;
    this.frames.clear();
    this.listeners.clear();
  }
}

export class VenirePreviewLayerScope {
  private static readonly scopeStack: VenirePreviewLayerScope[] = [];
  readonly registry: VenirePreviewLayerRegistry;
  readonly child?: unknown;

  constructor(params: { readonly registry: VenirePreviewLayerRegistry; readonly child?: unknown }) {
    this.registry = params.registry;
    this.child = params.child;
  }

  static maybeOf(context?: VenirePreviewLayerScope | null): VenirePreviewLayerRegistry | null {
    if (context) return context.registry;
    const stack = VenirePreviewLayerScope.scopeStack;
    return stack.length > 0 ? stack[stack.length - 1].registry : null;
  }

  static withScope<T>(scope: VenirePreviewLayerScope, fn: () => T): T {
    VenirePreviewLayerScope.scopeStack.push(scope);
    try {
      return fn();
    } finally {
      VenirePreviewLayerScope.scopeStack.pop();
    }
  }

  updateShouldNotify(oldScope: VenirePreviewLayerScope): boolean {
    return oldScope.registry !== this.registry;
  }
}
