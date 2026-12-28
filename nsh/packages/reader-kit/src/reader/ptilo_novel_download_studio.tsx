// vendor/ptilo/flutter/lib/features/reader/ptilo_novel_download_studio.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { Each, Scroll, signal, Text, View } from "nsh";
import {
  Button,
  Card,
  Checkbox,
  Chip,
  Icon,
  IconButton,
  LinearProgressIndicator,
  TextField,
} from "nsh-m3";
import { CLOSE, DOWNLOAD, REFRESH } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export type NovelMergeMode = "single" | "perSeries" | "separate";

export interface PtiloNovelMergeEntry {
  readonly id: string;
  readonly title: string;
  readonly seriesName?: string;
  readonly chapterCount?: number;
  readonly selected?: boolean;
}

export interface PtiloNovelDownloadStudioProps {
  /** Sheet title; defaults to「小说批量合并下载」. */
  title?: string;
  /** Subtitle summary shown under title. */
  subtitle?: string;
  /** Optional status banner text (success / warning / error). */
  statusMessage?: string | null;
  /** Download progress in [0, 1] when active. */
  progress?: number | null;
  /** Whether empty state should offer retry button. */
  emptyMessage?: string;
  /** Candidate novels available for merge export. */
  entries?: readonly PtiloNovelMergeEntry[];
  /** Controlled or initial merge mode. */
  initialMergeMode?: NovelMergeMode;
  /** Whether to skip failed chapters automatically. */
  initialSkipFailed?: boolean;
  /** Callback invoked when refreshing entry list. */
  onRefresh?: () => void;
  /** Callback invoked when closing the sheet. */
  onClose?: () => void;
  /** Callback invoked when starting batch merge download. */
  onStartMerge?: (opts: {
    ids: string[];
    mode: NovelMergeMode;
    skipFailed: boolean;
    outputTitle: string;
    outputFolder: string;
  }) => void;
}

/**
 * Interactive novel batch merge & download studio sheet (`_NovelDownloadStudioState.build`).
 */
export function Tree__NovelDownloadStudioState_build(
  props: PtiloNovelDownloadStudioProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const mode = signal<NovelMergeMode>(props.initialMergeMode ?? "single");
  const skipFailed = signal<boolean>(props.initialSkipFailed ?? true);
  const outputTitle = signal("");
  const outputFolder = signal("");
  const selectedIds = signal<string[]>(
    (props.entries ?? []).filter((e) => e.selected !== false).map((e) => e.id),
  );

  const entries = () => props.entries ?? [];
  const selectedCount = () => selectedIds().length;
  const allSelected = () =>
    entries().length > 0 && selectedIds().length === entries().length;

  const toggleId = (id: string) => {
    const cur = selectedIds();
    if (cur.includes(id)) {
      selectedIds.set(cur.filter((item) => item !== id));
    } else {
      selectedIds.set([...cur, id]);
    }
  };

  const toggleSelectAll = () => {
    if (allSelected()) {
      selectedIds.set([]);
    } else {
      selectedIds.set(entries().map((e) => e.id));
    }
  };

  return (
    <View
      testID="ptilo-novel-download-studio"
      accessibilityLabel={`小说合并下载工作台 ${props.title ?? ""}`}
      class="w-full h-full flex-col"
      style={{ backgroundColor: theme().colors.surface }}
    >
      {/* Header row */}
      <View
        class="flex-row items-center justify-between gap-[8px]"
        style={{ paddingHorizontal: 16, paddingVertical: 12 }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            class="text-[16px] font-bold truncate"
            style={{ color: theme().colors.onSurface }}
          >
            {props.title ?? "小说批量合并下载"}
          </Text>
          <Text
            class="text-[12px] truncate"
            style={{ color: theme().colors.onSurfaceVariant }}
          >
            {props.subtitle ?? `已选 ${selectedCount()} / ${entries().length} 篇`}
          </Text>
        </View>
        <View class="flex-row items-center gap-[4px]">
          {props.onRefresh ? (
            <IconButton
              testID="novel-studio-refresh-btn"
              size="small"
              tooltip="刷新列表"
              icon={<Icon source={REFRESH} size={18} color="onSurfaceVariant" />}
              onPress={props.onRefresh}
            />
          ) : null}
          {props.onClose ? (
            <IconButton
              testID="novel-studio-close-btn"
              size="small"
              tooltip="关闭"
              icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />}
              onPress={props.onClose}
            />
          ) : null}
        </View>
      </View>

      {props.progress !== undefined && props.progress !== null ? (
        <LinearProgressIndicator value={Math.max(0, Math.min(1, props.progress))} />
      ) : null}

      <Scroll style={{ flex: 1 }}>
        <View class="flex-col gap-[10px]" style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
          {props.statusMessage ? (
            <Card variant="filled" radius={12} containerColor="secondaryContainer">
              <View class="p-[12px]">
                <Text
                  class="text-[12px]"
                  style={{ color: theme().colors.onSecondaryContainer }}
                >
                  {props.statusMessage}
                </Text>
              </View>
            </Card>
          ) : null}

          {/* Merge mode chips */}
          <View class="flex-row items-center flex-wrap gap-[8px]">
            <Chip
              variant="filter"
              selected={mode() === "single"}
              label="合并为单本"
              onPress={() => mode.set("single")}
            />
            <Chip
              variant="filter"
              selected={mode() === "perSeries"}
              label="按系列各自合并"
              onPress={() => mode.set("perSeries")}
            />
            <Chip
              variant="filter"
              selected={mode() === "separate"}
              label="逐篇独立导出"
              onPress={() => mode.set("separate")}
            />
            <Chip
              variant="filter"
              selected={skipFailed()}
              label="跳过失败章节"
              onPress={() => skipFailed.update((v) => !v)}
            />
          </View>

          {/* Optional output filename & folder */}
          <TextField
            value={outputTitle()}
            placeholder="输出书名（可选，留空自动生成）"
            onChange={(e) => outputTitle.set(e.value)}
          />
          <TextField
            value={outputFolder()}
            placeholder="输出目录（可选，默认下载目录）"
            onChange={(e) => outputFolder.set(e.value)}
          />

          {/* Selection toolbar */}
          {entries().length > 0 ? (
            <View class="flex-row items-center justify-between">
              <Button
                variant="text"
                size="small"
                label={allSelected() ? "取消全选" : "全选"}
                onPress={toggleSelectAll}
              />
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {`已勾选 ${selectedCount()} 项`}
              </Text>
            </View>
          ) : null}

          {/* Entry list */}
          {entries().length === 0 ? (
            <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
              <View class="p-[20px] items-center gap-[6px]">
                <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  {props.emptyMessage ?? "暂无待合并的小说条目"}
                </Text>
                {props.onRefresh ? (
                  <Button variant="tonal" size="small" label="重新拉取" onPress={props.onRefresh} />
                ) : null}
              </View>
            </Card>
          ) : (
            <View class="flex-col gap-[6px]">
              <Each items={entries()} key={(item, idx) => `${item.id}_${idx}`}>
                {(item, idx) => (
                  <Card
                    variant="outlined"
                    radius={14}
                    containerColor="surfaceContainerLow"
                  >
                    <View
                      class="flex-row items-center gap-[10px] px-[12px] py-[10px]"
                      role="button"
                      onPress={() => toggleId(item().id)}
                    >
                      <Checkbox
                        checked={selectedIds().includes(item().id)}
                        onChange={() => toggleId(item().id)}
                      />
                      <Text
                        class="text-[12px] font-semibold"
                        style={{ color: theme().colors.primary, width: 22 }}
                      >
                        {`${idx() + 1}`}
                      </Text>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text
                          class="text-[13px] font-semibold truncate"
                          style={{ color: theme().colors.onSurface }}
                        >
                          {item().title}
                        </Text>
                        <Text
                          class="text-[11px] truncate"
                          style={{ color: theme().colors.onSurfaceVariant }}
                        >
                          {item().seriesName
                            ? `${item().seriesName} · ${item().chapterCount ?? 1} 章`
                            : `${item().chapterCount ?? 1} 章`}
                        </Text>
                      </View>
                    </View>
                  </Card>
                )}
              </Each>
            </View>
          )}
        </View>
      </Scroll>

      {/* Primary action bar */}
      <View
        class="flex-row items-center justify-end gap-[8px]"
        style={{
          paddingHorizontal: 16,
          paddingVertical: 12,
          backgroundColor: theme().colors.surfaceContainerHigh,
        }}
      >
        {props.onClose ? (
          <Button variant="text" size="small" label="取消" onPress={props.onClose} />
        ) : null}
        <Button
          testID="novel-studio-start-merge-btn"
          variant="filled"
          size="small"
          disabled={selectedCount() === 0}
          label={`开始导出 (${selectedCount()})`}
          leadingIcon={<Icon source={DOWNLOAD} size={16} color="onPrimary" />}
          onPress={() =>
            props.onStartMerge?.({
              ids: selectedIds(),
              mode: mode(),
              skipFailed: skipFailed(),
              outputTitle: outputTitle().trim(),
              outputFolder: outputFolder().trim(),
            })
          }
        />
      </View>
    </View>
  );
}

/**
 * Sheet entry wrapper (`showPtiloNovelMergeStudioSheet`).
 */
export function Tree_showPtiloNovelMergeStudioSheet(
  props: PtiloNovelDownloadStudioProps = {},
) {
  return <Tree__NovelDownloadStudioState_build {...props} />;
}
