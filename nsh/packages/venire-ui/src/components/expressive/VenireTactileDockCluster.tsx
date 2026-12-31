/**
 * Unboxed tactile floating dock cluster & cross-device sidebar dock.
 * 1:1 port of `flutter/packages/venire_design_system/lib/src/ui/venire_tactile_dock_cluster.dart`
 * (`components.tactile_dock_cluster` / `patterns.unboxed_tactile_cluster`).
 *
 * Layered strictly over `nsh-m3@0.3.3` (`ButtonGroup`, `IconButton`, `Tooltip`),
 * `expressive_motion`, `expressive_theme`, and `VenireSuperellipseSurface`.
 */

import { type JSX, signal, Text, View } from "nsh";
import { ButtonGroup, IconButton, Tooltip } from "nsh-m3";
import { useVenireMotionRole } from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "./VenireSuperellipse";

export type VenireTactileDockMode =
  | "auto"
  | "compactFloating"
  | "railDocked"
  | "sidebarDocked";

export interface VenireTactileDockAction {
  readonly id?: string;
  readonly icon: JSX.Element;
  readonly tooltip: string;
  readonly onPress?: () => void;
  readonly active?: boolean;
  readonly disabled?: boolean;
}

export interface VenireTactileDockClusterProps {
  readonly active?: boolean;
  readonly primaryAction: VenireTactileDockAction;
  readonly thumbnail: JSX.Element;
  readonly leadingAction?: VenireTactileDockAction;
  readonly trailingAction?: VenireTactileDockAction;
  readonly onThumbnailPress?: () => void;
  readonly thumbnailTooltip?: string;
  /** Optional concise static labels shown only in `sidebarDocked`. */
  readonly sidebarTitle?: string;
  readonly sidebarSubtitle?: string;
  readonly mode?: VenireTactileDockMode;
  /** Logical viewport width used when `mode === "auto"`. */
  readonly viewportWidth?: number;
  readonly railBreakpoint?: number;
  readonly sidebarBreakpoint?: number;
}

export function resolveVenireTactileDockMode(input: {
  mode?: VenireTactileDockMode;
  viewportWidth?: number;
  railBreakpoint?: number;
  sidebarBreakpoint?: number;
}): Exclude<VenireTactileDockMode, "auto"> {
  const mode = input.mode ?? "auto";
  if (mode !== "auto") return mode;
  const width = input.viewportWidth ?? 390;
  const railBp = input.railBreakpoint ?? 640;
  const sidebarBp = input.sidebarBreakpoint ?? 960;
  if (width >= sidebarBp) return "sidebarDocked";
  if (width >= railBp) return "railDocked";
  return "compactFloating";
}

function TactilePieceIconButton(props: {
  action: VenireTactileDockAction;
  size: number;
  shape: "round" | "square";
  variant: "tonal" | "filled" | "text";
  radius?: number;
  pressedRadius?: number;
}) {
  const microMotion = useVenireMotionRole("microEffect");
  const pressed = signal(false);
  const enabled = () => !props.action.disabled && Boolean(props.action.onPress);

  const scale = () => {
    const spec = microMotion();
    if (!enabled() || !pressed() || spec.isInstant) return 1;
    return 0.96;
  };

  return (
    <Tooltip text={props.action.tooltip} disabled={!props.action.tooltip}>
      <View
        style={{
          width: props.size,
          height: props.size,
          transform: [{ scale: scale() }],
        }}
      >
        <IconButton
          accessibilityLabel={`${props.action.tooltip}${props.action.active ? "（已选中）" : ""}${!enabled() ? "（已禁用）" : ""}`}
          accessibilityState={{ selected: props.action.active === true, disabled: !enabled() }}
          variant={props.variant}
          shape={props.shape}
          selected={props.action.active ?? null}
          radius={props.radius ?? (props.shape === "round" ? props.size / 2 : VENIRE_SHAPE_TOKENS.large)}
          pressedRadius={props.pressedRadius ?? VENIRE_SHAPE_TOKENS.medium}
          disabled={!enabled()}
          style={{ width: props.size, height: props.size }}
          onPressDown={() => {
            if (enabled()) pressed.set(true);
          }}
          onPress={() => {
            pressed.set(false);
            if (enabled()) props.action.onPress?.();
          }}
        >
          {props.action.icon}
        </IconButton>
      </View>
    </Tooltip>
  );
}

function TactileThumbnailBlock(props: {
  thumbnail: JSX.Element;
  width: number;
  height: number;
  radius: number;
  onPress?: () => void;
  tooltip?: string;
}) {
  const theme = useVenireExpressiveTheme();
  const microMotion = useVenireMotionRole("microEffect");
  const pressed = signal(false);
  const enabled = () => Boolean(props.onPress);

  const scale = () => {
    const spec = microMotion();
    if (!enabled() || !pressed() || spec.isInstant) return 1;
    return 0.96;
  };

  const inner = (
    <View style={{ transform: [{ scale: scale() }] }}>
      <VenireSuperellipseSurface
        radius={props.radius}
        fillColor={theme().colors.surfaceContainerHigh}
        style={{ width: props.width, height: props.height, overflow: "hidden" }}
      >
        {props.thumbnail}
      </VenireSuperellipseSurface>
    </View>
  );

  const interactive = enabled() ? (
    <View
      role="button"
      accessibilityLabel={props.tooltip ?? "当前项目缩略图"}
      accessibilityState={{ disabled: false }}
      onPress={() => {
        pressed.set(true);
        props.onPress?.();
        pressed.set(false);
      }}
    >
      {inner}
    </View>
  ) : (
    inner
  );

  if (!props.tooltip) return interactive;
  return <Tooltip text={props.tooltip}>{interactive}</Tooltip>;
}

export function VenireTactileDockCluster(props: VenireTactileDockClusterProps) {
  const theme = useVenireExpressiveTheme();

  if (props.active === false) {
    return null;
  }

  const resolved = () =>
    resolveVenireTactileDockMode({
      mode: props.mode,
      viewportWidth: props.viewportWidth,
      railBreakpoint: props.railBreakpoint,
      sidebarBreakpoint: props.sidebarBreakpoint,
    });

  if (resolved() === "compactFloating") {
    return (
      <View
        class="flex-row items-center gap-[8px]"
        style={{ maxWidth: "100%", flexShrink: 1 }}
        accessibilityLabel="触感浮动停靠栏"
      >
        {props.leadingAction ? (
          <TactilePieceIconButton
            action={props.leadingAction}
            size={48}
            shape="round"
            variant="tonal"
            radius={24}
          />
        ) : null}

        <TactileThumbnailBlock
          thumbnail={props.thumbnail}
          width={86}
          height={48}
          radius={VENIRE_SHAPE_TOKENS.medium}
          onPress={props.onThumbnailPress}
          tooltip={props.thumbnailTooltip}
        />

        <TactilePieceIconButton
          action={props.primaryAction}
          size={52}
          shape="square"
          variant="filled"
          radius={VENIRE_SHAPE_TOKENS.large}
          pressedRadius={VENIRE_SHAPE_TOKENS.medium}
        />

        {props.trailingAction ? (
          <TactilePieceIconButton
            action={props.trailingAction}
            size={48}
            shape="square"
            variant="tonal"
            radius={VENIRE_SHAPE_TOKENS.large}
          />
        ) : null}
      </View>
    );
  }

  if (resolved() === "railDocked") {
    return (
      <View
        class="flex-col items-center gap-[8px]"
        accessibilityLabel="导航轨停靠栏"
      >
        <TactileThumbnailBlock
          thumbnail={props.thumbnail}
          width={48}
          height={48}
          radius={VENIRE_SHAPE_TOKENS.medium}
          onPress={props.onThumbnailPress}
          tooltip={props.thumbnailTooltip}
        />
        <TactilePieceIconButton
          action={props.primaryAction}
          size={44}
          shape="square"
          variant="tonal"
          radius={VENIRE_SHAPE_TOKENS.large}
        />
        {props.leadingAction ? (
          <TactilePieceIconButton
            action={props.leadingAction}
            size={44}
            shape="round"
            variant="text"
            radius={22}
          />
        ) : null}
      </View>
    );
  }

  // sidebarDocked
  const colors = () => theme().colors;
  return (
    <VenireSuperellipseSurface
      radius={VENIRE_SHAPE_TOKENS.large}
      fillColor={colors().surfaceContainerHigh}
      style={{ padding: 8, maxWidth: "100%" }}
    >
      <View class="flex-row items-center gap-[8px]" style={{ minWidth: 0 }} accessibilityLabel="侧栏停靠栏">
        <TactileThumbnailBlock
          thumbnail={props.thumbnail}
          width={44}
          height={44}
          radius={VENIRE_SHAPE_TOKENS.small}
          onPress={props.onThumbnailPress}
          tooltip={props.thumbnailTooltip}
        />

        {props.sidebarTitle || props.sidebarSubtitle ? (
          <View class="flex-1 flex-col gap-[2px] overflow-hidden" style={{ minWidth: 0, flexShrink: 1 }}>
            {props.sidebarTitle ? (
              <Text
                class="text-[12.5px] leading-[16px] font-bold"
                style={{ color: colors().onSurface, flexShrink: 1 }}
              >
                {props.sidebarTitle}
              </Text>
            ) : null}
            {props.sidebarSubtitle ? (
              <Text
                class="text-[11px] leading-[14px]"
                style={{ color: colors().onSurfaceVariant, flexShrink: 1 }}
              >
                {props.sidebarSubtitle}
              </Text>
            ) : null}
          </View>
        ) : null}

        <VenireSuperellipseSurface
          radius={VENIRE_SHAPE_TOKENS.extraLarge}
          fillColor={colors().surfaceContainerLow}
          style={{ padding: 2 }}
        >
          <ButtonGroup variant="connected" spacing={2} size="small">
            <>
              {props.leadingAction ? (
                <TactilePieceIconButton
                  action={props.leadingAction}
                  size={36}
                  shape="round"
                  variant="text"
                  radius={18}
                />
              ) : null}
              <TactilePieceIconButton
                action={props.primaryAction}
                size={38}
                shape="square"
                variant="tonal"
                radius={VENIRE_SHAPE_TOKENS.medium}
              />
              {props.trailingAction ? (
                <TactilePieceIconButton
                  action={props.trailingAction}
                  size={36}
                  shape="square"
                  variant="text"
                  radius={VENIRE_SHAPE_TOKENS.medium}
                />
              ) : null}
            </>
          </ButtonGroup>
        </VenireSuperellipseSurface>
      </View>
    </VenireSuperellipseSurface>
  );
}
