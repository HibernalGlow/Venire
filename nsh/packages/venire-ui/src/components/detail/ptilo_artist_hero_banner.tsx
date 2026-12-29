// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_artist_hero_banner.dart
import { Image, Text, View, type ImageAsset } from "nsh";
import { Button, Card, IconButton } from "nsh-m3";
import { DetailGlyph } from "./DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha, detailSchemeFromExpressiveColors, type VenireDetailScheme } from "./detail_tokens";

export interface PtiloArtistHeroBannerProps {
  readonly artistName?: string;
  readonly artistSubtitle?: string;
  readonly backgroundImage?: string | ImageAsset;
  readonly avatar?: string | ImageAsset;
  readonly isPro?: boolean;
  readonly isFollowing?: boolean;
  readonly followLabel?: string;
  readonly platformHint?: string;
  readonly scheme?: VenireDetailScheme;
  readonly onOpenExternal?: () => void;
  readonly onToggleFollow?: () => void;
  readonly onPressAvatar?: () => void;
  readonly onPressBackground?: () => void;
}

export interface PtiloArtistImageViewerProps {
  readonly visible?: boolean;
  readonly title?: string;
  readonly image?: string | ImageAsset;
  readonly scheme?: VenireDetailScheme;
  readonly onSave?: () => void;
  readonly onClose?: () => void;
}

export function Tree__PtiloArtistHeroBanner_build(props: PtiloArtistHeroBannerProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const name = () => props.artistName?.trim() || "未知画师";

  return (
    <Card
      testID="ptilo_artist_hero_banner"
      variant="filled"
      class="w-full relative overflow-hidden"
      style={{
        minHeight: 164,
        borderRadius: 24,
        backgroundColor: s().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, 0.24),
      }}
    >
      {/* Background image or tonal surface */}
      <View
        role="button"
        accessibilityLabel={`${name()} 背景封面`}
        onPress={props.onPressBackground}
        class="absolute top-0 left-0 right-0 bottom-0"
      >
        <If when={props.backgroundImage}>
          {(src) => <Image src={src()} class="w-full h-full object-cover" />}
        </If>
        <View
          class="absolute top-0 left-0 right-0 bottom-0"
          style={{ backgroundColor: detailHexAlpha(s().surfaceContainerLowest, 0.56) }}
        />
      </View>

      {/* Foreground hero content */}
      <View
        class="flex-col justify-end w-full relative"
        style={{ padding: 16, rowGap: 12, minHeight: 164 }}
      >
        <View class="flex-row items-end justify-between" style={{ columnGap: 12 }}>
          <View class="flex-row items-center flex-1" style={{ columnGap: 12, minWidth: 0 }}>
            <View
              role="button"
              accessibilityLabel={`查看 ${name()} 头像`}
              onPress={props.onPressAvatar}
              class="relative rounded-full overflow-hidden items-center justify-center"
              style={{
                width: 60,
                height: 60,
                backgroundColor: s().primaryContainer,
                borderWidth: 2,
                borderColor: s().surface,
              }}
            >
              <If
                when={props.avatar}
                else={
                  <Text
                    style={{
                      fontSize: 22,
                      fontWeight: "bold",
                      color: s().onPrimaryContainer,
                    }}
                  >
                    {(name()[0] ?? "A").toUpperCase()}
                  </Text>
                }
              >
                {(src) => <Image src={src()} class="w-full h-full object-cover" />}
              </If>
            </View>

            <View class="flex-1" style={{ minWidth: 0, rowGap: 4 }}>
              <View class="flex-row items-center flex-wrap" style={{ columnGap: 6 }}>
                <Text
                  class="overflow-hidden"
                  style={{ fontSize: 18, fontWeight: "bold", color: s().onSurface }}
                >
                  {name()}
                </Text>
                <If when={props.isPro}>
                  <View
                    class="flex-row items-center rounded-full"
                    style={{
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      columnGap: 3,
                      backgroundColor: s().tertiaryContainer,
                    }}
                  >
                    <DetailGlyph name="sparkle" size={10} color={s().onTertiaryContainer} />
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "bold",
                        color: s().onTertiaryContainer,
                      }}
                    >
                      PRO
                    </Text>
                  </View>
                </If>
              </View>
              <If when={props.artistSubtitle}>
                <Text
                  class="overflow-hidden"
                  style={{ fontSize: 12, color: s().onSurfaceVariant }}
                >
                  {props.artistSubtitle}
                </Text>
              </If>
              <If when={props.platformHint}>
                <Text style={{ fontSize: 11, color: s().primary }}>{props.platformHint}</Text>
              </If>
            </View>
          </View>

          <View class="flex-row items-center" style={{ columnGap: 8 }}>
            <If when={props.onOpenExternal}>
              <IconButton
                accessibilityLabel="打开外部画师主页"
                variant="tonal"
                size="small"
                onPress={props.onOpenExternal}
              >
                <DetailGlyph name="openExternal" size={16} color={s().onSurface} />
              </IconButton>
            </If>
            <If when={props.onToggleFollow}>
              <Button
                variant={props.isFollowing ? "tonal" : "filled"}
                size="small"
                accessibilityLabel={props.followLabel ?? (props.isFollowing ? "已关注" : "关注")}
                label={props.followLabel ?? (props.isFollowing ? "已关注" : "关注")}
                leadingIcon={
                  <DetailGlyph
                    name={props.isFollowing ? "check" : "heart"}
                    size={14}
                    color={props.isFollowing ? s().onSurface : s().onPrimary}
                  />
                }
                onPress={props.onToggleFollow}
              />
            </If>
          </View>
        </View>
      </View>
    </Card>
  );
}

export function Tree__PtiloArtistImageViewerDialogState_build(
  props: PtiloArtistImageViewerProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  if (props.visible === false) return null;

  return (
    <View
      testID="ptilo_artist_image_viewer_dialog"
      class="absolute top-0 left-0 right-0 bottom-0"
      style={{ backgroundColor: detailHexAlpha(s().surfaceContainerLowest, 0.94) }}
    >
      <View
        role="button"
        accessibilityLabel="点击关闭大图预览"
        onPress={props.onClose}
        class="flex-1 w-full h-full items-center justify-center"
        style={{ padding: 20 }}
      >
        <If
          when={props.image}
          else={
            <Text style={{ fontSize: 13, color: s().onSurfaceVariant }}>暂无可预览图片</Text>
          }
        >
          {(src) => <Image src={src()} class="w-full h-full object-contain" />}
        </If>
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
            backgroundColor: detailHexAlpha(s().surfaceContainerHigh, 0.88),
          }}
        >
          <Text
            class="overflow-hidden"
            style={{ fontSize: 13, fontWeight: "bold", color: s().onSurface }}
          >
            {props.title?.trim() || "图片预览"}
          </Text>
        </View>
        <If when={props.onSave}>
          <IconButton
            accessibilityLabel="保存图片"
            variant="filled"
            size="small"
            onPress={props.onSave}
          >
            <DetailGlyph name="download" size={16} color={s().onPrimary} />
          </IconButton>
        </If>
        <IconButton
          accessibilityLabel="关闭预览"
          variant="filled"
          size="small"
          onPress={props.onClose}
        >
          <DetailGlyph name="close" size={16} color={s().onPrimary} />
        </IconButton>
      </View>
    </View>
  );
}

export function Tree__showPtiloArtistImageViewer(props: PtiloArtistImageViewerProps) {
  return <Tree__PtiloArtistImageViewerDialogState_build {...props} visible={props.visible ?? true} />;
}
