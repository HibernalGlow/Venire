// Rewrite of vendor/ptilo/flutter/lib/features/web_media/ptilo_web_media_browser.dart
import { Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloWebMediaScanResultModel } from "./ptilo_web_media_models";

export interface PtiloWebMediaBrowserUnavailableProps {
  readonly title?: string;
  readonly detail?: string;
  readonly onRetry?: () => void;
  readonly onClose?: () => void;
}

export interface PtiloWebMediaBrowserPageProps {
  readonly title?: string;
  readonly initialUrl?: string | null;
  readonly onBack?: () => void;
  readonly onMediaSelected?: (selection: PtiloWebMediaScanResultModel) => void;
  readonly renderBrowser?: (opts: {
    readonly initialUrl: string;
    readonly onMediaSelected: (selection: PtiloWebMediaScanResultModel) => void;
  }) => VNode;
}

/**
 * Fallback view rendered when the embedded Otoban browser adapter is unavailable.
 */
export function Tree__BrowserUnavailableState_build(
  props: PtiloWebMediaBrowserUnavailableProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <View
      testID="web-media-browser-unavailable"
      accessibilityLabel="内置浏览器暂不可用"
      style={{
        flex: 1,
        width: "100%",
        padding: 24,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Card
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel="浏览器不可用提示卡片"
        style={{
          width: "100%",
          maxWidth: 420,
          padding: 24,
          alignItems: "center",
          rowGap: 12,
        }}
      >
        <Badge
          inline
          accessibilityLabel="浏览器内核未就绪"
          label="WebView 未就绪"
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
        <Text
          style={{
            fontSize: 16,
            fontWeight: "700",
            color: scheme().onSurface,
            textAlign: "center",
          }}
        >
          {props.title ?? "内置网页媒体浏览器暂不可用"}
        </Text>
        <Text
          style={{
            fontSize: 13,
            color: scheme().onSurfaceVariant,
            textAlign: "center",
          }}
        >
          {props.detail ??
            "当前宿主未注入 Otoban 浏览器适配器，仍可通过系统浏览器打开或稍后重试。"}
        </Text>
        {props.onRetry || props.onClose ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 8,
              paddingTop: 4,
            }}
          >
            {props.onRetry ? (
              <Button
                testID="web-media-browser-retry"
                variant="tonal"
                size="small"
                label="重新检测"
                accessibilityLabel="重新检测浏览器适配器"
                onPress={props.onRetry}
              />
            ) : null}
            {props.onClose ? (
              <Button
                testID="web-media-browser-close"
                variant="text"
                size="small"
                label="返回"
                accessibilityLabel="返回上一页"
                onPress={props.onClose}
              />
            ) : null}
          </View>
        ) : null}
      </Card>
    </View>
  );
}

/**
 * Fallback launcher implementation returning the unavailable state view.
 */
export function Tree_PtiloUnavailableWebMediaBrowserLauncher_buildBrowser(
  props: PtiloWebMediaBrowserUnavailableProps = {},
): VNode {
  return Tree__BrowserUnavailableState_build(props);
}

/**
 * Full-page scaffold wrapping an embedded web media browser launcher.
 */
export function Tree_PtiloWebMediaBrowserPage_build(
  props: PtiloWebMediaBrowserPageProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const resolvedUrl = props.initialUrl?.trim() || "about:blank";

  return (
    <View
      testID="web-media-browser-page"
      accessibilityLabel="网页媒体浏览器页面"
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        backgroundColor: scheme().surface,
      }}
    >
      <View
        testID="web-media-browser-appbar"
        style={{
          paddingHorizontal: 16,
          paddingVertical: 12,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 10,
          backgroundColor: scheme().surfaceContainerLow,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10, flexShrink: 1, minWidth: 0 }}>
          {props.onBack ? (
            <Button
              testID="web-media-browser-back"
              variant="text"
              size="extraSmall"
              label="返回"
              accessibilityLabel="返回上一页"
              onPress={props.onBack}
            />
          ) : null}
          <Text
            style={{
              fontSize: 16,
              fontWeight: "700",
              color: scheme().onSurface,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {props.title ?? "网页媒体浏览器"}
          </Text>
        </View>
        <Badge
          inline
          accessibilityLabel={`当前地址 ${resolvedUrl}`}
          label={resolvedUrl.length > 28 ? `${resolvedUrl.slice(0, 27)}…` : resolvedUrl}
          containerColor="surfaceContainerHigh"
          contentColor="onSurfaceVariant"
        />
      </View>
      <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />
      <View style={{ flex: 1, width: "100%" }}>
        {props.renderBrowser
          ? props.renderBrowser({
              initialUrl: resolvedUrl,
              onMediaSelected: (selection) => props.onMediaSelected?.(selection),
            })
          : Tree__BrowserUnavailableState_build()}
      </View>
    </View>
  );
}
