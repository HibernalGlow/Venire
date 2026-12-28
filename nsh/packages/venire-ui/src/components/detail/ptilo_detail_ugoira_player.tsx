// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_ugoira_player.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloDetailUgoiraPlayerProps {
  readonly illustId?: number;
  readonly frameCount?: number;
  readonly initialFrame?: number;
  readonly initialPlaying?: boolean;
  readonly initialSpeed?: number;
  readonly overlay?: boolean;
  readonly loading?: boolean;
  readonly failed?: boolean;
  readonly fallback?: unknown;
  readonly onPlayingChanged?: (playing: boolean) => void;
  readonly onFrameChanged?: (frame: number) => void;
  readonly onSpeedChanged?: (speed: number) => void;
  readonly onRetry?: () => void;
}

const SPEED_OPTIONS = [0.5, 1, 1.5, 2] as const;

export function PtiloDetailUgoiraPlayerLayout(props: PtiloDetailUgoiraPlayerProps) {
  const theme = useVenireExpressiveTheme();
  const playing = signal(props.initialPlaying ?? true);
  const frame = signal(props.initialFrame ?? 0);
  const speed = signal(props.initialSpeed ?? 1);
  const totalFrames = Math.max(1, props.frameCount ?? 12);
  const overlay = Boolean(props.overlay);

  const controls = (
    <Card
      variant="filled"
      radius={18}
      containerColor={theme().scheme.surfaceContainerHighest}
    >
      <View
        style={{
          paddingHorizontal: 10,
          paddingVertical: 8,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Pressable
          onPress={() => {
            const next = !playing();
            playing.set(next);
            props.onPlayingChanged?.(next);
          }}
          style={() => ({
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: theme().scheme.primaryContainer,
          })}
        >
          <Text style={() => ({ fontSize: 11, fontWeight: "700", color: theme().scheme.onPrimaryContainer })}>
            {playing() ? "暂停" : "播放"}
          </Text>
        </Pressable>

        <Text style={() => ({ flex: 1, fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
          {`帧 ${frame() + 1} / ${totalFrames}`}
        </Text>

        <View style={{ flexDirection: "row", gap: 4 }}>
          <Each of={SPEED_OPTIONS} key={(s) => String(s)}>
            {(s) => {
              const active = () => Math.abs(speed() - s) < 0.05;
              return (
                <Pressable
                  onPress={() => {
                    speed.set(s);
                    props.onSpeedChanged?.(s);
                  }}
                  style={() => ({
                    paddingHorizontal: 7,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: active()
                      ? theme().scheme.secondaryContainer
                      : theme().scheme.surfaceContainerHigh,
                  })}
                >
                  <Text
                    style={() => ({
                      fontSize: 10,
                      fontWeight: active() ? "700" : "500",
                      color: active()
                        ? theme().scheme.onSecondaryContainer
                        : theme().scheme.onSurfaceVariant,
                    })}
                  >
                    {`${s}x`}
                  </Text>
                </Pressable>
              );
            }}
          </Each>
        </View>
      </View>
    </Card>
  );

  return (
    <View style={{ flexDirection: "column", gap: overlay ? 0 : 8 }}>
      <View
        style={() => ({
          minHeight: 160,
          borderRadius: 16,
          padding: 12,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme().scheme.surfaceContainerLow,
        })}
      >
        <Show
          when={() => Boolean(props.fallback)}
          fallback={
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <DetailGlyph name="layers" size={18} color={() => theme().scheme.primary} />
              <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
                {props.illustId ? `动图预览 #${props.illustId}` : "动图预览"}
              </Text>
            </View>
          }
        >
          {props.fallback}
        </Show>
      </View>

      <Show
        when={() => Boolean(props.failed)}
        fallback={
          <Show
            when={() => Boolean(props.loading)}
            fallback={controls}
          >
            <View style={{ alignItems: "center", paddingVertical: 8 }}>
              <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
                正在解码动图帧…
              </Text>
            </View>
          </Show>
        }
      >
        <Button variant="tonal" onPress={() => props.onRetry?.()}>
          重试加载动图
        </Button>
      </Show>
    </View>
  );
}

export function Tree_ptiloDetailPreview(props: PtiloDetailUgoiraPlayerProps) {
  return <PtiloDetailUgoiraPlayerLayout {...props} />;
}

export function Tree__PtiloDetailUgoiraPlayerState_build(
  props: PtiloDetailUgoiraPlayerProps,
) {
  return <PtiloDetailUgoiraPlayerLayout {...props} />;
}

export function Tree__PtiloDetailUgoiraPlayerState__layout(
  props: PtiloDetailUgoiraPlayerProps,
) {
  return <PtiloDetailUgoiraPlayerLayout {...props} />;
}
