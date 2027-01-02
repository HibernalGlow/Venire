import type { PtiloDetailModuleId, PtiloDetailToolbarActionRule } from "./detail_customizer_contract";
import type { DetailPosition } from "./detail_zone";

/** The Rust projection starts fading the canvas before the fold reaches its stop.
 * Reserve no space for a transparent frame, including the multipage thumb strip.
 * The cover and controls use their own measured size in the column. */
export function foldedMediaHeight(full: number, expansion: number, mediaAlpha: number) {
  if (mediaAlpha <= 0.01) return 0;
  return Math.max(0, full * Math.min(1 - expansion, mediaAlpha));
}

// ptilo_detail_illust_layout.dart, _buildStackedSpatialLayout. While the
// author drawer owns the shelves they must not also occupy the bottom panel.
export function stackedDetailModules(
  order: readonly PtiloDetailModuleId[], horizontal: number, split: boolean, ample: boolean,
) {
  return order.filter(id => {
    if (id === "artistMore") return horizontal < 0.25 && (split || ample);
    if (id === "related" || id === "stats") return horizontal < 0.25;
    return true;
  });
}

export function detailColumnModules(
  order: readonly PtiloDetailModuleId[],
  group: "all" | "first" | "last",
  side: boolean,
  foldComments: boolean,
): readonly PtiloDetailModuleId[] {
  if (group === "all") {
    // _buildStackedSpatialLayout keeps identity ahead of the comment shortcut.
    // Never resurrect a hidden card.
    if (!foldComments || !order.includes("comments")) return order;
    return [
      ...order.filter(id => id === "identity"),
      "comments",
      ...order.filter(id => id !== "identity" && id !== "comments"),
    ];
  }
  return order.filter(id => {
    const leading = id === "identity" || id === "stats" || id === "artistMore" ||
      id === "tabs" || (side && id === "tags");
    return leading === (group === "first");
  });
}

/** Layout only. The order and the visibility/overflow choices come from Crux. */
export function detailStripLayout(
  rules: readonly PtiloDetailToolbarActionRule[],
  position: DetailPosition,
  actions: { pin: boolean; bubble: boolean; danmaku: boolean },
) {
  const inline: PtiloDetailToolbarActionRule[] = [];
  const overflow: PtiloDetailToolbarActionRule[] = [];
  for (const rule of rules) {
    if (!rule.visible) continue;
    if (rule.id === "pin" && (!actions.pin || position === "floatingCenter" || position === "domeSheet")) continue;
    if (rule.id === "bubble" && !actions.bubble) continue;
    if (rule.id === "danmaku" && !actions.danmaku) continue;
    (rule.overflowOnly ? overflow : inline).push(rule);
  }
  return { inline, overflow };
}

export function detailGridColumns(width: number) {
  return Math.max(1, Math.floor((width + 6) / 80));
}

export function loadStyleColumns(width: number) {
  return width >= 648 ? 6 : width >= 312 ? 3 : width >= 200 ? 2 : 1;
}
