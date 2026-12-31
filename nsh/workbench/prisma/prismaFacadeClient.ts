/**
 * Typed NSH adapter client over `venire-ptilo-native::PtiloPrismaFacade` (`nshm`).
 *
 * Isolates Prisma external-site business logic behind the framework-agnostic
 * Rust core (`core/venire_source_core::prisma`) and `ptilo-engine` RPCs.
 * Contains zero `seedWorks` filtering, zero HTTP retry loops, and zero local
 * cache file I/O in TypeScript (`NSH-47` / ADR-0032).
 */

import { PtiloPrismaFacade } from "venire-ptilo-native";
import {
  canonicalBooruArtworkId,
  isExternalRatingR18,
  mapBooruPost,
  normalizeBooruSourceKey,
  type RawBooruPost,
} from "../src/ptiloBackendCodec";

export {
  canonicalBooruArtworkId,
  isExternalRatingR18,
  mapBooruPost,
  normalizeBooruSourceKey,
  type RawBooruPost,
};

export interface PrismaFacadeError {
  readonly code: string;
  readonly message: string;
}

export type PrismaFacadeEnvelope<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: PrismaFacadeError };

export interface PrismaSiteCatalogEntry {
  readonly id: string;
  readonly displayName: string;
  readonly dialect: string;
  readonly engineKey: string;
  readonly zeroBasedPagination: boolean;
  readonly requiresCredentials: boolean;
  readonly supportsNsfw: boolean;
  readonly rustEngineBacked: boolean;
  readonly migrationStatus: string;
}

export interface PrismaQueryInput {
  readonly sourceId: string;
  readonly displayName?: string;
  readonly dialect?: string;
  readonly baseUrl?: string;
  readonly customBaseUrl?: string;
  readonly query: string;
  readonly page?: number;
  readonly limit?: number;
  readonly sort?: string;
  readonly includeR18?: boolean;
  readonly allowNsfw?: boolean;
  readonly minScore?: number;
  readonly hideAi?: boolean;
  readonly creatorService?: string;
  readonly language?: string;
  readonly zeroBasedPagination?: boolean;
  readonly requiresCredentials?: boolean;
  readonly hasCredentials?: boolean;
  readonly userId?: string;
}

export interface TranslatedPrismaQuery {
  readonly sourceId: string;
  readonly dialect: string;
  readonly effectiveBaseUrl: string;
  readonly wireQuery: string;
  readonly requestPreview: string;
  readonly notes: readonly string[];
}

export interface PrismaPostItem {
  readonly id: string;
  readonly nativeId: string;
  readonly sourceId: string;
  readonly title: string;
  readonly translatedTitle?: string;
  readonly authorName: string;
  readonly translatedAuthorName?: string;
  readonly rating: string;
  readonly isR18?: boolean;
  readonly isAi: boolean;
  readonly score: number;
  readonly totalBookmarks?: number;
  readonly creatorService?: string;
  readonly tags: readonly string[];
  readonly previewUrl?: string;
  readonly sampleUrl?: string;
  readonly originalUrl?: string;
}

export interface PrismaPostFilter {
  readonly query?: string;
  readonly allowNsfw?: boolean;
  readonly hideAi?: boolean;
  readonly minScore?: number;
  readonly creatorService?: string;
  readonly sort?: string;
  readonly deduplicate?: boolean;
}

export interface PrismaCloudMediaLink {
  readonly service: string;
  readonly url: string;
  readonly title: string;
  readonly isFolder: boolean;
  readonly isStreamable: boolean;
  readonly directStreamUrl?: string;
}

export interface CloudLinkExtractResult {
  readonly links: readonly PrismaCloudMediaLink[];
  readonly detectedPassword?: string;
}

export interface PawchiveCreatorRecord {
  readonly id: string;
  readonly src?: string;
  readonly svc?: string;
  readonly n?: string;
  readonly dn?: string;
  readonly u?: string;
  readonly a?: string;
  readonly b?: string;
  readonly up?: number;
  readonly pc?: number;
}

export type PawchiveCreatorSortOrder =
  | "popularityDesc"
  | "popularity_desc"
  | "postsAsc"
  | "posts_asc"
  | "postsDesc"
  | "posts_desc"
  | "recentPosts"
  | "recent_posts"
  | "oldestPosts"
  | "oldest_posts"
  | "nameAsc"
  | "name_asc";

export interface PawchiveCreatorsCacheWriteResult {
  readonly ok: boolean;
  readonly path: string;
  readonly count: number;
  readonly bytes: number;
}

export interface PawchiveCreatorsCacheReadResult {
  readonly ok: boolean;
  readonly hit: boolean;
  readonly expired: boolean;
  readonly ageSecs?: number;
  readonly creators: readonly PawchiveCreatorRecord[];
}

export interface PawchivePostMappingResult {
  readonly id: string;
  readonly nativeId: string;
  readonly sourceId: string;
  readonly service: string;
  readonly artistId: string;
  readonly artistName: string;
  readonly title: string;
  readonly commentary: string;
  readonly primaryFileType: string;
  readonly previewUrl: string;
  readonly originalUrl: string;
  readonly attachmentCount: number;
  readonly cloudLinks: readonly PrismaCloudMediaLink[];
  readonly publishedAtMs?: number;
}

export interface CredentialSecurityAudit {
  readonly compliant: boolean;
  readonly violations: readonly string[];
  readonly redactedPreview: Record<string, unknown>;
  readonly auditedAtUnix: number;
}

function decodeEnvelope<T>(raw: string): PrismaFacadeEnvelope<T> {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed.ok === true && "data" in parsed) {
      return { ok: true, data: parsed.data as T };
    }
    const err = parsed.error as Record<string, unknown> | undefined;
    return {
      ok: false,
      error: {
        code: typeof err?.code === "string" ? err.code : "FACADE_ERROR",
        message:
          typeof err?.message === "string"
            ? err.message
            : "Unknown PtiloPrismaFacade error",
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: "INVALID_JSON",
        message: err instanceof Error ? err.message : String(err),
      },
    };
  }
}

export function normalizeSourceKeyViaRust(raw: string): PrismaFacadeEnvelope<{ sourceKey: string }> {
  return decodeEnvelope(PtiloPrismaFacade.normalizeSourceKey(raw));
}

export function canonicalArtworkIdViaRust(
  source: string,
  nativeId: string,
): PrismaFacadeEnvelope<{ sourceKey: string; canonicalId: string }> {
  return decodeEnvelope(PtiloPrismaFacade.canonicalArtworkId(source, nativeId));
}

export function getSiteCatalogViaRust(): PrismaFacadeEnvelope<{
  sites: readonly PrismaSiteCatalogEntry[];
}> {
  return decodeEnvelope(PtiloPrismaFacade.siteCatalog());
}

export function translateQueryViaRust(
  input: PrismaQueryInput,
): PrismaFacadeEnvelope<TranslatedPrismaQuery> {
  return decodeEnvelope(PtiloPrismaFacade.translateQuery(JSON.stringify(input)));
}

export function filterPostsViaRust(
  posts: readonly PrismaPostItem[],
  filter: PrismaPostFilter = {},
): PrismaFacadeEnvelope<{ count: number; items: readonly PrismaPostItem[] }> {
  return decodeEnvelope(
    PtiloPrismaFacade.filterPosts(JSON.stringify(posts), JSON.stringify(filter)),
  );
}

export function extractCloudLinksViaRust(input: {
  readonly content?: string;
  readonly source?: string;
  readonly embedUrl?: string;
  readonly embedTitle?: string;
}): PrismaFacadeEnvelope<CloudLinkExtractResult> {
  return decodeEnvelope(PtiloPrismaFacade.extractCloudLinks(JSON.stringify(input)));
}

export function cleanCommentaryViaRust(
  rawHtml: string,
): PrismaFacadeEnvelope<{ text: string }> {
  return decodeEnvelope(PtiloPrismaFacade.cleanCommentary(rawHtml));
}

export function mapPawchivePostViaRust(
  rawPost: Record<string, unknown>,
  creators: readonly PawchiveCreatorRecord[],
  baseUrl: string,
): PrismaFacadeEnvelope<PawchivePostMappingResult> {
  return decodeEnvelope(
    PtiloPrismaFacade.mapPawchivePost(
      JSON.stringify(rawPost),
      JSON.stringify(creators),
      baseUrl,
    ),
  );
}

export function sortPawchiveCreatorsViaRust(
  creators: readonly PawchiveCreatorRecord[],
  sortOrder: PawchiveCreatorSortOrder,
): PrismaFacadeEnvelope<{ count: number; creators: readonly PawchiveCreatorRecord[] }> {
  return decodeEnvelope(
    PtiloPrismaFacade.sortPawchiveCreators(JSON.stringify(creators), sortOrder),
  );
}

export function writeCreatorsCacheViaRust(
  cachePath: string,
  creators: readonly PawchiveCreatorRecord[],
): PrismaFacadeEnvelope<PawchiveCreatorsCacheWriteResult> {
  return decodeEnvelope(
    PtiloPrismaFacade.creatorsCacheWrite(cachePath, JSON.stringify(creators)),
  );
}

export function readCreatorsCacheViaRust(
  cachePath: string,
  maxAgeSecs = 0,
): PrismaFacadeEnvelope<PawchiveCreatorsCacheReadResult> {
  return decodeEnvelope(PtiloPrismaFacade.creatorsCacheRead(cachePath, maxAgeSecs));
}

export function auditCredentialsViaRust(
  payload: Record<string, unknown>,
  context: "settings" | "log" | "cache" | "kv" | "rpc_one_shot",
): PrismaFacadeEnvelope<CredentialSecurityAudit> {
  return decodeEnvelope(
    PtiloPrismaFacade.auditCredentials(JSON.stringify(payload), context),
  );
}

export async function getSourceCapabilitiesViaRust(): Promise<PrismaFacadeEnvelope<unknown>> {
  return decodeEnvelope(await PtiloPrismaFacade.sourceCapabilities());
}

export async function booruSearchViaRust(
  params: Record<string, unknown>,
): Promise<PrismaFacadeEnvelope<unknown>> {
  return decodeEnvelope(await PtiloPrismaFacade.booruSearch(JSON.stringify(params)));
}

export async function booruPopularViaRust(
  params: Record<string, unknown>,
): Promise<PrismaFacadeEnvelope<unknown>> {
  return decodeEnvelope(await PtiloPrismaFacade.booruPopular(JSON.stringify(params)));
}

export async function booruFanoutSearchViaRust(
  params: Record<string, unknown>,
): Promise<PrismaFacadeEnvelope<unknown>> {
  return decodeEnvelope(await PtiloPrismaFacade.booruFanoutSearch(JSON.stringify(params)));
}
