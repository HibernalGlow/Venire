/**
 * Pure TypeScript schema, validator, expiry detector, and redacted summarizer
 * for compliant Freya auth credential bundle import/export across Android SAF
 * and desktop hosts.
 *
 * Security rule: Never print, log, or embed plaintext tokens/cookies in
 * validation errors, summaries, or debug strings.
 */

import {
  FREYA_AUTH_BUNDLE_SCHEMA,
  FREYA_AUTH_BUNDLE_VERSION,
  FREYA_AUTH_MAX_CREDENTIAL_LEN,
  FREYA_AUTH_MAX_DISPLAY_NAME_LEN,
  FREYA_AUTH_MAX_ID_LEN,
  FREYA_AUTH_MAX_USER_ACCOUNT_LEN,
  VALID_PLATFORMS,
  VALID_PROVIDERS,
  asNonEmptyString,
  decodeFreyaAuthBase64,
  encodeFreyaAuthBase64,
  hasAnyCredential,
  isRecord,
  isTimestampExpired,
  parseIsoTimestampMs,
  redactSecret,
  type ExportFreyaAuthBundleInput,
  type FreyaAuthAccountRecord,
  type FreyaAuthBundleSummary,
  type FreyaAuthBundleV1,
  type FreyaAuthImportResult,
  type FreyaAuthPlatform,
  type FreyaAuthProvider,
  type FreyaAuthRedactedAccountSummary,
  type FreyaAuthValidationError,
  type FreyaCredentialSecret,
} from "./freyaAuthMigrationHelpers";

export {
  FREYA_AUTH_BUNDLE_SCHEMA,
  FREYA_AUTH_BUNDLE_VERSION,
  FREYA_AUTH_MAX_CREDENTIAL_LEN,
  FREYA_AUTH_MAX_DISPLAY_NAME_LEN,
  FREYA_AUTH_MAX_ID_LEN,
  FREYA_AUTH_MAX_USER_ACCOUNT_LEN,
  decodeFreyaAuthBase64,
  encodeFreyaAuthBase64,
  formatFreyaAuthRedactedLogLine,
  formatFreyaAuthValidationErrorZh,
  hasAnyCredential,
  isTimestampExpired,
  redactSecret,
} from "./freyaAuthMigrationHelpers";

export type {
  ExportFreyaAuthBundleInput,
  FreyaAuthAccountRecord,
  FreyaAuthBundleSummary,
  FreyaAuthBundleV1,
  FreyaAuthImportResult,
  FreyaAuthPlatform,
  FreyaAuthProvider,
  FreyaAuthRedactedAccountSummary,
  FreyaAuthValidationError,
  FreyaAuthValidationErrorCode,
  FreyaCredentialSecret,
} from "./freyaAuthMigrationHelpers";

export function exportFreyaAuthBundleBase64(input: ExportFreyaAuthBundleInput): string {
  return encodeFreyaAuthBase64(exportFreyaAuthBundle(input));
}

export function parseAndValidateFreyaAuthBundleBase64(
  encodedBase64: string,
  nowMs: number = Date.now(),
): FreyaAuthImportResult {
  const decoded = decodeFreyaAuthBase64(encodedBase64);
  if (!decoded.ok) {
    return {
      ok: false,
      bundle: null,
      summary: null,
      expired: false,
      errors: [decoded.error],
    };
  }
  return parseAndValidateFreyaAuthBundle(decoded.text, nowMs);
}

export function exportFreyaAuthBundle(input: ExportFreyaAuthBundleInput): string {
  const exportedAt = input.exportedAt ?? new Date().toISOString();
  const payload: FreyaAuthBundleV1 = {
    schema: FREYA_AUTH_BUNDLE_SCHEMA,
    version: FREYA_AUTH_BUNDLE_VERSION,
    sourcePlatform: input.sourcePlatform,
    exportedAt,
    expiresAt: input.expiresAt ?? null,
    activeAccountId: input.activeAccountId ?? input.accounts[0]?.accountId ?? null,
    accounts: input.accounts.map((account) => ({
      provider: account.provider,
      accountId: account.accountId.trim(),
      displayName: account.displayName.trim(),
      ...(account.userAccount ? { userAccount: account.userAccount.trim() } : {}),
      credentials: {
        ...(asNonEmptyString(account.credentials.accessToken)
          ? { accessToken: account.credentials.accessToken!.trim() }
          : {}),
        ...(asNonEmptyString(account.credentials.refreshToken)
          ? { refreshToken: account.credentials.refreshToken!.trim() }
          : {}),
        ...(asNonEmptyString(account.credentials.cookie)
          ? { cookie: account.credentials.cookie!.trim() }
          : {}),
        ...(asNonEmptyString(account.credentials.apiKey)
          ? { apiKey: account.credentials.apiKey!.trim() }
          : {}),
        expiresAt: account.credentials.expiresAt ?? null,
      },
      ...(account.updatedAt ? { updatedAt: account.updatedAt } : {}),
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function summarizeFreyaAuthBundle(
  bundle: FreyaAuthBundleV1,
  nowMs: number = Date.now(),
): FreyaAuthBundleSummary {
  const bundleExpired = isTimestampExpired(bundle.expiresAt, nowMs);
  const accounts: FreyaAuthRedactedAccountSummary[] = bundle.accounts.map((acc) => {
    const expired = bundleExpired || isTimestampExpired(acc.credentials.expiresAt, nowMs);
    return {
      provider: acc.provider,
      accountId: acc.accountId,
      displayName: acc.displayName,
      hasAccessToken: Boolean(asNonEmptyString(acc.credentials.accessToken)),
      hasRefreshToken: Boolean(asNonEmptyString(acc.credentials.refreshToken)),
      hasCookie: Boolean(asNonEmptyString(acc.credentials.cookie)),
      hasApiKey: Boolean(asNonEmptyString(acc.credentials.apiKey)),
      accessTokenMask: redactSecret(acc.credentials.accessToken),
      refreshTokenMask: redactSecret(acc.credentials.refreshToken),
      cookieMask: redactSecret(acc.credentials.cookie),
      apiKeyMask: redactSecret(acc.credentials.apiKey),
      expiresAt: acc.credentials.expiresAt ?? null,
      isExpired: expired,
    };
  });

  const expiredAccountCount = accounts.filter((a) => a.isExpired).length;
  return {
    schema: bundle.schema,
    version: bundle.version,
    sourcePlatform: bundle.sourcePlatform,
    exportedAt: bundle.exportedAt,
    expiresAt: bundle.expiresAt ?? null,
    bundleExpired,
    totalAccounts: accounts.length,
    validAccountCount: accounts.length - expiredAccountCount,
    expiredAccountCount,
    activeAccountId: bundle.activeAccountId ?? null,
    accounts,
  };
}

export function parseAndValidateFreyaAuthBundle(
  rawJson: string,
  nowMs: number = Date.now(),
): FreyaAuthImportResult {
  const fail = (errors: FreyaAuthValidationError[]): FreyaAuthImportResult => ({
    ok: false,
    bundle: null,
    summary: null,
    expired: false,
    errors,
  });

  if (typeof rawJson !== "string" || rawJson.trim().length === 0) {
    return fail([
      {
        code: "EMPTY_INPUT",
        field: "$",
        message: "Credential bundle input is empty",
      },
    ]);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return fail([
      {
        code: "INVALID_JSON",
        field: "$",
        message: "Credential bundle is not valid JSON",
      },
    ]);
  }

  if (!isRecord(parsed)) {
    return fail([
      {
        code: "INVALID_ROOT",
        field: "$",
        message: "Credential bundle root must be a JSON object",
      },
    ]);
  }

  const errors: FreyaAuthValidationError[] = [];

  if (parsed.schema !== FREYA_AUTH_BUNDLE_SCHEMA) {
    errors.push({
      code: "UNSUPPORTED_SCHEMA",
      field: "schema",
      message: `Expected schema "${FREYA_AUTH_BUNDLE_SCHEMA}"`,
    });
  }

  if (parsed.version !== FREYA_AUTH_BUNDLE_VERSION) {
    errors.push({
      code: "UNSUPPORTED_VERSION",
      field: "version",
      message: `Expected version ${FREYA_AUTH_BUNDLE_VERSION}`,
    });
  }

  const sourcePlatform = asNonEmptyString(parsed.sourcePlatform);
  if (!sourcePlatform) {
    errors.push({
      code: "MISSING_FIELD",
      field: "sourcePlatform",
      message: "sourcePlatform is required",
    });
  } else if (!VALID_PLATFORMS.has(sourcePlatform)) {
    errors.push({
      code: "INVALID_FIELD",
      field: "sourcePlatform",
      message: "Unsupported sourcePlatform",
    });
  }

  const exportedAt = asNonEmptyString(parsed.exportedAt);
  if (!exportedAt) {
    errors.push({
      code: "MISSING_FIELD",
      field: "exportedAt",
      message: "exportedAt ISO timestamp is required",
    });
  } else if (parseIsoTimestampMs(exportedAt) === null) {
    errors.push({
      code: "INVALID_FIELD",
      field: "exportedAt",
      message: "exportedAt must be a valid ISO timestamp",
    });
  }

  let bundleExpiresAt: string | null = null;
  if (parsed.expiresAt !== undefined && parsed.expiresAt !== null) {
    const expStr = asNonEmptyString(parsed.expiresAt);
    if (!expStr || parseIsoTimestampMs(expStr) === null) {
      errors.push({
        code: "INVALID_FIELD",
        field: "expiresAt",
        message: "expiresAt must be a valid ISO timestamp or null",
      });
    } else {
      bundleExpiresAt = expStr;
    }
  }

  if (!Array.isArray(parsed.accounts)) {
    errors.push({
      code: "MISSING_FIELD",
      field: "accounts",
      message: "accounts array is required",
    });
  } else if (parsed.accounts.length === 0) {
    errors.push({
      code: "EMPTY_ACCOUNTS",
      field: "accounts",
      message: "accounts array must contain at least one account",
    });
  }

  const accounts: FreyaAuthAccountRecord[] = [];
  const seenAccountKeys = new Set<string>();
  if (Array.isArray(parsed.accounts)) {
    parsed.accounts.forEach((rawAcc, index) => {
      const prefix = `accounts[${index}]`;
      if (!isRecord(rawAcc)) {
        errors.push({
          code: "INVALID_FIELD",
          field: prefix,
          message: "Account entry must be an object",
        });
        return;
      }

      const provider = asNonEmptyString(rawAcc.provider);
      if (!provider) {
        errors.push({
          code: "MISSING_FIELD",
          field: `${prefix}.provider`,
          message: "Account provider is required",
        });
      } else if (!VALID_PROVIDERS.has(provider)) {
        errors.push({
          code: "INVALID_FIELD",
          field: `${prefix}.provider`,
          message: "Unsupported account provider",
        });
      }

      const accountId = asNonEmptyString(rawAcc.accountId);
      if (!accountId) {
        errors.push({
          code: "MISSING_FIELD",
          field: `${prefix}.accountId`,
          message: "Account accountId is required",
        });
      } else if (accountId.length > FREYA_AUTH_MAX_ID_LEN) {
        errors.push({
          code: "FIELD_TOO_LONG",
          field: `${prefix}.accountId`,
          message: `accountId 长度超出上限（最大 ${FREYA_AUTH_MAX_ID_LEN} 字符）`,
        });
      }

      const displayName = asNonEmptyString(rawAcc.displayName);
      if (!displayName) {
        errors.push({
          code: "MISSING_FIELD",
          field: `${prefix}.displayName`,
          message: "Account displayName is required",
        });
      } else if (displayName.length > FREYA_AUTH_MAX_DISPLAY_NAME_LEN) {
        errors.push({
          code: "FIELD_TOO_LONG",
          field: `${prefix}.displayName`,
          message: `displayName 长度超出上限（最大 ${FREYA_AUTH_MAX_DISPLAY_NAME_LEN} 字符）`,
        });
      }

      const rawUserAccount = asNonEmptyString(rawAcc.userAccount);
      if (rawUserAccount && rawUserAccount.length > FREYA_AUTH_MAX_USER_ACCOUNT_LEN) {
        errors.push({
          code: "FIELD_TOO_LONG",
          field: `${prefix}.userAccount`,
          message: `userAccount 长度超出上限（最大 ${FREYA_AUTH_MAX_USER_ACCOUNT_LEN} 字符）`,
        });
      }

      if (provider && VALID_PROVIDERS.has(provider) && accountId) {
        const dedupeKey = `${provider}:${accountId}`;
        if (seenAccountKeys.has(dedupeKey)) {
          errors.push({
            code: "DUPLICATE_ACCOUNT",
            field: `${prefix}.accountId`,
            message: `检测到重复账号（provider=${provider}, accountId=${accountId}）`,
          });
        } else {
          seenAccountKeys.add(dedupeKey);
        }
      }

      if (!isRecord(rawAcc.credentials)) {
        errors.push({
          code: "MISSING_FIELD",
          field: `${prefix}.credentials`,
          message: "Account credentials object is required",
        });
        return;
      }

      const creds = rawAcc.credentials;
      let accExpiresAt: string | null = null;
      if (creds.expiresAt !== undefined && creds.expiresAt !== null) {
        const expStr = asNonEmptyString(creds.expiresAt);
        if (!expStr || parseIsoTimestampMs(expStr) === null) {
          errors.push({
            code: "INVALID_FIELD",
            field: `${prefix}.credentials.expiresAt`,
            message: "Account expiresAt must be a valid ISO timestamp or null",
          });
        } else {
          accExpiresAt = expStr;
        }
      }

      const credAccess = asNonEmptyString(creds.accessToken);
      const credRefresh = asNonEmptyString(creds.refreshToken);
      const credCookie = asNonEmptyString(creds.cookie);
      const credApiKey = asNonEmptyString(creds.apiKey);
      const credLengths: ReadonlyArray<[string, string | null]> = [
        ["accessToken", credAccess],
        ["refreshToken", credRefresh],
        ["cookie", credCookie],
        ["apiKey", credApiKey],
      ];
      for (const [k, v] of credLengths) {
        if (v && v.length > FREYA_AUTH_MAX_CREDENTIAL_LEN) {
          errors.push({
            code: "FIELD_TOO_LONG",
            field: `${prefix}.credentials.${k}`,
            message: `${k} 长度超出安全上限（最大 ${FREYA_AUTH_MAX_CREDENTIAL_LEN} 字符）`,
          });
        }
      }

      const normalizedCreds: FreyaCredentialSecret = {
        ...(credAccess ? { accessToken: credAccess } : {}),
        ...(credRefresh ? { refreshToken: credRefresh } : {}),
        ...(credCookie ? { cookie: credCookie } : {}),
        ...(credApiKey ? { apiKey: credApiKey } : {}),
        expiresAt: accExpiresAt,
      };

      if (!hasAnyCredential(normalizedCreds)) {
        errors.push({
          code: "MISSING_CREDENTIAL",
          field: `${prefix}.credentials`,
          message: "At least one credential field is required",
        });
      }

      if (provider && VALID_PROVIDERS.has(provider) && accountId && displayName) {
        accounts.push({
          provider: provider as FreyaAuthProvider,
          accountId,
          displayName,
          ...(asNonEmptyString(rawAcc.userAccount)
            ? { userAccount: asNonEmptyString(rawAcc.userAccount)! }
            : {}),
          credentials: normalizedCreds,
          ...(asNonEmptyString(rawAcc.updatedAt)
            ? { updatedAt: asNonEmptyString(rawAcc.updatedAt)! }
            : {}),
        });
      }
    });
  }

  if (errors.length > 0) {
    return fail(errors);
  }

  const bundle: FreyaAuthBundleV1 = {
    schema: FREYA_AUTH_BUNDLE_SCHEMA,
    version: FREYA_AUTH_BUNDLE_VERSION,
    sourcePlatform: sourcePlatform as FreyaAuthPlatform,
    exportedAt: exportedAt!,
    expiresAt: bundleExpiresAt,
    activeAccountId: asNonEmptyString(parsed.activeAccountId) ?? accounts[0]?.accountId ?? null,
    accounts,
  };

  const summary = summarizeFreyaAuthBundle(bundle, nowMs);
  const expired = summary.bundleExpired || summary.expiredAccountCount === summary.totalAccounts;
  return {
    ok: true,
    bundle,
    summary,
    expired,
    errors: [],
  };
}
