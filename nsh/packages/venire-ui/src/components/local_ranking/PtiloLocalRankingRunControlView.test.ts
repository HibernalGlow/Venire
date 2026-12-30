import assert from "node:assert/strict";
import test from "node:test";
import {
  deriveLocalRankingRunControlsState,
  formatLocalRankingRetryTime,
} from "./PtiloLocalRankingRunControlView.ts";

test("idle empty and non-empty states map to start and refresh actions", () => {
  const empty = deriveLocalRankingRunControlsState({
    busy: false,
    totalCount: 0,
  });
  assert.equal(empty.primaryActionKind, "start");
  assert.equal(empty.primaryLabel, "开始采集");
  assert.equal(empty.isEmptyIdle, true);
  assert.equal(empty.showPrimaryButton, true);
  assert.equal(empty.showProgressBar, false);
  assert.equal(empty.showCancelAction, false);
  assert.equal(empty.statusText, null);

  const populated = deriveLocalRankingRunControlsState({
    busy: false,
    totalCount: 120,
  });
  assert.equal(populated.primaryActionKind, "refresh");
  assert.equal(populated.primaryLabel, "刷新");
  assert.equal(populated.isEmptyIdle, false);
});

test("resumable PAUSED run shows resume label, cancel action, and progress details", () => {
  const state = deriveLocalRankingRunControlsState({
    busy: false,
    totalCount: 50,
    run: {
      status: "PAUSED",
      reason: "network",
      retryAt: Date.now() + 60_000,
      pages: 4,
      newWorks: 18,
      updatedWorks: 5,
    },
  });
  assert.equal(state.primaryActionKind, "resume");
  assert.equal(state.primaryLabel, "继续采集");
  assert.equal(state.isControllable, true);
  assert.equal(state.isEmptyIdle, false);
  assert.equal(state.showProgressBar, false);
  assert.equal(state.showCancelAction, true);
  assert.equal(state.statusText, "已暂停 · 已扫描 4 页 · 新增 18 件 · 更新 5 件");
});

test("PAUSED with check_account reason prompts sign-in", () => {
  const state = deriveLocalRankingRunControlsState({
    busy: false,
    totalCount: 0,
    run: {
      status: "PAUSED",
      reason: "check_account",
      retryAt: null,
      pages: 0,
      newWorks: 0,
      updatedWorks: 0,
    },
  });
  assert.equal(state.statusText, "请先登录账号");
  assert.equal(state.showCancelAction, true);
});

test("busy retrying run hides progress bar and shows retry time", () => {
  const retryAt = new Date(2026, 11, 31, 9, 5, 0).getTime();
  const state = deriveLocalRankingRunControlsState({
    busy: true,
    totalCount: 20,
    run: {
      status: "PAUSED",
      reason: "rate_limit",
      retryAt,
      pages: 2,
      newWorks: 10,
      updatedWorks: 0,
    },
  });
  assert.equal(state.isRetrying, true);
  assert.equal(state.showProgressBar, false);
  assert.equal(state.primaryActionKind, "pause");
  assert.equal(state.primaryLabel, "暂停");
  assert.equal(formatLocalRankingRetryTime(retryAt), "09:05");
  assert.equal(state.statusText, "等待重试 · 09:05 · 已扫描 2 页 · 新增 10 件");
});

test("otherPresetBusy and mixedSite hide primary button and append hints", () => {
  const other = deriveLocalRankingRunControlsState({
    busy: false,
    otherPresetBusy: true,
    totalCount: 10,
    rawCount: 10,
    filteredCount: 4,
  });
  assert.equal(other.showPrimaryButton, false);
  assert.equal(other.statusText, "其他预设正在采集 · 筛选后显示 4 件");

  const mixed = deriveLocalRankingRunControlsState({
    busy: false,
    mixedSite: true,
    totalCount: 10,
  });
  assert.equal(mixed.showPrimaryButton, false);
  assert.equal(mixed.statusText, "聚合视图仅支持浏览，请选择单站点采集");
});

test("FAILED and PARTIAL states plus explicit override and error suppression", () => {
  const failed = deriveLocalRankingRunControlsState({
    busy: false,
    totalCount: 10,
    run: {
      status: "FAILED",
      pages: 1,
      newWorks: 0,
      updatedWorks: 0,
    },
  });
  assert.equal(failed.statusText, "采集失败");

  const failedWithError = deriveLocalRankingRunControlsState({
    busy: false,
    totalCount: 10,
    run: {
      status: "FAILED",
      pages: 1,
      newWorks: 0,
      updatedWorks: 0,
    },
    errorText: "timeout",
  });
  assert.equal(failedWithError.errorText, "timeout");
  assert.equal(failedWithError.statusText, null);

  const partial = deriveLocalRankingRunControlsState({
    busy: false,
    totalCount: 10,
    run: {
      status: "PARTIAL",
      reason: "page_budget",
      pages: 40,
      newWorks: 100,
      updatedWorks: 12,
    },
  });
  assert.equal(partial.primaryActionKind, "resume");
  assert.equal(partial.statusText, "部分完成 · 已扫描 40 页 · 新增 100 件 · 更新 12 件");

  const overridden = deriveLocalRankingRunControlsState({
    busy: true,
    totalCount: 10,
    statusTextOverride: "自定义状态文案",
  });
  assert.equal(overridden.statusText, "自定义状态文案");
  assert.equal(overridden.showProgressBar, true);
});
