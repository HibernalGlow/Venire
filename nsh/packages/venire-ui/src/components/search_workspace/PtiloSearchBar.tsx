/**
 * Atomic 1:1 port of `PtiloSearchBar`
 * (`vendor/ptilo/flutter/lib/features/search/ptilo_search_bar_and_controls.dart`).
 */

import { Canvas, Text, View } from "nsh";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import { PtiloSearchTypeSwitcher } from "./PtiloSearchTypeSwitcher";
import {
  drawSearchGlyph,
  PTILO_SEARCH_TYPES,
  resolveSearchPalette,
  type PtiloAutocompleteTag,
  type PtiloSearchTypeId,
  type VenireThemeMode,
} from "./search_tokens";
import { VenireEnergyHaloDecorator } from "../energy";

export interface PtiloSearchBarProps {
  readonly query: () => string;
  readonly onQueryChange?: (value: string) => void;
  readonly onClear: () => void;
  readonly onSubmit: () => void;
  readonly searchType: () => PtiloSearchTypeId;
  readonly onSelectSearchType: (id: PtiloSearchTypeId) => void;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly focused?: () => boolean;
  readonly isLoading?: () => boolean;
  readonly chips?: () => readonly string[];
  readonly onRemoveChip?: (chip: string) => void;
  readonly onSavePreset?: () => void;
  readonly isBooruSource?: () => boolean;
  readonly booruChipMode?: () => boolean;
  readonly onToggleBooruChipMode?: () => void;
  readonly compact?: boolean;
  readonly haloOpacityOverride?: () => number;
  readonly autocompleteSuggestions?: () => readonly PtiloAutocompleteTag[];
  readonly showAutocomplete?: () => boolean;
  readonly onSelectAutocomplete?: (tagName: string) => void;
  readonly onAppendAutocomplete?: (tagName: string) => void;
}

export function PtiloSearchBar(props: PtiloSearchBarProps) {
  const height = props.compact ? 46 : 48;
  const mode = () =>
    props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const palette = () => resolveSearchPalette(props.isDark(), mode());
  const isFocused = () => (props.focused ? props.focused() : true);
  const isLoading = () => (props.isLoading ? props.isLoading() : false);
  const hasQuery = () => props.query().length > 0;
  const showBooru = () => (props.isBooruSource ? props.isBooruSource() : false);
  const isChipMode = () => (props.booruChipMode ? props.booruChipMode() : true);
  const chipList = () => (props.chips ? props.chips() : []);
  const suggestions = () =>
    props.autocompleteSuggestions ? props.autocompleteSuggestions().slice(0, 8) : [];
  const draftWord = () => {
    const raw = props.query().trim();
    if (!raw) return "";
    const parts = raw.split(/\s+/);
    return parts[parts.length - 1] ?? "";
  };
  const showDropdown = () => {
    const explicit = props.showAutocomplete ? props.showAutocomplete() : true;
    return explicit && isFocused() && (draftWord().length > 0 || suggestions().length > 0) && Boolean(props.autocompleteSuggestions);
  };
  const hasExactMatch = () => {
    const w = draftWord().toLowerCase();
    if (!w) return false;
    return suggestions().some(
      (tag) =>
        tag.name.toLowerCase() === w ||
        (tag.translatedName?.toLowerCase() === w),
    );
  };
  const showDirectRow = () => draftWord().length > 0 && !hasExactMatch();

  const placeholder = () => {
    const spec =
      PTILO_SEARCH_TYPES.find((t) => t.id === props.searchType()) ??
      PTILO_SEARCH_TYPES[0];
    return spec.placeholder;
  };

  return (
    <View class="w-full" style={{ position: "relative" }}>
      <VenireEnergyHaloDecorator
        active={isFocused}
        isLoading={isLoading}
        isDark={props.isDark}
        themeMode={mode}
        barHeight={height}
        opacityOverride={props.haloOpacityOverride}
      >
        <View
          class="w-full flex-row items-center rounded-full"
          style={{
            height,
            paddingLeft: 8,
            paddingRight: 6,
            backgroundColor: palette().barBg,
            borderWidth: 1,
            borderColor: palette().barBorder,
          }}
        >
          <PtiloSearchTypeSwitcher
            selectedType={props.searchType}
            onSelectType={props.onSelectSearchType}
            isDark={props.isDark}
            themeMode={mode}
            compact={props.compact}
          />

          <View class="items-center justify-center" style={{ width: 34, height: 34 }}>
            <Canvas
              style={{ width: 18, height: 18 }}
              draw={(cx, sz) => {
                drawSearchGlyph(cx, "search", sz.width * 0.5, sz.height * 0.5, 18, palette().onSurfaceVariant);
              }}
            />
          </View>

          <View class="flex-1 flex-row items-center">
            <Text
              class="text-[14px]"
              style={{
                color: hasQuery()
                  ? palette().onSurface
                  : palette().onSurfaceVariant,
              }}
            >
              {hasQuery() ? props.query() : placeholder()}
            </Text>
          </View>

          {hasQuery() ? (
            <View
              role="button"
              onPress={props.onClear}
              class="items-center justify-center"
              style={{ width: 32, height: 32 }}
            >
              <Canvas
                style={{ width: 16, height: 16 }}
                draw={(cx, sz) => {
                  drawSearchGlyph(cx, "close", sz.width * 0.5, sz.height * 0.5, 16, palette().onSurfaceVariant);
                }}
              />
            </View>
          ) : null}

          {showBooru() && props.onToggleBooruChipMode ? (
            <View
              role="button"
              onPress={props.onToggleBooruChipMode}
              class="items-center justify-center rounded-full mr-[6px]"
              style={{
                height: 26,
                paddingLeft: 9,
                paddingRight: 9,
                backgroundColor: isChipMode()
                  ? palette().secondaryContainer
                  : palette().surfaceContainerHighest,
              }}
            >
              <Text
                class="text-[11px] font-bold"
                style={{
                  color: isChipMode()
                    ? palette().onSecondaryContainer
                    : palette().onSurface,
                }}
              >
                {isChipMode() ? "胶囊" : "语法"}
              </Text>
            </View>
          ) : null}

          <View
            role="button"
            onPress={props.onSubmit}
            class="items-center justify-center rounded-full"
            style={{
              height: 34,
              paddingLeft: 16,
              paddingRight: 16,
              backgroundColor: palette().primary,
            }}
          >
            <Text
              class="text-[13px] font-semibold"
              style={{ color: palette().onPrimary }}
            >
              {props.searchType() === "urlJump" ? "前往" : "搜索"}
            </Text>
          </View>
        </View>
      </VenireEnergyHaloDecorator>

      {showDropdown() ? (
        <View
          style={{
            position: "absolute",
            top: height + 6,
            left: 0,
            right: 0,
            zIndex: 50,
            borderRadius: 18,
            paddingTop: 4,
            paddingBottom: 4,
            backgroundColor: palette().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: props.isDark()
              ? "rgba(255,255,255,0.10)"
              : "rgba(0,0,0,0.08)",
          }}
        >
          {showDirectRow() ? (
            <View
              role="button"
              onPress={props.onSubmit}
              class="flex-row items-center"
              style={{
                paddingLeft: 14,
                paddingRight: 14,
                paddingTop: 10,
                paddingBottom: 10,
                gap: 10,
              }}
            >
              <Canvas
                style={{ width: 18, height: 18 }}
                draw={(cx, sz) => {
                  drawSearchGlyph(cx, "search", sz.width * 0.5, sz.height * 0.5, 18, palette().primary);
                }}
              />
              <Text
                class="flex-1 text-[14px] font-bold"
                style={{ color: palette().onSurface }}
              >
                {showBooru() && isChipMode()
                  ? `添加并搜索 “${draftWord()}”`
                  : `搜索 “${draftWord()}”`}
              </Text>
              <Text
                class="text-[11px] font-semibold"
                style={{ color: palette().onPrimaryContainer }}
              >
                直达
              </Text>
            </View>
          ) : null}

          {showDirectRow() && suggestions().length > 0 ? (
            <View
              style={{
                height: 1,
                backgroundColor: props.isDark()
                  ? "rgba(255,255,255,0.08)"
                  : "rgba(0,0,0,0.08)",
              }}
            />
          ) : null}

          {suggestions().map((tag, idx) => (
            <View>
              {idx > 0 ? (
                <View
                  style={{
                    height: 1,
                    marginLeft: 40,
                    backgroundColor: props.isDark()
                      ? "rgba(255,255,255,0.06)"
                      : "rgba(0,0,0,0.06)",
                  }}
                />
              ) : null}
              <View
                role="button"
                onPress={() => props.onSelectAutocomplete?.(tag.name)}
                class="flex-row items-center"
                style={{
                  paddingLeft: 14,
                  paddingRight: 6,
                  paddingTop: 7,
                  paddingBottom: 7,
                  gap: 10,
                }}
              >
                <Canvas
                  style={{ width: 16, height: 16 }}
                  draw={(cx, sz) => {
                    drawSearchGlyph(cx, "tag", sz.width * 0.5, sz.height * 0.5, 16, palette().primary);
                  }}
                />
                <View class="flex-1">
                  <Text
                    class="text-[14px]"
                    style={{ color: palette().onSurface }}
                  >
                    {tag.name}
                  </Text>
                  {tag.translatedName && tag.translatedName !== tag.name ? (
                    <Text
                      class="text-[12px]"
                      style={{ color: palette().onSurfaceVariant }}
                    >
                      {`译：${tag.translatedName}`}
                    </Text>
                  ) : null}
                </View>
                <View
                  role="button"
                  onPress={() => props.onAppendAutocomplete?.(tag.name)}
                  class="items-center justify-center rounded-full"
                  style={{ width: 32, height: 32 }}
                >
                  <Canvas
                    style={{ width: 17, height: 17 }}
                    draw={(cx, sz) => {
                      drawSearchGlyph(cx, "add", sz.width * 0.5, sz.height * 0.5, 17, palette().onSurfaceVariant);
                    }}
                  />
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {chipList().length > 0 || props.onSavePreset ? (
        <View class="flex-row items-center flex-wrap pt-[10px]" style={{ gap: 6 }}>
          {props.onSavePreset ? (
            <View
              role="button"
              onPress={props.onSavePreset}
              class="flex-row items-center rounded-full"
              style={{
                height: 30,
                paddingLeft: 10,
                paddingRight: 12,
                gap: 4,
                backgroundColor: palette().primaryContainer,
              }}
            >
              <Canvas
                style={{ width: 14, height: 14 }}
                draw={(cx, sz) => {
                  drawSearchGlyph(cx, "bookmarkAdd", sz.width * 0.5, sz.height * 0.5, 14, palette().onPrimaryContainer);
                }}
              />
              <Text
                class="text-[12px] font-semibold"
                style={{ color: palette().onPrimaryContainer }}
              >
                存为预设
              </Text>
            </View>
          ) : null}

          {chipList().map((chip) => (
            <View
              role="button"
              onPress={() => props.onRemoveChip?.(chip)}
              class="flex-row items-center rounded-full"
              style={{
                height: 30,
                paddingLeft: 12,
                paddingRight: 8,
                gap: 4,
                backgroundColor: palette().secondaryContainer,
              }}
            >
              <Text
                class="text-[12px] font-medium"
                style={{ color: palette().onSecondaryContainer }}
              >
                {chip}
              </Text>
              <Canvas
                style={{ width: 14, height: 14 }}
                draw={(cx, sz) => {
                  drawSearchGlyph(cx, "close", sz.width * 0.5, sz.height * 0.5, 14, palette().onSecondaryContainer);
                }}
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
