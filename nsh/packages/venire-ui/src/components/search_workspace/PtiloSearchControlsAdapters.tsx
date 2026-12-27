/**
 * Independent Lane D adapters for search controls:
 * - `PtiloSmartSuggestionCapsule` (`ptilo_search_type_controls.dart:83-130`)
 * - `PtiloSearchModeTabs` (`ptilo_search_type_controls.dart:133-190`)
 * - `PtiloSearchWarningsBanner` (`ptilo_search_scope_controls.dart:203-236`)
 */

import { Canvas, Text, View } from "nsh";
import { detailHexAlpha, type VenireDetailScheme } from "../detail/detail_tokens";
import { VENIRE_DESKTOP_FEEL } from "../../tokens/venire_theme";
import {
  drawSearchGlyph,
  type SearchGlyphName,
  type VenireSearchPalette,
} from "./search_tokens";
import type {
  PtiloSearchModeIndex,
  PtiloSearchSmartSuggestion,
} from "./PtiloSearchSmartRouter";

export interface PtiloSmartSuggestionCapsuleProps {
  readonly testID?: string;
  readonly suggestion: PtiloSearchSmartSuggestion;
  readonly palette: () => VenireSearchPalette;
  readonly onTap: (suggestion: PtiloSearchSmartSuggestion) => void;
}

/** 1:1 port of `_SmartSuggestionCapsule` (`ptilo_search_type_controls.dart:83-130`). */
export function PtiloSmartSuggestionCapsule(
  props: PtiloSmartSuggestionCapsuleProps,
) {
  return (
    <View
      role="button"
      testID={
        props.testID ??
        `ptilo_smart_suggestion_${props.suggestion.kind}_${props.suggestion.value}`
      }
      accessibilityLabel={props.suggestion.label}
      onPress={() => props.onTap(props.suggestion)}
      style={{
        height: 32,
        paddingLeft: 10,
        paddingRight: 12,
        borderRadius: 999,
        overflow: "hidden",
        backgroundColor: props.palette().secondaryContainer,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
        cursor: "pointer",
      }}
      hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
      activeStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.pressAlpha }}
    >
      <Canvas
        style={{ width: 15, height: 15 }}
        draw={(cx, sz) => {
          drawSearchGlyph(
            cx,
            props.suggestion.glyph,
            sz.width * 0.5,
            sz.height * 0.5,
            15,
            props.palette().onSecondaryContainer,
          );
        }}
      />
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 12,
          lineHeight: 16,
          fontWeight: "500",
          color: props.palette().onSecondaryContainer,
        }}
      >
        {props.suggestion.label}
      </Text>
    </View>
  );
}

export interface PtiloSearchModeTabsProps {
  readonly testID?: string;
  readonly selectedMode: () => PtiloSearchModeIndex;
  readonly onSelectMode: (mode: PtiloSearchModeIndex) => void;
  readonly scheme: () => VenireDetailScheme;
  readonly compact?: boolean;
  readonly worksLabel?: string;
  readonly artistLabel?: string;
  readonly novelLabel?: string;
}

const MODE_ITEMS: readonly {
  readonly mode: PtiloSearchModeIndex;
  readonly glyph: SearchGlyphName;
  readonly defaultLabel: string;
}[] = [
  { mode: 0, glyph: "palette", defaultLabel: "作品" },
  { mode: 1, glyph: "person", defaultLabel: "画师" },
  { mode: 2, glyph: "book", defaultLabel: "小说" },
];

/** 1:1 port of `PtiloSearchModeTabs` (`ptilo_search_type_controls.dart:133-190`). */
export function PtiloSearchModeTabs(props: PtiloSearchModeTabsProps) {
  const labelFor = (mode: PtiloSearchModeIndex, fallback: string) => {
    if (mode === 0) return props.worksLabel ?? fallback;
    if (mode === 1) return props.artistLabel ?? fallback;
    return props.novelLabel ?? fallback;
  };

  return (
    <View
      testID={props.testID ?? "ptilo_search_mode_tabs"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
      }}
    >
      {MODE_ITEMS.map((item) => {
        const selected = () => props.selectedMode() === item.mode;
        const label = labelFor(item.mode, item.defaultLabel);
        return (
          <View
            role="button"
            testID={`ptilo_search_mode_tab_${item.mode}`}
            accessibilityLabel={label}
            accessibilityState={{ selected: selected() }}
            onPress={() => props.onSelectMode(item.mode)}
            style={{
              height: props.compact ? 30 : 34,
              paddingHorizontal: props.compact ? 12 : 14,
              borderRadius: selected() ? 999 : 12,
              backgroundColor: selected()
                ? props.scheme().secondaryContainer
                : props.scheme().surfaceContainerHigh,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 6,
              cursor: "pointer",
            }}
            hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
            activeStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.pressAlpha }}
          >
            <If when={!props.compact}>
              <Canvas
                style={{ width: 15, height: 15 }}
                draw={(cx, sz) => {
                  drawSearchGlyph(
                    cx,
                    item.glyph,
                    sz.width * 0.5,
                    sz.height * 0.5,
                    15,
                    selected()
                      ? props.scheme().onSecondaryContainer
                      : props.scheme().onSurfaceVariant,
                  );
                }}
              />
            </If>
            <Text
              style={{
                fontFamily: "PingFang SC",
                fontSize: 13,
                lineHeight: 18,
                fontWeight: selected() ? "700" : "500",
                color: selected()
                  ? props.scheme().onSecondaryContainer
                  : props.scheme().onSurfaceVariant,
              }}
            >
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export interface PtiloSearchWarningsBannerProps {
  readonly testID?: string;
  readonly warnings: () => readonly string[];
  readonly scheme: () => VenireDetailScheme;
}

/**
 * 1:1 port of `PtiloSearchWarningsBanner` (`ptilo_search_scope_controls.dart:203-236`).
 * Renders nothing when empty; caps visible items at 3 lines.
 */
export function PtiloSearchWarningsBanner(props: PtiloSearchWarningsBannerProps) {
  const visibleWarnings = () => props.warnings().slice(0, 3);
  return (
    <If when={visibleWarnings().length > 0}>
      <View
        testID={props.testID ?? "ptilo_search_warnings_banner"}
        style={{
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 8,
          rowGap: 2,
          backgroundColor: detailHexAlpha(props.scheme().secondaryContainer, 0.72),
        }}
      >
        <Each
          of={visibleWarnings().map((text, idx) => ({ text, idx }))}
          key={(item) => `${item.idx}:${item.text}`}
        >
          {(item) => (
            <Text
              testID={`ptilo_search_warning_item_${item().idx}`}
              style={{
                fontFamily: "PingFang SC",
                fontSize: 12,
                lineHeight: 16,
                numberOfLines: 2,
                textOverflow: "ellipsis",
                color: props.scheme().onSecondaryContainer,
              }}
            >
              {item().text}
            </Text>
          )}
        </Each>
      </View>
    </If>
  );
}
