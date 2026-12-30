/**
 * `[V28-BIG-NSH42-NATIVE-R26]` Unit tests covering all 4 `BackendAuthState`
 * boundary states (`uninitialized` / `not_logged_in` / `expired` / `ready`),
 * status labels, and Android path init fallback behavior.
 */

import { expect, test } from "nsh/test";
import {
  formatBackendAuthStateLabel,
  initAndroidBackendPaths,
  resolveBackendAuthState,
  type AuthAccountSummary,
} from "../../../workbench/./src/ptiloBackend";

const SAMPLE_ACCOUNT: AuthAccountSummary = {
  userId: 123456,
  userName: "FreyaTester",
  userAccount: "freya_tester",
};

test("NSH-42 auth state: uninitialized when backend is unavailable or not ok", () => {
  const unavailable = resolveBackendAuthState({
    backendStatus: { ok: false, available: false, error: "libptilo_uniffi.so not found" },
    authStatus: { authenticated: true, activeAccount: SAMPLE_ACCOUNT, totalAccounts: 1 },
  });
  expect(unavailable.kind).toBe("uninitialized");
  expect(unavailable.activeAccount).toBeNull();
  expect(unavailable.totalAccounts).toBe(0);
  expect(unavailable.reason).toContain("libptilo_uniffi.so");
  expect(formatBackendAuthStateLabel(unavailable)).toBe("未初始化后端");

  const notOk = resolveBackendAuthState({
    backendStatus: { ok: false, available: true },
    authStatus: null,
  });
  expect(notOk.kind).toBe("uninitialized");
});

test("NSH-42 auth state: not_logged_in when backend is ready with no accounts", () => {
  const empty = resolveBackendAuthState({
    backendStatus: { ok: true, available: true, libPath: "libptilo_uniffi.so" },
    authStatus: { authenticated: false, activeAccount: null, totalAccounts: 0 },
  });
  expect(empty.kind).toBe("not_logged_in");
  expect(empty.activeAccount).toBeNull();
  expect(empty.totalAccounts).toBe(0);
  expect(empty.libPath).toBe("libptilo_uniffi.so");
  expect(formatBackendAuthStateLabel(empty)).toBe("未登录");

  const missingStatus = resolveBackendAuthState({
    backendStatus: { ok: true, available: true },
    authStatus: null,
  });
  expect(missingStatus.kind).toBe("not_logged_in");
});

test("NSH-42 auth state: expired for explicit flags, auth error codes, or stale local accounts", () => {
  const flagged = resolveBackendAuthState({
    backendStatus: { ok: true, available: true },
    authStatus: {
      authenticated: true,
      activeAccount: SAMPLE_ACCOUNT,
      totalAccounts: 1,
      sessionExpired: true,
    },
  });
  expect(flagged.kind).toBe("expired");
  expect(formatBackendAuthStateLabel(flagged)).toBe("登录态已失效");

  const invalidGrant = resolveBackendAuthState({
    backendStatus: { ok: true, available: true },
    authStatus: { authenticated: false, activeAccount: null, totalAccounts: 0 },
    authError: new Error("OAuth invalid_grant: token expired"),
  });
  expect(invalidGrant.kind).toBe("expired");
  expect(invalidGrant.reason).toContain("invalid_grant");

  const staleAccount = resolveBackendAuthState({
    backendStatus: { ok: true, available: true },
    authStatus: { authenticated: false, activeAccount: SAMPLE_ACCOUNT, totalAccounts: 1 },
  });
  expect(staleAccount.kind).toBe("expired");
  expect(staleAccount.totalAccounts).toBe(1);
});

test("NSH-42 auth state: ready when backend is available and account is authenticated", () => {
  const ready = resolveBackendAuthState({
    backendStatus: { ok: true, available: true, libPath: "libptilo_uniffi.so" },
    authStatus: {
      authenticated: true,
      activeAccount: SAMPLE_ACCOUNT,
      totalAccounts: 1,
    },
  });
  expect(ready.kind).toBe("ready");
  expect(ready.activeAccount?.userId).toBe(123456);
  expect(ready.totalAccounts).toBe(1);
  expect(ready.reason).toContain("FreyaTester");
  expect(formatBackendAuthStateLabel(ready)).toBe("已登录");
});

test("NSH-42 android path init: handles unavailable native binding or valid payload safely", () => {
  const res = initAndroidBackendPaths(
    "/data/user/0/io.github.hibernalglow.venire/files",
    "",
    false,
  );
  if (res.ok) {
    expect(res.fallbackDbPath).toBe(
      "/data/user/0/io.github.hibernalglow.venire/files/ptilo_rust.db",
    );
    expect(res.hasStoragePermission).toBe(false);
  } else {
    expect(res.applied).toBe(false);
    expect((res.error ?? "").length).toBeGreaterThan(0);
  }
});
