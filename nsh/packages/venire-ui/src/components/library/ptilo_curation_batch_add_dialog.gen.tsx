/**
 * Real NSH TSX port of `ptilo_curation_batch_add_dialog.dart`.
 * Dialog allowing batch addition of works into one or more local curation folders with quick folder creation.
 */

import { Text, View } from "nsh";
import { Button, Card, Chip, SearchBar } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface CurationBatchFolder {
  readonly id: string;
  readonly name: string;
  readonly itemCount: number;
}

export interface PtiloCurationBatchAddDialogProps {
  readonly itemCount: number;
  readonly folders: readonly CurationBatchFolder[];
  readonly selectedFolderIds: readonly string[];
  readonly newFolderName: string;
  readonly loading?: boolean;
  readonly saving?: boolean;
  readonly onNewFolderNameChange?: (name: string) => void;
  readonly onQuickCreateFolder?: (name: string) => void;
  readonly onToggleFolder?: (folderId: string) => void;
  readonly onCancel?: () => void;
  readonly onConfirm?: () => void;
}

export function Tree__PtiloCurationBatchAddDialogState_build(
  props: PtiloCurationBatchAddDialogProps,
) {
  const theme = useVenireExpressiveTheme();
  const trimmedNew = props.newFolderName.trim();

  return (
    <Card
      testID="curation_batch_add_dialog"
      variant="elevated"
      style={{
        width: 360,
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainer,
        rowGap: 12,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "800", color: theme().colors.onSurface }}>
        加入画单（{props.itemCount} 件）
      </Text>

      {props.loading ? (
        <View style={{ paddingVertical: 24, alignItems: "center" }}>
          <Text style={{ fontSize: 12.5, color: theme().colors.onSurfaceVariant }}>
            正在加载画单列表...
          </Text>
        </View>
      ) : (
        <View style={{ rowGap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <SearchBar
                value={props.newFolderName}
                size="compact"
                placeholder="快速新建画单…"
                clearable={true}
                onChange={(e) => props.onNewFolderNameChange?.(e.value)}
                onSubmit={(e) => {
                  const name = e.value.trim();
                  if (name) props.onQuickCreateFolder?.(name);
                }}
                onClear={() => props.onNewFolderNameChange?.("")}
              />
            </View>
            <Button
              testID="curation_batch_new_folder_btn"
              variant="tonal"
              size="extraSmall"
              label="创建"
              disabled={trimmedNew.length === 0}
              accessibilityLabel="快速创建画单"
              onPress={() => {
                if (trimmedNew) props.onQuickCreateFolder?.(trimmedNew);
              }}
            />
          </View>

          {props.folders.length === 0 ? (
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              暂无画单，可直接在上方创建
            </Text>
          ) : (
            <View style={{ flexDirection: "column", rowGap: 6 }}>
              {props.folders.map((folder) => {
                const selected = props.selectedFolderIds.includes(folder.id);
                return (
                  <Chip
                    key={folder.id}
                    testID={`curation_batch_folder_${folder.id}`}
                    variant="filter"
                    selected={selected}
                    label={`${folder.name} (${folder.itemCount} 件)`}
                    accessibilityLabel={`选择画单 ${folder.name}`}
                    onPress={() => props.onToggleFolder?.(folder.id)}
                  />
                );
              })}
            </View>
          )}
        </View>
      )}

      <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
        <Button
          variant="text"
          size="extraSmall"
          label="取消"
          disabled={props.saving}
          accessibilityLabel="取消加入画单"
          onPress={() => props.onCancel?.()}
        />
        <Button
          testID="curation_batch_confirm_btn"
          variant="filled"
          size="extraSmall"
          label={props.saving ? "保存中..." : "确定"}
          disabled={props.saving}
          accessibilityLabel="确认加入所选画单"
          onPress={() => props.onConfirm?.()}
        />
      </View>
    </Card>
  );
}

export function Tree_showPtiloCurationBatchAddDialog(
  props: PtiloCurationBatchAddDialogProps,
) {
  return <Tree__PtiloCurationBatchAddDialogState_build {...props} />;
}
