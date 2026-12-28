// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_social_feed_layout.dart
import { Each, View, type VNode } from "nsh";

export interface PtiloSocialFeedLayoutProps {
  readonly items?: readonly VNode[];
  readonly maxWidth?: number;
  readonly spacing?: number;
}

export function Tree__constrainSocialPost(
  props: { readonly maxWidth?: number; readonly child?: VNode } = {},
): VNode {
  return (
    <View style={{ width: "100%", maxWidth: props.maxWidth ?? 680, alignSelf: "center" }}>
      {props.child ?? null}
    </View>
  );
}

export function Tree__spacedList(
  props: { readonly items?: readonly VNode[]; readonly spacing?: number } = {},
): VNode {
  const items = props.items ?? [];
  return (
    <View style={{ width: "100%", rowGap: props.spacing ?? 10 }}>
      <Each items={items} key={(_, idx) => `sp-${idx}`}>
        {(child) => child}
      </Each>
    </View>
  );
}

export function Tree__MergedPair_build(
  props: { readonly left?: VNode; readonly right?: VNode; readonly spacing?: number } = {},
): VNode {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", columnGap: props.spacing ?? 10, width: "100%" }}>
      <View style={{ flex: 1, minWidth: 0 }}>{props.left ?? null}</View>
      <View style={{ flex: 1, minWidth: 0 }}>{props.right ?? null}</View>
    </View>
  );
}

export function Tree_buildPtiloSocialFeedSliver_buildMergedGroup(
  props: { readonly items?: readonly VNode[]; readonly spacing?: number } = {},
): VNode {
  const items = props.items ?? [];
  const pairs: readonly (readonly [VNode, VNode | undefined])[] = [];
  const list: (readonly [VNode, VNode | undefined])[] = [];
  for (let i = 0; i < items.length; i += 2) {
    list.push([items[i], items[i + 1]]);
  }
  const source = list.length > 0 ? list : pairs;
  return (
    <View style={{ width: "100%", rowGap: props.spacing ?? 10 }}>
      <Each items={source} key={(_, idx) => `pair-${idx}`}>
        {([left, right]) => <Tree__MergedPair_build left={left} right={right} spacing={props.spacing} />}
      </Each>
    </View>
  );
}

export function Tree_buildPtiloSocialFeedSliver_buildGroup(
  props: PtiloSocialFeedLayoutProps = {},
): VNode {
  return <Tree__spacedList items={props.items} spacing={props.spacing} />;
}

export function Tree_buildPtiloSocialFeedSliver(
  props: PtiloSocialFeedLayoutProps = {},
): VNode {
  return (
    <Tree__constrainSocialPost
      maxWidth={props.maxWidth}
      child={<Tree__spacedList items={props.items} spacing={props.spacing} />}
    />
  );
}

export function Tree_buildPtiloStandardSocialFeedSliver(
  props: PtiloSocialFeedLayoutProps = {},
): VNode {
  return <Tree_buildPtiloSocialFeedSliver {...props} />;
}
