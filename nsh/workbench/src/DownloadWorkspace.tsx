import { cleanup, Clipboard, effect, signal, Text, untracked, View } from "nsh";
import { moveToTrash, openPath, revealPath } from "nsh/desktop";
import { platform } from "os";
import { downloadTimeline } from "./downloadTimeline";
import { DownloadStorageHost } from "./DownloadStorageHost";
import { DownloadNovelExport } from "./DownloadNovelExport";
import { SiteScroll } from "./MobileSiteChrome";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { PtiloDownloadCenter } from "../../packages/venire-ui/src/components/downloads/PtiloDownloadCenter";
import type {
  CenterAction,
  CenterPage,
  CenterQuery,
  CenterRow,
  CenterTask,
} from "../../packages/venire-ui/src/components/downloads/centerContract";
import { isDownloadImagePath } from "../../packages/venire-ui/src/components/downloads/ptilo_download_models";
import {
  K_PTILO_DEFAULT_PATH_TEMPLATE,
  PtiloDownloadPathPlannerCardAdapter,
} from "../../packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapter";
import {
  DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
  PtiloDownloadAutomationSettingsSectionAdapter,
  type PtiloDownloadAutomationConfig,
  type PtiloDownloadPostActionTrigger,
} from "../../packages/venire-ui/src/components/downloads/PtiloDownloadAutomationAdapter";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { AppWorkspacePagesProps } from "./AppWorkspacePages";
import { centerAction, centerPage, downloadRequest } from "./downloadClient";
import { dispatchRpc } from "./ptiloBackend";
import { mapBooruPost, mapIllustSummary, toFileUrl, type RawBooruPost } from "./ptiloBackendCodec";
import {
  breezeComicReaderLaunch,
  downloadReaderLaunch,
  type ReaderLaunch,
} from "./ptilo/readerLaunch";
import {
  fetchBreezeChapterPages,
  fetchBreezeComicDetail,
  normalizeComicSummary,
} from "./rossiBackend";
import { asArtwork } from "./rossiArtwork";
import { findDownloadChapterViaCrux } from "./rossiCruxBridge";
import { pauseAllRossiDownloads, resumeAllRossiDownloads, rossiDownloadCruxView } from "./rossiDownloads";
import { SharedDownloadSiteRegistry } from "../../packages/venire-ui/src/components/downloads/shared_download_parity";
import { TopBarConfiguredActions, type TopBarConfiguredActionSpec } from "./topBarZoneAdapter";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";

export function DownloadWorkspace(props: {
  host: AppWorkspacePagesProps;
  openReader: (launch: ReaderLaunch) => void;
}) {
  const host = props.host;
  const store = host.sharedStore;
  const site = () => {
    if (host.isRossiWorkspace?.()) return { id: "rossi", name: "Rossi" };
    const current = store.activeSiteContext();
    return {
      id: current.isMultiSource ? "" : current.shortSourceKey || current.sourceId,
      name: current.displayName,
    };
  };
  const query = signal<CenterQuery>({
    source: "",
    oldestFirst: false,
    tab: "all",
    status: "all",
    page: 0,
    grouping: "none",
    fileStatus: "all",
    search: "",
  });
  const page = signal<CenterPage | null>(null);
  const error = signal("");
  const previous = signal<string | null>(null);
  const template = () => store.stringValue("download.pathTemplate", K_PTILO_DEFAULT_PATH_TEMPLATE);
  let alive = true;
  let serial = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastSite = site().id;
  let openSerial = 0;
  const fail = (e: unknown) => {
    if (alive) error.set(e instanceof Error ? e.message : String(e));
  };
  const schedule = (ms: number) => {
    if (!alive) return;
    clearTimeout(timer);
    timer = setTimeout(() => void load(), ms);
  };
  const load = async () => {
    const ticket = ++serial;
    const request = query();
    try {
      const result = await centerPage(request, host.backendReady());
      if (!alive || ticket !== serial) return;
      if (request.page >= result.pages) {
        change({ page: result.pages - 1 });
        return;
      }
      page.set(result);
      if (result.running > 0) schedule(1100);
    } catch (e) {
      if (ticket === serial) fail(e);
    }
  };
  const refresh = () => {
    error.set("");
    serial++;
    schedule(0);
  };
  const change = (patch: Partial<CenterQuery>) => {
    serial++;
    error.set("");
    query.update((current) => ({ ...current, ...patch, page: patch.page ?? 0 }));
    page.set(null);
    schedule(patch.search !== undefined ? 180 : 0);
  };
  effect(() => {
    const id = site().id;
    host.backendReady();
    untracked(() => {
      if (id !== lastSite) {
        lastSite = id;
        change({ source: "" });
      } else refresh();
    });
  });
  cleanup(SharedDownloadSiteRegistry.instance.onChanged(refresh));
  cleanup(() => {
    alive = false;
    clearTimeout(timer);
    serial++;
    openSerial++;
  });
  const action = async (op: CenterAction, row?: CenterRow) => {
    error.set("");
    try {
      if (op === "copyPath" || op === "reveal" || op === "trash") {
        if (!row || "fileExists" in row || !row.outputPath) return;
        if (op === "copyPath") {
          if ((await Clipboard.writeText(row.outputPath)) === "failed")
            throw Error(tr("downloads.copyFailed"));
          return;
        }
        if (op === "reveal") return await revealPath(row.outputPath);
        const scope = query();
        const file = await downloadRequest<{ path: string }>({
          op: "trashTarget",
          id: row.taskId,
          expected: row.outputPath,
        });
        if (!alive || file.path !== row.outputPath || query() !== scope) return;
        await moveToTrash(file.path);
        await centerAction("delete", scope, host.backendReady(), row);
        return;
      }
      schedule(180);
      await centerAction(op, query(), host.backendReady(), row);
    } catch (e) {
      fail(e);
    } finally {
      schedule(0);
    }
  };
  // Breeze encodes every asset path segment, including the extension.
  const localImage = (path: string) =>
    (isDownloadImagePath(path) || /(?:\/f_\d+){4}$/.test(path)) &&
    (path.startsWith("/") || path.startsWith("file://"))
      ? { path: toFileUrl(path) }
      : null;
  const art = (row: CenterRow) => {
    const path = "destFilePath" in row ? row.destFilePath : row.outputPath;
    const cover = localImage(path)?.path ?? "";
    return mapIllustSummary({ id: row.nativeId, title: row.title, previewUrl: cover }, cover);
  };
  const open = async (row: CenterRow, detail: boolean) => {
    const ticket = ++openSerial;
    error.set("");
    const path = "destFilePath" in row ? row.destFilePath : row.outputPath;
    try {
      if ("isFromRossi" in row && row.isFromRossi && row.plugin) {
        const result = await fetchBreezeComicDetail(
          normalizeComicSummary(row.plugin, {
            comicId: row.nativeId,
            title: row.title,
            offline: row.status === "completed",
          }),
        );
        if (ticket !== openSerial) return;
        if (!detail && row.chapterId && row.status === "completed") {
          const chapters = (result.detail.chapters ?? []).map((item, i) => ({
            ...item,
            order: item.order ?? i,
          }));
          const matched = findDownloadChapterViaCrux(
            chapters.map((item) => ({ id: item.chapterId, request_id: item.chapterId, order: item.order })),
            row.chapterId,
            false,
          );
          const chapter = matched
            ? chapters.find((item) => item.chapterId === matched.id)
            : chapters.find((item) => item.chapterId === row.chapterId);
          if (!chapter) throw Error(tr("ingest.dl_status_missing"));
          const res = await fetchBreezeChapterPages({
            pluginId: row.plugin,
            comicId: row.nativeId,
            ...chapter,
          });
          if (ticket !== openSerial) return;
          if (!res.ok) throw Error(res.error);
          const launch = breezeComicReaderLaunch({
            title: result.detail.title,
            pluginId: row.plugin,
            comicId: row.nativeId,
            chapterId: row.chapterId,
            chapterTitle: chapter.title,
            chapterOrder: chapter.order,
            chapters,
            pages: res.pages,
            mediaHints: res.mediaHints,
          });
          if (!launch) throw Error(tr("ingest.dl_status_missing"));
          props.openReader(launch);
          return;
        }
        host.onOpenExternalDetail?.(
          { ...result.detail, lastReadChapterId: row.chapterId, lastReadPageIndex: 0 },
          {
            ...asArtwork(result.comic, result.comic.coverUrl),
            id: result.detail.id,
            sourceLabel: result.detail.sourceLabel ?? "Rossi",
            pageCount: result.detail.pageCount,
          },
        );
        return;
      }
      if (
        detail &&
        row.sourceId === "pixiv" &&
        row.nativeId.startsWith("novel:") &&
        host.onBubbleNovel
      ) {
        host.onBubbleNovel(row.nativeId, row.title);
        return;
      }
      if (detail && row.sourceId === "pixiv" && Number(row.nativeId) > 0) {
        const item = art(row);
        host.onOpenDetail(item.id, item);
        return;
      }
      if (detail && row.sourceId !== "pixiv" && row.nativeId && row.sourceId !== "telegram") {
        const raw = await dispatchRpc<RawBooruPost>("booru.post_detail", {
          sourceId: row.sourceId,
          engine: row.sourceId,
          postId: row.nativeId,
        });
        if (ticket !== openSerial) return;
        const item = mapBooruPost(raw, row.sourceId, localImage(path)?.path ?? "");
        host.onOpenDetail(item.id, item);
        return;
      }
      if (!path || ("fileExists" in row ? !row.fileExists : row.status !== "completed"))
        throw Error(tr("ingest.dl_status_missing"));
      const launch = downloadReaderLaunch({
        title: row.title,
        status: "completed",
        targetPath: path,
      });
      if (launch) props.openReader(launch);
      else if (/\.(txt|epub|md|pdf|mp3|m4a|flac|ogg|wav)$/i.test(path)) await openPath(path);
      else await revealPath(path);
    } catch (e) {
      if (ticket === openSerial) fail(e);
    }
  };
  const folder = async () => {
    const dir = await dispatchRpc<{ path: string }>("download.default_dir");
    if (alive) await openPath(dir.path);
  };
  const save = async (next: string) => {
    const old = template();
    if (!next.trim() || next === old) return;
    try {
      await store.setSettingValue("download.pathTemplate", next.trim());
      previous.set(old);
    } catch (e) {
      fail(e);
    }
  };
  const bookmark = (row: CenterTask) => {
    const item = art(row);
    host.onToggleBookmark(item.id, item);
  };
  const theme = useVenireExpressiveTheme();
  const automationConfig = (): PtiloDownloadAutomationConfig => ({
    ...DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
    maxRetries: Math.max(0, Math.min(3, Math.round(store.numberValue("downloads.maxRetries", DEFAULT_DOWNLOAD_AUTOMATION_CONFIG.maxRetries)))),
    trigger: (store.stringValue("downloads.postActionTrigger", DEFAULT_DOWNLOAD_AUTOMATION_CONFIG.trigger) === "on_enqueue"
      ? "on_enqueue"
      : "on_complete") as PtiloDownloadPostActionTrigger,
    autoBookmark: store.boolValue("downloads.autoBookmark", DEFAULT_DOWNLOAD_AUTOMATION_CONFIG.autoBookmark),
    autoKeep: store.boolValue("downloads.autoKeep", DEFAULT_DOWNLOAD_AUTOMATION_CONFIG.autoKeep),
    autoWatchLater: store.boolValue("downloads.autoWatchLater", DEFAULT_DOWNLOAD_AUTOMATION_CONFIG.autoWatchLater),
    autoReact: store.boolValue("downloads.autoReact", DEFAULT_DOWNLOAD_AUTOMATION_CONFIG.autoReact),
    applyOnSaveWhileReading: store.boolValue(
      "downloads.applyOnSaveWhileReading",
      DEFAULT_DOWNLOAD_AUTOMATION_CONFIG.applyOnSaveWhileReading,
    ),
  });
  const saveAutomationConfig = (next: PtiloDownloadAutomationConfig) => {
    void Promise.all([
      store.setSettingValue("downloads.maxRetries", next.maxRetries),
      store.setSettingValue("downloads.postActionTrigger", next.trigger),
      store.setSettingValue("downloads.autoBookmark", next.autoBookmark),
      store.setSettingValue("downloads.autoKeep", next.autoKeep),
      store.setSettingValue("downloads.autoWatchLater", next.autoWatchLater),
      store.setSettingValue("downloads.autoReact", next.autoReact),
      store.setSettingValue("downloads.applyOnSaveWhileReading", next.applyOnSaveWhileReading),
    ]).catch(fail);
  };
  const showAutomation = () => Boolean(host.isRossiWorkspace?.() || query().source === "rossi");
  const cruxView = () => rossiDownloadCruxView();
  const formatBytes = (bytes: number) =>
    bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
  return (
    <SiteScroll style={{ flex: 1, width: "100%", height: "100%" }}>
      <View
        style={{
          width: "100%",
          paddingHorizontal: host.compact ? 12 : 24,
          paddingVertical: host.compact ? 10 : 12,
          rowGap: 12,
        }}
      >
        {showAutomation() && cruxView() ? (
          <View
            testID="rossi_download_crux_queue_bar"
            style={{
              width: "100%",
              maxWidth: 1080,
              alignSelf: "center",
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainerLow,
              borderWidth: 1,
              borderColor: theme().colors.outlineVariant,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {`Crux · 活跃 ${cruxView()!.active_count} · 排队 ${cruxView()!.queued_count} · 让路 ${cruxView()!.yielded_count ?? 0} · 暂停 ${cruxView()!.paused_count} · 失败 ${cruxView()!.failed_count} · 取消 ${cruxView()!.cancelled_count ?? 0} · 并发 ${cruxView()!.effective_concurrency}${cruxView()!.reader_active ? "（阅读让路中）" : ""}${cruxView()!.storage_summary ? ` · ${formatBytes(cruxView()!.storage_summary!.total_bytes)}` : ""}`}
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View
                testID="rossi_download_pause_all_btn"
                onPress={() => {
                  pauseAllRossiDownloads();
                  refresh();
                }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: theme().colors.secondaryContainer,
                }}
              >
                <Text style={{ fontSize: 12, color: theme().colors.onSecondaryContainer }}>全部暂停</Text>
              </View>
              <View
                testID="rossi_download_resume_all_btn"
                onPress={() => {
                  resumeAllRossiDownloads();
                  refresh();
                }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: theme().colors.primaryContainer,
                }}
              >
                <Text style={{ fontSize: 12, color: theme().colors.onPrimaryContainer }}>全部恢复</Text>
              </View>
            </View>
          </View>
        ) : null}
        {showAutomation() ? (
          <View
            testID="rossi_download_automation_card"
            style={{
              width: "100%",
              maxWidth: 1080,
              alignSelf: "center",
              padding: 12,
              borderRadius: 16,
              backgroundColor: theme().colors.surfaceContainerLow,
              borderWidth: 1,
              borderColor: theme().colors.outlineVariant,
            }}
          >
            <PtiloDownloadAutomationSettingsSectionAdapter
              testID="rossi_download_automation_section"
              config={automationConfig}
              isDark={host.isDark}
              compact={() => host.compact}
              onChange={saveAutomationConfig}
            />
          </View>
        ) : null}
        <PtiloDownloadCenter
          timelineSections={downloadTimeline}
          feed={store}
          query={query}
          change={change}
          site={site}
          page={page}
          error={error}
          canManage={host.backendReady}
          desktopFiles={!["android", "ios", "web"].includes(platform())}
          onRefresh={refresh}
          actionsSlot={(ctx) => {
            const list: TopBarConfiguredActionSpec[] = [];
            if (ctx.showGridToggle) {
              list.push({
                id: "layout",
                testID: ctx.isGrid ? "downloads-list" : "downloads-grid",
                label: tr(ctx.isGrid ? "downloads.list" : "downloads.grid"),
                defaultPlacement: "visible",
                onPress: ctx.toggleGrid,
                renderIcon: () => <VenireGlyph name={ctx.isGrid ? "layers" : "gridView"} size={15} />,
              });
            }
            if (ctx.canManage) {
              list.push({
                id: "folder",
                testID: "downloads-folder",
                label: tr("downloads.folder"),
                defaultPlacement: "visible",
                onPress: ctx.openFolder,
                renderIcon: () => <VenireGlyph name="folder" size={15} />,
              });
            }
            list.push({
              id: "tools",
              testID: "downloads-tools",
              label: tr("downloads.tools"),
              selected: ctx.menuOpen,
              defaultPlacement: "visible",
              onPress: ctx.toggleMenu,
              renderIcon: () => <VenireGlyph name="sliders" size={15} />,
            });
            list.push({
              id: "refresh",
              label: tr("common.refresh"),
              defaultPlacement: "hidden",
              onPress: refresh,
              renderIcon: () => <VenireGlyph name="refresh" size={15} />,
            });
            return (
              <TopBarConfiguredActions
                testID="downloads-topbar-actions"
                zoneConfig={() => store.resolveTopBarConfigForPage("downloads")}
                ruleSource="topBarActions"
                size={() => 32}
                spacing={2}
                showCustomizeInOverflow={Boolean(host.onOpenTopBarCustomizer)}
                onOpenCustomize={host.onOpenTopBarCustomizer}
                actions={list}
              />
            );
          }}
          onBack={
            host.onBubbleBack ??
            (() => host.onSelectNav(host.isRossiWorkspace?.() ? "rossi:discover" : "recommend"))
          }
          onOpenFolder={() => void folder().catch(fail)}
          onDetail={(row) => void open(row, true)}
          onOpen={(row) => void open(row, false)}
          bookmarked={(row) => host.bookmarkedIds().includes("illust:" + row.nativeId)}
          onBookmark={bookmark}
          onAction={action}
          localImage={localImage}
          storage={() => <DownloadStorageHost store={store} compact={host.compact} />}
          exportNovels={(close) => <DownloadNovelExport close={close} refresh={refresh} />}
          editor={() => (
            <PtiloDownloadPathPlannerCardAdapter
              template={template}
              previousTemplate={previous}
              compact={() => host.compact}
              isDark={host.isDark}
              onApply={save}
              onRollback={() => {
                const value = previous();
                if (value) void save(value);
              }}
            />
          )}
        />
      </View>
    </SiteScroll>
  );
}
