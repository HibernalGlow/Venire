// vendor/ptilo/flutter/lib/workspace/ptilo_card_settings_scope.dart
import { context, type Accessor, type JSX } from "nsh";

export type PtiloBooruTitleMode = "SEMANTIC" | "HIDDEN";
export type PtiloCardTagDisplayMode = "OFF" | "FAVORITES_ONLY" | "ALL";

export interface PtiloCardInformation {
  readonly showTitle: boolean;
  readonly booruTitleMode: PtiloBooruTitleMode;
  readonly titleMaxLines: number;
  readonly tagDisplayMode: PtiloCardTagDisplayMode;
  readonly showAuthor: boolean;
  readonly showAuthorAvatar: boolean;
  readonly followCheck: boolean;
  readonly followTint: boolean;
  readonly showBookmarks: boolean;
  readonly showBadges: boolean;
  readonly showQuickDownload: boolean;
  readonly maxVisibleTags: number;
  readonly compactBookmarkCount: boolean;
  readonly showRankBadge: boolean;
  readonly showPageBadge: boolean;
  readonly showAiBadge: boolean;
  readonly showR18Badge: boolean;
  readonly borderWidth: number;
  readonly elevation: number;
  readonly cardCornerRadiusDp: number | null;
  readonly masonryHorizontalMode: boolean;
  readonly masonryHoverMagnifier: boolean;
  readonly socialHorizontalMode: boolean;
  readonly preferSampleThumbnail: boolean;
}

export const DEFAULT_PTILO_CARD_INFORMATION: PtiloCardInformation = {
  showTitle: true,
  booruTitleMode: "SEMANTIC",
  titleMaxLines: 1,
  tagDisplayMode: "OFF",
  showAuthor: true,
  showAuthorAvatar: true,
  followCheck: true,
  followTint: true,
  showBookmarks: true,
  showBadges: true,
  showQuickDownload: false,
  maxVisibleTags: 3,
  compactBookmarkCount: false,
  showRankBadge: true,
  showPageBadge: true,
  showAiBadge: true,
  showR18Badge: true,
  borderWidth: 0,
  elevation: 1,
  cardCornerRadiusDp: null,
  masonryHorizontalMode: false,
  masonryHoverMagnifier: false,
  socialHorizontalMode: false,
  preferSampleThumbnail: false,
};

export interface PtiloCardSettingsStoreLike {
  readonly boolValue: (key: string, fallback: boolean) => boolean;
  readonly intValue: (key: string, fallback: number) => number;
  readonly stringValue: (key: string, fallback: string) => string;
}

export interface PtiloArtistStatusSnapshot {
  readonly isFollowing: boolean;
  readonly isMuted: boolean;
}

const CardStoreContext = context<Accessor<PtiloCardSettingsStoreLike | null>>(
  () => null,
);
const CardTranslateFlagContext = context<Accessor<boolean>>(() => true);
const CardInfoContext = context<Accessor<PtiloCardInformation>>(
  () => DEFAULT_PTILO_CARD_INFORMATION,
);
const FeedArtistStatusResolverContext = context<
  Accessor<((artistId: string) => PtiloArtistStatusSnapshot) | null>
>(() => null);

export function Tree_PtiloCardSettingsScope_translationStoreOf(): PtiloCardSettingsStoreLike | null {
  return CardTranslateFlagContext()() ? CardStoreContext()() : null;
}

export function Tree_PtiloCardSettingsScope_storeOf(): PtiloCardSettingsStoreLike | null {
  return CardStoreContext()();
}

export function Tree_PtiloCardSettingsScope_of(): PtiloCardInformation {
  return CardInfoContext()();
}

export interface PtiloCardSettingsScopeProps {
  readonly store?: PtiloCardSettingsStoreLike | null;
  readonly info?: PtiloCardInformation | Accessor<PtiloCardInformation>;
  readonly translateContent?: boolean;
  readonly children?: JSX.Element;
}

export function Tree__PtiloCardSettingsScopeState_build(
  props: PtiloCardSettingsScopeProps,
) {
  const storeAcc: Accessor<PtiloCardSettingsStoreLike | null> = () =>
    props.store ?? null;
  const translateAcc: Accessor<boolean> = () =>
    props.translateContent !== false;
  const infoAcc: Accessor<PtiloCardInformation> = () => {
    if (typeof props.info === "function") return props.info();
    return props.info ?? DEFAULT_PTILO_CARD_INFORMATION;
  };
  return (
    <CardStoreContext.Provider value={storeAcc}>
      <CardTranslateFlagContext.Provider value={translateAcc}>
        <CardInfoContext.Provider value={infoAcc}>
          {props.children}
        </CardInfoContext.Provider>
      </CardTranslateFlagContext.Provider>
    </CardStoreContext.Provider>
  );
}

export function Tree_PtiloFeedArtistScope_statusOf(props: {
  readonly artistId?: string;
  readonly fallback?: PtiloArtistStatusSnapshot;
}): PtiloArtistStatusSnapshot {
  const resolver = FeedArtistStatusResolverContext()();
  if (resolver && props.artistId) {
    return resolver(props.artistId);
  }
  return props.fallback ?? { isFollowing: false, isMuted: false };
}
