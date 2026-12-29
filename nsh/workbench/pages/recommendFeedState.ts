/**
 * Pure feed-state resolver shared by `PtiloRecommendPage` and unit tests (`NSH-14` R64).
 *
 * Unifies shell live signals (`liveLoading`, `liveError`, `liveWorks`) with
 * local fallback/refresh signals so header badges, error retry banners, skeletons,
 * and empty states never drift out of sync or show misleading "未接入实时数据流" copy.
 */

export type RecommendFeedStatus = "idle" | "loading" | "ready" | "error";

export interface ResolveRecommendFeedStateInput {
  readonly localLoading: boolean;
  readonly liveLoading?: boolean;
  readonly localError: string | null;
  readonly liveError?: string | null;
  readonly localStatus: RecommendFeedStatus;
  readonly hasLiveWorks: boolean;
  readonly hasInitialWorks: boolean;
  readonly liveWorksCount: number;
  readonly localWorksCount: number;
}

export interface ResolvedRecommendFeedState {
  readonly loading: boolean;
  readonly error: string | null;
  readonly status: RecommendFeedStatus;
  readonly sourceLabel: string;
  readonly emptyHint: string;
}

export function resolveRecommendFeedState(
  input: ResolveRecommendFeedStateInput,
): ResolvedRecommendFeedState {
  const loading = input.localLoading || Boolean(input.liveLoading);
  const error = input.localError ?? input.liveError ?? null;
  const status: RecommendFeedStatus = error
    ? "error"
    : loading
      ? "loading"
      : input.liveWorksCount > 0 || input.localWorksCount > 0
        ? "ready"
        : input.localStatus;
  const sourceLabel = error
    ? "加载失败"
    : loading
      ? "同步中"
      : input.liveWorksCount > 0
        ? "实时数据"
        : input.hasInitialWorks && input.localWorksCount > 0
          ? "预置数据"
          : input.localWorksCount > 0
            ? "实时数据"
            : "暂无数据";
  const emptyHint = error
    ? "加载失败，请检查网络或登录状态后点击重试"
    : input.hasLiveWorks
      ? "请确认 Pixiv 登录状态或点击刷新重试"
      : "暂无缓存推荐批次，点击刷新从后端拉取";
  return { loading, error, status, sourceLabel, emptyHint };
}
