/**
 * Independent Group F adapters for reaction rating items and score cookie seals.
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_rating_widgets.dart`
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_rating_bar.dart`
 *
 * Supports disabled state, single-commit guard, clear action, and `onRestoreFocus`
 * callback (popover host & store persistence are integrated by the coordinator).
 */

import { signal, Text, View } from "nsh";
import {
  detailHexAlpha,
  type VenireDetailScheme,
} from "../detail/detail_tokens";
import { PtiloDialogGlyphIcon } from "../dialogs/PtiloTagActionMenuRow";
import {
  formatVenireRating,
  snapVenireRating,
  type PtiloReactionSubject,
} from "./ptilo_reaction_models";

export interface PtiloScoreCookieBadgeAdapterProps {
  readonly rating: () => number | null;
  readonly scheme: () => VenireDetailScheme;
  readonly subject?: PtiloReactionSubject;
  readonly size?: number;
  readonly showUnratedPlaceholder?: boolean;
  readonly disabled?: () => boolean;
  readonly onPress?: () => void;
  readonly testID?: string;
}

/**
 * 1:1 port of `VenireScoreCookieBadge` (`venire_rating_bar.dart#L844-L905`)
 * and `PtiloScoreCookiePopoverButton` trigger (`ptilo_reaction_rating_widgets.dart#L202-L216`).
 */
export function PtiloScoreCookieBadgeAdapter(
  props: PtiloScoreCookieBadgeAdapterProps,
) {
  const size = props.size ?? 32;
  const formatted = () => formatVenireRating(props.rating());
  const isRated = () => formatted() !== null;
  const isDisabled = () => Boolean(props.disabled?.()) || !props.onPress;

  const bg = () => {
    const base = isRated()
      ? props.scheme().primaryContainer
      : props.scheme().surfaceContainerHigh;
    return isDisabled() ? detailHexAlpha(base, 0.45) : base;
  };
  const fg = () => {
    const base = isRated()
      ? props.scheme().onPrimaryContainer
      : props.scheme().onSurfaceVariant;
    return isDisabled() ? detailHexAlpha(base, 0.38) : base;
  };

  const fontSize = Math.max(8.5, Math.min(13, size * 0.36));
  const defaultTestId = props.subject
    ? `ptilo_score_cookie_${props.subject}`
    : isRated()
      ? "venire_score_cookie_badge_rated"
      : "venire_score_cookie_badge_unrated";

  return (
    <If when={isRated() || Boolean(props.showUnratedPlaceholder)}>
      <View
        role="button"
        testID={props.testID ?? defaultTestId}
        accessibilityLabel={formatted() ?? "未评分"}
        accessibilityState={{ disabled: isDisabled(), selected: isRated() }}
        onPress={() => {
          if (isDisabled()) return;
          props.onPress?.();
        }}
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.36),
          backgroundColor: bg(),
          borderWidth: isRated() ? 0 : 1.25,
          borderColor: isRated()
            ? "rgba(0, 0, 0, 0)"
            : props.scheme().outlineVariant,
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          cursor: isDisabled() ? "default" : "pointer",
        }}
        hoverStyle={isDisabled() ? {} : { opacity: 0.92 }}
        activeStyle={isDisabled() ? {} : { opacity: 0.84 }}
      >
        <If when={isRated()}>
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize,
              lineHeight: Math.round(fontSize * 1.1),
              fontWeight: "800",
              color: fg(),
              numberOfLines: 1,
            }}
          >
            {formatted() ?? ""}
          </Text>
        </If>
        <If when={!isRated()}>
          <PtiloDialogGlyphIcon
            name="star_outline_rounded"
            size={Math.max(12, Math.min(18, Math.round(size * 0.52)))}
            color={fg}
          />
        </If>
      </View>
    </If>
  );
}

export interface PtiloReactionRatingItemProps {
  readonly score: number;
  readonly selected: () => boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly disabled?: () => boolean;
  readonly singleFire?: boolean;
  readonly resetToken?: () => number;
  readonly onCommit: (score: number) => void;
  readonly onRestoreFocus?: () => void;
  readonly testID?: string;
}

/**
 * Independent discrete rating option item (`0.0`–`10.0`) used inside rating
 * popovers/sheets; supports disabled state, optional single-commit lock, and
 * focus restoration.
 */
export function PtiloReactionRatingItem(props: PtiloReactionRatingItemProps) {
  const committed = signal(false);
  let lastToken = props.resetToken ? props.resetToken() : 0;

  const syncReset = () => {
    if (!props.resetToken) return;
    const current = props.resetToken();
    if (current !== lastToken) {
      lastToken = current;
      committed.set(false);
    }
  };

  const snapped = snapVenireRating(props.score);
  const label = formatVenireRating(snapped) ?? "0.0";
  const isDisabled = () => {
    syncReset();
    return (
      Boolean(props.disabled?.()) || (Boolean(props.singleFire) && committed())
    );
  };

  const bg = () => {
    if (isDisabled()) return detailHexAlpha(props.scheme().onSurface, 0.08);
    return props.selected()
      ? props.scheme().primary
      : props.scheme().surfaceContainerHighest;
  };
  const fg = () => {
    if (isDisabled()) return detailHexAlpha(props.scheme().onSurface, 0.38);
    return props.selected()
      ? props.scheme().onPrimary
      : props.scheme().onSurfaceVariant;
  };

  const handlePress = () => {
    syncReset();
    if (isDisabled()) return;
    if (props.singleFire) {
      if (committed()) return;
      committed.set(true);
    }
    props.onCommit(snapped);
    props.onRestoreFocus?.();
  };

  return (
    <View
      role="button"
      testID={props.testID ?? `ptilo_rating_item_${label.replace(".", "_")}`}
      accessibilityLabel={`评分 ${label}`}
      accessibilityState={{
        selected: props.selected(),
        disabled: isDisabled(),
      }}
      onPress={handlePress}
      style={{
        minWidth: 44,
        height: 32,
        paddingHorizontal: 10,
        borderRadius: 999,
        backgroundColor: bg(),
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        cursor: isDisabled() ? "default" : "pointer",
      }}
      hoverStyle={isDisabled() ? {} : { opacity: 0.92 }}
      activeStyle={isDisabled() ? {} : { opacity: 0.84 }}
    >
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 13,
          lineHeight: 16,
          fontWeight: "700",
          color: fg(),
          numberOfLines: 1,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export interface PtiloReactionRatingColumnAdapterProps {
  readonly rating: () => number | null;
  readonly scheme: () => VenireDetailScheme;
  readonly subject?: PtiloReactionSubject;
  readonly disabled?: () => boolean;
  readonly showClearSlot?: boolean;
  readonly onCommit: (score: number) => void;
  readonly onClear?: () => void;
  readonly onRestoreFocus?: () => void;
  readonly testID?: string;
}

/**
 * 1:1 adapter for `VenireVerticalRatingColumn` inside `PtiloScoreCookiePopoverButton`
 * (`width: 46`, `height: 162`, `clearSize: 38`, `clearGap: 8`).
 * Exposes step +0.5 / -0.5 controls and destructive Clear button for deterministic
 * headless verification without depending on modal overlay hosting.
 */
export function PtiloReactionRatingColumnAdapter(
  props: PtiloReactionRatingColumnAdapterProps,
) {
  const isDisabled = () => Boolean(props.disabled?.());
  const formatted = () => formatVenireRating(props.rating());
  const fraction = () =>
    Math.max(0, Math.min(1, (props.rating() ?? 0) / 10));
  const fillHeight = () => Math.round(162 * fraction());
  const hasClear = () =>
    props.showClearSlot !== false &&
    Boolean(props.onClear) &&
    props.rating() !== null;

  const adjustBy = (delta: number) => {
    if (isDisabled()) return;
    const next = snapVenireRating((props.rating() ?? 0) + delta);
    props.onCommit(next);
  };

  return (
    <View
      testID={
        props.testID ??
        (props.subject
          ? `ptilo_score_popover_${props.subject}`
          : "venire_vertical_rating_bar")
      }
      style={{
        paddingHorizontal: 10,
        paddingVertical: 12,
        borderRadius: 20,
        backgroundColor: props.scheme().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: detailHexAlpha(props.scheme().outlineVariant, 0.35),
        flexDirection: "column",
        alignItems: "center",
        rowGap: 8,
      }}
    >
      {/* +0.5 step button */}
      <View
        role="button"
        testID="ptilo_rating_step_up"
        accessibilityLabel="提高评分"
        accessibilityState={{ disabled: isDisabled() }}
        onPress={() => adjustBy(0.5)}
        style={{
          width: 46,
          height: 24,
          borderRadius: 12,
          backgroundColor: isDisabled()
            ? detailHexAlpha(props.scheme().onSurface, 0.08)
            : props.scheme().surfaceContainerHighest,
          alignItems: "center",
          justifyContent: "center",
          cursor: isDisabled() ? "default" : "pointer",
        }}
      >
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 13,
            lineHeight: 16,
            fontWeight: "700",
            color: isDisabled()
              ? detailHexAlpha(props.scheme().onSurface, 0.38)
              : props.scheme().onSurface,
          }}
        >
          {"+"}
        </Text>
      </View>

      {/* Vertical capsule track (46x162) */}
      <View
        testID="venire_vertical_rating_track"
        style={{
          width: 46,
          height: 162,
          borderRadius: 23,
          backgroundColor: props.scheme().surfaceContainerHighest,
          overflow: "hidden",
          flexDirection: "column",
          justifyContent: "flex-end",
          alignItems: "center",
        }}
      >
        <View
          style={{
            position: "absolute",
            top: 10,
            left: 0,
            right: 0,
            alignItems: "center",
          }}
        >
          <Text
            testID="ptilo_rating_value_label"
            style={{
              fontFamily: "PingFang SC",
              fontSize: 15,
              lineHeight: 20,
              fontWeight: "700",
              color:
                fraction() > 0.78
                  ? props.scheme().onPrimary
                  : props.scheme().onSurfaceVariant,
            }}
          >
            {formatted() ?? "未评"}
          </Text>
        </View>
        <View
          style={{
            width: 46,
            height: fillHeight(),
            borderRadius: 23,
            backgroundColor: isDisabled()
              ? detailHexAlpha(props.scheme().primary, 0.38)
              : props.scheme().primary,
          }}
        />
      </View>

      {/* -0.5 step button */}
      <View
        role="button"
        testID="ptilo_rating_step_down"
        accessibilityLabel="降低评分"
        accessibilityState={{ disabled: isDisabled() }}
        onPress={() => adjustBy(-0.5)}
        style={{
          width: 46,
          height: 24,
          borderRadius: 12,
          backgroundColor: isDisabled()
            ? detailHexAlpha(props.scheme().onSurface, 0.08)
            : props.scheme().surfaceContainerHighest,
          alignItems: "center",
          justifyContent: "center",
          cursor: isDisabled() ? "default" : "pointer",
        }}
      >
        <Text
          style={{
            fontFamily: "PingFang SC",
            fontSize: 13,
            lineHeight: 16,
            fontWeight: "700",
            color: isDisabled()
              ? detailHexAlpha(props.scheme().onSurface, 0.38)
              : props.scheme().onSurface,
          }}
        >
          {"−"}
        </Text>
      </View>

      {/* Destructive clear badge (38x38) */}
      <If when={hasClear()}>
        <View
          role="button"
          testID="venire_rating_clear_badge"
          accessibilityLabel="清除评分"
          accessibilityState={{ disabled: isDisabled() }}
          onPress={() => {
            if (isDisabled()) return;
            props.onClear?.();
            props.onRestoreFocus?.();
          }}
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            backgroundColor: isDisabled()
              ? detailHexAlpha(props.scheme().onSurface, 0.08)
              : props.scheme().errorContainer,
            alignItems: "center",
            justifyContent: "center",
            cursor: isDisabled() ? "default" : "pointer",
          }}
          hoverStyle={
            isDisabled() ? {} : { backgroundColor: props.scheme().error }
          }
          activeStyle={isDisabled() ? {} : { opacity: 0.84 }}
        >
          <PtiloDialogGlyphIcon
            name="delete_outline_rounded"
            size={18}
            color={() =>
              isDisabled()
                ? detailHexAlpha(props.scheme().onSurface, 0.38)
                : props.scheme().onErrorContainer
            }
          />
        </View>
      </If>
    </View>
  );
}
