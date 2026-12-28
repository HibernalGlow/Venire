// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_tag_auto_pack.dart

import { Each, Show, Text, View } from "nsh";
import { Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";

export interface PtiloDashedDividerProps {
  readonly axis?: "horizontal" | "vertical";
  readonly strokeWidth?: number;
  readonly extent?: number;
}

export function PtiloDashedDivider(props: PtiloDashedDividerProps) {
  const theme = useVenireExpressiveTheme();
  const isHorizontal = (props.axis ?? "horizontal") === "horizontal";
  const stroke = props.strokeWidth ?? 1.4;

  return (
    <View
      style={() => ({
        width: isHorizontal ? props.extent : stroke,
        height: isHorizontal ? stroke : (props.extent ?? 20),
        backgroundColor: theme().scheme.outlineVariant,
        opacity: 0.72,
        borderRadius: 999,
      })}
    />
  );
}

export interface TagAutoPackSection {
  readonly token: string;
  readonly headerLabel: string;
  readonly count: number;
  readonly labels: readonly string[];
}

export interface TagAutoPackProps {
  readonly sections?: readonly TagAutoPackSection[];
  readonly section?: TagAutoPackSection;
  readonly columns?: readonly (readonly TagAutoPackSection[])[];
  readonly onTapTag?: (tag: string, sectionToken: string) => void;
}

export function TagAutoPackSectionBlock(props: {
  readonly section?: TagAutoPackSection;
  readonly onTapTag?: (tag: string, sectionToken: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const section = props.section;
  if (!section) return null;

  return (
    <View style={{ flexDirection: "column", gap: 5 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Text style={() => ({ fontSize: 11, fontWeight: "700", color: theme().scheme.onSurfaceVariant })}>
          {section.headerLabel}
        </Text>
        <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
          {String(section.count)}
        </Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Each of={section.labels} key={(label, idx) => `${section.token}_${label}_${idx}`}>
          {(label) => (
            <Chip
              variant="assist"
              label={label}
              onPress={() => props.onTapTag?.(label, section.token)}
            />
          )}
        </Each>
      </View>
    </View>
  );
}

export function TagAutoPackColumnContent(props: {
  readonly items?: readonly TagAutoPackSection[];
  readonly onTapTag?: (tag: string, sectionToken: string) => void;
}) {
  const items = props.items ?? [];
  return (
    <View style={{ flex: 1, flexDirection: "column", gap: 6 }}>
      <Each of={items} key={(sec, idx) => `${sec.token}_${idx}`}>
        {(sec, idx) => (
          <View style={{ flexDirection: "column", gap: 6 }}>
            <Show when={() => idx > 0}>
              <PtiloDashedDivider axis="horizontal" />
            </Show>
            <TagAutoPackSectionBlock section={sec} onTapTag={props.onTapTag} />
          </View>
        )}
      </Each>
    </View>
  );
}

export function PtiloDetailTagCategoryAutoPack(props: TagAutoPackProps) {
  const sections = props.sections ?? [];
  if (sections.length === 0) return null;

  return (
    <View style={{ flexDirection: "column", gap: 10 }}>
      <Each of={sections} key={(sec, idx) => `${sec.token}_${idx}`}>
        {(sec, idx) => (
          <View style={{ flexDirection: "column", gap: 8 }}>
            <Show when={() => idx > 0}>
              <PtiloDashedDivider axis="horizontal" />
            </Show>
            <TagAutoPackSectionBlock section={sec} onTapTag={props.onTapTag} />
          </View>
        )}
      </Each>
    </View>
  );
}

export function Tree_PtiloDashedDivider_build(props: PtiloDashedDividerProps) {
  return <PtiloDashedDivider {...props} />;
}

export function Tree_PtiloDetailTagCategoryAutoPack__buildSectionBlock(props: TagAutoPackProps) {
  return <TagAutoPackSectionBlock section={props.section} onTapTag={props.onTapTag} />;
}

export function Tree_PtiloDetailTagCategoryAutoPack__buildColumnContent(props: TagAutoPackProps) {
  return (
    <TagAutoPackColumnContent
      items={props.columns?.[0] ?? props.sections}
      onTapTag={props.onTapTag}
    />
  );
}

export function Tree_PtiloDetailTagCategoryAutoPack_build(props: TagAutoPackProps) {
  return <PtiloDetailTagCategoryAutoPack {...props} />;
}
