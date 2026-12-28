/**
 * Independent Group F adapter for context/tag action menu rows.
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_tag_action_menu.dart`
 * - `flutter/packages/venire_design_system/lib/src/venire_more_menu.dart#L397-L492`
 */

import { Canvas, signal, Text, View } from "nsh";
import {
  detailHexAlpha,
  type VenireDetailScheme,
} from "../detail/detail_tokens";
import type {
  PtiloDialogIconName,
  PtiloTagActionMenuItemSpec,
} from "./ptilo_dialog_models";

export interface PtiloDialogGlyphIconProps {
  readonly name: PtiloDialogIconName;
  readonly size: number;
  readonly color: () => string;
}

/** Lightweight Canvas glyph adapter for Group F menu/dialog icons. */
export function PtiloDialogGlyphIcon(props: PtiloDialogGlyphIconProps) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size, flexShrink: 0 }}
      draw={(ctx, size) => {
        const s = Math.min(size.width, size.height);
        const c = props.color();
        const lw = Math.max(1.4, s * 0.1);
        ctx.strokeStyle = c;
        ctx.fillStyle = c;
        ctx.lineWidth = lw;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        switch (props.name) {
          case "check_rounded": {
            ctx.beginPath();
            ctx.moveTo(s * 0.2, s * 0.52);
            ctx.lineTo(s * 0.42, s * 0.74);
            ctx.lineTo(s * 0.82, s * 0.28);
            ctx.stroke();
            break;
          }
          case "star_rounded":
          case "star_outline_rounded": {
            const cx = s * 0.5;
            const cy = s * 0.52;
            const outer = s * 0.38;
            const inner = s * 0.17;
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
              const r = i % 2 === 0 ? outer : inner;
              const angle = -Math.PI / 2 + (i * Math.PI) / 5;
              const x = cx + Math.cos(angle) * r;
              const y = cy + Math.sin(angle) * r;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            if (props.name === "star_rounded") ctx.fill();
            else ctx.stroke();
            break;
          }
          case "block_rounded": {
            ctx.beginPath();
            ctx.arc(s * 0.5, s * 0.5, s * 0.34, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(s * 0.27, s * 0.27);
            ctx.lineTo(s * 0.73, s * 0.73);
            ctx.stroke();
            break;
          }
          case "search_rounded": {
            ctx.beginPath();
            ctx.arc(s * 0.44, s * 0.44, s * 0.26, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(s * 0.63, s * 0.63);
            ctx.lineTo(s * 0.82, s * 0.82);
            ctx.stroke();
            break;
          }
          case "content_copy_rounded": {
            ctx.strokeRect(s * 0.32, s * 0.28, s * 0.44, s * 0.52);
            ctx.beginPath();
            ctx.moveTo(s * 0.22, s * 0.68);
            ctx.lineTo(s * 0.22, s * 0.2);
            ctx.lineTo(s * 0.62, s * 0.2);
            ctx.stroke();
            break;
          }
          case "delete_outline_rounded": {
            ctx.beginPath();
            ctx.moveTo(s * 0.22, s * 0.3);
            ctx.lineTo(s * 0.78, s * 0.3);
            ctx.moveTo(s * 0.38, s * 0.2);
            ctx.lineTo(s * 0.62, s * 0.2);
            ctx.stroke();
            ctx.strokeRect(s * 0.28, s * 0.3, s * 0.44, s * 0.5);
            break;
          }
          case "close_rounded": {
            ctx.beginPath();
            ctx.moveTo(s * 0.26, s * 0.26);
            ctx.lineTo(s * 0.74, s * 0.74);
            ctx.moveTo(s * 0.74, s * 0.26);
            ctx.lineTo(s * 0.26, s * 0.74);
            ctx.stroke();
            break;
          }
          case "check_box_rounded": {
            ctx.strokeRect(s * 0.2, s * 0.2, s * 0.6, s * 0.6);
            ctx.beginPath();
            ctx.moveTo(s * 0.3, s * 0.52);
            ctx.lineTo(s * 0.44, s * 0.66);
            ctx.lineTo(s * 0.72, s * 0.36);
            ctx.stroke();
            break;
          }
          case "check_box_outline_blank_rounded": {
            ctx.strokeRect(s * 0.2, s * 0.2, s * 0.6, s * 0.6);
            break;
          }
          case "translate_rounded":
          case "link_rounded":
          case "check_circle_outline_rounded":
          default: {
            ctx.beginPath();
            ctx.arc(s * 0.5, s * 0.5, s * 0.32, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(s * 0.34, s * 0.5);
            ctx.lineTo(s * 0.66, s * 0.5);
            ctx.stroke();
            break;
          }
        }
      }}
    />
  );
}

export interface PtiloTagActionMenuRowProps {
  readonly item: PtiloTagActionMenuItemSpec;
  readonly scheme: () => VenireDetailScheme;
  readonly disabled?: () => boolean;
  /** When true (default), rapid double-tap invokes `onSelect` only once per open session. */
  readonly singleFire?: boolean;
  readonly resetToken?: () => number;
  readonly onSelect?: (item: PtiloTagActionMenuItemSpec) => void;
  readonly onRestoreFocus?: () => void;
}

/**
 * 1:1 port of `_VenireMoreMenuRow` (`venire_more_menu.dart#L397-L492`).
 */
export function PtiloTagActionMenuRow(props: PtiloTagActionMenuRowProps) {
  const fired = signal(false);
  let lastToken = props.resetToken ? props.resetToken() : 0;

  const syncReset = () => {
    if (!props.resetToken) return;
    const current = props.resetToken();
    if (current !== lastToken) {
      lastToken = current;
      fired.set(false);
    }
  };

  const isDisabled = () => {
    syncReset();
    return (
      Boolean(props.item.disabled) ||
      Boolean(props.disabled?.()) ||
      !props.onSelect ||
      (props.singleFire !== false && fired())
    );
  };

  const baseColor = () =>
    props.item.danger ? props.scheme().error : props.scheme().onSurface;
  const fg = () =>
    isDisabled() ? detailHexAlpha(baseColor(), 0.3) : baseColor();
  const secondary = () =>
    isDisabled()
      ? detailHexAlpha(props.scheme().onSurfaceVariant, 0.3)
      : props.scheme().onSurfaceVariant;
  const showCheck = props.item.checked === true;

  const handlePress = () => {
    syncReset();
    if (isDisabled()) return;
    if (props.singleFire !== false) {
      if (fired()) return;
      fired.set(true);
    }
    props.onSelect?.(props.item);
    props.onRestoreFocus?.();
  };

  return (
    <View style={{ width: "100%", flexDirection: "column" }}>
      <If when={Boolean(props.item.dividerBefore)}>
        <View
          testID={`${props.item.id}_divider`}
          style={{
            height: 1,
            marginVertical: 8,
            backgroundColor: detailHexAlpha(props.scheme().outlineVariant, 0.5),
          }}
        />
      </If>
      <If when={Boolean(props.item.sectionTitle)}>
        <View style={{ paddingLeft: 12, paddingRight: 12, paddingTop: 8, paddingBottom: 2 }}>
          <Text
            class="line-clamp-1"
            style={{
              fontFamily: "PingFang SC",
              fontSize: 12,
              lineHeight: 16,
              color: props.scheme().onSurfaceVariant,
            }}
          >
            {props.item.sectionTitle ?? ""}
          </Text>
        </View>
      </If>
      <View
        role="button"
        testID={props.item.id}
        accessibilityLabel={props.item.label}
        accessibilityState={{
          disabled: isDisabled(),
          checked: props.item.checked,
        }}
        onPress={handlePress}
        style={{
          width: "100%",
          minHeight: 44,
          paddingLeft: 12,
          paddingRight: showCheck ? 8 : 12,
          paddingVertical: 12,
          borderRadius: 12,
          flexDirection: "row",
          alignItems: "center",
          columnGap: 12,
          cursor: isDisabled() ? "default" : "pointer",
        }}
        hoverStyle={
          isDisabled()
            ? {}
            : {
                backgroundColor: props.item.danger
                  ? detailHexAlpha(props.scheme().error, 0.1)
                  : detailHexAlpha(props.scheme().onSurface, 0.06),
              }
        }
        activeStyle={isDisabled() ? {} : { opacity: 0.84 }}
      >
        <If when={Boolean(props.item.icon)}>
          <PtiloDialogGlyphIcon
            name={props.item.icon ?? "translate_rounded"}
            size={20}
            color={fg}
          />
        </If>
        <View style={{ flex: 1, minWidth: 0, flexDirection: "column", rowGap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <Text
              class="line-clamp-1"
              style={{
                flexShrink: 1,
                fontFamily: "PingFang SC",
                fontSize: 14,
                lineHeight: 20,
                fontWeight: "500",
                color: fg(),
                textOverflow: "ellipsis",
              }}
            >
              {props.item.label}
            </Text>
            <If when={Boolean(props.item.detail)}>
              <Text
                class="line-clamp-1"
                style={{
                  fontFamily: "PingFang SC",
                  fontSize: 13,
                  lineHeight: 18,
                  color: secondary(),
                }}
              >
                {props.item.detail ?? ""}
              </Text>
            </If>
          </View>
          <If when={Boolean(props.item.subtitle)}>
            <Text
              class="line-clamp-2"
              style={{
                fontFamily: "PingFang SC",
                fontSize: 12,
                lineHeight: 16,
                color: secondary(),
                textOverflow: "ellipsis",
              }}
            >
              {props.item.subtitle ?? ""}
            </Text>
          </If>
        </View>
        <If when={showCheck}>
          <View testID={`${props.item.id}_check`} style={{ marginLeft: 4 }}>
            <PtiloDialogGlyphIcon name="check_rounded" size={16} color={fg} />
          </View>
        </If>
      </View>
    </View>
  );
}

export interface PtiloTagActionMenuListProps {
  readonly items: readonly PtiloTagActionMenuItemSpec[];
  readonly scheme: () => VenireDetailScheme;
  readonly resetToken?: () => number;
  readonly onSelect: (item: PtiloTagActionMenuItemSpec) => void;
  readonly onRestoreFocus?: () => void;
  readonly testID?: string;
}

/** Independent floating menu card container (`_VenireMoreMenuSurface`, radius 20, inset 8). */
export function PtiloTagActionMenuList(props: PtiloTagActionMenuListProps) {
  return (
    <View
      testID={props.testID ?? "ptilo_tag_action_menu_list"}
      style={{
        minWidth: 180,
        maxWidth: 280,
        padding: 8,
        borderRadius: 20,
        backgroundColor: props.scheme().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: detailHexAlpha(props.scheme().outlineVariant, 0.3),
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {props.items.map((item) => (
        <PtiloTagActionMenuRow
          item={item}
          scheme={props.scheme}
          resetToken={props.resetToken}
          onSelect={props.onSelect}
          onRestoreFocus={props.onRestoreFocus}
        />
      ))}
    </View>
  );
}
