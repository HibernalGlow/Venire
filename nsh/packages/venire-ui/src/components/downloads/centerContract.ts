import type { PtiloDownloadTaskSummary, PtiloDownloadHistoryItem } from "./ptilo_download_models";

export const centerTabs = ["all", "active", "completed", "failed", "history"] as const;
export type CenterTab = (typeof centerTabs)[number];
export interface CenterQuery {
  source: string;
  tab: CenterTab;
  page: number;
  oldestFirst?: boolean;
  status: "all" | "running" | "queued" | "paused";
  grouping: "none" | "work" | "source";
  search: string;
  fileStatus: "all" | "exists" | "missing";
}
export type CenterTask = PtiloDownloadTaskSummary & {
  plugin?: string;
  chapterId?: string;
  canRedownload: boolean;
  sharedRossi?: boolean;
};
export type CenterRow = CenterTask | PtiloDownloadHistoryItem;
export interface CenterPage {
  all: number;
  active: number;
  running: number;
  paused: number;
  queued: number;
  completed: number;
  failed: number;
  history: number;
  existing: number;
  missing: number;
  retryable: number;
  clearable: number;
  bytes: number;
  speed?: number;
  matched: number;
  pages: number;
  items: readonly CenterRow[];
}
export type CenterAction =
  | "pause"
  | "resume"
  | "cancel"
  | "retry"
  | "redownload"
  | "delete"
  | "trash"
  | "reveal"
  | "copyPath"
  | "deleteHistory"
  | "pauseAll"
  | "resumeAll"
  | "cancelAll"
  | "retryAll"
  | "clearCompleted"
  | "clearHistory";
