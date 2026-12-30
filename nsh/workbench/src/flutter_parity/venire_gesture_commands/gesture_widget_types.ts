/**
 * Shared TypeScript contracts & default Chinese strings for `gesture_widgets.tsx`.
 */

import {
  VenireGestureActivationPreset,
  type VenireGestureActionDef,
  type VenireGestureActivationMode,
  type VenireGestureCommandBinding,
  type VenireGestureDispatchResult,
  type VenireGesturePreferences,
  type VenireGesturePreviewResult,
  type VenireGestureStroke,
  type VenireGestureTemplate,
  type VenireOffset,
} from "./gesture_models";

export interface VenireGestureCanvasLike {
  strokeStyle: string | object;
  lineWidth: number;
  lineCap: "butt" | "round" | "square";
  lineJoin: "bevel" | "round" | "miter";
  beginPath(): void;
  moveTo(x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  lineTo(x: number, y: number): void;
  stroke(): void;
  save?(): void;
  restore?(): void;
  globalAlpha?: number;
}

export interface VenireGestureStringsLike {
  readonly importExport: string;
  readonly resetDefaults: string;
  readonly enableGlobalTitle: string;
  readonly enableGlobalSubtitle: string;
  readonly showLiveHudTitle: string;
  readonly showLiveHudSubtitle: string;
  readonly activationSectionTitle: string;
  readonly selectedBadge: string;
  readonly selectBadge: string;
  readonly recorderCardTitle: string;
  readonly testModeLabel: string;
  readonly recordModeLabel: string;
  readonly testPlaceholder: string;
  readonly recordPlaceholder: string;
  readonly customNameLabel: string;
  readonly customSymbolLabel: string;
  readonly orientationSensitiveLabel: string;
  readonly orientationInvariantLabel: string;
  readonly saveGestureLabel: string;
  readonly defaultCustomName: string;
  readonly bindingsSectionTitle: string;
  readonly builtInPrefix: string;
  readonly customPrefix: string;
  readonly unboundLabel: string;
  readonly bindButton: string;
  readonly rebindButton: string;
  readonly deleteCustomTooltip: string;
  readonly unbindAction: string;
  readonly cancel: string;
  readonly jsonDialogTitle: string;
  readonly jsonDialogHint: string;
  readonly jsonExportStatus: string;
  readonly jsonImportSuccess: string;
  readonly jsonImportFailed: string;
  readonly jsonImportButton: string;
  readonly close: string;
  readonly drawingLabel: string;
  readonly unboundHudSubtitle: string;
  readonly noMatchPrefix: string;
  presetTitle(preset: VenireGestureActivationPreset): string;
  presetSubtitle(preset: VenireGestureActivationPreset): string;
  rebindDialogTitle(symbol: string, name: string): string;
}

export interface VenireGestureCommandStoreLike {
  readonly actions: readonly VenireGestureActionDef[];
  readonly preferences: VenireGesturePreferences;
  readonly enabled: boolean;
  readonly showLiveHud: boolean;
  readonly activationPreset: VenireGestureActivationPreset;
  readonly allTemplates: readonly VenireGestureTemplate[];
  actionById(actionId: string): VenireGestureActionDef | null | undefined;
  bindingFor(gestureId: string, scope?: string): VenireGestureCommandBinding | null | undefined;
  setEnabled(value: boolean): Promise<void> | void;
  setShowLiveHud(value: boolean): Promise<void> | void;
  setActivationPreset(preset: VenireGestureActivationPreset): Promise<void> | void;
  rebindGesture(gestureId: string, action: VenireGestureActionDef | null, scope?: string): Promise<void> | void;
  saveCustomTemplate(params: {
    name: string;
    symbol: string;
    stroke: VenireGestureStroke;
    orientationSensitive: boolean;
    bindAction?: VenireGestureActionDef | null;
    defaultName?: string;
  }): Promise<VenireGestureTemplate>;
  deleteCustomTemplate(templateId: string): Promise<void> | void;
  resetDefaults(): Promise<void> | void;
  exportJson(): string;
  importJson(raw: string): Promise<boolean>;
  previewStroke(stroke: VenireGestureStroke, activeScopes?: readonly string[]): Promise<VenireGesturePreviewResult>;
  recognizeAndDispatch(params: {
    stroke: VenireGestureStroke;
    activeScopes?: readonly string[];
    onDispatchAction: (actionId: string, binding: VenireGestureCommandBinding) => boolean | Promise<boolean>;
  }): Promise<VenireGestureDispatchResult>;
  subscribe?(listener: () => void): () => void;
}

export const DEFAULT_GESTURE_STRINGS_ZH: VenireGestureStringsLike = {
  importExport: "导入导出",
  resetDefaults: "恢复默认",
  enableGlobalTitle: "启用全局手势命令",
  enableGlobalSubtitle: "在桌面端或移动端通过手绘轨迹直接触发快捷命令",
  showLiveHudTitle: "显示绘制预览胶囊",
  showLiveHudSubtitle: "绘制轨迹时顶部实时预览命中的手势符号、命令名与置信度",
  activationSectionTitle: "触发方式（无冲突设计）",
  selectedBadge: "当前",
  selectBadge: "选择",
  recorderCardTitle: "手势测试与自定义录制",
  testModeLabel: "测试",
  recordModeLabel: "录制",
  testPlaceholder: "在此画 ○、>、V、←、✓ 等验证实时识别与分数",
  recordPlaceholder: "在此一笔画录制新自定义手势（松手后下方保存）",
  customNameLabel: "手势名称",
  customSymbolLabel: "符号",
  orientationSensitiveLabel: "方向敏感（区分旋转）",
  orientationInvariantLabel: "旋转无关",
  saveGestureLabel: "保存手势",
  defaultCustomName: "自定义手势",
  bindingsSectionTitle: "手势与命令绑定（点击重绑）",
  builtInPrefix: "内置模板",
  customPrefix: "自定义模板",
  unboundLabel: "未绑定",
  bindButton: "绑定",
  rebindButton: "重绑",
  deleteCustomTooltip: "删除自定义手势",
  unbindAction: "解除绑定",
  cancel: "取消",
  jsonDialogTitle: "手势配置 JSON 导入 / 导出",
  jsonDialogHint: "复制下方 JSON 可分享自定义手势模板与绑定，或粘贴已有 JSON 点击导入恢复。",
  jsonExportStatus: "已导出当前配置（也会随云同步与备份自动保存）",
  jsonImportSuccess: "导入成功，已实时生效",
  jsonImportFailed: "JSON 格式无效，未修改当前配置",
  jsonImportButton: "导入覆盖",
  close: "关闭",
  drawingLabel: "绘制中...",
  unboundHudSubtitle: "未绑定",
  noMatchPrefix: "未命中",
  presetTitle(preset) {
    switch (preset) {
      case VenireGestureActivationPreset.secondaryMouseOnly: return "仅鼠标右键拖拽";
      case VenireGestureActivationPreset.altLeftDrag: return "Alt / Option + 左键拖拽";
      case VenireGestureActivationPreset.longPressDrag: return "触屏长按后绘制";
      default: return "智能跨平台（推荐）";
    }
  },
  presetSubtitle(preset) {
    switch (preset) {
      case VenireGestureActivationPreset.secondaryMouseOnly: return "短按仍正常弹出右键菜单，拖拽触发手势";
      case VenireGestureActivationPreset.altLeftDrag: return "适合 MacBook 触控板，无需右键拖拽";
      case VenireGestureActivationPreset.longPressDrag: return "按住 220ms 震动反馈后直接划出手势，不干扰滚动";
      default: return "桌面右键拖拽 / Alt+左键拖拽 · 触屏长按 220ms 后绘制";
    }
  },
  rebindDialogTitle: (symbol, name) => `为「${symbol} ${name}」绑定命令`,
};

export const ACTIVATION_PRESETS: readonly VenireGestureActivationPreset[] = [
  VenireGestureActivationPreset.crossPlatformDefault,
  VenireGestureActivationPreset.secondaryMouseOnly,
  VenireGestureActivationPreset.altLeftDrag,
  VenireGestureActivationPreset.longPressDrag,
];

export function gestureDistance(a: VenireOffset, b: VenireOffset): number {
  return Math.hypot(a.dx - b.dx, a.dy - b.dy);
}

export function resolveGestureTriggerMode(
  mode: VenireGestureActivationMode,
  isSecondary: boolean,
  isAltPressed: boolean,
  isTouch: boolean,
): VenireGestureActivationMode | null {
  switch (mode.kind) {
    case "combined":
      for (const inner of mode.modes) {
        const matched = resolveGestureTriggerMode(inner, isSecondary, isAltPressed, isTouch);
        if (matched !== null) return matched;
      }
      return null;
    case "secondaryMouseDrag":
      return isSecondary ? mode : null;
    case "tertiaryMouseDrag":
      return null;
    case "altPrimaryDrag":
      return !isSecondary && isAltPressed ? mode : null;
    case "primaryDrag":
      return isTouch || !isSecondary ? mode : null;
    case "longPressThenDrag":
      return isTouch ? mode : null;
  }
}

export function withGestureAlphaHex(color: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  if (color.startsWith("#") && (color.length === 7 || color.length === 9)) {
    const base = color.slice(1, 7);
    const baseAlpha = color.length === 9 ? Number.parseInt(color.slice(7, 9), 16) / 255 : 1;
    const out = Math.round(baseAlpha * clamped * 255).toString(16).padStart(2, "0");
    return `#${base}${out}`;
  }
  return color;
}

export function gestureSegmentedRadius(index: number, count: number) {
  if (count <= 1) return { topLeft: 20, topRight: 20, bottomLeft: 20, bottomRight: 20 };
  if (index === 0) return { topLeft: 20, topRight: 20, bottomLeft: 6, bottomRight: 6 };
  if (index === count - 1) return { topLeft: 6, topRight: 6, bottomLeft: 20, bottomRight: 20 };
  return { topLeft: 6, topRight: 6, bottomLeft: 6, bottomRight: 6 };
}
