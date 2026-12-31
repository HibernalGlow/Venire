// vendor/ptilo/flutter/lib/features/reader/ptilo_novel_download_studio.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { tr } from "../../../venire-ui/src/i18n/nsh_i18n";
import { Scroll, signal, Text, View } from "nsh";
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
  busy?: boolean;
  viewport?: {
    count:number; total:number; page:number; pages:number; ascending:boolean;
    onPage:(page:number)=>void;
    onSort:()=>void;
    onSelectAll:(selected:boolean)=>void;
    onToggle:(id:string)=>void;
  };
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
    format: string;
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
  const format = signal("epub");
  const mode = signal<NovelMergeMode>(props.initialMergeMode ?? "single");
  const skipFailed = signal<boolean>(props.initialSkipFailed ?? true);
  const outputTitle = signal("");
  const outputFolder = signal("");
  const selectedIds = signal<string[]>(
    (props.entries ?? []).filter((e) => e.selected !== false).map((e) => e.id),
  );

  const entries = () => props.entries ?? [];
  const selectedCount = () => props.viewport?.count ?? selectedIds().length;
  const allSelected = () =>
    entries().length > 0 && selectedCount() === (props.viewport?.total ?? entries().length);

  const toggleId = (id: string) => {
    if (props.viewport) return props.viewport.onToggle(id);
    const cur = selectedIds();
    if (cur.includes(id)) {
      selectedIds.set(cur.filter((item) => item !== id));
    } else {
      selectedIds.set([...cur, id]);
    }
  };

  const toggleSelectAll = () => {
    if (props.viewport) return props.viewport.onSelectAll(!allSelected());
    if (allSelected()) {
      selectedIds.set([]);
    } else {
      selectedIds.set(entries().map((e) => e.id));
    }
  };

  return (
    <View
      testID="ptilo-novel-download-studio"
      accessibilityLabel={props.title ?? tr("downloads.novelMerge")}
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
            {props.title ?? tr("downloads.novelMerge")}
          </Text>
          <Text
            class="text-[12px] truncate"
            style={{ color: theme().colors.onSurfaceVariant }}
          >
            {props.subtitle ?? tr("downloads.selection",{count:selectedCount(),total:props.viewport?.total ?? entries().length})}
          </Text>
        </View>
        <View class="flex-row items-center gap-[4px]">
          {props.onRefresh ? (
            <IconButton
              testID="novel-studio-refresh-btn"
              size="small"
              accessibilityLabel={tr("downloads.refresh")}
              onPress={props.onRefresh}
            ><Icon source={REFRESH} size={18} color="onSurfaceVariant" /></IconButton>
          ) : null}
          {props.onClose ? (
            <IconButton
              testID="novel-studio-close-btn"
              size="small"
              accessibilityLabel={tr("downloads.dismiss")}
              onPress={props.onClose}
            ><Icon source={CLOSE} size={18} color="onSurfaceVariant" /></IconButton>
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
              label={tr("downloads.oneBook")}
              onPress={() => mode.set("single")}
            />
            {!props.viewport ? <Chip
              variant="filter"
              selected={mode() === "perSeries"}
              label={tr("downloads.bySeries")}
              onPress={() => mode.set("perSeries")}
            /> : null}
            <Chip
              variant="filter"
              selected={mode() === "separate"}
              label={tr("downloads.individually")}
              onPress={() => mode.set("separate")}
            />
            <Chip
              variant="filter"
              selected={skipFailed()}
              label={tr("downloads.skipFailed")}
              onPress={() => skipFailed.update((v) => !v)}
            />
          </View>

          <View class="flex-row flex-wrap gap-[6px]">
            {["epub","txt","md","html"].map(value=><Chip variant="filter" selected={format()===value}
              label={value.toUpperCase()} onPress={()=>format.set(value)}/>)}
            {props.viewport ? <Chip variant="filter" selected={props.viewport.ascending}
              label={tr("downloads.byId")} onPress={props.viewport.onSort}/> : null}
          </View>
          <TextField
            value={outputTitle()}
            placeholder={tr("downloads.bookTitle")}
            onChange={(e) => outputTitle.set(e.value)}
          />
          <TextField
            value={outputFolder()}
            placeholder={tr("downloads.outputFolder")}
            onChange={(e) => outputFolder.set(e.value)}
          />

          {/* Selection toolbar */}
          {entries().length > 0 ? (
            <View class="flex-row items-center justify-between">
              <Button
                variant="text"
                size="small"
                label={tr(allSelected() ? "downloads.deselect" : "downloads.selectAll")}
                onPress={toggleSelectAll}
              />
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {tr("downloads.selection",{count:selectedCount(),total:props.viewport?.total ?? entries().length})}
              </Text>
            </View>
          ) : null}

          {props.viewport && props.viewport.pages > 1 ? (
            <View class="flex-row items-center justify-between">
              <Button size="small" variant="text" label={tr("downloads.previous")} disabled={!props.viewport.page}
                onPress={()=>props.viewport!.onPage(props.viewport!.page-1)}/>
              <Text style={{color:theme().colors.onSurface}}>{props.viewport.page+1} / {props.viewport.pages}</Text>
              <Button size="small" variant="text" label={tr("downloads.next")} disabled={props.viewport.page+1>=props.viewport.pages}
                onPress={()=>props.viewport!.onPage(props.viewport!.page+1)}/>
            </View>
          ) : null}
          {entries().length === 0 ? (
            <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
              <View class="p-[20px] items-center gap-[6px]">
                <Text class="text-[13px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  {props.busy ? tr("downloads.loading") : props.emptyMessage ?? tr("downloads.noNovels")}
                </Text>
                {props.onRefresh ? (
                  <Button variant="tonal" size="small" label={tr("downloads.refresh")} onPress={props.onRefresh} />
                ) : null}
              </View>
            </Card>
          ) : (
            <View class="flex-col gap-[6px]">
              {entries().map((item, idx) => (
                <Card
                  testID={"novel-entry-"+item.id}
                  variant="outlined"
                  radius={14}
                  containerColor="surfaceContainerLow"
                >
                  <View
                    class="flex-row items-center gap-[10px] px-[12px] py-[10px]"
                    role="button"
                    onPress={() => toggleId(item.id)}
                  >
                    <Checkbox
                      checked={props.viewport ? !!item.selected : selectedIds().includes(item.id)}
                      onChange={() => toggleId(item.id)}
                    />
                    <Text
                      class="text-[12px] font-semibold"
                      style={{ color: theme().colors.primary, width: 22 }}
                    >
                      {`${idx + 1}`}
                    </Text>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        class="text-[13px] font-semibold truncate"
                        style={{ color: theme().colors.onSurface }}
                      >
                        {item.title}
                      </Text>
                      <Text
                        class="text-[11px] truncate"
                        style={{ color: theme().colors.onSurfaceVariant }}
                      >
                        {item.seriesName
                          ? item.seriesName
                          : "#"+item.id}
                      </Text>
                    </View>
                  </View>
                </Card>
              ))}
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
          <Button variant="text" size="small" label={tr("downloads.cancel")} onPress={props.onClose} />
        ) : null}
        <Button
          testID="novel-studio-start-merge-btn"
          variant="filled"
          size="small"
          loading={props.busy} disabled={props.busy || selectedCount() === 0}
          label={tr("downloads.export",{count:selectedCount()})}
          leadingIcon={<Icon source={DOWNLOAD} size={16} color="onPrimary" />}
          onPress={() =>
            props.onStartMerge?.({
              ids: selectedIds(), format:format(),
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
