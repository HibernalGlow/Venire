/**
 * Atomic 1:1 port of `PtiloSearchTypeSwitcher` & `PtiloSearchModeTabs`
 * (`ptilo_search_type_controls.dart`).
 */

import { Text, View } from "nsh";
import { PtiloSearchGlyph, type PtiloSearchGlyphName } from "./PtiloSearchGlyph";
import { PTILO_SEARCH_MOTION } from "./PtiloSearchMotion";

export type PtiloSearchTypeId =
  | "smart"
  | "keyword"
  | "illustId"
  | "artistId"
  | "novelId"
  | "url";

export interface PtiloSearchTypeMeta {
  readonly id: PtiloSearchTypeId;
  readonly label: string;
  readonly icon: PtiloSearchGlyphName;
}

export const PTILO_SEARCH_TYPES: readonly PtiloSearchTypeMeta[] = [
  { id: "smart", label: "智能", icon: "sparkle" },
  { id: "keyword", label: "关键词", icon: "search" },
  { id: "illustId", label: "插画ID", icon: "palette" },
  { id: "artistId", label: "画师ID", icon: "person" },
  { id: "novelId", label: "小说ID", icon: "book" },
  { id: "url", label: "网址", icon: "arrowRight" },
];

export function PtiloSearchTypeSwitcher(props: {
  selectedType: () => PtiloSearchTypeId;
  onPress?: () => void;
  compact?: boolean;
  isDark: () => boolean;
  testID?: string;
}) {
  const meta = () =>
    PTILO_SEARCH_TYPES.find((t) => t.id === props.selectedType()) ??
    PTILO_SEARCH_TYPES[0];
  const primary = () => (props.isDark() ? "#A8C7FA" : "#1A73E8");
  const surfaceBright = () => (props.isDark() ? "#252932" : "#F1F3F6");
  const onSurface = () => (props.isDark() ? "#E3E6EC" : "#181A1F");
  const onSurfaceVariant = () => (props.isDark() ? "#9A9EA6" : "#5B606B");

  return (
    <View
      role="button"
      testID={props.testID ?? "ptilo-search-type-switcher"}
      onPress={() => props.onPress?.()}
      style={{
        height: props.compact ? 28 : 32,
        paddingLeft: 8,
        paddingRight: 6,
        borderRadius: 999,
        backgroundColor: surfaceBright(),
        flexDirection: "row",
        alignItems: "center",
        cursor: "pointer",
      }}
    >
      <PtiloSearchGlyph
        name={meta().icon}
        size={props.compact ? 14 : 15}
        color={primary}
      />
      <View style={{ width: 4 }} />
      <Text
        style={{
          fontSize: 12,
          fontWeight: "600",
          lineHeight: 15,
          color: onSurface(),
        }}
      >
        {meta().label}
      </Text>
      <View style={{ width: 2 }} />
      <PtiloSearchGlyph
        name="chevronDown"
        size={13}
        color={onSurfaceVariant}
      />
    </View>
  );
}

export interface PtiloSearchModeOption {
  readonly value: number;
  readonly label: string;
  readonly icon: PtiloSearchGlyphName;
}

export const PTILO_SEARCH_MODES: readonly PtiloSearchModeOption[] = [
  { value: 0, label: "作品", icon: "palette" },
  { value: 1, label: "画师", icon: "person" },
  { value: 2, label: "小说", icon: "book" },
];

export function PtiloSearchModeTabs(props: {
  selectedMode: () => number;
  onSelectMode: (mode: number) => void;
  compact?: boolean;
  isDark: () => boolean;
  testID?: string;
}) {
  const trackBg = () => (props.isDark() ? "#1C1F26" : "#ECEFF4");
  const activeBg = () => (props.isDark() ? "#1E3A5F" : "#D3E3FD");
  const activeFg = () => (props.isDark() ? "#D3E3FD" : "#041E49");
  const idleFg = () => (props.isDark() ? "#B4B9C4" : "#444955");
  const h = props.compact ? 32 : 36;

  return (
    <View
      testID={props.testID ?? "ptilo-search-mode-tabs"}
      style={{
        height: h,
        padding: 3,
        borderRadius: 999,
        backgroundColor: trackBg(),
        flexDirection: "row",
        alignItems: "center",
        columnGap: 2,
      }}
    >
      {PTILO_SEARCH_MODES.map((opt) => {
        const isSelected = () => props.selectedMode() === opt.value;
        return (
          <View
            role="button"
            testID={`ptilo-search-mode-${opt.value}`}
            onPress={() => props.onSelectMode(opt.value)}
            style={{
              flex: 1,
              height: h - 6,
              borderRadius: 999,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              columnGap: 5,
              backgroundColor: isSelected() ? activeBg() : "transparent",
              cursor: "pointer",
              transitionProperty: "background-color",
              transitionTimingFunction: PTILO_SEARCH_MOTION.fastSpatial.curve,
            }}
          >
            {!props.compact ? (
              <PtiloSearchGlyph
                name={opt.icon}
                size={15}
                color={() => (isSelected() ? activeFg() : idleFg())}
              />
            ) : null}
            <Text
              style={{
                fontSize: 12.5,
                fontWeight: isSelected() ? "700" : "500",
                lineHeight: 16,
                color: isSelected() ? activeFg() : idleFg(),
              }}
            >
              {opt.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
