// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_artist_hero_banner.dart
// + flutter/packages/venire_design_system/lib/src/ui/venire_profile_hero_banner.dart

import { Canvas, Image, Scroll, Text, View, type ImageAsset, type JSX } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { DetailGlyph } from "./DetailGlyph";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  type VenireDetailScheme,
} from "./detail_tokens";

export interface ArtistHeroMetric {
  readonly label: string;
  readonly count: number;
  readonly highlighted?: boolean;
}

export interface PtiloArtistHeroBannerProps {
  readonly artistName?: string;
  readonly artistSubtitle?: string;
  readonly bio?: string;
  readonly backgroundImage?: string | ImageAsset;
  readonly avatar?: string | ImageAsset;
  readonly isPro?: boolean;
  readonly isFollowing?: boolean;
  readonly followLabel?: string;
  readonly platformHint?: string;
  readonly metrics?: readonly ArtistHeroMetric[];
  readonly wide?: boolean;
  readonly embedded?: boolean;
  readonly reactionSlot?: () => JSX.Element;
  readonly badge?: JSX.Element;
  readonly actions?: JSX.Element;
  readonly scheme?: VenireDetailScheme;
  readonly onOpenExternal?: () => void;
  readonly onToggleFollow?: () => void;
  readonly onPressAvatar?: () => void;
  readonly onPressBackground?: () => void;
  readonly onPressBio?: () => void;
}

export interface PtiloArtistImageViewerProps {
  readonly visible?: boolean;
  readonly title?: string;
  readonly image?: string | ImageAsset;
  readonly scheme?: VenireDetailScheme;
  readonly onSave?: () => void;
  readonly onClose?: () => void;
}

export function PtiloArtistHeroBanner(props: PtiloArtistHeroBannerProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () =>
    props.scheme ??
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      expressiveTheme().isDark,
      expressiveTheme().amoledBlack,
    );

  const name = () => props.artistName?.trim() || "未知画师";
  const wide = () => props.wide ?? true;
  const hasBg = () => Boolean(props.backgroundImage);
  const minHeight = () => (wide() ? 214 : 176);
  const topInset = () => (hasBg() ? (wide() ? 96 : 74) : wide() ? 54 : 40);
  const avatarSize = () => (wide() ? 58 : 50);
  const followText = () =>
    props.followLabel ?? (props.isFollowing ? "已关注" : "关注");
  const followA11yLabel = () =>
    props.followLabel ??
    (props.isFollowing ? `已关注 ${name()}，点击取消关注` : `关注 ${name()}`);
  const metrics = () => props.metrics ?? [];
  const bio = () => (props.bio ?? "").trim();

  return (
    <View
      style={{
        width: "100%",
        paddingLeft: props.embedded ? 0 : 12,
        paddingTop: props.embedded ? 0 : 4,
        paddingRight: props.embedded ? 0 : 12,
        paddingBottom: props.embedded ? 4 : 8,
      }}
    >
      <View
        testID="ptilo_artist_hero_banner"
        style={{
          width: "100%",
          minHeight: minHeight(),
          position: "relative",
          overflow: "hidden",
          borderRadius: 24,
          borderCurve: "continuous",
          backgroundColor: s().surfaceContainerLow,
          borderWidth: 1,
          borderColor: detailHexAlpha(s().outlineVariant, 0.35),
        }}
      >
        {/* Backdrop: real image or 3-stop diagonal tonal gradient + 4-stop vertical scrim */}
        <View
          accessibilityLabel={
            hasBg()
              ? `${name()} 背景封面`
              : `${name()} 默认背景封面，暂无封面图片`
          }
          disabled={!props.onPressBackground}
          onPress={() => props.onPressBackground?.()}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        >
          {props.backgroundImage ? (
            <Image
              src={props.backgroundImage}
              class="w-full h-full"
              style={{ objectFit: "cover" }}
            />
          ) : (
            <Canvas
              class="w-full h-full"
              draw={(cx, size) => {
                const sc = s();
                const grad = cx.createLinearGradient(
                  0,
                  0,
                  size.width,
                  size.height,
                );
                grad.addColorStop(0, detailHexAlpha(sc.primaryContainer, 0.55));
                grad.addColorStop(
                  0.5,
                  detailHexAlpha(sc.tertiaryContainer, 0.35),
                );
                grad.addColorStop(1, sc.surfaceContainerHigh);
                cx.fillStyle = grad;
                cx.fillRect(0, 0, size.width, size.height);
              }}
            />
          )}

          {/* 4-stop vertical scrim matching VenireProfileHeroBanner */}
          <Canvas
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
            draw={(cx, size) => {
              const sc = s();
              const bg = hasBg();
              const scrimColor = expressiveTheme().colors.scrim;
              const scrim = cx.createLinearGradient(0, 0, 0, size.height);
              scrim.addColorStop(
                0,
                detailHexAlpha(scrimColor, bg ? 0.14 : 0.08),
              );
              scrim.addColorStop(0.38, detailHexAlpha(sc.surface, 0.24));
              scrim.addColorStop(0.72, detailHexAlpha(sc.surface, 0.86));
              scrim.addColorStop(1, detailHexAlpha(sc.surface, 0.97));
              cx.fillStyle = scrim;
              cx.fillRect(0, 0, size.width, size.height);
            }}
          />
        </View>

        {/* Foreground hero content */}
        <View
          style={{
            width: "100%",
            position: "relative",
            flexDirection: "column",
            paddingLeft: 14,
            paddingTop: topInset(),
            paddingRight: 14,
            paddingBottom: 12,
            gap: 8,
          }}
        >
          {/* Top identity row: Avatar + Name/PRO/Subtitle + Follow Action */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              minWidth: 0,
            }}
          >
            <View
              accessibilityLabel={
                props.avatar ? `查看 ${name()} 头像` : `查看 ${name()} 默认头像`
              }
              disabled={!props.onPressAvatar}
              onPress={() => props.onPressAvatar?.()}
              style={{
                width: avatarSize(),
                height: avatarSize(),
                borderRadius: 999,
                overflow: "hidden",
                flexShrink: 0,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: s().primaryContainer,
                borderWidth: 2.5,
                borderColor: s().surface,
              }}
            >
              {props.avatar ? (
                <Image
                  src={props.avatar}
                  class="w-full h-full"
                  style={{ objectFit: "cover" }}
                />
              ) : (
                <Text
                  style={{
                    fontSize: wide() ? 20 : 18,
                    fontWeight: "700",
                    color: s().onPrimaryContainer,
                  }}
                >
                  {(name()[0] ?? "A").toUpperCase()}
                </Text>
              )}
            </View>

            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 6,
                  minWidth: 0,
                }}
              >
                <Text
                  style={{
                    fontSize: wide() ? 22 : 16,
                    fontWeight: "800",
                    lineHeight: wide() ? 28 : 22,
                    color: s().onSurface,
                    numberOfLines: 1,
                    textOverflow: "ellipsis",
                    flexShrink: 1,
                  }}
                >
                  {name()}
                </Text>
                {props.isPro ? (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 3,
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 999,
                      backgroundColor: s().primaryContainer,
                    }}
                  >
                    <DetailGlyph
                      name="sparkle"
                      size={11}
                      color={() => s().onPrimaryContainer}
                    />
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "800",
                        color: s().onPrimaryContainer,
                      }}
                    >
                      PRO
                    </Text>
                  </View>
                ) : null}
                {props.badge ?? null}
              </View>

              {props.artistSubtitle ? (
                <Text
                  style={{
                    fontSize: 11,
                    lineHeight: 15,
                    color: s().onSurfaceVariant,
                    numberOfLines: 1,
                    textOverflow: "ellipsis",
                    flexShrink: 1,
                  }}
                >
                  {props.artistSubtitle}
                </Text>
              ) : null}

              {props.platformHint ? (
                <Text
                  style={{
                    fontSize: 11,
                    lineHeight: 15,
                    color: s().primary,
                    numberOfLines: 1,
                    textOverflow: "ellipsis",
                  }}
                >
                  {props.platformHint}
                </Text>
              ) : null}
            </View>

            {/* Trailing follow button (Flutter FilledButton.tonalIcon stadium pill) */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                flexShrink: 0,
              }}
            >
              {props.actions ?? null}
              {props.onOpenExternal ? (
                <IconButton
                  accessibilityLabel={`打开 ${name()} 的外部画师主页`}
                  variant="tonal"
                  size="small"
                  onPress={props.onOpenExternal}
                >
                  <DetailGlyph
                    name="openExternal"
                    size={16}
                    color={() => s().onSecondaryContainer}
                  />
                </IconButton>
              ) : null}
              {props.onToggleFollow ? (
                <View
                  accessibilityLabel={followA11yLabel()}
                  accessibilityState={{ selected: Boolean(props.isFollowing) }}
                  onPress={() => props.onToggleFollow?.()}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: props.isFollowing
                      ? s().surfaceContainerHighest
                      : s().primaryContainer,
                  }}
                >
                  <DetailGlyph
                    name={props.isFollowing ? "check" : "heart"}
                    size={15}
                    color={() =>
                      props.isFollowing
                        ? s().onSurface
                        : s().onPrimaryContainer
                    }
                  />
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "600",
                      color: props.isFollowing
                        ? s().onSurface
                        : s().onPrimaryContainer,
                    }}
                  >
                    {followText()}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* 2-line bio preview (tapping opens info tab) */}
          {bio().length > 0 ? (
            <View
              accessibilityLabel="查看画师简介"
              disabled={!props.onPressBio}
              onPress={() => props.onPressBio?.()}
            >
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  color: s().onSurfaceVariant,
                  numberOfLines: 2,
                  textOverflow: "ellipsis",
                }}
              >
                {bio()}
              </Text>
            </View>
          ) : null}

          {/* Horizontal scrollable metrics pills */}
          {metrics().length > 0 ? (
            <Scroll horizontal scrollbar={false}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                {metrics().map((m) => (
                  <View
                    style={{
                      paddingHorizontal: 9,
                      paddingVertical: 3,
                      borderRadius: 999,
                      backgroundColor: m.highlighted
                        ? detailHexAlpha(s().primaryContainer, 0.9)
                        : detailHexAlpha(s().surfaceContainerHigh, 0.85),
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "600",
                        color: m.highlighted
                          ? s().onPrimaryContainer
                          : s().onSurfaceVariant,
                      }}
                    >
                      {`${m.label} ${m.count}`}
                    </Text>
                  </View>
                ))}
              </View>
            </Scroll>
          ) : null}
          {props.reactionSlot?.()}
        </View>
        {/* Top-right "查看背景图" pill when real backdrop is present */}
        {hasBg() && props.onPressBackground ? (
          <View
            testID="ptilo_artist_view_background"
            role="button"
            accessibilityLabel={tr("artist.background")}
            onPress={() => props.onPressBackground?.()}
            style={{
              position: "absolute",
              zIndex: 1,
              pointerEvents: "box-only",
              minHeight: 36,
              top: 10,
              right: 10,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingHorizontal: wide() ? 11 : 9,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: s().surfaceContainerHigh,
            }}
          >
            <DetailGlyph
              name="maximize"
              size={14}
              color={() => s().onSurface}
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: "600",
                color: s().onSurface,
              }}
            >
              {tr("artist.background")}
            </Text>
          </View>
        ) : null}

      </View>
    </View>
  );
}

export function Tree__PtiloArtistHeroBanner_build(
  props: PtiloArtistHeroBannerProps,
) {
  return <PtiloArtistHeroBanner {...props} />;
}

export function Tree__PtiloArtistImageViewerDialogState_build(
  props: PtiloArtistImageViewerProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () =>
    props.scheme ??
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      expressiveTheme().isDark,
      expressiveTheme().amoledBlack,
    );
  if (props.visible === false) return null;

  const viewerTitle = () => props.title?.trim() || "图片预览";
  const backdropBg = () =>
    detailHexAlpha(s().surfaceContainerLowest, s().isDark ? 0.94 : 0.96);
  const titlePillBg = () =>
    detailHexAlpha(s().surfaceContainerHigh, s().isDark ? 0.88 : 0.94);
  const panelBorder = () =>
    detailHexAlpha(s().outlineVariant, s().isDark ? 0.34 : 0.26);

  return (
    <View
      testID="ptilo_artist_image_viewer_dialog"
      class="absolute top-0 left-0 right-0 bottom-0"
      style={{ zIndex: 4, backgroundColor: backdropBg() }}
    >
      <View
        accessibilityLabel="点击关闭大图预览"
        disabled={!props.onClose}
        onPress={() => props.onClose?.()}
        class="flex-1 w-full h-full items-center justify-center"
        style={{ padding: 20 }}
      >
        {props.image ? (
          <Image
            src={props.image}
            class="w-full h-full"
            style={{ objectFit: "contain" }}
          />
        ) : (
          <View
            class="items-center justify-center rounded-2xl"
            style={{
              paddingHorizontal: 20,
              paddingVertical: 14,
              backgroundColor: s().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: panelBorder(),
            }}
          >
            <Text style={{ fontSize: 13, color: s().onSurfaceVariant }}>
              暂无可预览图片
            </Text>
          </View>
        )}
      </View>

      <View
        class="absolute flex-row items-center justify-between"
        style={{ top: 12, left: 16, right: 16, columnGap: 8 }}
      >
        <View
          class="flex-1 rounded-full"
          style={{
            paddingHorizontal: 14,
            paddingVertical: 8,
            backgroundColor: titlePillBg(),
            borderWidth: 1,
            borderColor: panelBorder(),
          }}
        >
          <Text
            class="overflow-hidden"
            style={{ fontSize: 13, fontWeight: "bold", color: s().onSurface }}
          >
            {viewerTitle()}
          </Text>
        </View>
        {props.onSave ? (
          <IconButton
            accessibilityLabel={`保存${props.title?.trim() ? `「${props.title.trim()}」` : "图片"}`}
            variant="filled"
            size="small"
            onPress={props.onSave}
          >
            <DetailGlyph
              name="download"
              size={16}
              color={() => s().onPrimary}
            />
          </IconButton>
        ) : null}
        <IconButton
          accessibilityLabel="关闭预览"
          variant="filled"
          size="small"
          onPress={props.onClose}
        >
          <DetailGlyph name="close" size={16} color={() => s().onPrimary} />
        </IconButton>
      </View>
    </View>
  );
}

export function Tree__showPtiloArtistImageViewer(
  props: PtiloArtistImageViewerProps,
) {
  return (
    <Tree__PtiloArtistImageViewerDialogState_build
      {...props}
      visible={props.visible ?? true}
    />
  );
}
