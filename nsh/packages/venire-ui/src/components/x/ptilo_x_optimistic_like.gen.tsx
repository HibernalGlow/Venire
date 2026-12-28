// Rewrite of vendor/ptilo/flutter/lib/features/x/ptilo_x_optimistic_like.dart
import { Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface XLikeMirrorErrorNoticeProps {
  readonly postId?: string;
  readonly nextLiked?: boolean;
  readonly errorCode?: string;
  readonly message?: string;
  readonly onRetry?: () => void;
  readonly onDismiss?: () => void;
}

/**
 * Floating notice shown when local-first X like/unlike succeeds but remote mirroring fails.
 */
export function Tree__PtiloXOptimisticLike__showLikeMirrorErrorNotice(
  props: XLikeMirrorErrorNoticeProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const code = props.errorCode ?? "NETWORK_ERROR";
  const authRequired = code === "X_AUTHENTICATION_REQUIRED";
  const nextLiked = props.nextLiked ?? true;
  const message =
    props.message ??
    (nextLiked
      ? `本地已保存点赞，但同步到 X 失败（${code}）`
      : `本地已取消点赞，但同步到 X 失败（${code}）`);

  return (
    <Card
      testID="x_like_mirror_error_snackbar"
      variant="filled"
      shape="large"
      containerColor="errorContainer"
      accessibilityLabel={`点赞同步失败提示：${message}`}
      style={{
        width: "100%",
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        columnGap: 10,
        rowGap: 6,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flex: 1, minWidth: 0 }}>
        <Badge
          inline
          accessibilityLabel={`错误码 ${code}`}
          label={code}
          containerColor="error"
          contentColor="onError"
        />
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: "600",
            color: scheme().onErrorContainer,
            flexShrink: 1,
            minWidth: 0,
          }}
        >
          {message}
        </Text>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
        {!authRequired && props.onRetry ? (
          <Button
            testID="x_like_mirror_retry_btn"
            variant="tonal"
            size="extraSmall"
            label="重试同步"
            accessibilityLabel="重试将点赞状态同步到 X"
            onPress={props.onRetry}
          />
        ) : null}
        {props.onDismiss ? (
          <Button
            testID="x_like_mirror_dismiss_btn"
            variant="text"
            size="extraSmall"
            label="知道了"
            accessibilityLabel="关闭点赞同步失败提示"
            onPress={props.onDismiss}
          />
        ) : null}
      </View>
    </Card>
  );
}
