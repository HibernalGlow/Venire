import {
  SharedDownloadSiteRegistry, SharedDownloadSiteTask, type SharedDownloadSiteProvider,
} from "../../packages/venire-ui/src/components/downloads/shared_download_parity";
import type { PtiloDownloadTaskSummary } from "../../packages/venire-ui/src/components/downloads/ptilo_download_models";
import { mutateBookshelf, queryBookshelf } from "./rossiBackend";

const registry = SharedDownloadSiteRegistry.instance;
const rows = () => queryBookshelf("offline.list") as Record<string, unknown>[];

export function changeRossiDownload(payload: Record<string, unknown>) {
  const ok = mutateBookshelf("offline.change", payload);
  if (ok) registry.notifySiteUpdated("rossi");
  return ok;
}

async function control(task: SharedDownloadSiteTask, action: string) {
  const row = rows().find(item => item.key === task.nativeTaskKey);
  if (row) changeRossiDownload({source:row.source,comicId:row.comicId,chapterId:row.chapterId,action});
}

const provider: SharedDownloadSiteProvider = {
  siteId: "rossi", displayName: "Rossi",
  get tasks() {
    return rows().map(row => new SharedDownloadSiteTask({
      siteId: "rossi", siteDisplayName: "Rossi", taskId: "rossi:" + row.key,
      nativeTaskKey: String(row.key), workId: String(row.comicId),
      title: row.title + " · " + row.chapterTitle, status: String(row.status),
      completedUnits: Number(row.done), totalUnits: Number(row.total),
      progress: Number(row.total) ? Number(row.done) / Number(row.total) : 0,
      errorMessage: row.error ? String(row.error) : null, outputPath: String(row.path),
      sourcePlugin: String(row.source), updatedAtMs: Number(row.updatedAt),
    }));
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
