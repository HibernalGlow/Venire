// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/translation/ptilo_translation_route_editor.dart

import { Each, Pressable, Show, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive";
import { DetailGlyph } from "../DetailGlyph";

export interface PtiloTranslationPriorityItem {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly enabled?: boolean;
}

export interface PtiloTranslationPriorityListProps {
  readonly items?: readonly PtiloTranslationPriorityItem[];
  readonly onSelectItem?: (id: string) => void;
}

export function PtiloTranslationPriorityList(
  props: PtiloTranslationPriorityListProps,
) {
  const theme = useVenireExpressiveTheme();
  const items = () => props.items ?? [];

  return (
    <View style={{ flexDirection: "column", gap: 4 }}>
      <Each of={items()} key={(item, idx) => `${item.id}_${idx}`}>
        {(item) => (
          <Pressable
            role="button"
            accessibilityLabel={item.enabled ? `已启用：${item.label}` : item.label}
            onPress={() => props.onSelectItem?.(item.id)}
            style={{
              paddingVertical: 6,
              paddingHorizontal: 4,
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
            }}
          >
            <View style={{ flex: 1, gap: 1 }}>
              <Text
                style={() => ({
                  fontSize: 13,
                  fontWeight: "600",
                  color: theme().colors.onSurface,
                })}
              >
                {item.label}
              </Text>
              <Show when={() => Boolean(item.description)}>
                <Text
                  style={() => ({
                    fontSize: 11,
                    color: theme().colors.onSurfaceVariant,
                  })}
                >
                  {item.description ?? ""}
                </Text>
              </Show>
            </View>
            <Show when={() => Boolean(item.enabled)}>
              <DetailGlyph
                name="check"
                size={16}
                color={() => theme().colors.primary}
              />
            </Show>
          </Pressable>
        )}
      </Each>
    </View>
  );
}

export interface PtiloTranslationRouteEditorProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly availableEngines?: readonly PtiloTranslationPriorityItem[];
  readonly routeOrder?: readonly string[];
  readonly activePolicy?: string;
  readonly hintText?: string;
  readonly onToggleEngine?: (id: string) => void;
  readonly onMoveEngine?: (from: number, to: number) => void;
  readonly onRemoveEngine?: (id: string) => void;
  readonly onReset?: () => void;
}

export function PtiloTranslationRouteEditor(
  props: PtiloTranslationRouteEditorProps,
) {
  const theme = useVenireExpressiveTheme();
  const engines = () => props.availableEngines ?? [];
  const route = () => props.routeOrder ?? [];
  const engineLabel = (id: string) =>
    engines().find((item) => item.id === id)?.label ?? id;

  return (
    <View style={{ flexDirection: "column", gap: 8 }}>
      <View style={{ flexDirection: "column", gap: 2 }}>
        <Text
          style={() => ({
            fontSize: 13,
            fontWeight: "700",
            color: theme().colors.onSurface,
          })}
        >
          {props.title ?? "翻译引擎路由"}
        </Text>
        <Show when={() => Boolean(props.subtitle)}>
          <Text
            style={() => ({
              fontSize: 11,
              color: theme().colors.onSurfaceVariant,
            })}
          >
            {props.subtitle ?? ""}
          </Text>
        </Show>
      </View>

      <Show when={() => engines().length > 0}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each of={engines()} key={(item, idx) => `${item.id}_${idx}`}>
            {(item) => {
              const selected = () => route().includes(item.id);
              return (
                <Chip
                  selected={selected()}
                  onPress={() => props.onToggleEngine?.(item.id)}
                >
                  {item.label}
                </Chip>
              );
            }}
          </Each>
        </View>
      </Show>

      <Show when={() => route().length > 0}>
        <Card
          variant="filled"
          radius={14}
          containerColor={theme().colors.surfaceContainer}
        >
          <View style={{ padding: 8, flexDirection: "column", gap: 6 }}>
            <Each of={route()} key={(id, idx) => `${id}_${idx}`}>
              {(id, idx) => (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingHorizontal: 6,
                    paddingVertical: 4,
                  }}
                >
                  <View
                    style={() => ({
                      width: 22,
                      height: 22,
                      borderRadius: 999,
                      backgroundColor: theme().colors.primaryContainer,
                      alignItems: "center",
                      justifyContent: "center",
                    })}
                  >
                    <Text
                      style={() => ({
                        fontSize: 11,
                        fontWeight: "700",
                        color: theme().colors.onPrimaryContainer,
                      })}
                    >
                      {String(idx + 1)}
                    </Text>
                  </View>
                  <Text
                    style={() => ({
                      flex: 1,
                      fontSize: 12,
                      fontWeight: "600",
                      color: theme().colors.onSurface,
                    })}
                  >
                    {engineLabel(id)}
                  </Text>
                  <Pressable
                    role="button"
                    accessibilityLabel={`上移${engineLabel(id)}`}
                    disabled={idx === 0}
                    onPress={() => props.onMoveEngine?.(idx, idx - 1)}
                    style={{ padding: 4, opacity: idx === 0 ? 0.35 : 1 }}
                  >
                    <DetailGlyph
                      name="chevronUp"
                      size={15}
                      color={() => theme().colors.onSurfaceVariant}
                    />
                  </Pressable>
                  <Pressable
                    role="button"
                    accessibilityLabel={`下移${engineLabel(id)}`}
                    disabled={idx >= route().length - 1}
                    onPress={() => props.onMoveEngine?.(idx, idx + 1)}
                    style={{ padding: 4, opacity: idx >= route().length - 1 ? 0.35 : 1 }}
                  >
                    <DetailGlyph
                      name="chevronDown"
                      size={15}
                      color={() => theme().colors.onSurfaceVariant}
                    />
                  </Pressable>
                  <Pressable
                    role="button"
                    accessibilityLabel={`移除${engineLabel(id)}`}
                    onPress={() => props.onRemoveEngine?.(id)}
                    style={{ padding: 4 }}
                  >
                    <DetailGlyph
                      name="close"
                      size={14}
                      color={() => theme().colors.onSurfaceVariant}
                    />
                  </Pressable>
                </View>
              )}
            </Each>
          </View>
        </Card>
      </Show>

      <Show when={() => Boolean(props.onReset)}>
        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <Button variant="text" onPress={() => props.onReset?.()}>
            恢复默认路由
          </Button>
        </View>
      </Show>

      <Show when={() => Boolean(props.hintText)}>
        <Text
          style={() => ({
            fontSize: 11,
            color: theme().colors.onSurfaceVariant,
          })}
        >
          {props.hintText ?? ""}
        </Text>
      </Show>
    </View>
  );
}

export function Tree_PtiloTranslationPriorityList_build(
  props: PtiloTranslationPriorityListProps,
) {
  return <PtiloTranslationPriorityList {...props} />;
}

export function Tree__RouteEditorState_build_action(props: {
  icon?: "chevronUp" | "chevronDown" | "close";
  disabled?: boolean;
  onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={
        props.icon === "chevronDown"
          ? "下移翻译引擎"
          : props.icon === "close"
            ? "移除翻译引擎"
            : "上移翻译引擎"
      }
      disabled={Boolean(props.disabled)}
      onPress={() => props.onPress?.()}
      style={{ padding: 4, opacity: props.disabled ? 0.35 : 1 }}
    >
      <DetailGlyph
        name={props.icon ?? "chevronUp"}
        size={15}
        color={() => theme().colors.onSurfaceVariant}
      />
    </Pressable>
  );
}

export function Tree__RouteEditorState_build(
  props: PtiloTranslationRouteEditorProps,
) {
  return <PtiloTranslationRouteEditor {...props} />;
}
