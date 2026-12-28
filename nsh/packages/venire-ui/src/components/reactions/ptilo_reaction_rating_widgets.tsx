/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_rating_widgets.dart`.
 *
 * Score cookie button and interactive 0.0–10.0 rating popover backed by
 * `nsh-m3` controls and `useVenireExpressiveTheme()` semantic colors.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { formatVenireRating, snapVenireRating } from "./ptilo_reaction_models";

export interface PtiloScorePopoverProps {
  readonly rating: number | null;
  readonly open: boolean;
  readonly onChangeRating: (rating: number | null) => void;
  readonly onClose: () => void;
  readonly title?: string;
  readonly clearLabel?: string;
  readonly step?: number;
  readonly testID?: string;
}

export interface PtiloScoreCookieButtonProps {
  readonly rating: number | null;
  readonly onChangeRating: (rating: number | null) => void;
  readonly accessibilityLabel?: string;
  readonly disabled?: boolean;
  readonly initialOpen?: boolean;
  readonly testID?: string;
}

const PRESET_SCORES = [5, 6, 7, 8, 8.5, 9, 9.5, 10] as const;

/** Inline score popover content matching `_PtiloScoreCookiePopoverButtonState._openPopover`. */
export function Tree__PtiloScoreCookiePopoverButtonState__openPopover(
  props: PtiloScorePopoverProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (!props.open) return null;

  const step = () => (Number.isFinite(props.step ?? 0.5) && (props.step ?? 0.5) > 0 ? (props.step ?? 0.5) : 0.5);
  const currentText = () => formatVenireRating(props.rating) ?? "未评分";

  const adjust = (delta: number) => {
    const base = props.rating ?? 7.0;
    props.onChangeRating(snapVenireRating(base + delta));
  };

  return (
    <View
      testID={props.testID ?? "ptilo_score_cookie_popover"}
      accessibilityLabel={props.title ?? "作品评分"}
      style={{
        padding: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
        minWidth: 220,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 12 }}>
        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: theme().colors.onSurface,
          }}
        >
          {props.title ?? "评分"}
        </Text>
        <Text
          style={{
            fontSize: 15,
            fontWeight: "700",
            color: theme().colors.primary,
          }}
        >
          {currentText()}
        </Text>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="降低评分"
          onPress={() => adjust(-step())}
        >
          {`-${step()}`}
        </Button>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="提高评分"
          onPress={() => adjust(step())}
        >
          {`+${step()}`}
        </Button>
        {props.rating != null ? (
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel={props.clearLabel ?? "清除评分"}
            onPress={() => {
              props.onChangeRating(null);
              props.onClose();
            }}
          >
            {props.clearLabel ?? "清除"}
          </Button>
        ) : null}
      </View>

      <Divider />

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {PRESET_SCORES.map((score) => {
          const isActive = () =>
            props.rating != null && Math.abs(props.rating - score) < 0.05;
          const label = formatVenireRating(score) ?? `${score}`;
          return (
            <Button
              variant={isActive() ? "filled" : "outlined"}
              size="extraSmall"
              shape="round"
              accessibilityLabel={`评分 ${label}`}
              onPress={() => {
                props.onChangeRating(score);
                props.onClose();
              }}
            >
              {label}
            </Button>
          );
        })}
      </View>

      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="关闭评分面板"
          onPress={props.onClose}
        >
          完成
        </Button>
      </View>
    </View>
  );
}

/** Tactile score cookie button that toggles the rating popover. */
export function Tree__PtiloScoreCookiePopoverButtonState_build(
  props: PtiloScoreCookieButtonProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const [popoverOpen, setPopoverOpen] = signal(Boolean(props.initialOpen));
  const formatted = () => formatVenireRating(props.rating);
  const disabled = () => Boolean(props.disabled);

  return (
    <View
      testID={props.testID ?? "ptilo_score_cookie_button_wrap"}
      style={{ alignItems: "flex-start", rowGap: 6 }}
    >
      <View
        role="button"
        accessibilityLabel={
          props.accessibilityLabel ??
          (formatted() ? `评分 ${formatted()}` : "添加评分")
        }
        accessibilityState={{ disabled: disabled(), expanded: popoverOpen() }}
        onPress={() => {
          if (disabled()) return;
          setPopoverOpen(!popoverOpen());
        }}
        style={{
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: formatted()
            ? theme().colors.primary
            : theme().colors.outlineVariant,
          backgroundColor: formatted()
            ? theme().colors.primaryContainer
            : theme().colors.surfaceContainerHigh,
          flexDirection: "row",
          alignItems: "center",
          columnGap: 4,
          opacity: disabled() ? 0.45 : 1,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            lineHeight: 16,
            fontWeight: "600",
            color: formatted()
              ? theme().colors.onPrimaryContainer
              : theme().colors.onSurfaceVariant,
          }}
        >
          {formatted() ? `★ ${formatted()}` : "☆ 评分"}
        </Text>
      </View>

      <Tree__PtiloScoreCookiePopoverButtonState__openPopover
        rating={props.rating}
        open={popoverOpen()}
        onChangeRating={props.onChangeRating}
        onClose={() => setPopoverOpen(false)}
      />
    </View>
  );
}
