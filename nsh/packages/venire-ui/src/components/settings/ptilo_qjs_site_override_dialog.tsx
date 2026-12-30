/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_qjs_site_override_dialog.dart`.
 *
 * Site script override editor, script import dialog, and URL prompt field.
 */

import { Text, TextInput, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree_PtiloExpressiveDialogShell_build } from "./ptilo_expressive_dialog_shell";

/** Inline network URL prompt input field. */
export function Tree__promptNetworkUrl(
  props: {
    readonly value?: string;
    readonly placeholder?: string;
    readonly accessibilityLabel?: string;
    readonly onChange?: (next: string) => void;
    readonly onSubmit?: (url: string) => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const [url, setUrl] = signal(props.value ?? "");

  return (
    <TextInput
      value={props.value ?? url()}
      placeholder={props.placeholder ?? "输入脚本地址"}
      accessibilityLabel={props.accessibilityLabel ?? "脚本地址"}
      accessibilityState={{ disabled: false }}
      onChange={(next) => {
        setUrl(next);
        props.onChange?.(next);
      }}
      onSubmit={() => props.onSubmit?.(props.value ?? url())}
      style={{
        height: 38,
        paddingHorizontal: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        backgroundColor: theme().colors.surfaceContainerLowest,
        color: theme().colors.onSurface,
        fontSize: 13,
        minWidth: 0,
        flexShrink: 1,
      }}
    />
  );
}

/** Form body for editing a site override configuration. */
export function Tree__PtiloQjsSiteOverrideDialogState_build(
  props: {
    readonly siteId?: string;
    readonly baseUrl?: string;
    readonly onSave?: (baseUrl: string) => void;
    readonly onClose?: () => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const [baseUrl, setBaseUrl] = signal(props.baseUrl ?? "");
  const trimmedBaseUrl = () => baseUrl().trim();
  const isEmpty = () => trimmedBaseUrl().length === 0;
  const hasInvalidScheme = () =>
    !isEmpty() &&
    !trimmedBaseUrl().startsWith("http://") &&
    !trimmedBaseUrl().startsWith("https://");
  const siteLabel = () => {
    const raw = props.siteId?.trim();
    return raw ? raw : "自定义站点";
  };

  return (
    <View
      accessibilityLabel={`站点 ${siteLabel()} 覆盖配置`}
      style={{ rowGap: 10 }}
    >
      <Text
        style={{
          fontSize: 12,
          color: theme().colors.onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {`目标站点：${siteLabel()}`}
      </Text>
      <Tree__promptNetworkUrl
        value={baseUrl()}
        placeholder="覆盖的基础地址（可选）"
        accessibilityLabel="覆盖的基础地址"
        onChange={setBaseUrl}
      />
      {hasInvalidScheme() ? (
        <Text
          accessibilityLabel="覆盖地址格式提示"
          style={{
            fontSize: 12,
            color: theme().colors.error,
            flexShrink: 1,
          }}
        >
          提示：建议填写 http:// 或 https:// 开头的完整地址
        </Text>
      ) : isEmpty() ? (
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          留空保存将恢复默认镜像地址
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          gap: 8,
        }}
      >
        <Button
          variant="text"
          size="small"
          accessibilityLabel="取消编辑站点覆盖"
          accessibilityState={{ disabled: false }}
          onPress={() => props.onClose?.()}
        >
          取消
        </Button>
        <Button
          variant="filled"
          size="small"
          shape="round"
          accessibilityLabel="保存站点覆盖"
          accessibilityState={{ disabled: false }}
          onPress={() => {
            props.onSave?.(trimmedBaseUrl());
            props.onClose?.();
          }}
        >
          保存
        </Button>
      </View>
    </View>
  );
}

/** Form body for importing a site script from URL. */
export function Tree__PtiloQjsSiteImportDialogState_build(
  props: {
    readonly onImport?: (url: string) => void;
    readonly onClose?: () => void;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const [url, setUrl] = signal("");
  const trimmedUrl = () => url().trim();
  const isEmpty = () => trimmedUrl().length === 0;
  const hasInvalidScheme = () =>
    !isEmpty() && !trimmedUrl().startsWith("http://") && !trimmedUrl().startsWith("https://");

  return (
    <View accessibilityLabel="导入站点脚本表单" style={{ rowGap: 10 }}>
      <Tree__promptNetworkUrl
        value={url()}
        accessibilityLabel="脚本地址"
        onChange={setUrl}
      />
      {hasInvalidScheme() ? (
        <Text
          accessibilityLabel="脚本地址格式提示"
          style={{
            fontSize: 12,
            color: theme().colors.error,
            flexShrink: 1,
          }}
        >
          提示：建议填写 http:// 或 https:// 开头的完整地址
        </Text>
      ) : isEmpty() ? (
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          请输入可信任的脚本地址后导入
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          gap: 8,
        }}
      >
        <Button
          variant="text"
          size="small"
          accessibilityLabel="取消导入站点脚本"
          accessibilityState={{ disabled: false }}
          onPress={() => props.onClose?.()}
        >
          取消
        </Button>
        <Button
          variant="filled"
          size="small"
          shape="round"
          disabled={isEmpty()}
          accessibilityLabel={isEmpty() ? "请先输入脚本地址再导入" : "导入站点脚本"}
          accessibilityState={{ disabled: isEmpty() }}
          onPress={() => {
            props.onImport?.(trimmedUrl());
            props.onClose?.();
          }}
        >
          导入
        </Button>
      </View>
    </View>
  );
}

/** Conditional dialog wrapper for editing site overrides. */
export function Tree_showPtiloQjsSiteOverrideDialog(
  props: {
    readonly open?: boolean;
    readonly siteId?: string;
    readonly baseUrl?: string;
    readonly onSave?: (baseUrl: string) => void;
    readonly onClose?: () => void;
  } = {},
): JSX.Element | null {
  if (!props.open) return null;

  return (
    <Tree_PtiloExpressiveDialogShell_build
      title="站点覆盖设置"
      subtitle="覆写该站点的镜像地址与请求参数"
      onClose={props.onClose}
      testID="ptilo_qjs_site_override_dialog"
    >
      <Tree__PtiloQjsSiteOverrideDialogState_build
        siteId={props.siteId}
        baseUrl={props.baseUrl}
        onSave={props.onSave}
        onClose={props.onClose}
      />
    </Tree_PtiloExpressiveDialogShell_build>
  );
}

/** Conditional dialog wrapper for importing a site script by URL. */
export function Tree_showPtiloQjsSiteImportDialog(
  props: {
    readonly open?: boolean;
    readonly onImport?: (url: string) => void;
    readonly onClose?: () => void;
  } = {},
): JSX.Element | null {
  if (!props.open) return null;

  return (
    <Tree_PtiloExpressiveDialogShell_build
      title="导入站点扩展脚本"
      subtitle="输入可信任的脚本地址"
      onClose={props.onClose}
      testID="ptilo_qjs_site_import_dialog"
    >
      <Tree__PtiloQjsSiteImportDialogState_build
        onImport={props.onImport}
        onClose={props.onClose}
      />
    </Tree_PtiloExpressiveDialogShell_build>
  );
}
