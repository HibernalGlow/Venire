/**
 * WNACG (绅士漫画) comment section component.
 * Distinguishes disabled (capability-gated), loading, empty, error+retry,
 * and ready states with nested replies and pagination.
 */

import { Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";
import type { WnacgCommentEntry, WnacgCommentState } from "./wnacg_contract";

export interface WnacgCommentSectionProps {
  readonly state: () => WnacgCommentState;
  readonly onRetry?: () => void;
  readonly onLoadMore?: () => void;
  readonly hideWhenDisabled?: boolean;
  readonly testID?: string;
}

function CommentRow(props: {
  readonly item: WnacgCommentEntry;
  readonly isDark: boolean;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly surfaceHigh: string;
  readonly outlineVariant: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
}) {
  const { item } = props;
  return (
    <View
      testID={`wnacg-comment-${item.id}`}
      class="flex-col rounded-[14px] p-[12px]"
      style={{
        rowGap: 6,
        backgroundColor: props.surfaceHigh,
        borderWidth: 1,
        borderColor: props.outlineVariant,
      }}
    >
      <View class="flex-row items-center justify-between" style={{ columnGap: 8 }}>
        <View class="flex-row items-center" style={{ columnGap: 8 }}>
          <View
            class="items-center justify-center rounded-full"
            style={{
              width: 26,
              height: 26,
              backgroundColor: props.primaryContainer,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "700", color: props.onPrimaryContainer }}>
              {(item.author.trim()[0] ?? "?").toUpperCase()}
            </Text>
          </View>
          <Text style={{ fontSize: 12, fontWeight: "700", color: props.onSurface }}>
            {item.author}
          </Text>
          {item.isPinned ? <Chip label="置顶" /> : null}
        </View>
        <Text style={{ fontSize: 11, color: props.onSurfaceVariant }}>{item.timestamp}</Text>
      </View>

      <Text style={{ fontSize: 13, lineHeight: 19, color: props.onSurface }}>{item.text}</Text>

      {item.replies.length > 0 ? (
        <View
          class="flex-col rounded-[10px] p-[10px]"
          style={{
            rowGap: 6,
            marginLeft: 18,
            backgroundColor: props.isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
            borderLeftWidth: 2,
            borderLeftColor: props.outlineVariant,
          }}
        >
          {item.replies.map((reply) => (
            <View class="flex-col" style={{ rowGap: 2 }}>
              <View class="flex-row items-center justify-between" style={{ columnGap: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: props.onSurface }}>
                  {reply.author}
                </Text>
                <Text style={{ fontSize: 10, color: props.onSurfaceVariant }}>
                  {reply.timestamp}
                </Text>
              </View>
              <Text style={{ fontSize: 12, lineHeight: 17, color: props.onSurface }}>
                {reply.text}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function WnacgCommentSection(props: WnacgCommentSectionProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const current = () => props.state();

  return (
    <If when={!(current().status === "disabled" && props.hideWhenDisabled)}>
      {() => (
        <Card
          testID={props.testID ?? "wnacg-comment-section"}
          variant="outlined"
          class="flex-col rounded-[18px] p-[14px]"
          style={{
            rowGap: 10,
            backgroundColor: c().surfaceContainerLow,
            borderColor: c().outlineVariant,
          }}
        >
          <View class="flex-row items-center justify-between">
            <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
              {current().items.length > 0 ? `评论（${current().items.length}）` : "评论"}
            </Text>
            {current().status === "ready" && props.onRetry ? (
              <Button variant="text" size="small" label="刷新" onPress={props.onRetry} />
            ) : null}
          </View>

          {current().status === "disabled" ? (
            <Text
              testID="wnacg-comments-disabled"
              style={{ fontSize: 12, color: c().onSurfaceVariant }}
            >
              当前插件版本未声明评论能力，已跳过评论请求。
            </Text>
          ) : null}

          {current().status === "loading" && current().items.length === 0 ? (
            <Text
              testID="wnacg-comments-loading"
              style={{ fontSize: 12, color: c().onSurfaceVariant }}
            >
              正在加载实站评论…
            </Text>
          ) : null}

          {current().status === "empty" ? (
            <View
              testID="wnacg-comments-empty"
              class="flex-row items-center justify-between py-[8px]"
            >
              <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                暂无评论。
              </Text>
              {props.onRetry ? (
                <Button variant="text" size="small" label="重新检查" onPress={props.onRetry} />
              ) : null}
            </View>
          ) : null}

          {current().status === "error" ? (
            <View
              testID="wnacg-comments-error"
              class="flex-row items-center justify-between rounded-[12px] p-[10px]"
              style={{
                columnGap: 10,
                backgroundColor: c().errorContainer,
              }}
            >
              <Text
                role="alert"
                style={{ fontSize: 12, color: c().onErrorContainer, flex: 1 }}
              >
                {current().errorMessage ?? "评论加载失败"}
              </Text>
              {props.onRetry ? (
                <Button
                  testID="wnacg-comments-retry"
                  variant="outlined"
                  size="small"
                  label="重试"
                  onPress={props.onRetry}
                />
              ) : null}
            </View>
          ) : null}

          {current().items.length > 0 ? (
            <View testID="wnacg-comments-list" class="flex-col" style={{ rowGap: 8 }}>
              {current().items.map((item) => (
                <CommentRow
                  item={item}
                  isDark={theme().isDark}
                  onSurface={c().onSurface}
                  onSurfaceVariant={c().onSurfaceVariant}
                  surfaceHigh={c().surfaceContainer}
                  outlineVariant={c().outlineVariant}
                  primaryContainer={c().primaryContainer}
                  onPrimaryContainer={c().onPrimaryContainer}
                />
              ))}
              {current().hasMore && props.onLoadMore ? (
                <View class="items-center pt-[4px]">
                  <Button
                    testID="wnacg-comments-load-more"
                    variant="tonal"
                    size="small"
                    disabled={current().status === "loading"}
                    label={current().status === "loading" ? "加载中…" : "加载更多评论"}
                    onPress={props.onLoadMore}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </Card>
      )}
    </If>
  );
}
