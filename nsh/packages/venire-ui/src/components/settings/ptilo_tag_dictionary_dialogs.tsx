/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_tag_dictionary_dialogs.dart`.
 *
 * Tag dictionary modal dialogs: import, version rollback, user override, and alias editor.
 */

import { Each, Text, TextInput, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloDictDialogBaseProps {
  readonly onCancel?: () => void;
  readonly testID?: string;
}

export interface PtiloDictImportDialogProps extends PtiloDictDialogBaseProps {
  readonly initialPath?: string;
  readonly onSubmit?: (path: string) => void;
}

export interface PtiloDictVersionItem {
  readonly site: string;
  readonly revision: string;
  readonly label: string;
}

export interface PtiloDictVersionsDialogProps extends PtiloDictDialogBaseProps {
  readonly versions?: readonly PtiloDictVersionItem[];
  readonly onRollback?: (site: string, revision: string) => void;
}

export interface PtiloDictOverrideDialogProps extends PtiloDictDialogBaseProps {
  readonly rawTag?: string;
  readonly translation?: string;
  readonly onSave?: (rawTag: string, translation: string) => void;
}

export interface PtiloDictAliasDialogProps extends PtiloDictDialogBaseProps {
  readonly sourceTag?: string;
  readonly targetTag?: string;
  readonly onSave?: (sourceTag: string, targetTag: string) => void;
}

export function Tree_showPtiloDictImportDialog(
  props: PtiloDictImportDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const filePath = signal(props.initialPath ?? "");

  return (
    <View
      testID={props.testID ?? "ptilo_dict_import_dialog"}
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        导入标签词典
      </Text>
      <TextInput
        value={filePath()}
        placeholder="输入本地 JSON / CSV 词典路径"
        accessibilityLabel="词典文件路径"
        onChangeText={(text) => filePath.set(text)}
      />
      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
        <Button variant="text" size="extraSmall" shape="round" onPress={() => props.onCancel?.()}>
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          onPress={() => props.onSubmit?.(filePath())}
        >
          开始导入
        </Button>
      </View>
    </View>
  );
}

export function Tree_showPtiloDictVersionsDialog(
  props: PtiloDictVersionsDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const versions = props.versions ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_dict_versions_dialog"}
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        词典历史版本
      </Text>
      <Divider />
      {versions.length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          暂无可回滚的历史版本
        </Text>
      ) : (
        <Each items={versions}>
          {(item) => (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <View style={{ flexShrink: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
                  {`${item.site} · ${item.revision}`}
                </Text>
                <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                  {item.label}
                </Text>
              </View>
              <Button
                variant="outlined"
                size="extraSmall"
                shape="round"
                onPress={() => props.onRollback?.(item.site, item.revision)}
              >
                回滚
              </Button>
            </View>
          )}
        </Each>
      )}
      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Button variant="text" size="extraSmall" shape="round" onPress={() => props.onCancel?.()}>
          关闭
        </Button>
      </View>
    </View>
  );
}

export function Tree_showPtiloDictOverrideDialog(
  props: PtiloDictOverrideDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const rawTag = signal(props.rawTag ?? "");
  const translation = signal(props.translation ?? "");

  return (
    <View
      testID={props.testID ?? "ptilo_dict_override_dialog"}
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        编辑覆盖译名
      </Text>
      <TextInput
        value={rawTag()}
        placeholder="原始标签"
        accessibilityLabel="原始标签"
        onChangeText={(text) => rawTag.set(text)}
      />
      <TextInput
        value={translation()}
        placeholder="自定义译名"
        accessibilityLabel="自定义译名"
        onChangeText={(text) => translation.set(text)}
      />
      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
        <Button variant="text" size="extraSmall" shape="round" onPress={() => props.onCancel?.()}>
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          onPress={() => props.onSave?.(rawTag(), translation())}
        >
          保存
        </Button>
      </View>
    </View>
  );
}

export function Tree_showPtiloDictAliasDialog(
  props: PtiloDictAliasDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const sourceTag = signal(props.sourceTag ?? "");
  const targetTag = signal(props.targetTag ?? "");

  return (
    <View
      testID={props.testID ?? "ptilo_dict_alias_dialog"}
      style={{
        padding: 18,
        borderRadius: 22,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        编辑标签别名
      </Text>
      <TextInput
        value={sourceTag()}
        placeholder="源标签"
        accessibilityLabel="源标签"
        onChangeText={(text) => sourceTag.set(text)}
      />
      <TextInput
        value={targetTag()}
        placeholder="目标规范标签"
        accessibilityLabel="目标规范标签"
        onChangeText={(text) => targetTag.set(text)}
      />
      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
        <Button variant="text" size="extraSmall" shape="round" onPress={() => props.onCancel?.()}>
          取消
        </Button>
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          onPress={() => props.onSave?.(sourceTag(), targetTag())}
        >
          保存
        </Button>
      </View>
    </View>
  );
}
