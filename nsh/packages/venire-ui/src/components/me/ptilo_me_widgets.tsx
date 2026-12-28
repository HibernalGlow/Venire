// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_me_widgets.dart
import { type JSX, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { MeTinyBadge, type MeTinyBadgeProps } from "./MeTinyBadge";

export { MeTinyBadge, type MeTinyBadgeProps };

export function Tree_PtiloMeWidgetCardShell_build(props: {
  readonly title?: () => string;
  readonly trailing?: JSX.Element;
  readonly children?: JSX.Element;
  readonly testID?: string;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      testID={props.testID}
      class="w-full rounded-[20px] p-[16px]"
      style={{
        backgroundColor: colors().surfaceContainer,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      {props.title ? (
        <View class="flex-row items-center justify-between gap-[8px] mb-[10px]">
          <Text class="text-[15px] font-bold truncate" style={{ color: colors().onSurface }}>
            {props.title()}
          </Text>
          {props.trailing ?? null}
        </View>
      ) : null}
      {props.children ?? null}
    </View>
  );
}

export function Tree_MeCountPill_build(props: {
  readonly count: () => number;
  readonly label?: () => string;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      class="px-[8px] py-[2px] rounded-full shrink-0"
      style={{ backgroundColor: colors().secondaryContainer }}
    >
      <Text class="text-[11px] font-semibold" style={{ color: colors().onSecondaryContainer }}>
        {props.label ? `${props.label()} ${props.count()}` : `${props.count()}`}
      </Text>
    </View>
  );
}

export function Tree_MeSelectablePill_build(props: {
  readonly label: () => string;
  readonly selected: () => boolean;
  readonly onPress?: () => void;
}) {
  return <Chip label={props.label()} selected={props.selected()} onPress={props.onPress} />;
}

export function Tree_MeMiniToggle_build(props: {
  readonly label: () => string;
  readonly value: () => boolean;
  readonly onToggle?: (next: boolean) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      role="button"
      accessibilityLabel={`${props.label()}，${props.value() ? "已开启" : "已关闭"}`}
      onPress={() => props.onToggle?.(!props.value())}
      class="px-[10px] py-[5px] rounded-full flex-row items-center gap-[6px]"
      style={{
        backgroundColor: props.value()
          ? colors().primaryContainer
          : colors().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: props.value() ? colors().primary : colors().outlineVariant,
      }}
    >
      <Text
        class="text-[12px] font-medium truncate"
        style={{
          color: props.value() ? colors().onPrimaryContainer : colors().onSurfaceVariant,
        }}
      >
        {props.label()}
      </Text>
    </View>
  );
}

export function Tree_MeTinyBadge_build(props: MeTinyBadgeProps) {
  return <MeTinyBadge {...props} />;
}

export function Tree_PtiloLibTabPill_build(props: {
  readonly label: () => string;
  readonly count?: () => number;
  readonly active: () => boolean;
  readonly onPress?: () => void;
}) {
  const text = () =>
    props.count ? `${props.label()} (${props.count()})` : props.label();
  return <Chip label={text()} selected={props.active()} onPress={props.onPress} />;
}

export function Tree_PtiloExpressiveEmptyCard_build(props: {
  readonly title: () => string;
  readonly description?: () => string;
  readonly actionLabel?: () => string;
  readonly onAction?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      class="w-full rounded-[20px] p-[20px] items-center"
      style={{
        backgroundColor: colors().surfaceContainer,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <Text class="text-[15px] font-bold" style={{ color: colors().onSurface }}>
        {props.title()}
      </Text>
      {props.description ? (
        <Text class="text-[12px] mt-[4px]" style={{ color: colors().onSurfaceVariant }}>
          {props.description()}
        </Text>
      ) : null}
      {props.actionLabel && props.onAction ? (
        <View class="mt-[12px]">
          <Button variant="tonal" size="sm" label={props.actionLabel()} onPress={props.onAction} />
        </View>
      ) : null}
    </View>
  );
}

export function Tree_PtiloMirrorControlBar_build(props: {
  readonly statusText: () => string;
  readonly actionLabel?: () => string;
  readonly onAction?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      class="w-full rounded-[14px] px-[12px] py-[8px] flex-row items-center justify-between gap-[8px]"
      style={{ backgroundColor: colors().surfaceContainerHigh }}
    >
      <Text class="flex-1 min-w-0 text-[12px] truncate" style={{ color: colors().onSurfaceVariant }}>
        {props.statusText()}
      </Text>
      {props.actionLabel && props.onAction ? (
        <Button variant="text" size="sm" label={props.actionLabel()} onPress={props.onAction} />
      ) : null}
    </View>
  );
}

export function Tree_PtiloStatsMetricTile_build(props: {
  readonly label: () => string;
  readonly value: () => string;
  readonly caption?: () => string;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      class="flex-1 rounded-[16px] p-[12px]"
      style={{
        backgroundColor: colors().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <Text class="text-[11px] truncate" style={{ color: colors().onSurfaceVariant }}>
        {props.label()}
      </Text>
      <Text class="text-[20px] font-bold mt-[2px]" style={{ color: colors().onSurface }}>
        {props.value()}
      </Text>
      {props.caption ? (
        <Text class="text-[11px] mt-[2px] truncate" style={{ color: colors().onSurfaceVariant }}>
          {props.caption()}
        </Text>
      ) : null}
    </View>
  );
}

export function Tree_PtiloDownloadMetricCard_build(props: {
  readonly label: () => string;
  readonly value: () => string;
  readonly onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      role="button"
      accessibilityLabel={`${props.label()} ${props.value()}`}
      onPress={props.onPress}
      class="flex-1 rounded-[16px] p-[12px]"
      style={{
        backgroundColor: colors().surfaceContainer,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <Text class="text-[11px] truncate" style={{ color: colors().onSurfaceVariant }}>
        {props.label()}
      </Text>
      <Text class="text-[18px] font-bold mt-[2px]" style={{ color: colors().onSurface }}>
        {props.value()}
      </Text>
    </View>
  );
}
