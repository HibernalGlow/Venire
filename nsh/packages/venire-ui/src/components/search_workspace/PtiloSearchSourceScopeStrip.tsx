/**
 * Atomic 1:1 port of `PtiloSearchSourceScopeStrip`
 * (`vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart`).
 *
 * Includes:
 * - Leading `图源` expand button (`height = 36`, `tune` icon)
 * - Active source dropdown pill (`Pixiv` / `跨源统一` / `Danbooru` etc., `height = 36`)
 * - Conditional `MD5 去重` pill when `all_prisma` is active
 * - 5 media lens selectable pills (`全部 / 插画 / 漫画 / 动图 / 小说`, `height = 32`)
 */

import { Canvas, Text, View } from "nsh";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import {
  drawSearchGlyph,
  PTILO_MEDIA_LENSES,
  PTILO_SEARCH_SOURCES,
  resolveSearchPalette,
  type PtiloMediaLensId,
  type PtiloSearchSourceId,
  type VenireThemeMode,
} from "./search_tokens";

export interface PtiloSearchSourceScopeStripProps {
  readonly activeSourceId: () => PtiloSearchSourceId;
  readonly onSelectSource: (id: PtiloSearchSourceId) => void;
  readonly activeMediaLens: () => PtiloMediaLensId;
  readonly onSelectMediaLens: (id: PtiloMediaLensId) => void;
  readonly md5Dedupe?: () => boolean;
  readonly onToggleMd5Dedupe?: () => void;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly onOpenScopeSheet?: () => void;
}

export function PtiloSearchSourceScopeStrip(
  props: PtiloSearchSourceScopeStripProps,
) {
  const mode = () =>
    props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const palette = () => resolveSearchPalette(props.isDark(), mode());

  const sourceSpec = () =>
    PTILO_SEARCH_SOURCES.find((s) => s.id === props.activeSourceId()) ??
    PTILO_SEARCH_SOURCES[0];

  const isFilterActive = () =>
    props.activeSourceId() !== "pixiv" || props.activeMediaLens() !== "all";

  const cycleSource = () => {
    const idx = PTILO_SEARCH_SOURCES.findIndex(
      (s) => s.id === props.activeSourceId(),
    );
    const next = PTILO_SEARCH_SOURCES[(idx + 1) % PTILO_SEARCH_SOURCES.length];
    props.onSelectSource(next.id);
  };

  return (
    <View class="w-full flex-row items-center">
      {/* Expand Scope Sheet Pill (`图源`) */}
      <View
        role="button"
        onPress={() => props.onOpenScopeSheet?.()}
        class="flex-row items-center rounded-full"
        style={{
          height: 36,
          paddingLeft: 12,
          paddingRight: 12,
          gap: 6,
          backgroundColor: isFilterActive()
            ? palette().secondaryContainer
            : palette().surfaceContainerHigh,
        }}
      >
        <Canvas
          style={{ width: 16, height: 16 }}
          draw={(cx, sz) => {
            drawSearchGlyph(
              cx,
              "tune",
              sz.width * 0.5,
              sz.height * 0.5,
              16,
              isFilterActive()
                ? palette().onSecondaryContainer
                : palette().onSurfaceVariant,
            );
          }}
        />
        <Text
          class="text-[13px] font-semibold"
          style={{
            color: isFilterActive()
              ? palette().onSecondaryContainer
              : palette().onSurface,
          }}
        >
          图源
        </Text>
      </View>

      {/* Active Source Dropdown Pill */}
      <View
        role="button"
        onPress={cycleSource}
        class="flex-row items-center rounded-full ml-[9px]"
        style={{
          height: 36,
          paddingLeft: 14,
          paddingRight: 10,
          gap: 4,
          backgroundColor: palette().secondaryContainer,
        }}
      >
        <Canvas
          style={{ width: 15, height: 15 }}
          draw={(cx, sz) => {
            drawSearchGlyph(
              cx,
              sourceSpec().glyph,
              sz.width * 0.5,
              sz.height * 0.5,
              15,
              palette().onSecondaryContainer,
            );
          }}
        />
        <Text
          class="text-[13px] font-semibold"
          style={{ color: palette().onSecondaryContainer }}
        >
          {sourceSpec().label}
        </Text>
        <Canvas
          style={{ width: 14, height: 14 }}
          draw={(cx, sz) => {
            drawSearchGlyph(
              cx,
              "chevronDown",
              sz.width * 0.5,
              sz.height * 0.5,
              14,
              palette().onSecondaryContainer,
            );
          }}
        />
      </View>

      {/* Conditional MD5 Dedupe Pill when cross-source unified search is selected */}
      {props.activeSourceId() === "all_prisma" ? (
        <View
          role="button"
          onPress={() => props.onToggleMd5Dedupe?.()}
          class="flex-row items-center rounded-full ml-[9px]"
          style={{
            height: 32,
            paddingLeft: 10,
            paddingRight: 12,
            gap: 4,
            backgroundColor: props.md5Dedupe?.()
              ? palette().primary
              : palette().surfaceContainerHigh,
          }}
        >
          <Canvas
            style={{ width: 14, height: 14 }}
            draw={(cx, sz) => {
              drawSearchGlyph(
                cx,
                "dedupe",
                sz.width * 0.5,
                sz.height * 0.5,
                14,
                props.md5Dedupe?.()
                  ? palette().onPrimary
                  : palette().onSurfaceVariant,
              );
            }}
          />
          <Text
            class="text-[12px] font-semibold"
            style={{
              color: props.md5Dedupe?.()
                ? palette().onPrimary
                : palette().onSurfaceVariant,
            }}
          >
            MD5 去重
          </Text>
        </View>
      ) : null}

      {/* Media Lens Filter Pills */}
      <View class="flex-row items-center ml-[13px]" style={{ gap: 7 }}>
        {PTILO_MEDIA_LENSES.map((lens) => {
          const isSel = () => props.activeMediaLens() === lens.id;
          return (
            <View
              role="button"
              onPress={() => props.onSelectMediaLens(lens.id)}
              class="items-center justify-center rounded-full"
              style={{
                height: 32,
                paddingLeft: 14,
                paddingRight: 14,
                backgroundColor: isSel()
                  ? palette().primary
                  : palette().surfaceContainerHigh,
              }}
            >
              <Text
                class={`text-[12px] ${
                  isSel() ? "font-bold" : "font-semibold"
                }`}
                style={{
                  color: isSel()
                    ? palette().onPrimary
                    : palette().onSurfaceVariant,
                }}
              >
                {lens.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
