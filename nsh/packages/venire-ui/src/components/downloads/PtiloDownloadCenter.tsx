import {
  cleanup,
  computed,
  Scroll,
  signal,
  Text,
  View,
  type JSX,
  type PixelSize,
} from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Dialog,
  Icon,
  IconButton,
} from "nsh-m3";
import {
  APPS,
  ARROW_BACK,
  ARROW_DOWNWARD,
  ARROW_UPWARD,
  CALENDAR_CLOCK,
  CHEVRON_LEFT,
  CHEVRON_RIGHT,
  DOWNLOAD,
  DOWNLOAD_DONE,
  ERROR,
  FILTER_ALT,
  FOLDER,
  GRID_VIEW,
  HISTORY,
  LAYERS,
  MENU_BOOK,
  MORE_HORIZ,
  VIEW_AGENDA,
} from "nsh-m3/icons/rounded";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../expressive/VenireSuperellipseButtons";
import { PtiloOverlayArtworkCard } from "../cards/PtiloOverlayArtworkCard";
import {
  PtiloDownloadHistoryControlsAdapter,
  PtiloDownloadHistoryTileAdapter,
} from "./PtiloDownloadHistoryAdapter";
import { PtiloDownloadStatusChip } from "./PtiloDownloadProgressParts";
import { PtiloDownloadTaskStatusCard } from "./PtiloDownloadProgressAndStatus";
import {
  DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
  ptiloFormatBytes,
} from "./ptilo_download_models";
import {
  centerTabs,
  type CenterAction,
  type CenterPage,
  type CenterQuery,
  type CenterRow,
  type CenterTask,
} from "./centerContract";

import {
  PtiloMasonryGrid,
  type PtiloMasonryCellGeometry,
  type PtiloCardAspectMode,
  type PtiloFeedLayoutMode,
} from "../discover/PtiloMasonryGrid";
import {
  PtiloTimelineFeed,
  type PtiloTimelineSection,
} from "../discover/ptilo_timeline_feed";

export interface CenterProps {
  timelineSections: (
    items: readonly CenterRow[],
    oldestFirst: boolean,
  ) => readonly PtiloTimelineSection<CenterRow>[];
  feed?: {
    cardLayoutMode: () => PtiloFeedLayoutMode;
    cardAspectMode: () => PtiloCardAspectMode;
    cardDensityOffset: () => number;
    cardGridSpacingDp: () => number;
    cardMinWidthDp: () => number;
    cardCornerRadiusDp: () => number;
  };
  query: () => CenterQuery;
  change: (patch: Partial<CenterQuery>) => void;
  page: () => CenterPage | null;
  site: () => { id: string; name: string };
  error: () => string;
  onRefresh: () => void;
  onBack: () => void;
  onOpenFolder: () => void;
  actionsSlot?: (ctx: {
    readonly isGrid: boolean;
    readonly toggleGrid: () => void;
    readonly openFolder: () => void;
    readonly canManage: boolean;
    readonly menuOpen: boolean;
    readonly toggleMenu: () => void;
    readonly showGridToggle: boolean;
  }) => JSX.Element;
  onOpen: (row: CenterRow) => void;
  onDetail: (row: CenterRow) => void;
  onAction: (action: CenterAction, row?: CenterRow) => void;
  localImage: (path: string) => { path: string } | null;
  bookmarked: (item: CenterTask) => boolean;
  onBookmark: (item: CenterTask) => void;
  exportNovels: (close: () => void) => JSX.Element;
  editor: () => JSX.Element;
  storage: () => JSX.Element;
  canManage: () => boolean;
  desktopFiles?: boolean;
}
const tabIcons = [APPS, DOWNLOAD, DOWNLOAD_DONE, ERROR, HISTORY];
type Confirmation = {
  query: CenterQuery;
  action: CenterAction;
  row?: CenterRow;
  title: string;
  body: string;
};
const label = (name: string) => tr("downloads." + name);

export function PtiloDownloadCenter(p: CenterProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const dark = () => theme().isDark;
  const width = signal(0);
  const narrow = () => width() < 640;
  const grid = signal(p.feed?.cardLayoutMode() !== "stream");
  const timeline = signal(false);
  // Collect intrinsic sizes from mounted covers only. Batch reflows and
  // bound the viewport cache to four download pages.
  const sizes = new Map<string, PixelSize>();
  const sizeVersion = signal(0);
  let reflow: ReturnType<typeof setTimeout> | undefined;
  cleanup(() => clearTimeout(reflow));
  const remember = (path: string, size: PixelSize) => {
    if (size.width <= 0 || size.height <= 0) return;
    const cached = sizes.get(path);
    if (cached?.width === size.width && cached.height === size.height) return;
    sizes.set(path, size);
    if (sizes.size > 96) sizes.delete(sizes.keys().next().value!);
    reflow ??= setTimeout(() => {
      reflow = undefined;
      sizeVersion.update((n) => n + 1);
    }, 60);
  };
  const panel = signal<"none" | "menu" | "editor" | "storage" | "novels">(
    "none",
  );
  const confirm = signal<Confirmation | null>(null);
  const focus = signal<CenterTask | null>(null);
  const q = p.query;
  const page = p.page;
  const sections = computed(() => {
    const items = page()?.items;
    return timeline() && items?.length
      ? p.timelineSections(items, !!q().oldestFirst)
      : [];
  });
  const labels = () => ({
    ...DEFAULT_PTILO_DOWNLOAD_CENTER_LABELS,
    downloading: label("running"),
    waiting: label("queued"),
    paused: label("paused"),
    failed: label("failed"),
    cancelled: label("cancelled"),
    downloaded: label("done"),
    open: label("open"),
    pause: label("pause"),
    start: label("resume"),
    cancel: label("cancel"),
    retryDownload: label("retry"),
    redownload: tr("ingest.dl_redownload"),
    deleteRecord: label("remove"),
    deleteWithFiles: label("trash"),
    groupNone: label("none"),
    groupSource: label("bySource"),
    groupWork: label("byWork"),
  });
  const selectTab = (index: number) => {
    panel.set("none");
    p.change({ tab: centerTabs[index], status: "all" });
  };
  const remove = (row: CenterRow) => {
    focus.set(null);
    confirm.set({
      query: q(),
      action: "fileExists" in row ? "deleteHistory" : "delete",
      row,
      title: label("remove"),
      body: tr("downloads.removeItem", { title: row.title || row.taskId }),
    });
  };
  const batch = (action: CenterAction) => {
    panel.set("none");
    const count =
      action === "clearHistory" ? page()?.matched : page()?.clearable;
    if (
      action === "clearCompleted" ||
      action === "clearHistory" ||
      action === "cancelAll"
    ) {
      const body =
        action === "cancelAll"
          ? label("cancelTasks")
          : tr(
              action === "clearHistory"
                ? "ingest.dl_clear_history_body"
                : "ingest.dl_clear_completed_body",
              { count },
            );
      confirm.set({ query: q(), action, title: label(action), body });
    } else p.onAction(action);
  };
  const tool = (key: string, press: () => void) => (
    <Button
      testID={"downloads-" + key}
      size="extraSmall"
      variant="tonal"
      label={label(key)}
      onPress={press}
    />
  );
  const icon = (
    key: string,
    source: string,
    press: () => void,
    selected?: boolean,
  ) => (
    <IconButton
      testID={"downloads-" + key}
      accessibilityLabel={label(key)}
      size="small"
      shape="square"
      variant={selected ? "tonal" : "text"}
      selected={selected}
      onPress={press}
    >
      <Icon
        source={source}
        size={18}
        color={selected ? c().onSecondaryContainer : c().onSurfaceVariant}
      />
    </IconButton>
  );
  const tabs = () => (
    <Scroll horizontal style={{ flexShrink: 1, minWidth: 0, flexGrow: 0 }}>
      <ButtonGroup variant="connected" size="extraSmall" testID="downloads-tabs">
        {centerTabs.map((tab, i) => {
          const selected = q().tab === tab;
          const count = page()?.[tab] ?? 0;
          const tabLabel =
            !narrow() || selected
              ? `${label(tab)} ${count}`
              : String(count);
          const iconColor = selected
            ? c().onSecondaryContainer
            : tab === "failed" && count > 0
              ? c().error
              : tab === "active" && count > 0
                ? c().primary
                : c().onSurfaceVariant;
          return (
            <ButtonGroupItem
              testID={"downloads_tab_" + i}
              label={tabLabel}
              accessibilityLabel={label(tab) + " (" + count + ")"}
              accessibilityState={{ selected }}
              selected={selected}
              leadingIcon={<Icon source={tabIcons[i]} size={15} color={iconColor} />}
              onPress={() => selectTab(i)}
            />
          );
        })}
      </ButtonGroup>
    </Scroll>
  );
  const actions = () => {
    if (p.actionsSlot) {
      return (
        <View style={{ flexShrink: 0 }}>
          {p.actionsSlot({
            isGrid: grid(),
            toggleGrid: () => grid.update((v) => !v),
            openFolder: p.onOpenFolder,
            canManage: p.canManage(),
            menuOpen: panel() === "menu",
            toggleMenu: () => panel.update((v) => (v === "menu" ? "none" : "menu")),
            showGridToggle: q().tab !== "history",
          })}
        </View>
      );
    }
    const list: { key: string; source: string; press: () => void; selected?: boolean }[] = [];
    if (q().tab !== "history") {
      list.push({
        key: grid() ? "list" : "grid",
        source: grid() ? VIEW_AGENDA : GRID_VIEW,
        press: () => grid.update((v) => !v),
      });
    }
    if (p.canManage()) {
      list.push({ key: "folder", source: FOLDER, press: p.onOpenFolder });
    }
    list.push({
      key: "tools",
      source: MORE_HORIZ,
      press: () => panel.update((v) => (v === "menu" ? "none" : "menu")),
      selected: panel() === "menu",
    });
    return (
      <View style={{ flexShrink: 0 }}>
        <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
          {list.map((it, idx) => (
            <VenireSuperellipseConnectedItem
              testID={"downloads-" + it.key}
              index={idx}
              count={list.length}
              size={34}
              outerRadius={17}
              selected={it.selected}
              label=""
              accessibilityLabel={label(it.key)}
              leadingIcon={
                <Icon
                  source={it.source}
                  size={17}
                  color={it.selected ? c().onSecondaryContainer : c().onSurfaceVariant}
                />
              }
              onPress={it.press}
            />
          ))}
        </VenireSuperellipseConnectedGroup>
      </View>
    );
  };
  const pager = () =>
    page() && page()!.pages > 1 ? (
      <View
        testID="downloads-pagination"
        class="flex-row items-center gap-[2px]"
        style={{ flexShrink: 0 }}
      >
        <IconButton
          testID="downloads-page-prev"
          accessibilityLabel={label("previous")}
          variant="text"
          size="extraSmall"
          disabled={!q().page}
          onPress={() => p.change({ page: q().page - 1 })}
        >
          <Icon source={CHEVRON_LEFT} size={18} color={c().onSurfaceVariant} />
        </IconButton>
        <Text
          style={{
            color: c().onSurfaceVariant,
            fontSize: 12,
            fontWeight: "700",
            textAlign: "center",
          }}
        >
          {q().page + 1}/{page()!.pages}
        </Text>
        <IconButton
          testID="downloads-page-next"
          accessibilityLabel={label("next")}
          variant="text"
          size="extraSmall"
          disabled={q().page + 1 >= page()!.pages}
          onPress={() => p.change({ page: q().page + 1 })}
        >
          <Icon source={CHEVRON_RIGHT} size={18} color={c().onSurfaceVariant} />
        </IconButton>
      </View>
    ) : null;
  const groupingLabel = () => {
    const g = q().grouping;
    return g === "work"
      ? labels().groupWork
      : g === "source"
        ? labels().groupSource
        : labels().groupNone;
  };
  const viewControls = () => (
    <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
      <ButtonGroupItem
        testID="downloads-sort-time"
        leadingIcon={
          <Icon
            source={q().oldestFirst ? ARROW_UPWARD : ARROW_DOWNWARD}
            size={15}
          />
        }
        label={label(q().oldestFirst ? "oldest" : "newest")}
        onPress={() =>
          p.change({ oldestFirst: !q().oldestFirst, grouping: "none" })
        }
      />
      <ButtonGroupItem
        testID="downloads-timeline"
        selected={timeline()}
        leadingIcon={<Icon source={CALENDAR_CLOCK} size={15} />}
        label={label("timeline")}
        accessibilityState={{ selected: timeline() }}
        onPress={() => {
          if (!timeline() && q().grouping !== "none")
            p.change({ grouping: "none" });
          timeline.update((v) => !v);
        }}
      />
      <ButtonGroupItem
        testID="stats-pill-grouping"
        selected={q().grouping !== "none"}
        leadingIcon={<Icon source={LAYERS} size={15} />}
        label={groupingLabel()}
        accessibilityState={{ selected: q().grouping !== "none" }}
        onPress={() => {
          timeline.set(false);
          p.change({
            grouping:
              q().grouping === "none"
                ? "work"
                : q().grouping === "work"
                  ? "source"
                  : "none",
          });
        }}
      />
    </ButtonGroup>
  );
  const metaCaption = () => {
    const cur = page();
    if (!cur) return "";
    const parts: string[] = [];
    if (cur.bytes > 0) parts.push(ptiloFormatBytes(cur.bytes));
    if (cur.speed !== undefined && cur.speed > 0) parts.push(`${ptiloFormatBytes(Math.round(cur.speed))}/s`);
    return parts.join(" · ");
  };
  const taskCard = (task: CenterTask, menu = false) => {
    const action = (op: CenterAction) => {
      focus.set(null);
      p.onAction(op, task);
    };
    const repeat = task.canRedownload || task.isFromRossi;
    return (
      <PtiloDownloadTaskStatusCard
        testID={"downloads_task_" + task.taskId}
        isDark={dark}
        labels={labels()}
        task={task}
        onMenu={menu ? undefined : () => focus.set(task)}
        onRequestDeleteWithFiles={
          menu &&
          p.desktopFiles &&
          task.status === "completed" &&
          !task.isFromRossi &&
          !task.sharedRossi &&
          task.outputPath
            ? () => {
                focus.set(null);
                confirm.set({
                  query: q(),
                  action: "trash",
                  row: task,
                  title: label("trash"),
                  body: tr("downloads.trashConfirm", { path: task.outputPath }),
                });
              }
            : undefined
        }
        resolveLocalImage={p.localImage}
        onOpenDetail={() => {
          focus.set(null);
          p.onDetail(task);
        }}
        onOpenFile={
          task.outputPath || task.isFromRossi
            ? () => {
                focus.set(null);
                p.onOpen(task);
              }
            : undefined
        }
        onTogglePause={() =>
          action(task.status === "paused" ? "resume" : "pause")
        }
        onRetry={repeat ? () => action("retry") : undefined}
        onCancel={() => action("cancel")}
        onRedownload={
          task.canRedownload ? () => action("redownload") : undefined
        }
        onDeleteRecord={
          !task.isFromRossi &&
          !task.sharedRossi &&
          ["completed", "cancelled", "failed"].includes(task.status)
            ? () => remove(task)
            : undefined
        }
      />
    );
  };
  const renderRow = (row: CenterRow, geometry: PtiloMasonryCellGeometry) => {
    if ("fileExists" in row)
      return (
        <PtiloDownloadHistoryTileAdapter
          item={row}
          isDark={dark}
          wide={() => !narrow()}
          labels={labels()}
          resolveLocalImage={p.localImage}
          onOpenDetail={() => p.onDetail(row)}
          onOpenFile={() => p.onOpen(row)}
          onRedownload={() => p.onAction("redownload", row)}
          onDeleteEntry={() => remove(row)}
        />
      );
    const local =
      row.status === "completed" ? p.localImage(row.outputPath) : null;
    if (!grid() || !local || !width())
      return <View class="w-full">{taskCard(row)}</View>;
    const w = geometry.width;
    return (
      <View
        class="relative"
        style={{ width: w }}
        onContextMenu={() => focus.set(row)}
      >
        <PtiloOverlayArtworkCard
          testID={"download-cover-" + row.taskId}
          width={w}
          height={Math.round(geometry.height)}
          cornerRadius={p.feed?.cardCornerRadiusDp()}
          onCoverLoad={({ size }) => remember(row.outputPath, size)}
          isDark={dark}
          artwork={{
            id: row.taskId,
            cover: local.path,
            title: row.title || row.nativeId,
            artistName: row.sourceDisplayName || row.sourceId,
            bookmarkCount: 0,
          }}
          showBookmarkCount={false}
          showBookmarkAction={row.sourceId === "pixiv" && row.workId > 0}
          bookmarked={() => p.bookmarked(row)}
          onToggleBookmark={() => p.onBookmark(row)}
          onOpenDetail={() => p.onDetail(row)}
          onOpenReader={() => p.onOpen(row)}
        />
        <View class="absolute left-[7px] top-[7px]">
          <PtiloDownloadStatusChip
            task={row}
            isDark={dark}
            labels={labels()}
            onPress={() => focus.set(row)}
          />
        </View>
      </View>
    );
  };
  const feed = (items: readonly CenterRow[]) => (
    <PtiloMasonryGrid<CenterRow>
      testID="downloads-feed"
      items={items}
      itemKey={(row) => row.taskId}
      viewportWidth={width()}
      layoutMode={grid() && q().tab !== "history" ? "masonry" : "stream"}
      aspectMode={p.feed?.cardAspectMode()}
      densityOffset={p.feed?.cardDensityOffset()}
      cardMinWidthDp={p.feed?.cardMinWidthDp() ?? 210}
      spacing={p.feed?.cardGridSpacingDp()}
      getItemSize={(row) => {
        sizeVersion();
        return (
          ("outputPath" in row && sizes.get(row.outputPath)) || {
            width: 0,
            height: 0,
          }
        );
      }}
      renderItem={(row, geometry) => {
        const ms =
          "lastDownloadedAt" in row ? row.lastDownloadedAt : row.updatedAt;
        const date = new Date(ms);
        const two = (n: number) => String(n).padStart(2, "0");
        const stamp =
          ms > 0
            ? (timeline() && sections().length
                ? ""
                : date.getFullYear() +
                  "-" +
                  two(date.getMonth() + 1) +
                  "-" +
                  two(date.getDate()) +
                  "  ") +
              two(date.getHours()) +
              ":" +
              two(date.getMinutes())
            : label("undated");
        return (
          <View class="w-full gap-[4px]">
            {renderRow(row, geometry)}
            <Text
              testID={"downloads-time-" + row.taskId}
              style={{ fontSize: 11, color: c().onSurfaceVariant }}
            >
              {stamp}
            </Text>
          </View>
        );
      }}
    />
  );
  return (
    <View
      testID="ptilo_downloads_page"
      class="w-full flex-col gap-[8px]"
      style={{ maxWidth: 1080, alignSelf: "center", minWidth: 0 }}
      onLayout={({ bounds }) => width.set(Math.floor(bounds.size.width))}
    >
      <View class="flex-row items-center gap-[8px]">
        <IconButton
          testID="downloads-back"
          accessibilityLabel={tr("common.back")}
          size="extraSmall"
          variant="tonal"
          onPress={p.onBack}
        >
          <Icon
            source={ARROW_BACK}
            size={18}
            color={c().onSecondaryContainer}
          />
        </IconButton>
        <Text
          style={{
            color: c().onSurface,
            fontSize: 18,
            fontWeight: "800",
            flexShrink: 1,
          }}
        >
          {label("title")}
        </Text>
        {page() ? (
          <View
            class="rounded-full px-[8px] py-[2px]"
            style={{ backgroundColor: c().secondaryContainer }}
          >
            <Text
              style={{
                color: c().onSecondaryContainer,
                fontSize: 11,
                fontWeight: "700",
              }}
            >
              {page()!.matched +
                "/" +
                (q().tab === "history" ? page()!.history : page()!.all)}
            </Text>
          </View>
        ) : null}
        {metaCaption() ? (
          <Text
            style={{
              color: c().onSurfaceVariant,
              fontSize: 11,
              fontWeight: "600",
              flexShrink: 1,
            }}
          >
            {metaCaption()}
          </Text>
        ) : null}
        <View class="flex-1" />
        {actions()}
      </View>
      <View class="w-full flex-row items-center justify-between gap-[8px]">
        {tabs()}
        {!narrow() ? pager() : null}
      </View>
      <View class="w-full flex-row flex-wrap items-center justify-between gap-[6px]">
        <Scroll
          horizontal
          testID="downloads_site_filter_group"
          style={{ flexShrink: 1, minWidth: 0, flexGrow: 0 }}
        >
          <ButtonGroup variant="connected" size="extraSmall">
            {p.site().id && p.site().id !== "rossi" ? (
              <ButtonGroupItem
                label={
                  narrow()
                    ? p.site().name
                    : tr("downloads.site", { site: p.site().name })
                }
                selected={q().source === p.site().id}
                leadingIcon={<Icon source={FILTER_ALT} size={15} />}
                onPress={() => p.change({ source: p.site().id })}
              />
            ) : null}
            <ButtonGroupItem
              testID="downloads-all-sites"
              label={label("sites")}
              selected={!q().source}
              leadingIcon={<Icon source={APPS} size={15} />}
              onPress={() => p.change({ source: "" })}
            />
            <ButtonGroupItem
              testID="downloads-rossi"
              label={label("rossi")}
              selected={q().source === "rossi"}
              leadingIcon={<Icon source={MENU_BOOK} size={15} />}
              onPress={() => p.change({ source: "rossi" })}
            />
          </ButtonGroup>
        </Scroll>
        {narrow() ? pager() : viewControls()}
      </View>
      {narrow() ? viewControls() : null}
      {q().tab === "active" &&
      (page()?.queued || page()?.paused || q().status !== "all") ? (
        <Scroll horizontal style={{ width: "100%", flexGrow: 0 }}>
          <ButtonGroup variant="connected" size="extraSmall">
            {(["all", "running", "queued", "paused"] as const).map((status) => (
              <ButtonGroupItem
                label={label(status)}
                selected={status === q().status}
                onPress={() => p.change({ status })}
              />
            ))}
          </ButtonGroup>
        </Scroll>
      ) : null}
      {panel() === "menu" ? (
        <View class="flex-row flex-wrap gap-[6px]">
          {tool("refresh", () => {
            panel.set("none");
            p.onRefresh();
          })}
          {p.canManage() && (!q().source || q().source === "pixiv")
            ? tool("novelMerge", () => panel.set("novels"))
            : null}
          {p.canManage() ? tool("template", () => panel.set("editor")) : null}
          {p.canManage() ? tool("storage", () => panel.set("storage")) : null}
          {page()?.running ? tool("pauseAll", () => batch("pauseAll")) : null}
          {page()?.paused ? tool("resumeAll", () => batch("resumeAll")) : null}
          {page()?.retryable ? tool("retryAll", () => batch("retryAll")) : null}
          {page()?.active ? tool("cancelAll", () => batch("cancelAll")) : null}
          {page()?.clearable
            ? tool("clearCompleted", () => batch("clearCompleted"))
            : null}
        </View>
      ) : null}
      {panel() === "novels" ? p.exportNovels(() => panel.set("none")) : null}
      {panel() === "editor" || panel() === "storage" ? (
        <View class="gap-[6px]">
          <View class="items-end">
            {tool("dismiss", () => panel.set("none"))}
          </View>
          {panel() === "editor" ? p.editor() : p.storage()}
        </View>
      ) : null}
      {p.error() ? (
        <View class="flex-row items-center gap-[8px]">
          <Text style={{ color: c().error, flex: 1 }}>{p.error()}</Text>
          {tool("refresh", p.onRefresh)}
        </View>
      ) : null}
      {q().tab === "history" ? (
        <PtiloDownloadHistoryControlsAdapter
          isDark={dark}
          compact={narrow}
          query={() => q().search}
          onSearchChanged={(search) => p.change({ search })}
          fileFilter={() => q().fileStatus}
          onFileFilterChanged={(fileStatus) => p.change({ fileStatus })}
          totalCount={() => page()?.history ?? 0}
          existingCount={() => page()?.existing ?? 0}
          missingCount={() => page()?.missing ?? 0}
          onClearHistory={() => {
            if (page()?.matched) batch("clearHistory");
          }}
        />
      ) : null}
      {page()?.items.length ? (
        width() > 0 ? (
          timeline() && sections().length ? (
            <PtiloTimelineFeed<CenterRow>
              sections={sections()}
              collapsedPreviewCount={8}
              renderItems={feed}
            />
          ) : (
            <View class="w-full gap-[6px]">
              {timeline() ? (
                <Text style={{ color: c().onSurfaceVariant }}>
                  {label("timelineUnavailable")}
                </Text>
              ) : null}
              {feed(page()!.items)}
            </View>
          )
        ) : null
      ) : !p.error() ? (
        <View
          testID="downloads_tasks_empty"
          class="items-center justify-center gap-[14px] px-[18px] py-[26px]"
          style={{
            backgroundColor: c().surfaceContainerLow,
            borderRadius: 16,
            borderCurve: "continuous",
          }}
        >
          <Text
            style={{ fontSize: 14, color: c().onSurface, textAlign: "center" }}
          >
            {!page()
              ? label("loading")
              : q().tab === "history"
                ? tr("ingest.dl_empty_history")
                : label(page()!.all ? "filtered" : "empty")}
          </Text>
          {page()?.history && q().tab !== "history" ? (
            <Button
              size="extraSmall"
              variant="tonal"
              leadingIcon={<Icon source={HISTORY} size={16} />}
              label={tr("downloads.records", { count: page()!.history })}
              onPress={() => selectTab(4)}
            />
          ) : null}
        </View>
      ) : null}
      {focus() ? (
        <Dialog
          open
          title={label("details")}
          onDismiss={() => focus.set(null)}
          actions={tool("dismiss", () => focus.set(null))}
        >
          {taskCard(focus()!, true)}
          {focus()?.outputPath ? (
            <View class="gap-[6px]">
              <Text style={{ color: c().onSurfaceVariant, fontSize: 12 }}>
                {focus()!.outputPath}
              </Text>
              <View class="flex-row flex-wrap gap-[6px]">
                {tool("copyPath", () => {
                  const row = focus()!;
                  focus.set(null);
                  p.onAction("copyPath", row);
                })}
                {p.desktopFiles && focus()!.status === "completed"
                  ? tool("reveal", () => {
                      const row = focus()!;
                      focus.set(null);
                      p.onAction("reveal", row);
                    })
                  : null}
              </View>
            </View>
          ) : null}
        </Dialog>
      ) : null}
      {confirm() ? (
        <Dialog
          open
          title={confirm()!.title}
          onDismiss={() => confirm.set(null)}
          actions={
            <View class="flex-row items-center gap-[6px]">
              <Button
                variant="text"
                label={label("cancel")}
                onPress={() => confirm.set(null)}
              />
              <Button
                testID="downloads-confirm"
                label={label("confirm")}
                onPress={() => {
                  const pending = confirm();
                  confirm.set(null);
                  if (pending && pending.query === q())
                    p.onAction(pending.action, pending.row);
                }}
              />
            </View>
          }
        >
          <Text style={{ color: c().onSurfaceVariant }}>{confirm()!.body}</Text>
        </Dialog>
      ) : null}
    </View>
  );
}
