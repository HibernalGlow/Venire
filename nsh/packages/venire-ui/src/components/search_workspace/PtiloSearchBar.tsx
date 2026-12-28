/**
 * Atomic 1:1 port of `PtiloSearchBar`
 * (`vendor/ptilo/flutter/lib/features/search/ptilo_search_bar_and_controls.dart`).
 *
 * Callback mapping verified against `out/manual-ast-audit.json` and real Dart callers:
 * - `onSelectSearchType` (rename of Dart `onSearchTypeChange`; optional `onSearchTypeChange` alias also supported)
 * - `onDraftChanged` / `onQueryChange` (wired to `<Input>` `onChange`; clearing to `""` invokes `onClear` per Dart L697)
 * - `onClear` (invoked by clear button AND when input text becomes empty)
 * - `onSelectSmartSuggestion` + `smartSuggestions` (renders `_SmartSuggestionCapsule` row below bar)
 * - `onSubmit` (guarded by `isLoading()`)
 */

import { Canvas, Overlay, Scroll, signal, Text, View, type ViewRef } from "nsh";
import { Input } from "nsh/base";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import { PtiloSmartSuggestionCapsule } from "./PtiloSearchControlsAdapters";
import {
  searchTypePlaceholderForMode,
  searchTypeSupportsTagChips,
  type PtiloSearchModeIndex,
  type PtiloSearchSmartSuggestion,
} from "./PtiloSearchSmartRouter";
import { PtiloSearchTypeSwitcher } from "./PtiloSearchTypeSwitcher";
import {
  drawSearchGlyph,
  resolveSearchPalette,
  type PtiloAutocompleteTag,
  type PtiloSearchTypeId,
  type VenireThemeMode,
} from "./search_tokens";
import { VenireEnergyHaloDecorator } from "../energy";

export interface PtiloSearchBarProps {
  readonly query: () => string;
  readonly onQueryChange?: (value: string) => void;
  readonly onDraftChanged?: (value: string) => void;
  readonly onClear: () => void;
  readonly onSubmit: () => void;
  readonly searchType: () => PtiloSearchTypeId;
  readonly onSelectSearchType: (id: PtiloSearchTypeId) => void;
  readonly onSearchTypeChange?: (id: PtiloSearchTypeId) => void;
  readonly searchMode?: () => PtiloSearchModeIndex;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly focused?: () => boolean;
  readonly isLoading?: () => boolean;
  readonly chips?: () => readonly string[];
  readonly showChipTray?: () => boolean;
  readonly onRemoveChip?: (chip: string) => void;
  readonly onSavePreset?: () => void;
  readonly smartSuggestions?: () => readonly PtiloSearchSmartSuggestion[];
  readonly onSelectSmartSuggestion?: (suggestion: PtiloSearchSmartSuggestion) => void;
  readonly isBooruSource?: () => boolean;
  readonly booruChipMode?: () => boolean;
  readonly onToggleBooruChipMode?: () => void;
  readonly compact?: boolean;
  readonly haloOpacityOverride?: () => number;
  readonly autocompleteSuggestions?: () => readonly PtiloAutocompleteTag[];
  readonly showAutocomplete?: () => boolean;
  readonly onSelectAutocomplete?: (tagName: string) => void;
  readonly onAppendAutocomplete?: (tagName: string) => void;
  /** Optional Predictive Back / overlay dismiss callback when dropdown closes or search exits. */
  readonly onDismiss?: () => void;
  /** Optional cancel callback (Escape / Android back). */
  readonly onCancel?: () => void;
  /** Optional back-press interceptor; return `true` when consumed. */
  readonly onBackPress?: () => boolean;
}

export function PtiloSearchBar(props: PtiloSearchBarProps) {
  const internalFocused = signal(false);
  const dropdownOpen = signal(false);
  const barFaceRef = signal<ViewRef | null>(null);
  const barWidth = signal(320);
  const height = props.compact ? 46 : 48;
  const mode = () =>
    props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const palette = () => resolveSearchPalette(props.isDark(), mode());
  const isFocused = () => (props.focused ? props.focused() : internalFocused());
  const isLoading = () => (props.isLoading ? props.isLoading() : false);
  const hasQuery = () => props.query().length > 0;
  const showBooru = () => (props.isBooruSource ? props.isBooruSource() : false);
  const isChipMode = () => (props.booruChipMode ? props.booruChipMode() : true);
  const visibleChips = () =>
    searchTypeSupportsTagChips(props.searchType()) && props.chips
      ? props.chips()
      : [];
  const shouldShowChipTray = () => {
    const allowed = props.showChipTray ? props.showChipTray() : true;
    return allowed && (visibleChips().length > 0 || Boolean(props.onSavePreset));
  };
  const smartList = () =>
    props.smartSuggestions ? props.smartSuggestions() : [];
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
    const active = props.focused ? props.focused() : dropdownOpen();
    return (
      explicit &&
      active &&
      (draftWord().length > 0 || suggestions().length > 0) &&
      Boolean(props.autocompleteSuggestions)
    );
  };
  const hasExactMatch = () => {
    const w = draftWord().toLowerCase();
    if (!w) return false;
    return suggestions().some(
      (tag) =>
        tag.name.toLowerCase() === w ||
        tag.translatedName?.toLowerCase() === w,
    );
  };
  const showDirectRow = () => draftWord().length > 0 && !hasExactMatch();

  const placeholder = () => {
    if (showBooru() && isChipMode()) {
      return "输入单个标签（直接打空格如 blue eyes，回车添加）…";
    }
    const modeIdx = props.searchMode ? props.searchMode() : 0;
    return searchTypePlaceholderForMode(props.searchType(), modeIdx);
  };

  const handleSelectSearchType = (id: PtiloSearchTypeId) => {
    props.onSelectSearchType(id);
    props.onSearchTypeChange?.(id);
  };

  const handleInputChange = (value: string) => {
    // Exact Dart contract (`ptilo_search_bar_and_controls.dart:697`):
    // empty text invokes onClear(), non-empty invokes onDraftChanged / onQueryChange.
    if (value.length === 0) {
      dropdownOpen.set(false);
      props.onClear();
    } else {
      dropdownOpen.set(true);
      props.onDraftChanged?.(value);
      props.onQueryChange?.(value);
    }
  };

  const handleSubmit = () => {
    if (isLoading()) return;
    dropdownOpen.set(false);
    props.onSubmit();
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
          ref={(el) => barFaceRef.set(el)}
          onLayout={(e) => {
            if (e.bounds.size.width > 0) barWidth.set(e.bounds.size.width);
          }}
          testID="ptilo_search_bar_face"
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
            onSelectType={handleSelectSearchType}
            isDark={props.isDark}
            themeMode={mode}
            iconOnlyWhenDefault={Boolean(props.compact)}
            compact={props.compact}
          />

          <View
            class="items-center justify-center"
            style={{ width: 41, height: 34, marginLeft: 6, paddingLeft: 12 }}
          >
            <Canvas
              style={{ width: 20, height: 20 }}
              draw={(cx, sz) => {
                drawSearchGlyph(
                  cx,
                  "search",
                  sz.width * 0.5,
                  sz.height * 0.5,
                  20,
                  palette().onSurfaceVariant,
                );
              }}
            />
          </View>

          <View
            class="flex-1 flex-row items-center"
            style={{ minWidth: 0, overflow: "hidden", marginRight: 6 }}
          >
            <Input
              testID="ptilo_search_input"
              value={props.query()}
              placeholder={placeholder()}
              maxLength={256}
              returnKeyType="search"
              onFocus={() => {
                internalFocused.set(true);
                dropdownOpen.set(true);
              }}
              onBlur={() => internalFocused.set(false)}
              onChange={(e) => handleInputChange(e.value)}
              onSubmit={handleSubmit}
              style={{
                flex: 1,
                minWidth: 0,
                height: props.compact ? 40 : 42,
                fontSize: 14,
                color: palette().onSurface,
                placeholderColor: palette().onSurfaceVariant,
                backgroundColor: "transparent",
                borderWidth: 0,
              }}
            />
          </View>

          <If when={hasQuery()}>
            <View
              role="button"
              testID="ptilo_search_clear_btn"
              accessibilityLabel="清空搜索词"
              onPress={() => {
                dropdownOpen.set(false);
                props.onClear();
              }}
              class="items-center justify-center"
              style={{ width: 32, height: 32, cursor: "pointer" }}
            >
              <Canvas
                style={{ width: 16, height: 16 }}
                draw={(cx, sz) => {
                  drawSearchGlyph(
                    cx,
                    "close",
                    sz.width * 0.5,
                    sz.height * 0.5,
                    16,
                    palette().onSurfaceVariant,
                  );
                }}
              />
            </View>
          </If>

          <If when={showBooru() && Boolean(props.onToggleBooruChipMode)}>
            <View
              role="button"
              testID="ptilo_booru_input_mode_toggle"
              accessibilityLabel={isChipMode() ? "切换原始语法模式" : "切换胶囊模式"}
              onPress={() => props.onToggleBooruChipMode?.()}
              class="items-center justify-center rounded-full mr-[6px]"
              style={{
                height: 26,
                paddingLeft: 9,
                paddingRight: 9,
                cursor: "pointer",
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
          </If>

          <View
            role="button"
            testID="ptilo_search_submit_btn"
            accessibilityLabel={props.searchType() === "urlJump" ? "前往" : "搜索"}
            accessibilityState={{ disabled: isLoading() }}
            onPress={handleSubmit}
            class="items-center justify-center rounded-full"
            style={{
              height: 34,
              paddingLeft: props.compact ? 14 : 16,
              paddingRight: props.compact ? 14 : 16,
              opacity: isLoading() ? 0.55 : 1,
              cursor: isLoading() ? "default" : "pointer",
              backgroundColor: palette().primary,
            }}
          >
            <Text
              class="text-[14px] font-semibold"
              style={{ color: palette().onPrimary }}
            >
              {props.searchType() === "urlJump" ? "前往" : "搜索"}
            </Text>
          </View>
        </View>
      </VenireEnergyHaloDecorator>

      <If when={showDropdown()}>
        <Overlay
          anchor={barFaceRef()}
          placement="bottom"
          align="start"
          offset={6}
          onPressOutside={() => {
            dropdownOpen.set(false);
            props.onDismiss?.();
          }}
          onCancel={() => {
            if (props.onBackPress?.()) return;
            dropdownOpen.set(false);
            props.onDismiss?.();
            props.onCancel?.();
          }}
        >
          <View
            testID="ptilo_search_autocomplete_dropdown"
            style={{
              width: Math.max(180, barWidth()),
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
          <If when={showDirectRow()}>
            <View
              role="button"
              testID="ptilo_search_direct_query_row"
              onPress={handleSubmit}
              class="flex-row items-center"
              style={{
                paddingLeft: 14,
                paddingRight: 14,
                paddingTop: 10,
                paddingBottom: 10,
                gap: 10,
                cursor: "pointer",
              }}
            >
              <Canvas
                style={{ width: 18, height: 18 }}
                draw={(cx, sz) => {
                  drawSearchGlyph(
                    cx,
                    "search",
                    sz.width * 0.5,
                    sz.height * 0.5,
                    18,
                    palette().primary,
                  );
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
                {"直达"}
              </Text>
            </View>
          </If>

          <If when={showDirectRow() && suggestions().length > 0}>
            <View
              style={{
                height: 1,
                backgroundColor: props.isDark()
                  ? "rgba(255,255,255,0.08)"
                  : "rgba(0,0,0,0.08)",
              }}
            />
          </If>

          <Each
            of={suggestions().map((tag, idx) => ({ tag, idx }))}
            key={(entry) => `${entry.idx}:${entry.tag.name}`}
          >
            {(entry) => (
              <View>
                <If when={entry().idx > 0}>
                  <View
                    style={{
                      height: 1,
                      marginLeft: 40,
                      backgroundColor: props.isDark()
                        ? "rgba(255,255,255,0.06)"
                        : "rgba(0,0,0,0.06)",
                    }}
                  />
                </If>
                <View
                  class="flex-row items-center"
                  style={{
                    paddingLeft: 14,
                    paddingRight: 6,
                    paddingTop: 7,
                    paddingBottom: 7,
                    gap: 10,
                  }}
                >
                  <View
                    role="button"
                    testID={`ptilo_autocomplete_item_${entry().tag.name}`}
                    onPress={() => {
                      dropdownOpen.set(false);
                      props.onSelectAutocomplete?.(entry().tag.name);
                    }}
                    class="flex-1 flex-row items-center"
                    style={{ gap: 10, cursor: "pointer" }}
                  >
                    <Canvas
                      style={{ width: 16, height: 16 }}
                      draw={(cx, sz) => {
                        drawSearchGlyph(
                          cx,
                          "tag",
                          sz.width * 0.5,
                          sz.height * 0.5,
                          16,
                          palette().primary,
                        );
                      }}
                    />
                    <View class="flex-1">
                      <Text
                        class="text-[14px]"
                        style={{ color: palette().onSurface }}
                      >
                        {entry().tag.name}
                      </Text>
                      <If
                        when={Boolean(
                          entry().tag.translatedName &&
                            entry().tag.translatedName !== entry().tag.name,
                        )}
                      >
                        <Text
                          class="text-[12px]"
                          style={{ color: palette().onSurfaceVariant }}
                        >
                          {`译：${entry().tag.translatedName ?? ""}`}
                        </Text>
                      </If>
                    </View>
                  </View>
                  <View
                    role="button"
                    testID={`ptilo_autocomplete_append_${entry().tag.name}`}
                    accessibilityLabel={`追加标签 ${entry().tag.name}`}
                    onPress={() => props.onAppendAutocomplete?.(entry().tag.name)}
                    class="items-center justify-center rounded-full"
                    style={{ width: 32, height: 32, cursor: "pointer" }}
                  >
                    <Canvas
                      style={{ width: 17, height: 17 }}
                      draw={(cx, sz) => {
                        drawSearchGlyph(
                          cx,
                          "add",
                          sz.width * 0.5,
                          sz.height * 0.5,
                          17,
                          palette().onSurfaceVariant,
                        );
                      }}
                    />
                  </View>
                </View>
              </View>
            )}
          </Each>
        </View>
        </Overlay>
      </If>

      {/* Smart route direct suggestion capsules (Dart L890-909) */}
      <If when={smartList().length > 0}>
        <View testID="ptilo_search_smart_suggestions_row" style={{ paddingTop: 8 }}>
          <Scroll horizontal={true} style={{ flexGrow: 0 }}>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              <Each
                of={smartList()}
                key={(item) => `${item.kind}:${item.value}`}
              >
                {(item) => (
                  <PtiloSmartSuggestionCapsule
                    suggestion={item()}
                    palette={palette}
                    onTap={(picked) => props.onSelectSmartSuggestion?.(picked)}
                  />
                )}
              </Each>
            </View>
          </Scroll>
        </View>
      </If>

      <If when={shouldShowChipTray()}>
        <View
          testID="ptilo_search_chip_tray"
          class="flex-row items-center flex-wrap pt-[8px]"
          style={{ gap: 6 }}
        >
          <If when={Boolean(props.onSavePreset)}>
            <View
              role="button"
              testID="ptilo_search_save_preset_chip"
              onPress={() => props.onSavePreset?.()}
              class="flex-row items-center rounded-full"
              style={{
                height: 30,
                paddingLeft: 10,
                paddingRight: 12,
                gap: 4,
                cursor: "pointer",
                backgroundColor: palette().primaryContainer,
              }}
            >
              <Canvas
                style={{ width: 14, height: 14 }}
                draw={(cx, sz) => {
                  drawSearchGlyph(
                    cx,
                    "bookmarkAdd",
                    sz.width * 0.5,
                    sz.height * 0.5,
                    14,
                    palette().onPrimaryContainer,
                  );
                }}
              />
              <Text
                class="text-[12px] font-semibold"
                style={{ color: palette().onPrimaryContainer }}
              >
                {"存为预设"}
              </Text>
            </View>
          </If>

          <Each of={visibleChips()} key={(chip) => chip}>
            {(chip) => (
              <View
                role="button"
                testID={`ptilo_search_chip_${chip()}`}
                onPress={() => props.onRemoveChip?.(chip())}
                class="flex-row items-center rounded-full"
                style={{
                  height: 30,
                  paddingLeft: 12,
                  paddingRight: 8,
                  gap: 4,
                  cursor: "pointer",
                  backgroundColor: palette().secondaryContainer,
                }}
              >
                <Text
                  class="text-[12px] font-medium"
                  style={{ color: palette().onSecondaryContainer }}
                >
                  {chip()}
                </Text>
                <Canvas
                  style={{ width: 14, height: 14 }}
                  draw={(cx, sz) => {
                    drawSearchGlyph(
                      cx,
                      "close",
                      sz.width * 0.5,
                      sz.height * 0.5,
                      14,
                      palette().onSecondaryContainer,
                    );
                  }}
                />
              </View>
            )}
          </Each>
        </View>
      </If>
    </View>
  );
}
