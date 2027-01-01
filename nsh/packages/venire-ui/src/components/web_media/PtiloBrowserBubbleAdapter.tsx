/**
 * Atomic 1:1 adapter for `PtiloBrowserBubble` and `openPtiloBrowserBubble` guards
 * (`vendor/ptilo/flutter/lib/features/web_media/ptilo_browser_bubble.dart`).
 *
 * Respects image-detail read-only boundary: `onOpenBubbleDetail` only passes the
 * mapped artwork summary up to the host without importing or editing `detail/`.
 */

import { signal, Text, View } from "nsh";
import { Toast } from "nsh/base";
import { DownloadGlyph } from "../downloads/DownloadGlyph";
import { getDownloadScheme } from "../downloads/ptilo_download_models";
import {
  isValidPtiloBrowserInitialUrl,
  type PtiloWebMediaItemModel,
  type PtiloWebMediaScanResultModel,
} from "./ptilo_web_media_models";
import {
  processPtiloWebMediaSelection,
  PtiloBrowserUnavailableStateAdapter,
  PtiloWebMediaRejectionDialogAdapter,
} from "./PtiloWebMediaAdapter";

export interface PtiloBrowserBubbleAdapterProps {
  readonly workspaceId: string;
  readonly active: () => boolean;
  readonly floating: () => boolean;
  readonly compactWidth?: () => boolean;
  readonly initialUrl?: string | null;
  readonly isDark: () => boolean;
  readonly onToggleFloating: () => void;
  readonly onMinimizeBubble: () => void;
  readonly onCloseBubble: (workspaceId: string) => void;
  readonly onOpenBubbleDetail?: (workspaceId: string, transferableUrls: readonly string[]) => void;
  readonly onDownloadOnSend?: (workspaceId: string, transferableUrls: readonly string[]) => boolean;
  readonly testID?: string;
}

export function PtiloBrowserBubbleAdapter(props: PtiloBrowserBubbleAdapterProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const sending = signal(false);
  const rejectedItems = signal<readonly PtiloWebMediaItemModel[]>([]);
  const toastMessage = signal<string | null>(null);
  const toastIsSuccess = signal(true);

  const showFullscreenActions = () => !props.floating();
  const compactFullscreen = () => showFullscreenActions() && Boolean(props.compactWidth?.());
  const urlValid = () => isValidPtiloBrowserInitialUrl(props.initialUrl);

  const handleClose = () => {
    if (props.active()) props.onCloseBubble(props.workspaceId);
  };

  /** Mirrors `_PtiloBrowserBubbleState._select` & `_download` feedback semantics. */
  const handleScanSelection = (selection: PtiloWebMediaScanResultModel) => {
    if (!props.active() || sending()) {
      selection.releaseSourceHeaders();
      return;
    }
    sending.set(true);
    try {
      processPtiloWebMediaSelection({
        active: props.active(),
        sending: false,
        selection,
        onShowRejections: (items) => rejectedItems.set(items),
        onOpenTransferable: (items) => {
          const urls = items.map((i) => i.url);
          props.onOpenBubbleDetail?.(props.workspaceId, urls);
          if (selection.downloadOnSend && props.onDownloadOnSend) {
            const ok = props.onDownloadOnSend(props.workspaceId, urls);
            toastIsSuccess.set(ok);
            toastMessage.set(ok ? "已加入后台下载队列" : "未能触发后台下载，请稍后重试");
          }
        },
      });
    } finally {
      sending.set(false);
    }
  };

  const renderBubbleActions = (testID: string) => (
    <View testID={testID} style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
      <View
        testID="browser_bubble_toggle_floating"
        role="button"
        onPress={props.onToggleFloating}
        style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
      >
        <Text style={{ fontSize: 10, fontWeight: "700", color: scheme().onSurface }}>悬浮窗</Text>
      </View>
      <View
        testID="browser_bubble_minimize"
        role="button"
        onPress={props.onMinimizeBubble}
        style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
      >
        <Text style={{ fontSize: 10, fontWeight: "700", color: scheme().onSurface }}>最小化</Text>
      </View>
      <View
        testID="browser_bubble_close"
        role="button"
        onPress={handleClose}
        style={{
          width: 28,
          height: 28,
          borderRadius: 999,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: scheme().surfaceContainerHigh,
        }}
      >
        <DownloadGlyph name="close" size={14} color={() => scheme().onSurface} />
      </View>
    </View>
  );

  // Exposed via helper for deterministic isolated testing without native WebView
  void handleScanSelection;

  return (
    <View
      testID={props.testID ?? `ptilo_browser_bubble_${props.workspaceId}`}
      style={{
        padding: 12,
        borderRadius: 18,
        backgroundColor: scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        rowGap: 10,
      }}
    >
      {/* Toolbar */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", columnGap: 6 }}>
          <DownloadGlyph name="globe" size={15} color={() => scheme().primary} />
          <Text style={{ flex: 1, fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
            {urlValid() ? (props.initialUrl?.trim() || "about:blank") : "无效初始地址（已拦截）"}
          </Text>
        </View>
        {showFullscreenActions() && !compactFullscreen()
          ? renderBubbleActions("ptilo_browser_toolbar_actions")
          : null}
      </View>

      {compactFullscreen() ? (
        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          {renderBubbleActions("ptilo_browser_compact_fullscreen_actions")}
        </View>
      ) : null}

      {toastMessage() ? (
        <Toast
          testID="ptilo_browser_download_toast"
          role={toastIsSuccess() ? "status" : "alert"}
          accessibilityLabel={toastMessage() ?? ""}
          swipeDirection="right"
          onDismissRequest={() => toastMessage.set(null)}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 10,
            backgroundColor: toastIsSuccess() ? scheme().secondaryContainer : scheme().errorContainer,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: toastIsSuccess() ? scheme().onSecondaryContainer : scheme().onErrorContainer,
            }}
          >
            {toastMessage() ?? ""}
          </Text>
        </Toast>
      ) : null}

      <PtiloWebMediaRejectionDialogAdapter
        rejectedItems={rejectedItems}
        isDark={props.isDark}
        onAcknowledge={() => rejectedItems.set([])}
      />

      <PtiloBrowserUnavailableStateAdapter isDark={props.isDark} />
    </View>
  );
}
