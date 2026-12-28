import { Image, Text, View } from "nsh";
import { Badge, Button, Card, Chip, Shape } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { withHexAlpha } from "../../../packages/venire-ui/src/components/expressive/VenireSurfaceTint";
import {
  resolveSwatchColor,
  WALLHAVEN_COLOR_FILTERS,
  type WallhavenWallpaperItem,
} from "./WallhavenM3Data";

/**
 * Extracted wallpaper card component for `WallhavenM3SiteHome` (NSH-16 / R37).
 */

export interface WallhavenWallpaperCardProps {
  readonly item: WallhavenWallpaperItem;
  readonly rank?: number;
  readonly bookmarked: boolean;
  readonly onToggleBookmark: () => void;
  readonly width: number;
  readonly height: number;
}

export function WallhavenWallpaperCard(props: WallhavenWallpaperCardProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const { item } = props;

  return (
    <Card
      testID={`site-card-${item.id}`}
      variant="filled"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`${item.title}，${item.resolutionBadge} ${item.ratioLabel}，${item.purity}，上传者 ${item.uploader}`}
      style={{
        width: props.width,
        overflow: "hidden",
        flexDirection: "column",
      }}
    >
      {/* Cover image with resolution/aspect-ratio and rank badges */}
      <View
        style={{
          width: props.width,
          height: props.height,
          position: "relative",
          backgroundColor: c().surfaceContainerHigh,
        }}
      >
        <Image
          src={item.cover}
          accessibilityLabel={item.title}
          style={{
            width: props.width,
            height: props.height,
            objectFit: "cover",
          }}
        />

        {/* Top-left rank & purity badges */}
        <View
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 4,
          }}
        >
          {props.rank ? (
            <Badge
              testID={`site-rank-badge-${item.id}`}
              inline
              label={`#${props.rank}`}
              containerColor="primary"
              contentColor="onPrimary"
              accessibilityLabel={`榜单第 ${props.rank} 名`}
            />
          ) : null}
          {item.purity !== "SFW" ? (
            <Badge
              testID={`site-purity-badge-${item.id}`}
              inline
              label={item.purity}
              containerColor="tertiaryContainer"
              contentColor="onTertiaryContainer"
              accessibilityLabel={`分级 ${item.purity}`}
            />
          ) : null}
        </View>

        {/* Top-right resolution & aspect ratio corner badge */}
        <View
          style={{
            position: "absolute",
            top: 8,
            right: 8,
          }}
        >
          <Badge
            testID={`site-res-badge-${item.id}`}
            inline
            label={`${item.resolutionBadge} · ${item.ratioLabel}`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
            accessibilityLabel={`分辨率 ${item.resolutionLabel}，比例 ${item.ratioLabel}`}
          />
        </View>
      </View>

      {/* Metadata footer */}
      <View
        style={{
          paddingHorizontal: 10,
          paddingVertical: 8,
          flexDirection: "column",
          rowGap: 4,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 6,
          }}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              class="line-clamp-1"
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: c().onSurface,
              }}
            >
              {item.title}
            </Text>
          </View>
          <Button
            testID={`site-bookmark-btn-${item.id}`}
            variant={props.bookmarked ? "filled" : "tonal"}
            size="extraSmall"
            label={props.bookmarked ? "已收藏" : "收藏"}
            accessibilityLabel={props.bookmarked ? `取消收藏 ${item.title}` : `收藏 ${item.title}`}
            onPress={props.onToggleBookmark}
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 6,
          }}
        >
          <Text
            class="line-clamp-1"
            style={{
              fontSize: 11,
              color: c().onSurfaceVariant,
            }}
          >
            {`@${item.uploader} · ${item.tags.slice(0, 2).join(" / ")}`}
          </Text>
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: c().primary,
            }}
          >
            {`★ ${item.bookmarkCount}`}
          </Text>
        </View>
      </View>
    </Card>
  );
}
