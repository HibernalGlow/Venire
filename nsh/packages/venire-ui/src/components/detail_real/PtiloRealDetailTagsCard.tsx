/**
 * Atomic `PtiloRealDetailTagsCard` — 1:1 with real Ptilo captures
 * (`flutter_latest/ptilo/desktop/detail-center.png`, `mobile/detail-ranking.png`)
 * and `PtiloDetailTagsBentoCard` in `ptilo_detail_bento_sections.dart`.
 *
 * Features:
 * - Header: 3x14 green accent bar + `作品标签` + count pill + trailing `多选 | 分类中 | 收起 ∧`
 * - Multi-column auto-packed dictionary category groups (`游戏 1`, `设计 1`, `美术 1`, `未分类 3`)
 *   with hairline vertical dividers and tag origin badges (`dict` book / `ai` sparkle).
 */

import { signal, Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { DetailGlyph } from "../detail/DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  type VenireDetailPalette,
} from "../detail/detail_tokens";

export interface RealDetailTagEntry {
  readonly label: string;
  readonly origin?: "dict" | "ai" | "none";
  readonly kind?: "normal" | "favorite" | "blocked";
}

export interface RealDetailTagCategoryGroup {
  readonly id: string;
  readonly label: string;
  readonly colorHex: string;
  readonly tags: readonly RealDetailTagEntry[];
}

export interface PtiloRealDetailTagsCardProps {
  readonly groups: readonly RealDetailTagCategoryGroup[];
  readonly totalCount: number;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly grouped?: () => boolean;
  readonly collapsed?: () => boolean;
  readonly multiSelect?: () => boolean;
  readonly onToggleMultiSelect?: () => void;
  readonly onToggleGrouped?: () => void;
  readonly onToggleCollapsed?: () => void;
  readonly onTapTag?: (label: string) => void;
}

export function PtiloRealDetailTagsCard(props: PtiloRealDetailTagsCardProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const localGrouped = signal(true);
  const localCollapsed = signal(false);
  const localMultiSelect = signal(false);
  const localSelectedTags = signal<readonly string[]>([]);
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      props.isDark(),
      expressiveTheme().amoledBlack,
    );
  const isGrouped = () => (props.grouped ? props.grouped() : localGrouped());
  const isCollapsed = () => (props.collapsed ? props.collapsed() : localCollapsed());
  const isMultiSelect = () => (props.multiSelect ? props.multiSelect() : localMultiSelect());

  const handleToggleMultiSelect = () => {
    if (!props.multiSelect) {
      const next = !localMultiSelect();
      localMultiSelect.set(next);
      if (!next) localSelectedTags.set([]);
    }
    props.onToggleMultiSelect?.();
  };
  const handleToggleGrouped = () => {
    if (!props.grouped) localGrouped.update((v) => !v);
    props.onToggleGrouped?.();
  };
  const handleToggleCollapsed = () => {
    if (!props.collapsed) localCollapsed.update((v) => !v);
    props.onToggleCollapsed?.();
  };
  const handleTapTag = (label: string) => {
    if (isMultiSelect()) {
      localSelectedTags.update((prev) =>
        prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
      );
    }
    props.onTapTag?.(label);
  };

  const renderChip = (tag: RealDetailTagEntry) => {
    const isFav = tag.kind === "favorite";
    const isBlocked = tag.kind === "blocked";
    const isSelected = () => isMultiSelect() && localSelectedTags().includes(tag.label);
    const bg = () =>
      isSelected()
        ? scheme().primaryContainer
        : isFav
          ? scheme().tertiaryContainer
          : isBlocked
            ? scheme().errorContainer
            : scheme().surfaceContainerHigh;
    const fg = () =>
      isSelected()
        ? scheme().onPrimaryContainer
        : isFav
          ? scheme().onTertiaryContainer
          : isBlocked
            ? scheme().onErrorContainer
            : scheme().onSurface;

    return (
      <View
        role="button"
        onPress={() => handleTapTag(tag.label)}
        class="px-[10px] py-[5px] flex-row items-center gap-[4px]"
        style={{
          backgroundColor: bg(),
          borderRadius: isFav ? 16 : isBlocked ? 5 : 8,
          borderWidth: isBlocked || isSelected() ? 1 : 0,
          borderColor: isSelected()
            ? scheme().primary
            : isBlocked
              ? scheme().error
              : "transparent",
        }}
      >
        <Text
          class="text-[12px] leading-[16px] font-semibold"
          style={{ color: scheme().onSurfaceVariant }}
        >
          #
        </Text>
        <Text
          class="text-[12px] leading-[16px] font-semibold"
          style={{ color: fg() }}
        >
          {tag.label}
        </Text>
        {tag.origin === "dict" ? (
          <DetailGlyph
            name="openBook"
            size={12}
            color={() => scheme().onSurfaceVariant}
          />
        ) : tag.origin === "ai" ? (
          <DetailGlyph
            name="sparkle"
            size={12}
            color={() => scheme().onSurfaceVariant}
          />
        ) : null}
      </View>
    );
  };

  return (
    <View
      class="flex-col p-[14px] gap-[10px]"
      style={{
        backgroundColor: scheme().surfaceContainerLow,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: detailHexAlpha(scheme().outlineVariant, 0.28),
      }}
    >
      {/* Header row */}
      <View class="flex-row items-center justify-between gap-[8px]">
        <View class="flex-row items-center gap-[8px]">
          <View
            class="w-[3px] h-[14px] rounded-full"
            style={{ backgroundColor: scheme().primary }}
          />
          <Text
            class="text-[14px] leading-[20px] font-extrabold"
            style={{ color: scheme().onSurface }}
          >
            作品标签
          </Text>
          <View
            class="px-[7px] py-[1px] rounded-full"
            style={{ backgroundColor: scheme().surfaceContainerHigh }}
          >
            <Text
              class="text-[11px] leading-[15px] font-bold"
              style={{ color: scheme().onSurfaceVariant }}
            >
              {`${props.totalCount}`}
            </Text>
          </View>
        </View>

        <View class="flex-row items-center gap-[5px]">
          <View
            role="button"
            onPress={handleToggleMultiSelect}
            class="h-[26px] px-[9px] rounded-full items-center justify-center"
            style={{
              backgroundColor: isMultiSelect()
                ? scheme().primaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{
                color: isMultiSelect()
                  ? scheme().onPrimaryContainer
                  : scheme().onSurfaceVariant,
              }}
            >
              {isMultiSelect() ? "完成" : "多选"}
            </Text>
          </View>

          <View
            role="button"
            onPress={handleToggleGrouped}
            class="h-[26px] px-[9px] rounded-full flex-row items-center gap-[3px]"
            style={{
              backgroundColor: isGrouped()
                ? scheme().primaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{
                color: isGrouped()
                  ? scheme().onPrimaryContainer
                  : scheme().onSurfaceVariant,
              }}
            >
              {isGrouped() ? "分类中" : "按分类"}
            </Text>
          </View>

          <View
            role="button"
            onPress={handleToggleCollapsed}
            class="h-[26px] px-[9px] rounded-full flex-row items-center gap-[3px]"
            style={{
              backgroundColor: !isCollapsed()
                ? scheme().primaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{
                color: !isCollapsed()
                  ? scheme().onPrimaryContainer
                  : scheme().onSurfaceVariant,
              }}
            >
              {isCollapsed() ? "展开" : "收起"}
            </Text>
            <DetailGlyph
              name={isCollapsed() ? "chevronDown" : "chevronUp"}
              size={12}
              color={() =>
                !isCollapsed()
                  ? scheme().onPrimaryContainer
                  : scheme().onSurfaceVariant
              }
            />
          </View>
        </View>
      </View>

      {/* Body: Auto-packed category groups or flat wrap */}
      {!isCollapsed() ? (
        isGrouped() ? (
          <View class="flex-row flex-wrap items-start gap-[12px] w-full">
            {props.groups.map((grp, idx) => {
              const isMultiTag = grp.tags.length > 1;
              return (
                <View
                  class="flex-col gap-[6px]"
                  style={{
                    width: isMultiTag ? "100%" : undefined,
                    borderLeftWidth: idx > 0 && !isMultiTag ? 1 : 0,
                    borderLeftColor: detailHexAlpha(
                      scheme().outlineVariant,
                      0.35,
                    ),
                    paddingLeft: idx > 0 && !isMultiTag ? 10 : 0,
                  }}
                >
                  <View class="flex-row items-center gap-[5px]">
                    <View
                      class="w-[8px] h-[8px] rounded-full"
                      style={{ backgroundColor: grp.colorHex }}
                    />
                    <Text
                      class="text-[12px] leading-[16px] font-bold"
                      style={{ color: grp.colorHex }}
                    >
                      {grp.label}
                    </Text>
                    <Text
                      class="text-[11px] leading-[15px] font-medium"
                      style={{ color: scheme().onSurfaceVariant }}
                    >
                      {`${grp.tags.length}`}
                    </Text>
                  </View>
                  <View class="flex-row flex-wrap gap-[6px] w-full">
                    {grp.tags.map((tag) => renderChip(tag))}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View class="flex-row flex-wrap gap-[6px]">
            {props.groups.flatMap((g) => g.tags).map((tag) => renderChip(tag))}
          </View>
        )
      ) : null}
    </View>
  );
}
