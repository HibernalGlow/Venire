/**
 * Pure feed-state resolver shared by `PtiloRecommendPage` and unit tests (`NSH-14` R64).
 *
 * Unifies shell live signals (`liveLoading`, `liveError`, `liveWorks`) with
 * local fallback/refresh signals so header badges, error retry banners, skeletons,
 * and empty states never drift out of sync or show misleading "未接入实时数据流" copy.
 */

import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";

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
    ? tr("recommend.status_failed")
    : loading
      ? tr("recommend.status_syncing")
      : input.liveWorksCount > 0
        ? tr("recommend.status_live")
        : input.hasInitialWorks && input.localWorksCount > 0
          ? tr("recommend.status_seed")
          : input.localWorksCount > 0
            ? tr("recommend.status_live")
            : tr("recommend.status_empty");
  const emptyHint = error
    ? tr("recommend.empty_hint_error")
    : input.hasLiveWorks
      ? tr("recommend.empty_hint_live")
      : tr("recommend.empty_hint_local");
  return { loading, error, status, sourceLabel, emptyHint };
}
