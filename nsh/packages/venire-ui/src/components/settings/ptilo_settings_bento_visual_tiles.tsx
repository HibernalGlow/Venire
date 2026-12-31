/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_bento_visual_tiles.dart`.
 *
 * Expressive Bento visual preview tiles:
 * - Cards Hero (4 staggered mini artwork frames with 3P/AI pills)
 * - Theme Sculptural Trio (overlapping expressive color chips + mode pill)
 * - Reader & Actions (`Aa` typography preview + 3x3 tap grid)
 * - Navigation & Bubbles, Appearance & Details, Quick Review Banner (re-exported from `*_parts.tsx`)
 */

import { Shape } from "nsh-m3";
import { Text, View, type JSX } from "nsh";
import { BentoTileSurface } from "../detail/bento_detail_surfaces_parity";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { Scope } from "../../ptiloBindings";
import { Tree__MiniArtworkCard_build } from "./ptilo_settings_bento_visual_tiles_parts";

export {
  type MiniArtworkCardProps,
  Tree__MiniArtworkCard_build,
  type PtiloNavigationBentoTileProps,
  Tree_PtiloNavigationBentoTile_build,
  type PtiloAppearanceBentoTileProps,
  Tree_PtiloAppearanceBentoTile_build,
  type PtiloQuickReviewBannerBentoTileProps,
  Tree_PtiloQuickReviewBannerBentoTile_build,
} from "./ptilo_settings_bento_visual_tiles_parts";

export interface PtiloCardsHeroBentoTileProps {
  readonly scope?: Scope;
  readonly cornerDp?: number;
  readonly spacingDp?: number;
  readonly aspectLabel?: string;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree_PtiloCardsHeroBentoTile_build(
  props: PtiloCardsHeroBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const cornerDp = props.cornerDp ?? 16;
  const miniRadius = Math.min(18, Math.max(5, cornerDp * 0.72));
  const miniGap = Math.min(10, Math.max(5, (props.spacingDp ?? 12) * 0.45));
  const aspectLabel = props.aspectLabel ?? "自适应";

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={`画框卡片，圆角 ${cornerDp}dp，${aspectLabel}`}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={32}
      pressedCornerRadius={18}
      containerColor={theme().colors.primaryContainer}
      layout={{
        flex: 1,
        minWidth: 0,
        padding: 14,
        rowGap: 10,
        backgroundImage: `linear-gradient(180deg, ${theme().colors.primaryContainer}, ${theme().colors.secondaryContainer})`,
      }}
    >
      <View style={{ flex: 1, flexDirection: "row", columnGap: miniGap }}>
        <View style={{ flex: 1, rowGap: miniGap }}>
          <View style={{ flex: 126 }}>
            <Tree__MiniArtworkCard_build
              radius={miniRadius}
              backgroundColor={theme().colors.primary}
              accentColor={theme().colors.tertiary}
              badgeText="3P"
            />
          </View>
          <View style={{ flex: 74 }}>
            <Tree__MiniArtworkCard_build
              radius={miniRadius}
              decorShape="clover4Leaf"
              backgroundColor={theme().colors.surfaceContainerLowest}
              accentColor={theme().colors.tertiaryContainer}
            />
          </View>
        </View>
        <View style={{ flex: 1, rowGap: miniGap }}>
          <View style={{ flex: 84 }}>
            <Tree__MiniArtworkCard_build
              radius={miniRadius}
              decorShape="flower"
              backgroundColor={theme().colors.tertiaryContainer}
              accentColor={theme().colors.primary}
            />
          </View>
          <View style={{ flex: 116 }}>
            <Tree__MiniArtworkCard_build
              radius={miniRadius}
              decorShape="cookie7Sided"
              backgroundColor={theme().colors.secondary}
              accentColor={theme().colors.primary}
              badgeText="AI"
            />
          </View>
        </View>
      </View>
      <View style={{ minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onPrimaryContainer,
          }}
        >
          画框卡片
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onPrimaryContainer,
            opacity: 0.78,
          }}
        >
          {`圆角 ${cornerDp}dp · ${aspectLabel}`}
        </Text>
      </View>
    </BentoTileSurface>
  );
}

export interface PtiloThemeBentoTileProps {
  readonly scope?: Scope;
  readonly presetName?: string;
  readonly isDark?: boolean;
  readonly blackTheme?: boolean;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree_PtiloThemeBentoTile_build(
  props: PtiloThemeBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const presetName = props.presetName ?? "Ptilopsis";
  const modeLabel = props.blackTheme ? "纯黑" : props.isDark ? "深色" : "浅色";

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={`主题色彩，${modeLabel}，${presetName}`}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={30}
      pressedCornerRadius={18}
      containerColor={theme().colors.tertiaryContainer}
      layout={{
        flex: 1,
        minWidth: 0,
        padding: 14,
        justifyContent: "space-between",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 6,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", flexShrink: 0 }}>
          <Shape shape="cookie9Sided" size={26} containerColor="primary" />
          <View style={{ marginLeft: -11 }}><Shape shape="flower" size={26} containerColor="secondary" /></View>
          <View style={{ marginLeft: -11 }}><Shape shape="softBurst" size={26} containerColor="tertiary" /></View>
        </View>
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            flexShrink: 1,
            backgroundColor: theme().colors.surface,
            opacity: 0.88,
          }}
        >
          <Text
            style={{
              numberOfLines: 1,
              textOverflow: "ellipsis",
              fontSize: 10,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().colors.onSurface,
            }}
          >
            {modeLabel}
          </Text>
        </View>
      </View>
      <View style={{ minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onTertiaryContainer,
          }}
        >
          主题色彩
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onTertiaryContainer,
            opacity: 0.78,
          }}
        >
          {presetName}
        </Text>
      </View>
    </BentoTileSurface>
  );
}

export interface PtiloReaderBentoTileProps {
  readonly scope?: Scope;
  readonly fontSizeSp?: number;
  readonly modeLabel?: string;
  readonly rtl?: boolean;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree_PtiloReaderBentoTile_build(
  props: PtiloReaderBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const fontSize = props.fontSizeSp ?? 17;
  const modeLabel = props.modeLabel ?? "翻页";
  const dir = props.rtl ? "从右到左" : "从左到右";

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={`阅读器与操作，${modeLabel}，${dir}，字号 ${fontSize}sp`}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={30}
      pressedCornerRadius={18}
      containerColor={theme().colors.surfaceContainerHigh}
      layout={{
        flex: 1,
        minWidth: 0,
        padding: 14,
        justifyContent: "space-between",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 6,
        }}
      >
        <View style={{ minWidth: 0, flexShrink: 1, rowGap: 2 }}>
          <Text
            style={{
              fontSize: Math.min(22, Math.max(14, fontSize)) * 1.3,
              fontWeight: "900",
              color: theme().colors.primary,
            }}
          >
            Aa
          </Text>
          <View
            style={{
              paddingHorizontal: 6,
              paddingVertical: 2,
              borderRadius: 999,
              flexShrink: 1,
              backgroundColor: theme().colors.primaryContainer,
            }}
          >
            <Text
              style={{
                numberOfLines: 1,
                textOverflow: "ellipsis",
                fontSize: 9,
                fontWeight: "700",
                flexShrink: 1,
                color: theme().colors.onPrimaryContainer,
              }}
            >
              {`${modeLabel} · ${dir}`}
            </Text>
          </View>
        </View>
        <View style={{ flexShrink: 0, rowGap: 3 }}>
          {[0, 1, 2].map((row) => (
            <View style={{ flexDirection: "row", columnGap: 3 }}>
              {[0, 1, 2].map((col) => {
                const isCenter = row === 1 && col === 1;
                const isEdge = col === 0 || col === 2;
                return (
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: isCenter ? 5 : 3.5,
                      backgroundColor: isCenter
                        ? theme().colors.tertiary
                        : isEdge
                          ? theme().colors.primary
                          : theme().colors.surfaceContainerHighest,
                      opacity: isEdge ? 0.72 : 1,
                    }}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>
      <View style={{ minWidth: 0, rowGap: 2 }}>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSurface,
          }}
        >
          阅读器与操作
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {`字号 ${fontSize}sp · 九宫格与滚轮`}
        </Text>
      </View>
    </BentoTileSurface>
  );
}
