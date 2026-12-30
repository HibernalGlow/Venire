/**
 * Internal lightweight JSON mappers for `PawchiveSourceAdapter`
 * (aligned with `pawchive_post_mapper.dart`).
 */

import {
  ContentSourceCategory,
  CreatorPostAttachment,
  MediaWork,
  MediaWorkKind,
  SourceCreatorProfile,
  SourceWorkComment,
} from '../venire_source_contracts/source_models';
import {
  PawchiveEndpoints,
  PawchiveMediaClassifier,
} from './prisma_pawchive_and_cloud';

// Internal lightweight mapper helpers (aligned with pawchive_post_mapper.dart)
// =============================================================================

export function extractPostItems(decoded: unknown): readonly unknown[] {
  if (Array.isArray(decoded)) return decoded;
  if (decoded && typeof decoded === 'object') {
    const map = decoded as Record<string, unknown>;
    if (Array.isArray(map.posts)) return map.posts;
    if (Array.isArray(map.results)) return map.results;
    if (Array.isArray(map.items)) return map.items;
  }
  return [];
}

function asFileList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) {
    return raw.filter((v): v is Record<string, unknown> => Boolean(v) && typeof v === 'object');
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (obj.path != null && String(obj.path).length > 0) return [obj];
  }
  return [];
}

export function mapPostToMediaWork(
  json: Record<string, unknown>,
  opts: {
    readonly sourceId: string;
    readonly sourceDisplayName: string;
    readonly service: string;
    readonly artistId: string;
    readonly artistNameOverride?: string;
    readonly baseUrl: string;
    readonly cachedCreators: readonly SourceCreatorProfile[] | null;
  },
): MediaWork | null {
  const postId = String(json.id ?? json.post_id ?? '').trim();
  if (postId.length === 0) return null;

  const service = (opts.service || String(json.service ?? 'fanbox')).trim();
  const artistId = (opts.artistId || String(json.user ?? '')).trim();
  const creatorMatch = opts.cachedCreators?.find(
    (c) => c.service.toLowerCase() === service.toLowerCase() && c.id.toLowerCase() === artistId.toLowerCase(),
  );
  const artistName = opts.artistNameOverride?.trim() || creatorMatch?.displayName || artistId || 'Unknown';
  const title = String(json.title ?? '').trim() || postId;
  const content = String(json.content ?? json.substring ?? '');
  const publishedAt = PawchiveMediaClassifier.parseDate(json.published ?? json.added ?? json.edited);
  const files = [...asFileList(json.file), ...asFileList(json.attachments)];

  const attachments: CreatorPostAttachment[] = [];
  const pageUrls: string[] = [];
  let previewUrl = '';
  let originalUrl = '';
  let primaryFileType = '';

  for (const f of files) {
    const path = String(f.path ?? '').trim();
    if (path.length === 0) continue;
    const fileName = String(f.name ?? path.split('/').pop() ?? '').trim();
    const server = String(f.server ?? '').trim();
    const kind = PawchiveMediaClassifier.classifyFileTypeFor(path, fileName);
    const dlUrl = PawchiveEndpoints.fileDownloadUrl(path, fileName, server);
    const thumb = PawchiveMediaClassifier.isPhotoOrGif(path, fileName)
      ? PawchiveEndpoints.thumbnailUrl(path)
      : '';
    attachments.push(
      new CreatorPostAttachment({
        name: fileName || postId,
        url: dlUrl,
        kind,
        previewUrl: thumb,
      }),
    );
    if (kind === 'photo' || kind === 'gif') {
      pageUrls.push(dlUrl);
      if (!previewUrl && thumb) previewUrl = thumb;
    }
    if (!originalUrl) originalUrl = dlUrl;
    if (!primaryFileType) primaryFileType = kind;
  }

  const hasVideo = attachments.some((a) => a.kind === 'video' || a.kind === 'audio');
  const kind = hasVideo && pageUrls.length === 0
    ? MediaWorkKind.audioVideo
    : pageUrls.length > 1
      ? MediaWorkKind.imageGallery
      : pageUrls.length === 1
        ? MediaWorkKind.singleImage
        : MediaWorkKind.novel;

  const rawTags = Array.isArray(json.tags)
    ? json.tags.map((t) => String(t).trim()).filter((t) => t.length > 0)
    : [];

  return new MediaWork({
    id: `${service}:${artistId}:${postId}`,
    sourceId: opts.sourceId,
    sourceDisplayName: opts.sourceDisplayName,
    category: ContentSourceCategory.creatorArchive,
    kind,
    title,
    artistId,
    artistName,
    artistAvatarUrl: PawchiveEndpoints.creatorAvatarUrl(service, artistId, opts.baseUrl),
    tags: rawTags,
    pageCount: Math.max(1, pageUrls.length),
    previewUrl: previewUrl || (kind === MediaWorkKind.singleImage ? originalUrl : ''),
    sampleUrl: previewUrl || originalUrl,
    originalUrl,
    pageUrls,
    description: content,
    sourceUrl: PawchiveEndpoints.postSourceUrl(service, artistId, postId, opts.baseUrl),
    publishedAt,
    primaryFileType: primaryFileType || 'unknown',
    creatorService: PawchiveMediaClassifier.parseService(service),
    attachments,
  });
}

export function parseComments(
  decoded: unknown,
  postId: string,
  sourceId: string,
): SourceWorkComment[] {
  if (!Array.isArray(decoded)) return [];
  const out: SourceWorkComment[] = [];
  for (const raw of decoded) {
    if (!raw || typeof raw !== 'object') continue;
    const m = raw as Record<string, unknown>;
    const body = String(m.content ?? m.body ?? '').trim();
    if (body.length === 0) continue;
    out.push(
      new SourceWorkComment({
        id: String(m.id ?? out.length),
        workId: postId,
        sourceId,
        authorName: String(m.commenter_name ?? m.commenter ?? 'Anonymous'),
        body,
        publishedAt: PawchiveMediaClassifier.parseDate(m.published ?? m.added),
      }),
    );
  }
  return out;
}

export function parseCreators(
  decoded: unknown,
  sourceId: string,
  baseUrl: string,
): SourceCreatorProfile[] {
  if (!Array.isArray(decoded)) return [];
  const out: SourceCreatorProfile[] = [];
  for (const raw of decoded) {
    if (!raw || typeof raw !== 'object') continue;
    const m = raw as Record<string, unknown>;
    const id = String(m.id ?? '').trim();
    const service = String(m.service ?? '').trim();
    if (id.length === 0 || service.length === 0) continue;
    const name = String(m.name ?? id).trim();
    const favorited = typeof m.favorited === 'number' ? Math.trunc(m.favorited) : undefined;
    out.push(
      new SourceCreatorProfile({
        id,
        sourceId,
        service,
        name,
        displayName: name,
        url: PawchiveEndpoints.creatorProfileUrl(service, id, baseUrl),
        avatarUrl: PawchiveEndpoints.creatorAvatarUrl(service, id, baseUrl),
        bannerUrl: PawchiveEndpoints.creatorBannerUrl(service, id, baseUrl),
        updatedAt: PawchiveMediaClassifier.parseDate(m.updated),
        postCount: favorited,
      }),
    );
  }
  return out;
}

export function rankCreators(
  creators: readonly SourceCreatorProfile[],
  queryLower: string,
): SourceCreatorProfile[] {
  const copy = [...creators];
  copy.sort((a, b) => {
    if (queryLower.length > 0) {
      const aExact = a.displayName.toLowerCase() === queryLower || a.id.toLowerCase() === queryLower ? 1 : 0;
      const bExact = b.displayName.toLowerCase() === queryLower || b.id.toLowerCase() === queryLower ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;
      const aPrefix = a.displayName.toLowerCase().startsWith(queryLower) ? 1 : 0;
      const bPrefix = b.displayName.toLowerCase().startsWith(queryLower) ? 1 : 0;
      if (aPrefix !== bPrefix) return bPrefix - aPrefix;
    }
    return (b.postCount ?? 0) - (a.postCount ?? 0);
  });
  return copy;
}

// =============================================================================
