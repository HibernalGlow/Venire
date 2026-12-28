// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/translation/ptilo_detail_translation_credentials.dart
// 安全约束：翻译凭据仅保存在组件内存信号中，提交或取消时立即清空，零明文落盘、零日志输出。

import { Show, Text, View, createSignal } from "nsh";
import { Button, Card, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive";
import { DetailGlyph } from "../DetailGlyph";

export type TranslationCloudEngine = "baidu" | "microsoft";

export interface TranslationCloudCredentialsInput {
  readonly account: string;
  readonly secret: string;
}

export interface PtiloCloudCredentialsDialogProps {
  readonly engine?: TranslationCloudEngine;
  readonly hintText?: string;
  readonly onCancel?: () => void;
  readonly onSubmit?: (credentials: TranslationCloudCredentialsInput) => void;
}

export function PtiloCloudCredentialsDialog(
  props: PtiloCloudCredentialsDialogProps,
) {
  const theme = useVenireExpressiveTheme();
  const [account, setAccount] = createSignal("");
  const [secret, setSecret] = createSignal("");
  const [errorText, setErrorText] = createSignal("");

  const isBaidu = () => (props.engine ?? "baidu") === "baidu";
  const clearEphemeralState = () => {
    setAccount("");
    setSecret("");
    setErrorText("");
  };

  const handleCancel = () => {
    clearEphemeralState();
    props.onCancel?.();
  };

  const handleSubmit = () => {
    const trimmedAccount = account().trim();
    const trimmedSecret = secret().trim();
    if (isBaidu() && trimmedAccount.length === 0) {
      setErrorText("请填写百度翻译 App ID");
      return;
    }
    if (trimmedSecret.length === 0) {
      setErrorText(isBaidu() ? "请填写百度翻译密钥" : "请填写 Microsoft 翻译密钥");
      return;
    }
    const payload: TranslationCloudCredentialsInput = {
      account: trimmedAccount,
      secret: trimmedSecret,
    };
    clearEphemeralState();
    props.onSubmit?.(payload);
  };

  return (
    <Card
      variant="elevated"
      radius={24}
      containerColor={theme().scheme.surfaceContainerHigh}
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
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <DetailGlyph name="translate" size={18} color={() => theme().scheme.primary} />
          <Text
            style={() => ({
              fontSize: 16,
              fontWeight: "700",
              color: theme().scheme.onSurface,
            })}
          >
            {isBaidu() ? "配置百度翻译凭据" : "配置 Microsoft 翻译凭据"}
          </Text>
        </View>

        <Text
          style={() => ({
            fontSize: 12,
            color: theme().scheme.onSurfaceVariant,
          })}
        >
          {props.hintText ??
            "凭据仅在提交时传递给安全存储通道，本组件不会明文落盘或写入日志。"}
        </Text>

        <TextField
          label={isBaidu() ? "App ID" : "区域（可选，如 eastasia）"}
          value={account()}
          onChange={(event) => {
            setAccount(String(event.value ?? ""));
            if (errorText()) setErrorText("");
          }}
        />

        <TextField
          label={isBaidu() ? "Secret Key" : "Subscription Key"}
          value={secret()}
          secureTextEntry
          onChange={(event) => {
            setSecret(String(event.value ?? ""));
            if (errorText()) setErrorText("");
          }}
        />

        <Show when={() => errorText().length > 0}>
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "600",
              color: theme().scheme.error,
            })}
          >
            {errorText()}
          </Text>
        </Show>

        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8, paddingTop: 4 }}>
          <Button variant="text" onPress={handleCancel}>
            取消
          </Button>
          <Button variant="filled" onPress={handleSubmit}>
            应用
          </Button>
        </View>
      </View>
    </Card>
  );
}

export function Tree__CloudCredentialsDialogState_build(
  props: PtiloCloudCredentialsDialogProps,
) {
  return <PtiloCloudCredentialsDialog {...props} />;
}
