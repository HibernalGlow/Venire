/**
 * Pure view-state derivation for `PtiloLocalRankingRunControls`.
 *
 * 1:1 mirror of `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_run_controls.dart`:
 * - primary button label & action (`pause` / `resume` / `refresh` / `start`)
 * - status detail line composition (status, retry time, pages/added/changed, filtered count, mixed/other hints)
 * - progress bar visibility (hidden when `retrying`, i.e. `PAUSED && retryAt != null`)
 * - cancel/stop action availability (`busy || controllable`)
 *
 * Zero DOM / NSH / native dependencies so it can be unit-tested directly in Node.
 */

import {
  isCollectionRunControllable,
  type CollectionRunRecord,
} from "./PtiloLocalRankingSettingsModel.ts";

export type LocalRankingPrimaryActionKind =
  | "pause"
  | "resume"
  | "refresh"
  | "start";

export interface LocalRankingRunControlsStateInput {
  readonly busy: boolean;
  readonly otherPresetBusy?: boolean;
  readonly mixedSite?: boolean;
  readonly totalCount: number;
  readonly rawCount?: number | null;
  readonly filteredCount?: number | null;
  readonly run?: Pick<
    CollectionRunRecord,
    | "status"
    | "reason"
    | "retryAt"
    | "autoResume"
    | "pages"
    | "newWorks"
    | "updatedWorks"
  > | null;
  readonly errorText?: string | null;
  readonly statusTextOverride?: string | null;
}

export interface LocalRankingRunControlsState {
  readonly isBusy: boolean;
  readonly isRetrying: boolean;
  readonly isControllable: boolean;
  readonly isEmptyIdle: boolean;
  readonly showPrimaryButton: boolean;
  readonly showProgressBar: boolean;
  readonly showCancelAction: boolean;
  readonly primaryActionKind: LocalRankingPrimaryActionKind;
  readonly primaryLabel: string;
  readonly statusText: string | null;
  readonly errorText: string | null;
}

/** Formats an epoch timestamp (ms) into local `HH:MM` matching Flutter TimeOfDay display. */
export function formatLocalRankingRetryTime(retryAtMs: number): string {
  const date = new Date(retryAtMs);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * Computes all display flags, button labels, and status line segments for
 * `PtiloLocalRankingRunControls` directly from the Rust run record.
 */
export function deriveLocalRankingRunControlsState(
  input: LocalRankingRunControlsStateInput,
): LocalRankingRunControlsState {
  const run = input.run ?? null;
  const busy = input.busy;
  const other = !busy && Boolean(input.otherPresetBusy);
  const mixed = Boolean(input.mixedSite);
  const status = run?.status ?? null;
  const retryAt =
    typeof run?.retryAt === "number" && Number.isFinite(run.retryAt)
      ? run.retryAt
      : null;
  const isRetrying = busy && status === "PAUSED" && retryAt !== null;
  const isControllable = isCollectionRunControllable(run);
  const isEmptyIdle = !busy && !isControllable && input.totalCount <= 0;

  const rawError = input.errorText?.trim() ?? "";
  const errorText = rawError.length > 0 ? rawError : null;

  let primaryActionKind: LocalRankingPrimaryActionKind;
  let primaryLabel: string;
  if (busy) {
    primaryActionKind = "pause";
    primaryLabel = "暂停";
  } else if (isControllable) {
    primaryActionKind = "resume";
    primaryLabel = "继续采集";
  } else if (input.totalCount > 0) {
    primaryActionKind = "refresh";
    primaryLabel = "刷新";
  } else {
    primaryActionKind = "start";
    primaryLabel = "开始采集";
  }

  let derivedStatus: string | null = null;
  if (isRetrying && retryAt !== null) {
    derivedStatus = `等待重试 · ${formatLocalRankingRetryTime(retryAt)}`;
  } else if (status === "PAUSED" && !busy) {
    derivedStatus =
      run?.reason === "check_account" ? "请先登录账号" : "已暂停";
  } else if (status === "UPDATING") {
    derivedStatus = "正在更新详情";
  } else if (status === "QUEUED") {
    derivedStatus = "等待采集";
  } else if (busy || status === "DISCOVERING") {
    derivedStatus = "正在扫描";
  } else if (status === "FAILED") {
    derivedStatus = "采集失败";
  } else if (status === "PARTIAL") {
    derivedStatus = "部分完成";
  }

  const override = input.statusTextOverride?.trim() ?? "";
  let statusText: string | null;
  if (override.length > 0) {
    statusText = override;
  } else {
    const details: string[] = [];
    if (mixed) details.push("聚合视图仅支持浏览，请选择单站点采集");
    if (other) details.push("其他预设正在采集");
    if (derivedStatus !== null && errorText === null) {
      details.push(derivedStatus);
    }
    if ((busy || isControllable) && run) {
      if (run.pages > 0) details.push(`已扫描 ${run.pages} 页`);
      if (run.newWorks > 0) details.push(`新增 ${run.newWorks} 件`);
      if (run.updatedWorks > 0) details.push(`更新 ${run.updatedWorks} 件`);
    }
    if (
      typeof input.filteredCount === "number" &&
      typeof input.rawCount === "number" &&
      input.filteredCount !== input.rawCount
    ) {
      details.push(`筛选后显示 ${input.filteredCount} 件`);
    }
    statusText = details.length > 0 ? details.join(" · ") : null;
  }

  return {
    isBusy: busy,
    isRetrying,
    isControllable,
    isEmptyIdle,
    showPrimaryButton: !other && !mixed,
    showProgressBar: busy && !isRetrying,
    showCancelAction: busy || isControllable,
    primaryActionKind,
    primaryLabel,
    statusText,
    errorText,
  };
}
