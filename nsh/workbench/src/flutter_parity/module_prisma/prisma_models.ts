/**
 * 1:1 TypeScript port of `module_prisma` artist models:
 * - `flutter/modules/module_prisma/lib/src/prisma_port/artists/models/artist_announcement.dart`
 * - `flutter/modules/module_prisma/lib/src/prisma_port/artists/models/artist_link.dart`
 * - `flutter/modules/module_prisma/lib/src/prisma_port/artists/models/artist_profile.dart`
 * - `flutter/modules/module_prisma/lib/src/prisma_port/artists/models/artist_sort_order.dart`
 * - `flutter/modules/module_prisma/lib/src/prisma_port/artists/models/artist_tag.dart`
 * - `flutter/modules/module_prisma/lib/src/prisma_port/artists/models/artist_work_query.dart`
 * - `flutter/modules/module_prisma/lib/src/prisma_port/artists/models/creator_link.dart`
 * - `flutter/modules/module_prisma/lib/src/prisma_port/artists/models/pawchive_account.dart`
 * Plus re-exports from `./prisma_pawchive_and_cloud.ts` (`pawchive_models.dart`, `prisma_cloud_link_extractor.dart`).
 */

import {
  PRISMA_HTML_LINK_REGEX,
  PRISMA_HTML_TAG_REGEX,
  PRISMA_URL_REGEX,
  PawchiveEndpoints,
  parseIsoDate,
  stripTrailingChars,
  tryParseHttpUrl,
} from './prisma_pawchive_and_cloud';

export {
  PawchiveCreatorSortOrder,
  PawchiveEndpoints,
  PawchiveHealthStatus,
  PawchiveMediaClassifier,
  PrismaCloudLinkExtractor,
  PrismaCloudMediaLink,
  PrismaCloudServiceType,
} from './prisma_pawchive_and_cloud';

function toInt(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  return fallback;
}

export class ArtistAnnouncement {
  readonly service: string;
  readonly userId: string;
  readonly content: string;
  readonly hash?: string;
  readonly added?: Date;

  constructor(init: {
    readonly service: string;
    readonly userId: string;
    readonly content: string;
    readonly hash?: string;
    readonly added?: Date;
  }) {
    this.service = init.service;
    this.userId = init.userId;
    this.content = init.content;
    this.hash = init.hash;
    this.added = init.added;
  }

  static fromJson(json: Record<string, unknown>): ArtistAnnouncement {
    return new ArtistAnnouncement({
      service: json.service != null ? String(json.service) : '',
      userId: json.user_id != null ? String(json.user_id) : '',
      content: json.content != null ? String(json.content) : '',
      hash: json.hash != null ? String(json.hash) : undefined,
      added: parseIsoDate(json.added),
    });
  }

  toJson(): Record<string, unknown> {
    return {
      service: this.service,
      user_id: this.userId,
      content: this.content,
      ...(this.hash !== undefined ? { hash: this.hash } : {}),
      ...(this.added !== undefined ? { added: this.added.toISOString() } : {}),
    };
  }
}

export class ArtistLink {
  readonly id: string;
  readonly service: string;
  readonly name: string;
  readonly publicId?: string;
  readonly indexed?: Date;
  readonly updated?: Date;

  constructor(init: {
    readonly id: string;
    readonly service: string;
    readonly name: string;
    readonly publicId?: string;
    readonly indexed?: Date;
    readonly updated?: Date;
  }) {
    this.id = init.id;
    this.service = init.service;
    this.name = init.name;
    this.publicId = init.publicId;
    this.indexed = init.indexed;
    this.updated = init.updated;
  }

  static fromJson(json: Record<string, unknown>): ArtistLink {
    return new ArtistLink({
      id: json.id != null ? String(json.id) : '',
      service: json.service != null ? String(json.service) : '',
      name: json.name != null ? String(json.name) : '',
      publicId: json.public_id != null ? String(json.public_id) : undefined,
      indexed: parseIsoDate(json.indexed),
      updated: parseIsoDate(json.updated),
    });
  }

  toJson(): Record<string, unknown> {
    return {
      id: this.id,
      service: this.service,
      name: this.name,
      ...(this.publicId !== undefined ? { public_id: this.publicId } : {}),
    };
  }
}

export class ArtistProfile {
  readonly id: string;
  readonly providerId: string;
  readonly service: string;
  readonly name: string;
  readonly displayName: string;
  readonly avatarUrl?: string;
  readonly bannerUrl?: string;
  readonly updatedAt?: Date;
  readonly postCount?: number;
  readonly url: string;

  constructor(init: {
    readonly id: string;
    readonly providerId: string;
    readonly service: string;
    readonly name: string;
    readonly displayName: string;
    readonly url: string;
    readonly avatarUrl?: string;
    readonly bannerUrl?: string;
    readonly updatedAt?: Date;
    readonly postCount?: number;
  }) {
    this.id = init.id;
    this.providerId = init.providerId;
    this.service = init.service;
    this.name = init.name;
    this.displayName = init.displayName;
    this.url = init.url;
    this.avatarUrl = init.avatarUrl;
    this.bannerUrl = init.bannerUrl;
    this.updatedAt = init.updatedAt;
    this.postCount = init.postCount;
  }
}

export enum ArtistSortOrder {
  popularityDesc = 'popularityDesc',
  recentPosts = 'recentPosts',
  postsAsc = 'postsAsc',
  postsDesc = 'postsDesc',
  oldestPosts = 'oldestPosts',
  nameAsc = 'nameAsc',
  topFollowers = 'topFollowers',
  trending = 'trending',
  dailyRanking = 'dailyRanking',
}

const DEFAULT_SORT_ORDERS: readonly ArtistSortOrder[] = Object.freeze([
  ArtistSortOrder.popularityDesc,
  ArtistSortOrder.recentPosts,
  ArtistSortOrder.postsDesc,
  ArtistSortOrder.postsAsc,
  ArtistSortOrder.oldestPosts,
  ArtistSortOrder.nameAsc,
]);

const FAPELLO_SORT_ORDERS: readonly ArtistSortOrder[] = Object.freeze([
  ArtistSortOrder.popularityDesc,
  ArtistSortOrder.topFollowers,
  ArtistSortOrder.trending,
  ArtistSortOrder.dailyRanking,
]);

export const ArtistSortOrderIcons: Readonly<Record<ArtistSortOrder, string>> = Object.freeze({
  [ArtistSortOrder.popularityDesc]: 'trending_up_rounded',
  [ArtistSortOrder.recentPosts]: 'schedule_rounded',
  [ArtistSortOrder.postsAsc]: 'arrow_upward_rounded',
  [ArtistSortOrder.postsDesc]: 'arrow_downward_rounded',
  [ArtistSortOrder.oldestPosts]: 'history_rounded',
  [ArtistSortOrder.nameAsc]: 'sort_by_alpha_rounded',
  [ArtistSortOrder.topFollowers]: 'people_alt_rounded',
  [ArtistSortOrder.trending]: 'local_fire_department_rounded',
  [ArtistSortOrder.dailyRanking]: 'today_rounded',
});

export function supportedArtistSortOrders(providerId?: string): readonly ArtistSortOrder[] {
  return providerId === 'fapello' ? FAPELLO_SORT_ORDERS : DEFAULT_SORT_ORDERS;
}

export function artistSortOrderLabel(
  order: ArtistSortOrder,
  isRu: boolean,
  providerId?: string,
): string {
  if (providerId === 'fapello') {
    if (order === ArtistSortOrder.popularityDesc) return isRu ? 'Топ по лайкам' : 'Top Likes';
    if (order === ArtistSortOrder.topFollowers) return isRu ? 'Топ по подписчикам' : 'Top Followers';
    if (order === ArtistSortOrder.trending) return isRu ? 'В тренде' : 'Trending';
    if (order === ArtistSortOrder.dailyRanking) return isRu ? 'Топ за день' : 'Daily Top';
  }
  switch (order) {
    case ArtistSortOrder.popularityDesc: return isRu ? 'По популярности' : 'Popularity';
    case ArtistSortOrder.recentPosts: return isRu ? 'Свежие посты' : 'Recent posts';
    case ArtistSortOrder.postsAsc: return isRu ? 'Меньше постов' : 'Least posts';
    case ArtistSortOrder.postsDesc: return isRu ? 'Больше постов' : 'Most posts';
    case ArtistSortOrder.oldestPosts: return isRu ? 'Давно не обновлялись' : 'Oldest updates';
    case ArtistSortOrder.nameAsc: return isRu ? 'По имени' : 'By name';
    case ArtistSortOrder.topFollowers: return isRu ? 'Топ по подписчикам' : 'Top Followers';
    case ArtistSortOrder.trending: return isRu ? 'В тренде' : 'Trending';
    case ArtistSortOrder.dailyRanking: return isRu ? 'Топ за день' : 'Daily Top';
  }
}

export function artistSortOrderIcon(order: ArtistSortOrder, providerId?: string): string {
  if (providerId === 'fapello' && order === ArtistSortOrder.popularityDesc) {
    return 'favorite_rounded';
  }
  return ArtistSortOrderIcons[order];
}

export class ArtistTag {
  readonly tag: string;
  readonly postCount: number;

  constructor(init: { readonly tag: string; readonly postCount: number }) {
    this.tag = init.tag;
    this.postCount = init.postCount;
  }

  static fromJson(json: Record<string, unknown>): ArtistTag {
    return new ArtistTag({
      tag: json.tag != null ? String(json.tag) : '',
      postCount: toInt(json.post_count, 0),
    });
  }

  toJson(): Record<string, unknown> {
    return { tag: this.tag, post_count: this.postCount };
  }
}

export class ArtistWorkQuery {
  readonly providerId: string;
  readonly service: string;
  readonly artistId: string;
  readonly artistName: string;
  readonly queryText?: string;
  readonly tagFilter?: string;
  readonly mediaFilter?: string;
  readonly groupByPost: boolean;

  constructor(init: {
    readonly providerId: string;
    readonly service: string;
    readonly artistId: string;
    readonly artistName: string;
    readonly queryText?: string;
    readonly tagFilter?: string;
    readonly mediaFilter?: string;
    readonly groupByPost?: boolean;
  }) {
    this.providerId = init.providerId;
    this.service = init.service;
    this.artistId = init.artistId;
    this.artistName = init.artistName;
    this.queryText = init.queryText;
    this.tagFilter = init.tagFilter;
    this.mediaFilter = init.mediaFilter;
    this.groupByPost = init.groupByPost ?? false;
  }

  copyWith(patch: Partial<ArtistWorkQuery> = {}): ArtistWorkQuery {
    return new ArtistWorkQuery({
      providerId: patch.providerId ?? this.providerId,
      service: patch.service ?? this.service,
      artistId: patch.artistId ?? this.artistId,
      artistName: patch.artistName ?? this.artistName,
      queryText: patch.queryText ?? this.queryText,
      tagFilter: patch.tagFilter ?? this.tagFilter,
      mediaFilter: patch.mediaFilter ?? this.mediaFilter,
      groupByPost: patch.groupByPost ?? this.groupByPost,
    });
  }

  equals(other: unknown): boolean {
    return other instanceof ArtistWorkQuery &&
      other.providerId === this.providerId &&
      other.service === this.service &&
      other.artistId === this.artistId &&
      other.artistName === this.artistName &&
      other.queryText === this.queryText &&
      other.tagFilter === this.tagFilter &&
      other.mediaFilter === this.mediaFilter &&
      other.groupByPost === this.groupByPost;
  }
}

export enum CreatorLinkType {
  youtube = 'youtube',
  twitter = 'twitter',
  instagram = 'instagram',
  tiktok = 'tiktok',
  discord = 'discord',
  pixiv = 'pixiv',
  fanbox = 'fanbox',
  patreon = 'patreon',
  fantia = 'fantia',
  boosty = 'boosty',
  twitch = 'twitch',
  telegram = 'telegram',
  gumroad = 'gumroad',
  subscribestar = 'subscribestar',
  artstation = 'artstation',
  deviantart = 'deviantart',
  linkhub = 'linkhub',
  other = 'other',
}

const CREATOR_LINK_META: Readonly<Record<CreatorLinkType, readonly [string, number, string]>> = Object.freeze({
  [CreatorLinkType.youtube]: ['YouTube', 0xffff0000, 'smart_display_rounded'],
  [CreatorLinkType.twitter]: ['X (Twitter)', 0xff1d9bf0, 'alternate_email_rounded'],
  [CreatorLinkType.instagram]: ['Instagram', 0xffe1306c, 'camera_alt_rounded'],
  [CreatorLinkType.tiktok]: ['TikTok', 0xff00f2fe, 'music_note_rounded'],
  [CreatorLinkType.discord]: ['Discord', 0xff5865f2, 'forum_rounded'],
  [CreatorLinkType.pixiv]: ['Pixiv', 0xff0096fa, 'palette_rounded'],
  [CreatorLinkType.fanbox]: ['Fanbox', 0xfff1a12f, 'favorite_rounded'],
  [CreatorLinkType.patreon]: ['Patreon', 0xffff424d, 'thumb_up_alt_rounded'],
  [CreatorLinkType.fantia]: ['Fantia', 0xffe0245e, 'auto_awesome_rounded'],
  [CreatorLinkType.boosty]: ['Boosty', 0xfff15a24, 'rocket_launch_rounded'],
  [CreatorLinkType.twitch]: ['Twitch', 0xff9146ff, 'live_tv_rounded'],
  [CreatorLinkType.telegram]: ['Telegram', 0xff2aabee, 'send_rounded'],
  [CreatorLinkType.gumroad]: ['Gumroad', 0xffff90e8, 'shopping_bag_rounded'],
  [CreatorLinkType.subscribestar]: ['SubscribeStar', 0xff00adb5, 'star_rounded'],
  [CreatorLinkType.artstation]: ['ArtStation', 0xff13aff0, 'brush_rounded'],
  [CreatorLinkType.deviantart]: ['DeviantArt', 0xff05cc47, 'brush_rounded'],
  [CreatorLinkType.linkhub]: ['Links Hub', 0xff43e660, 'link_rounded'],
  [CreatorLinkType.other]: ['Web Link', 0xff5c6bc0, 'language_rounded'],
});

const CLOUD_DRIVE_HOSTS = [
  'drive.google.com', 'mega.nz', 'mega.co.nz', 'dropbox.com', 'pixeldrain.com',
  'mediafire.com', 'catbox.moe', 'bunkr.', 'gofile.io', 'terabox.com', '1024tera.com', 'dubox.com',
];

const CREATOR_HOST_RULES: readonly [readonly string[], CreatorLinkType][] = [
  [['youtube.com', 'youtu.be'], CreatorLinkType.youtube],
  [['twitter.com', 'x.com'], CreatorLinkType.twitter],
  [['instagram.com', 'instagr.am'], CreatorLinkType.instagram],
  [['tiktok.com'], CreatorLinkType.tiktok],
  [['discord.gg', 'discord.com'], CreatorLinkType.discord],
  [['pixiv.net'], CreatorLinkType.pixiv],
  [['fanbox.cc'], CreatorLinkType.fanbox],
  [['patreon.com'], CreatorLinkType.patreon],
  [['fantia.jp'], CreatorLinkType.fantia],
  [['boosty.to'], CreatorLinkType.boosty],
  [['twitch.tv'], CreatorLinkType.twitch],
  [['t.me', 'telegram.me'], CreatorLinkType.telegram],
  [['gumroad.com'], CreatorLinkType.gumroad],
  [['subscribestar.adult', 'subscribestar.com'], CreatorLinkType.subscribestar],
  [['artstation.com'], CreatorLinkType.artstation],
  [['deviantart.com'], CreatorLinkType.deviantart],
  [['linktr.ee', 'carrd.co', 'lit.link'], CreatorLinkType.linkhub],
];

export class CreatorLink {
  readonly url: string;
  readonly type: CreatorLinkType;
  readonly title: string;
  readonly customLabel?: string;

  constructor(init: {
    readonly url: string;
    readonly type: CreatorLinkType;
    readonly title: string;
    readonly customLabel?: string;
  }) {
    this.url = init.url;
    this.type = init.type;
    this.title = init.title;
    this.customLabel = init.customLabel;
  }

  get serviceName(): string {
    return this.type === CreatorLinkType.other
      ? (this.title.length > 0 ? this.title : 'Web Link')
      : CREATOR_LINK_META[this.type][0];
  }

  get brandColor(): number { return CREATOR_LINK_META[this.type][1]; }
  get iconData(): string { return CREATOR_LINK_META[this.type][2]; }

  static extractLinks(text?: string | null, excludeCloudDrives = true): CreatorLink[] {
    if (!text || text.trim().length === 0) return [];
    const results: CreatorLink[] = [];
    const seenUrls = new Set<string>();

    const processUrl = (rawUrl: string, customTitle?: string) => {
      const url = stripTrailingChars(rawUrl.trim(), ').,;!?:>');
      const uri = tryParseHttpUrl(url);
      if (!uri || seenUrls.has(url)) return;
      seenUrls.add(url);
      const host = uri.hostname.toLowerCase();
      if (excludeCloudDrives && CLOUD_DRIVE_HOSTS.some((ch) => host.includes(ch))) return;
      const [type, defaultTitle] = CreatorLink._classifyHost(host);
      results.push(new CreatorLink({
        url,
        type,
        title: customTitle && customTitle.length > 0 && customTitle !== url ? customTitle : defaultTitle,
      }));
    };

    if (text.includes('<a ')) {
      for (const match of text.matchAll(PRISMA_HTML_LINK_REGEX)) {
        const href = match[1];
        const cleanTitle = (match[2] ?? '').replace(PRISMA_HTML_TAG_REGEX, '').trim();
        if (href) processUrl(href, cleanTitle.length > 0 ? cleanTitle : undefined);
      }
    }
    for (const match of text.matchAll(PRISMA_URL_REGEX)) {
      if (match[0]) processUrl(match[0]);
    }
    return results;
  }

  private static _classifyHost(host: string): [CreatorLinkType, string] {
    if (host === 't.co') return [CreatorLinkType.twitter, CREATOR_LINK_META[CreatorLinkType.twitter][0]];
    for (const [domains, type] of CREATOR_HOST_RULES) {
      if (domains.some((d) => host.includes(d))) return [type, CREATOR_LINK_META[type][0]];
    }
    const cleanHost = host.replace(/^www\./, '').slice(0, 25);
    return [CreatorLinkType.other, cleanHost.length > 0 ? cleanHost : 'Web Link'];
  }
}

export class PawchiveAccount {
  readonly id: string;
  readonly username: string;
  readonly sessionCookie: string;
  readonly baseUrl: string;
  readonly createdAt: Date;
  readonly lastSyncedAt?: Date;
  readonly isActive: boolean;
  readonly syncedArtistsCount: number;

  constructor(init: {
    readonly id: string;
    readonly username: string;
    readonly sessionCookie: string;
    readonly baseUrl?: string;
    readonly createdAt: Date;
    readonly lastSyncedAt?: Date;
    readonly isActive?: boolean;
    readonly syncedArtistsCount?: number;
  }) {
    this.id = init.id;
    this.username = init.username;
    this.sessionCookie = init.sessionCookie;
    this.baseUrl = init.baseUrl ?? PawchiveEndpoints.defaultBaseUrl;
    this.createdAt = init.createdAt;
    this.lastSyncedAt = init.lastSyncedAt;
    this.isActive = init.isActive ?? true;
    this.syncedArtistsCount = init.syncedArtistsCount ?? 0;
  }

  copyWith(patch: Partial<PawchiveAccount> = {}): PawchiveAccount {
    return new PawchiveAccount({
      id: patch.id ?? this.id,
      username: patch.username ?? this.username,
      sessionCookie: patch.sessionCookie ?? this.sessionCookie,
      baseUrl: patch.baseUrl ?? this.baseUrl,
      createdAt: patch.createdAt ?? this.createdAt,
      lastSyncedAt: patch.lastSyncedAt ?? this.lastSyncedAt,
      isActive: patch.isActive ?? this.isActive,
      syncedArtistsCount: patch.syncedArtistsCount ?? this.syncedArtistsCount,
    });
  }

  toJson(): Record<string, unknown> {
    return {
      id: this.id,
      username: this.username,
      sessionCookie: this.sessionCookie,
      baseUrl: this.baseUrl,
      createdAt: this.createdAt.toISOString(),
      lastSyncedAt: this.lastSyncedAt?.toISOString() ?? null,
      isActive: this.isActive,
      syncedArtistsCount: this.syncedArtistsCount,
    };
  }

  static fromJson(json: Record<string, unknown>): PawchiveAccount {
    return new PawchiveAccount({
      id: json.id != null ? String(json.id) : '',
      username: json.username != null ? String(json.username) : '',
      sessionCookie: json.sessionCookie != null ? String(json.sessionCookie) : '',
      baseUrl: json.baseUrl != null ? String(json.baseUrl) : PawchiveEndpoints.defaultBaseUrl,
      createdAt: parseIsoDate(json.createdAt) ?? new Date(),
      lastSyncedAt: parseIsoDate(json.lastSyncedAt),
      isActive: typeof json.isActive === 'boolean' ? json.isActive : true,
      syncedArtistsCount: toInt(json.syncedArtistsCount, 0),
    });
  }

  equals(other: unknown): boolean {
    return this === other || (other instanceof PawchiveAccount && other.id === this.id);
  }
}
