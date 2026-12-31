// vendor/ptilo/flutter/lib/features/reader/ptilo_novel_series_workspace_host.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { Each, Scroll, signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip, Icon, IconButton, TextField } from "nsh-m3";
import { CLOSE, FOLDER_OPEN, UPLOAD_FILE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export interface PtiloNovelSeriesItem {
  readonly id: string;
  readonly title: string;
  readonly author?: string;
  readonly chapterCount?: number;
  readonly localPath?: string;
}

export interface PtiloImportLocalTxtDialogProps {
  visible?: boolean;
  initialPath?: string;
  initialTitle?: string;
  onCancel?: () => void;
  onConfirm?: (payload: { path: string; title: string }) => void;
}

export interface PtiloNovelSeriesWorkspaceHostProps {
  /** Workspace title; defaults to「小说系列工作台」. */
  title?: string;
  /** Series items managed in the workspace. */
  series?: readonly PtiloNovelSeriesItem[];
  /** Currently active series ID. */
  activeSeriesId?: string | null;
  /** Callback when user selects a series item. */
  onSelectSeries?: (seriesId: string) => void;
  /** Callback when user confirms importing a local TXT file. */
  onImportLocalTxt?: (payload: { path: string; title: string }) => void;
  /** Callback when user opens batch merge/download studio. */
  onOpenMergeStudio?: () => void;
  /** Callback when user closes the workspace sheet. */
  onClose?: () => void;
}

/**
 * Dialog for importing a local TXT file into the novel series workspace.
 */
export function Tree__PtiloNovelSeriesWorkspaceHostState__importLocalTxtDialog(
  props: PtiloImportLocalTxtDialogProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const pathVal = signal(props.initialPath ?? "");
  const titleVal = signal(props.initialTitle ?? "");

  if (props.visible === false) return null;

  return (
    <View
      testID="ptilo-import-local-txt-dialog"
      class="w-full items-center justify-center p-[16px]"
    >
      <Card
        variant="elevated"
        radius={20}
        containerColor="surfaceContainerHigh"
        style={{ width: "100%", maxWidth: 420 }}
      >
        <View class="p-[18px] gap-[10px]">
          <Text
            class="text-[16px] font-bold"
            style={{ color: theme().colors.onSurface }}
          >
            导入本地 TXT 小说
          </Text>
          <TextField
            value={titleVal()}
            placeholder="书名 / 系列名称"
            onChange={(e) => titleVal.set(e.value)}
          />
          <TextField
            value={pathVal()}
            placeholder="本地文件路径（如 /path/to/book.txt）"
            onChange={(e) => pathVal.set(e.value)}
          />
          <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
            {props.onCancel ? (
              <Button variant="text" size="small" label="取消" onPress={props.onCancel} />
            ) : null}
            <Button
              testID="novel-import-txt-confirm-btn"
              variant="filled"
              size="small"
              disabled={pathVal().trim().length === 0}
              label="确认导入"
              onPress={() =>
                props.onConfirm?.({
                  path: pathVal().trim(),
                  title: titleVal().trim() || "未命名本地小说",
                })
              }
            />
          </View>
        </View>
      </Card>
    </View>
  );
}

/**
 * Main novel series workspace sheet host (`_PtiloNovelSeriesWorkspaceHostState.build`).
 */
export function Tree__PtiloNovelSeriesWorkspaceHostState_build(
  props: PtiloNovelSeriesWorkspaceHostProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const showImportDialog = signal(false);
  const seriesList = () => props.series ?? [];

  return (
    <View
      testID="ptilo-novel-series-workspace-host"
      accessibilityLabel={`小说系列工作台 ${props.title ?? ""}`}
      class="w-full h-full flex-col"
      style={{ backgroundColor: theme().colors.surface }}
    >
      {/* Header */}
      <View
        class="flex-row items-center justify-between gap-[8px]"
        style={{ paddingHorizontal: 16, paddingVertical: 12 }}
      >
        <Text
          class="text-[16px] font-bold truncate"
          style={{ color: theme().colors.onSurface, flex: 1, minWidth: 0 }}
        >
          {props.title ?? "小说系列工作台"}
        </Text>
        <View class="flex-row items-center gap-[6px]">
          <ButtonGroup variant="connected" size="small" spacing={2} accessibilityLabel="小说系列操作">
            <ButtonGroupItem
              testID="novel-series-import-btn"
              label="导入 TXT"
              leadingIcon={<Icon source={UPLOAD_FILE} size={16} color="onSecondaryContainer" />}
              onPress={() => showImportDialog.set(true)}
            />
            {props.onOpenMergeStudio ? (
              <ButtonGroupItem
                label="批量合并"
                onPress={props.onOpenMergeStudio}
              />
            ) : null}
          </ButtonGroup>
          {props.onClose ? (
            <IconButton
              size="small"
              tooltip="关闭"
              icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />}
              onPress={props.onClose}
            />
          ) : null}
        </View>
      </View>

      {showImportDialog() ? (
        <Tree__PtiloNovelSeriesWorkspaceHostState__importLocalTxtDialog
          visible={true}
          onCancel={() => showImportDialog.set(false)}
          onConfirm={(payload) => {
            showImportDialog.set(false);
            props.onImportLocalTxt?.(payload);
          }}
        />
      ) : null}

      <Scroll style={{ flex: 1 }}>
        <View class="flex-col gap-[8px]" style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
          {seriesList().length === 0 ? (
            <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
              <View class="p-[20px] items-center gap-[8px]">
                <Icon source={FOLDER_OPEN} size={24} color="onSurfaceVariant" />
                <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
                  暂无小说系列
                </Text>
                <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  点击右上角「导入 TXT」添加本地小说或同步后端系列。
                </Text>
              </View>
            </Card>
          ) : (
            <Each items={seriesList()} key={(item, idx) => `${item.id}_${idx}`}>
              {(item) => {
                const isSelected = () => props.activeSeriesId === item().id;
                return (
                  <Card
                    variant={isSelected() ? "filled" : "outlined"}
                    radius={16}
                    containerColor={isSelected() ? "secondaryContainer" : "surfaceContainerLow"}
                  >
                    <View
                      class="flex-row items-center justify-between gap-[10px] px-[14px] py-[12px]"
                      role="button"
                      onPress={() => props.onSelectSeries?.(item().id)}
                    >
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text
                          class="text-[14px] font-semibold truncate"
                          style={{
                            color: isSelected()
                              ? theme().colors.onSecondaryContainer
                              : theme().colors.onSurface,
                          }}
                        >
                          {item().title}
                        </Text>
                        <Text
                          class="text-[11px] truncate"
                          style={{
                            color: isSelected()
                              ? theme().colors.onSecondaryContainer
                              : theme().colors.onSurfaceVariant,
                          }}
                        >
                          {item().author ?? (item().localPath ? "本地导入" : "未知作者")}
                        </Text>
                      </View>
                      <Chip variant="assist" label={`${item().chapterCount ?? 1} 章`} />
                    </View>
                  </Card>
                );
              }}
            </Each>
          )}
        </View>
      </Scroll>
    </View>
  );
}

/**
 * Sheet entry wrapper (`showPtiloNovelSeriesWorkspaceSheet`).
 */
export function Tree_showPtiloNovelSeriesWorkspaceSheet(
  props: PtiloNovelSeriesWorkspaceHostProps = {},
) {
  return <Tree__PtiloNovelSeriesWorkspaceHostState_build {...props} />;
}
