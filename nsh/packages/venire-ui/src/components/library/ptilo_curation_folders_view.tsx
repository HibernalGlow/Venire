/**
 * Real NSH TSX port of `ptilo_curation_folders_view.dart`.
 * Local curation folders & groups management view with search, filter chips, folder cards, and item sheet.
 */

import { Image, Text, View } from "nsh";
import { Button, Card, Chip, Divider, SearchBar } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface CurationGroupItem {
  readonly groupKey: string;
  readonly name: string;
  readonly folderCount: number;
}

export interface CurationFolderSummary {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly groupKey?: string;
  readonly itemCount: number;
  readonly isPinned?: boolean;
  readonly coverUrl?: string | null;
}

export interface CurationFolderWorkItem {
  readonly compositeKey: string;
  readonly sourceId: string;
  readonly workId: string;
  readonly title: string;
  readonly authorName: string;
}

export function Tree__FolderCard__placeholder() {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={{
        flex: 1,
        minHeight: 110,
        backgroundColor: theme().colors.surfaceContainerHighest,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        暂无封面
      </Text>
    </View>
  );
}

export function Tree__FolderCard__buildCover(props: {
  readonly folder: CurationFolderSummary;
}) {
  if (props.folder.coverUrl) {
    return (
      <View style={{ flex: 1, minHeight: 110, overflow: "hidden" }}>
        <Image
          source={props.folder.coverUrl}
          accessibilityLabel={props.folder.name}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </View>
    );
  }
  return <Tree__FolderCard__placeholder />;
}

export function Tree__FolderCard_build(props: {
  readonly folder: CurationFolderSummary;
  readonly onTap: () => void;
  readonly onEdit?: () => void;
  readonly onDelete?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const f = props.folder;
  return (
    <Card
      testID={`curation_folder_card_${f.id}`}
      variant="outlined"
      onPress={props.onTap}
      accessibilityLabel={`打开画单 ${f.name}`}
      style={{
        width: 220,
        borderRadius: 16,
        overflow: "hidden",
        backgroundColor: theme().colors.surfaceContainerLow,
        borderColor: theme().colors.outlineVariant,
        padding: 0,
      }}
    >
      <Tree__FolderCard__buildCover folder={f} />
      <View style={{ padding: 10, rowGap: 6 }}>
        <Text
          style={{
            fontSize: 13.5,
            fontWeight: "700",
            color: theme().colors.onSurface,
            textOverflow: "ellipsis",
          }}
        >
          {f.name}
        </Text>
        <Text style={{ fontSize: 11.5, color: theme().colors.onSurfaceVariant }}>
          {`${f.itemCount} 件作品${f.isPinned ? " · 置顶" : ""}`}
        </Text>
        {props.onEdit || props.onDelete ? (
          <View style={{ flexDirection: "row", columnGap: 6 }}>
            {props.onEdit ? (
              <Button
                variant="tonal"
                size="extraSmall"
                label="编辑"
                accessibilityLabel={`编辑画单 ${f.name}`}
                onPress={props.onEdit}
              />
            ) : null}
            {props.onDelete ? (
              <Button
                variant="text"
                size="extraSmall"
                label="删除"
                accessibilityLabel={`删除画单 ${f.name}`}
                onPress={props.onDelete}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__PtiloCurationFoldersViewState__deleteGroup(props: {
  readonly groupName: string;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="elevated" style={{ padding: 16, borderRadius: 18, rowGap: 10 }}>
      <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onSurface }}>
        解散分组
      </Text>
      <Text style={{ fontSize: 12.5, color: theme().colors.onSurfaceVariant }}>
        {`确定删除分组「${props.groupName}」吗？下属画单会保留并移至「未分组」。`}
      </Text>
      <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
        <Button variant="text" size="extraSmall" label="取消" onPress={props.onCancel} />
        <Button
          testID="curation_confirm_delete_group"
          variant="filled"
          size="extraSmall"
          label="解散"
          onPress={props.onConfirm}
        />
      </View>
    </Card>
  );
}

export function Tree__PtiloCurationFoldersViewState__promptText(props: {
  readonly title: string;
  readonly value: string;
  readonly placeholder?: string;
  readonly confirmLabel?: string;
  readonly onChange: (val: string) => void;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card variant="elevated" style={{ padding: 16, borderRadius: 18, rowGap: 10 }}>
      <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onSurface }}>
        {props.title}
      </Text>
      <SearchBar
        value={props.value}
        size="compact"
        placeholder={props.placeholder ?? "请输入名称"}
        clearable={true}
        onChange={(e) => props.onChange(e.value)}
        onSubmit={() => props.onConfirm()}
        onClear={() => props.onChange("")}
      />
      <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
        <Button variant="text" size="extraSmall" label="取消" onPress={props.onCancel} />
        <Button
          variant="filled"
          size="extraSmall"
          label={props.confirmLabel ?? "确定"}
          disabled={props.value.trim().length === 0}
          onPress={props.onConfirm}
        />
      </View>
    </Card>
  );
}

export function Tree__PtiloCurationFoldersViewState__openFolderEditor(props: {
  readonly existing?: CurationFolderSummary | null;
  readonly name: string;
  readonly onNameChange: (val: string) => void;
  readonly onCancel: () => void;
  readonly onSave: () => void;
}) {
  return (
    <Tree__PtiloCurationFoldersViewState__promptText
      title={props.existing ? "编辑画单" : "新建画单"}
      value={props.name}
      placeholder="输入画单名称"
      confirmLabel="保存"
      onChange={props.onNameChange}
      onCancel={props.onCancel}
      onConfirm={props.onSave}
    />
  );
}

export function Tree__FolderItemsSheetState_build(props: {
  readonly folder: CurationFolderSummary;
  readonly items: readonly CurationFolderWorkItem[];
  readonly onOpenWork?: (item: CurationFolderWorkItem) => void;
  readonly onRemoveItem?: (item: CurationFolderWorkItem) => void;
  readonly onClose?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ padding: 14, rowGap: 10, backgroundColor: theme().colors.surface }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View>
          <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onSurface }}>
            {props.folder.name}
          </Text>
          <Text style={{ fontSize: 11.5, color: theme().colors.onSurfaceVariant }}>
            {props.items.length} 件作品
          </Text>
        </View>
        {props.onClose ? (
          <Button variant="text" size="extraSmall" label="关闭" onPress={props.onClose} />
        ) : null}
      </View>
      <Divider />
      {props.items.length === 0 ? (
        <Text style={{ fontSize: 12.5, color: theme().colors.onSurfaceVariant }}>
          画单为空
        </Text>
      ) : (
        props.items.map((item) => (
          <Card
            key={item.compositeKey}
            variant="outlined"
            onPress={() => props.onOpenWork?.(item)}
            style={{
              padding: 10,
              borderRadius: 12,
              borderColor: theme().colors.outlineVariant,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 8,
            }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: "700",
                  color: theme().colors.onSurface,
                  textOverflow: "ellipsis",
                }}
              >
                {item.title || item.workId}
              </Text>
              <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                {item.sourceId} · {item.authorName}
              </Text>
            </View>
            {props.onRemoveItem ? (
              <Button
                variant="text"
                size="extraSmall"
                label="移出"
                accessibilityLabel={`从画单移出 ${item.title || item.workId}`}
                onPress={() => props.onRemoveItem?.(item)}
              />
            ) : null}
          </Card>
        ))
      )}
    </View>
  );
}

export function Tree__PtiloCurationFoldersViewState__openFolderDetail(props: {
  readonly folder: CurationFolderSummary;
  readonly items: readonly CurationFolderWorkItem[];
  readonly onOpenWork?: (item: CurationFolderWorkItem) => void;
  readonly onRemoveItem?: (item: CurationFolderWorkItem) => void;
  readonly onClose?: () => void;
}) {
  return <Tree__FolderItemsSheetState_build {...props} />;
}

export interface PtiloCurationFoldersViewProps {
  readonly query: string;
  readonly groups: readonly CurationGroupItem[];
  readonly folders: readonly CurationFolderSummary[];
  readonly selectedGroupKey: string | null;
  readonly loading?: boolean;
  readonly error?: string | null;
  readonly onQueryChange?: (q: string) => void;
  readonly onSubmitQuery?: (q: string) => void;
  readonly onSelectGroup?: (groupKey: string | null) => void;
  readonly onCreateGroup?: () => void;
  readonly onCreateFolder?: () => void;
  readonly onOpenFolder?: (folder: CurationFolderSummary) => void;
  readonly onEditFolder?: (folder: CurationFolderSummary) => void;
  readonly onDeleteFolder?: (folder: CurationFolderSummary) => void;
}

export function Tree__PtiloCurationFoldersViewState_build(
  props: PtiloCurationFoldersViewProps,
) {
  const theme = useVenireExpressiveTheme();

  return (
    <View style={{ padding: 12, rowGap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <SearchBar
            value={props.query}
            size="compact"
            placeholder="搜索画单…"
            clearable={true}
            onChange={(e) => props.onQueryChange?.(e.value)}
            onSubmit={(e) => props.onSubmitQuery?.(e.value)}
            onClear={() => props.onQueryChange?.("")}
          />
        </View>
        {props.onCreateGroup ? (
          <Button
            testID="curation_add_group_btn"
            variant="text"
            size="extraSmall"
            label="新分组"
            onPress={props.onCreateGroup}
          />
        ) : null}
        {props.onCreateFolder ? (
          <Button
            testID="curation_add_folder_btn"
            variant="tonal"
            size="extraSmall"
            label="新建画单"
            onPress={props.onCreateFolder}
          />
        ) : null}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Chip
          testID="curation_group_chip_all"
          variant="filter"
          selected={props.selectedGroupKey === null}
          label="全部"
          onPress={() => props.onSelectGroup?.(null)}
        />
        <Chip
          testID="curation_group_chip_ungrouped"
          variant="filter"
          selected={props.selectedGroupKey === ""}
          label="未分组"
          onPress={() => props.onSelectGroup?.("")}
        />
        {props.groups.map((g) => (
          <Chip
            key={g.groupKey}
            testID={`curation_group_chip_${g.groupKey}`}
            variant="filter"
            selected={props.selectedGroupKey === g.groupKey}
            label={`${g.name} (${g.folderCount})`}
            onPress={() => props.onSelectGroup?.(g.groupKey)}
          />
        ))}
      </View>

      {props.error ? (
        <Text style={{ fontSize: 12, color: theme().colors.error }}>{props.error}</Text>
      ) : null}

      {props.loading ? (
        <Text style={{ fontSize: 12.5, color: theme().colors.onSurfaceVariant }}>
          正在加载画单...
        </Text>
      ) : props.folders.length === 0 ? (
        <Text style={{ fontSize: 12.5, color: theme().colors.onSurfaceVariant }}>
          暂无画单，点击右上角「新建画单」开始整理
        </Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {props.folders.map((f) => (
            <Tree__FolderCard_build
              key={f.id}
              folder={f}
              onTap={() => props.onOpenFolder?.(f)}
              onEdit={props.onEditFolder ? () => props.onEditFolder?.(f) : undefined}
              onDelete={props.onDeleteFolder ? () => props.onDeleteFolder?.(f) : undefined}
            />
          ))}
        </View>
      )}
    </View>
  );
}
