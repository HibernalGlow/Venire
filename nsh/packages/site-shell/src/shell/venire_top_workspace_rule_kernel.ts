/**
 * Pure TypeScript 1:1 port of Flutter's `venire_top_workspace_rule_kernel.dart`.
 *
 * Shared immutable rule kernel powering all 5 interactive editor views
 * (`chips`, `kanban`, `stage`, `divider`, `list`) and 3 one-click presets
 * (`minimal`, `balanced`, `full`).
 */

import type { ChromeGlyphName } from "../../../venire-ui/src/components/chrome/chrome_tokens";
import {
  normalizeTopBarRules,
  PTILO_TOP_BAR_ACTION_IDS,
  type PtiloAvailableActionDescriptor,
  type PtiloHeaderItemPlacement,
  type PtiloHeaderItemRule,
} from "./ptilo_top_bar_config";

export type VenireActionRuleEditorMode =
  | "chips"
  | "kanban"
  | "stage"
  | "divider"
  | "list";

export interface VenireActionRuleEditorModeMeta {
  readonly id: VenireActionRuleEditorMode;
  readonly label: string;
  readonly shortLabel: string;
  readonly glyph: ChromeGlyphName;
  readonly description: string;
}

export const VENIRE_ACTION_RULE_EDITOR_MODES: readonly VenireActionRuleEditorModeMeta[] = [
  {
    id: "chips",
    label: "标签池",
    shortLabel: "标签",
    glyph: "apps",
    description: "三区胶囊排布，一屏纵览",
  },
  {
    id: "kanban",
    label: "三列看板",
    shortLabel: "看板",
    glyph: "layers",
    description: "显示 / 更多 / 隐藏三列跨区管理",
  },
  {
    id: "stage",
    label: "预览舞台",
    shortLabel: "舞台",
    glyph: "sparkles",
    description: "所见即所得，顶栏与更多菜单直接排布",
  },
  {
    id: "divider",
    label: "单轨闸门",
    shortLabel: "闸门",
    glyph: "sliders",
    description: "单一优先级轨道 + 溢出分界线",
  },
  {
    id: "list",
    label: "经典列表",
    shortLabel: "列表",
    glyph: "list",
    description: "逐行微调顺序与三段开关",
  },
];

export function parseActionRuleEditorMode(
  raw: unknown,
  fallback: VenireActionRuleEditorMode = "chips",
): VenireActionRuleEditorMode {
  switch (raw) {
    case "chips":
    case "kanban":
    case "stage":
    case "divider":
    case "list":
      return raw;
    default:
      return fallback;
  }
}

export type VenireActionRulePreset = "minimal" | "balanced" | "full";

export interface VenireActionRulePresetMeta {
  readonly id: VenireActionRulePreset;
  readonly label: string;
  readonly glyph: ChromeGlyphName;
  readonly description: string;
}

export const VENIRE_ACTION_RULE_PRESETS: readonly VenireActionRulePresetMeta[] = [
  {
    id: "minimal",
    label: "极简",
    glyph: "sliders",
    description: "仅保留前 3 个核心按钮外露，其余收入更多",
  },
  {
    id: "balanced",
    label: "均衡",
    glyph: "sparkle",
    description: "保留常用按钮外露，辅助项收入更多",
  },
  {
    id: "full",
    label: "全开",
    glyph: "apps",
    description: "全部功能外露显示，隐藏更多菜单",
  },
];

export const VENIRE_RULE_ZONE_META: Readonly<
  Record<
    PtiloHeaderItemPlacement,
    { readonly title: string; readonly emptyHint: string; readonly glyph: ChromeGlyphName }
  >
> = {
  visible: {
    title: "主栏显示",
    emptyHint: "移入此处直接外露在顶部栏",
    glyph: "star",
  },
  overflow: {
    title: "收入「更多」",
    emptyHint: "移入此处收进尾部 ··· 菜单（为空时自动隐藏 ···）",
    glyph: "more",
  },
  hidden: {
    title: "已隐藏",
    emptyHint: "移入此处暂时隐藏该按钮",
    glyph: "close",
  },
};

export function itemsInZone(
  rules: readonly PtiloHeaderItemRule[],
  placement: PtiloHeaderItemPlacement,
): PtiloHeaderItemRule[] {
  return rules.filter((r) => r.placement === placement).map((r) => ({ ...r }));
}

export function activeTrackItems(
  rules: readonly PtiloHeaderItemRule[],
): PtiloHeaderItemRule[] {
  return [
    ...itemsInZone(rules, "visible"),
    ...itemsInZone(rules, "overflow"),
  ];
}

export function toggleRuleShaped(
  rules: readonly PtiloHeaderItemRule[],
  id: string,
): PtiloHeaderItemRule[] {
  return rules.map((r) =>
    r.id === id ? { ...r, shaped: !Boolean(r.shaped) } : { ...r },
  );
}

export function moveRuleDelta(
  rules: readonly PtiloHeaderItemRule[],
  index: number,
  delta: number,
): PtiloHeaderItemRule[] {
  const target = index + delta;
  if (index < 0 || index >= rules.length) return rules.map((r) => ({ ...r }));
  if (target < 0 || target >= rules.length) return rules.map((r) => ({ ...r }));
  const next = rules.map((r) => ({ ...r }));
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  return next;
}

export function moveRuleWithinZone(
  rules: readonly PtiloHeaderItemRule[],
  id: string,
  delta: number,
): PtiloHeaderItemRule[] {
  const vis = itemsInZone(rules, "visible");
  const ovf = itemsInZone(rules, "overflow");
  const hid = itemsInZone(rules, "hidden");
  for (const bucket of [vis, ovf, hid]) {
    const idx = bucket.findIndex((r) => r.id === id);
    if (idx !== -1) {
      const target = idx + delta;
      if (target < 0 || target >= bucket.length) return rules.map((r) => ({ ...r }));
      const [moved] = bucket.splice(idx, 1);
      bucket.splice(target, 0, moved);
      return [...vis, ...ovf, ...hid];
    }
  }
  return rules.map((r) => ({ ...r }));
}

export function moveRuleToZone(
  rules: readonly PtiloHeaderItemRule[],
  available: readonly PtiloAvailableActionDescriptor[],
  id: string,
  targetPlacement: PtiloHeaderItemPlacement,
  anchorId?: string,
): PtiloHeaderItemRule[] {
  if (anchorId === id) return rules.map((r) => ({ ...r }));
  const desc = available.find((a) => a.id === id);
  if (!desc) return rules.map((r) => ({ ...r }));
  if (desc.isSlotPlaceholder && targetPlacement === "overflow") {
    return rules.map((r) => ({ ...r }));
  }

  const vis = itemsInZone(rules, "visible");
  const ovf = itemsInZone(rules, "overflow");
  const hid = itemsInZone(rules, "hidden");

  const bucketOf = (p: PtiloHeaderItemPlacement) =>
    p === "visible" ? vis : p === "overflow" ? ovf : hid;

  let sourcePlacement: PtiloHeaderItemPlacement | null = null;
  let oldIndex = -1;
  for (const p of ["visible", "overflow", "hidden"] as const) {
    const idx = bucketOf(p).findIndex((r) => r.id === id);
    if (idx !== -1) {
      sourcePlacement = p;
      oldIndex = idx;
      break;
    }
  }
  if (!sourcePlacement) return rules.map((r) => ({ ...r }));

  const targetBucket = bucketOf(targetPlacement);
  const anchorIndexBefore = anchorId
    ? targetBucket.findIndex((r) => r.id === anchorId)
    : -1;

  const [existing] = bucketOf(sourcePlacement).splice(oldIndex, 1);
  const moved: PtiloHeaderItemRule = { ...existing, placement: targetPlacement };

  if (anchorId && anchorIndexBefore !== -1) {
    const anchorIndexAfter = targetBucket.findIndex((r) => r.id === anchorId);
    if (anchorIndexAfter !== -1) {
      const insertIndex =
        sourcePlacement === targetPlacement && oldIndex < anchorIndexBefore
          ? anchorIndexAfter + 1
          : anchorIndexAfter;
      targetBucket.splice(insertIndex, 0, moved);
    } else {
      targetBucket.push(moved);
    }
  } else {
    targetBucket.push(moved);
  }

  return [...vis, ...ovf, ...hid];
}

export function applyVisibleThreshold(
  rules: readonly PtiloHeaderItemRule[],
  available: readonly PtiloAvailableActionDescriptor[],
  visibleCount: number,
): PtiloHeaderItemRule[] {
  const availById = new Map(available.map((a) => [a.id, a]));
  const active = activeTrackItems(rules);
  const hidden = itemsInZone(rules, "hidden");
  const clamped = Math.max(0, Math.min(active.length, visibleCount));

  const nextVis: PtiloHeaderItemRule[] = [];
  const nextOvf: PtiloHeaderItemRule[] = [];

  for (let i = 0; i < active.length; i++) {
    const r = active[i];
    const isPlaceholder = Boolean(availById.get(r.id)?.isSlotPlaceholder);
    if (i < clamped || isPlaceholder) {
      nextVis.push({ ...r, placement: "visible" });
    } else {
      nextOvf.push({ ...r, placement: "overflow" });
    }
  }
  return [...nextVis, ...nextOvf, ...hidden];
}

export function moveActiveTrackItem(
  rules: readonly PtiloHeaderItemRule[],
  available: readonly PtiloAvailableActionDescriptor[],
  id: string,
  delta: number,
): PtiloHeaderItemRule[] {
  const currentVisibleCount = itemsInZone(rules, "visible").length;
  const active = activeTrackItems(rules);
  const hidden = itemsInZone(rules, "hidden");
  const idx = active.findIndex((r) => r.id === id);
  const target = idx + delta;
  if (idx === -1 || target < 0 || target >= active.length) {
    return rules.map((r) => ({ ...r }));
  }
  const [moved] = active.splice(idx, 1);
  active.splice(target, 0, moved);
  const availById = new Map(available.map((a) => [a.id, a]));
  const clamped = Math.max(0, Math.min(active.length, currentVisibleCount));
  const nextVis: PtiloHeaderItemRule[] = [];
  const nextOvf: PtiloHeaderItemRule[] = [];
  for (let i = 0; i < active.length; i++) {
    const r = active[i];
    const isPlaceholder = Boolean(availById.get(r.id)?.isSlotPlaceholder);
    if (i < clamped || isPlaceholder) {
      nextVis.push({ ...r, placement: "visible" });
    } else {
      nextOvf.push({ ...r, placement: "overflow" });
    }
  }
  return [...nextVis, ...nextOvf, ...hidden];
}

export function applyActionRulePreset(
  rules: readonly PtiloHeaderItemRule[],
  available: readonly PtiloAvailableActionDescriptor[],
  preset: VenireActionRulePreset,
  customizeActionId: string = PTILO_TOP_BAR_ACTION_IDS.customize,
): PtiloHeaderItemRule[] {
  const availById = new Map(available.map((a) => [a.id, a]));
  const normalized = normalizeTopBarRules(rules, available);
  const vis: PtiloHeaderItemRule[] = [];
  const ovf: PtiloHeaderItemRule[] = [];
  const hid: PtiloHeaderItemRule[] = [];

  if (preset === "minimal") {
    let keptVisible = 0;
    for (const r of normalized) {
      const desc = availById.get(r.id);
      if (!desc) continue;
      const isCustomize = r.id === customizeActionId || r.id === "customize";
      if (isCustomize) {
        ovf.push({ ...r, placement: "overflow" });
      } else if (desc.isSlotPlaceholder) {
        vis.push({ ...r, placement: "visible" });
      } else if (keptVisible < 3) {
        keptVisible++;
        vis.push({ ...r, placement: "visible" });
      } else {
        ovf.push({ ...r, placement: "overflow" });
      }
    }
  } else if (preset === "balanced") {
    for (const r of normalized) {
      const desc = availById.get(r.id);
      if (!desc) continue;
      const p = desc.defaultPlacement;
      const next: PtiloHeaderItemRule = { ...r, placement: p };
      if (p === "visible") vis.push(next);
      else if (p === "overflow") ovf.push(next);
      else hid.push(next);
    }
  } else {
    for (const r of normalized) {
      const desc = availById.get(r.id);
      if (!desc) continue;
      vis.push({ ...r, placement: "visible" });
    }
  }

  return [...vis, ...ovf, ...hid];
}
