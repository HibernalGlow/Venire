import {
  venireBuildBentoMetrics,
  venireSyncPreviewBoardPlacements,
  type VenireSettingPreviewItem,
  type VenireWidgetPlacement,
} from "../../packages/venire-ui/src/components/widget_board";
import type { PtiloSettingSectionSpec } from "./ptilo_settings_page_shared";

/** Build persisted Settings-home placements from the migrated Bento sizing engine. */
export function buildPtiloSettingsBoardDefaults(
  sections: readonly PtiloSettingSectionSpec[],
): VenireWidgetPlacement[] {
  const items: VenireSettingPreviewItem[] = sections.map((section) => ({
    id: section.id,
    label: section.title,
    description: section.subtitle,
    hasEditor: true,
    hasToggle: true,
    placement: "side",
    bentoWeight: section.id === "cards" ? 2.35 : section.id === "theme" ? 2.05 : 1.75,
  }));
  const metricsById = venireBuildBentoMetrics(items);
  return venireSyncPreviewBoardPlacements({
    orderedItems: items,
    metricsById,
    includeStage: false,
  });
}
