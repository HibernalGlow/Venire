// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/translation/ptilo_detail_translation_action.dart

import { Pressable, Show, Text, View, createSignal } from "nsh";
import { Button, Card, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive";
import { DetailGlyph } from "../DetailGlyph";

export interface PtiloDetailTranslateActionProps {
  readonly busy?: boolean;
  readonly active?: boolean;
  readonly compact?: boolean;
  readonly tooltip?: string;
  readonly onTranslate?: () => void;
  readonly onOpenMenu?: () => void;
}

export function PtiloDetailTranslateAction(
  props: PtiloDetailTranslateActionProps,
) {
  const theme = useVenireExpressiveTheme();
  const busy = () => Boolean(props.busy);
  const active = () => Boolean(props.active);

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
      <Pressable
        role="button"
        disabled={busy()}
        onPress={() => {
          if (!busy()) props.onTranslate?.();
        }}
        style={() => ({
          height: props.compact ? 32 : 36,
          paddingHorizontal: props.compact ? 8 : 10,
          borderRadius: props.onOpenMenu ? 10 : 999,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          backgroundColor: active()
            ? theme().colors.primaryContainer
            : theme().colors.surfaceContainerHigh,
        })}
      >
        <Show
          when={() => busy()}
          fallback={
            <DetailGlyph
              name="translate"
              size={16}
              color={() =>
                active()
                  ? theme().colors.onPrimaryContainer
                  : theme().colors.onSurface
              }
            />
          }
        >
          <View
            style={() => ({
              width: 14,
              height: 14,
              borderRadius: 999,
              borderWidth: 2,
              borderColor: active()
                ? theme().colors.onPrimaryContainer
                : theme().colors.primary,
            })}
          />
        </Show>
        <Show when={() => !props.compact}>
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "600",
              color: active()
                ? theme().colors.onPrimaryContainer
                : theme().colors.onSurface,
            })}
          >
            {props.tooltip ?? (active() ? "显示原文" : "翻译")}
          </Text>
        </Show>
      </Pressable>

      <Show when={() => Boolean(props.onOpenMenu)}>
        <Pressable
          role="button"
          onPress={() => props.onOpenMenu?.()}
          style={() => ({
            width: 28,
            height: props.compact ? 32 : 36,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().colors.surfaceContainerHigh,
          })}
        >
          <DetailGlyph
            name="chevronDown"
            size={14}
            color={() => theme().colors.onSurfaceVariant}
          />
        </Pressable>
      </Show>
    </View>
  );
}

export interface PtiloLocalModelDialogProps {
  readonly title?: string;
  readonly description?: string;
  readonly initialEndpoint?: string;
  readonly initialModel?: string;
  readonly onCancel?: () => void;
  readonly onSave?: (endpoint: string, model: string) => void;
}

export function PtiloLocalModelDialog(props: PtiloLocalModelDialogProps) {
  const theme = useVenireExpressiveTheme();
  const [endpoint, setEndpoint] = createSignal(props.initialEndpoint ?? "");
  const [model, setModel] = createSignal(props.initialModel ?? "");
  const [errorText, setErrorText] = createSignal("");

  const hasEmbeddedCredential = (value: string) =>
    /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/\s?#]*:[^/\s?#]*@/.test(value) ||
    /[?&](?:api[_-]?key|access[_-]?token|token|secret|password)=/i.test(value);

  const handleSave = () => {
    const ep = endpoint().trim();
    const md = model().trim();
    if (!ep || !md) {
      setErrorText("请填写本地服务地址和模型名称");
      return;
    }
    if (hasEmbeddedCredential(ep)) {
      setErrorText("服务地址不可包含账号密码或 API Key/Token 参数");
      return;
    }
    setErrorText("");
    props.onSave?.(ep, md);
  };

  return (
    <Card
      variant="elevated"
      radius={24}
      containerColor="surfaceContainerHigh"
    >
      <View
        style={{
          width: 420,
          maxWidth: "100%",
          padding: 20,
          flexDirection: "column",
          gap: 12,
        }}
      >
        <Text
          style={() => ({
            fontSize: 16,
            fontWeight: "700",
            color: theme().colors.onSurface,
          })}
        >
          {props.title ?? "本地翻译模型"}
        </Text>
        <Show when={() => Boolean(props.description)}>
          <Text
            style={() => ({
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
            })}
          >
            {props.description ?? ""}
          </Text>
        </Show>

        <TextField
          label="服务地址"
          value={endpoint()}
          onChange={(event) => setEndpoint(String(event.value ?? ""))}
        />
        <TextField
          label="模型名称"
          value={model()}
          onChange={(event) => setModel(String(event.value ?? ""))}
        />

        <Show when={() => errorText().length > 0}>
          <Text style={() => ({ fontSize: 12, color: theme().colors.error })}>
            {errorText()}
          </Text>
        </Show>

        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Button variant="text" onPress={() => props.onCancel?.()}>
            取消
          </Button>
          <Button variant="filled" onPress={handleSave}>
            应用
          </Button>
        </View>
      </View>
    </Card>
  );
}

export function Tree_PtiloDetailTranslateAction_build(
  props: PtiloDetailTranslateActionProps,
) {
  return <PtiloDetailTranslateAction {...props} />;
}

export function Tree__LocalModelDialogState_build(
  props: PtiloLocalModelDialogProps,
) {
  return <PtiloLocalModelDialog {...props} />;
}
