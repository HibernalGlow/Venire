/**
 * `[V28-BIG-NSH42-SAF-R27]` Unit tests covering all 6 boundary cases for
 * `freyaAuthMigration.ts`:
 *   1. Valid import & round-trip export
 *   2. Missing required fields
 *   3. Corrupted JSON
 *   4. Expired credentials (bundle-level and account-level)
 *   5. Empty / whitespace input
 *   6. Redacted summary (zero plaintext token/cookie leakage)
 */

import { expect, test } from "nsh/test";
import {
  decodeFreyaAuthBase64,
  exportFreyaAuthBundle,
  formatFreyaAuthRedactedLogLine,
  formatFreyaAuthValidationErrorZh,
  FREYA_AUTH_BUNDLE_SCHEMA,
  FREYA_AUTH_BUNDLE_VERSION,
  FREYA_AUTH_MAX_CREDENTIAL_LEN,
  FREYA_AUTH_MAX_DISPLAY_NAME_LEN,
  FREYA_AUTH_MAX_ID_LEN,
  isTimestampExpired,
  parseAndValidateFreyaAuthBundle,
  parseAndValidateFreyaAuthBundleBase64,
  redactSecret,
} from "../../../workbench/./src/freyaAuthMigration";
import {
  formatBackendAuthStateLabel,
  resolveBackendAuthState,
} from "../../../workbench/./src/ptiloBackendAuth";
import {
  resolveSettingsMobileAuthMeta,
  type SettingsMobileAuthStatus,
} from "../../../packages/venire-ui/src/components/settings/PtiloSettingsMobileAuthCard";

const FIXED_NOW = Date.parse("2026-12-28T08:00:00.000Z");
const SECRET_ACCESS = "px_access_ULTRA_SECRET_TOKEN_987654";
const SECRET_REFRESH = "px_refresh_DO_NOT_LOG_123456";
const SECRET_COOKIE = "PHPSESSID=secret_cookie_abcdef123456";

test("NSH-42 migration: 1) valid import and round-trip export", () => {
  const exported = exportFreyaAuthBundle({
    sourcePlatform: "macos",
    exportedAt: "2026-12-28T07:00:00.000Z",
    expiresAt: "2027-01-28T07:00:00.000Z",
    activeAccountId: "42001",
    accounts: [
      {
        provider: "pixiv",
        accountId: "42001",
        displayName: "FreyaUser",
        userAccount: "freya_user",
        credentials: {
          accessToken: SECRET_ACCESS,
          refreshToken: SECRET_REFRESH,
          cookie: SECRET_COOKIE,
          expiresAt: "2027-01-28T07:00:00.000Z",
        },
      },
    ],
  });

  const res = parseAndValidateFreyaAuthBundle(exported, FIXED_NOW);
  expect(res.ok).toBe(true);
  expect(res.expired).toBe(false);
  expect(res.errors.length).toBe(0);
  expect(res.bundle?.schema).toBe(FREYA_AUTH_BUNDLE_SCHEMA);
  expect(res.bundle?.version).toBe(FREYA_AUTH_BUNDLE_VERSION);
  expect(res.bundle?.accounts.length).toBe(1);
  expect(res.summary?.validAccountCount).toBe(1);
  expect(res.summary?.expiredAccountCount).toBe(0);
});

test("NSH-42 migration: 2) rejects missing required fields", () => {
  const missing = JSON.stringify({
    schema: FREYA_AUTH_BUNDLE_SCHEMA,
    version: FREYA_AUTH_BUNDLE_VERSION,
    accounts: [{ provider: "pixiv", credentials: {} }],
  });
  const res = parseAndValidateFreyaAuthBundle(missing, FIXED_NOW);
  expect(res.ok).toBe(false);
  expect(res.bundle).toBeNull();
  const fields = res.errors.map((e) => e.field);
  expect(fields).toContain("sourcePlatform");
  expect(fields).toContain("exportedAt");
  expect(fields).toContain("accounts[0].accountId");
  expect(fields).toContain("accounts[0].displayName");
  expect(res.errors.some((e) => e.code === "MISSING_CREDENTIAL")).toBe(true);
});

test("NSH-42 migration: 3) rejects corrupted JSON", () => {
  const res = parseAndValidateFreyaAuthBundle("{not-valid-json", FIXED_NOW);
  expect(res.ok).toBe(false);
  expect(res.errors.length).toBe(1);
  expect(res.errors[0]?.code).toBe("INVALID_JSON");
  expect(res.summary).toBeNull();
});

test("NSH-42 migration: 4) detects expired bundle-level and account-level credentials", () => {
  const expiredBundle = exportFreyaAuthBundle({
    sourcePlatform: "android",
    exportedAt: "2026-10-01T00:00:00.000Z",
    expiresAt: "2026-11-01T00:00:00.000Z",
    accounts: [
      {
        provider: "pixiv",
        accountId: "99",
        displayName: "ExpiredUser",
        credentials: {
          accessToken: SECRET_ACCESS,
          expiresAt: "2027-02-01T00:00:00.000Z",
        },
      },
    ],
  });
  const bundleRes = parseAndValidateFreyaAuthBundle(expiredBundle, FIXED_NOW);
  expect(bundleRes.ok).toBe(true);
  expect(bundleRes.expired).toBe(true);
  expect(bundleRes.summary?.bundleExpired).toBe(true);
  expect(bundleRes.summary?.expiredAccountCount).toBe(1);

  const expiredAccount = exportFreyaAuthBundle({
    sourcePlatform: "macos",
    exportedAt: "2026-12-01T00:00:00.000Z",
    expiresAt: null,
    accounts: [
      {
        provider: "danbooru",
        accountId: "77",
        displayName: "OldBooru",
        credentials: {
          apiKey: "booru_key_expired_123456",
          expiresAt: "2026-12-20T00:00:00.000Z",
        },
      },
    ],
  });
  const accRes = parseAndValidateFreyaAuthBundle(expiredAccount, FIXED_NOW);
  expect(accRes.ok).toBe(true);
  expect(accRes.expired).toBe(true);
  expect(accRes.summary?.bundleExpired).toBe(false);
  expect(accRes.summary?.accounts[0]?.isExpired).toBe(true);
});

test("NSH-42 migration: 5) rejects empty and whitespace-only input", () => {
  for (const input of ["", "   ", "\n\t  "]) {
    const res = parseAndValidateFreyaAuthBundle(input, FIXED_NOW);
    expect(res.ok).toBe(false);
    expect(res.errors[0]?.code).toBe("EMPTY_INPUT");
  }
});

test("NSH-42 migration: 6) redacted summary never leaks plaintext tokens or cookies", () => {
  const exported = exportFreyaAuthBundle({
    sourcePlatform: "macos",
    exportedAt: "2026-12-28T07:00:00.000Z",
    accounts: [
      {
        provider: "pixiv",
        accountId: "42001",
        displayName: "SafeSummaryUser",
        credentials: {
          accessToken: SECRET_ACCESS,
          refreshToken: SECRET_REFRESH,
          cookie: SECRET_COOKIE,
        },
      },
    ],
  });
  const res = parseAndValidateFreyaAuthBundle(exported, FIXED_NOW);
  expect(res.ok).toBe(true);
  const serializedSummary = JSON.stringify(res.summary);
  expect(serializedSummary).not.toContain(SECRET_ACCESS);
  expect(serializedSummary).not.toContain(SECRET_REFRESH);
  expect(serializedSummary).not.toContain(SECRET_COOKIE);
  expect(res.summary?.accounts[0]?.accessTokenMask).toContain("***");
  expect(res.summary?.accounts[0]?.cookieMask).toContain("***");
  expect(redactSecret("short")).toBe("***");
  expect(redactSecret("")).toBeNull();
});

test("NSH-42 migration: 7) mixed valid/expired accounts, exact expiresAt boundary & apiKey redaction (R34)", () => {
  const secretApiKey = "danbooru_api_key_TOP_SECRET_99999";
  const mixed = exportFreyaAuthBundle({
    sourcePlatform: "macos",
    exportedAt: "2026-12-28T07:00:00.000Z",
    expiresAt: null,
    activeAccountId: "valid-1",
    accounts: [
      {
        provider: "pixiv",
        accountId: "valid-1",
        displayName: "ActiveUser",
        credentials: {
          accessToken: SECRET_ACCESS,
          expiresAt: "2027-01-01T00:00:00.000Z",
        },
      },
      {
        provider: "danbooru",
        accountId: "exp-2",
        displayName: "ExpiredBooru",
        credentials: {
          apiKey: secretApiKey,
          expiresAt: "2026-12-28T08:00:00.000Z", // exact === FIXED_NOW counts as expired
        },
      },
    ],
  });

  const res = parseAndValidateFreyaAuthBundle(mixed, FIXED_NOW);
  expect(res.ok).toBe(true);
  expect(res.expired).toBe(false); // 1 valid account remains
  expect(res.summary?.bundleExpired).toBe(false);
  expect(res.summary?.totalAccounts).toBe(2);
  expect(res.summary?.validAccountCount).toBe(1);
  expect(res.summary?.expiredAccountCount).toBe(1);
  expect(res.summary?.accounts[0]?.isExpired).toBe(false);
  expect(res.summary?.accounts[1]?.isExpired).toBe(true);

  const summaryJson = JSON.stringify(res.summary);
  expect(summaryJson).not.toContain(secretApiKey);
  expect(res.summary?.accounts[1]?.apiKeyMask).toContain("***");
  expect(isTimestampExpired("2026-12-28T08:00:00.000Z", FIXED_NOW)).toBe(true);
  expect(isTimestampExpired("2026-12-28T08:00:00.001Z", FIXED_NOW)).toBe(false);
  expect(isTimestampExpired(null, FIXED_NOW)).toBe(false);

  // Invalid account expiresAt rejected cleanly
  const badExpiry = JSON.stringify({
    schema: FREYA_AUTH_BUNDLE_SCHEMA,
    version: FREYA_AUTH_BUNDLE_VERSION,
    sourcePlatform: "android",
    exportedAt: "2026-12-28T07:00:00.000Z",
    accounts: [
      {
        provider: "pixiv",
        accountId: "1",
        displayName: "BadDate",
        credentials: { accessToken: SECRET_ACCESS, expiresAt: "not-a-date" },
      },
    ],
  });
  const badRes = parseAndValidateFreyaAuthBundle(badExpiry, FIXED_NOW);
  expect(badRes.ok).toBe(false);
  expect(badRes.errors.some((e) => e.field === "accounts[0].credentials.expiresAt")).toBe(true);
});

test("NSH-42 contract parity: ptiloBackendAuth labels match PtiloSettingsMobileAuthCard (R34)", () => {
  const cases: ReadonlyArray<{
    readonly backend: ReturnType<typeof resolveBackendAuthState>;
    readonly uiStatus: SettingsMobileAuthStatus;
    readonly showsImport: boolean;
  }> = [
    {
      backend: resolveBackendAuthState({
        backendStatus: { ok: false, available: false },
      }),
      uiStatus: "backendUninitialized",
      showsImport: false,
    },
    {
      backend: resolveBackendAuthState({
        backendStatus: { ok: true, available: true },
        authStatus: { authenticated: false, activeAccount: null, totalAccounts: 0 },
      }),
      uiStatus: "unauthenticated",
      showsImport: true,
    },
    {
      backend: resolveBackendAuthState({
        backendStatus: { ok: true, available: true },
        authStatus: { authenticated: false, totalAccounts: 1 },
      }),
      uiStatus: "expired",
      showsImport: true,
    },
    {
      backend: resolveBackendAuthState({
        backendStatus: { ok: true, available: true },
        authStatus: { authenticated: true, totalAccounts: 1 },
      }),
      uiStatus: "authenticated",
      showsImport: false,
    },
  ];

  for (const c of cases) {
    const uiMeta = resolveSettingsMobileAuthMeta(c.uiStatus, { isAndroid: true });
    expect(uiMeta.chipLabel).toBe(formatBackendAuthStateLabel(c.backend));
    expect(uiMeta.showsImportAction).toBe(c.showsImport);
  }
});

test("NSH-42 migration: 8) corrupted Base64, oversized fields, duplicate accounts & redacted log (R42)", () => {
  // 1) Corrupted / empty Base64 rejected with friendly Chinese message & no raw secret leakage
  const badB64 = parseAndValidateFreyaAuthBundleBase64("not!valid!base64===", FIXED_NOW);
  expect(badB64.ok).toBe(false);
  expect(badB64.errors[0]?.code).toBe("INVALID_BASE64");
  expect(formatFreyaAuthValidationErrorZh(badB64.errors[0]!)).toContain("Base64");
  expect(formatFreyaAuthRedactedLogLine(badB64)).toContain("INVALID_BASE64");
  expect(formatFreyaAuthRedactedLogLine(badB64)).not.toContain("not!valid");

  const emptyB64 = decodeFreyaAuthBase64("   ");
  expect(emptyB64.ok).toBe(false);
  if (!emptyB64.ok) {
    expect(emptyB64.error.code).toBe("EMPTY_INPUT");
  }

  // 2) Oversized accountId, displayName, and credential rejected with FIELD_TOO_LONG
  const hugeSecret = `tok_${"X".repeat(FREYA_AUTH_MAX_CREDENTIAL_LEN)}`;
  const oversized = JSON.stringify({
    schema: FREYA_AUTH_BUNDLE_SCHEMA,
    version: FREYA_AUTH_BUNDLE_VERSION,
    sourcePlatform: "android",
    exportedAt: "2026-12-28T07:00:00.000Z",
    accounts: [
      {
        provider: "pixiv",
        accountId: "a".repeat(FREYA_AUTH_MAX_ID_LEN + 1),
        displayName: "n".repeat(FREYA_AUTH_MAX_DISPLAY_NAME_LEN + 1),
        credentials: { accessToken: hugeSecret },
      },
    ],
  });
  const overRes = parseAndValidateFreyaAuthBundle(oversized, FIXED_NOW);
  expect(overRes.ok).toBe(false);
  const overCodes = overRes.errors.map((e) => e.code);
  expect(overCodes).toContain("FIELD_TOO_LONG");
  const overFields = overRes.errors.map((e) => e.field);
  expect(overFields).toContain("accounts[0].accountId");
  expect(overFields).toContain("accounts[0].displayName");
  expect(overFields).toContain("accounts[0].credentials.accessToken");
  const overLog = formatFreyaAuthRedactedLogLine(overRes);
  expect(overLog).not.toContain(hugeSecret);
  expect(overLog).toContain("FIELD_TOO_LONG");

  // 3) Duplicate (provider, accountId) rejected with DUPLICATE_ACCOUNT
  const dup = exportFreyaAuthBundle({
    sourcePlatform: "macos",
    exportedAt: "2026-12-28T07:00:00.000Z",
    accounts: [
      {
        provider: "pixiv",
        accountId: "42001",
        displayName: "UserA",
        credentials: { accessToken: SECRET_ACCESS },
      },
      {
        provider: "pixiv",
        accountId: "42001",
        displayName: "UserB",
        credentials: { accessToken: SECRET_REFRESH },
      },
    ],
  });
  const dupRes = parseAndValidateFreyaAuthBundle(dup, FIXED_NOW);
  expect(dupRes.ok).toBe(false);
  expect(dupRes.errors.some((e) => e.code === "DUPLICATE_ACCOUNT")).toBe(true);
  const dupErr = dupRes.errors.find((e) => e.code === "DUPLICATE_ACCOUNT")!;
  expect(formatFreyaAuthValidationErrorZh(dupErr)).toContain("重复账号");
  const dupLog = formatFreyaAuthRedactedLogLine(dupRes);
  expect(dupLog).not.toContain(SECRET_ACCESS);
  expect(dupLog).not.toContain(SECRET_REFRESH);
  expect(dupLog).toContain("DUPLICATE_ACCOUNT");
});
