import { Image, Text, View } from "nsh";
import { Badge, Card, Icon } from "nsh-m3";
import { STAR } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { MEDIA_LABEL, SERVICE_LABEL, type ArchivePost } from "./CoomerData";

export interface CoomerPostCardProps {
  readonly post: ArchivePost;
  readonly isCompact: boolean;
  readonly rank?: number;
}

/**
 * Extracted archive post card for `CoomerRealParity` (NSH-17 / R37).
 */
export function CoomerPostCard(props: CoomerPostCardProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const cardWidth = props.isCompact ? 130 : 168;
  const imgHeight = Math.round(cardWidth * 0.78);
  const { post } = props;

  return (
    <Card
      testID={`post-card-${post.service}`}
      variant="outlined"
      shape="medium"
      radius={12}
      containerColor="surfaceContainer"
      accessibilityLabel={`${post.title}，${SERVICE_LABEL[post.service]}，${post.creatorName}`}
    >
      <View style={{ width: cardWidth, overflow: "hidden" }}>
        <View style={{ width: cardWidth, height: imgHeight, position: "relative" }}>
          <Image
            src={post.cover as never}
            class="w-full h-full object-cover"
            style={{ width: cardWidth, height: imgHeight }}
            accessibilityLabel={`${post.title} 封面`}
          />
          {props.rank !== undefined ? (
            <View style={{ position: "absolute", top: 6, left: 6 }}>
              <Badge
                inline
                label={`#${props.rank}`}
                containerColor="primary"
                contentColor="onPrimary"
              />
            </View>
          ) : null}
          <View style={{ position: "absolute", top: 6, right: 6 }}>
            <Badge
              inline
              label={`${MEDIA_LABEL[post.mediaKind]} · ${post.attachmentCount}`}
              containerColor="inverseSurface"
              contentColor="inverseOnSurface"
            />
          </View>
        </View>
        <View style={{ padding: 8, gap: 4 }}>
          <Text class="line-clamp-2" style={{ fontSize: 11, fontWeight: "700", color: colors().onSurface }}>
            {post.title}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Badge
              inline
              label={SERVICE_LABEL[post.service]}
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
            />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
              <Icon source={STAR} size={10} color="onSurfaceVariant" />
              <Text style={{ fontSize: 9, color: colors().onSurfaceVariant }}>
                {post.favCount}
              </Text>
            </View>
          </View>
          <Text class="line-clamp-1" style={{ fontSize: 9, color: colors().onSurfaceVariant }}>
            {post.creatorName} · {post.publishedAt}
          </Text>
        </View>
      </View>
    </Card>
  );
}
