// vendor/ptilo/flutter/lib/workspace/ptilo_workspace_frame.dart
import { View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export interface PtiloWorkspaceFrameGalleryProps {
  readonly rail?: JSX.Element;
  readonly header?: JSX.Element;
  readonly content?: JSX.Element;
  readonly detailPane?: JSX.Element;
  readonly overlay?: JSX.Element;
  readonly compact?: boolean;
  readonly testID?: string;
}

/**
 * Mirrors Flutter `_PtiloWorkspaceFrame._buildGallery`:
 * adaptive multi-pane gallery shell hosting optional navigation rail,
 * top bar header, primary content surface, side detail host, and floating overlay.
 */
export function Tree__PtiloWorkspaceFrame__buildGallery(
  props: PtiloWorkspaceFrameGalleryProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  return (
    <View
      testID={props.testID ?? "ptilo-workspace-gallery-frame"}
      style={{
        flex: 1,
        flexDirection: props.compact ? "column" : "row",
        backgroundColor: c().surface,
        position: "relative",
      }}
    >
      {props.rail ? props.rail : null}
      <View style={{ flex: 1, flexDirection: "column" }}>
        {props.header ? props.header : null}
        <View style={{ flex: 1, flexDirection: "row" }}>
          <View style={{ flex: 1 }}>{props.content ?? null}</View>
          {props.detailPane ? props.detailPane : null}
        </View>
      </View>
      {props.overlay ? props.overlay : null}
    </View>
  );
}
