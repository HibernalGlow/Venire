import { expect, test } from "nsh/test";
import {
  createLoadMoreThrottleGuard,
  DEFAULT_LOAD_MORE_THROTTLE_MS,
  formatPaginationEndLabel,
  resolvePaginationFooterMode,
} from "../../packages/venire-ui/src/components/local_ranking";

test("createLoadMoreThrottleGuard blocks rapid duplicate load-more calls", () => {
  const guard = createLoadMoreThrottleGuard(400);

  expect(DEFAULT_LOAD_MORE_THROTTLE_MS).toBe(400);
  expect(guard.remainingMs(1000)).toBe(0);
  expect(guard.tryAcquire(1000)).toBe(true);
  expect(guard.remainingMs(1150)).toBe(250);
  expect(guard.tryAcquire(1150)).toBe(false);
  expect(guard.tryAcquire(1399)).toBe(false);
  expect(guard.tryAcquire(1400)).toBe(true);
  expect(guard.remainingMs(1800)).toBe(0);
});

test("createLoadMoreThrottleGuard supports reset and clamps negative cooldown", () => {
  const guard = createLoadMoreThrottleGuard(500);
  expect(guard.tryAcquire(100)).toBe(true);
  expect(guard.tryAcquire(200)).toBe(false);
  guard.reset();
  expect(guard.remainingMs(200)).toBe(0);
  expect(guard.tryAcquire(200)).toBe(true);

  const zeroGuard = createLoadMoreThrottleGuard(-50);
  expect(zeroGuard.tryAcquire(10)).toBe(true);
  expect(zeroGuard.tryAcquire(10)).toBe(true);
  expect(zeroGuard.remainingMs(10)).toBe(0);
});

test("resolvePaginationFooterMode handles hidden, load_more, loading_more, and end", () => {
  expect(
    resolvePaginationFooterMode({
      searching: true,
      hasError: false,
      loadingMore: false,
      hasMore: true,
      itemCount: 20,
    }),
  ).toBe("hidden");

  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: true,
      loadingMore: false,
      hasMore: true,
      itemCount: 20,
    }),
  ).toBe("hidden");

  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: false,
      loadingMore: false,
      hasMore: false,
      itemCount: 0,
    }),
  ).toBe("hidden");

  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: false,
      loadingMore: true,
      hasMore: true,
      itemCount: 20,
    }),
  ).toBe("loading_more");

  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: false,
      loadingMore: false,
      hasMore: true,
      itemCount: 20,
    }),
  ).toBe("load_more");

  expect(
    resolvePaginationFooterMode({
      searching: false,
      hasError: false,
      loadingMore: false,
      hasMore: false,
      itemCount: 20,
    }),
  ).toBe("end");
});

test("formatPaginationEndLabel formats units and clamps invalid counts", () => {
  expect(formatPaginationEndLabel(24)).toBe("已显示全部 24 项");
  expect(formatPaginationEndLabel(120, "件")).toBe("已显示全部 120 件");
  expect(formatPaginationEndLabel(3.9, "篇")).toBe("已显示全部 3 篇");
  expect(formatPaginationEndLabel(0, "位")).toBe("已显示全部结果");
  expect(formatPaginationEndLabel(-5)).toBe("已显示全部结果");
});
