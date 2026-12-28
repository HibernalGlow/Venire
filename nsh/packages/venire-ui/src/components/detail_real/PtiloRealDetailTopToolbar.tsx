/**
 * Atomic `PtiloRealDetailTopToolbar` — 1:1 with real Ptilo captures
 * (`flutter_latest/ptilo/desktop/detail-center.png`, `detail-dockedRight.png`,
 * `mobile/detail-ranking.png`).
 *
 * Structure:
 * - Centered drag handle pill (`36x4`)
 * - Left: `作者·推荐 >` tonal capsule
 * - Right: `ConnectedButtonGroup` (`[气泡 | 布局 | 阅读(primaryContainer) | 更多 ∧ / 收起 ∨]`)
 *   + standalone circular `⋮` menu button.
 */

import { Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { DetailGlyph } from "../detail/DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  type VenireDetailPalette,
} from "../detail/detail_tokens";

export interface PtiloRealDetailTopToolbarProps {
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly expanded?: () => boolean;
  readonly showDragHandle?: boolean;
  readonly onOpenArtistRecommend?: () => void;
  readonly onPinBubble?: () => void;
  readonly onChangeLayout?: () => void;
  readonly onOpenReader?: () => void;
  readonly onToggleExpand?: () => void;
  readonly onOpenMoreMenu?: () => void;
}

export function PtiloRealDetailTopToolbar(
  props: PtiloRealDetailTopToolbarProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      props.isDark(),
      expressiveTheme().amoledBlack,
    );
  const isExpanded = () => (props.expanded ? props.expanded() : false);

  return (
    <View class="flex-col w-full">
      {props.showDragHandle !== false ? (
        <View class="w-full items-center pt-[2px] pb-[8px]">
          <View
            class="w-[38px] h-[4px] rounded-full"
            style={{
              backgroundColor: detailHexAlpha(scheme().onSurfaceVariant, 0.35),
            }}
          />
        </View>
      ) : null}

      <View class="flex-row items-center justify-between gap-[8px]">
        {/* Left: 作者·推荐 > */}
        <View
          role="button"
          onPress={() => props.onOpenArtistRecommend?.()}
          class="h-[34px] px-[12px] rounded-full flex-row items-center gap-[5px]"
          style={{
            backgroundColor: detailHexAlpha(scheme().primaryContainer, 0.52),
            borderWidth: 1,
            borderColor: detailHexAlpha(scheme().primary, 0.22),
          }}
        >
          <View
            class="w-[15px] h-[15px] rounded-full items-center justify-center"
            style={{ backgroundColor: scheme().onPrimaryContainer }}
          >
            <Text
              class="text-[9px] leading-[10px] font-bold"
              style={{ color: scheme().primaryContainer }}
            >
              人
            </Text>
          </View>
          <Text
            class="text-[12px] leading-[16px] font-bold"
            style={{ color: scheme().onPrimaryContainer }}
          >
            作者·推荐
          </Text>
          <DetailGlyph
            name="chevronRight"
            size={13}
            color={() => scheme().onPrimaryContainer}
          />
        </View>

        {/* Right: ConnectedButtonGroup + circular ⋮ */}
        <View class="flex-row items-center gap-[6px]">
          <View class="flex-row items-center gap-[2px]">
            {/* Bubble slot */}
            <View
              role="button"
              onPress={() => props.onPinBubble?.()}
              class="w-[34px] h-[34px] items-center justify-center"
              style={{
                borderTopLeftRadius: 999,
                borderBottomLeftRadius: 999,
                borderTopRightRadius: 8,
                borderBottomRightRadius: 8,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <DetailGlyph
                name="layers"
                size={15}
                color={() => scheme().onSurfaceVariant}
              />
            </View>

            {/* Layout switcher (dock-to-right split panel icon, 1:1 with real Ptilo) */}
            <View
              role="button"
              onPress={() => props.onChangeLayout?.()}
              class="w-[34px] h-[34px] items-center justify-center"
              style={{
                borderRadius: 8,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <View
                class="flex-row items-stretch"
                style={{
                  width: 15,
                  height: 13,
                  borderRadius: 3,
                  borderWidth: 1.5,
                  borderColor: scheme().onSurfaceVariant,
                  overflow: "hidden",
                }}
              >
                <View class="flex-1" />
                <View
                  style={{
                    width: 4.5,
                    borderLeftWidth: 1.5,
                    borderLeftColor: scheme().onSurfaceVariant,
                    backgroundColor: detailHexAlpha(
                      scheme().onSurfaceVariant,
                      0.22,
                    ),
                  }}
                />
              </View>
            </View>

            {/* Reader primary highlight pill */}
            <View
              role="button"
              onPress={() => props.onOpenReader?.()}
              class="h-[34px] px-[12px] flex-row items-center justify-center gap-[5px]"
              style={{
                borderRadius: 8,
                backgroundColor: scheme().primaryContainer,
              }}
            >
              <DetailGlyph
                name="openBook"
                size={14}
                color={() => scheme().onPrimaryContainer}
              />
              <Text
                class="text-[12px] leading-[16px] font-bold"
                style={{ color: scheme().onPrimaryContainer }}
              >
                阅读
              </Text>
            </View>

            {/* 更多 ∧ / 收起 ∨ */}
            <View
              role="button"
              onPress={() => props.onToggleExpand?.()}
              class="h-[34px] px-[12px] flex-row items-center justify-center gap-[4px]"
              style={{
                borderTopLeftRadius: 8,
                borderBottomLeftRadius: 8,
                borderTopRightRadius: 999,
                borderBottomRightRadius: 999,
                backgroundColor: isExpanded()
                  ? scheme().tertiaryContainer
                  : scheme().surfaceContainerHigh,
              }}
            >
              <Text
                class="text-[12px] leading-[16px] font-bold"
                style={{
                  color: isExpanded()
                    ? scheme().onTertiaryContainer
                    : scheme().onSurface,
                }}
              >
                {isExpanded() ? "收起" : "更多"}
              </Text>
              <DetailGlyph
                name={isExpanded() ? "chevronDown" : "chevronUp"}
                size={13}
                color={() =>
                  isExpanded()
                    ? scheme().onTertiaryContainer
                    : scheme().onSurfaceVariant
                }
              />
            </View>
          </View>

          {/* Standalone circular more button (⋮) */}
          <View
            role="button"
            onPress={() => props.onOpenMoreMenu?.()}
            class="w-[34px] h-[34px] rounded-full items-center justify-center"
            style={{ backgroundColor: scheme().surfaceContainerHigh }}
          >
            <Text
              class="text-[15px] leading-[16px] font-bold"
              style={{ color: scheme().onSurfaceVariant }}
            >
              ⋮
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
