/**
 * Tab 6: "本漫" / "本作" (Per-Comic / Per-Work Scoped Overrides) — 1:1 Flutter Rossi `reader_settings_per_comic_tab.dart`.
 * Reuses `RossiReadModeSection`, `RossiAutoReadSection`, and `RossiTapModeSection` targeting `scope="perWork"`.
 */

import { Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { BOOKMARK } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../../venire-ui/src/components/expressive/expressive_theme";
import type { ReaderPreferencePatch } from "../rossi_reader_preferences";
import { RossiTapModeSection } from "./RossiSettingsGestureTab";
import { RossiAutoReadSection, RossiReadModeSection } from "./RossiSettingsReadTab";
import type {
  RossiReaderSettingsCapabilities,
  RossiResolvedReaderSettings,
} from "./rossi_reader_settings_types";

export interface RossiSettingsPerComicTabProps {
  readonly settings: RossiResolvedReaderSettings;
  readonly capabilities: RossiReaderSettingsCapabilities;
  readonly showDescriptions: boolean;
  readonly compact: boolean;
  readonly onPatchPerWork: (patch: ReaderPreferencePatch) => void;
  readonly onClearPerWork?: () => void;
}

export function RossiSettingsPerComicTab(props: RossiSettingsPerComicTabProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isPtilo = () => props.capabilities.sourceKind === "ptilo";
  const badgeText = () =>
    isPtilo() ? "仅作用于当前 Ptilo 作品" : "仅作用于本漫独立设置";

  return (
    <View testID="rossi-settings-tab-per-comic" class="flex-col" style={{ rowGap: props.compact ? 12 : 16 }}>
      {/* Target Scope Badge */}
      <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
        <View
          testID="rossi-settings-per-work-badge"
          class="flex-row items-center"
          style={{
            columnGap: 6,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: c().primaryContainer,
          }}
        >
          <Icon source={BOOKMARK} size={15} color="onPrimaryContainer" />
          <Text style={{ fontSize: 12, fontWeight: "700", color: c().onPrimaryContainer }}>
            {badgeText()}
          </Text>
        </View>
        {props.capabilities.workTitle ? (
          <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
            {props.capabilities.workTitle}
          </Text>
        ) : null}
      </View>

      <RossiReadModeSection
        settings={props.settings}
        showDescriptions={props.showDescriptions}
        scope="perWork"
        canClearPerWork={props.capabilities.hasPerWorkOverride}
        onClearPerWork={props.onClearPerWork}
        onPatch={props.onPatchPerWork}
      />

      <RossiAutoReadSection
        settings={props.settings}
        showDescriptions={props.showDescriptions}
        compact={props.compact}
        onPatch={props.onPatchPerWork}
      />

      <RossiTapModeSection
        settings={props.settings}
        showDescriptions={props.showDescriptions}
        onPatch={props.onPatchPerWork}
      />
    </View>
  );
}
