import { mount, setColorScheme, View } from "nsh";
import {
  PtiloMiniBadgePill,
  Tree_PtiloCompactSlider_build,
  Tree_PtiloExpressiveToggleChip_build,
  Tree_PtiloFrameStyleTileGroup_build,
} from "../../../../packages/venire-ui/src/components/settings/ptilo_cards_setting_controls.gen";
import {
  Tree_PtiloSegmentedSwitchTile_build,
  Tree_PtiloSettingsSectionHeading_build,
} from "../../../../packages/venire-ui/src/components/settings/ptilo_settings_sections.gen";
import { Tree_PtiloNetworkProxyBypassTile_build } from "../../../../packages/venire-ui/src/components/settings/ptilo_network_proxy_bypass_tile.gen";

// Read-only audit fixture reproducing structural-only / unresolved gaps in
// existing generated `.gen.tsx` settings trees before Lane A adapters.
function BaselineAuditApp() {
  setColorScheme("dark");
  return (
    <View style={{ flex: 1, padding: 12, rowGap: 10, backgroundColor: "#11140E" }}>
      <View testID="gen-mini-badge">
        <PtiloMiniBadgePill text={() => "3P"} bg={() => "#282B24"} fg={() => "#E2E3D8"} />
      </View>
      <View testID="gen-toggle-chip-default">
        <Tree_PtiloExpressiveToggleChip_build />
      </View>
      <View testID="gen-toggle-chip-scoped">
        <Tree_PtiloExpressiveToggleChip_build
          scope={{
            n1: { visible: () => true },
            n6: { visible: () => true },
          }}
        />
      </View>
      <View testID="gen-compact-slider">
        <Tree_PtiloCompactSlider_build />
      </View>
      <View testID="gen-frame-group">
        <Tree_PtiloFrameStyleTileGroup_build />
      </View>
      <View testID="gen-section-heading">
        <Tree_PtiloSettingsSectionHeading_build />
      </View>
      <View testID="gen-switch-tile">
        <Tree_PtiloSegmentedSwitchTile_build />
      </View>
      <View testID="gen-proxy-bypass">
        <Tree_PtiloNetworkProxyBypassTile_build />
      </View>
    </View>
  );
}

mount(BaselineAuditApp);
