/**
 * Part 3 of 1:1 TypeScript port of `flutter/modules/module_prisma/lib/src/prisma_port/shim/`.
 * Covers: `app_settings.dart`.
 * Re-exported in full from `./prisma_shims.ts`.
 */

import { PawchiveAccount, PostCardBadgeConfig } from './prisma_shims_part2';

// ---------------------------------------------------------------------------
// app_settings.dart
// ---------------------------------------------------------------------------

export interface AppSettingsInit {
  enabledProviderIds?: string[];
  nsfwEnabled?: boolean;
  cacheMaxItems?: number;
  themeMode?: string;
  languageCode?: string;
  appSeedColor?: number;
  hiddenTabs?: string[];
  allowExperimentalUpdates?: boolean;
  desktopColumns?: number;
  mobileColumns?: number;
  blurExplicitContent?: boolean;
  allowDownloads?: boolean;
  autoDownloadFavorites?: boolean;
  selectedFeedProviderIds?: string[];
  showPostBadges?: boolean;
  cardBadgeConfig?: PostCardBadgeConfig;
  defaultTopPeriodFilter?: string;
  blacklistedTags?: string[];
  whitelistedTags?: string[];
  smartBlacklistRules?: string[];
  hideViewedPosts?: boolean;
  mediaQualityMode?: string;
  motionRefreshMode?: string;
  autoBatterySaver60Hz?: boolean;
  videoPlayerMuted?: boolean;
  videoPlayerVolume?: number;
  videoPlayerHalfVolume?: boolean;
  videoPlayerLoop?: boolean;
  videoPlayerCover?: boolean;
  videoPlaybackPositions?: Record<string, number>;
  hiddenPostKeys?: string[];
  diagnosticLogLines?: string[];
  lastFeedTags?: string[];
  lastFeedProviderIds?: string[];
  lastFeedTopPeriod?: string;
  lastFeedScrollOffset?: number;
  favoriteArtists?: string[];
  pawchiveAccounts?: string[];
  pawchiveBidirectionalSync?: boolean;
  skippedUpdateVersion?: string | null;
  lastUpdateCheckAt?: string | null;
  defaultRatingFilter?: string | null;
  lastFeedRating?: string | null;
  amoledMode?: boolean;
  useDynamicColor?: boolean;
  gridMode?: string;
  searchPresets?: string[];
  downloadPathTemplate?: string;
  searchHistoryLimit?: number;
  tagCacheLimit?: number;
  lastActiveLocation?: string;
  showProviderHealthBanner?: boolean;
  autoHideFeedToolbar?: boolean;
  hasCompletedOnboarding?: boolean;
  mangaReaderRtl?: boolean;
  mangaSelectedRating?: string;
  mangaScrollOffset?: number;
  mangaSelectedProviderId?: string;
  mangaReadingMode?: string;
  mangaVolumeNavigation?: boolean;
  mangaInvertVolumeKeys?: boolean;
  novelFontSize?: number;
  novelLineHeight?: number;
  novelReaderTheme?: string;
  debugHudEnabled?: boolean;
  debugHudShowCpu?: boolean;
  debugHudShowRam?: boolean;
  debugHudShowNetwork?: boolean;
  debugHudShowFps?: boolean;
  debugHudOpacity?: number;
  debugHudX?: number;
  debugHudY?: number;
  desktopSidebarPinned?: boolean;
  desktopNavPosition?: string;
  desktopPostSplitView?: boolean;
  customTitleBar?: boolean;
  feedVideoHoverPreview?: boolean;
  hasMigratedMangaHidden?: boolean;
}

export class AppSettings {
  readonly enabledProviderIds: string[];
  readonly nsfwEnabled: boolean;
  readonly cacheMaxItems: number;
  readonly themeMode: string;
  readonly languageCode: string;
  readonly appSeedColor: number;
  readonly hiddenTabs: string[];
  readonly allowExperimentalUpdates: boolean;
  readonly desktopColumns: number;
  readonly mobileColumns: number;
  readonly blurExplicitContent: boolean;
  readonly allowDownloads: boolean;
  readonly autoDownloadFavorites: boolean;
  readonly selectedFeedProviderIds: string[];
  readonly showPostBadges: boolean;
  readonly cardBadgeConfig: PostCardBadgeConfig;
  readonly defaultTopPeriodFilter: string;
  readonly blacklistedTags: string[];
  readonly whitelistedTags: string[];
  readonly smartBlacklistRules: string[];
  readonly hideViewedPosts: boolean;
  readonly mediaQualityMode: string;
  readonly motionRefreshMode: string;
  readonly autoBatterySaver60Hz: boolean;
  readonly videoPlayerMuted: boolean;
  readonly videoPlayerVolume: number;
  readonly videoPlayerHalfVolume: boolean;
  readonly videoPlayerLoop: boolean;
  readonly videoPlayerCover: boolean;
  readonly videoPlaybackPositions: Record<string, number>;
  readonly hiddenPostKeys: string[];
  readonly diagnosticLogLines: string[];
  readonly lastFeedTags: string[];
  readonly lastFeedProviderIds: string[];
  readonly lastFeedTopPeriod: string;
  readonly lastFeedScrollOffset: number;
  readonly favoriteArtists: string[];
  readonly pawchiveAccounts: string[];
  readonly pawchiveBidirectionalSync: boolean;
  readonly skippedUpdateVersion: string | null;
  readonly lastUpdateCheckAt: string | null;
  readonly defaultRatingFilter: string | null;
  readonly lastFeedRating: string | null;
  readonly amoledMode: boolean;
  readonly useDynamicColor: boolean;
  readonly gridMode: string;
  readonly searchPresets: string[];
  readonly downloadPathTemplate: string;
  readonly searchHistoryLimit: number;
  readonly tagCacheLimit: number;
  readonly lastActiveLocation: string;
  readonly showProviderHealthBanner: boolean;
  readonly autoHideFeedToolbar: boolean;
  readonly hasCompletedOnboarding: boolean;
  readonly mangaReaderRtl: boolean;
  readonly mangaSelectedRating: string;
  readonly mangaScrollOffset: number;
  readonly mangaSelectedProviderId: string;
  readonly mangaReadingMode: string;
  readonly mangaVolumeNavigation: boolean;
  readonly mangaInvertVolumeKeys: boolean;
  readonly novelFontSize: number;
  readonly novelLineHeight: number;
  readonly novelReaderTheme: string;
  readonly debugHudEnabled: boolean;
  readonly debugHudShowCpu: boolean;
  readonly debugHudShowRam: boolean;
  readonly debugHudShowNetwork: boolean;
  readonly debugHudShowFps: boolean;
  readonly debugHudOpacity: number;
  readonly debugHudX: number;
  readonly debugHudY: number;
  readonly desktopSidebarPinned: boolean;
  readonly desktopNavPosition: string;
  readonly desktopPostSplitView: boolean;
  readonly customTitleBar: boolean;
  readonly feedVideoHoverPreview: boolean;
  readonly hasMigratedMangaHidden: boolean;

  constructor(init: AppSettingsInit = {}) {
    this.enabledProviderIds = init.enabledProviderIds ?? ['gelbooru', 'rule34', 'realbooru'];
    this.nsfwEnabled = init.nsfwEnabled ?? true;
    this.cacheMaxItems = init.cacheMaxItems ?? 2000;
    this.themeMode = init.themeMode ?? 'dark';
    this.languageCode = init.languageCode ?? 'ru';
    this.appSeedColor = init.appSeedColor ?? 0xffe84d8a;
    this.hiddenTabs = init.hiddenTabs ?? ['manga'];
    this.allowExperimentalUpdates = init.allowExperimentalUpdates ?? false;
    this.desktopColumns = init.desktopColumns ?? 5;
    this.mobileColumns = init.mobileColumns ?? 2;
    this.blurExplicitContent = init.blurExplicitContent ?? true;
    this.allowDownloads = init.allowDownloads ?? true;
    this.autoDownloadFavorites = init.autoDownloadFavorites ?? true;
    this.selectedFeedProviderIds = init.selectedFeedProviderIds ?? [];
    this.showPostBadges = init.showPostBadges ?? true;
    this.cardBadgeConfig = init.cardBadgeConfig ?? new PostCardBadgeConfig();
    this.defaultTopPeriodFilter = init.defaultTopPeriodFilter ?? 'none';
    this.blacklistedTags = init.blacklistedTags ?? [];
    this.whitelistedTags = init.whitelistedTags ?? [];
    this.smartBlacklistRules = init.smartBlacklistRules ?? [];
    this.hideViewedPosts = init.hideViewedPosts ?? false;
    this.mediaQualityMode = init.mediaQualityMode ?? 'auto';
    this.motionRefreshMode = init.motionRefreshMode ?? 'auto';
    this.autoBatterySaver60Hz = init.autoBatterySaver60Hz ?? true;
    this.videoPlayerMuted = init.videoPlayerMuted ?? false;
    this.videoPlayerVolume = init.videoPlayerVolume ?? 100.0;
    this.videoPlayerHalfVolume = init.videoPlayerHalfVolume ?? false;
    this.videoPlayerLoop = init.videoPlayerLoop ?? false;
    this.videoPlayerCover = init.videoPlayerCover ?? false;
    this.videoPlaybackPositions = init.videoPlaybackPositions ?? {};
    this.hiddenPostKeys = init.hiddenPostKeys ?? [];
    this.diagnosticLogLines = init.diagnosticLogLines ?? [];
    this.lastFeedTags = init.lastFeedTags ?? [];
    this.lastFeedProviderIds = init.lastFeedProviderIds ?? [];
    this.lastFeedTopPeriod = init.lastFeedTopPeriod ?? 'none';
    this.lastFeedScrollOffset = init.lastFeedScrollOffset ?? 0;
    this.favoriteArtists = init.favoriteArtists ?? [];
    this.pawchiveAccounts = init.pawchiveAccounts ?? [];
    this.pawchiveBidirectionalSync = init.pawchiveBidirectionalSync ?? false;
    this.skippedUpdateVersion = init.skippedUpdateVersion ?? null;
    this.lastUpdateCheckAt = init.lastUpdateCheckAt ?? null;
    this.defaultRatingFilter = init.defaultRatingFilter ?? null;
    this.lastFeedRating = init.lastFeedRating ?? null;
    this.amoledMode = init.amoledMode ?? false;
    this.useDynamicColor = init.useDynamicColor ?? false;
    this.gridMode = init.gridMode ?? 'masonry';
    this.searchPresets = init.searchPresets ?? [];
    this.downloadPathTemplate = init.downloadPathTemplate ?? '{Artist}/{ID}';
    this.searchHistoryLimit = init.searchHistoryLimit ?? 500;
    this.tagCacheLimit = init.tagCacheLimit ?? 5000;
    this.lastActiveLocation = init.lastActiveLocation ?? '/';
    this.showProviderHealthBanner = init.showProviderHealthBanner ?? true;
    this.autoHideFeedToolbar = init.autoHideFeedToolbar ?? true;
    this.hasCompletedOnboarding = init.hasCompletedOnboarding ?? false;
    this.mangaReaderRtl = init.mangaReaderRtl ?? true;
    this.mangaSelectedRating = init.mangaSelectedRating ?? 'All';
    this.mangaScrollOffset = init.mangaScrollOffset ?? 0.0;
    this.mangaSelectedProviderId = init.mangaSelectedProviderId ?? 'mangadex';
    this.mangaReadingMode = init.mangaReadingMode ?? 'pagedRtl';
    this.mangaVolumeNavigation = init.mangaVolumeNavigation ?? true;
    this.mangaInvertVolumeKeys = init.mangaInvertVolumeKeys ?? false;
    this.novelFontSize = init.novelFontSize ?? 17.0;
    this.novelLineHeight = init.novelLineHeight ?? 1.6;
    this.novelReaderTheme = init.novelReaderTheme ?? 'dark';
    this.debugHudEnabled = init.debugHudEnabled ?? false;
    this.debugHudShowCpu = init.debugHudShowCpu ?? true;
    this.debugHudShowRam = init.debugHudShowRam ?? true;
    this.debugHudShowNetwork = init.debugHudShowNetwork ?? true;
    this.debugHudShowFps = init.debugHudShowFps ?? true;
    this.debugHudOpacity = init.debugHudOpacity ?? 0.85;
    this.debugHudX = init.debugHudX ?? 16.0;
    this.debugHudY = init.debugHudY ?? 90.0;
    this.desktopSidebarPinned = init.desktopSidebarPinned ?? false;
    this.desktopNavPosition = init.desktopNavPosition ?? 'left';
    this.desktopPostSplitView = init.desktopPostSplitView ?? true;
    this.customTitleBar = init.customTitleBar ?? true;
    this.feedVideoHoverPreview = init.feedVideoHoverPreview ?? false;
    this.hasMigratedMangaHidden = init.hasMigratedMangaHidden ?? true;
  }

  static readonly defaults = new AppSettings();

  copyWith(
    patch: AppSettingsInit & {
      clearDefaultRatingFilter?: boolean;
      clearLastFeedRating?: boolean;
    },
  ): AppSettings {
    return new AppSettings({
      ...this,
      ...patch,
      defaultRatingFilter: patch.clearDefaultRatingFilter
        ? null
        : patch.defaultRatingFilter !== undefined
          ? patch.defaultRatingFilter
          : this.defaultRatingFilter,
      lastFeedRating: patch.clearLastFeedRating
        ? null
        : patch.lastFeedRating !== undefined
          ? patch.lastFeedRating
          : this.lastFeedRating,
    });
  }

  toJson(): Record<string, unknown> {
    return {
      ...this,
      cardBadgeConfig: this.cardBadgeConfig.toJson(),
    } as unknown as Record<string, unknown>;
  }

  static fromJson(json: Record<string, unknown>): AppSettings {
    const strArr = (v: unknown, fallback: string[]) =>
      Array.isArray(v) ? v.map((e) => String(e)) : [...fallback];
    const num = (v: unknown, fallback: number) =>
      typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
    const str = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback);
    const d = AppSettings.defaults;

    const rawHidden = json.hiddenTabs;
    const hiddenTabs = Array.isArray(rawHidden)
      ? bool(json.hasMigratedMangaHidden, false)
        ? rawHidden.map((e) => String(e))
        : Array.from(new Set([...rawHidden.map((e) => String(e)), 'manga']))
      : [...d.hiddenTabs];

    const positions: Record<string, number> = {};
    if (json.videoPlaybackPositions && typeof json.videoPlaybackPositions === 'object') {
      for (const [k, v] of Object.entries(json.videoPlaybackPositions as Record<string, unknown>)) {
        if (typeof v === 'number') positions[k] = Math.trunc(v);
      }
    }

    return new AppSettings({
      enabledProviderIds: strArr(json.enabledProviderIds, d.enabledProviderIds),
      nsfwEnabled: bool(json.nsfwEnabled, d.nsfwEnabled),
      cacheMaxItems: Math.trunc(num(json.cacheMaxItems, d.cacheMaxItems)),
      themeMode: str(json.themeMode, d.themeMode),
      languageCode: str(json.languageCode, d.languageCode),
      appSeedColor: Math.trunc(num(json.appSeedColor, d.appSeedColor)),
      hiddenTabs,
      allowExperimentalUpdates: bool(json.allowExperimentalUpdates, d.allowExperimentalUpdates),
      desktopColumns: Math.trunc(num(json.desktopColumns, d.desktopColumns)),
      mobileColumns: Math.trunc(num(json.mobileColumns, d.mobileColumns)),
      blurExplicitContent: bool(json.blurExplicitContent, d.blurExplicitContent),
      allowDownloads: bool(json.allowDownloads, d.allowDownloads),
      autoDownloadFavorites: bool(json.autoDownloadFavorites, d.autoDownloadFavorites),
      selectedFeedProviderIds: strArr(json.selectedFeedProviderIds, d.selectedFeedProviderIds),
      showPostBadges: bool(json.showPostBadges, d.showPostBadges),
      cardBadgeConfig:
        json.cardBadgeConfig && typeof json.cardBadgeConfig === 'object'
          ? PostCardBadgeConfig.fromJson(json.cardBadgeConfig as Record<string, unknown>)
          : d.cardBadgeConfig,
      defaultTopPeriodFilter: str(json.defaultTopPeriodFilter, d.defaultTopPeriodFilter),
      blacklistedTags: strArr(json.blacklistedTags, d.blacklistedTags),
      whitelistedTags: strArr(json.whitelistedTags, d.whitelistedTags),
      smartBlacklistRules: Array.isArray(json.smartBlacklistRules)
        ? json.smartBlacklistRules.map(String)
        : strArr(json.blacklistedTags, d.smartBlacklistRules),
      hideViewedPosts: bool(json.hideViewedPosts, d.hideViewedPosts),
      mediaQualityMode: str(json.mediaQualityMode, d.mediaQualityMode),
      motionRefreshMode: str(json.motionRefreshMode, d.motionRefreshMode),
      autoBatterySaver60Hz: bool(json.autoBatterySaver60Hz, d.autoBatterySaver60Hz),
      videoPlayerMuted: bool(json.videoPlayerMuted, d.videoPlayerMuted),
      videoPlayerVolume: num(json.videoPlayerVolume, d.videoPlayerVolume),
      videoPlayerHalfVolume: bool(json.videoPlayerHalfVolume, d.videoPlayerHalfVolume),
      videoPlayerLoop: bool(json.videoPlayerLoop, d.videoPlayerLoop),
      videoPlayerCover: bool(json.videoPlayerCover, d.videoPlayerCover),
      videoPlaybackPositions: positions,
      hiddenPostKeys: strArr(json.hiddenPostKeys, d.hiddenPostKeys),
      diagnosticLogLines: strArr(json.diagnosticLogLines, d.diagnosticLogLines),
      lastFeedTags: strArr(json.lastFeedTags, d.lastFeedTags),
      lastFeedProviderIds: Array.isArray(json.lastFeedProviderIds)
        ? json.lastFeedProviderIds.map(String)
        : strArr(json.selectedFeedProviderIds, d.lastFeedProviderIds),
      lastFeedTopPeriod: str(
        json.lastFeedTopPeriod,
        str(json.defaultTopPeriodFilter, d.lastFeedTopPeriod),
      ),
      lastFeedScrollOffset: num(json.lastFeedScrollOffset, d.lastFeedScrollOffset),
      favoriteArtists: strArr(json.favoriteArtists, d.favoriteArtists),
      pawchiveAccounts: strArr(json.pawchiveAccounts, d.pawchiveAccounts),
      pawchiveBidirectionalSync: bool(json.pawchiveBidirectionalSync, d.pawchiveBidirectionalSync),
      skippedUpdateVersion:
        typeof json.skippedUpdateVersion === 'string' ? json.skippedUpdateVersion : null,
      lastUpdateCheckAt: typeof json.lastUpdateCheckAt === 'string' ? json.lastUpdateCheckAt : null,
      defaultRatingFilter:
        typeof json.defaultRatingFilter === 'string' ? json.defaultRatingFilter : null,
      lastFeedRating: typeof json.lastFeedRating === 'string' ? json.lastFeedRating : null,
      amoledMode: bool(json.amoledMode, false),
      useDynamicColor: bool(json.useDynamicColor, false),
      gridMode: str(json.gridMode, 'masonry'),
      searchPresets: strArr(json.searchPresets, []),
      downloadPathTemplate: str(json.downloadPathTemplate, '{Artist}/{ID}'),
      searchHistoryLimit: Math.trunc(num(json.searchHistoryLimit, d.searchHistoryLimit)),
      tagCacheLimit: Math.trunc(num(json.tagCacheLimit, d.tagCacheLimit)),
      showProviderHealthBanner: bool(json.showProviderHealthBanner, d.showProviderHealthBanner),
      autoHideFeedToolbar: bool(json.autoHideFeedToolbar, d.autoHideFeedToolbar),
      lastActiveLocation: str(json.lastActiveLocation, d.lastActiveLocation),
      hasCompletedOnboarding: bool(json.hasCompletedOnboarding, false),
      mangaReaderRtl: bool(json.mangaReaderRtl, d.mangaReaderRtl),
      mangaSelectedRating: str(json.mangaSelectedRating, d.mangaSelectedRating),
      mangaScrollOffset: num(json.mangaScrollOffset, d.mangaScrollOffset),
      mangaSelectedProviderId: str(json.mangaSelectedProviderId, d.mangaSelectedProviderId),
      mangaReadingMode: str(json.mangaReadingMode, d.mangaReadingMode),
      mangaVolumeNavigation: bool(json.mangaVolumeNavigation, d.mangaVolumeNavigation),
      mangaInvertVolumeKeys: bool(json.mangaInvertVolumeKeys, d.mangaInvertVolumeKeys),
      novelFontSize: num(json.novelFontSize, d.novelFontSize),
      novelLineHeight: num(json.novelLineHeight, d.novelLineHeight),
      novelReaderTheme: str(json.novelReaderTheme, d.novelReaderTheme),
      debugHudEnabled: bool(json.debugHudEnabled, d.debugHudEnabled),
      debugHudShowCpu: bool(json.debugHudShowCpu, d.debugHudShowCpu),
      debugHudShowRam: bool(json.debugHudShowRam, d.debugHudShowRam),
      debugHudShowNetwork: bool(json.debugHudShowNetwork, d.debugHudShowNetwork),
      debugHudShowFps: bool(json.debugHudShowFps, d.debugHudShowFps),
      debugHudOpacity: num(json.debugHudOpacity, d.debugHudOpacity),
      debugHudX: num(json.debugHudX, d.debugHudX),
      debugHudY: num(json.debugHudY, d.debugHudY),
      desktopSidebarPinned: bool(json.desktopSidebarPinned, d.desktopSidebarPinned),
      desktopNavPosition: str(json.desktopNavPosition, d.desktopNavPosition),
      desktopPostSplitView: bool(json.desktopPostSplitView, d.desktopPostSplitView),
      customTitleBar: bool(json.customTitleBar, d.customTitleBar),
      feedVideoHoverPreview: bool(json.feedVideoHoverPreview, d.feedVideoHoverPreview),
      hasMigratedMangaHidden: true,
    });
  }

  get parsedPawchiveAccounts(): PawchiveAccount[] {
    const list: PawchiveAccount[] = [];
    for (const raw of this.pawchiveAccounts) {
      try {
        const decoded = JSON.parse(raw);
        if (decoded && typeof decoded === 'object' && !Array.isArray(decoded)) {
          list.push(PawchiveAccount.fromJson(decoded as Record<string, unknown>));
        }
      } catch {
        // ignore malformed entries
      }
    }
    return list;
  }

  get activePawchiveAccount(): PawchiveAccount | null {
    const accounts = this.parsedPawchiveAccounts;
    if (accounts.length === 0) return null;
    return accounts.find((a) => a.isActive) ?? accounts[0];
  }
}

