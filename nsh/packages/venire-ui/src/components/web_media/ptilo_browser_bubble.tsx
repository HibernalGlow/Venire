// Rewrite of vendor/ptilo/flutter/lib/features/web_media/ptilo_browser_bubble.dart
import { signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, IconButton } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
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
      accessibilityLabel={tr("ingest.browser_controls_a11y")}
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
        accessibilityLabel={floating ? tr("ingest.browser_to_fullscreen_a11y") : tr("ingest.browser_to_floating_a11y")}
        onPress={() => props.onToggleFloating?.()}
      >
        <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSecondaryContainer }}>
          {floating ? tr("ingest.browser_fullscreen") : tr("ingest.browser_floating")}
        </Text>
      </IconButton>
      <IconButton
        testID="ptilo-browser-minimize"
        variant="tonal"
        size="small"
        accessibilityLabel={tr("ingest.browser_minimize_a11y")}
        onPress={() => props.onMinimizeBubble?.()}
      >
        <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSecondaryContainer }}>
          {tr("common.collapse")}
        </Text>
      </IconButton>
      <IconButton
        testID="ptilo-browser-close"
        variant="outlined"
        size="small"
        accessibilityLabel={tr("ingest.browser_close_a11y")}
        onPress={handleClose}
      >
        <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
          {tr("common.close")}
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
      accessibilityLabel={tr("ingest.browser_content_a11y")}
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
        accessibilityLabel={validUrl ? tr("ingest.browser_ready_a11y") : tr("ingest.browser_invalid_url_a11y")}
        label={validUrl ? "Web Media" : tr("ingest.browser_url_restricted")}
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
        {validUrl ? tr("ingest.browser_ready_title") : tr("ingest.browser_blocked_title")}
      </Text>
      <Text
        style={{
          fontSize: 12.5,
          color: scheme().onSurfaceVariant,
          textAlign: "center",
        }}
      >
        {validUrl
          ? safeInitialUrl ?? tr("ingest.browser_blank_hint")
          : tr("ingest.browser_http_only_hint")}
      </Text>
      {showFullscreenActions && !compactFullscreen ? renderBubbleActions() : null}
      {props.onCloseBubble ? (
        <Button
          testID="ptilo-browser-bubble-exit-btn"
          variant="text"
          size="small"
          label={tr("ingest.browser_exit")}
          accessibilityLabel={tr("ingest.browser_exit_a11y")}
          onPress={handleClose}
        />
      ) : null}
    </Card>
  );

  return (
    <View
      testID="ptilo-browser-bubble"
      accessibilityLabel={tr("ingest.browser_workspace_a11y")}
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
          accessibilityLabel={tr("ingest.browser_compact_controls_a11y")}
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
          accessibilityLabel={tr("ingest.browser_download_toast_a11y", { message: props.downloadStatusMessage })}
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
