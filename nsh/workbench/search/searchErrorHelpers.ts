/**
 * Pure search error formatting and offline/degraded state classification helpers.
 * Zero DOM/IO dependencies; re-exported from `searchBackend.ts`.
 */

export type SearchErrorKind =
  | "backend_unavailable"
  | "network"
  | "timeout"
  | "rate_limit"
  | "auth"
  | "empty_preset"
  | "generic";

export interface SearchErrorPresentation {
  readonly kind: SearchErrorKind;
  readonly title: string;
  readonly detail: string;
  readonly retryLabel: string;
  readonly isOffline: boolean;
}

export function formatSearchErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const clean = raw.trim();
  if (!clean) return "检索失败，请稍后重试。";
  const lower = clean.toLowerCase();
  if (lower.includes("timeout") || lower.includes("timed out") || lower.includes("etimedout")) {
    return "请求超时，请检查网络或代理后重试。";
  }
  if (
    lower.includes("network") ||
    lower.includes("econnrefused") ||
    lower.includes("enotfound") ||
    lower.includes("fetch failed")
  ) {
    return "网络连接失败，请确认网络可用后重试。";
  }
  if (lower.includes("429") || lower.includes("rate limit") || lower.includes("too many requests")) {
    return "请求过于频繁（429），请稍后再试。";
  }
  if (lower.includes("401") || lower.includes("403") || lower.includes("unauthorized")) {
    return "访问受限或登录已过期，请检查站点凭据。";
  }
  return clean;
}

export function resolveBackendUnavailableMessage(error?: string): string {
  const clean = (error ?? "").trim();
  if (!clean) {
    return "Rust 后端 (libptilo_uniffi) 未接入或当前不可用，请确认动态库已加载后重新检测。";
  }
  if (clean.includes("重新检测") || clean.includes("请确认")) {
    return clean;
  }
  return `${clean}（已禁用占位数据回退，请确认后端加载后重新检测。）`;
}

export function classifySearchError(
  message: string | null | undefined,
): SearchErrorPresentation {
  const clean = (message ?? "").trim();
  if (!clean) {
    return {
      kind: "generic",
      title: "检索未完成",
      detail: "检索失败，请稍后重试。",
      retryLabel: "重试",
      isOffline: false,
    };
  }
  const lower = clean.toLowerCase();
  if (
    lower.includes("libptilo_uniffi") ||
    lower.includes("backend unavailable") ||
    clean.includes("Rust 后端") ||
    clean.includes("未接入") ||
    clean.includes("后端不可用") ||
    clean.includes("当前不可用")
  ) {
    return {
      kind: "backend_unavailable",
      title: "Rust 后端未接入（离线模式）",
      detail: resolveBackendUnavailableMessage(clean),
      retryLabel: "重新检测并重试",
      isOffline: true,
    };
  }
  if (
    lower.includes("timeout") ||
    lower.includes("timed out") ||
    lower.includes("etimedout") ||
    clean.includes("超时")
  ) {
    return {
      kind: "timeout",
      title: "请求超时",
      detail: clean,
      retryLabel: "重试",
      isOffline: false,
    };
  }
  if (
    lower.includes("network") ||
    lower.includes("econnrefused") ||
    lower.includes("enotfound") ||
    lower.includes("fetch failed") ||
    clean.includes("网络连接失败") ||
    clean.includes("离线")
  ) {
    return {
      kind: "network",
      title: "网络连接不可用",
      detail: clean,
      retryLabel: "重试",
      isOffline: true,
    };
  }
  if (
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    clean.includes("过于频繁")
  ) {
    return {
      kind: "rate_limit",
      title: "请求过于频繁",
      detail: clean,
      retryLabel: "稍后重试",
      isOffline: false,
    };
  }
  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("unauthorized") ||
    clean.includes("访问受限") ||
    clean.includes("登录已过期")
  ) {
    return {
      kind: "auth",
      title: "访问受限或登录已过期",
      detail: clean,
      retryLabel: "重试",
      isOffline: false,
    };
  }
  if (clean.includes("本地搜索预设")) {
    return {
      kind: "empty_preset",
      title: "缺少可用本地预设",
      detail: clean,
      retryLabel: "刷新预设并重试",
      isOffline: false,
    };
  }
  return {
    kind: "generic",
    title: "检索未完成",
    detail: clean,
    retryLabel: "重试",
    isOffline: false,
  };
}
