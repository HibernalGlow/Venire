/**
 * Extracted sub-tiles for `ptilo_settings_bento_visual_tiles.tsx`.
 *
 * - MiniArtworkCard (shared artwork frame used by Cards Hero)
 * - Navigation & Bubbles (mini wireframe with top bar + floating dock)
 * - Appearance & Details (detail expansion wireframe + language tag)
 * - Quick Review Banner (wide pill banner with tilted stacked cards)
 */

import { Shape, type MaterialShape } from "nsh-m3";
import { Text, View, type JSX } from "nsh";
import { BentoTileSurface } from "../detail/bento_detail_surfaces_parity";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import type { Scope } from "../../ptiloBindings";

export interface MiniArtworkCardProps {
  readonly scope?: Scope;
  readonly decorShape?: MaterialShape;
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
        backgroundImage: `linear-gradient(135deg, ${bg}, ${accent})`,
        padding: 6,
        justifyContent: "space-between",
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ opacity: 0.34 }}>
          <Shape shape={props.decorShape ?? "sunny"} size={16} containerColor="onSurface" />
        </View>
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
              style={{
                numberOfLines: 1,
                textOverflow: "ellipsis",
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

export interface PtiloNavigationBentoTileProps {
  readonly scope?: Scope;
  readonly bubblesOn?: boolean;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree_PtiloNavigationBentoTile_build(
  props: PtiloNavigationBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const bubblesOn = props.bubblesOn ?? true;

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={`导航与气泡，Venire 侧栏${bubblesOn ? "，气泡已开启" : "，气泡已关闭"}`}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={28}
      pressedCornerRadius={18}
      containerColor={theme().colors.secondaryContainer}
      layout={{
        flex: 1,
        minWidth: 0,
        padding: 14,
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
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSecondaryContainer,
          }}
        >
          导航与气泡
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 11,
            flexShrink: 1,
            color: theme().colors.onSecondaryContainer,
            opacity: 0.78,
          }}
        >
          {`Venire 侧栏${bubblesOn ? " · 气泡开" : " · 气泡关"}`}
        </Text>
      </View>
    </BentoTileSurface>
  );
}

export interface PtiloAppearanceBentoTileProps {
  readonly scope?: Scope;
  readonly detailMode?: "floating_center" | "docked_right" | "docked_left" | "dome_expand";
  readonly langTag?: string;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree_PtiloAppearanceBentoTile_build(
  props: PtiloAppearanceBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const detailMode = props.detailMode ?? "floating_center";
  const langTag = props.langTag ?? "中文";
  const detailLabel =
    detailMode === "docked_right"
      ? "右侧停靠"
      : detailMode === "docked_left"
        ? "左侧停靠"
        : detailMode === "dome_expand"
          ? "圆顶展开"
          : "悬浮居中";

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={`外观与详情，${detailLabel}，异形与动效，语言 ${langTag}`}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={28}
      pressedCornerRadius={18}
      containerColor={theme().colors.surfaceContainerHigh}
      layout={{
        flex: 1,
        minWidth: 0,
        padding: 14,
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
            style={{ numberOfLines: 1, textOverflow: "ellipsis", fontSize: 9, fontWeight: "800", color: theme().colors.primary }}
          >
            {langTag}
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
            color: theme().colors.onSurface,
          }}
        >
          外观与详情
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
          {`${detailLabel} · 异形与动效`}
        </Text>
      </View>
    </BentoTileSurface>
  );
}

export interface PtiloQuickReviewBannerBentoTileProps {
  readonly scope?: Scope;
  readonly autoAdvance?: boolean;
  readonly selected?: boolean;
  readonly testID?: string;
  readonly onPress?: () => void;
}

export function Tree_PtiloQuickReviewBannerBentoTile_build(
  props: PtiloQuickReviewBannerBentoTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const autoAdvance = props.autoAdvance ?? true;

  return (
    <BentoTileSurface
      testID={props.testID}
      semanticLabel={`快速回顾，${autoAdvance ? "完成后自动切入下一批" : "手动切换批次"}，关注动态未读积压清理`}
      onTap={props.onPress}
      selected={props.selected ?? false}
      scheme={theme().colors}
      cornerRadius={36}
      pressedCornerRadius={18}
      containerColor={theme().colors.secondaryContainer}
      layout={{
        minWidth: 0,
        paddingHorizontal: 20,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 12,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, rowGap: 3 }}>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
            fontSize: 15,
            fontWeight: "800",
            flexShrink: 1,
            color: theme().colors.onSecondaryContainer,
          }}
        >
          快速回顾
        </Text>
        <Text
          style={{
            numberOfLines: 1,
            textOverflow: "ellipsis",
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
          <VenireGlyph name="check" size={14} color={() => theme().colors.onPrimary} />
        </View>
      </View>
    </BentoTileSurface>
  );
}
