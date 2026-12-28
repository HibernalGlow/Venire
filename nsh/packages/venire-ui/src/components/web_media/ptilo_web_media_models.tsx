// Rewrite of vendor/ptilo/flutter/lib/features/web_media/ptilo_web_media_models.dart
import { Each, Scroll, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloWebMediaItemModel, PtiloWebMediaKind } from "./ptilo_web_media_models";

export interface PtiloWebMediaRejectionDialogProps {
  readonly rejectedItems?: readonly PtiloWebMediaItemModel[];
  readonly title?: string;
  readonly acknowledgeLabel?: string;
  readonly onAcknowledge?: () => void;
}

function mediaKindLabel(kind: PtiloWebMediaKind): string {
  switch (kind) {
    case "video":
      return "视频";
    case "animatedImage":
      return "动图";
    case "image":
    default:
      return "图片";
  }
}

/**
 * Dialog displaying rejected web media transfer items with localized reasons.
 */
export function Tree_showPtiloWebMediaRejectionDialog(
  props: PtiloWebMediaRejectionDialogProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const items = props.rejectedItems ?? [];

  return (
    <Card
      testID="web-media-rejection-dialog"
      variant="filled"
      shape="extraLarge"
      containerColor="surfaceContainerHigh"
      accessibilityLabel="无法转交的网页媒体列表对话框"
      style={{
        width: "100%",
        maxWidth: 520,
        padding: 20,
        rowGap: 12,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 18,
            fontWeight: "700",
            color: scheme().onSurface,
          }}
        >
          {props.title ?? "以下媒体无法转交"}
        </Text>
        <Badge
          inline
          accessibilityLabel={`共 ${items.length} 项被拦截`}
          label={`${items.length} 项`}
          containerColor={items.length > 0 ? "errorContainer" : "secondaryContainer"}
          contentColor={items.length > 0 ? "onErrorContainer" : "onSecondaryContainer"}
        />
      </View>

      {items.length === 0 ? (
        <Text
          testID="web-media-rejection-empty"
          style={{
            fontSize: 13,
            color: scheme().onSurfaceVariant,
            paddingVertical: 8,
          }}
        >
          当前没有被拒绝的网页媒体项。
        </Text>
      ) : (
        <Scroll style={{ maxHeight: 360, width: "100%" }}>
          <View style={{ rowGap: 8 }}>
            <Each
              items={items}
              key={(item, idx) => `${item.url || "empty"}-${idx}`}
            >
              {(item, idx) => {
                const kindLabel = mediaKindLabel(item.kind);
                const reason = item.localizedRejectionReason();
                return (
                  <View style={{ rowGap: 8 }}>
                    {idx > 0 ? (
                      <Divider
                        orientation="horizontal"
                        inset="fullWidth"
                        color="outlineVariant"
                      />
                    ) : null}
                    <View
                      testID={`web-media-rejection-row-${idx}`}
                      accessibilityLabel={`第 ${idx + 1} 项 ${kindLabel}，原因：${reason}`}
                      style={{
                        flexDirection: "row",
                        alignItems: "flex-start",
                        columnGap: 10,
                        paddingVertical: 4,
                      }}
                    >
                      <Badge
                        inline
                        accessibilityLabel={`类型 ${kindLabel}`}
                        label={kindLabel}
                        containerColor={
                          item.kind === "video"
                            ? "tertiaryContainer"
                            : "secondaryContainer"
                        }
                        contentColor={
                          item.kind === "video"
                            ? "onTertiaryContainer"
                            : "onSecondaryContainer"
                        }
                      />
                      <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
                        <Text
                          style={{
                            fontSize: 13.5,
                            fontWeight: "600",
                            color: scheme().onSurface,
                          }}
                        >
                          {`#${idx + 1} ${kindLabel}`}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12,
                            color: scheme().onSurfaceVariant,
                          }}
                        >
                          {reason}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              }}
            </Each>
          </View>
        </Scroll>
      )}

      <View
        style={{
          flexDirection: "row",
          justifyContent: "flex-end",
          paddingTop: 4,
        }}
      >
        <Button
          testID="web-media-rejection-ack"
          variant="filled"
          size="small"
          label={props.acknowledgeLabel ?? "知道了"}
          accessibilityLabel="确认并关闭拦截说明"
          onPress={() => props.onAcknowledge?.()}
        />
      </View>
    </Card>
  );
}
