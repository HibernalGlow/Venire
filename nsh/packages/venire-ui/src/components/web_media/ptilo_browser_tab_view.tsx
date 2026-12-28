// Rewrite of vendor/ptilo/flutter/lib/features/web_media/ptilo_browser_tab_view.dart
import { signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  isValidPtiloBrowserInitialUrl,
  type PtiloWebMediaScanResultModel,
} from "./ptilo_web_media_models";

export interface PtiloBrowserTabViewProps {
  readonly active?: boolean;
  readonly initialUrl?: string | null;
  readonly onExitBrowser?: () => void;
  readonly onMediaSelected?: (selection: PtiloWebMediaScanResultModel) => void;
  readonly renderBrowser?: (opts: {
    readonly initialUrl: string | null;
    readonly onRequestExitBrowser?: () => void;
    readonly onMediaSelected: (selection: PtiloWebMediaScanResultModel) => void;
  }) => VNode;
}

/**
 * Lazily mounted browser tab for sidebar/dock navigation:
 * mounts once `active` first becomes true, then retains state across tab switches.
 */
export function Tree__PtiloBrowserTabViewState_build(
  props: PtiloBrowserTabViewProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const hasMounted = signal(Boolean(props.active));
  const sending = signal(false);

  if (props.active && !hasMounted()) {
    hasMounted.set(true);
  }

  const handleMediaSelected = (selection: PtiloWebMediaScanResultModel) => {
    if (!props.active || sending()) {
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

  if (!hasMounted()) {
    return (
      <View
        testID="ptilo-browser-tab-deferred"
        accessibilityLabel="浏览器标签页延迟挂载中"
        style={{ width: 0, height: 0 }}
      />
    );
  }

  const validUrl = isValidPtiloBrowserInitialUrl(props.initialUrl);
  const safeInitialUrl = validUrl ? (props.initialUrl?.trim() || null) : null;

  if (props.renderBrowser) {
    return (
      <View
        testID="ptilo-browser-tab-view"
        accessibilityLabel="Ptilo 浏览器标签页"
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          backgroundColor: theme().colors.surface,
        }}
      >
        {props.renderBrowser({
          initialUrl: safeInitialUrl,
          onRequestExitBrowser: props.onExitBrowser,
          onMediaSelected: handleMediaSelected,
        })}
      </View>
    );
  }

  return (
    <Card
      testID="ptilo-browser-tab-view"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel="Ptilo 浏览器标签页"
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
        accessibilityLabel={props.active ? "浏览器标签激活中" : "浏览器标签保活中"}
        label={props.active ? "活跃" : "保活"}
        containerColor={props.active ? "primaryContainer" : "secondaryContainer"}
        contentColor={props.active ? "onPrimaryContainer" : "onSecondaryContainer"}
      />
      <Text
        style={{
          fontSize: 15,
          fontWeight: "700",
          color: theme().colors.onSurface,
        }}
      >
        浏览器标签页已挂载
      </Text>
      <Text
        style={{
          fontSize: 12.5,
          color: theme().colors.onSurfaceVariant,
          textAlign: "center",
        }}
      >
        {validUrl
          ? safeInitialUrl ?? "等待传入浏览器 WebView 适配器"
          : "初始 URL 不符合 HTTP/HTTPS 安全规则，已拦截。"}
      </Text>
      {props.onExitBrowser ? (
        <Button
          testID="ptilo-browser-tab-exit"
          variant="tonal"
          size="small"
          label="返回"
          accessibilityLabel="退出浏览器标签页"
          onPress={props.onExitBrowser}
        />
      ) : null}
    </Card>
  );
}
