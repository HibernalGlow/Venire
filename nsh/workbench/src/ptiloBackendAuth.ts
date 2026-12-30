/**
 * Backend authentication state resolution & Android path initialization helpers,
 * extracted from `ptiloBackend.ts` (`V28-BIG-NSH40-LINECOUNT-R32`).
 */

import { PtiloBackend } from "venire-ptilo-native";

export interface BackendStatusInfo {
  readonly ok: boolean;
  readonly available: boolean;
  readonly libPath?: string;
  readonly error?: string;
}

export interface AuthAccountSummary {
  readonly userId: number;
  readonly userName: string;
  readonly userAccount: string;
  readonly avatarUrl?: string;
  readonly isPremium?: boolean;
}

export interface AuthStatusResult {
  readonly authenticated: boolean;
  readonly activeAccount: AuthAccountSummary | null;
  readonly totalAccounts: number;
}

export type BackendAuthStateKind =
  | "uninitialized"
  | "not_logged_in"
  | "expired"
  | "ready";

export interface BackendAuthState {
  readonly kind: BackendAuthStateKind;
  readonly reason: string;
  readonly activeAccount: AuthAccountSummary | null;
  readonly totalAccounts: number;
  readonly libPath?: string;
}

export interface ResolveBackendAuthStateInput {
  readonly backendStatus: Pick<BackendStatusInfo, "ok" | "available" | "libPath" | "error">;
  readonly authStatus?: (Partial<AuthStatusResult> & {
    readonly expired?: boolean;
    readonly sessionExpired?: boolean;
    readonly error?: string | null;
    readonly errorCode?: string | null;
  }) | null;
  readonly authError?: unknown;
}

export type AndroidStorageMode =
  | "uninitialized"
  | "private_sandbox"
  | "shared_authorized";

export interface AndroidPathInitResult {
  readonly ok: boolean;
  readonly initialized?: boolean;
  readonly applied?: boolean;
  readonly platform?: string;
  readonly storageMode?: AndroidStorageMode;
  readonly filesDir?: string;
  readonly freyaHome?: string;
  readonly xdgConfigHome?: string;
  readonly xdgDataHome?: string;
  readonly fallbackDbPath?: string;
  readonly hasStoragePermission?: boolean;
  readonly freyaInitSpec?: string;
  readonly error?: string;
}

const SESSION_EXPIRED_PATTERN =
  /(expired|session_expired|token_expired|invalid_grant|invalid_token|unauthorized|\b401\b|已过期|已失效)/i;

function formatAuthError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message.trim();
  }
  if (typeof err === "string" && err.trim().length > 0) {
    return err.trim();
  }
  return fallback;
}

export function resolveBackendAuthState(
  input: ResolveBackendAuthStateInput,
): BackendAuthState {
  const backendStatus = input?.backendStatus;
  const authStatus = input?.authStatus;
  const authError = input?.authError;
  const activeAccount = authStatus?.activeAccount ?? null;
  const totalAccounts =
    typeof authStatus?.totalAccounts === "number" && Number.isFinite(authStatus.totalAccounts)
      ? Math.max(0, Math.floor(authStatus.totalAccounts))
      : 0;

  if (!backendStatus || !backendStatus.ok || !backendStatus.available) {
    return {
      kind: "uninitialized",
      reason: backendStatus?.error?.trim() || "Rust 后端尚未初始化或当前不可用",
      activeAccount: null,
      totalAccounts: 0,
      libPath: backendStatus?.libPath,
    };
  }

  const errorText = [
    authStatus?.errorCode,
    authStatus?.error,
    authError instanceof Error ? authError.message : authError ? String(authError) : "",
  ]
    .filter(Boolean)
    .join(" ");

  const explicitlyExpired =
    authStatus?.expired === true || authStatus?.sessionExpired === true;
  const errorIndicatesExpiry =
    errorText.length > 0 && SESSION_EXPIRED_PATTERN.test(errorText);
  const accountLostAuth = totalAccounts > 0 && authStatus?.authenticated === false;

  if (explicitlyExpired || errorIndicatesExpiry || accountLostAuth) {
    return {
      kind: "expired",
      reason: errorText || "已保存的账号登录态已过期，请重新登录",
      activeAccount,
      totalAccounts,
      libPath: backendStatus.libPath,
    };
  }

  if (authStatus?.authenticated === true) {
    return {
      kind: "ready",
      reason: activeAccount?.userName
        ? `已登录账号：${activeAccount.userName}`
        : "已登录",
      activeAccount,
      totalAccounts: Math.max(totalAccounts, activeAccount ? 1 : 0),
      libPath: backendStatus.libPath,
    };
  }

  return {
    kind: "not_logged_in",
    reason: "尚未配置当前账号",
    activeAccount: null,
    totalAccounts: 0,
    libPath: backendStatus.libPath,
  };
}

export function formatBackendAuthStateLabel(state: BackendAuthState): string {
  switch (state.kind) {
    case "uninitialized":
      return "未初始化后端";
    case "not_logged_in":
      return "未登录";
    case "expired":
      return "登录态已失效";
    case "ready":
      return "已登录";
  }
}

export function initAndroidBackendPaths(
  filesDir: string,
  sharedRoot = "",
  hasStoragePermission = false,
): AndroidPathInitResult {
  const cleanFilesDir = typeof filesDir === "string" ? filesDir.trim() : "";
  if (!cleanFilesDir) {
    return {
      ok: false,
      initialized: false,
      applied: false,
      storageMode: "uninitialized",
      error: "Android 应用数据目录（filesDir）不能为空",
    };
  }

  const maybeInit = (PtiloBackend as unknown as {
    initAndroidPaths?: (
      filesDir: string,
      sharedRoot: string,
      hasStoragePermission: boolean,
    ) => string;
  })?.initAndroidPaths;

  if (typeof maybeInit !== "function") {
    return {
      ok: false,
      initialized: false,
      applied: false,
      storageMode: "uninitialized",
      error: "当前原生绑定不支持 initAndroidPaths",
    };
  }

  try {
    const raw = maybeInit(
      cleanFilesDir,
      typeof sharedRoot === "string" ? sharedRoot.trim() : "",
      Boolean(hasStoragePermission),
    );
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") {
      return {
        ok: false,
        initialized: false,
        applied: false,
        storageMode: "uninitialized",
        error: "初始化 Android 后端路径返回格式无效",
      };
    }
    return parsed as AndroidPathInitResult;
  } catch (err) {
    return {
      ok: false,
      initialized: false,
      applied: false,
      storageMode: "uninitialized",
      error: formatAuthError(err, "初始化 Android 后端路径失败"),
    };
  }
}

export function getAndroidBackendPathStatus(): AndroidPathInitResult {
  const maybeStatus = (PtiloBackend as unknown as {
    androidPathStatus?: () => string;
  })?.androidPathStatus;

  if (typeof maybeStatus !== "function") {
    return {
      ok: false,
      initialized: false,
      applied: false,
      storageMode: "uninitialized",
      hasStoragePermission: false,
      error: "当前原生绑定不支持 androidPathStatus",
    };
  }

  try {
    const parsed = JSON.parse(maybeStatus()) as unknown;
    if (!parsed || typeof parsed !== "object") {
      return {
        ok: false,
        initialized: false,
        applied: false,
        storageMode: "uninitialized",
        hasStoragePermission: false,
        error: "获取 Android 后端路径状态返回格式无效",
      };
    }
    return parsed as AndroidPathInitResult;
  } catch (err) {
    return {
      ok: false,
      initialized: false,
      applied: false,
      storageMode: "uninitialized",
      hasStoragePermission: false,
      error: formatAuthError(err, "获取 Android 后端路径状态失败"),
    };
  }
}

export interface BootstrapAndroidFreyaPathsOptions {
  readonly filesDir: string;
  readonly sharedRoot?: string;
  readonly hasStoragePermission?: boolean;
}

/**
 * Single startup entry point for injecting Android `filesDir` / `FREYA_HOME`.
 * Defaults strictly to app-private sandbox unless user consent (`hasStoragePermission`)
 * and a valid absolute `sharedRoot` are explicitly supplied.
 */
export function bootstrapAndroidFreyaPaths(
  options: BootstrapAndroidFreyaPathsOptions,
): AndroidPathInitResult {
  const cleanFilesDir = typeof options?.filesDir === "string" ? options.filesDir.trim() : "";
  const cleanSharedRoot = typeof options?.sharedRoot === "string" ? options.sharedRoot.trim() : "";
  const granted = options?.hasStoragePermission === true && cleanSharedRoot.length > 0;
  return initAndroidBackendPaths(cleanFilesDir, granted ? cleanSharedRoot : "", granted);
}
