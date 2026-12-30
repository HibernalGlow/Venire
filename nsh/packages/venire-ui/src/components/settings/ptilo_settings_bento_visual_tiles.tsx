/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_bento_visual_tiles.dart`.
 *
 * Expressive Bento visual preview tiles:
 * - Cards Hero (4 staggered mini artwork frames with 3P/AI pills)
 * - Theme Sculptural Trio (overlapping expressive color chips + mode pill)
 * - Reader & Actions (`Aa` typography preview + 3x3 tap grid)
 * - Navigation & Bubbles (mini wireframe with top bar + floating dock)
 * - Appearance & Details (detail expansion wireframe + language tag)
 * - Quick Review Banner (wide pill banner with tilted stacked cards)
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloCardsHeroBentoTileProps {
  readonly scope?: Scope;
  readonly cornerDp?: number;
  readonly aspectLabel?: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export interface MiniArtworkCardProps {
  readonly scope?: Scope;
  readonly radius?: number;
  readonly backgroundColor?: string;
  readonly accentColor?: string;
  readonly badgeText?: string;
}

export function Tree__MiniArtworkCard_build(
  props: MiniArtworkCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const radius = props.radius ?? 10;
  const bg = props.backgroundColor ?? theme().colors.primary;
  const accent = props.accentColor ?? theme().colors.tertiary;

  return (
    <View
      style={{
        flex: 1,
        borderRadius: radius,
        backgroundColor: bg,
        padding: 6,
        justifyContent: "space-between",
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View
          style={{
            width: 14,
            height: 14,
            borderRadius: 7,
            backgroundColor: accent,
            opacity: 0.48,
          }}
        />
        {props.badgeText ? (
          <View
            style={{
              paddingHorizontal: 5,
              paddingVertical: 1,
              borderRadius: 999,
              flexShrink: 1,
              backgroundColor: theme().colors.surface,
              opacity: 0.9,
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontSize: 8,
                fontWeight: "800",
                flexShrink: 1,
                color: theme().colors.onSurface,
              }}
            >
              {props.badgeText}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 3 }}>
        <View
          style={{
            height: 4,
            width: 20,
            borderRadius: 999,
            backgroundColor: theme().colors.onPrimary,
            opacity: 0.78,
          }}
        />
        <View
          style={{
            width: 5,
            height: 5,
            borderRadius: 3,
            backgroundColor: theme().colors.onPrimary,
          }}
        />
      </View>
    </View>
  );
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
          numberOfLines={1}
          style={{
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onPrimaryContainer,
          }}
        >
          画框卡片
        </Text>
        <Text
          numberOfLines={1}
          style={{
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
            numberOfLines={1}
            style={{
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
          numberOfLines={1}
          style={{
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onTertiaryContainer,
          }}
        >
          主题色彩
        </Text>
        <Text
          numberOfLines={1}
          style={{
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
              numberOfLines={1}
              style={{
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
            <View key={row} style={{ flexDirection: "row", columnGap: 3 }}>
              {[0, 1, 2].map((col) => {
                const isCenter = row === 1 && col === 1;
                const isEdge = col === 0 || col === 2;
                return (
                  <View
                    key={col}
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
          numberOfLines={1}
          style={{
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSurface,
          }}
        >
          阅读器与操作
        </Text>
        <Text
          numberOfLines={1}
          style={{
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

export interface PtiloNavigationBentoTileProps {
  readonly scope?: Scope;
  readonly bubblesOn?: boolean;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree_PtiloNavigationBentoTile_build(
  props: PtiloNavigationBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const bubblesOn = props.bubblesOn ?? true;
  const selected = props.selected ?? false;

  return (
    <View
      role="button"
      accessibilityLabel={`导航与气泡，Venire 侧栏${bubblesOn ? "，气泡已开启" : "，气泡已关闭"}`}
      accessibilityState={{ selected }}
      onPress={props.onPress}
      style={{
        flex: 1,
        minWidth: 0,
        padding: 14,
        borderRadius: 28,
        backgroundColor: theme().colors.secondaryContainer,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
        justifyContent: "space-between",
      }}
    >
      <View
        style={{
          height: 58,
          borderRadius: 16,
          backgroundColor: theme().colors.surfaceContainerLow,
          padding: 7,
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 5 }}>
          <View style={{ width: 9, height: 9, borderRadius: 4, backgroundColor: theme().colors.primary }} />
          <View
            style={{
              flex: 1,
              height: 8,
              borderRadius: 999,
              backgroundColor: theme().colors.surfaceContainerHighest,
            }}
          />
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme().colors.secondary }} />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View
            style={{
              height: 16,
              paddingHorizontal: 10,
              borderRadius: 999,
              backgroundColor: theme().colors.primaryContainer,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 6,
            }}
          >
            <View style={{ width: 14, height: 6, borderRadius: 999, backgroundColor: theme().colors.primary }} />
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: theme().colors.onPrimaryContainer,
                opacity: 0.45,
              }}
            />
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: theme().colors.onPrimaryContainer,
                opacity: 0.45,
              }}
            />
          </View>
          {bubblesOn ? (
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: theme().colors.tertiary }} />
          ) : null}
        </View>
      </View>
      <View style={{ minWidth: 0, rowGap: 2 }}>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSecondaryContainer,
          }}
        >
          导航与气泡
        </Text>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSecondaryContainer,
            opacity: 0.78,
          }}
        >
          {`Venire 侧栏${bubblesOn ? " · 气泡开" : " · 气泡关"}`}
        </Text>
      </View>
    </View>
  );
}

export interface PtiloAppearanceBentoTileProps {
  readonly scope?: Scope;
  readonly detailMode?: "floating_center" | "docked_right" | "docked_left" | "dome_expand";
  readonly langTag?: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree_PtiloAppearanceBentoTile_build(
  props: PtiloAppearanceBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const detailMode = props.detailMode ?? "floating_center";
  const langTag = props.langTag ?? "中文";
  const selected = props.selected ?? false;
  const detailLabel =
    detailMode === "docked_right"
      ? "右侧停靠"
      : detailMode === "docked_left"
        ? "左侧停靠"
        : detailMode === "dome_expand"
          ? "圆顶展开"
          : "悬浮居中";

  return (
    <View
      role="button"
      accessibilityLabel={`外观与详情，${detailLabel}，异形与动效，语言 ${langTag}`}
      accessibilityState={{ selected }}
      onPress={props.onPress}
      style={{
        flex: 1,
        minWidth: 0,
        padding: 14,
        borderRadius: 28,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
        justifyContent: "space-between",
      }}
    >
      <View style={{ height: 58, flexDirection: "row", columnGap: 8 }}>
        <View
          style={{
            flex: 1,
            minWidth: 0,
            borderRadius: 16,
            backgroundColor: theme().colors.surfaceContainerLow,
            padding: 6,
            flexDirection: "row",
            columnGap: 5,
            alignItems: detailMode === "dome_expand" ? "flex-end" : "stretch",
          }}
        >
          {detailMode === "docked_right" || detailMode === "docked_left" ? (
            <>
              <View
                style={{
                  flex: detailMode === "docked_left" ? 8 : 10,
                  borderRadius: 8,
                  backgroundColor:
                    detailMode === "docked_left"
                      ? theme().colors.primary
                      : theme().colors.surfaceContainerHighest,
                }}
              />
              <View
                style={{
                  flex: detailMode === "docked_left" ? 10 : 8,
                  borderRadius: 8,
                  backgroundColor:
                    detailMode === "docked_left"
                      ? theme().colors.surfaceContainerHighest
                      : theme().colors.primary,
                }}
              />
            </>
          ) : (
            <View
              style={{
                flex: 1,
                height: detailMode === "dome_expand" ? 32 : undefined,
                borderRadius: 10,
                backgroundColor: theme().colors.primary,
              }}
            />
          )}
        </View>
        <View style={{ flexShrink: 0, justifyContent: "space-between", alignItems: "center" }}>
          <View
            style={{
              width: 19,
              height: 19,
              borderRadius: 9,
              backgroundColor: theme().colors.primaryContainer,
            }}
          />
          <View
            style={{
              width: 18,
              height: 18,
              borderRadius: 6,
              backgroundColor: theme().colors.tertiaryContainer,
            }}
          />
          <Text
            numberOfLines={1}
            style={{ fontSize: 9, fontWeight: "800", color: theme().colors.primary }}
          >
            {langTag}
          </Text>
        </View>
      </View>
      <View style={{ minWidth: 0, rowGap: 2 }}>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSurface,
          }}
        >
          外观与详情
        </Text>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {`${detailLabel} · 异形与动效`}
        </Text>
      </View>
    </View>
  );
}

export interface PtiloQuickReviewBannerBentoTileProps {
  readonly scope?: Scope;
  readonly autoAdvance?: boolean;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree_PtiloQuickReviewBannerBentoTile_build(
  props: PtiloQuickReviewBannerBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const autoAdvance = props.autoAdvance ?? true;
  const selected = props.selected ?? false;

  return (
    <View
      role="button"
      accessibilityLabel={`快速回顾，${autoAdvance ? "完成后自动切入下一批" : "手动切换批次"}，关注动态未读积压清理`}
      accessibilityState={{ selected }}
      onPress={props.onPress}
      style={{
        minWidth: 0,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 36,
        backgroundColor: theme().colors.secondaryContainer,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 12,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, rowGap: 3 }}>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSecondaryContainer,
          }}
        >
          快速回顾
        </Text>
        <Text
          numberOfLines={1}
          style={{
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSecondaryContainer,
            opacity: 0.78,
          }}
        >
          {`${autoAdvance ? "完成后自动切入下一批" : "手动切换批次"} · 关注动态未读积压清理`}
        </Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", flexShrink: 0 }}>
        <View
          style={{
            width: 34,
            height: 42,
            borderRadius: 12,
            backgroundColor: theme().colors.tertiaryContainer,
          }}
        />
        <View
          style={{
            width: 38,
            height: 46,
            borderRadius: 13,
            backgroundColor: theme().colors.primary,
            borderWidth: 2,
            borderColor: theme().colors.secondaryContainer,
            marginLeft: -16,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <SettingsGlyph name="check" size={14} color={theme().colors.onPrimary} />
        </View>
      </View>
    </View>
  );
}
