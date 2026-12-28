/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_detail_scaffold.dart`.
 *
 * Unified settings detail scroll scaffold with live-stage header, reading/wide
 * column layout helpers, and section bucket containers.
 */

import { ScrollView, Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloScaffoldSectionBucket {
  readonly id: string;
  readonly title: string;
  readonly icon?: string;
  readonly items: readonly JSX.Element[];
}

export interface PtiloSettingsDetailScaffoldProps {
  readonly scope?: Scope;
  readonly header?: JSX.Element;
  readonly stage?: JSX.Element;
  readonly buckets?: readonly PtiloScaffoldSectionBucket[];
  readonly maxReadingWidth?: number;
  readonly horizontalPadding?: number;
  readonly itemSpacing?: number;
  readonly testID?: string;
}

export function Tree__PtiloSettingsDetailScrollScaffoldState__wrapChild(props: {
  readonly scope?: Scope;
  readonly title?: string;
  readonly icon?: string;
  readonly children?: JSX.Element;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  if (!props.title) {
    return <View>{props.children ?? null}</View>;
  }
  return (
    <View style={{ rowGap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {props.icon ? (
          <SettingsGlyph name={props.icon} size={15} color={theme().colors.primary} />
        ) : null}
        <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title}
        </Text>
      </View>
      {props.children ?? null}
    </View>
  );
}

export function Tree__PtiloSettingsDetailScrollScaffoldState__layoutChild(props: {
  readonly scope?: Scope;
  readonly maxWidth?: number;
  readonly wide?: boolean;
  readonly children?: JSX.Element;
} = {}): JSX.Element {
  return (
    <View
      style={{
        width: "100%",
        maxWidth: props.wide ? undefined : (props.maxWidth ?? 960),
        alignSelf: "center",
      }}
    >
      <Tree__PtiloSettingsDetailScrollScaffoldState__wrapChild>
        {props.children}
      </Tree__PtiloSettingsDetailScrollScaffoldState__wrapChild>
    </View>
  );
}

export function Tree__PtiloSettingsDetailScrollScaffoldState__buildBucketColumn(props: {
  readonly scope?: Scope;
  readonly bucket?: PtiloScaffoldSectionBucket;
  readonly itemSpacing?: number;
  readonly maxWidth?: number;
} = {}): JSX.Element {
  const bucket = props.bucket;
  const gap = props.itemSpacing ?? 8;
  return (
    <View style={{ flexDirection: "column", alignItems: "stretch", rowGap: gap }}>
      {bucket ? (
        <Tree__PtiloSettingsDetailScrollScaffoldState__layoutChild maxWidth={props.maxWidth}>
          <Tree__PtiloSettingsDetailScrollScaffoldState__wrapChild
            title={bucket.title}
            icon={bucket.icon}
          >
            <View style={{ rowGap: gap }}>{bucket.items}</View>
          </Tree__PtiloSettingsDetailScrollScaffoldState__wrapChild>
        </Tree__PtiloSettingsDetailScrollScaffoldState__layoutChild>
      ) : null}
    </View>
  );
}

export function Tree__PtiloSettingsDetailScrollScaffoldState_build(
  props: PtiloSettingsDetailScaffoldProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const padH = props.horizontalPadding ?? 20;
  const gap = props.itemSpacing ?? 10;
  const buckets = props.buckets ?? [];

  return (
    <ScrollView
      testID={props.testID ?? "ptilo_settings_detail_scaffold"}
      style={{
        flex: 1,
        backgroundColor: theme().colors.surfaceContainerLow,
      }}
    >
      <View
        style={{
          paddingHorizontal: padH,
          paddingTop: 16,
          paddingBottom: 64,
          rowGap: gap,
        }}
      >
        {props.header ? (
          <Tree__PtiloSettingsDetailScrollScaffoldState__layoutChild
            wide
            maxWidth={props.maxReadingWidth}
          >
            {props.header}
          </Tree__PtiloSettingsDetailScrollScaffoldState__layoutChild>
        ) : null}
        {props.stage ? (
          <Tree__PtiloSettingsDetailScrollScaffoldState__layoutChild
            wide
            maxWidth={props.maxReadingWidth}
          >
            {props.stage}
          </Tree__PtiloSettingsDetailScrollScaffoldState__layoutChild>
        ) : null}
        {buckets.map((bucket) => (
          <Tree__PtiloSettingsDetailScrollScaffoldState__buildBucketColumn
            bucket={bucket}
            itemSpacing={gap}
            maxWidth={props.maxReadingWidth}
          />
        ))}
      </View>
    </ScrollView>
  );
}
