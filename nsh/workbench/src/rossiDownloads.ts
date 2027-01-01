import {
  SharedDownloadSiteRegistry, SharedDownloadSiteTask, type SharedDownloadSiteProvider,
} from "../../packages/venire-ui/src/components/downloads/shared_download_parity";
import type { PtiloDownloadPostActionTrigger } from "../../packages/venire-ui/src/components/downloads/PtiloDownloadAutomationAdapter";
import type { PtiloDownloadTaskSummary } from "../../packages/venire-ui/src/components/downloads/ptilo_download_models";
import type { FreyaSharedStore } from "./freyaSharedStore";
import { mutateBookshelf, queryBookshelf, readBreezeRecord } from "./rossiBackend";
import {
  dispatchRossiDomainEvent,
  getRossiDownloadQueueView,
  sortByCruxTaskOrder,
  type RossiDownloadQueueView,
} from "./rossiCruxBridge";

export interface RossiDownloadAutomationOptions {
  readonly autoBookmark?: boolean;
  readonly trigger?: PtiloDownloadPostActionTrigger;
  readonly store?: FreyaSharedStore;
}

let boundAutomationStore: FreyaSharedStore | null = null;

/** Bind the shared Freya store so Rossi downloads follow `PtiloDownloadAutomationConfig`. */
export function bindRossiDownloadAutomationStore(store: FreyaSharedStore | null): void {
  boundAutomationStore = store;
}

export function resolveRossiDownloadAutomation(opts?: RossiDownloadAutomationOptions): {
  readonly autoBookmark: boolean;
  readonly trigger: PtiloDownloadPostActionTrigger;
} {
  const store = opts?.store ?? boundAutomationStore;
  const autoBookmark = opts?.autoBookmark ?? store?.boolValue("downloads.autoBookmark", false) ?? false;
  const rawTrigger = opts?.trigger ?? store?.stringValue("downloads.postActionTrigger", "on_complete");
  const trigger: PtiloDownloadPostActionTrigger = rawTrigger === "on_enqueue" ? "on_enqueue" : "on_complete";
  return { autoBookmark, trigger };
}

export function maybeAutoBookmarkRossiDownload(
  payload: Record<string, unknown>,
  opts?: RossiDownloadAutomationOptions,
): boolean {
  const { autoBookmark, trigger } = resolveRossiDownloadAutomation(opts);
  if (!autoBookmark) return false;
  const action = String(payload.action ?? "enqueue");
  const shouldFire =
    (trigger === "on_enqueue" && action === "enqueue") ||
    (trigger === "on_complete" && action === "complete");
  if (!shouldFire) return false;
  const source = String(payload.source ?? "");
  const comicId = String(payload.comicId ?? "");
  if (!source || !comicId) return false;
  const uniqueKey = `${source}:${comicId}`;
  if (readBreezeRecord("favorites.get", uniqueKey)) return false;
  return mutateBookshelf("favorites.save", {
    source,
    comicId,
    uniqueKey,
    title: String(payload.title ?? comicId),
    description: String(payload.description ?? ""),
    chapterCount: Number(payload.chapterCount ?? 0),
    chapterTitle: String(payload.chapterTitle ?? ""),
    creator: payload.creator ?? { name: String(payload.author ?? "") },
    cover: payload.cover,
    titleMeta: payload.titleMeta,
    metadata: payload.metadata,
  });
}

const registry = SharedDownloadSiteRegistry.instance;
const rows = () => queryBookshelf("offline.list") as Record<string, unknown>[];

function mirrorDownloadToCrux(payload: Record<string, unknown>) {
  const source = String(payload.source ?? "");
  const comicId = String(payload.comicId ?? "");
  const chapterId = String(payload.chapterId ?? "");
  const taskId = String(payload.taskId ?? (source && comicId ? `${source}:${comicId}:${chapterId}` : ""));
  const action = String(payload.action ?? "enqueue");
  if (action === "pause" && taskId) {
    dispatchRossiDomainEvent("rossi_download", { op: "pause_task", task_id: taskId });
  } else if (action === "resume" && taskId) {
    dispatchRossiDomainEvent("rossi_download", { op: "resume_task", task_id: taskId });
  } else if (action === "retry" && taskId) {
    dispatchRossiDomainEvent("rossi_download", { op: "retry_task", task_id: taskId });
  } else if (action === "cancel" && taskId) {
    dispatchRossiDomainEvent("rossi_download", { op: "cancel_task", task_id: taskId });
  } else if (action === "delete" && source && comicId) {
    dispatchRossiDomainEvent("rossi_download", { op: "delete_downloaded_comic", source, comic_id: comicId });
  } else if (taskId && source && comicId) {
    dispatchRossiDomainEvent("rossi_download", {
      op: "enqueue",
      task_id: taskId,
      source,
      comic_id: comicId,
      title: String(payload.title ?? `${comicId} · ${chapterId}`),
      chapter_ids: chapterId ? [chapterId] : [],
      pinned: Boolean(payload.pinned),
    });
  }
}

export function changeRossiDownload(
  payload: Record<string, unknown>,
  opts?: RossiDownloadAutomationOptions,
) {
  mirrorDownloadToCrux(payload);
  const ok = mutateBookshelf("offline.change", payload);
  if (ok) {
    maybeAutoBookmarkRossiDownload(payload, opts);
    registry.notifySiteUpdated("rossi");
  }
  return ok;
}

export function pauseAllRossiDownloads() {
  const res = dispatchRossiDomainEvent("rossi_download", { op: "pause_all" });
  registry.notifySiteUpdated("rossi");
  return res;
}

export function resumeAllRossiDownloads() {
  const res = dispatchRossiDomainEvent("rossi_download", { op: "resume_all" });
  registry.notifySiteUpdated("rossi");
  return res;
}

export function setRossiDownloadPinned(taskId: string, pinned: boolean) {
  const res = dispatchRossiDomainEvent("rossi_download", {
    op: "set_task_pinned",
    task_id: taskId,
    pinned,
  });
  registry.notifySiteUpdated("rossi");
  return res;
}

export function rossiDownloadCruxView(): RossiDownloadQueueView | null {
  return getRossiDownloadQueueView();
}

async function control(task: SharedDownloadSiteTask, action: string) {
  const row = rows().find(item => item.key === task.nativeTaskKey);
  if (row) {
    changeRossiDownload({
      taskId: task.nativeTaskKey,
      source: row.source,
      comicId: row.comicId,
      chapterId: row.chapterId,
      action,
    });
  }
}

const provider: SharedDownloadSiteProvider = {
  siteId: "rossi", displayName: "Rossi",
  get tasks() {
    const mapped = rows().map(row => new SharedDownloadSiteTask({
      siteId: "rossi", siteDisplayName: "Rossi", taskId: "rossi:" + row.key,
      nativeTaskKey: String(row.key), workId: String(row.comicId),
      title: row.title + " · " + row.chapterTitle, status: String(row.status),
      completedUnits: Number(row.done), totalUnits: Number(row.total),
      progress: Number(row.total) ? Number(row.done) / Number(row.total) : 0,
      errorMessage: row.error ? String(row.error) : null, outputPath: String(row.path),
      sourcePlugin: String(row.source), updatedAtMs: Number(row.updatedAt),
    }));
    return sortByCruxTaskOrder(mapped, getRossiDownloadQueueView()?.ordered_task_ids);
  },
  pauseTask: task => control(task, "pause"),
  cancelTask: task => control(task, "cancel"),
  retryTask: task => control(task, "retry"),
  resumeTask: task => control(task, "resume"),
};

export function registerRossiDownloads() {
  if (!registry.hasSite(provider.siteId)) registry.registerProvider(provider);
}

export function rossiDownloadSummaries(): PtiloDownloadTaskSummary[] {
  return registry.tasksForSite("rossi").map(task => ({
    taskId: task.taskId, workId: Number(task.workId) || 0, title: task.title, status: task.status,
    outputPath: task.outputPath, progress: task.progress, totalBytes: 0, downloadedBytes: 0,
    sourceId: task.siteId, sourceDisplayName: task.siteDisplayName, nativeId: task.workId, mediaUrl: "",
    errorMessage: task.errorMessage, updatedAt: task.updatedAtMs, isFromRossi: true,
  }));
}
