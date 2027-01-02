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
import { Icon } from "nsh-m3";
import { MORE_VERT } from "nsh-m3/icons/rounded";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { DetailGlyph } from "../detail/DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../expressive/VenireSuperellipseButtons";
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
          accessibilityLabel="作者与推荐"
          onPress={() => props.onOpenArtistRecommend?.()}
          class="h-[34px] px-[12px] rounded-full flex-row items-center gap-[5px]"
          style={{
            backgroundColor: detailHexAlpha(scheme().primaryContainer, 0.52),
            borderWidth: 1,
            borderColor: detailHexAlpha(scheme().primary, 0.22),
            borderCurve: "continuous",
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
            style={{
              color: scheme().onPrimaryContainer,
              numberOfLines: 1,
              textOverflow: "ellipsis",
            }}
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
          <VenireSuperellipseConnectedGroup
            perItemContours
            spacing={2}
          >
            {/* Bubble slot */}
            <VenireSuperellipseConnectedItem
              index={0}
              count={4}
              size={34}
              outerRadius={17}
              label=""
              accessibilityLabel="悬浮气泡"
              leadingIcon={
                <DetailGlyph
                  name="layers"
                  size={15}
                  color={() => scheme().onSurfaceVariant}
                />
              }
              onPress={() => props.onPinBubble?.()}
            />

            {/* Layout switcher (dock-to-right split panel icon, 1:1 with real Ptilo) */}
            <VenireSuperellipseConnectedItem
              index={1}
              count={4}
              size={34}
              outerRadius={17}
              label=""
              accessibilityLabel="切换布局"
              leadingIcon={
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
              }
              onPress={() => props.onChangeLayout?.()}
            />

            {/* Reader primary highlight pill */}
            <VenireSuperellipseConnectedItem
              index={2}
              count={4}
              size={34}
              outerRadius={17}
              label="阅读"
              selected
              leadingIcon={
                <DetailGlyph
                  name="openBook"
                  size={14}
                  color={() => scheme().onPrimaryContainer}
                />
              }
              onPress={() => props.onOpenReader?.()}
            />

            {/* 更多 ∧ / 收起 ∨ */}
            <VenireSuperellipseConnectedItem
              index={3}
              count={4}
              size={34}
              outerRadius={17}
              label={isExpanded() ? "收起" : "更多"}
              selected={isExpanded()}
              leadingIcon={
                <DetailGlyph
                  name={isExpanded() ? "chevronDown" : "chevronUp"}
                  size={13}
                  color={() =>
                    isExpanded()
                      ? scheme().onTertiaryContainer
                      : scheme().onSurfaceVariant
                  }
                />
              }
              onPress={() => props.onToggleExpand?.()}
            />
          </VenireSuperellipseConnectedGroup>

          {/* Standalone circular more button (⋮) */}
          <View
            role="button"
            accessibilityLabel="更多操作"
            onPress={() => props.onOpenMoreMenu?.()}
            class="w-[34px] h-[34px] rounded-full items-center justify-center"
            style={{
              backgroundColor: scheme().surfaceContainerHigh,
              borderCurve: "continuous",
            }}
          >
            <Icon
              source={MORE_VERT}
              size={18}
              color={scheme().onSurfaceVariant}
            />
          </View>
        </View>
      </View>
    </View>
  );
}
