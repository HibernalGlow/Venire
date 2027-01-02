/**
 * Reusable Rossi Follow Card (`NSH-95`).
 * 1:1 visual port of `_FollowCard` in
 * `vendor/rossi/lib/page/comic_follow/view/comic_follow_page.dart`.
 *
 * Pure presentation component: all filtering, sorting, diffing, and progress
 * ratios are passed in from the domain layer.
 */

import { Image, Text, View } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface RossiFollowCardProps {
  readonly testID?: string;
  readonly title: string;
  readonly sourceLabel: string;
  readonly creatorLabel?: string | null;
  readonly coverUrl?: string;
  readonly hasUnreadUpdate: boolean;
  readonly unreadChapterDiff: number;
  readonly progressRatio: number;
  readonly progressLabel: string;
  readonly latestLabel: string;
  readonly readingLabel: string;
  readonly relativeUpdateLabel: string;
  readonly relativeReadLabel?: string;
  readonly lastCheckFailed: boolean;
  readonly confirmUnfollow?: boolean;
  readonly onOpenDetail: () => void;
  readonly onRetry?: () => void;
  readonly onRequestUnfollow?: () => void;
  readonly onConfirmUnfollow?: () => void;
  readonly onCancelUnfollow?: () => void;
}

const COVER_WIDTH = 84;
const COVER_HEIGHT = 112;

export function RossiFollowCard(props: RossiFollowCardProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const metaParts = () => {
    const parts: string[] = [];
    if (props.sourceLabel) parts.push(props.sourceLabel);
    if (props.creatorLabel) parts.push(props.creatorLabel);
    return parts.join(" · ");
  };

  return (
    <Card
      variant="filled"
      shape="large"
      containerColor={props.hasUnreadUpdate ? "primaryContainer" : "surfaceContainerLow"}
    >
      <View
        testID={props.testID}
        role="button"
        onPress={props.onOpenDetail}
        class="flex-row items-start relative overflow-hidden rounded-[16px]"
        style={{ minHeight: COVER_HEIGHT + 16 }}
      >
        {/* 3px left primary unread indicator bar matching Flutter `_FollowCard` */}
        {props.hasUnreadUpdate ? (
          <View
            testID={props.testID ? `${props.testID}-unread-bar` : undefined}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: 3,
              backgroundColor: c().primary,
            }}
          />
        ) : null}

        {/* Cover thumbnail (84×112, radius 10) */}
        <View style={{ padding: 8 }}>
          <View
            class="items-center justify-center rounded-[10px] overflow-hidden"
            style={{
              width: COVER_WIDTH,
              height: COVER_HEIGHT,
              backgroundColor: c().surfaceContainerHigh,
            }}
          >
            {props.coverUrl ? (
              <Image
                src={props.coverUrl}
                style={{ width: COVER_WIDTH, height: COVER_HEIGHT, objectFit: "cover" }}
              />
            ) : (
              <Text style={{ fontSize: 22, fontWeight: "700", color: c().onSurfaceVariant }}>
                {props.title.slice(0, 1) || "R"}
              </Text>
            )}
          </View>
        </View>

        {/* Right info column */}
        <View class="flex-1 flex-col min-w-0" style={{ paddingTop: 10, paddingRight: 12, paddingBottom: 10, paddingLeft: 4, rowGap: 4 }}>
          {/* Title + unread diff badge */}
          <View class="flex-row items-center" style={{ columnGap: 8 }}>
            <Text
              class="flex-1 line-clamp-1"
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: props.hasUnreadUpdate ? c().onPrimaryContainer : c().onSurface,
              }}
            >
              {props.title}
            </Text>
            {props.hasUnreadUpdate ? (
              <View
                testID={props.testID ? `${props.testID}-unread-badge` : undefined}
                class="flex-row items-center rounded-full px-[8px] py-[2px]"
                style={{ backgroundColor: c().primary, columnGap: 4 }}
              >
                <Text style={{ fontSize: 11, fontWeight: "600", color: c().onPrimary }}>
                  {`+${props.unreadChapterDiff}`}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Source · Author */}
          {metaParts() ? (
            <Text
              class="line-clamp-1"
              style={{ fontSize: 12, color: c().onSurfaceVariant }}
            >
              {metaParts()}
            </Text>
          ) : null}

          {/* Reading progress bar */}
          <View class="flex-col" style={{ marginTop: 4, rowGap: 3 }}>
            <View
              class="rounded-full overflow-hidden"
              style={{ height: 4, backgroundColor: c().outlineVariant }}
            >
              <View
                style={{
                  height: 4,
                  width: `${Math.round(Math.max(0, Math.min(1, props.progressRatio)) * 100)}%`,
                  backgroundColor: props.hasUnreadUpdate ? c().primary : c().outline,
                }}
              />
            </View>
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
              {props.progressLabel}
            </Text>
          </View>

          {/* Latest chapter / check-failed tap-to-retry */}
          <View class="flex-row items-center" style={{ marginTop: 2, columnGap: 6 }}>
            <Text
              class="flex-1 line-clamp-1"
              onPress={props.lastCheckFailed ? props.onRetry : undefined}
              style={{
                fontSize: 12,
                fontWeight: props.hasUnreadUpdate || props.lastCheckFailed ? "600" : "400",
                color: props.lastCheckFailed
                  ? c().error
                  : props.hasUnreadUpdate
                    ? c().onPrimaryContainer
                    : c().onSurfaceVariant,
              }}
            >
              {props.latestLabel}
            </Text>
          </View>

          {/* Last read line */}
          <Text
            class="line-clamp-1"
            style={{ fontSize: 12, color: c().onSurfaceVariant }}
          >
            {props.readingLabel}
          </Text>

          {/* Bottom row: relative timestamps + retry / unfollow actions */}
          <View class="flex-row items-center justify-between flex-wrap" style={{ marginTop: 4, columnGap: 8, rowGap: 4 }}>
            <View class="flex-row items-center flex-1 min-w-0" style={{ columnGap: 8 }}>
              <Text class="line-clamp-1" style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                {props.relativeUpdateLabel}
              </Text>
              {props.relativeReadLabel ? (
                <Text class="line-clamp-1" style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                  {props.relativeReadLabel}
                </Text>
              ) : null}
            </View>
            <View class="flex-row items-center" style={{ columnGap: 4 }}>
              {props.lastCheckFailed && props.onRetry ? (
                <Button variant="tonal" size="extraSmall" label="重试" onPress={props.onRetry} />
              ) : null}
              {props.confirmUnfollow ? (
                <>
                  <Button variant="text" size="extraSmall" label="取消" onPress={props.onCancelUnfollow} />
                  <Button variant="filled" size="extraSmall" label="确认取消追更" onPress={props.onConfirmUnfollow} />
                </>
              ) : props.onRequestUnfollow ? (
                <Button variant="text" size="extraSmall" label="取消追更" onPress={props.onRequestUnfollow} />
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </Card>
  );
}
