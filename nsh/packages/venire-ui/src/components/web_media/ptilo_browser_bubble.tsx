// Rewrite of vendor/ptilo/flutter/lib/features/web_media/ptilo_browser_bubble.dart
import { signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  isValidPtiloBrowserInitialUrl,
  type PtiloWebMediaScanResultModel,
} from "./ptilo_web_media_models";

export const PTILO_BROWSER_WORKSPACE_KIND = "web_browser";

export interface PtiloBrowserBubbleProps {
  readonly workspaceId?: string;
  readonly initialUrl?: string | null;
  readonly windowMode?: "floating" | "fullscreen";
  readonly compact?: boolean;
  readonly active?: boolean;
  readonly downloadStatusMessage?: string | null;
  readonly downloadSucceeded?: boolean | null;
  readonly onToggleFloating?: () => void;
  readonly onMinimizeBubble?: () => void;
  readonly onCloseBubble?: () => void;
  readonly onMediaSelected?: (selection: PtiloWebMediaScanResultModel) => void;
  readonly renderBrowser?: (opts: {
    readonly initialUrl: string | null;
    readonly showInlineActions: boolean;
    readonly onMediaSelected: (selection: PtiloWebMediaScanResultModel) => void;
  }) => VNode;
}

/**
 * Embedded browser bubble workspace container supporting floating/fullscreen modes,
 * compact action overlay, safe HTTP/HTTPS initialUrl guarding, and transient header release.
 */
export function Tree__PtiloBrowserBubbleState_build(
  props: PtiloBrowserBubbleProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const sending = signal(false);
  const scheme = () => theme().colors;

  const isActive = props.active ?? true;
  const floating = (props.windowMode ?? "fullscreen") === "floating";
  const showFullscreenActions = !floating;
  const compactFullscreen = showFullscreenActions && Boolean(props.compact);
  const validUrl = isValidPtiloBrowserInitialUrl(props.initialUrl);
  const safeInitialUrl = validUrl ? (props.initialUrl?.trim() || null) : null;

  const handleClose = () => {
    if (!isActive) return;
    props.onCloseBubble?.();
  };

  const handleMediaSelected = (selection: PtiloWebMediaScanResultModel) => {
    if (!isActive || sending()) {
      selection.releaseSourceHeaders();
      return;
    }
    sending.set(true);
    try {
      props.onMediaSelected?.(selection);
    } finally {
      sending.set(false);
    }
  };

  const renderBubbleActions = () => (
    <View
      testID="ptilo-browser-bubble-actions"
      accessibilityLabel="浏览器气泡窗口控制"
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
      }}
    >
      <IconButton
        testID="ptilo-browser-toggle-floating"
        variant="tonal"
        size="small"
        accessibilityLabel={floating ? "切换至全屏浏览器" : "切换至浮窗浏览器"}
        onPress={() => props.onToggleFloating?.()}
      >
        <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSecondaryContainer }}>
          {floating ? "全屏" : "浮窗"}
        </Text>
      </IconButton>
      <IconButton
        testID="ptilo-browser-minimize"
        variant="tonal"
        size="small"
        accessibilityLabel="最小化浏览器气泡"
        onPress={() => props.onMinimizeBubble?.()}
      >
        <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSecondaryContainer }}>
          收起
        </Text>
      </IconButton>
      <IconButton
        testID="ptilo-browser-close"
        variant="outlined"
        size="small"
        accessibilityLabel="关闭浏览器气泡"
        onPress={handleClose}
      >
        <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
          关闭
        </Text>
      </IconButton>
    </View>
  );

  const browserContent = props.renderBrowser ? (
    props.renderBrowser({
      initialUrl: safeInitialUrl,
      showInlineActions: showFullscreenActions && !compactFullscreen,
      onMediaSelected: handleMediaSelected,
    })
  ) : (
    <Card
      testID="ptilo-browser-bubble-placeholder"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="浏览器气泡内容区"
      style={{
        flex: 1,
        width: "100%",
        padding: 20,
        justifyContent: "center",
        alignItems: "center",
        rowGap: 10,
      }}
    >
      <Badge
        inline
        accessibilityLabel={validUrl ? "浏览器待连接" : "链接无效"}
        label={validUrl ? "Web Media" : "URL 受限"}
        containerColor={validUrl ? "secondaryContainer" : "errorContainer"}
        contentColor={validUrl ? "onSecondaryContainer" : "onErrorContainer"}
      />
      <Text
        style={{
          fontSize: 15,
          fontWeight: "700",
          color: scheme().onSurface,
        }}
      >
        {validUrl ? "内置浏览器气泡已就绪" : "已拦截不支持的初始链接"}
      </Text>
      <Text
        style={{
          fontSize: 12.5,
          color: scheme().onSurfaceVariant,
          textAlign: "center",
        }}
      >
        {validUrl
          ? safeInitialUrl ?? "about:blank（等待传入受支持的 HTTP/HTTPS 页面）"
          : "仅允许不含内嵌凭据的 HTTP / HTTPS 链接。"}
      </Text>
      {showFullscreenActions && !compactFullscreen ? renderBubbleActions() : null}
      {props.onCloseBubble ? (
        <Button
          testID="ptilo-browser-bubble-exit-btn"
          variant="text"
          size="small"
          label="退出浏览器"
          accessibilityLabel="退出内置浏览器"
          onPress={handleClose}
        />
      ) : null}
    </Card>
  );

  return (
    <View
      testID="ptilo-browser-bubble"
      accessibilityLabel="Ptilo 浏览器气泡工作区"
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        position: "relative",
        backgroundColor: scheme().surface,
      }}
    >
      {browserContent}
      {compactFullscreen ? (
        <View
          testID="ptilo_browser_compact_fullscreen_actions"
          accessibilityLabel="紧凑全屏浏览器快捷控制"
          style={{
            position: "absolute",
            top: 8,
            right: 8,
          }}
        >
          {renderBubbleActions()}
        </View>
      ) : null}
      {props.downloadStatusMessage ? (
        <View
          testID="ptilo-browser-download-toast"
          accessibilityLabel={`下载状态提示 ${props.downloadStatusMessage}`}
          style={{
            position: "absolute",
            left: 12,
            right: 12,
            bottom: 12,
            alignItems: "center",
          }}
        >
          <Badge
            inline
            accessibilityLabel={props.downloadStatusMessage}
            label={props.downloadStatusMessage}
            containerColor={
              props.downloadSucceeded === false ? "errorContainer" : "primaryContainer"
            }
            contentColor={
              props.downloadSucceeded === false ? "onErrorContainer" : "onPrimaryContainer"
            }
          />
        </View>
      ) : null}
    </View>
  );
}
