// vendor/ptilo/flutter/lib/features/library/ptilo_tag_conflict_dialog.dart
import { Text, View } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloTagConflictRuleRow {
  readonly id: string;
  readonly tag: string;
  readonly localAction: string;
  readonly remoteAction: string;
}

export interface PtiloTagConflictDialogProps {
  readonly visible?: boolean;
  readonly title?: string;
  readonly description?: string;
  readonly rules?: readonly PtiloTagConflictRuleRow[];
  readonly onCancel?: () => void;
  readonly onKeepLocal?: () => void;
  readonly onUseRemote?: () => void;
  readonly onMerge?: () => void;
}

export function Tree_showPtiloTagConflictDialog(
  props: PtiloTagConflictDialogProps,
) {
  if (props.visible === false) {
    return null;
  }
  return <Tree__PtiloTagConflictDialogBody_build {...props} />;
}

export function Tree__PtiloTagConflictDialogBody_build(
  props: PtiloTagConflictDialogProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const rules = () => props.rules ?? [];

  return (
    <Card variant="elevated" radius={28} containerColor="surfaceContainerHigh">
      <View
        testID="ptilo-tag-conflict-dialog"
        style={{ padding: 20, rowGap: 12, minWidth: 300, maxWidth: 460 }}
      >
        <Text
          style={{
            fontSize: 16,
            fontWeight: "800",
            color: c().onSurface,
          }}
        >
          {props.title ?? "检测到标签规则冲突"}
        </Text>
        <Text style={{ fontSize: 12.5, lineHeight: 18, color: c().onSurfaceVariant }}>
          {props.description ?? "本地与云端标签规则存在差异，请选择合并或保留策略。"}
        </Text>

        <View style={{ rowGap: 6 }}>
          {rules().map((rule) => (
            <Tree__PtiloTagConflictDialogBody__ruleSummaryRow rule={rule} />
          ))}
        </View>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            gap: 8,
          }}
        >
          <Button
            testID="tag-conflict-cancel"
            variant="text"
            size="small"
            label="取消"
            onPress={props.onCancel}
          />
          <Button
            testID="tag-conflict-keep-local"
            variant="text"
            size="small"
            label="保留本地"
            onPress={props.onKeepLocal}
          />
          <Button
            testID="tag-conflict-use-remote"
            variant="outlined"
            size="small"
            label="采用云端"
            onPress={props.onUseRemote}
          />
          <Button
            testID="tag-conflict-merge"
            variant="filled"
            size="small"
            label="智能合并"
            onPress={props.onMerge}
          />
        </View>
      </View>
    </Card>
  );
}

export function Tree__PtiloTagConflictDialogBody__ruleSummaryRow(props: {
  readonly rule: PtiloTagConflictRuleRow;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 12,
        backgroundColor: c().surfaceContainer,
      }}
    >
      <Text
        style={{
          flex: 1,
          fontSize: 12.5,
          fontWeight: "600",
          color: c().onSurface,
        }}
      >
        {props.rule.tag}
      </Text>
      <Tree__PtiloTagConflictDialogBody__miniBadge label={props.rule.localAction} tone="local" />
      <Tree__PtiloTagConflictDialogBody__miniBadge label={props.rule.remoteAction} tone="remote" />
    </View>
  );
}

export function Tree__PtiloTagConflictDialogBody__miniBadge(props: {
  readonly label: string;
  readonly tone?: "local" | "remote";
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <Badge
      inline
      label={props.label}
      containerColor={
        props.tone === "remote" ? c().tertiaryContainer : c().secondaryContainer
      }
      contentColor={
        props.tone === "remote" ? c().onTertiaryContainer : c().onSecondaryContainer
      }
    />
  );
}
