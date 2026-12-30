// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_novel_external_open.dart

import { Pressable, Show, signal, Text, View } from "nsh";
import { Card, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export const kPtiloExternalNovelProgramSettingKey =
  "ptiloExtensions.externalNovelProgram";

export interface PtiloNovelExternalOpenProps {
  readonly savedProgramName?: string;
  readonly supportsCustomProgram?: boolean;
  readonly busy?: boolean;
  readonly initialMenuOpen?: boolean;
  readonly onOpenDefault?: () => void;
  readonly onOpenSavedProgram?: () => void;
  readonly onPickProgram?: () => void;
  readonly onClearProgram?: () => void;
  readonly onOpenChooser?: () => void;
  readonly onOpenWebDefault?: () => void;
  readonly onOpenWebSavedProgram?: () => void;
}

export function PtiloNovelExternalOpenButton(props: PtiloNovelExternalOpenProps) {
  const theme = useVenireExpressiveTheme();
  const menuOpen = signal(props.initialMenuOpen ?? false);
  const supportsCustom = props.supportsCustomProgram ?? true;
  const savedName = (props.savedProgramName ?? "").trim();
  const busy = Boolean(props.busy);

  const runAndClose = (cb?: () => void) => {
    menuOpen.set(false);
    cb?.();
  };

  return (
    <View style={{ flexDirection: "column", gap: 6, alignItems: "flex-end", minWidth: 0 }}>
      <Pressable
        accessibilityLabel={busy ? "正在打开外部程序" : "用外部程序打开小说"}
        accessibilityState={{ expanded: menuOpen(), busy, disabled: busy }}
        disabled={busy}
        onPress={() => menuOpen.set(!menuOpen())}
        style={() => ({
          width: 40,
          height: 40,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: menuOpen()
            ? theme().scheme.primary
            : theme().scheme.outlineVariant,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme().scheme.surfaceContainerHigh,
          opacity: busy ? 0.6 : 1,
        })}
      >
        <DetailGlyph
          name={busy ? "refresh" : "openExternal"}
          size={18}
          color={() => theme().scheme.onSurfaceVariant}
        />
      </Pressable>

      <Show when={() => menuOpen()}>
        <Card
          variant="filled"
          radius={18}
          containerColor={theme().scheme.surfaceContainerHighest}
        >
          <View
            style={{
              padding: 6,
              minWidth: 200,
              maxWidth: "100%",
              flexDirection: "column",
              gap: 2,
            }}
          >
            <Pressable
              accessibilityLabel="用系统默认程序打开小说"
              accessibilityState={{ disabled: busy }}
              onPress={() => runAndClose(props.onOpenDefault)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                padding: 10,
                borderRadius: 12,
                minWidth: 0,
              }}
            >
              <DetailGlyph name="openExternal" size={16} color={() => theme().scheme.onSurface} />
              <Text style={() => ({ fontSize: 13, flexShrink: 1, color: theme().scheme.onSurface })}>
                用系统默认程序打开小说
              </Text>
            </Pressable>

            <Show
              when={() => supportsCustom}
              fallback={
                <Pressable
                  accessibilityLabel="选择其他程序打开小说"
                  accessibilityState={{ disabled: busy }}
                  onPress={() => runAndClose(props.onOpenChooser)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    padding: 10,
                    borderRadius: 12,
                    minWidth: 0,
                  }}
                >
                  <DetailGlyph name="openExternal" size={16} color={() => theme().scheme.onSurface} />
                  <Text style={() => ({ fontSize: 13, flexShrink: 1, color: theme().scheme.onSurface })}>
                    选择其他程序打开小说…
                  </Text>
                </Pressable>
              }
            >
              <Show when={() => savedName.length > 0}>
                <Pressable
                  accessibilityLabel={`用指定程序打开：${savedName}`}
                  accessibilityState={{ disabled: busy }}
                  onPress={() => runAndClose(props.onOpenSavedProgram)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    padding: 10,
                    borderRadius: 12,
                    minWidth: 0,
                  }}
                >
                  <DetailGlyph name="layers" size={16} color={() => theme().scheme.onSurface} />
                  <Text style={() => ({ fontSize: 13, flexShrink: 1, color: theme().scheme.onSurface })}>
                    {`用指定程序打开 (${savedName})`}
                  </Text>
                </Pressable>
              </Show>

              <Pressable
                accessibilityLabel={savedName.length > 0 ? "更换指定程序并打开" : "选择指定程序打开"}
                accessibilityState={{ disabled: busy }}
                onPress={() => runAndClose(props.onPickProgram)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  padding: 10,
                  borderRadius: 12,
                  minWidth: 0,
                }}
              >
                <DetailGlyph name="book" size={16} color={() => theme().scheme.onSurface} />
                <Text style={() => ({ fontSize: 13, flexShrink: 1, color: theme().scheme.onSurface })}>
                  {savedName.length > 0 ? "更换指定程序并打开…" : "选择指定程序打开…"}
                </Text>
              </Pressable>

              <Show when={() => savedName.length > 0}>
                <Pressable
                  accessibilityLabel="清除已记住的指定程序"
                  accessibilityState={{ disabled: busy }}
                  onPress={() => runAndClose(props.onClearProgram)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    padding: 10,
                    borderRadius: 12,
                    minWidth: 0,
                  }}
                >
                  <DetailGlyph name="close" size={16} color={() => theme().scheme.error} />
                  <Text style={() => ({ fontSize: 13, flexShrink: 1, color: theme().scheme.error })}>
                    清除已记住的指定程序
                  </Text>
                </Pressable>
              </Show>
            </Show>

            <Divider />

            <Pressable
              accessibilityLabel="在系统默认浏览器中打开原网页"
              accessibilityState={{ disabled: busy }}
              onPress={() => runAndClose(props.onOpenWebDefault)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                padding: 10,
                borderRadius: 12,
                minWidth: 0,
              }}
            >
              <DetailGlyph name="openExternal" size={16} color={() => theme().scheme.onSurface} />
              <Text style={() => ({ fontSize: 13, flexShrink: 1, color: theme().scheme.onSurface })}>
                在系统默认浏览器中打开原网页
              </Text>
            </Pressable>

            <Show when={() => supportsCustom && savedName.length > 0}>
              <Pressable
                accessibilityLabel={`用指定程序打开原网页：${savedName}`}
                accessibilityState={{ disabled: busy }}
                onPress={() => runAndClose(props.onOpenWebSavedProgram)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  padding: 10,
                  borderRadius: 12,
                  minWidth: 0,
                }}
              >
                <DetailGlyph name="openExternal" size={16} color={() => theme().scheme.onSurface} />
                <Text style={() => ({ fontSize: 13, flexShrink: 1, color: theme().scheme.onSurface })}>
                  {`用指定程序打开原网页 (${savedName})`}
                </Text>
              </Pressable>
            </Show>
          </View>
        </Card>
      </Show>
    </View>
  );
}

export function Tree__PtiloNovelExternalOpenButtonState_build(
  props: PtiloNovelExternalOpenProps,
) {
  return <PtiloNovelExternalOpenButton {...props} />;
}
