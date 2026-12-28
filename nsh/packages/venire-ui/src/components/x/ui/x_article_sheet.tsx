// Rewrite of vendor/ptilo/flutter/lib/features/x/ui/x_article_sheet.dart
import { Each, Scroll, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export interface XArticleCommentItem {
  readonly id?: string;
  readonly authorName?: string;
  readonly authorHandle?: string;
  readonly text?: string;
}

export interface XArticleReaderSheetProps {
  readonly title?: string;
  readonly body?: string;
  readonly comments?: readonly XArticleCommentItem[];
  readonly loading?: boolean;
  readonly error?: string | null;
  readonly onRetry?: () => void;
  readonly onClose?: () => void;
}

/**
 * X long-form article reader sheet with comments list, matching `XArticleReaderSheet`.
 */
export function Tree__XArticleReaderSheetState_build(
  props: XArticleReaderSheetProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const title = (props.title ?? "").trim() || "X 长文章";
  const body = (props.body ?? "").trim();
  const comments = props.comments ?? [];
  const loading = props.loading ?? false;
  const error = props.error ?? null;

  return (
    <View
      testID="x_article_reader_sheet"
      accessibilityLabel={`长文章阅读器：${title}`}
      style={{
        flex: 1,
        width: "100%",
        backgroundColor: scheme().surface,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingVertical: 12,
          columnGap: 10,
        }}
      >
        <Text
          style={{
            flex: 1,
            fontSize: 16,
            fontWeight: "700",
            color: scheme().onSurface,
          }}
        >
          {title}
        </Text>
        {props.onClose ? (
          <Button
            testID="x_article_close_btn"
            variant="tonal"
            size="extraSmall"
            label="关闭"
            accessibilityLabel="关闭长文章阅读器"
            onPress={props.onClose}
          />
        ) : null}
      </View>

      <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

      {loading ? (
        <View
          testID="x_article_loading"
          accessibilityLabel="正在加载长文章"
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            rowGap: 8,
          }}
        >
          <Badge
            inline
            label="加载中"
            accessibilityLabel="文章加载中"
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
          <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
            正在获取文章正文与评论…
          </Text>
        </View>
      ) : error && !body ? (
        <View
          testID="x_article_error"
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            rowGap: 12,
          }}
        >
          <Card
            variant="filled"
            shape="large"
            containerColor="errorContainer"
            accessibilityLabel={`文章加载失败：${error}`}
            style={{ padding: 14, width: "100%" }}
          >
            <Text style={{ fontSize: 13, color: scheme().onErrorContainer, textAlign: "center" }}>
              {error}
            </Text>
          </Card>
          <Button
            testID="x_article_retry_btn"
            variant="tonal"
            size="small"
            label="重试"
            accessibilityLabel="重试加载长文章"
            onPress={() => props.onRetry?.()}
          />
        </View>
      ) : (
        <Scroll style={{ flex: 1, width: "100%" }}>
          <View style={{ padding: 16, rowGap: 12, paddingBottom: 28 }}>
            <Text
              style={{
                fontSize: 22,
                fontWeight: "800",
                lineHeight: 28,
                color: scheme().onSurface,
              }}
            >
              {title}
            </Text>

            {body ? (
              <Text
                style={{
                  fontSize: 15,
                  lineHeight: 24,
                  color: scheme().onSurface,
                }}
              >
                {body}
              </Text>
            ) : (
              <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
                暂无正文内容。
              </Text>
            )}

            {comments.length > 0 ? (
              <View style={{ marginTop: 12, rowGap: 8 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: scheme().onSurface,
                  }}
                >
                  {`文章评论 (${comments.length})`}
                </Text>

                <Each
                  items={comments}
                  key={(comment, idx) => comment.id ?? `${comment.authorHandle ?? "c"}-${idx}`}
                >
                  {(comment, idx) => {
                    const handle = (comment.authorHandle ?? "").trim().replace(/^@+/, "");
                    const author =
                      (comment.authorName ?? "").trim() || (handle ? `@${handle}` : "未知用户");
                    return (
                      <Card
                        testID={`x_article_comment_${comment.id ?? idx}`}
                        variant="outlined"
                        shape="large"
                        containerColor="surfaceContainerLow"
                        accessibilityLabel={`评论来自 ${author}`}
                        style={{ padding: 12, rowGap: 4 }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: "700",
                            color: scheme().onSurface,
                          }}
                        >
                          {author}
                        </Text>
                        <Text style={{ fontSize: 13.5, lineHeight: 20, color: scheme().onSurfaceVariant }}>
                          {comment.text ?? ""}
                        </Text>
                      </Card>
                    );
                  }}
                </Each>
              </View>
            ) : null}
          </View>
        </Scroll>
      )}
    </View>
  );
}
