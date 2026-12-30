/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_fushi_media_player_pane.dart`.
 *
 * Fushi media player settings & debug pane with surface stage, source selector,
 * diagnostic summary card, and fullscreen trigger.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloFushiMediaPlayerPaneProps {
  readonly title?: string;
  readonly sourceUrl?: string;
  readonly engineLabel?: string;
  readonly statusLabel?: string;
  readonly isPlaying?: boolean;
  readonly onOpenFullscreen?: () => void;
  readonly onLoadSource?: () => void;
  readonly onTogglePlay?: () => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

/** Fullscreen launch button action. */
export function Tree__PtiloFushiMediaPlayerPaneState__openFullscreen(
  props: { readonly onOpenFullscreen?: () => void } = {},
): JSX.Element {
  const canOpen = Boolean(props.onOpenFullscreen);

  return (
    <Button
      variant="tonal"
      size="extraSmall"
      shape="round"
      disabled={!canOpen}
      accessibilityLabel="全屏播放"
      accessibilityState={{ disabled: !canOpen }}
      onPress={() => props.onOpenFullscreen?.()}
    >
      全屏
    </Button>
  );
}

/** Video playback surface placeholder container. */
export function Tree__PtiloFushiMediaPlayerPaneState__buildSurface(
  props: { readonly statusLabel?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID="ptilo_fushi_media_surface"
      style={{
        height: 180,
        paddingHorizontal: 16,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHighest,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: "600",
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {props.statusLabel ?? "Fushi 媒体渲染面就绪"}
      </Text>
    </View>
  );
}

/** Media source configuration card. */
export function Tree__PtiloFushiMediaPlayerPaneState__buildSourceCard(
  props: { readonly sourceUrl?: string; readonly onLoadSource?: () => void } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 6,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: "700",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          媒体源
        </Text>
        {props.onLoadSource ? (
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel="载入媒体源"
            accessibilityState={{ disabled: false }}
            onPress={() => props.onLoadSource?.()}
          >
            载入
          </Button>
        ) : null}
      </View>
      <Text
        style={{
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {props.sourceUrl ?? "未选择流媒体源"}
      </Text>
    </View>
  );
}

/** Playback stage card uniting surface and transport controls. */
export function Tree__PtiloFushiMediaPlayerPaneState__buildStageCard(
  props: PtiloFushiMediaPlayerPaneProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const playActionLabel =
    props.isPlaying === undefined ? "播放/暂停" : props.isPlaying ? "暂停" : "播放";

  return (
    <View
      style={{
        padding: 12,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Tree__PtiloFushiMediaPlayerPaneState__buildSurface statusLabel={props.statusLabel} />
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          {`引擎：${props.engineLabel ?? "Fushi"}`}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {props.onTogglePlay ? (
            <Button
              variant="filled"
              size="extraSmall"
              shape="round"
              accessibilityLabel={playActionLabel}
              accessibilityState={
                props.isPlaying === undefined ? { disabled: false } : { checked: props.isPlaying }
              }
              onPress={() => props.onTogglePlay?.()}
            >
              {playActionLabel}
            </Button>
          ) : null}
          <Tree__PtiloFushiMediaPlayerPaneState__openFullscreen
            onOpenFullscreen={props.onOpenFullscreen}
          />
        </View>
      </View>
    </View>
  );
}

/** Diagnostic summary card attached to the media player pane. */
export function Tree__PtiloFushiMediaPlayerPaneState__buildDiagnosticCard(
  props: { readonly children?: JSX.Element; readonly title?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 8,
      }}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: "700",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {props.title ?? "播放诊断"}
      </Text>
      {props.children ?? (
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          暂无活跃遥测数据
        </Text>
      )}
    </View>
  );
}

/** Anchor header row for the pane layout. */
export function Tree__PtiloFushiMediaPlayerPaneState__buildPane_anchor(
  props: { readonly title?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <Text
      style={{
        fontSize: 16,
        fontWeight: "700",
        color: theme().colors.onSurface,
        flexShrink: 1,
      }}
    >
      {props.title ?? "媒体与播放"}
    </Text>
  );
}

/** Complete inner pane stack. */
export function Tree__PtiloFushiMediaPlayerPaneState__buildPane(
  props: PtiloFushiMediaPlayerPaneProps = {},
): JSX.Element {
  return (
    <View style={{ rowGap: 12 }}>
      <Tree__PtiloFushiMediaPlayerPaneState__buildPane_anchor title={props.title} />
      <Divider />
      <Tree__PtiloFushiMediaPlayerPaneState__buildStageCard {...props} />
      <Tree__PtiloFushiMediaPlayerPaneState__buildSourceCard
        sourceUrl={props.sourceUrl}
        onLoadSource={props.onLoadSource}
      />
      <Tree__PtiloFushiMediaPlayerPaneState__buildDiagnosticCard>
        {props.children}
      </Tree__PtiloFushiMediaPlayerPaneState__buildDiagnosticCard>
    </View>
  );
}

/** Root Fushi media player settings pane. */
export function Tree__PtiloFushiMediaPlayerPaneState_build(
  props: PtiloFushiMediaPlayerPaneProps = {},
): JSX.Element {
  return (
    <View testID={props.testID ?? "ptilo_fushi_media_player_pane"} style={{ rowGap: 10 }}>
      <Tree__PtiloFushiMediaPlayerPaneState__buildPane {...props} />
    </View>
  );
}
