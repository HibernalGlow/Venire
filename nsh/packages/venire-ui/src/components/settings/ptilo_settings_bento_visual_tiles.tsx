/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_bento_visual_tiles.dart`.
 *
 * Expressive Bento visual preview tiles:
 * - Cards Hero (4 staggered mini artwork frames with 3P/AI pills)
 * - Theme Sculptural Trio (overlapping expressive color chips + mode pill)
 * - Reader & Actions (`Aa` typography preview + 3x3 tap grid)
 * - Navigation & Bubbles, Appearance & Details, Quick Review Banner (re-exported from `*_parts.tsx`)
 */

import { Text, View, type JSX } from "nsh";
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
  readonly aspectLabel?: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree_PtiloCardsHeroBentoTile_build(
  props: PtiloCardsHeroBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const cornerDp = props.cornerDp ?? 16;
  const miniRadius = Math.min(18, Math.max(5, Math.round(cornerDp * 0.72)));
  const aspectLabel = props.aspectLabel ?? "自适应";
  const selected = props.selected ?? false;

  return (
    <View
      role="button"
      accessibilityLabel={`画框卡片，圆角 ${cornerDp}dp，${aspectLabel}`}
      accessibilityState={{ selected }}
      onPress={props.onPress}
      style={{
        flex: 1,
        minWidth: 0,
        padding: 14,
        borderRadius: 32,
        backgroundColor: theme().colors.primaryContainer,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flex: 1, flexDirection: "row", columnGap: 6 }}>
        <View style={{ flex: 1, rowGap: 6 }}>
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
              backgroundColor={theme().colors.tertiaryContainer}
              accentColor={theme().colors.surfaceContainerLowest}
            />
          </View>
        </View>
        <View style={{ flex: 1, rowGap: 6 }}>
          <View style={{ flex: 84 }}>
            <Tree__MiniArtworkCard_build
              radius={miniRadius}
              backgroundColor={theme().colors.tertiary}
              accentColor={theme().colors.primaryContainer}
            />
          </View>
          <View style={{ flex: 116 }}>
            <Tree__MiniArtworkCard_build
              radius={miniRadius}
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
            maxLines: 1,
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
            maxLines: 1,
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
    </View>
  );
}

export interface PtiloThemeBentoTileProps {
  readonly scope?: Scope;
  readonly presetName?: string;
  readonly isDark?: boolean;
  readonly blackTheme?: boolean;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree_PtiloThemeBentoTile_build(
  props: PtiloThemeBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const presetName = props.presetName ?? "Ptilopsis";
  const modeLabel = props.blackTheme ? "纯黑" : props.isDark ? "深色模式" : "浅色模式";
  const selected = props.selected ?? false;

  return (
    <View
      role="button"
      accessibilityLabel={`主题色彩，${modeLabel}，${presetName}`}
      accessibilityState={{ selected }}
      onPress={props.onPress}
      style={{
        flex: 1,
        minWidth: 0,
        padding: 14,
        borderRadius: 30,
        backgroundColor: theme().colors.tertiaryContainer,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.tertiary : theme().colors.outlineVariant,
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
          <View style={{ width: 28, height: 28, borderRadius: 10, backgroundColor: theme().colors.primary }} />
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: theme().colors.secondary,
              marginLeft: -9,
            }}
          />
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: theme().colors.tertiary,
              marginLeft: -9,
            }}
          />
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
              maxLines: 1,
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
            maxLines: 1,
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
            maxLines: 1,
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
    </View>
  );
}

export interface PtiloReaderBentoTileProps {
  readonly scope?: Scope;
  readonly fontSizeSp?: number;
  readonly modeLabel?: string;
  readonly rtl?: boolean;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree_PtiloReaderBentoTile_build(
  props: PtiloReaderBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const fontSize = props.fontSizeSp ?? 17;
  const modeLabel = props.modeLabel ?? "翻页";
  const dir = props.rtl ? "从右到左" : "从左到右";
  const selected = props.selected ?? false;

  return (
    <View
      role="button"
      accessibilityLabel={`阅读器与操作，${modeLabel}，${dir}，字号 ${fontSize}sp`}
      accessibilityState={{ selected }}
      onPress={props.onPress}
      style={{
        flex: 1,
        minWidth: 0,
        padding: 14,
        borderRadius: 30,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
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
                maxLines: 1,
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
            maxLines: 1,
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
            maxLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {`字号 ${fontSize}sp · 九宫格与滚轮`}
        </Text>
      </View>
    </View>
  );
}
