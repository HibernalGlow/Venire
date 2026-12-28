// vendor/ptilo/flutter/lib/features/library/ptilo_tag_sync_dialog.dart
import { Each, ScrollView, Text, TextInput, View, signal } from "nsh";
import { Badge, Button, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import { type SiteOptionItem, Tree__siteMenu } from "./ptilo_site_tag_panel_parts.gen";

export interface TagSyncMappingRow {
  readonly tag: string;
  readonly mapped?: string;
  readonly candidates?: readonly string[];
  readonly selected?: boolean;
  readonly existsInTarget?: boolean;
  readonly savedRemote?: boolean;
}

export interface PtiloTagSyncDialogProps {
  readonly visible?: boolean;
  readonly sourceLabel?: string;
  readonly targetSite?: string;
  readonly targetSites?: readonly SiteOptionItem[];
  readonly muted?: boolean;
  readonly busy?: boolean;
  readonly status?: string;
  readonly canTranslate?: boolean;
  readonly remoteAccountLogin?: string;
  readonly remoteReady?: boolean;
  readonly rows?: readonly TagSyncMappingRow[];
  readonly onTargetChange?: (siteId: string) => void;
  readonly onToggleSelect?: (tag: string, selected: boolean) => void;
  readonly onEditMapping?: (tag: string, nextValue: string) => void;
  readonly onLookupWiki?: (tag: string) => void;
  readonly onCopyPlan?: (values: readonly string[]) => void;
  readonly onConfirmRemote?: (login: string, pending: readonly string[]) => void;
  readonly onMergeLocal?: () => void;
  readonly onClose?: () => void;
}

export function Tree__SyncState_edit(props: {
  readonly tag: string;
  readonly currentValue?: string;
  readonly candidates?: readonly string[];
  readonly onSubmit?: (value: string) => void;
  readonly onCancel?: () => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const draft = signal(props.currentValue ?? "");

  return (
    <Card variant="elevated" radius={20} containerColor="surfaceContainerHigh">
      <View testID="tag-sync-edit-dialog" style={{ padding: 16, rowGap: 10 }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
          {props.tag}
        </Text>
        {(props.candidates?.length ?? 0) > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Each of={props.candidates ?? []} key={(opt) => `cand-${opt}`}>
              {(opt) => (
                <Button
                  variant="tonal"
                  size="small"
                  label={opt()}
                  onPress={() => props.onSubmit?.(opt())}
                />
              )}
            </Each>
          </View>
        ) : null}
        <TextInput
          value={draft()}
          placeholder="输入目标站点映射标签..."
          onChangeText={(value: string) => draft.set(value)}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: 10,
            backgroundColor: c().surfaceContainer,
            borderWidth: 1,
            borderColor: c().outlineVariant,
            color: c().onSurface,
            fontSize: 13,
          }}
        />
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Button variant="text" size="small" label="取消" onPress={props.onCancel} />
          <Button
            variant="filled"
            size="small"
            label="确定"
            onPress={() => props.onSubmit?.(draft().trim())}
          />
        </View>
      </View>
    </Card>
  );
}

export function Tree__SyncState_confirmAccount(props: {
  readonly login: string;
  readonly pendingTags: readonly string[];
  readonly onCancel?: () => void;
  readonly onConfirm?: () => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  return (
    <Card variant="elevated" radius={20} containerColor="surfaceContainerHigh">
      <View
        testID="tag-sync-confirm-remote"
        style={{ padding: 18, rowGap: 10, maxWidth: 420 }}
      >
        <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
          确认同步到远端账号
        </Text>
        <Text style={{ fontSize: 12.5, color: c().primary, fontWeight: "600" }}>
          @{props.login}
        </Text>
        <Text style={{ fontSize: 12, lineHeight: 18, color: c().onSurfaceVariant }}>
          {props.pendingTags.join("\n")}
        </Text>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Button variant="text" size="small" label="取消" onPress={props.onCancel} />
          <Button variant="filled" size="small" label="确认同步" onPress={props.onConfirm} />
        </View>
      </View>
    </Card>
  );
}

export function Tree__SyncState_build(props: PtiloTagSyncDialogProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  if (props.visible === false) {
    return null;
  }

  const rows = () => props.rows ?? [];
  const selectedMapped = () =>
    Array.from(
      new Set(
        rows()
          .filter((r) => r.selected && Boolean(r.mapped))
          .map((r) => r.mapped as string),
      ),
    );
  const unsavedRemote = () =>
    Array.from(
      new Set(
        rows()
          .filter((r) => r.selected && Boolean(r.mapped) && !r.savedRemote)
          .map((r) => r.mapped as string),
      ),
    );

  return (
    <Card variant="elevated" radius={24} containerColor="surfaceContainerHigh">
      <View
        testID="ptilo-tag-sync-dialog"
        style={{ padding: 20, rowGap: 12, minWidth: 320, maxWidth: 540 }}
      >
        <Text style={{ fontSize: 17, fontWeight: "800", color: c().onSurface }}>
          跨站标签同步
        </Text>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
            flexWrap: "wrap",
          }}
        >
          <Badge
            inline
            label={props.sourceLabel ?? "当前站点"}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
          <VenireGlyph name="arrow_forward" size={16} color={c().onSurfaceVariant} />
          <Tree__siteMenu
            sites={props.targetSites ?? []}
            current={props.targetSite ?? ""}
            disabled={props.busy}
            onChange={props.onTargetChange}
          />
        </View>

        {props.busy ? (
          <View
            style={{
              height: 3,
              borderRadius: 999,
              backgroundColor: c().primary,
              opacity: 0.72,
            }}
          />
        ) : null}

        <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ rowGap: 6 }}>
          <Each of={rows()} key={(row) => `sync-row-${row.tag}`}>
            {(row) => {
              const subtitle = () => {
                const parts: string[] = [row().mapped ?? "未匹配"];
                if (row().existsInTarget) parts.push("目标已存在");
                if (row().savedRemote) parts.push("已同步远端");
                return parts.join(" · ");
              };
              return (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderRadius: 12,
                    backgroundColor: c().surfaceContainer,
                  }}
                >
                  <Button
                    variant={row().selected ? "filled" : "outlined"}
                    size="small"
                    disabled={props.busy || !row().mapped}
                    label={row().selected ? "已选" : "选择"}
                    onPress={() =>
                      props.onToggleSelect?.(row().tag, !row().selected)
                    }
                  />
                  <View style={{ flex: 1, rowGap: 2 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "600",
                        color: c().onSurface,
                      }}
                    >
                      {row().tag}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
                      {subtitle()}
                    </Text>
                  </View>
                  {props.canTranslate ? (
                    <IconButton
                      accessibilityLabel={`查词典映射 ${row().tag}`}
                      variant="standard"
                      disabled={props.busy}
                      onPress={() => props.onLookupWiki?.(row().tag)}
                    >
                      <VenireGlyph
                        name="translate"
                        size={16}
                        color={c().onSurfaceVariant}
                      />
                    </IconButton>
                  ) : null}
                </View>
              );
            }}
          </Each>
        </ScrollView>

        {props.status ? (
          <Text style={{ fontSize: 12, color: c().primary }}>{props.status}</Text>
        ) : null}

        {!props.muted ? (
          props.targetSite === "danbooru" &&
          props.remoteReady &&
          props.remoteAccountLogin ? (
            <Button
              variant="text"
              size="small"
              disabled={props.busy || unsavedRemote().length === 0}
              label={`同步到远端 · @${props.remoteAccountLogin}`}
              onPress={() =>
                props.onConfirmRemote?.(
                  props.remoteAccountLogin!,
                  unsavedRemote(),
                )
              }
            />
          ) : (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 8,
              }}
            >
              <Text style={{ flex: 1, fontSize: 11.5, color: c().onSurfaceVariant }}>
                {props.targetSite === "danbooru"
                  ? "登录 Danbooru 后可直接同步到远端账号"
                  : "可复制映射标签列表手动粘贴"}
              </Text>
              <IconButton
                accessibilityLabel="复制映射结果"
                variant="standard"
                disabled={props.busy || selectedMapped().length === 0}
                onPress={() => props.onCopyPlan?.(selectedMapped())}
              >
                <VenireGlyph name="copy" size={16} color={c().onSurfaceVariant} />
              </IconButton>
            </View>
          )
        ) : null}

        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Button
            variant="text"
            size="small"
            disabled={props.busy}
            label="关闭"
            onPress={props.onClose}
          />
          <Button
            testID="tag_merge_local"
            variant="filled"
            size="small"
            disabled={props.busy || selectedMapped().length === 0}
            label={`合并到本地 (${selectedMapped().length})`}
            onPress={props.onMergeLocal}
          />
        </View>
      </View>
    </Card>
  );
}
