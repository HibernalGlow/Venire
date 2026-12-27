/**
 * Atomic 1:1 port of `PtiloSearchBar`
 * (`vendor/ptilo/flutter/lib/features/search/ptilo_search_bar_and_controls.dart`).
 */

import { Canvas, Text, View } from "nsh";
import { PtiloSearchTypeSwitcher } from "./PtiloSearchTypeSwitcher";
import {
  drawSearchGlyph,
  PTILO_SEARCH_TYPES,
  resolveSearchPalette,
  type PtiloSearchTypeId,
} from "./search_tokens";
import { VenireEnergyHaloDecorator } from "./VenireEnergyHaloDecorator";

export interface PtiloSearchBarProps {
  readonly query: () => string;
  readonly onQueryChange?: (value: string) => void;
  readonly onClear: () => void;
  readonly onSubmit: () => void;
  readonly searchType: () => PtiloSearchTypeId;
  readonly onSelectSearchType: (id: PtiloSearchTypeId) => void;
  readonly isDark: () => boolean;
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
}

export function PtiloSearchBar(props: PtiloSearchBarProps) {
  const height = props.compact ? 46 : 48;
  const isFocused = () => (props.focused ? props.focused() : true);
  const isLoading = () => (props.isLoading ? props.isLoading() : false);
  const hasQuery = () => props.query().length > 0;
  const showBooru = () => (props.isBooruSource ? props.isBooruSource() : false);
  const isChipMode = () => (props.booruChipMode ? props.booruChipMode() : true);
  const chipList = () => (props.chips ? props.chips() : []);

  const placeholder = () => {
    const spec =
      PTILO_SEARCH_TYPES.find((t) => t.id === props.searchType()) ??
      PTILO_SEARCH_TYPES[0];
    return spec.placeholder;
  };

  return (
    <View class="w-full">
      <VenireEnergyHaloDecorator
        active={isFocused}
        isLoading={isLoading}
        isDark={props.isDark}
        barHeight={height}
        opacityOverride={props.haloOpacityOverride}
      >
        <View
          class="w-full flex-row items-center rounded-full"
          style={{
            height,
            paddingLeft: 8,
            paddingRight: 6,
            backgroundColor: resolveSearchPalette(props.isDark()).barBg,
            borderWidth: 1,
            borderColor: resolveSearchPalette(props.isDark()).barBorder,
          }}
        >
          <PtiloSearchTypeSwitcher
            selectedType={props.searchType}
            onSelectType={props.onSelectSearchType}
            isDark={props.isDark}
            compact={props.compact}
          />

          <View class="items-center justify-center" style={{ width: 34, height: 34 }}>
            <Canvas
              style={{ width: 18, height: 18 }}
              draw={(cx, sz) => {
                const p = resolveSearchPalette(props.isDark());
                drawSearchGlyph(cx, "search", sz.width * 0.5, sz.height * 0.5, 18, p.onSurfaceVariant);
              }}
            />
          </View>

          <View class="flex-1 flex-row items-center">
            <Text
              class={`text-[14px] ${
                hasQuery()
                  ? props.isDark()
                    ? "text-[#F2F3F5]"
                    : "text-[#131518]"
                  : props.isDark()
                    ? "text-[#9A9EA6]"
                    : "text-[#5B606B]"
              }`}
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
                  const p = resolveSearchPalette(props.isDark());
                  drawSearchGlyph(cx, "close", sz.width * 0.5, sz.height * 0.5, 16, p.onSurfaceVariant);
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
                  ? resolveSearchPalette(props.isDark()).secondaryContainer
                  : resolveSearchPalette(props.isDark()).surfaceContainerHighest,
              }}
            >
              <Text
                class={`text-[11px] font-bold ${
                  props.isDark() ? "text-[#F2F3F5]" : "text-[#131518]"
                }`}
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
              backgroundColor: resolveSearchPalette(props.isDark()).primary,
            }}
          >
            <Text
              class={`text-[13px] font-semibold ${
                props.isDark() ? "text-[#0D0E10]" : "text-[#FFFFFF]"
              }`}
            >
              {props.searchType() === "urlJump" ? "前往" : "搜索"}
            </Text>
          </View>
        </View>
      </VenireEnergyHaloDecorator>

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
                backgroundColor: resolveSearchPalette(props.isDark()).primaryContainer,
              }}
            >
              <Canvas
                style={{ width: 14, height: 14 }}
                draw={(cx, sz) => {
                  const p = resolveSearchPalette(props.isDark());
                  drawSearchGlyph(cx, "bookmarkAdd", sz.width * 0.5, sz.height * 0.5, 14, p.onPrimaryContainer);
                }}
              />
              <Text
                class={`text-[12px] font-semibold ${
                  props.isDark() ? "text-[#B8D4FF]" : "text-[#003580]"
                }`}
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
                backgroundColor: resolveSearchPalette(props.isDark()).secondaryContainer,
              }}
            >
              <Text
                class={`text-[12px] font-medium ${
                  props.isDark() ? "text-[#F2F3F5]" : "text-[#131518]"
                }`}
              >
                {chip}
              </Text>
              <Canvas
                style={{ width: 14, height: 14 }}
                draw={(cx, sz) => {
                  const p = resolveSearchPalette(props.isDark());
                  drawSearchGlyph(cx, "close", sz.width * 0.5, sz.height * 0.5, 14, p.onSecondaryContainer);
                }}
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
