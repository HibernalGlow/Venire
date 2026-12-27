/**
 * Atomic 1:1 adapters for `web_media/`:
 * - `vendor/ptilo/flutter/lib/features/web_media/ptilo_web_media_browser.dart` (`_BrowserUnavailableState`)
 * - `vendor/ptilo/flutter/lib/features/web_media/ptilo_web_media_models.dart` (`showPtiloWebMediaRejectionDialog`)
 * - `vendor/ptilo/flutter/lib/features/web_media/ptilo_browser_tab_view.dart` (`PtiloBrowserTabView`)
 */

import { effect, signal, Text, View } from "nsh";
import { DownloadGlyph } from "../downloads/DownloadGlyph";
import { getDownloadScheme } from "../downloads/ptilo_download_models";
import {
  isValidPtiloBrowserInitialUrl,
  type PtiloWebMediaItemModel,
  type PtiloWebMediaScanResultModel,
} from "./ptilo_web_media_models";

export interface PtiloBrowserUnavailableStateProps {
  readonly isDark: () => boolean;
  readonly title?: string;
  readonly detail?: string;
  readonly testID?: string;
}

/** 1:1 port of `_BrowserUnavailableState` (`ptilo_web_media_browser.dart` L51-81). */
export function PtiloBrowserUnavailableStateAdapter(props: PtiloBrowserUnavailableStateProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  return (
    <View
      testID={props.testID ?? "web_media_browser_unavailable"}
      style={{
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        borderRadius: 16,
        backgroundColor: scheme().surfaceContainerLow,
      }}
    >
      <View style={{ flexDirection: "column", alignItems: "center" }}>
        <DownloadGlyph name="globe" size={40} color={() => scheme().primary} />
        <View style={{ height: 16 }} />
        <Text
          style={{
            fontSize: 15,
            lineHeight: 21,
            fontWeight: "700",
            color: scheme().onSurface,
          }}
        >
          {props.title ?? "内置浏览器暂不可用"}
        </Text>
        <View style={{ height: 8 }} />
        <Text
          style={{
            fontSize: 12,
            lineHeight: 18,
            color: scheme().onSurfaceVariant,
          }}
        >
          {props.detail ?? "当前宿主尚未接入 Otoban WebView 扩展，可在桌面或已集成环境使用。"}
        </Text>
      </View>
    </View>
  );
}

export interface PtiloWebMediaRejectionDialogProps {
  readonly rejectedItems: () => readonly PtiloWebMediaItemModel[];
  readonly isDark: () => boolean;
  readonly onAcknowledge: () => void;
  readonly testID?: string;
}

/** 1:1 port of `showPtiloWebMediaRejectionDialog` (`ptilo_web_media_models.dart` L127-184). */
export function PtiloWebMediaRejectionDialogAdapter(props: PtiloWebMediaRejectionDialogProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const kindLabel = (kind: PtiloWebMediaItemModel["kind"]) => {
    switch (kind) {
      case "video":
        return "视频";
      case "animatedImage":
        return "动图";
      default:
        return "图片";
    }
  };

  return (
    <If when={props.rejectedItems().length > 0}>
      <View
        testID={props.testID ?? "web_media_rejection_dialog"}
        style={{
          padding: 16,
          borderRadius: 20,
          backgroundColor: scheme().surfaceContainer,
          borderWidth: 1,
          borderColor: scheme().outlineVariant,
          maxWidth: 520,
          rowGap: 10,
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: "800", color: scheme().onSurface }}>
          部分媒体无法转交
        </Text>

        <View style={{ flexDirection: "column", rowGap: 8 }}>
          <Each of={props.rejectedItems()} key={(item) => `${item.kind}:${item.url}`}>
            {(item, idx) => (
              <View
                testID={`web-media-rejected-${idx()}`}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  columnGap: 10,
                  paddingVertical: 6,
                  borderTopWidth: idx() > 0 ? 1 : 0,
                  borderColor: scheme().outlineVariant,
                }}
              >
                <DownloadGlyph
                  name={item().kind === "video" ? "video" : "error"}
                  size={18}
                  color={() => scheme().error}
                />
                <View style={{ flex: 1, flexDirection: "column", rowGap: 2 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
                    {`第 ${idx() + 1} 项 · ${kindLabel(item().kind)}`}
                  </Text>
                  <Text style={{ fontSize: 11, lineHeight: 16, color: scheme().onSurfaceVariant }}>
                    {item().localizedRejectionReason()}
                  </Text>
                </View>
              </View>
            )}
          </Each>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <View
            testID="web_media_rejection_ack"
            role="button"
            onPress={props.onAcknowledge}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 7,
              borderRadius: 999,
              backgroundColor: scheme().primaryContainer,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onPrimaryContainer }}>
              知道了
            </Text>
          </View>
        </View>
      </View>
    </If>
  );
}

export interface PtiloBrowserTabViewProps {
  readonly active: () => boolean;
  readonly isDark: () => boolean;
  readonly initialUrl?: string | null;
  readonly onOpenTransferableUrls?: (urls: readonly string[]) => void;
  readonly onRejectedItems?: (items: readonly PtiloWebMediaItemModel[]) => void;
  readonly onExitBrowser?: () => void;
  readonly testID?: string;
}

/**
 * 1:1 behavioral port of `PtiloBrowserTabView` (`ptilo_browser_tab_view.dart`):
 * - Lazily mounts only when `active()` becomes true for the first time
 * - Retains mounted state across subsequent tab switches (`active() === false`)
 * - Guards against invalid initial URLs (`userInfo`, non-http schemes)
 * - Releases transient headers whenever scan results are rejected or inactive
 */
export function PtiloBrowserTabViewAdapter(props: PtiloBrowserTabViewProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const hasMountedOnce = signal(false);

  effect(() => {
    if (props.active() && !hasMountedOnce()) {
      hasMountedOnce.set(true);
    }
  });

  const urlValid = () => isValidPtiloBrowserInitialUrl(props.initialUrl);

  return (
    <View testID={props.testID ?? "ptilo_browser_tab_view"}>
      <If when={hasMountedOnce()}>
        <View
          testID="ptilo_browser_tab_mounted"
          style={{
            padding: 12,
            borderRadius: 16,
            backgroundColor: scheme().surfaceContainerLow,
            borderWidth: 1,
            borderColor: scheme().outlineVariant,
            rowGap: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
            <Text style={{ flex: 1, fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
              {urlValid()
                ? (props.initialUrl?.trim() || "搜索或输入网址")
                : "无效初始地址（已拦截）"}
            </Text>
            {props.onExitBrowser ? (
              <View
                testID="ptilo_browser_exit_btn"
                role="button"
                onPress={props.onExitBrowser}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: scheme().surfaceContainerHigh,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>
                  退出浏览器
                </Text>
              </View>
            ) : null}
          </View>
          <PtiloBrowserUnavailableStateAdapter isDark={props.isDark} />
        </View>
      </If>
    </View>
  );
}

/**
 * Isolated helper mirroring `_PtiloBrowserTabViewState._select` re-entry & header-release semantics.
 */
export function processPtiloWebMediaSelection(opts: {
  readonly active: boolean;
  readonly sending: boolean;
  readonly selection: PtiloWebMediaScanResultModel;
  readonly onOpenTransferable: (items: readonly PtiloWebMediaItemModel[]) => void;
  readonly onShowRejections: (items: readonly PtiloWebMediaItemModel[]) => void;
}): { readonly accepted: number; readonly rejected: number; readonly ignored: boolean } {
  if (!opts.active || opts.sending) {
    opts.selection.releaseSourceHeaders();
    return { accepted: 0, rejected: 0, ignored: true };
  }
  const transferable = opts.selection.transferableItems;
  const rejected = opts.selection.rejectedItems;
  try {
    if (rejected.length > 0) {
      opts.onShowRejections(rejected);
    }
    if (transferable.length > 0) {
      opts.onOpenTransferable(transferable);
    }
    return { accepted: transferable.length, rejected: rejected.length, ignored: false };
  } finally {
    opts.selection.releaseSourceHeaders();
  }
}
