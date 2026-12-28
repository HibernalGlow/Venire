// vendor/ptilo/flutter/lib/workspace/ptilo_bulk_download_manager.dart
import { Each, Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Divider,
  IconButton,
  TextField,
} from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";

export type BulkConflictPolicy = "skip" | "rename" | "overwrite";
export type BulkQueueFilterState =
  | "ALL"
  | "QUEUED"
  | "RUNNING"
  | "PAUSED"
  | "COMPLETED"
  | "FAILED";

export interface BulkPlanSummary {
  readonly total: number;
  readonly toDownload: number;
  readonly skipped: number;
  readonly renamed: number;
}

export interface BulkPlanItem {
  readonly sourceId: string;
  readonly nativeId: string;
  readonly destFilePath: string;
  readonly action: string;
}

export interface BulkQueueTask {
  readonly canonicalKey: string;
  readonly title: string;
  readonly destFilePath: string;
  readonly state: string;
  readonly progressFraction: number;
  readonly errorMessage?: string | null;
}

export interface PtiloBulkDownloadManagerProps {
  readonly visible?: boolean;
  readonly seedCount?: number;
  readonly rootDir?: string;
  readonly template?: string;
  readonly conflictPolicy?: BulkConflictPolicy;
  readonly concurrency?: number;
  readonly planning?: boolean;
  readonly executing?: boolean;
  readonly loadingQueue?: boolean;
  readonly statusMessage?: string | null;
  readonly statusIsError?: boolean;
  readonly planSummary?: BulkPlanSummary | null;
  readonly plannedItems?: readonly BulkPlanItem[];
  readonly queueTasks?: readonly BulkQueueTask[];
  readonly queueStateFilter?: BulkQueueFilterState;
  readonly onPickRootDir?: () => void;
  readonly onChangeRootDir?: (dir: string) => void;
  readonly onChangeTemplate?: (template: string) => void;
  readonly onChangeConflictPolicy?: (policy: BulkConflictPolicy) => void;
  readonly onChangeConcurrency?: (concurrency: number) => void;
  readonly onRefreshPlan?: () => void;
  readonly onExecuteBatch?: (useSeedItems: boolean) => void;
  readonly onChangeQueueFilter?: (state: BulkQueueFilterState) => void;
  readonly onRefreshQueue?: () => void;
  readonly onQueueAction?: (
    action: "pause" | "resume" | "cancel",
    canonicalKey: string,
  ) => void;
  readonly onClearCompleted?: () => void;
  readonly onClose?: () => void;
}

const TEMPLATE_PRESETS: readonly { readonly value: string; readonly label: string }[] = [
  { value: "{source}/{artist}_{id}.{ext}", label: "按站点/画师" },
  { value: "{source}/{rating}/{id}.{ext}", label: "按站点/分级" },
  { value: "{artist}/{title}_{id}.{ext}", label: "按画师目录" },
  { value: "{source}/{md5}.{ext}", label: "按 MD5 去重" },
];

const CONCURRENCY_OPTIONS = [1, 2, 3, 4, 6] as const;

const QUEUE_FILTERS: readonly { readonly id: BulkQueueFilterState; readonly label: string }[] = [
  { id: "ALL", label: "全部" },
  { id: "QUEUED", label: "排队中" },
  { id: "RUNNING", label: "下载中" },
  { id: "PAUSED", label: "已暂停" },
  { id: "COMPLETED", label: "已完成" },
  { id: "FAILED", label: "失败" },
];

export function Tree_showPtiloBulkDownloadManager(
  props: PtiloBulkDownloadManagerProps,
) {
  if (props.visible === false) {
    return null;
  }
  return <Tree__PtiloBulkDownloadManagerPanelState_build {...props} />;
}

export function Tree__PtiloBulkDownloadManagerPanelState_build(
  props: PtiloBulkDownloadManagerProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const seedCount = () => props.seedCount ?? 0;
  const tabIndex = signal<number>(seedCount() > 0 ? 0 : 1);
  const queueCount = () => (props.queueTasks ?? []).length;

  return (
    <Card variant="elevated" radius={24} containerColor="surfaceContainerLow">
      <View
        testID="ptilo_bulk_download_manager_panel"
        style={{
          flexDirection: "column",
          maxWidth: 760,
          width: "100%",
          rowGap: 10,
          padding: 16,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 10,
          }}
        >
          <VenireGlyph name="download" size={20} color={() => c().primary} />
          <View style={{ flex: 1, rowGap: 2 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "800",
                color: c().onSurface,
              }}
            >
              批量下载管理器（Rust Range 续传）
            </Text>
            <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
              支持路径模板净化、冲突策略与持久化队列调度
            </Text>
          </View>
          {props.onClose ? (
            <IconButton
              testID="ptilo_bulk_close_btn"
              variant="tonal"
              size="extraSmall"
              shape="round"
              accessibilityLabel="关闭批量下载管理器"
              onPress={props.onClose}
            >
              <VenireGlyph name="close" size={16} color={() => c().onSurface} />
            </IconButton>
          ) : null}
        </View>

        <ButtonGroup variant="connected" size="extraSmall">
          <ButtonGroupItem
            testID="ptilo_bulk_tab_planner"
            label={`批量规划 (${seedCount()})`}
            selected={tabIndex() === 0}
            onPress={() => tabIndex.set(0)}
          />
          <ButtonGroupItem
            testID="ptilo_bulk_tab_queue"
            label={`下载队列 (${queueCount()})`}
            selected={tabIndex() === 1}
            onPress={() => tabIndex.set(1)}
          />
        </ButtonGroup>

        {props.statusMessage ? (
          <View
            testID="ptilo_bulk_status_banner"
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: props.statusIsError
                ? c().error
                : c().primaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: props.statusIsError
                  ? c().onError
                  : c().onPrimaryContainer,
              }}
            >
              {props.statusMessage}
            </Text>
          </View>
        ) : null}

        {tabIndex() === 0 ? (
          <Tree__PtiloBulkDownloadManagerPanelState__buildPlannerTab {...props} />
        ) : (
          <Tree__PtiloBulkDownloadManagerPanelState__buildQueueTab {...props} />
        )}
      </View>
    </Card>
  );
}

export function Tree__PtiloBulkDownloadManagerPanelState__buildPlannerTab(
  props: PtiloBulkDownloadManagerProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const seedCount = () => props.seedCount ?? 0;
  const plannedItems = () => (props.plannedItems ?? []).slice(0, 24);
  const conflictPolicy = () => props.conflictPolicy ?? "skip";
  const concurrency = () => props.concurrency ?? 3;

  return (
    <View style={{ rowGap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
        <View style={{ flex: 1 }}>
          <TextField
            testID="ptilo_bulk_root_dir_field"
            variant="outlined"
            size="compact"
            label="保存根目录"
            value={props.rootDir ?? ""}
            onChange={(e) => props.onChangeRootDir?.(e.value)}
          />
        </View>
        <Button
          testID="ptilo_bulk_pick_dir_btn"
          variant="tonal"
          size="small"
          shape="round"
          label="浏览"
          onPress={props.onPickRootDir}
        />
      </View>

      <TextField
        testID="ptilo_bulk_template_field"
        variant="outlined"
        size="compact"
        label="文件名模板（{source} {artist} {id} {md5} {rating} {title} {ext}）"
        value={props.template ?? "{source}/{artist}_{id}.{ext}"}
        onChange={(e) => props.onChangeTemplate?.(e.value)}
      />

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Each
          of={TEMPLATE_PRESETS}
          key={(preset) => preset.value}
        >
          {(preset) => (
            <Button
              testID={`ptilo_bulk_preset_${preset().label}`}
              variant="outlined"
              size="extraSmall"
              shape="round"
              label={preset().label}
              onPress={() => {
                props.onChangeTemplate?.(preset().value);
                props.onRefreshPlan?.();
              }}
            />
          )}
        </Each>
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 10,
        }}
      >
        <ButtonGroup variant="connected" size="extraSmall">
          <ButtonGroupItem
            testID="ptilo_bulk_conflict_skip"
            label="跳过已存在"
            selected={conflictPolicy() === "skip"}
            onPress={() => props.onChangeConflictPolicy?.("skip")}
          />
          <ButtonGroupItem
            testID="ptilo_bulk_conflict_rename"
            label="自动重命名"
            selected={conflictPolicy() === "rename"}
            onPress={() => props.onChangeConflictPolicy?.("rename")}
          />
          <ButtonGroupItem
            testID="ptilo_bulk_conflict_overwrite"
            label="覆盖"
            selected={conflictPolicy() === "overwrite"}
            onPress={() => props.onChangeConflictPolicy?.("overwrite")}
          />
        </ButtonGroup>

        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
          <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
            并发：
          </Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <Each
              of={CONCURRENCY_OPTIONS}
              key={(n) => `concurrency-${n}`}
            >
              {(n) => (
                <ButtonGroupItem
                  testID={`ptilo_bulk_concurrency_${n()}`}
                  label={`${n()}`}
                  selected={concurrency() === n()}
                  onPress={() => props.onChangeConcurrency?.(n())}
                />
              )}
            </Each>
          </ButtonGroup>
        </View>
      </View>

      {props.planSummary ? (
        <View
          testID="ptilo_bulk_plan_summary"
          style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
        >
          <Badge
            inline
            label={`总计 ${props.planSummary.total}`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
          <Badge
            inline
            label={`待下载 ${props.planSummary.toDownload}`}
            containerColor="primaryContainer"
            contentColor="onPrimaryContainer"
          />
          <Badge
            inline
            label={`跳过 ${props.planSummary.skipped}`}
            containerColor="surfaceContainerHigh"
            contentColor="onSurfaceVariant"
          />
          <Badge
            inline
            label={`重命名 ${props.planSummary.renamed}`}
            containerColor="tertiaryContainer"
            contentColor="onTertiaryContainer"
          />
        </View>
      ) : null}

      {seedCount() === 0 ? (
        <Text
          style={{
            paddingVertical: 20,
            textAlign: "center",
            fontSize: 12.5,
            color: c().onSurfaceVariant,
          }}
        >
          当前搜索结果为空，可切换至“下载队列”管理既有任务
        </Text>
      ) : props.planning ? (
        <Text
          style={{
            paddingVertical: 20,
            textAlign: "center",
            fontSize: 12.5,
            color: c().onSurfaceVariant,
          }}
        >
          正在规划路径预览…
        </Text>
      ) : (
        <Scroll style={{ maxHeight: 240 }}>
          <View style={{ rowGap: 6 }}>
            <Each
              of={plannedItems()}
              key={(item, idx) => `${item.sourceId}-${item.nativeId}-${idx}`}
            >
              {(item) => (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 8,
                    paddingVertical: 4,
                  }}
                >
                  <VenireGlyph
                    name={item().action === "skip" ? "chevronRight" : "download"}
                    size={15}
                    color={() => c().onSurfaceVariant}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: c().onSurface,
                      }}
                    >
                      {item().destFilePath}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: c().onSurfaceVariant }}>
                      {`${item().sourceId} #${item().nativeId} · ${item().action}`}
                    </Text>
                  </View>
                </View>
              )}
            </Each>
          </View>
        </Scroll>
      )}

      <Divider orientation="horizontal" inset="fullWidth" />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Button
          testID="ptilo_bulk_replan_btn"
          variant="outlined"
          size="small"
          shape="round"
          label="刷新路径预览"
          disabled={Boolean(props.planning) || seedCount() === 0}
          onPress={props.onRefreshPlan}
        />
        <Button
          testID="ptilo_bulk_execute_btn"
          variant="filled"
          size="small"
          shape="round"
          label={props.executing ? "正在批量下载…" : "开始批量下载"}
          disabled={Boolean(props.executing) || seedCount() === 0}
          onPress={() => props.onExecuteBatch?.(true)}
        />
      </View>
    </View>
  );
}

export function Tree__PtiloBulkDownloadManagerPanelState__buildQueueTab(
  props: PtiloBulkDownloadManagerProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const activeFilter = () => props.queueStateFilter ?? "ALL";
  const tasks = () => props.queueTasks ?? [];
  const completedCount = () =>
    tasks().filter((t) => t.state.toUpperCase() === "COMPLETED").length;

  return (
    <View style={{ rowGap: 10 }}>
      <ButtonGroup variant="connected" size="extraSmall">
        <Each of={QUEUE_FILTERS} key={(f) => f.id}>
          {(f) => (
            <ButtonGroupItem
              testID={`ptilo_bulk_filter_${f().id.toLowerCase()}`}
              label={f().label}
              selected={activeFilter() === f().id}
              onPress={() => props.onChangeQueueFilter?.(f().id)}
            />
          )}
        </Each>
      </ButtonGroup>

      {props.loadingQueue ? (
        <Text
          style={{
            paddingVertical: 20,
            textAlign: "center",
            fontSize: 12.5,
            color: c().onSurfaceVariant,
          }}
        >
          正在加载队列任务…
        </Text>
      ) : tasks().length === 0 ? (
        <Text
          style={{
            paddingVertical: 20,
            textAlign: "center",
            fontSize: 12.5,
            color: c().onSurfaceVariant,
          }}
        >
          暂无匹配状态的下载任务
        </Text>
      ) : (
        <Scroll style={{ maxHeight: 280 }}>
          <View style={{ rowGap: 8 }}>
            <Each of={tasks()} key={(t) => t.canonicalKey}>
              {(task) => (
                <Card
                  variant="filled"
                  radius={16}
                  containerColor="surfaceContainer"
                >
                  <View style={{ padding: 12, rowGap: 6 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        columnGap: 8,
                      }}
                    >
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 13,
                          fontWeight: "700",
                          color: c().onSurface,
                        }}
                      >
                        {task().title || task().canonicalKey}
                      </Text>
                      <Badge
                        inline
                        label={task().state}
                        containerColor={
                          task().state === "FAILED"
                            ? "surfaceContainerHigh"
                            : "primaryContainer"
                        }
                        contentColor={
                          task().state === "FAILED"
                            ? "error"
                            : "onPrimaryContainer"
                        }
                      />
                    </View>
                    <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                      {task().destFilePath}
                    </Text>
                    {task().errorMessage ? (
                      <Text style={{ fontSize: 11, color: c().error }}>
                        {task().errorMessage}
                      </Text>
                    ) : null}
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "flex-end",
                        columnGap: 6,
                      }}
                    >
                      {task().state === "QUEUED" || task().state === "RUNNING" ? (
                        <Button
                          variant="text"
                          size="extraSmall"
                          label="暂停"
                          onPress={() =>
                            props.onQueueAction?.("pause", task().canonicalKey)
                          }
                        />
                      ) : null}
                      {task().state === "PAUSED" || task().state === "FAILED" ? (
                        <Button
                          variant="text"
                          size="extraSmall"
                          label="续传"
                          onPress={() =>
                            props.onQueueAction?.("resume", task().canonicalKey)
                          }
                        />
                      ) : null}
                      {task().state !== "COMPLETED" &&
                      task().state !== "CANCELLED" ? (
                        <Button
                          variant="text"
                          size="extraSmall"
                          label="取消"
                          onPress={() =>
                            props.onQueueAction?.("cancel", task().canonicalKey)
                          }
                        />
                      ) : null}
                    </View>
                  </View>
                </Card>
              )}
            </Each>
          </View>
        </Scroll>
      )}

      <Divider orientation="horizontal" inset="fullWidth" />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <Button
          testID="ptilo_bulk_clear_completed_btn"
          variant="text"
          size="small"
          label={`清理已完成 (${completedCount()})`}
          disabled={completedCount() === 0}
          onPress={props.onClearCompleted}
        />
        <View style={{ flexDirection: "row", columnGap: 8 }}>
          <Button
            testID="ptilo_bulk_refresh_queue_btn"
            variant="outlined"
            size="small"
            shape="round"
            label="刷新"
            onPress={props.onRefreshQueue}
          />
          <Button
            testID="ptilo_bulk_run_queued_btn"
            variant="filled"
            size="small"
            shape="round"
            label="执行排队批次"
            disabled={Boolean(props.executing)}
            onPress={() => props.onExecuteBatch?.(false)}
          />
        </View>
      </View>
    </View>
  );
}
