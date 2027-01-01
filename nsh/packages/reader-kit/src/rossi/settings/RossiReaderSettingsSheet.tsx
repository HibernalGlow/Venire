/**
 * Full 6-tab Rossi Reader Settings Sheet (`RossiReaderSettingsSheet`).
 *
 * Built atop reusable `@venire/ui` `VenireExpandableSheet` (3-tier expandable floating sheet
 * with responsive floating pill dock `< 720px` and collapsible sidebar `>= 720px`).
 * Supports Rossi comic sources, local archives/folders, and Ptilo artwork reader adaptation.
 */

import { signal } from "nsh";
import {
  AUTO_AWESOME,
  BOOKMARK,
  GRID_VIEW,
  MENU_BOOK,
  TRANSLATE,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  VenireExpandableSheet,
  type VenireExpandableSheetTab,
} from "../../../../venire-ui/src/components/expressive/VenireExpandableSheet";
import { RossiSettingsGestureTab } from "./RossiSettingsGestureTab";
import { RossiSettingsPerComicTab } from "./RossiSettingsPerComicTab";
import { RossiSettingsPictureTab } from "./RossiSettingsPictureTab";
import { RossiSettingsReadTab } from "./RossiSettingsReadTab";
import { RossiSettingsScreenTab } from "./RossiSettingsScreenTab";
import { RossiSettingsTranslateTab } from "./RossiSettingsTranslateTab";
import {
  buildVisibleRossiSettingsTabs,
  type RossiReaderSettingsSheetProps,
  type RossiSettingsTabId,
} from "./rossi_reader_settings_types";

export {
  buildVisibleRossiSettingsTabs,
  resolveRossiReaderSettings,
  type RossiReaderSettingsActions,
  type RossiReaderSettingsCapabilities,
  type RossiReaderSettingsSheetProps,
  type RossiReaderSourceKind,
  type RossiResolvedReaderSettings,
  type RossiSettingsTabId,
} from "./rossi_reader_settings_types";

const TAB_ICON_SOURCE: Record<RossiSettingsTabId, string> = {
  read: MENU_BOOK,
  gesture: TUNE,
  screen: GRID_VIEW,
  picture: AUTO_AWESOME,
  translate: TRANSLATE,
  perComic: BOOKMARK,
};

export function RossiReaderSettingsSheet(props: RossiReaderSettingsSheetProps) {
  const internalTab = signal<RossiSettingsTabId>(props.initialTab ?? "read");
  const showDescriptions = signal(false);

  const tabs = (): readonly VenireExpandableSheetTab[] =>
    buildVisibleRossiSettingsTabs(props.capabilities).map((t) => ({
      id: t.id,
      label: t.label,
      iconSource: TAB_ICON_SOURCE[t.id as RossiSettingsTabId],
    }));
  const activeTab = (): RossiSettingsTabId => {
    const raw = props.activeTab ?? internalTab();
    const visible = tabs();
    if (visible.some((t) => t.id === raw)) return raw;
    return (visible[0]?.id as RossiSettingsTabId) ?? "read";
  };

  const selectTab = (id: string) => {
    const next = id as RossiSettingsTabId;
    internalTab.set(next);
    props.onTabChange?.(next);
  };

  const isCompact = () => props.viewportWidth < 600;

  return (
    <VenireExpandableSheet
      testID={props.testID ?? "rossi-reader-settings-sheet"}
      open={props.open}
      tabs={tabs()}
      activeTabId={activeTab()}
      onSelectTab={selectTab}
      onClose={props.onClose}
      viewportWidth={props.viewportWidth}
      viewportHeight={props.viewportHeight}
      safeAreaTop={props.safeAreaTop}
      safeAreaBottom={props.safeAreaBottom}
      initialFraction={props.initialFraction}
      fraction={props.fraction}
      onFractionChange={props.onFractionChange}
      showDescriptions={showDescriptions()}
      onToggleDescriptions={() => showDescriptions.update((v) => !v)}
    >
      <>
        {activeTab() === "read" ? (
          <RossiSettingsReadTab
            settings={props.settings}
            capabilities={props.capabilities}
            showDescriptions={showDescriptions()}
            compact={isCompact()}
            onPatch={(patch) => props.actions.onPatch(patch, "global")}
          />
        ) : null}

        {activeTab() === "gesture" ? (
          <RossiSettingsGestureTab
            settings={props.settings}
            capabilities={props.capabilities}
            actions={props.actions}
            showDescriptions={showDescriptions()}
            compact={isCompact()}
            onPatch={(patch) => props.actions.onPatch(patch, "global")}
          />
        ) : null}

        {activeTab() === "screen" ? (
          <RossiSettingsScreenTab
            settings={props.settings}
            actions={props.actions}
            showDescriptions={showDescriptions()}
            compact={isCompact()}
            onPatch={(patch) => props.actions.onPatch(patch, "global")}
          />
        ) : null}

        {activeTab() === "picture" ? (
          <RossiSettingsPictureTab
            settings={props.settings}
            capabilities={props.capabilities}
            upscale={props.upscale}
            actions={props.actions}
            showDescriptions={showDescriptions()}
            compact={isCompact()}
            onPatch={(patch) => props.actions.onPatch(patch, "global")}
          />
        ) : null}

        {activeTab() === "translate" ? (
          <RossiSettingsTranslateTab
            capabilities={props.capabilities}
            translate={props.translate}
            actions={props.actions}
            showDescriptions={showDescriptions()}
            compact={isCompact()}
          />
        ) : null}

        {activeTab() === "perComic" ? (
          <RossiSettingsPerComicTab
            settings={props.settings}
            capabilities={props.capabilities}
            showDescriptions={showDescriptions()}
            compact={isCompact()}
            onPatchPerWork={(patch) => props.actions.onPatch(patch, "perWork")}
            onClearPerWork={props.actions.onClearPerWorkOverride}
          />
        ) : null}
      </>
    </VenireExpandableSheet>
  );
}
