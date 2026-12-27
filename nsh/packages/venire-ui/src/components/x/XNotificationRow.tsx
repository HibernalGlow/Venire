// Standalone adapter for XNotificationsView row and empty/error/retry states (`x_notifications_view.dart`).
import { Canvas, Text, View } from "nsh";
import { xRowIdentity } from "./x_formatters";
import type { XUiScheme } from "./x_tokens";

export interface XNotificationItem {
  readonly id?: string;
  readonly kind: string;
  readonly message?: string;
  readonly targetPostText?: string;
  readonly firstUserId?: string;
  readonly firstUserHandle?: string;
}

export interface XNotificationRowProps {
  readonly item: XNotificationItem;
  readonly index: number;
  readonly scheme: () => XUiScheme;
  readonly onOpenPost?: (item: XNotificationItem) => void;
  readonly onOpenUser?: (userId: string, handle?: string) => void;
}

function glyphLabelForKind(kind: string): string {
  const lower = kind.toLowerCase();
  if (lower.includes("heart") || lower.includes("like")) return "赞";
  if (lower.includes("retweet") || lower.includes("repost")) return "转";
  if (lower.includes("person") || lower.includes("follow")) return "关";
  if (lower.includes("mention") || lower.includes("reply")) return "@";
  return "通";
}

export function XNotificationRow(props: XNotificationRowProps) {
  const title = () => {
    const msg = (props.item.message ?? "").trim();
    return msg.length > 0 ? msg : props.item.kind;
  };
  const subtitle = () => (props.item.targetPostText ?? "").trim();
  const rowId = () => xRowIdentity("x_notif", props.item.id, props.index);

  return (
    <View
      testID={rowId()}
      role="button"
      onPress={() => {
        if (props.item.targetPostText != null) {
          props.onOpenPost?.(props.item);
        } else if (props.item.firstUserId) {
          props.onOpenUser?.(props.item.firstUserId, props.item.firstUserHandle);
        }
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        borderRadius: 12,
        backgroundColor: props.scheme().surfaceLow,
        columnGap: 12,
      }}
    >
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: props.scheme().secondaryContainer,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: props.scheme().onSecondaryContainer,
          }}
        >
          {glyphLabelForKind(props.item.kind)}
        </Text>
      </View>
      <View style={{ flex: 1, flexDirection: "column", rowGap: 2 }}>
        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: props.scheme().onSurface,
          }}
        >
          {title()}
        </Text>
        <If when={subtitle().length > 0}>
          <Text
            style={{
              fontSize: 11.5,
              color: props.scheme().onSurfaceVariant,
            }}
          >
            {subtitle()}
          </Text>
        </If>
      </View>
    </View>
  );
}

export interface XNotificationStatePaneProps {
  readonly loading?: boolean;
  readonly errorCode?: string | null;
  readonly items: () => ReadonlyArray<XNotificationItem>;
  readonly scheme: () => XUiScheme;
  readonly onRetry?: () => void;
  readonly onOpenPost?: (item: XNotificationItem) => void;
  readonly onOpenUser?: (userId: string, handle?: string) => void;
}

export function XNotificationStatePane(props: XNotificationStatePaneProps) {
  return (
    <View style={{ flexDirection: "column", rowGap: 8, width: "100%" }}>
      <If when={!!props.loading}>
        <View style={{ height: 3, width: "100%", borderRadius: 2, backgroundColor: props.scheme().primary }} />
      </If>
      <If when={props.errorCode != null}>
        <View
          testID="x_notif_error_banner"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            padding: 12,
            borderRadius: 12,
            backgroundColor: props.scheme().surfaceHigh,
            columnGap: 8,
          }}
        >
          <Text style={{ fontSize: 12, color: props.scheme().error, flex: 1 }}>
            {`通知加载失败：${props.errorCode}`}
          </Text>
          <If when={props.onRetry != null}>
            <View
              testID="x_notif_retry_btn"
              role="button"
              onPress={() => props.onRetry?.()}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 8,
                backgroundColor: props.scheme().secondaryContainer,
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: "600", color: props.scheme().onSecondaryContainer }}>
                {"重试"}
              </Text>
            </View>
          </If>
        </View>
      </If>
      <If when={props.items().length === 0 && !props.loading}>
        <View style={{ padding: 20, alignItems: "center", justifyContent: "center" }}>
          <Canvas
            style={{ width: 20, height: 20, marginBottom: 6 }}
            draw={(cx, sz) => {
              const s = Math.min(sz.width, sz.height);
              cx.strokeStyle = props.scheme().onSurfaceVariant;
              cx.lineWidth = 1.6;
              cx.beginPath();
              cx.arc(s / 2, s / 2, s * 0.36, 0, Math.PI * 2);
              cx.stroke();
            }}
          />
          <Text style={{ fontSize: 12.5, color: props.scheme().onSurfaceVariant }}>{"暂无通知"}</Text>
        </View>
      </If>
      <If when={props.items().length > 0}>
        <Each of={props.items()} key="id">
          {(item, idx) => (
            <XNotificationRow
              item={item}
              index={idx()}
              scheme={props.scheme}
              onOpenPost={props.onOpenPost}
              onOpenUser={props.onOpenUser}
            />
          )}
        </Each>
      </If>
    </View>
  );
}
