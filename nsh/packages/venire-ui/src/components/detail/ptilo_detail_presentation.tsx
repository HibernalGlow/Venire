// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_presentation.dart

import { Show, Text, View } from "nsh";
import { Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export type PtiloDetailPresentationStyle = "sidePanel" | "floatingCenter" | "domeSheet";
export type PtiloDetailSidebarSide = "left" | "right";
export type PtiloDetailPlacement =
  | "dockedRight"
  | "dockedLeft"
  | "floatingRight"
  | "floatingLeft"
  | "center"
  | "dome";

export interface PtiloDetailStyleSwitcherProps {
  readonly presentationStyle?: PtiloDetailPresentationStyle;
  readonly sidebarSide?: PtiloDetailSidebarSide;
  readonly onChangeStyle?: (
    style: PtiloDetailPresentationStyle,
    side: PtiloDetailSidebarSide,
  ) => void;
}

const STYLE_OPTIONS: readonly {
  label: string;
  style: PtiloDetailPresentationStyle;
  side: PtiloDetailSidebarSide;
}[] = [
  { label: "左侧栏", style: "sidePanel", side: "left" },
  { label: "右侧栏", style: "sidePanel", side: "right" },
  { label: "悬浮居中", style: "floatingCenter", side: "right" },
  { label: "圆顶展开", style: "domeSheet", side: "right" },
];

export function PtiloDetailStyleSwitcher(props: PtiloDetailStyleSwitcherProps) {
  const currentStyle = props.presentationStyle ?? "sidePanel";
  const currentSide = props.sidebarSide ?? "right";

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {STYLE_OPTIONS.map((opt) => {
        const active =
          opt.style === currentStyle &&
          (opt.style !== "sidePanel" || opt.side === currentSide);
        return (
          <Chip
            variant="filter"
            selected={active}
            label={opt.label}
            onPress={() => props.onChangeStyle?.(opt.style, opt.side)}
          />
        );
      })}
    </View>
  );
}

export function PtiloSidebarResizeHandle(props: {
  readonly onCollapse?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      onClick={() => props.onCollapse?.()}
      style={{ cursor: "pointer", width: 14, alignItems: "center", justifyContent: "center" }}
    >
      <View
        style={() => ({
          width: 4,
          height: 52,
          borderRadius: 999,
          backgroundColor: theme().scheme.onSurfaceVariant,
          opacity: 0.35,
        })}
      />
    </View>
  );
}

export interface PtiloDockedDetailRowProps {
  readonly placement?: PtiloDetailPlacement;
  readonly showSidebar?: boolean;
  readonly sidebarWidth?: number;
  readonly detail?: unknown;
  readonly background?: unknown;
  readonly onCollapseSidebar?: () => void;
}

export function PtiloDockedDetailRow(props: PtiloDockedDetailRowProps) {
  const placement = props.placement ?? "dockedRight";
  const showSidebar = props.showSidebar ?? true;
  const width = Math.max(280, Math.min(820, props.sidebarWidth ?? 420));
  const showLeft = showSidebar && placement === "dockedLeft";
  const showRight = showSidebar && placement === "dockedRight";

  const sideBox = (
    <View style={{ width, position: "relative" }}>
      <View style={{ flex: 1, width: "100%", height: "100%" }}>{props.detail}</View>
      <Show when={() => placement === "dockedRight" && Boolean(props.onCollapseSidebar)}>
        <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, zIndex: 30 }}>
          <PtiloSidebarResizeHandle onCollapse={props.onCollapseSidebar} />
        </View>
      </Show>
      <Show when={() => placement === "dockedLeft" && Boolean(props.onCollapseSidebar)}>
        <View style={{ position: "absolute", top: 0, bottom: 0, right: 0, zIndex: 30 }}>
          <PtiloSidebarResizeHandle onCollapse={props.onCollapseSidebar} />
        </View>
      </Show>
    </View>
  );

  return (
    <View style={{ flex: 1, flexDirection: "row" }}>
      <Show when={() => showLeft}>{sideBox}</Show>
      <View style={{ flex: 1 }}>{props.background}</View>
      <Show when={() => showRight}>{sideBox}</Show>
    </View>
  );
}

export function PtiloDetailStage(props: PtiloDockedDetailRowProps & {
  readonly overlay?: unknown;
}) {
  return (
    <View style={{ flex: 1, flexDirection: "column" }}>
      <PtiloDockedDetailRow {...props} />
      <Show when={() => Boolean(props.overlay)}>{props.overlay}</Show>
    </View>
  );
}

export function PtiloDetailOverlayHost(props: {
  readonly placement?: PtiloDetailPlacement;
  readonly detail?: unknown;
  readonly background?: unknown;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flex: 1, flexDirection: "column" }}>
      <Show when={() => Boolean(props.background)}>
        <View style={{ flex: 1 }}>{props.background}</View>
      </Show>
      <Card
        variant="filled"
        radius={props.placement === "dome" ? 32 : 24}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 12 }}>{props.detail}</View>
      </Card>
    </View>
  );
}

export function PtiloDetailMotionBox(props: { readonly children?: unknown }) {
  return <View style={{ flexDirection: "column" }}>{props.children}</View>;
}

export function PtiloIllustInspectorPlaceholder(props: {
  readonly title?: string;
  readonly subtitle?: string;
  readonly hint?: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card
      variant="filled"
      radius={28}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 28, alignItems: "center", justifyContent: "center", gap: 10 }}>
        <View
          style={() => ({
            width: 64,
            height: 64,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.secondaryContainer,
          })}
        >
          <DetailGlyph
            name="layers"
            size={28}
            color={() => theme().scheme.onSecondaryContainer}
          />
        </View>
        <Text style={() => ({ fontSize: 16, fontWeight: "600", color: theme().scheme.onSurface })}>
          {props.title ?? "尚未选择作品"}
        </Text>
        <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
          {props.subtitle ?? "点击任意插画，就在这里查看标题、画师、标签与评论。"}
        </Text>
        <Chip
          variant="assist"
          label={props.hint ?? "拖拽边缘调宽 · 轻点握把收起"}
        />
      </View>
    </Card>
  );
}

export function Tree_effectivePtiloDetailPresentationStyle(props: {
  readonly style?: PtiloDetailPresentationStyle;
}) {
  return (
    <Text style={{ fontSize: 12 }}>
      {props.style ?? "sidePanel"}
    </Text>
  );
}

export function Tree_PtiloDetailStyleSwitcher_buildConnectedItem(
  props: PtiloDetailStyleSwitcherProps,
) {
  return <PtiloDetailStyleSwitcher {...props} />;
}

export function Tree_PtiloDetailStyleSwitcher_build(
  props: PtiloDetailStyleSwitcherProps,
) {
  return <PtiloDetailStyleSwitcher {...props} />;
}

export function Tree__PtiloSidebarResizeHandleState_build(props: {
  readonly onCollapse?: () => void;
}) {
  return <PtiloSidebarResizeHandle {...props} />;
}

export function Tree_PtiloDockedDetailRow__buildRow_buildSideBox(
  props: PtiloDockedDetailRowProps,
) {
  return <PtiloDockedDetailRow {...props} />;
}

export function Tree_PtiloDockedDetailRow__buildRow(
  props: PtiloDockedDetailRowProps,
) {
  return <PtiloDockedDetailRow {...props} />;
}

export function Tree_PtiloDockedDetailRow_build(
  props: PtiloDockedDetailRowProps,
) {
  return <PtiloDockedDetailRow {...props} />;
}

export function Tree_PtiloDetailStage_build(
  props: PtiloDockedDetailRowProps & { readonly overlay?: unknown },
) {
  return <PtiloDetailStage {...props} />;
}

export function Tree_PtiloDetailOverlayHost_build(props: {
  readonly placement?: PtiloDetailPlacement;
  readonly detail?: unknown;
  readonly background?: unknown;
}) {
  return <PtiloDetailOverlayHost {...props} />;
}

export function Tree_PtiloDetailMotionBox_build(props: {
  readonly children?: unknown;
}) {
  return <PtiloDetailMotionBox {...props} />;
}

export function Tree_PtiloIllustInspectorPlaceholder_build(props: {
  readonly title?: string;
  readonly subtitle?: string;
  readonly hint?: string;
}) {
  return <PtiloIllustInspectorPlaceholder {...props} />;
}
