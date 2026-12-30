// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_novel_external_open.dart

import { Show, signal, Text, View } from "nsh";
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
      <View
        accessibilityLabel={busy ? "正在打开外部程序" : "用外部程序打开小说"}
        accessibilityState={{ expanded: menuOpen(), busy, disabled: busy }}
        onClick={() => { if (!(busy)) { menuOpen.set(!menuOpen()); } }}
        style={() => ({
            cursor: (busy) ? "default" : "pointer",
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
      </View>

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
            <View
              accessibilityLabel="用系统默认程序打开小说"
              accessibilityState={{ disabled: busy }}
              onClick={() => runAndClose(props.onOpenDefault)}
              style={{
            cursor: "pointer",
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
            </View>

            <Show
              when={() => supportsCustom}
              fallback={
                <View
                  accessibilityLabel="选择其他程序打开小说"
                  accessibilityState={{ disabled: busy }}
                  onClick={() => runAndClose(props.onOpenChooser)}
                  style={{
            cursor: "pointer",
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
                </View>
              }
            >
              <Show when={() => savedName.length > 0}>
                <View
                  accessibilityLabel={`用指定程序打开：${savedName}`}
                  accessibilityState={{ disabled: busy }}
                  onClick={() => runAndClose(props.onOpenSavedProgram)}
                  style={{
            cursor: "pointer",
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
                </View>
              </Show>

              <View
                accessibilityLabel={savedName.length > 0 ? "更换指定程序并打开" : "选择指定程序打开"}
                accessibilityState={{ disabled: busy }}
                onClick={() => runAndClose(props.onPickProgram)}
                style={{
            cursor: "pointer",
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
              </View>

              <Show when={() => savedName.length > 0}>
                <View
                  accessibilityLabel="清除已记住的指定程序"
                  accessibilityState={{ disabled: busy }}
                  onClick={() => runAndClose(props.onClearProgram)}
                  style={{
            cursor: "pointer",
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
                </View>
              </Show>
            </Show>

            <Divider />

            <View
              accessibilityLabel="在系统默认浏览器中打开原网页"
              accessibilityState={{ disabled: busy }}
              onClick={() => runAndClose(props.onOpenWebDefault)}
              style={{
            cursor: "pointer",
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
            </View>

            <Show when={() => supportsCustom && savedName.length > 0}>
              <View
                accessibilityLabel={`用指定程序打开原网页：${savedName}`}
                accessibilityState={{ disabled: busy }}
                onClick={() => runAndClose(props.onOpenWebSavedProgram)}
                style={{
            cursor: "pointer",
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
              </View>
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
