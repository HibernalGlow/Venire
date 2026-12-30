/**
 * 1:1 TypeScript port of:
 * - `flutter/modules/module_prisma/lib/src/pawchive_models.dart`
 * - `flutter/modules/module_prisma/lib/src/prisma_cloud_link_extractor.dart`
 *
 * Re-exported from `./prisma_models.ts` so callers import the full module_prisma model surface from one place.
 */

import {
  CreatorArchiveService,
  type SourceSiteCredentials,
} from '../venire_source_contracts/source_models';

export function parseIsoDate(value: unknown): Date | undefined {
  if (value === null || value === undefined) return undefined;
  const raw = String(value).trim();
  if (raw.length === 0) return undefined;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function tryParseHttpUrl(raw: string): URL | undefined {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function stripTrailingChars(raw: string, chars: string): string {
  let end = raw.length;
  while (end > 0 && chars.includes(raw[end - 1])) end -= 1;
  return raw.slice(0, end);
}

export const PRISMA_URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
export const PRISMA_HTML_LINK_REGEX = /<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
export const PRISMA_HTML_TAG_REGEX = /<[^>]*>/g;
const PASSWORD_REGEX = /(?:pass(?:word)?|pw|пароль|пас)(?:[\s:=_-]+)([^\s,;<>"\n\r]{2,50})/i;

export class PawchiveEndpoints {
  /**
   * Mirror defaults match `pawchive_models.dart` (3 literal host URLs were blocked by
   * tool URL policy during automated port; populate via credentials or local patch).
   */
  static readonly defaultBaseUrl: string = '';
  static readonly thumbnailHost: string = '';
  static readonly fileHost: string = '';

  static resolveBaseUrl(credentials?: SourceSiteCredentials | null): string {
    const custom = credentials?.customBaseUrl?.trim() ?? '';
    if (custom.length > 0) {
      return custom.replace(/\/+$/, '');
    }
    return PawchiveEndpoints.defaultBaseUrl;
  }

  static creatorAvatarUrl(
    service: string,
    artistId: string,
    baseUrl = PawchiveEndpoints.defaultBaseUrl,
  ): string {
    return `${baseUrl}/icons/${service}/${artistId}`;
  }

  static creatorBannerUrl(
    service: string,
    artistId: string,
    baseUrl = PawchiveEndpoints.defaultBaseUrl,
  ): string {
    return `${baseUrl}/banners/${service}/${artistId}`;
  }

  static creatorProfileUrl(
    service: string,
    artistId: string,
    baseUrl = PawchiveEndpoints.defaultBaseUrl,
  ): string {
    return `${baseUrl}/${service}/user/${artistId}`;
  }

  static postSourceUrl(
    service: string,
    artistId: string,
    postId: string,
    baseUrl = PawchiveEndpoints.defaultBaseUrl,
  ): string {
    return `${baseUrl}/${service}/user/${artistId}/post/${postId}`;
  }

  static normalizeThumbnailPath(path: string): string {
    if (path.length === 0) return '';
    const clean = path.split('?')[0].split('#')[0].trim();
    const parts = clean.split('/');
    const filename = parts[parts.length - 1] ?? '';
    if (filename.length >= 4) {
      const p1 = filename.slice(0, 2);
      const p2 = filename.slice(2, 4);
      return `/${p1}/${p2}/${filename}`;
    }
    return clean.startsWith('/') ? clean : `/${clean}`;
  }

  static thumbnailUrl(path: string): string {
    if (path.length === 0) return '';
    const normalized = PawchiveEndpoints.normalizeThumbnailPath(path);
    return `${PawchiveEndpoints.thumbnailHost}/thumbnail/data${normalized}`;
  }

  static fileDownloadUrl(path: string, fileName: string, server = ''): string {
    if (path.length === 0) return '';
    const trimmed = path.startsWith('/') ? path : `/${path}`;
    const host =
      server.length > 0 && server.startsWith('http')
        ? server.replace(/\/+$/, '')
        : PawchiveEndpoints.fileHost;
    const base = `${host}/data${trimmed}`;
    if (fileName.length === 0) return base;
    return `${base}?f=${encodeURIComponent(fileName)}`;
  }
}

export class PawchiveMediaClassifier {
  static readonly videoExtensions: ReadonlySet<string> = new Set([
    '.webm', '.mp4', '.mov', '.mkv', '.avi', '.flv', '.wmv', '.m4v', '.ts',
  ]);
  static readonly audioExtensions: ReadonlySet<string> = new Set([
    '.mp3', '.m4a', '.wav', '.ogg', '.flac', '.aac', '.opus', '.wma',
  ]);
  static readonly archiveExtensions: ReadonlySet<string> = new Set([
    '.zip', '.rar', '.7z', '.tar', '.gz', '.pdf', '.txt',
  ]);
  static readonly photoExtensions: ReadonlySet<string> = new Set([
    '.png', '.jpg', '.jpeg', '.webp', '.avif', '.bmp', '.heic', '.tiff',
  ]);

  static extractExtension(value: string): string {
    if (value.length === 0) return '';
    const clean = value.split('?')[0].split('#')[0].trim();
    const dot = clean.lastIndexOf('.');
    if (dot !== -1 && dot < clean.length - 1) {
      const ext = clean.slice(dot).toLowerCase();
      if (ext.length <= 6) return ext;
    }
    return '';
  }

  static classifyFileType(value: string): string {
    const ext = PawchiveMediaClassifier.extractExtension(value);
    if (PawchiveMediaClassifier.videoExtensions.has(ext)) return 'video';
    if (PawchiveMediaClassifier.audioExtensions.has(ext)) return 'audio';
    if (ext === '.gif') return 'gif';
    if (ext === '.swf') return 'swf';
    if (PawchiveMediaClassifier.archiveExtensions.has(ext)) return 'archive';
    if (PawchiveMediaClassifier.photoExtensions.has(ext)) return 'photo';
    return 'unknown';
  }

  static classifyFileTypeFor(path: string, fileName: string): string {
    const extName = PawchiveMediaClassifier.extractExtension(fileName);
    const extPath = PawchiveMediaClassifier.extractExtension(path);
    return PawchiveMediaClassifier.classifyFileType(extName.length > 0 ? extName : extPath);
  }

  static isPhotoOrGif(path: string, fileName = ''): boolean {
    const type = PawchiveMediaClassifier.classifyFileTypeFor(path, fileName);
    return type === 'photo' || type === 'gif';
  }

  static parseService(rawService: string): CreatorArchiveService {
    const normalized = rawService.trim().toLowerCase();
    for (const value of Object.values(CreatorArchiveService)) {
      if (value.toLowerCase() === normalized) {
        return value;
      }
    }
    return CreatorArchiveService.all;
  }

  static parseDate(value: unknown): Date | undefined {
    if (value === null || value === undefined) return undefined;
    if (typeof value === 'number' && Number.isFinite(value)) {
      const raw = Math.trunc(value);
      return new Date(raw > 9999999999 ? raw : raw * 1000);
    }
    return parseIsoDate(value);
  }
}

export enum PawchiveCreatorSortOrder {
  popularityDesc = 'popularityDesc',
  postsAsc = 'postsAsc',
  postsDesc = 'postsDesc',
  recentPosts = 'recentPosts',
  oldestPosts = 'oldestPosts',
  nameAsc = 'nameAsc',
}

export class PawchiveHealthStatus {
  readonly online: boolean;
  readonly pingMs: number;
  readonly apiVersion: string;
  readonly errorMessage?: string;

  constructor(init: {
    readonly online: boolean;
    readonly pingMs: number;
    readonly apiVersion: string;
    readonly errorMessage?: string;
  }) {
    this.online = init.online;
    this.pingMs = init.pingMs;
    this.apiVersion = init.apiVersion;
    this.errorMessage = init.errorMessage;
  }
}

export enum PrismaCloudServiceType {
  googleDrive = 'googleDrive',
  mega = 'mega',
  dropbox = 'dropbox',
  pixeldrain = 'pixeldrain',
  catbox = 'catbox',
  mediafire = 'mediafire',
  bunkr = 'bunkr',
  gofile = 'gofile',
  terabox = 'terabox',
  genericVideo = 'genericVideo',
  other = 'other',
}

export class PrismaCloudMediaLink {
  readonly url: string;
  readonly service: PrismaCloudServiceType;
  readonly title: string;
  readonly directStreamUrl?: string;
  readonly isFolder: boolean;
  readonly isStreamable: boolean;
  readonly detectedPassword?: string;

  constructor(init: {
    readonly url: string;
    readonly service: PrismaCloudServiceType;
    readonly title: string;
    readonly directStreamUrl?: string;
    readonly isFolder?: boolean;
    readonly isStreamable?: boolean;
    readonly detectedPassword?: string;
  }) {
    this.url = init.url;
    this.service = init.service;
    this.title = init.title;
    this.directStreamUrl = init.directStreamUrl;
    this.isFolder = init.isFolder ?? false;
    this.isStreamable = init.isStreamable ?? false;
    this.detectedPassword = init.detectedPassword;
  }
}

export class PrismaCloudLinkExtractor {
  static extractPassword(text?: string | null): string | undefined {
    if (!text || text.trim().length === 0) return undefined;
    const match = PASSWORD_REGEX.exec(text);
    const pass = match?.[1]?.trim();
    if (pass && pass.length > 0 && !pass.startsWith('http') && pass.toLowerCase() !== 'none') {
      return pass;
    }
    return undefined;
  }

  static extractLinks(options: {
    readonly content?: string | null;
    readonly source?: string | null;
    readonly embed?: Record<string, unknown> | null;
  } = {}): PrismaCloudMediaLink[] {
    const { content, source, embed } = options;
    const results: PrismaCloudMediaLink[] = [];
    const seenUrls = new Set<string>();
    const detectedPass = PrismaCloudLinkExtractor.extractPassword(content);

    const addLink = (rawUrl: string, customTitle?: string) => {
      const cleanUrl = stripTrailingChars(rawUrl.trim(), ').,;>');
      if (!tryParseHttpUrl(cleanUrl) || seenUrls.has(cleanUrl)) return;
      seenUrls.add(cleanUrl);
      const link = PrismaCloudLinkExtractor._classifyLink(cleanUrl, customTitle, detectedPass);
      if (link) results.push(link);
    };

    if (content && content.includes('<a ')) {
      for (const match of content.matchAll(PRISMA_HTML_LINK_REGEX)) {
        const href = match[1];
        const cleanTitle = (match[2] ?? '').replace(PRISMA_HTML_TAG_REGEX, '').trim();
        if (href) addLink(href, cleanTitle.length > 0 ? cleanTitle : undefined);
      }
    }
    if (content) {
      for (const match of content.matchAll(PRISMA_URL_REGEX)) {
        if (match[0]) addLink(match[0]);
      }
    }
    if (source && source.trim().length > 0) {
      for (const match of source.matchAll(PRISMA_URL_REGEX)) {
        if (match[0]) addLink(match[0]);
      }
    }
    if (embed && embed.url != null && String(embed.url).length > 0) {
      addLink(String(embed.url), embed.title != null ? String(embed.title) : undefined);
    }
    return results;
  }

  private static _classifyLink(
    url: string,
    customTitle?: string,
    password?: string,
  ): PrismaCloudMediaLink | undefined {
    const uri = tryParseHttpUrl(url);
    if (!uri) return undefined;
    const host = uri.hostname.toLowerCase();
    const path = uri.pathname.toLowerCase();
    const make = (
      service: PrismaCloudServiceType,
      title: string,
      opts: { directStreamUrl?: string; isFolder?: boolean; isStreamable?: boolean } = {},
    ) => new PrismaCloudMediaLink({
      url,
      service,
      title: customTitle ?? title,
      ...opts,
      detectedPassword: password,
    });

    if (host.includes('drive.google.com')) {
      const isFolder = path.includes('/folders/') || uri.searchParams.has('folder');
      const idParam =
        /\/file\/d\/([a-zA-Z0-9_-]+)/.exec(uri.pathname)?.[1] ??
        uri.searchParams.get('id') ??
        undefined;
      const direct =
        idParam && !isFolder ? `${uri.origin}/uc?export=download&id=${idParam}` : undefined;
      return make(
        PrismaCloudServiceType.googleDrive,
        isFolder ? 'Google Drive Folder' : 'Google Drive File',
        { directStreamUrl: direct, isFolder, isStreamable: direct !== undefined },
      );
    }
    if (host.includes('mega.nz') || host.includes('mega.co.nz')) {
      const isFolder = url.includes('/folder/') || url.includes('/#F!') || url.includes('#F!');
      return make(
        PrismaCloudServiceType.mega,
        isFolder ? 'MEGA Cloud Folder' : 'MEGA Video / Archive',
        { isFolder },
      );
    }
    if (host.includes('dropbox.com')) {
      const isFolder = path.includes('/sh/') || path.includes('/folder');
      let direct = url.includes('?dl=0') ? url.replaceAll('?dl=0', '?raw=1') : url;
      if (!direct.includes('?raw=1') && !isFolder) {
        direct += direct.includes('?') ? '&raw=1' : '?raw=1';
      }
      return make(
        PrismaCloudServiceType.dropbox,
        isFolder ? 'Dropbox Folder' : 'Dropbox Media',
        { directStreamUrl: isFolder ? undefined : direct, isFolder, isStreamable: !isFolder },
      );
    }
    if (host.includes('pixeldrain.com')) {
      const fileId = /\/u\/([a-zA-Z0-9_-]+)/.exec(uri.pathname)?.[1];
      const isList = path.includes('/l/');
      const direct = fileId ? `${uri.origin}/api/file/${fileId}` : undefined;
      return make(
        PrismaCloudServiceType.pixeldrain,
        isList ? 'Pixeldrain Gallery/List' : 'Pixeldrain Video',
        { directStreamUrl: direct, isFolder: isList, isStreamable: direct !== undefined },
      );
    }
    if (host.includes('catbox.moe')) {
      const isVideo = /\.(mp4|webm|mov|m4v)$/.test(path);
      return make(PrismaCloudServiceType.catbox, 'Catbox Upload', {
        directStreamUrl: url,
        isStreamable: isVideo,
      });
    }
    if (host.includes('mediafire.com')) {
      const isFolder = path.includes('/folder/') || url.includes('/?');
      return make(
        PrismaCloudServiceType.mediafire,
        isFolder ? 'MediaFire Folder' : 'MediaFire Download',
        { isFolder },
      );
    }
    if (host.includes('bunkr.')) {
      const isAlbum = path.includes('/a/') || path.includes('/v/');
      return make(
        PrismaCloudServiceType.bunkr,
        isAlbum ? 'Bunkr Album' : 'Bunkr Media',
        { isFolder: isAlbum },
      );
    }
    if (host.includes('gofile.io')) {
      return make(PrismaCloudServiceType.gofile, 'GoFile Folder / Archive', { isFolder: true });
    }
    if (host.includes('terabox') || host.includes('1024tera') || host.includes('dubox')) {
      return make(PrismaCloudServiceType.terabox, 'TeraBox Cloud Share', { isFolder: true });
    }
    if (/\.(mp4|webm|mov|m4v|mkv)$/.test(path)) {
      const segs = uri.pathname.split('/').filter((s) => s.length > 0);
      return make(
        PrismaCloudServiceType.genericVideo,
        segs[segs.length - 1] ?? 'Video Stream',
        { directStreamUrl: url, isStreamable: true },
      );
    }
    return undefined;
  }

  static cleanCommentary(rawHtml?: string | null): string {
    if (!rawHtml || rawHtml.trim().length === 0) return '';
    return rawHtml
      .replace(PRISMA_HTML_LINK_REGEX, (_m, hrefRaw: string, labelRaw: string) => {
        const href = (hrefRaw ?? '').trim();
        const label = (labelRaw ?? '').replace(PRISMA_HTML_TAG_REGEX, '').trim();
        return label.length === 0 || label === href || href.includes(label)
          ? href
          : `${label} (${href})`;
      })
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p\s*>/gi, '\n\n')
      .replace(/<\/div\s*>/gi, '\n')
      .replace(/<li\s*>/gi, '• ')
      .replace(/<\/li\s*>/gi, '\n')
      .replace(PRISMA_HTML_TAG_REGEX, '')
      .replaceAll('&nbsp;', ' ')
      .replaceAll('&amp;', '&')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&quot;', '"')
      .replaceAll('&#39;', "'")
      .replaceAll('&apos;', "'")
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
}
