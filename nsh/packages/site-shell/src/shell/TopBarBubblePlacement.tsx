import { Text, View } from "nsh";
import { ButtonGroup, ButtonGroupItem } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";
import { tr } from "../../../venire-ui/src/i18n/nsh_i18n";
import type { PtiloMobileBubblePlacement } from "./ptilo_top_bar_config";

type Layout = "desktop" | "mobile";
const layouts = ["desktop", "mobile"] as const;
const placements = ["inTopBar", "inBottomDock", "floatingAboveDock"] as const;

export function TopBarBubblePlacement(props: {
  layout: () => Layout;
  onLayoutChange: (layout: Layout) => void;
  placement: () => PtiloMobileBubblePlacement;
  onChange: (placement: PtiloMobileBubblePlacement) => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View class="w-full flex-row flex-wrap items-center justify-between" style={{ gap: 6 }}>
      <ButtonGroup variant="connected" size="small" spacing={2}>
        {layouts.map(layout => (
          <ButtonGroupItem
            testID={`topcustom-view-${layout}`}
            label={tr(`bubble.view.${layout}`)}
            selected={props.layout() === layout}
            onPress={() => props.onLayoutChange(layout)}
          />
        ))}
      </ButtonGroup>
      <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
        <Text class="text-[12px] font-bold" style={{ color: theme().colors.onSurface }}>
          {tr("bubble.placement")}
        </Text>
        {props.layout() === "desktop" ? (
          <View testID="topcustom-bubble-sidebar" class="flex-row items-center" style={{ gap: 6 }}>
            <VenireGlyph name="sidebar" size={16} color={() => theme().colors.primary} />
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              {tr("bubble.sidebarAuto")}
            </Text>
          </View>
        ) : (
          <ButtonGroup variant="connected" size="small" spacing={2}>
            {placements.map(mode => (
              <ButtonGroupItem
                testID={`topcustom-bubble-${mode}`}
                label={tr(`bubble.placement.${mode}`)}
                selected={props.placement() === mode}
                onPress={() => props.onChange(mode)}
              />
            ))}
          </ButtonGroup>
        )}
      </View>
    </View>
  );
}
