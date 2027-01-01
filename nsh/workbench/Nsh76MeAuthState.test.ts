/**
 * `[V29-R103-NEON-NSH76-ME-CLOSE]`
 * Pure `nsh/test` contract & 4-state auth matrix suite for NSH-76:
 * - `appBackendController.ts` retains `activeAccount` (`AuthAccountSummary | null`),
 *   `authAuthenticated`, and `authSessionExpired` signals.
 * - `AppWorkspacePages.tsx` forwards auth & backend readiness signals into `<PtiloMePage />`.
 * - `ptilo_me_page_parts.tsx` resolves all 4 auth states (`authenticated`, `unauthenticated`,
 *   `expired`, `backendUninitialized`) plus loading without duplicate "未登录" titles.
 * - `ptilo_me_page_sections.tsx` removes the redundant bottom `me_signed_out_empty_card`.
 * - `PtiloMeAccountHeader.tsx` deduplicates the status chip, merges desktop signed-out copy,
 *   and integrates `useVenireExpressiveTheme()` with standalone no-Provider fallback.
 *
 * Constraints:
 * - Zero `node:*` imports — strictly `import { expect, test } from "nsh/test"`.
 *
 * Run with: `cd nsh/workbench && nsh test Nsh76MeAuthState.test.ts`
 */

import { expect, test } from "nsh/test";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  type VenireExpressiveThemeState,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  PtiloMeAccountHeader,
  resolveMeAccountHeaderScheme,
  resolveMeAuthState,
  shouldShowMeAuthStatusChip,
  shouldShowMeFreyaImportGuide,
  type PtiloMeAccountProfile,
} from "../packages/venire-ui/src/components/me/PtiloMeAccountHeader";
import { getMeScheme } from "../packages/venire-ui/src/components/me/me_tokens";
import { createAppBackendController } from "./src/appBackendController";
import { AppWorkspacePages } from "./src/AppWorkspacePages";
import {
  BACKEND_UNINITIALIZED_PROFILE,
  DISCONNECTED_PROFILE,
  EXPIRED_PROFILE,
  LOADING_PROFILE,
  profileFromAccount,
} from "./pages/ptilo_me_page_parts";
import { MeDownloadStatusAndAuthBanners } from "./pages/ptilo_me_page_sections";
import type { PtiloMeAccountSummaryLike } from "./pages/ptilo_me_page_types";

const SAMPLE_ACCOUNT: PtiloMeAccountSummaryLike = {
  userId: 29371886,
  userName: "canwang",
  userAccount: "user_hzas2448",
};

function makeExpressiveState(
  preset: VenirePalettePreset,
  appearance: "light" | "dark",
  customSeedColor: string | null = null,
): VenireExpressiveThemeState {
  const opts = buildVenireM3ThemeOptions({ preset, customSeedColor });
  const theme = resolveVenireM3ThemeSafe(opts);
  return {
    preset,
    isEnergy: preset === "energy",
    appearance,
    isDark: appearance === "dark",
    amoledBlack: false,
    desktopFeel: true,
    seed: opts.seed ?? "#5D7A44",
    colors: resolveVenireThemeColors(theme, appearance),
  };
}

// ---------------------------------------------------------------------------
// 1. 4-State Auth Resolution (`authenticated`, `unauthenticated`, `expired`, `backendUninitialized`)
// ---------------------------------------------------------------------------

test("NSH-76 #1: profileFromAccount resolves authenticated state with real userName, handle, and UID", () => {
  const profile = profileFromAccount(SAMPLE_ACCOUNT, false, {
    authenticated: true,
    backendReady: true,
  });
  expect(profile.displayName).toBe("canwang");
  expect(profile.handle).toBe("user_hzas2448");
  expect(profile.userId).toBe("29371886");
  expect(profile.authenticated).toBe(true);
  expect(resolveMeAuthState(profile)).toBe("authenticated");
  expect(profile.avatarInitial).toBe("C");

  // Backwards-compatible 2-argument invocation still resolves authenticated
  const legacyProfile = profileFromAccount(SAMPLE_ACCOUNT, false);
  expect(legacyProfile.authenticated).toBe(true);
  expect(resolveMeAuthState(legacyProfile)).toBe("authenticated");
});

test("NSH-76 #2: profileFromAccount resolves unauthenticated state without bare duplicate '未登录' title", () => {
  const profile = profileFromAccount(null, false, {
    authenticated: false,
    backendReady: true,
  });
  expect(profile).toEqual(DISCONNECTED_PROFILE);
  expect(profile.authenticated).toBe(false);
  expect(profile.displayName).toBe("未登录账号");
  expect(profile.displayName).not.toBe("未登录");
  expect(resolveMeAuthState(profile)).toBe("unauthenticated");
});

test("NSH-76 #3: profileFromAccount resolves expired state with or without cached account summary", () => {
  const withCachedAccount = profileFromAccount(SAMPLE_ACCOUNT, false, {
    authenticated: false,
    backendReady: true,
  });
  expect(withCachedAccount.authenticated).toBe(false);
  expect(withCachedAccount.displayName).toBe("canwang");
  expect(withCachedAccount.handle).toBe("user_hzas2448");
  expect(withCachedAccount.userId).toBe("29371886");
  expect(resolveMeAuthState(withCachedAccount)).toBe("expired");

  const withoutCachedAccount = profileFromAccount(null, false, {
    authenticated: false,
    backendReady: true,
    sessionExpired: true,
  });
  expect(withoutCachedAccount).toEqual(EXPIRED_PROFILE);
  expect(withoutCachedAccount.authenticated).toBe(false);
  expect(resolveMeAuthState(withoutCachedAccount)).toBe("expired");
});

test("NSH-76 #4: profileFromAccount resolves backendUninitialized and loading states cleanly", () => {
  const uninitialized = profileFromAccount(null, false, {
    authenticated: false,
    backendReady: false,
  });
  expect(uninitialized).toEqual(BACKEND_UNINITIALIZED_PROFILE);
  expect(uninitialized.authenticated).toBe(false);
  expect(resolveMeAuthState(uninitialized)).toBe("backendUninitialized");

  // Uninitialized backend takes precedence even if loading is true
  const uninitializedWhileLoading = profileFromAccount(null, true, {
    backendReady: false,
  });
  expect(resolveMeAuthState(uninitializedWhileLoading)).toBe("backendUninitialized");

  // Loading state while backend is ready and account not yet fetched
  const loading = profileFromAccount(null, true, { backendReady: true });
  expect(loading).toEqual(LOADING_PROFILE);
});

// ---------------------------------------------------------------------------
// 2. Duplicate "未登录" Chip Elimination & Redundant Card Removal
// ---------------------------------------------------------------------------

test("NSH-76 #5: shouldShowMeAuthStatusChip hides duplicate '未登录' chip while keeping distinct state chips", () => {
  // Default DISCONNECTED_PROFILE ("未登录账号") hides redundant "未登录" chip
  expect(shouldShowMeAuthStatusChip(DISCONNECTED_PROFILE, "未登录")).toBe(false);

  // Legacy bare "未登录" displayName also hides redundant "未登录" chip
  const legacySignedOut: PtiloMeAccountProfile = {
    displayName: "未登录",
    authenticated: false,
  };
  expect(shouldShowMeAuthStatusChip(legacySignedOut, "未登录")).toBe(false);

  // Distinct guest title ("游客") keeps "未登录" chip
  const guestProfile: PtiloMeAccountProfile = {
    displayName: "游客",
    authenticated: false,
  };
  expect(shouldShowMeAuthStatusChip(guestProfile, "未登录")).toBe(true);

  // Authenticated, expired, and backendUninitialized states all keep their distinct status chips
  const authed = profileFromAccount(SAMPLE_ACCOUNT, false, {
    authenticated: true,
    backendReady: true,
  });
  expect(shouldShowMeAuthStatusChip(authed, "已登录")).toBe(true);
  expect(shouldShowMeAuthStatusChip(EXPIRED_PROFILE, "登录态已失效")).toBe(true);
  expect(shouldShowMeAuthStatusChip(BACKEND_UNINITIALIZED_PROFILE, "未初始化后端")).toBe(true);
});

test("NSH-76 #6: MeDownloadStatusAndAuthBanners removes redundant me_signed_out_empty_card", () => {
  const sectionsSource = MeDownloadStatusAndAuthBanners.toString();
  expect(sectionsSource).not.toContain("me_signed_out_empty_card");
  expect(sectionsSource).not.toContain("me_signed_out_login_btn");

  // Download status banners remain intact
  expect(sectionsSource).toContain("me_active_download_banner");
  expect(sectionsSource).toContain("me_downloads_error_hint");
  expect(sectionsSource).toContain("me_downloads_empty_hint");
});

// ---------------------------------------------------------------------------
// 3. Dynamic Expressive Theme Integration + No-Provider Fallback
// ---------------------------------------------------------------------------

test("NSH-76 #7: resolveMeAccountHeaderScheme uses dynamic expressive theme and preserves no-Provider fallback", () => {
  const customDynamicDark = makeExpressiveState("rossiCrimson", "dark", "#B3261E");
  const dynamicScheme = resolveMeAccountHeaderScheme(true, "ptilo_sage", customDynamicDark);
  expect(dynamicScheme.primary).toBe(customDynamicDark.colors.primary);
  expect(dynamicScheme.surfaceContainerLow).toBe(customDynamicDark.colors.surfaceContainerLow);
  expect(dynamicScheme.onSurface).toBe(customDynamicDark.colors.onSurface);
  expect(dynamicScheme.primary).not.toBe(getMeScheme(true, "ptilo_sage").primary);

  // No-Provider fallback (null / undefined) returns exact getMeScheme for both palettes & modes
  expect(resolveMeAccountHeaderScheme(true, "ptilo_sage", null)).toEqual(
    getMeScheme(true, "ptilo_sage"),
  );
  expect(resolveMeAccountHeaderScheme(false, "ptilo_sage", undefined)).toEqual(
    getMeScheme(false, "ptilo_sage"),
  );
  expect(resolveMeAccountHeaderScheme(true, "energy", null)).toEqual(
    getMeScheme(true, "energy"),
  );
  expect(resolveMeAccountHeaderScheme(false, "energy", null)).toEqual(
    getMeScheme(false, "energy"),
  );

  // Mismatched standalone override (e.g. light caller outside dark default context) falls back cleanly
  const defaultDarkContext = makeExpressiveState("ptiloSage", "dark");
  expect(resolveMeAccountHeaderScheme(false, "ptilo_sage", defaultDarkContext)).toEqual(
    getMeScheme(false, "ptilo_sage"),
  );
  expect(resolveMeAccountHeaderScheme(true, "energy", defaultDarkContext)).toEqual(
    getMeScheme(true, "energy"),
  );

  // Header component wires useVenireExpressiveTheme, chip deduplication, and merged sync copy
  const headerSource = PtiloMeAccountHeader.toString();
  expect(headerSource).toContain("useVenireExpressiveTheme");
  expect(headerSource).toContain("shouldShowMeAuthStatusChip");
  expect(headerSource).toContain("resolveMeAccountHeaderScheme");
  expect(headerSource).toContain("登录后可同步云端收藏、历史与下载队列");
});

// ---------------------------------------------------------------------------
// 4. End-to-End Auth Signal Wiring Contract
// ---------------------------------------------------------------------------

test("NSH-76 #8: appBackendController and AppWorkspacePages wire activeAccount and authAuthenticated to PtiloMePage", () => {
  const controllerSource = createAppBackendController.toString();
  expect(controllerSource).toContain("activeAccount");
  expect(controllerSource).toContain("authAuthenticated");
  expect(controllerSource).toContain("authSessionExpired");

  const workspaceSource = AppWorkspacePages.toString();
  expect(workspaceSource).toContain("activeAccount");
  expect(workspaceSource).toContain("authAuthenticated");
  expect(workspaceSource).toContain("authSessionExpired");
  expect(workspaceSource).toContain("backendReady");
});

test("NSH-76 #9: shouldShowMeFreyaImportGuide stays hidden on macOS/desktop and Android authenticated/shared states", () => {
  expect(
    shouldShowMeFreyaImportGuide({
      isAndroid: false,
      authState: "authenticated",
      freyaStorageMode: "uninitialized",
    }),
  ).toBe(false);
  expect(
    shouldShowMeFreyaImportGuide({
      isAndroid: false,
      authState: "unauthenticated",
      freyaStorageMode: "private_sandbox",
    }),
  ).toBe(false);
  expect(
    shouldShowMeFreyaImportGuide({
      isAndroid: false,
      authState: "backendUninitialized",
      freyaStorageMode: "uninitialized",
    }),
  ).toBe(false);

  expect(
    shouldShowMeFreyaImportGuide({
      isAndroid: true,
      authState: "unauthenticated",
      freyaStorageMode: "private_sandbox",
    }),
  ).toBe(true);
  expect(
    shouldShowMeFreyaImportGuide({
      isAndroid: true,
      authState: "backendUninitialized",
      freyaStorageMode: "uninitialized",
    }),
  ).toBe(true);
  expect(
    shouldShowMeFreyaImportGuide({
      isAndroid: true,
      authState: "authenticated",
      freyaStorageMode: "private_sandbox",
    }),
  ).toBe(false);
  expect(
    shouldShowMeFreyaImportGuide({
      isAndroid: true,
      authState: "unauthenticated",
      freyaStorageMode: "shared_authorized",
    }),
  ).toBe(false);
});
