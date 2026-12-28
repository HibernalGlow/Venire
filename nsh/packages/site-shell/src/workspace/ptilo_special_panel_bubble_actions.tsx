// vendor/ptilo/flutter/lib/workspace/ptilo_special_panel_bubble_actions.dart
import { ButtonGroup, ButtonGroupItem } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";

export interface PtiloSpecialPanelBubbleActionsProps {
  readonly onPopOutToBubble?: () => void;
  readonly onMinimizeBubble?: () => void;
  readonly onCloseBubble?: () => void;
  readonly onToggleFloating?: () => void;
  readonly isFloating?: boolean;
  readonly hideWhenFloatingHosted?: boolean;
  readonly floatingHosted?: boolean;
  readonly testID?: string;
}

/**
 * Mirrors Flutter `PtiloSpecialPanelBubbleActions`:
 * - Outside a bubble host: exposes "转为气泡" action.
 * - Inside a bubble host: exposes floating/fullscreen toggle, minimize, and close.
 */
export function Tree_PtiloSpecialPanelBubbleActions_build(
  props: PtiloSpecialPanelBubbleActionsProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const inBubble = () =>
    Boolean(props.onMinimizeBubble || props.onCloseBubble);
  const hideWhenHosted = () => props.hideWhenFloatingHosted !== false;
  const isFloating = () => Boolean(props.isFloating);

  if (!inBubble() && !props.onPopOutToBubble) {
    return null;
  }
  if (inBubble() && (isFloating() || props.floatingHosted) && hideWhenHosted()) {
    return null;
  }

  return (
    <ButtonGroup
      testID={props.testID ?? "special-panel-bubble-actions"}
      variant="connected"
      size="extraSmall"
    >
      {inBubble() ? (
        <>
          {props.onToggleFloating ? (
            <ButtonGroupItem
              testID="special_panel_toggle_floating"
              label={isFloating() ? "全屏" : "悬浮台"}
              icon={
                <VenireGlyph
                  name={isFloating() ? "openInFull" : "layers"}
                  size={15}
                  color={() => c().onSurface}
                />
              }
              onPress={props.onToggleFloating}
            />
          ) : null}
          {props.onMinimizeBubble ? (
            <ButtonGroupItem
              testID="special_panel_minimize_bubble"
              label="收起"
              icon={
                <VenireGlyph
                  name="chevronDown"
                  size={15}
                  color={() => c().onSurface}
                />
              }
              onPress={props.onMinimizeBubble}
            />
          ) : null}
          {props.onCloseBubble ? (
            <ButtonGroupItem
              testID="special_panel_close_bubble"
              label="关闭"
              icon={
                <VenireGlyph
                  name="close"
                  size={15}
                  color={() => c().onSurface}
                />
              }
              onPress={props.onCloseBubble}
            />
          ) : null}
        </>
      ) : props.onPopOutToBubble ? (
        <ButtonGroupItem
          testID="special_panel_pop_out_bubble"
          label="转为气泡"
          icon={
            <VenireGlyph
              name="layers"
              size={15}
              color={() => c().onSurface}
            />
          }
          onPress={props.onPopOutToBubble}
        />
      ) : null}
    </ButtonGroup>
  );
}
