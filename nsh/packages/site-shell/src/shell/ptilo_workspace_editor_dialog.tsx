// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_workspace_editor_dialog.dart
import { signal, Text, View, type JSX } from "nsh";
import { Button, Card, Chip, Dialog, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export interface PtiloWorkspaceDraft {
  readonly id?: string;
  readonly name: string;
  readonly siteKey: string;
  readonly accountId?: string;
  readonly pinned: boolean;
  readonly showInMobileDock: boolean;
}

export interface PtiloWsSelectOption {
  readonly value: string;
  readonly label: string;
  readonly subtitle?: string;
}

export interface WsSectionProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly children?: JSX.Element;
}

export function Tree__wsSection(props: WsSectionProps = {}) {
  const themeState = useVenireExpressiveTheme();
  return (
    <Card variant="outlined" shape="large" containerColor="surfaceContainerLow">
      <View class="flex-col" style={{ padding: 12, gap: 8 }}>
        {props.title ? (
          <View class="flex-col" style={{ gap: 2 }}>
            <Text style={{ fontSize: 13, fontWeight: "800", color: themeState().colors.onSurface }}>
              {props.title}
            </Text>
            {props.subtitle ? (
              <Text style={{ fontSize: 11, color: themeState().colors.onSurfaceVariant }}>
                {props.subtitle}
              </Text>
            ) : null}
          </View>
        ) : null}
        {props.children}
      </View>
    </Card>
  );
}

export interface WsSelectFieldProps {
  readonly label?: string;
  readonly value?: string;
  readonly options?: readonly PtiloWsSelectOption[];
  readonly onSelect?: (value: string) => void;
}

export function Tree__WsSelectField_build(props: WsSelectFieldProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const options = () => props.options ?? [];

  return (
    <View class="flex-col" style={{ gap: 6 }}>
      {props.label ? (
        <Text style={{ fontSize: 12, fontWeight: "700", color: themeState().colors.onSurfaceVariant }}>
          {props.label}
        </Text>
      ) : null}
      <View class="flex-row flex-wrap" style={{ gap: 6 }}>
        {options().map((opt) => (
          <Chip
            variant="filter"
            selected={opt.value === props.value}
            label={opt.label}
            accessibilityLabel={`${props.label ?? "选择"}：${opt.label}`}
            onPress={() => props.onSelect?.(opt.value)}
          />
        ))}
      </View>
    </View>
  );
}

export interface PtiloWorkspaceEditorDialogProps {
  readonly open?: boolean;
  readonly initialDraft?: PtiloWorkspaceDraft;
  readonly siteOptions?: readonly PtiloWsSelectOption[];
  readonly accountOptions?: readonly PtiloWsSelectOption[];
  readonly onSave?: (draft: PtiloWorkspaceDraft) => void;
  readonly onDelete?: (workspaceId: string) => void;
  readonly onClose?: () => void;
}

const DEFAULT_SITE_OPTIONS: readonly PtiloWsSelectOption[] = [
  { value: "pixiv", label: "Pixiv" },
  { value: "danbooru", label: "Danbooru" },
  { value: "gelbooru", label: "Gelbooru" },
  { value: "wallhaven", label: "Wallhaven" },
];

export function Tree_showPtiloWorkspaceEditorDialog(props: PtiloWorkspaceEditorDialogProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const initial = props.initialDraft ?? {
    name: "新工作区",
    siteKey: "pixiv",
    pinned: false,
    showInMobileDock: true,
  };
  const draftName = signal(initial.name);
  const draftSite = signal(initial.siteKey);
  const draftAccount = signal(initial.accountId ?? "");
  const draftPinned = signal(initial.pinned);
  const draftShowDock = signal(initial.showInMobileDock);

  const handleSave = () => {
    props.onSave?.({
      id: initial.id,
      name: draftName().trim() || initial.name,
      siteKey: draftSite(),
      accountId: draftAccount() || undefined,
      pinned: draftPinned(),
      showInMobileDock: draftShowDock(),
    });
    props.onClose?.();
  };

  return (
    <Dialog
      open={Boolean(props.open ?? true)}
      onDismiss={props.onClose}
      title={initial.id ? "编辑工作区" : "新建工作区"}
    >
      <View testID="ptilo-workspace-editor-dialog" class="flex-col" style={{ gap: 12 }}>
        <Tree__wsSection title="站点与账号" subtitle="选择此工作区绑定的数据源">
          <Tree__WsSelectField_build
            label="数据源站点"
            value={draftSite()}
            options={props.siteOptions ?? DEFAULT_SITE_OPTIONS}
            onSelect={(val) => draftSite.set(val)}
          />
          {(props.accountOptions?.length ?? 0) > 0 ? (
            <Tree__WsSelectField_build
              label="绑定账号"
              value={draftAccount()}
              options={props.accountOptions}
              onSelect={(val) => draftAccount.set(val)}
            />
          ) : null}
        </Tree__wsSection>

        <Tree__wsSection title="显示选项" subtitle="控制工作区在侧栏与移动 Dock 的可见性">
          <View class="flex-row items-center justify-between">
            <Text style={{ fontSize: 13, fontWeight: "700", color: themeState().colors.onSurface }}>
              固定到顶部
            </Text>
            <Switch checked={draftPinned()} onChange={(e) => draftPinned.set(e.checked)} />
          </View>
          <View class="flex-row items-center justify-between">
            <Text style={{ fontSize: 13, fontWeight: "700", color: themeState().colors.onSurface }}>
              在移动端 Dock 显示
            </Text>
            <Switch checked={draftShowDock()} onChange={(e) => draftShowDock.set(e.checked)} />
          </View>
        </Tree__wsSection>

        <View class="flex-row items-center justify-between" style={{ paddingTop: 4 }}>
          {initial.id && props.onDelete ? (
            <Button
              variant="text"
              size="small"
              accessibilityLabel="删除此工作区"
              label="删除"
              onPress={() => {
                props.onDelete?.(initial.id!);
                props.onClose?.();
              }}
            />
          ) : (
            <View />
          )}
          <View class="flex-row items-center" style={{ gap: 8 }}>
            <Button
              variant="text"
              size="small"
              accessibilityLabel="取消编辑"
              label="取消"
              onPress={props.onClose}
            />
            <Button
              variant="filled"
              size="small"
              accessibilityLabel="保存工作区配置"
              label="保存"
              onPress={handleSave}
            />
          </View>
        </View>
      </View>
    </Dialog>
  );
}
