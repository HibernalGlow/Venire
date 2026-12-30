/**
 * Part 5 of 1:1 TypeScript port of `flutter/modules/module_prisma/lib/src/prisma_port/shim/`.
 * Covers: `cloud_media_link.dart`, `cloud_link_extractor.dart`, `post.dart`, `media_quality.dart`.
 * Re-exported in full from `./prisma_shims.ts`.
 */

// ---------------------------------------------------------------------------
// cloud_media_link.dart & cloud_link_extractor.dart
// ---------------------------------------------------------------------------

export enum CloudServiceType {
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

export class CloudMediaLink {
  readonly url: string;
  readonly service: CloudServiceType;
  readonly title: string;
  readonly directStreamUrl?: string;
  readonly isFolder: boolean;
  readonly isStreamable: boolean;
  readonly detectedPassword?: string;

  constructor(init: {
    url: string;
    service: CloudServiceType;
    title: string;
    directStreamUrl?: string;
    isFolder?: boolean;
    isStreamable?: boolean;
    detectedPassword?: string;
  }) {
    this.url = init.url;
    this.service = init.service;
    this.title = init.title;
    this.directStreamUrl = init.directStreamUrl;
    this.isFolder = init.isFolder ?? false;
    this.isStreamable = init.isStreamable ?? false;
    this.detectedPassword = init.detectedPassword;
  }

  get serviceName(): string {
    switch (this.service) {
      case CloudServiceType.googleDrive:
        return 'Google Drive';
      case CloudServiceType.mega:
        return 'MEGA';
      case CloudServiceType.dropbox:
        return 'Dropbox';
      case CloudServiceType.pixeldrain:
        return 'Pixeldrain';
      case CloudServiceType.catbox:
        return 'Catbox';
      case CloudServiceType.mediafire:
        return 'MediaFire';
      case CloudServiceType.bunkr:
        return 'Bunkr';
      case CloudServiceType.gofile:
        return 'GoFile';
      case CloudServiceType.terabox:
        return 'TeraBox';
      case CloudServiceType.genericVideo:
        return 'Direct Video';
      case CloudServiceType.other:
        return 'External Mirror';
    }
  }

  get brandColorHex(): number {
    switch (this.service) {
      case CloudServiceType.googleDrive:
        return 0xff4285f4;
      case CloudServiceType.mega:
        return 0xffd9272e;
      case CloudServiceType.dropbox:
        return 0xff0061ff;
      case CloudServiceType.pixeldrain:
        return 0xff00b4d8;
      case CloudServiceType.catbox:
        return 0xffff6f00;
      case CloudServiceType.mediafire:
        return 0xff1e88e5;
      case CloudServiceType.bunkr:
        return 0xff9c27b0;
      case CloudServiceType.gofile:
        return 0xff26a69a;
      case CloudServiceType.terabox:
        return 0xff29b6f6;
      case CloudServiceType.genericVideo:
        return 0xffe91e63;
      case CloudServiceType.other:
        return 0xff78909c;
    }
  }

  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = {
      url: this.url,
      service: this.service,
      title: this.title,
      isFolder: this.isFolder,
      isStreamable: this.isStreamable,
    };
    if (this.directStreamUrl !== undefined) out.directStreamUrl = this.directStreamUrl;
    if (this.detectedPassword !== undefined) out.detectedPassword = this.detectedPassword;
    return out;
  }

  static fromJson(json: Record<string, unknown>): CloudMediaLink {
    const raw = String(json.service ?? '');
    const service = (Object.values(CloudServiceType) as string[]).includes(raw)
      ? (raw as CloudServiceType)
      : CloudServiceType.other;
    return new CloudMediaLink({
      url: String(json.url ?? ''),
      service,
      title: String(json.title ?? ''),
      directStreamUrl: json.directStreamUrl != null ? String(json.directStreamUrl) : undefined,
      isFolder: json.isFolder === true,
      isStreamable: json.isStreamable === true,
      detectedPassword: json.detectedPassword != null ? String(json.detectedPassword) : undefined,
    });
  }

  encode(): string {
    return JSON.stringify(this.toJson());
  }

  static tryDecode(str: string): CloudMediaLink | null {
    try {
      const decoded = JSON.parse(str);
      if (decoded && typeof decoded === 'object' && !Array.isArray(decoded)) {
        return CloudMediaLink.fromJson(decoded as Record<string, unknown>);
      }
    } catch {
      // ignore
    }
    return null;
  }
}

export {
  PrismaCloudLinkExtractor as CloudLinkExtractor,
} from './prisma_pawchive_and_cloud';

// ---------------------------------------------------------------------------
// post.dart & media_quality.dart
// ---------------------------------------------------------------------------

export class Post {
  static readonly nonTagMetadataKeys: ReadonlySet<string> = new Set([
    'cloud_links',
    'description',
    'content',
    'links',
    'external_links',
    'is_detailed',
    'parent_id',
    'children',
    'pools',
    'page_count',
    'media_type',
    'has_notes',
    'fav_count',
    'comments_count',
    'duration',
    'duration_text',
    'video_variants',
    'uploader',
    'md5',
    'title',
    'type',
    'rus_title',
    'eng_title',
  ]);

  readonly id: string;
  readonly providerId: string;
  readonly providerName: string;
  readonly previewUrl: string;
  readonly sampleUrl: string;
  readonly fileUrl: string;
  readonly tags: string[];
  readonly rating: string;
  readonly width: number;
  readonly height: number;
  readonly source?: string;
  readonly createdAt: Date;
  readonly fileType: string;
  readonly score: number;
  readonly tagGroups: Record<string, string[]>;

  constructor(init: {
    id: string;
    providerId: string;
    providerName: string;
    previewUrl: string;
    sampleUrl: string;
    fileUrl: string;
    tags: string[];
    rating: string;
    width: number;
    height: number;
    source?: string;
    createdAt: Date;
    fileType: string;
    score: number;
    tagGroups?: Record<string, string[]>;
  }) {
    this.id = init.id;
    this.providerId = init.providerId;
    this.providerName = init.providerName;
    this.previewUrl = init.previewUrl;
    this.sampleUrl = init.sampleUrl;
    this.fileUrl = init.fileUrl;
    this.tags = init.tags;
    this.rating = init.rating;
    this.width = init.width;
    this.height = init.height;
    this.source = init.source;
    this.createdAt = init.createdAt;
    this.fileType = init.fileType;
    this.score = init.score;
    this.tagGroups = init.tagGroups ?? {};
  }

  get cacheKey(): string {
    return `${this.providerId}:${this.id}`;
  }

  get hasCategorizedTagGroups(): boolean {
    return Object.entries(this.tagGroups).some(
      ([k, v]) => !Post.nonTagMetadataKeys.has(k.toLowerCase()) && k !== 'general' && v.length > 0,
    );
  }

  get md5Hash(): string | null {
    const direct = this.tagGroups.md5?.[0];
    if (direct && direct.trim().length === 32) return direct.trim().toLowerCase();
    const re = /([a-fA-F0-9]{32})/;
    const fileMatch = re.exec(this.fileUrl);
    if (fileMatch) return fileMatch[1].toLowerCase();
    const sampleMatch = re.exec(this.sampleUrl);
    if (sampleMatch) return sampleMatch[1].toLowerCase();
    return null;
  }

  get contentDedupeKey(): string {
    const hash = this.md5Hash;
    return hash ? `md5:${hash}` : this.cacheKey;
  }

  get pageCount(): number {
    const explicit = this.tagGroups.page_count?.[0];
    if (explicit) {
      const parsed = Number.parseInt(explicit, 10);
      if (Number.isFinite(parsed) && parsed > 1) return parsed;
    }
    const children = this.tagGroups.children ?? [];
    return children.length > 0 ? children.length + 1 : 1;
  }

  get isMultiPage(): boolean {
    return this.pageCount > 1;
  }

  get isUgoira(): boolean {
    return (
      this.fileType.toLowerCase() === 'ugoira' ||
      (this.tagGroups.media_type?.includes('ugoira') ?? false)
    );
  }

  get title(): string | null {
    return this.tagGroups.title?.[0] ?? this.tagGroups.copyright?.[0] ?? null;
  }

  toJson(): Record<string, unknown> {
    return {
      id: this.id,
      providerId: this.providerId,
      providerName: this.providerName,
      previewUrl: this.previewUrl,
      sampleUrl: this.sampleUrl,
      fileUrl: this.fileUrl,
      tags: this.tags,
      rating: this.rating,
      width: this.width,
      height: this.height,
      source: this.source ?? null,
      createdAt: this.createdAt.toISOString(),
      fileType: this.fileType,
      score: this.score,
      tagGroups: this.tagGroups,
    };
  }

  static fromJson(json: Record<string, unknown>): Post {
    const tagGroups: Record<string, string[]> = {};
    if (json.tagGroups && typeof json.tagGroups === 'object') {
      for (const [k, v] of Object.entries(json.tagGroups as Record<string, unknown>)) {
        tagGroups[k] = Array.isArray(v) ? v.map(String) : [];
      }
    }
    const parsedDate = new Date(String(json.createdAt ?? ''));
    return new Post({
      id: String(json.id),
      providerId: String(json.providerId),
      providerName: String(json.providerName),
      previewUrl: typeof json.previewUrl === 'string' ? json.previewUrl : '',
      sampleUrl: typeof json.sampleUrl === 'string' ? json.sampleUrl : '',
      fileUrl: typeof json.fileUrl === 'string' ? json.fileUrl : '',
      tags: Array.isArray(json.tags) ? json.tags.map(String) : [],
      rating: typeof json.rating === 'string' ? json.rating : 'unknown',
      width: typeof json.width === 'number' ? Math.trunc(json.width) : 0,
      height: typeof json.height === 'number' ? Math.trunc(json.height) : 0,
      source: typeof json.source === 'string' ? json.source : undefined,
      createdAt: Number.isNaN(parsedDate.getTime()) ? new Date(0) : parsedDate,
      fileType: typeof json.fileType === 'string' ? json.fileType : 'unknown',
      score: typeof json.score === 'number' ? Math.trunc(json.score) : 0,
      tagGroups,
    });
  }
}

export class PostNavigationContext {
  readonly currentPost: Post;
  readonly posts: Post[];
  readonly fromFeed: boolean;

  constructor(init: { currentPost: Post; posts: Post[]; fromFeed?: boolean }) {
    this.currentPost = init.currentPost;
    this.posts = init.posts;
    this.fromFeed = init.fromFeed ?? false;
  }
}

export enum MediaQualityMode {
  auto = 'auto',
  dataSaver = 'dataSaver',
  highQuality = 'highQuality',
  original = 'original',
}

export function mediaQualityModeFromName(value: string): MediaQualityMode {
  return (Object.values(MediaQualityMode) as string[]).includes(value)
    ? (value as MediaQualityMode)
    : MediaQualityMode.auto;
}

export function mediaQualityModeLabel(mode: MediaQualityMode): string {
  switch (mode) {
    case MediaQualityMode.auto:
      return 'Auto';
    case MediaQualityMode.dataSaver:
      return 'Data saver';
    case MediaQualityMode.highQuality:
      return 'High quality';
    case MediaQualityMode.original:
      return 'Original';
  }
}

const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.mkv', '.avi', '.flv', '.wmv', '.m4v', '.ts', '.m3u8']);
const AUDIO_EXTS = new Set(['.mp3', '.m4a', '.wav', '.ogg', '.flac', '.aac', '.opus', '.wma']);

function extractExt(url: string): string {
  if (!url) return '';
  const clean = url.split('?')[0].split('#')[0];
  const dot = clean.lastIndexOf('.');
  if (dot !== -1 && dot < clean.length - 1) {
    const ext = clean.slice(dot).toLowerCase();
    if (ext.length <= 6) return ext;
  }
  return '';
}

function compactUrls(urls: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of urls) {
    const u = raw.trim();
    if (u && !seen.has(u)) {
      seen.add(u);
      out.push(u);
    }
  }
  return out;
}

export class MediaUrlSelector {
  static looksLikeVideoUrl(url: string): boolean {
    return VIDEO_EXTS.has(extractExt(url));
  }

  static isVideo(post: Post): boolean {
    const t = post.fileType.toLowerCase().trim();
    if (t === 'video' || t === 'mp4' || t === 'webm') return true;
    if (['audio', 'photo', 'archive', 'gif', 'text', 'link'].includes(t)) return false;
    const fExt = extractExt(post.fileUrl);
    if (VIDEO_EXTS.has(fExt)) return true;
    if (AUDIO_EXTS.has(fExt)) return false;
    return VIDEO_EXTS.has(extractExt(post.sampleUrl));
  }

  static isAudio(post: Post): boolean {
    const t = post.fileType.toLowerCase().trim();
    if (t === 'audio') return true;
    if (['video', 'photo', 'archive', 'gif'].includes(t)) return false;
    const fExt = extractExt(post.fileUrl);
    if (AUDIO_EXTS.has(fExt)) return true;
    if (VIDEO_EXTS.has(fExt)) return false;
    return AUDIO_EXTS.has(extractExt(post.sampleUrl));
  }

  static isGif(post: Post): boolean {
    if (post.fileType.toLowerCase().trim() === 'gif') return true;
    return (
      extractExt(post.fileUrl) === '.gif' ||
      extractExt(post.sampleUrl) === '.gif' ||
      extractExt(post.previewUrl) === '.gif' ||
      post.tags.includes('animated_gif') ||
      post.tags.includes('gif')
    );
  }

  static feed(post: Post, mode = MediaQualityMode.auto, mobile = false): string[] {
    if (post.providerId === 'realbooru') {
      if (MediaUrlSelector.isVideo(post)) return compactUrls([post.previewUrl]);
      return mode === MediaQualityMode.original || mode === MediaQualityMode.highQuality
        ? compactUrls([post.sampleUrl, post.previewUrl])
        : compactUrls([post.previewUrl, post.sampleUrl]);
    }
    if (post.providerId === 'paheal' && !MediaUrlSelector.isVideo(post)) {
      return compactUrls([post.sampleUrl, post.fileUrl, post.previewUrl]);
    }
    if (MediaUrlSelector.isGif(post)) {
      return mode === MediaQualityMode.dataSaver
        ? compactUrls([post.sampleUrl, post.previewUrl, post.fileUrl])
        : compactUrls([post.fileUrl, post.sampleUrl, post.previewUrl]);
    }
    if (mode === MediaQualityMode.dataSaver) return compactUrls([post.previewUrl, post.sampleUrl]);
    if (mode === MediaQualityMode.highQuality) return compactUrls([post.sampleUrl, post.previewUrl]);
    if (mode === MediaQualityMode.original) return compactUrls([post.fileUrl, post.sampleUrl, post.previewUrl]);
    return mobile ? compactUrls([post.previewUrl, post.sampleUrl]) : compactUrls([post.sampleUrl, post.previewUrl]);
  }

  static preview(post: Post): string[] {
    if (post.fileType === 'text' || post.fileType === 'link') return [];
    if (MediaUrlSelector.isVideo(post)) {
      return compactUrls([
        !MediaUrlSelector.looksLikeVideoUrl(post.previewUrl) ? post.previewUrl : '',
        !MediaUrlSelector.looksLikeVideoUrl(post.sampleUrl) ? post.sampleUrl : '',
        !MediaUrlSelector.looksLikeVideoUrl(post.fileUrl) ? post.fileUrl : '',
        post.previewUrl,
      ]);
    }
    return compactUrls([post.sampleUrl, post.previewUrl, post.fileUrl]);
  }

  static details(post: Post, mode = MediaQualityMode.auto): string[] {
    if (post.fileType === 'text' || post.fileType === 'link') return [];
    if (MediaUrlSelector.isVideo(post)) return compactUrls([post.fileUrl, post.sampleUrl, post.previewUrl]);
    if (mode === MediaQualityMode.dataSaver) return compactUrls([post.sampleUrl, post.previewUrl, post.fileUrl]);
    if (mode === MediaQualityMode.auto && !MediaUrlSelector.isGif(post)) {
      return compactUrls([post.sampleUrl, post.fileUrl, post.previewUrl]);
    }
    return compactUrls([post.fileUrl, post.sampleUrl, post.previewUrl]);
  }

  static download(post: Post): string | null {
    return compactUrls([post.fileUrl, post.sampleUrl, post.previewUrl])[0] ?? null;
  }

  static video(post: Post): string[] {
    return compactUrls([
      MediaUrlSelector.looksLikeVideoUrl(post.fileUrl) ? post.fileUrl : '',
      MediaUrlSelector.looksLikeVideoUrl(post.sampleUrl) ? post.sampleUrl : '',
      MediaUrlSelector.looksLikeVideoUrl(post.previewUrl) ? post.previewUrl : '',
    ]);
  }

  static audio(post: Post): string[] {
    return compactUrls([
      AUDIO_EXTS.has(extractExt(post.fileUrl)) ? post.fileUrl : '',
      AUDIO_EXTS.has(extractExt(post.sampleUrl)) ? post.sampleUrl : '',
      AUDIO_EXTS.has(extractExt(post.previewUrl)) ? post.previewUrl : '',
    ]);
  }
}
