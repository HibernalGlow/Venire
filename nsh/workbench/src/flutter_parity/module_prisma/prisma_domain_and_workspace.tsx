/**
 * 1:1 Flutter -> NSH parity port for `flutter/modules/module_prisma/lib/src/`:
 * - `prisma_port/artists/domain/pawchive_accounts_store.dart`
 * - `prisma_port/artists/domain/pawchive_sync_service.dart`
 * - `prisma_query_dialect.dart`
 * - `prisma_site_adapter.dart`
 * - `prisma_site_catalog.dart`
 * - `prisma_workspace_view.dart`
 */
import { Scroll, Text, View, computed, signal, type JSX, type ViewStyle } from "nsh";
import { Button, Card, Chip, IconButton, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  type CapabilityDispatcher, CapabilityResult, ModuleCapability, ModuleDescriptor,
  OpenMediaRequest, SearchQueryRequest, type VenireModule,
} from "../venire_contracts";
import {
  CapabilitySupport, type ContentSource, ContentSourceCategory, ContentSourceDescriptor,
  ContentSourceRegistry, CreatorArchiveService, CreatorArchiveServiceLabels,
  CreatorPostAttachment, MediaChapterSummary, MediaWork, MediaWorkKind, MediaWorkKindLabels,
  ProviderCapabilities, SourceSearchQuery, SourceSearchResult, SourceSiteCredentials,
  TranslatedSiteQuery,
} from "../venire_source_contracts/source_models_and_registry";
import { PawchiveAccount, PawchiveEndpoints } from "./prisma_models";
const host = (scheme: string, parts: readonly string[]): string => `${scheme}://${parts.join(".")}`;
const trimSlash = (url: string): string => (url.endsWith("/") ? url.slice(0, -1) : url);
const argbToCss = (argb: number): string => `#${(argb & 0xffffff).toString(16).padStart(6, "0")}`;
const isVideoUrl = (url: string): boolean => /\.(mp4|webm|mov|m4v|mkv)(\?|#|$)/i.test(url);
const decodeBase64Url = (input: string): string => {
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  return typeof atob === "function" ? atob(b64 + (b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4)))) : "";
};
const parseDate = (v: unknown): Date | undefined => {
  if (v == null) return undefined;
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? undefined : d;
};
// 1. pawchive_accounts_store.dart
export interface PawchiveCredentialStore {
  read(key: string): Promise<Record<string, string>>;
  write(key: string, secrets: Record<string, string>): Promise<boolean>;
  delete(key: string): Promise<void>; }
export interface PawchiveFavoriteArtistItem {
  readonly id: string; readonly service: string; readonly providerId: string; readonly name: string;
  readonly avatarUrl?: string; readonly bannerUrl?: string; readonly postCount?: number;
  readonly updatedAt?: Date; readonly key: string;
  toJson(): Record<string, unknown>; }
export function createFavoriteArtistItem(raw: {
  readonly id: string; readonly service: string; readonly providerId?: string; readonly name: string;
  readonly avatarUrl?: string; readonly bannerUrl?: string; readonly postCount?: number; readonly updatedAt?: Date;
}): PawchiveFavoriteArtistItem {
  const providerId = raw.providerId ?? "pawchive";
  return {
    ...raw, providerId, key: `${providerId}:${raw.service}:${raw.id}`.toLowerCase(),
    toJson: () => ({ id: raw.id, service: raw.service, providerId, name: raw.name, avatarUrl: raw.avatarUrl, bannerUrl: raw.bannerUrl, postCount: raw.postCount, updatedAt: raw.updatedAt?.toISOString() ?? null }),
  }; }
function parseFavoriteArtist(rawJson: string): PawchiveFavoriteArtistItem | null {
  try {
    const o = JSON.parse(rawJson) as Record<string, unknown>;
    const id = String(o.id ?? ""), service = String(o.service ?? "");
    if (!id || !service) return null;
    return createFavoriteArtistItem({
      id, service, providerId: String(o.providerId ?? "pawchive"), name: String(o.name ?? id),
      avatarUrl: o.avatarUrl != null ? String(o.avatarUrl) : undefined,
      bannerUrl: o.bannerUrl != null ? String(o.bannerUrl) : undefined,
      postCount: typeof o.postCount === "number" ? o.postCount : undefined,
      updatedAt: parseDate(o.updatedAt),
    });
  } catch { return null; } }
export interface PawchiveAppSettings {
  readonly pawchiveAccounts: readonly string[];
  readonly parsedPawchiveAccounts: readonly PawchiveAccount[];
  readonly favoriteArtists: readonly string[];
  readonly pawchiveBidirectionalSync: boolean;
  copyWith(patch: { readonly pawchiveAccounts?: readonly string[]; readonly favoriteArtists?: readonly string[]; readonly pawchiveBidirectionalSync?: boolean }): PawchiveAppSettings; }
export type PawchiveSettingsResult = { readonly ok: true; readonly data: PawchiveAppSettings } | { readonly ok: false; readonly error: string };
export interface PawchiveSettingsService {
  getSettings(): Promise<PawchiveSettingsResult>;
  updateSettings(next: PawchiveAppSettings): Promise<void>; }
const memoryKeychain = new Map<string, Record<string, string>>();
export class InMemoryPawchiveCredentialStore implements PawchiveCredentialStore {
  async read(key: string): Promise<Record<string, string>> { return { ...(memoryKeychain.get(key) ?? {}) }; }
  async write(key: string, secrets: Record<string, string>): Promise<boolean> { memoryKeychain.set(key, { ...secrets }); return true; }
  async delete(key: string): Promise<void> { memoryKeychain.delete(key); } }
/** Persists Pawchive session cookies in OS keychain; settings store cookie-less records. */
export class PawchiveAccountsStore {
  private static readonly _keyPrefix = "prisma.pawchive.";
  private readonly _settingsService: PawchiveSettingsService;
  private readonly _credentials: PawchiveCredentialStore;
  constructor(settingsService: PawchiveSettingsService, credentialStore?: PawchiveCredentialStore) {
    this._settingsService = settingsService;
    this._credentials = credentialStore ?? new InMemoryPawchiveCredentialStore(); }
  static serialize(accounts: readonly PawchiveAccount[]): string[] {
    return accounts.map((a) => JSON.stringify(a.copyWith({ sessionCookie: "" }).toJson())); }
  async resolveCookie(account: PawchiveAccount): Promise<PawchiveAccount> {
    const key = `${PawchiveAccountsStore._keyPrefix}${account.id}`;
    const secrets = await this._credentials.read(key);
    let cookie = secrets.session ?? "";
    if (!cookie && account.sessionCookie) {
      cookie = account.sessionCookie;
      if (await this._credentials.write(key, { session: cookie })) void this._rewriteStripped(account.id); }
    return account.copyWith({ sessionCookie: cookie }); }
  async load(settings: PawchiveAppSettings): Promise<PawchiveAccount[]> {
    const result: PawchiveAccount[] = [];
    for (const account of settings.parsedPawchiveAccounts) result.push(await this.resolveCookie(account));
    return result; }
  async persist(settings: PawchiveAppSettings, accounts: readonly PawchiveAccount[]): Promise<PawchiveAppSettings> {
    const keepIds = new Set<string>(), records: string[] = [];
    for (const account of accounts) {
      keepIds.add(account.id);
      let record = account;
      if (account.sessionCookie && await this._credentials.write(`${PawchiveAccountsStore._keyPrefix}${account.id}`, { session: account.sessionCookie })) {
        record = account.copyWith({ sessionCookie: "" }); }
      records.push(JSON.stringify(record.toJson())); }
    for (const existing of settings.parsedPawchiveAccounts) {
      if (!keepIds.has(existing.id)) await this._credentials.delete(`${PawchiveAccountsStore._keyPrefix}${existing.id}`); }
    return settings.copyWith({ pawchiveAccounts: records }); }
  private async _rewriteStripped(accountId: string): Promise<void> {
    try {
      const res = await this._settingsService.getSettings();
      if (!res.ok) return;
      const s = res.data;
      if (!s.parsedPawchiveAccounts.some((a) => a.id === accountId && a.sessionCookie.length > 0)) return;
      await this._settingsService.updateSettings(s.copyWith({ pawchiveAccounts: PawchiveAccountsStore.serialize(s.parsedPawchiveAccounts.map((a) => (a.id === accountId ? a.copyWith({ sessionCookie: "" }) : a))) }));
    } catch { /* best-effort legacy migration */ } } }
// 2. pawchive_sync_service.dart
export class PawchiveSyncResult {
  readonly updatedSettings: PawchiveAppSettings; readonly newlyAddedToLocal: number;
  readonly totalSyncedCount: number; readonly pushedToRemoteCount: number; readonly errorMessage?: string;
  constructor(init: { readonly updatedSettings: PawchiveAppSettings; readonly newlyAddedToLocal: number; readonly totalSyncedCount: number; readonly pushedToRemoteCount?: number; readonly errorMessage?: string }) {
    this.updatedSettings = init.updatedSettings; this.newlyAddedToLocal = init.newlyAddedToLocal;
    this.totalSyncedCount = init.totalSyncedCount; this.pushedToRemoteCount = init.pushedToRemoteCount ?? 0;
    this.errorMessage = init.errorMessage; }
  get isSuccess(): boolean { return this.errorMessage === undefined; } }
export class PawchivePushResult {
  readonly pushedCount: number; readonly totalRemoteCount: number; readonly totalLocalCandidates: number;
  readonly updatedSettings?: PawchiveAppSettings; readonly errorMessage?: string;
  constructor(init: { readonly pushedCount: number; readonly totalRemoteCount: number; readonly totalLocalCandidates: number; readonly updatedSettings?: PawchiveAppSettings; readonly errorMessage?: string }) {
    this.pushedCount = init.pushedCount; this.totalRemoteCount = init.totalRemoteCount;
    this.totalLocalCandidates = init.totalLocalCandidates; this.updatedSettings = init.updatedSettings;
    this.errorMessage = init.errorMessage; }
  get isSuccess(): boolean { return this.errorMessage === undefined; } }
export type PawchiveFetchFn = (url: string, init?: RequestInit) => Promise<Response>;
const DEFAULT_PAWCHIVE_BASE = host("https", ["pawchive", "pw"]);
const DEFAULT_USER_AGENT = "Mozilla/5.0 (Venire/NSH)";
export class PawchiveSyncService {
  private readonly _fetch: PawchiveFetchFn;
  private readonly _accountsStore?: PawchiveAccountsStore;
  constructor(init: { readonly fetchFn?: PawchiveFetchFn; readonly accountsStore?: PawchiveAccountsStore } = {}) {
    this._fetch = init.fetchFn ?? ((url, req) => fetch(url, req));
    this._accountsStore = init.accountsStore; }
  private async _withCookie(account: PawchiveAccount): Promise<PawchiveAccount> {
    return this._accountsStore ? this._accountsStore.resolveCookie(account) : account; }
  static _normalizeCookie(rawCookie: string): string {
    let c = rawCookie.trim();
    if (c.startsWith("session=")) c = c.slice("session=".length);
    const semi = c.indexOf(";");
    return (semi !== -1 ? c.slice(0, semi) : c).trim(); }
  private async _pushMissing(account: PawchiveAccount, rawFavorites: readonly string[], remoteArtists: readonly PawchiveFavoriteArtistItem[]): Promise<{ pushed: number; candidates: number }> {
    const remotePairs = new Set(remoteArtists.map((a) => `${a.service}:${a.id}`.toLowerCase()));
    let pushed = 0, candidates = 0;
    for (const raw of rawFavorites) {
      const parsed = parseFavoriteArtist(raw);
      if (!parsed) continue;
      candidates += 1;
      const pair = `${parsed.service}:${parsed.id}`.toLowerCase();
      if (!remotePairs.has(pair) && await this.toggleRemoteFavorite({ account, service: parsed.service, artistId: parsed.id, isFavorite: true })) {
        pushed += 1; remotePairs.add(pair); } }
    return { pushed, candidates }; }
  async loginWithCredentials(params: { readonly username: string; readonly password: string; readonly baseUrl?: string }): Promise<PawchiveAccount> {
    const cleanUser = params.username.trim(), cleanPass = params.password.trim();
    if (!cleanUser || !cleanPass) throw new Error("Username and password cannot be empty");
    const base = trimSlash(params.baseUrl ?? DEFAULT_PAWCHIVE_BASE);
    const res = await this._fetch(`${base}/account/login`, {
      method: "POST", redirect: "manual",
      body: new URLSearchParams({ username: cleanUser, password: cleanPass, location: "/artists" }).toString(),
      headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": DEFAULT_USER_AGENT, Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" },
    });
    const loc = res.headers.get("location") ?? "";
    const sessionValue = /session=([^;]+)/.exec(res.headers.get("set-cookie") ?? "")?.[1] ?? "";
    if (!sessionValue) throw new Error("Could not retrieve session. Please check your credentials.");
    const payload = decodeBase64Url(sessionValue.split(".")[0] ?? sessionValue);
    if (loc.includes("/login") || payload.includes("is incorrect") || payload.includes("_flashes")) throw new Error("Invalid username or password");
    const remoteArtists = await this.fetchRemoteFavoriteArtists({ baseUrl: base, sessionCookie: sessionValue });
    const now = new Date();
    return new PawchiveAccount({ id: cleanUser.toLowerCase(), username: cleanUser, sessionCookie: sessionValue, baseUrl: base, createdAt: now, lastSyncedAt: now, isActive: true, syncedArtistsCount: remoteArtists.length }); }
  async loginWithSession(params: { readonly sessionCookie: string; readonly username: string; readonly baseUrl?: string }): Promise<PawchiveAccount> {
    const cleanUser = params.username.trim() || "Pawchive User";
    const cleanCookie = PawchiveSyncService._normalizeCookie(params.sessionCookie);
    if (!cleanCookie) throw new Error("Session cookie cannot be empty");
    const base = trimSlash(params.baseUrl ?? DEFAULT_PAWCHIVE_BASE);
    const remoteArtists = await this.fetchRemoteFavoriteArtists({ baseUrl: base, sessionCookie: cleanCookie });
    const now = new Date();
    return new PawchiveAccount({ id: cleanUser.toLowerCase(), username: cleanUser, sessionCookie: cleanCookie, baseUrl: base, createdAt: now, lastSyncedAt: now, isActive: true, syncedArtistsCount: remoteArtists.length }); }
  async fetchRemoteFavoriteArtists(params: { readonly baseUrl: string; readonly sessionCookie: string }): Promise<PawchiveFavoriteArtistItem[]> {
    const cleanCookie = PawchiveSyncService._normalizeCookie(params.sessionCookie), base = trimSlash(params.baseUrl);
    const res = await this._fetch(`${base}/api/v1/account/favorites?type=artist`, { method: "GET", headers: { Cookie: `session=${cleanCookie}`, Accept: "application/json", "User-Agent": DEFAULT_USER_AGENT } });
    if (res.status === 401 || res.status === 403) throw new Error("Session expired or invalid");
    if (res.status !== 200) throw new Error(`Pawchive server error (HTTP ${res.status})`);
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data)) return [];
    const list: PawchiveFavoriteArtistItem[] = [];
    for (const raw of data) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      const id = String(item.id ?? ""), service = String(item.service ?? "");
      if (!id || !service) continue;
      const cRaw = item.favorited ?? item.count;
      const postCount = typeof cRaw === "number" ? Math.trunc(cRaw) : Number.parseInt(String(cRaw ?? ""), 10);
      list.push(createFavoriteArtistItem({
        id, service, providerId: "pawchive", name: String(item.name ?? id),
        avatarUrl: PawchiveEndpoints.creatorAvatarUrl(service, id, base),
        bannerUrl: PawchiveEndpoints.creatorBannerUrl(service, id, base),
        postCount: Number.isNaN(postCount) ? undefined : postCount, updatedAt: parseDate(item.updated ?? item.updated_at),
      })); }
    return list; }
  async syncAccountFavorites(params: { readonly account: PawchiveAccount; readonly settings: PawchiveAppSettings; readonly pushLocalPawchiveArtists?: boolean }): Promise<PawchiveSyncResult> {
    const account = await this._withCookie(params.account);
    if (!account.sessionCookie) return new PawchiveSyncResult({ updatedSettings: params.settings, newlyAddedToLocal: 0, totalSyncedCount: 0, errorMessage: "Session expired — re-login required" });
    try {
      const remote = await this.fetchRemoteFavoriteArtists({ baseUrl: account.baseUrl, sessionCookie: account.sessionCookie });
      const currentFavorites = [...params.settings.favoriteArtists];
      const existingKeys = new Set<string>(), existingPairs = new Set<string>();
      for (const raw of currentFavorites) {
        const p = parseFavoriteArtist(raw);
        if (p) { existingKeys.add(p.key); existingPairs.add(`${p.service}:${p.id}`.toLowerCase()); } }
      let addedCount = 0;
      for (const artist of remote) {
        const pair = `${artist.service}:${artist.id}`.toLowerCase();
        if (!existingKeys.has(artist.key) && !existingPairs.has(pair)) {
          currentFavorites.unshift(JSON.stringify(artist.toJson())); existingKeys.add(artist.key); existingPairs.add(pair); addedCount += 1; } }
      const pushed = (params.pushLocalPawchiveArtists ?? params.settings.pawchiveBidirectionalSync) ? (await this._pushMissing(account, currentFavorites, remote)).pushed : 0;
      const updated = account.copyWith({ lastSyncedAt: new Date(), syncedArtistsCount: remote.length + pushed });
      const nextAccounts = params.settings.parsedPawchiveAccounts.map((a) => (a.id === updated.id ? updated : a));
      return new PawchiveSyncResult({
        updatedSettings: params.settings.copyWith({ favoriteArtists: currentFavorites, pawchiveAccounts: PawchiveAccountsStore.serialize(nextAccounts) }),
        newlyAddedToLocal: addedCount, pushedToRemoteCount: pushed, totalSyncedCount: remote.length + pushed,
      });
    } catch (e) { return new PawchiveSyncResult({ updatedSettings: params.settings, newlyAddedToLocal: 0, totalSyncedCount: 0, errorMessage: String(e) }); } }
  async pushLocalFavoritesToAccount(params: { readonly account: PawchiveAccount; readonly settings: PawchiveAppSettings }): Promise<PawchivePushResult> {
    const account = await this._withCookie(params.account);
    if (!account.sessionCookie) return new PawchivePushResult({ pushedCount: 0, totalRemoteCount: 0, totalLocalCandidates: 0, errorMessage: "Session expired — re-login required" });
    try {
      const remote = await this.fetchRemoteFavoriteArtists({ baseUrl: account.baseUrl, sessionCookie: account.sessionCookie });
      const { pushed, candidates } = await this._pushMissing(account, params.settings.favoriteArtists, remote);
      const updated = account.copyWith({ lastSyncedAt: new Date(), syncedArtistsCount: remote.length + pushed });
      const nextAccounts = params.settings.parsedPawchiveAccounts.map((a) => (a.id === updated.id ? updated : a));
      return new PawchivePushResult({ pushedCount: pushed, totalRemoteCount: remote.length + pushed, totalLocalCandidates: candidates, updatedSettings: params.settings.copyWith({ pawchiveAccounts: PawchiveAccountsStore.serialize(nextAccounts) }) });
    } catch (e) { return new PawchivePushResult({ pushedCount: 0, totalRemoteCount: 0, totalLocalCandidates: 0, errorMessage: String(e) }); } }
  async syncAllAccounts(params: { readonly settings: PawchiveAppSettings; readonly pushLocalArtists?: boolean }): Promise<PawchiveSyncResult> {
    const accounts: PawchiveAccount[] = [];
    for (const c of params.settings.parsedPawchiveAccounts) {
      const resolved = await this._withCookie(c);
      if (resolved.sessionCookie) accounts.push(resolved); }
    if (accounts.length === 0) return new PawchiveSyncResult({ updatedSettings: params.settings, newlyAddedToLocal: 0, totalSyncedCount: 0, errorMessage: "No Pawchive accounts with an active session" });
    const doPush = params.pushLocalArtists ?? params.settings.pawchiveBidirectionalSync;
    let running = params.settings, totalAdded = 0, totalSynced = 0, totalPushed = 0, firstError: string | undefined;
    for (const account of accounts) {
      const res = await this.syncAccountFavorites({ account, settings: running, pushLocalPawchiveArtists: doPush });
      if (res.isSuccess) { running = res.updatedSettings; totalAdded += res.newlyAddedToLocal; totalPushed += res.pushedToRemoteCount; totalSynced += res.totalSyncedCount; }
      else firstError ??= res.errorMessage; }
    return new PawchiveSyncResult({ updatedSettings: running, newlyAddedToLocal: totalAdded, pushedToRemoteCount: totalPushed, totalSyncedCount: totalSynced, errorMessage: firstError }); }
  async toggleRemoteFavorite(params: { readonly account: PawchiveAccount; readonly service: string; readonly artistId: string; readonly isFavorite: boolean }): Promise<boolean> {
    const account = await this._withCookie(params.account);
    if (!account.sessionCookie) return false;
    try {
      const res = await this._fetch(`${trimSlash(account.baseUrl)}/api/v1/favorites/creator/${params.service}/${params.artistId}`, {
        method: params.isFavorite ? "POST" : "DELETE",
        headers: { Cookie: `session=${PawchiveSyncService._normalizeCookie(account.sessionCookie)}`, "User-Agent": DEFAULT_USER_AGENT },
      });
      return res.status >= 200 && res.status < 300;
    } catch { return false; } } }
export const pawchiveSyncServiceProvider = (settingsService: PawchiveSettingsService, fetchFn?: PawchiveFetchFn): PawchiveSyncService =>
  new PawchiveSyncService({ fetchFn, accountsStore: new PawchiveAccountsStore(settingsService) });
// 3. prisma_query_dialect.dart
export enum PrismaApiDialect {
  danbooruV2 = "danbooruV2", gelbooruV02 = "gelbooruV02", e621Json = "e621Json",
  moebooruJson = "moebooruJson", creatorArchiveRest = "creatorArchiveRest",
  mangaDexV5 = "mangaDexV5", libMeApi = "libMeApi",
}
export class PrismaQueryDialectTranslator {
  static translate(params: {
    readonly descriptor: ContentSourceDescriptor; readonly dialect: PrismaApiDialect;
    readonly query: SourceSearchQuery; readonly credentials?: SourceSiteCredentials;
  }): TranslatedSiteQuery {
    const { descriptor, dialect, query, credentials } = params;
    const custom = credentials?.customBaseUrl.trim() ?? "";
    const effectiveBaseUrl = custom ? trimSlash(custom) : descriptor.baseUrl;
    const allowNsfw = query.includeR18 || (credentials?.allowNsfw ?? false);
    const tags = query.query.trim().split(/\s+/).filter(Boolean);
    const notes: string[] = [];
    if (dialect === PrismaApiDialect.danbooruV2) {
      if (!allowNsfw && !tags.some((t) => t.startsWith("rating:"))) { tags.push("rating:general"); notes.push("Danbooru v2 自动附加 rating:general（SFW 保护）"); }
      if (query.minScore !== undefined && !tags.some((t) => t.startsWith("score:"))) tags.push(`score:>=${query.minScore}`);
      if (query.hideAi) tags.push("-ai-generated");
      if (query.sort === "popular_desc" && !tags.some((t) => t.startsWith("order:"))) tags.push("order:score");
      const wireQuery = tags.join(" ").trim();
      return new TranslatedSiteQuery({ sourceId: descriptor.id, effectiveBaseUrl, wireQuery, requestPreview: `${effectiveBaseUrl}/posts.json?page=${query.page}&limit=${query.limit}&tags=${encodeURIComponent(wireQuery)}`, notes }); }
    if (dialect === PrismaApiDialect.gelbooruV02) {
      if (!allowNsfw && !tags.some((t) => t.startsWith("rating:"))) { tags.push("rating:general"); notes.push(`${descriptor.displayName} v0.2 已附加 rating:general`); }
      if (query.minScore !== undefined) tags.push(`score:>=${query.minScore}`);
      if (query.hideAi) tags.push("-ai_generated");
      if (query.sort === "popular_desc" && !tags.some((t) => t.startsWith("sort:"))) tags.push("sort:score:desc");
      const wireQuery = tags.join(" ").trim();
      const auth = credentials?.hasCredentials ? `&api_key=***&user_id=${credentials.userId}` : "";
      if (descriptor.capabilities.requiresCredentials && !credentials?.hasCredentials) notes.push(`提示：${descriptor.displayName} 建议配置 API Key + User ID 以解除速率限制`);
      return new TranslatedSiteQuery({ sourceId: descriptor.id, effectiveBaseUrl, wireQuery, requestPreview: `${effectiveBaseUrl}/index.php?page=dapi&s=post&q=index&json=1&pid=${query.page > 0 ? query.page - 1 : 0}&limit=${query.limit}&tags=${encodeURIComponent(wireQuery)}${auth}`, notes }); }
    if (dialect === PrismaApiDialect.e621Json || dialect === PrismaApiDialect.moebooruJson) {
      const isE6 = dialect === PrismaApiDialect.e621Json;
      if (!allowNsfw && !tags.some((t) => t.startsWith("rating:"))) { tags.push(isE6 ? "rating:s" : "rating:safe"); notes.push(isE6 ? "e621 使用 rating:s 映射全年龄筛选" : "Moebooru (Yande.re) 自动附加 rating:safe"); }
      if (query.minScore !== undefined) tags.push(`score:>=${query.minScore}`);
      if (query.sort === "popular_desc" && !tags.some((t) => t.startsWith("order:"))) tags.push(isE6 ? "order:favcount" : "order:score");
      const wireQuery = tags.join(" ").trim();
      return new TranslatedSiteQuery({ sourceId: descriptor.id, effectiveBaseUrl, wireQuery, requestPreview: `${effectiveBaseUrl}/${isE6 ? "posts.json" : "post.json"}?page=${query.page}&limit=${query.limit}&tags=${encodeURIComponent(wireQuery)}`, notes }); }
    if (dialect === PrismaApiDialect.creatorArchiveRest) {
      const q = query.query.trim(), isPawchive = descriptor.id === "pawchive";
      const svcSeg = isPawchive || query.creatorService === CreatorArchiveService.all ? "" : `&service=${query.creatorService}`;
      if (query.creatorService !== CreatorArchiveService.all) notes.push(isPawchive ? `已按平台筛选：${CreatorArchiveServiceLabels[query.creatorService]}（/api/v1/posts 响应后按 service 过滤）` : `已锁定创作者归档平台：${CreatorArchiveServiceLabels[query.creatorService]}`);
      const offset = Math.max(0, Math.min(999999, descriptor.zeroBasedPagination ? query.page : query.page - 1)) * query.limit;
      const wireQuery = [query.creatorService !== CreatorArchiveService.all ? `service:${query.creatorService}` : "", q].filter(Boolean).join(" ");
      return new TranslatedSiteQuery({ sourceId: descriptor.id, effectiveBaseUrl, wireQuery, requestPreview: `${effectiveBaseUrl}/api/v1/posts?o=${offset}${q ? `&q=${encodeURIComponent(q)}` : ""}${svcSeg}`, notes }); }
    if (dialect === PrismaApiDialect.mangaDexV5) {
      const q = query.query.trim();
      const ratings = allowNsfw ? "contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica" : "contentRating[]=safe&contentRating[]=suggestive";
      if (query.language !== "all") notes.push(`已按译文语言筛选：${query.language}`);
      return new TranslatedSiteQuery({ sourceId: descriptor.id, effectiveBaseUrl, wireQuery: q, requestPreview: `${effectiveBaseUrl}/manga?title=${encodeURIComponent(q)}&limit=${query.limit}&offset=${(query.page - 1) * query.limit}&${ratings}`, notes }); }
    const q = query.query.trim(), siteId = descriptor.id === "ranobelib" ? "3" : "1";
    notes.push(descriptor.id === "ranobelib" ? "RanobeLib 轻小说 API（支持移交 Fushi 小说阅读器或气泡阅读）" : "MangaLib 漫画 API（支持章节目录直通 Rossi 阅读器）");
    return new TranslatedSiteQuery({ sourceId: descriptor.id, effectiveBaseUrl, wireQuery: q, requestPreview: `${effectiveBaseUrl}/api/manga?site_id[]=${siteId}&page=${query.page}&q=${encodeURIComponent(q)}`, notes }); } }
// 4. prisma_site_adapter.dart
export class PrismaSiteAdapter implements ContentSource {
  readonly descriptor: ContentSourceDescriptor;
  readonly dialect: PrismaApiDialect;
  private readonly _seedWorks: readonly MediaWork[];
  private readonly _tagVocabulary: readonly string[];
  constructor(init: { readonly descriptor: ContentSourceDescriptor; readonly dialect: PrismaApiDialect; readonly seedWorks: readonly MediaWork[]; readonly tagVocabulary: readonly string[] }) {
    this.descriptor = init.descriptor; this.dialect = init.dialect;
    this._seedWorks = Object.freeze([...init.seedWorks]); this._tagVocabulary = Object.freeze([...init.tagVocabulary]); }
  translateQuery(query: SourceSearchQuery, credentials?: SourceSiteCredentials): TranslatedSiteQuery {
    return PrismaQueryDialectTranslator.translate({ descriptor: this.descriptor, dialect: this.dialect, query, credentials }); }
  async search(query: SourceSearchQuery, credentials?: SourceSiteCredentials): Promise<SourceSearchResult> {
    const translated = this.translateQuery(query, credentials);
    const allowNsfw = query.includeR18 || (credentials?.allowNsfw ?? false);
    const include: string[] = [], exclude: string[] = [];
    for (const token of query.query.trim().toLowerCase().split(/\s+/).filter(Boolean)) {
      if (/^(rating|score|order|sort|service):/.test(token)) continue;
      if (token.startsWith("-") && token.length > 1) exclude.push(token.slice(1));
      else include.push(token); }
    const filtered = this._seedWorks.filter((w) => {
      if ((!allowNsfw && w.isR18) || (query.hideAi && w.isAi)) return false;
      if (query.minScore !== undefined && w.score < query.minScore) return false;
      if (query.creatorService !== CreatorArchiveService.all && w.creatorService && w.creatorService !== query.creatorService) return false;
      const hay = [w.title, w.translatedTitle ?? "", w.artistName, w.translatedArtistName ?? "", ...w.tags].join(" ").toLowerCase();
      return exclude.every((ex) => !hay.includes(ex)) && include.every((inc) => hay.includes(inc));
    });
    if (query.sort === "popular_desc") filtered.sort((a, b) => b.score - a.score);
    return new SourceSearchResult({ sourceId: this.descriptor.id, translated, works: filtered, totalEstimate: filtered.length, hasNextPage: false }); }
  async autocompleteTags(prefix: string, limit = 10): Promise<readonly string[]> {
    const p = prefix.trim().toLowerCase();
    return (p ? this._tagVocabulary.filter((t) => t.toLowerCase().includes(p)) : this._tagVocabulary).slice(0, limit); }
  async fetchWorkDetail(workId: string): Promise<MediaWork | null> { return this._seedWorks.find((w) => w.id === workId) ?? null; } }
// 5. prisma_site_catalog.dart (all 13 site adapters)
const ARCHIVE_SERVICES = [
  CreatorArchiveService.all, CreatorArchiveService.patreon, CreatorArchiveService.fanbox, CreatorArchiveService.fantia,
  CreatorArchiveService.gumroad, CreatorArchiveService.subscribestar, CreatorArchiveService.boosty, CreatorArchiveService.discord,
] as const;
const mkAdapter = (
  id: string, displayName: string, category: ContentSourceCategory, baseUrl: string, description: string,
  dialect: PrismaApiDialect, accentColorHex: number, caps: Partial<ProviderCapabilities>,
  tagVocabulary: readonly string[], seedWorks: readonly MediaWork[],
  extra?: { readonly supportedServices?: readonly CreatorArchiveService[]; readonly zeroBasedPagination?: boolean },
): PrismaSiteAdapter => new PrismaSiteAdapter({
  descriptor: new ContentSourceDescriptor({
    id, displayName, category, baseUrl, originProvider: PrismaSourceRegistrar.originId, description,
    capabilities: new ProviderCapabilities(caps), accentColorHex, supportedServices: extra?.supportedServices, zeroBasedPagination: extra?.zeroBasedPagination,
  }),
  dialect, tagVocabulary, seedWorks,
});
export class PrismaSourceRegistrar {
  static readonly originId = "prisma";
  static buildAllAdapters(): ContentSource[] {
    const a = ContentSourceCategory.creatorArchive, b = ContentSourceCategory.booru, m = ContentSourceCategory.manga, ln = ContentSourceCategory.lightNovel;
    const nat = CapabilitySupport.native, emu = CapabilitySupport.emulated, uns = CapabilitySupport.unsupported;
    return [
      mkAdapter("pawchive", "Pawchive", a, DEFAULT_PAWCHIVE_BASE, "Pawchive 创作者归档（Patreon / Fanbox / Fantia / Gumroad / Boosty）", PrismaApiDialect.creatorArchiveRest, 0xffd17a47, { creatorArchives: nat, multiAttachments: nat, md5Deduplication: emu }, ["patreon", "fanbox", "fantia", "psd", "archive"], [
        new MediaWork({ id: "pw_1001", sourceId: "pawchive", sourceDisplayName: "Pawchive", category: a, kind: MediaWorkKind.imageGallery, title: "Patreon 角色立绘高清原图与分层包", artistId: "creator:paw_atelier", artistName: "Paw Atelier", tags: ["patreon", "psd", "original"], aspectRatio: 0.75, pageCount: 8, score: 960, bookmarkCount: 960, md5: "prisma_md5_pw_1001", creatorService: CreatorArchiveService.patreon, accentTopHex: 0xffb5693d, accentBottomHex: 0xff3b1e10 }),
      ], { supportedServices: ARCHIVE_SERVICES, zeroBasedPagination: true }),
      mkAdapter("kemono", "Kemono", a, host("https", ["kemono", "cr"]), "Kemono 创作者归档（Patreon / Fanbox / Fantia / Gumroad / Boosty）", PrismaApiDialect.creatorArchiveRest, 0xffe07a5f, { creatorArchives: nat, multiAttachments: nat, md5Deduplication: emu }, ["fantia", "fanbox", "patreon", "boosty", "sketch"], [
        new MediaWork({ id: "km_5501", sourceId: "kemono", sourceDisplayName: "Kemono", category: a, kind: MediaWorkKind.imageGallery, title: "Fantia 设定集草图与线稿归档 #14", translatedTitle: "Fantia Concept Sketch & Lineart Archive #14", artistId: "creator:ink_leaf_fantia", artistName: "墨叶 (Fantia)", tags: ["fantia", "lineart", "sketch", "original"], aspectRatio: 0.78, pageCount: 14, score: 1120, bookmarkCount: 1120, md5: "prisma_md5_km_5501", creatorService: CreatorArchiveService.fantia, accentTopHex: 0xff9c4e3c, accentBottomHex: 0xff3e1d15, attachments: [new CreatorPostAttachment({ name: "fantia_14_raw_pngs.zip", url: "venire://kemono/data/km_5501/raw.zip", kind: "archive", sizeBytes: 64000000 })] }),
      ], { supportedServices: ARCHIVE_SERVICES }),
      mkAdapter("coomer", "Coomer", a, host("https", ["coomer", "st"]), "Coomer 创作者归档适配器（支持自定义镜像）", PrismaApiDialect.creatorArchiveRest, 0xff457b9d, { creatorArchives: nat, multiAttachments: nat, md5Deduplication: emu }, ["cosplay", "portrait", "lighting"], [
        new MediaWork({ id: "cm_3301", sourceId: "coomer", sourceDisplayName: "Coomer", category: a, kind: MediaWorkKind.imageGallery, title: "Studio Cosplay 光影写真集（预览）", artistId: "creator:studio_lumen", artistName: "Studio Lumen", tags: ["cosplay", "portrait", "lighting"], aspectRatio: 0.72, pageCount: 12, score: 540, bookmarkCount: 540, md5: "prisma_md5_cm_3301", creatorService: CreatorArchiveService.fansly, accentTopHex: 0xff2b5f7a, accentBottomHex: 0xff102736 }),
      ], { supportedServices: [CreatorArchiveService.all, CreatorArchiveService.onlyfans, CreatorArchiveService.fansly] }),
      mkAdapter("danbooru", "Danbooru", b, host("https", ["danbooru", "donmai", "us"]), "Danbooru v2 JSON API（完整标签体系、评分、画师注释与 MD5 去重）", PrismaApiDialect.danbooruV2, 0xff2d6a4f, { ranking: nat, md5Deduplication: nat }, ["ptilopsis_(arknights)", "arknights", "scenery", "original", "highres"], [
        new MediaWork({ id: "db_9012441", sourceId: "danbooru", sourceDisplayName: "Danbooru", category: b, kind: MediaWorkKind.singleImage, title: "ptilopsis_(arknights) · Rhine Lab Quiet Morning", translatedTitle: "白面鸮 · 莱茵生命清晨光影", artistId: "danbooru:rhine_atelier", artistName: "rhine_atelier", tags: ["ptilopsis_(arknights)", "arknights", "highres", "白面鸮"], aspectRatio: 0.71, score: 412, bookmarkCount: 890, md5: "shared_booru_md5_ptilopsis_01", accentTopHex: 0xff356859, accentBottomHex: 0xff162e27 }),
        new MediaWork({ id: "db_9012442", sourceId: "danbooru", sourceDisplayName: "Danbooru", category: b, kind: MediaWorkKind.singleImage, title: "scenery · Rainy Tramway at Twilight", translatedTitle: "黄昏雨中电车站", artistId: "danbooru:sora_kaze", artistName: "sora_kaze", tags: ["scenery", "rain", "tram", "twilight", "风景"], aspectRatio: 1.35, score: 625, bookmarkCount: 1240, md5: "prisma_md5_db_9012442", accentTopHex: 0xff3a5a40, accentBottomHex: 0xff19281d }),
      ]),
      mkAdapter("gelbooru", "Gelbooru", b, host("https", ["gelbooru", "com"]), "Gelbooru v0.2（海量收录，支持 API Key + User ID）", PrismaApiDialect.gelbooruV02, 0xff1d4ed8, { requiresCredentials: true, md5Deduplication: nat }, ["ptilopsis_(arknights)", "arknights", "original", "landscape"], [
        new MediaWork({ id: "gb_114021", sourceId: "gelbooru", sourceDisplayName: "Gelbooru", category: b, kind: MediaWorkKind.singleImage, title: "ptilopsis_(arknights) · Rhine Lab Quiet Morning (Mirror)", artistId: "gelbooru:rhine_atelier", artistName: "rhine_atelier", tags: ["ptilopsis_(arknights)", "arknights", "白面鸮"], aspectRatio: 0.71, score: 380, bookmarkCount: 640, md5: "shared_booru_md5_ptilopsis_01", accentTopHex: 0xff284b63, accentBottomHex: 0xff122431 }),
        new MediaWork({ id: "gb_114022", sourceId: "gelbooru", sourceDisplayName: "Gelbooru", category: b, kind: MediaWorkKind.singleImage, title: "silverash_(arknights) · Snow Mountain Citadel", translatedTitle: "银灰 · 喀兰雪山要塞", artistId: "gelbooru:kjerag_ink", artistName: "kjerag_ink", tags: ["silverash_(arknights)", "arknights", "snow"], aspectRatio: 0.76, score: 510, bookmarkCount: 920, md5: "prisma_md5_gb_114022", accentTopHex: 0xff3d5a80, accentBottomHex: 0xff1a283a }),
      ]),
      mkAdapter("e621", "e621 / e926", b, host("https", ["e926", "net"]), "e621/e926 JSON API（评分与收藏数排序、自动 rating:s 映射）", PrismaApiDialect.e621Json, 0xff00549e, { ranking: nat, md5Deduplication: nat }, ["owl", "scenery", "detailed_background", "high_res"], [
        new MediaWork({ id: "e6_481209", sourceId: "e621", sourceDisplayName: "e621 / e926", category: b, kind: MediaWorkKind.singleImage, title: "Starlight Library Owl Guardian", translatedTitle: "星光图书馆的猫头鹰守望者", artistId: "e621:feather_quill", artistName: "feather_quill", tags: ["owl", "library", "detailed_background", "high_res"], aspectRatio: 0.8, score: 845, bookmarkCount: 1420, md5: "prisma_md5_e6_481209", accentTopHex: 0xff1e4e79, accentBottomHex: 0xff0c2236 }),
      ]),
      mkAdapter("rule34", "Rule34", b, host("https", ["api", "rule34", "xxx"]), "Gelbooru 兼容图站适配器（支持自定义镜像与 API 凭据）", PrismaApiDialect.gelbooruV02, 0xff7cb342, { requiresCredentials: true, md5Deduplication: nat }, ["arknights", "original", "highres"], [
        new MediaWork({ id: "r34_7701", sourceId: "rule34", sourceDisplayName: "Rule34", category: b, kind: MediaWorkKind.singleImage, title: "Original Character Armor Concept", artistId: "rule34:steel_bloom", artistName: "steel_bloom", tags: ["original", "armor", "highres"], aspectRatio: 0.75, score: 290, bookmarkCount: 410, md5: "prisma_md5_r34_7701", accentTopHex: 0xff557a46, accentBottomHex: 0xff24341e }),
      ]),
      mkAdapter("realbooru", "Realbooru", b, host("https", ["realbooru", "com"]), "Realbooru 图站适配器（Gelbooru v0.2 方言）", PrismaApiDialect.gelbooruV02, 0xff4a6fa5, { md5Deduplication: nat }, ["cosplay", "photography", "outdoor"], [
        new MediaWork({ id: "rb_6101", sourceId: "realbooru", sourceDisplayName: "Realbooru", category: b, kind: MediaWorkKind.singleImage, title: "Autumn Forest Cosplay Location Shot", artistId: "realbooru:lens_craft", artistName: "lens_craft", tags: ["cosplay", "photography", "outdoor"], aspectRatio: 0.68, score: 215, bookmarkCount: 310, md5: "prisma_md5_rb_6101", accentTopHex: 0xff4a6fa5, accentBottomHex: 0xff1d2e47 }),
      ]),
      mkAdapter("safebooru", "Safebooru", b, host("https", ["safebooru", "org"]), "Safebooru 全年龄精选二次元图站（免登录直连）", PrismaApiDialect.gelbooruV02, 0xff2e7d32, { md5Deduplication: nat }, ["scenery", "pastel", "white_hair", "arknights"], [
        new MediaWork({ id: "sb_5091", sourceId: "safebooru", sourceDisplayName: "Safebooru", category: b, kind: MediaWorkKind.singleImage, title: "Pastel Greenhouse Tea Time", translatedTitle: "淡彩花房午后茶歇", artistId: "safebooru:mint_leaf", artistName: "mint_leaf", tags: ["pastel", "greenhouse", "scenery"], aspectRatio: 0.77, score: 480, bookmarkCount: 770, md5: "prisma_md5_sb_5091", accentTopHex: 0xff3e7b57, accentBottomHex: 0xff1a3626 }),
      ]),
      mkAdapter("yandere", "Yande.re", b, host("https", ["yande", "re"]), "Yande.re（Moebooru 高清扫图与画集原图站）", PrismaApiDialect.moebooruJson, 0xffb5485d, { ranking: nat, md5Deduplication: nat }, ["artbook", "scan", "wallpaper", "original", "highres"], [
        new MediaWork({ id: "yd_1198201", sourceId: "yandere", sourceDisplayName: "Yande.re", category: b, kind: MediaWorkKind.singleImage, title: "Official Artbook Cover · Cloud Pavilion (4K Scan)", translatedTitle: "官方画集封面 · 抚云阁高清扫图", artistId: "yandere:cloud_press", artistName: "cloud_press", tags: ["artbook", "scan", "wallpaper", "highres", "抚云间"], aspectRatio: 1.41, score: 710, bookmarkCount: 1350, md5: "prisma_md5_yd_1198201", accentTopHex: 0xff8c3b4e, accentBottomHex: 0xff381620 }),
      ]),
      mkAdapter("mangadex", "MangaDex", m, host("https", ["api", "mangadex", "org"]), "MangaDex v5 多语言漫画站（章节目录直通 Rossi 无损阅读器）", PrismaApiDialect.mangaDexV5, 0xffff6740, { chapterNavigation: nat, ranking: nat, md5Deduplication: uns }, ["slice_of_life", "sci_fi", "fantasy", "arknights"], [
        new MediaWork({ id: "md_a19f01", sourceId: "mangadex", sourceDisplayName: "MangaDex", category: m, kind: MediaWorkKind.chapteredManga, title: "Rhine Lab Records: Silence & Dawn", translatedTitle: "莱茵生命记录：静默与黎明", artistId: "mangadex:rhine_studio", artistName: "Rhine Studio", tags: ["sci_fi", "arknights", "anthology", "漫画"], aspectRatio: 0.7, pageCount: 36, score: 1450, bookmarkCount: 3820, accentTopHex: 0xffc25236, accentBottomHex: 0xff471c12, chapters: [new MediaChapterSummary({ chapterId: "md_ch_1", volume: "Vol.1", number: "Ch.1", title: "观测站的早晨", language: "zh", scanlationGroup: "罗德岛汉化组", pageCount: 18 }), new MediaChapterSummary({ chapterId: "md_ch_2", volume: "Vol.1", number: "Ch.2", title: "白雾中的频谱", language: "zh", scanlationGroup: "罗德岛汉化组", pageCount: 18 })] }),
      ]),
      mkAdapter("mangalib", "MangaLib", m, host("https", ["api", "cdnlibs", "org"]), "MangaLib 章节漫画站（支持多卷目录与移交 Rossi 阅读器）", PrismaApiDialect.libMeApi, 0xfffb8c00, { chapterNavigation: nat, md5Deduplication: uns }, ["adventure", "mystery", "seinen", "manga"], [
        new MediaWork({ id: "ml_2091", sourceId: "mangalib", sourceDisplayName: "MangaLib", category: m, kind: MediaWorkKind.chapteredManga, title: "Chronicle of Glass Harbor", translatedTitle: "玻璃港纪事", artistId: "mangalib:harbor_ink", artistName: "Harbor Ink", tags: ["adventure", "mystery", "manga"], aspectRatio: 0.71, pageCount: 28, score: 890, bookmarkCount: 1940, accentTopHex: 0xffb86b14, accentBottomHex: 0xff422607, chapters: [new MediaChapterSummary({ chapterId: "ml_ch_1", volume: "Vol.1", number: "Ch.1", title: "潮汐钟楼", language: "ru", scanlationGroup: "Harbor Team", pageCount: 28 })] }),
      ]),
      mkAdapter("ranobelib", "RanobeLib", ln, host("https", ["api", "cdnlibs", "org"]), "RanobeLib 轻小说站（分卷正文与插画，支持气泡保活或移交 Fushi 小说引擎）", PrismaApiDialect.libMeApi, 0xff00897b, { chapterNavigation: nat, md5Deduplication: uns }, ["light_novel", "fantasy", "slice_of_life", "novel"], [
        new MediaWork({ id: "rl_7041", sourceId: "ranobelib", sourceDisplayName: "RanobeLib", category: ln, kind: MediaWorkKind.novel, title: "Letters from the Cloud Conservatory", translatedTitle: "抚云温室来信（轻小说）", artistId: "ranobelib:shiro_pen", artistName: "Shiro Pen", tags: ["light_novel", "slice_of_life", "novel", "抚云间"], aspectRatio: 0.69, pageCount: 6, score: 680, bookmarkCount: 1520, accentTopHex: 0xff1f7a70, accentBottomHex: 0xff0c332f, chapters: [new MediaChapterSummary({ chapterId: "rl_v1_c1", volume: "Vol.1", number: "Ch.1", title: "第一章：清晨的玻璃穹顶", language: "zh", pageCount: 6 })] }),
      ]),
    ]; }
  static registerAll(registry?: ContentSourceRegistry): ContentSource[] {
    const target = registry ?? ContentSourceRegistry.instance;
    const adapters = PrismaSourceRegistrar.buildAllAdapters();
    target.registerAll(adapters);
    return adapters; } }
// 6. prisma_workspace_view.dart (PrismaModule + PrismaWorkspaceView)
export class PrismaModule implements VenireModule {
  private readonly _registry: ContentSourceRegistry;
  readonly descriptor = new ModuleDescriptor({ id: "prisma", displayName: "Prisma", summary: "多源图站、创作者归档与漫画/轻小说客户端", capabilities: [ModuleCapability.illustDiscovery, ModuleCapability.novelReader] });
  constructor(registry?: ContentSourceRegistry) { this._registry = registry ?? ContentSourceRegistry.instance; }
  async initialize(_dispatcher: CapabilityDispatcher): Promise<void> { PrismaSourceRegistrar.registerAll(this._registry); }
  async dispose(): Promise<void> {}
  async handleCapability(request: Parameters<CapabilityDispatcher["dispatch"]>[0]): Promise<CapabilityResult> {
    if (request instanceof SearchQueryRequest) {
      PrismaSourceRegistrar.registerAll(this._registry);
      return CapabilityResult.ok({ handledByModuleId: this.descriptor.id, payload: { count: (await this._registry.searchAcrossSources({ query: request.query })).length } }); }
    return CapabilityResult.unhandled("Prisma 暂不支持此能力请求"); }
  buildWorkspace(dispatcher: CapabilityDispatcher): JSX.Element {
    PrismaSourceRegistrar.registerAll(this._registry);
    return <PrismaWorkspaceView registry={this._registry} dispatcher={dispatcher} />; } }
export interface PrismaWorkspaceViewProps {
  readonly registry: ContentSourceRegistry; readonly dispatcher: CapabilityDispatcher; readonly onOpenArtists?: () => void; }
export function PrismaWorkspaceView(props: PrismaWorkspaceViewProps): JSX.Element {
  const colors = useVenireExpressiveTheme()().colors;
  const queryText = signal<string>(""), selectedSourceId = signal<string>("pawchive"), service = signal<CreatorArchiveService>(CreatorArchiveService.all);
  const page = signal<number>(0), loading = signal<boolean>(false), loadingDetail = signal<boolean>(false);
  const errorMessage = signal<string | null>(null), result = signal<SourceSearchResult | null>(null), openedWork = signal<MediaWork | null>(null);
  const initialPageFor = (id: string): number => (props.registry.byId(id)?.descriptor.zeroBasedPagination ? 0 : 1);
  const runSearch = async (targetPage?: number): Promise<void> => {
    const id = selectedSourceId(), src = props.registry.byId(id);
    if (!src) return;
    const nextPage = targetPage ?? page();
    page.set(nextPage); loading.set(true); errorMessage.set(null);
    try {
      result.set(await src.search(new SourceSearchQuery({ sourceId: id, query: queryText(), page: nextPage, includeR18: false, hideAi: false, creatorService: service() }), props.registry.credentialsFor(id)));
    } catch (e) { errorMessage.set(String(e)); } finally { loading.set(false); }
  };
  const openWorkDetail = async (work: MediaWork): Promise<void> => {
    openedWork.set(work); loadingDetail.set(true);
    const src = props.registry.byId(work.sourceId);
    if (!src) { loadingDetail.set(false); return; }
    try { const d = await src.fetchWorkDetail(work.id); if (d && openedWork()?.id === work.id) openedWork.set(d); } finally { loadingDetail.set(false); }
  };
  page.set(initialPageFor(selectedSourceId())); void runSearch();
  const sources = computed(() => props.registry.byOrigin(PrismaSourceRegistrar.originId));
  const activeSource = computed(() => props.registry.byId(selectedSourceId()));
  const minPage = computed(() => (activeSource()?.descriptor.zeroBasedPagination ? 0 : 1));
  const displayPage = computed(() => (activeSource()?.descriptor.zeroBasedPagination ? page() + 1 : page()));
  const previewBox: ViewStyle = { padding: 12, borderRadius: 14, backgroundColor: colors.surfaceContainerLow, gap: 4 };
  const currentWork = openedWork();
  if (currentWork) {
    const handoffToRossi = async () => {
      const pageUrls = [...currentWork.resolvedPageUrls], videoUrls = new Set<string>(currentWork.resolvedPageUrls.filter(isVideoUrl));
      for (const att of currentWork.attachments) {
        if ((att.kind === "video" || att.kind === "photo" || att.kind === "gif" || isVideoUrl(att.url)) && !pageUrls.includes(att.url)) pageUrls.push(att.url);
        if (att.kind === "video" || isVideoUrl(att.url)) videoUrls.add(att.url); }
      await props.dispatcher.dispatch(new OpenMediaRequest({ sourceId: currentWork.sourceId, uri: currentWork.originalUrl || `venire://${currentWork.sourceId}/work/${currentWork.id}`, title: currentWork.title, pageUrls, videoUrls, initialPage: 0, headers: currentWork.mediaHeaders }));
    };
    return (
      <Scroll testID="prisma_work_detail" class="flex-1 w-full" contentClass="p-5 gap-3">
        <View class="flex-row items-center gap-2">
          <IconButton accessibilityLabel="返回工作台" variant="tonal" size={36} onPress={() => openedWork.set(null)}><VenireGlyph name="arrowBack" size={18} color={() => colors.onSurface} /></IconButton>
          <Text class="text-base font-bold" style={{ color: colors.onSurface }}>{`${currentWork.sourceDisplayName} · 作品详情`}</Text>
        </View>
        {loadingDetail() ? <Text class="text-xs" style={{ color: colors.primary }}>正在加载详情…</Text> : null}
        <View style={{ height: 180, borderRadius: 18, padding: 16, justifyContent: "flex-end", backgroundColor: argbToCss(currentWork.accentTopHex) }}><Text class="text-lg font-extrabold" style={{ color: "#ffffff" }}>{currentWork.title}</Text></View>
        <Text class="text-sm font-semibold" style={{ color: colors.onSurface }}>{`${currentWork.artistName} · 评分 ${currentWork.score}`}</Text>
        {currentWork.sourceUrl ? <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`来源：${currentWork.sourceUrl}`}</Text> : null}
        {currentWork.description ? <Text class="text-sm" style={{ color: colors.onSurface }}>{currentWork.description}</Text> : null}
        <View class="flex-row flex-wrap gap-1.5">{currentWork.tags.map((tag) => <Chip variant="assist" label={`#${tag}`} onPress={() => undefined} />)}</View>
        {currentWork.attachments.length > 0 ? <View class="gap-1"><Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{`附件 (${currentWork.attachments.length})`}</Text>{currentWork.attachments.map((att) => <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`${att.name} · ${(att.sizeBytes / 1048576).toFixed(1)} MB · ${att.kind}`}</Text>)}</View> : null}
        {currentWork.chapters.length > 0 ? <View class="gap-1"><Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{`章节 (${currentWork.chapters.length})`}</Text>{currentWork.chapters.map((ch) => <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`${ch.volume} ${ch.number} · ${ch.title} (${ch.language})`}</Text>)}</View> : null}
        <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{`评论 (${currentWork.comments.length})`}</Text>
        {currentWork.comments.length === 0 ? <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>暂无评论</Text> : currentWork.comments.map((cm) => <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`${cm.authorName}：${cm.body}`}</Text>)}
        <Button testID="prisma_handoff_rossi_btn" variant="filled" label="移交 Rossi 阅读器" accessibilityLabel="移交 Rossi 阅读器打开" onPress={() => { void handoffToRossi(); }} />
      </Scroll>
    ); }
  const res = result();
  return (
    <Scroll testID="prisma_workspace_view" class="flex-1 w-full" contentClass="px-5 pt-4 pb-8 gap-3">
      <View class="flex-row items-center gap-2.5">
        <VenireGlyph name="dashboard" size={22} color={() => colors.primary} />
        <View class="flex-1"><Text class="text-base font-extrabold" style={{ color: colors.onSurface }}>{`Prisma 多源工作台 (${sources().length})`}</Text><Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>跨站点统一检索、方言透明预览与阅读器移交</Text></View>
        {props.onOpenArtists ? <IconButton testID="prisma_open_artists" accessibilityLabel="Artists" variant="tonal" size={36} onPress={props.onOpenArtists}><VenireGlyph name="search" size={18} color={() => colors.onSurface} /></IconButton> : null}
      </View>
      <View class="flex-row flex-wrap gap-2">{sources().map((src) => <Chip testID={`prisma_site_${src.descriptor.id}`} variant="filter" label={src.descriptor.displayName} selected={src.descriptor.id === selectedSourceId()} onPress={() => { selectedSourceId.set(src.descriptor.id); service.set(CreatorArchiveService.all); void runSearch(initialPageFor(src.descriptor.id)); }} />)}</View>
      <View class="flex-row items-center gap-2">
        <View class="flex-1"><TextField testID="prisma_search_input" variant="outlined" value={queryText()} placeholder="输入关键词或标签…" onChange={(e) => queryText.set(e.value)} onSubmit={() => { void runSearch(initialPageFor(selectedSourceId())); }} /></View>
        <Button testID="prisma_search_btn" variant="filled" label="搜索" accessibilityLabel="执行搜索" onPress={() => { void runSearch(initialPageFor(selectedSourceId())); }} />
      </View>
      {(activeSource()?.descriptor.supportedServices.length ?? 0) > 0 ? <View class="flex-row flex-wrap gap-1.5">{activeSource()!.descriptor.supportedServices.map((svc) => <Chip variant="filter" label={CreatorArchiveServiceLabels[svc]} selected={service() === svc} onPress={() => { service.set(svc); void runSearch(initialPageFor(selectedSourceId())); }} />)}</View> : null}
      {loading() ? <Text class="text-xs" style={{ color: colors.primary }}>正在检索…</Text> : null}
      {errorMessage() ? <Card variant="filled" containerColor="errorContainer" shape="large"><View class="flex-row items-center justify-between gap-2 p-3"><Text class="flex-1 text-xs" style={{ color: colors.onError }}>{`请求失败：${errorMessage()}`}</Text><Button variant="tonal" label="重试" accessibilityLabel="重试搜索" onPress={() => { void runSearch(); }} /></View></Card> : null}
      {res ? (
        <View class="gap-2.5">
          <View style={previewBox}><Text class="text-xs" style={{ color: colors.primary }}>{res.translated.requestPreview}</Text>{res.translated.notes.map((n) => <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`• ${n}`}</Text>)}</View>
          {res.works.length === 0 && !loading() && !errorMessage() ? <Text class="text-sm" style={{ color: colors.onSurfaceVariant }}>未找到匹配作品</Text> : null}
          {res.works.map((w) => (
            <Card variant="filled" containerColor="surfaceContainerLow" shape="large">
              <View class="flex-row items-center gap-3 p-3">
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: argbToCss(w.accentTopHex), alignItems: "center", justifyContent: "center" }}><Text class="text-sm font-bold" style={{ color: "#ffffff" }}>{w.sourceDisplayName.slice(0, 1)}</Text></View>
                <View class="flex-1 gap-0.5"><Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{w.title}</Text><Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`${w.sourceDisplayName} · ${w.artistName} · ${MediaWorkKindLabels[w.kind]}${w.attachments.length > 0 ? ` · ${w.attachments.length} 附件` : ""}${w.chapters.length > 0 ? ` · ${w.chapters.length} 话` : ""}`}</Text></View>
                <Button variant="tonal" label="详情" accessibilityLabel={`查看 ${w.title} 详情`} onPress={() => { void openWorkDetail(w); }} />
              </View>
            </Card>
          ))}
          {page() > minPage() || res.hasNextPage ? (
            <View class="flex-row items-center justify-center gap-3 pt-1">
              <Button testID="prisma_prev_page_btn" variant="tonal" label="上一页" accessibilityLabel="上一页" disabled={page() <= minPage() || loading()} onPress={() => { void runSearch(page() - 1); }} />
              <Text class="text-xs font-semibold" style={{ color: colors.onSurface }}>{`第 ${displayPage()} 页`}</Text>
              <Button testID="prisma_next_page_btn" variant="tonal" label="下一页" accessibilityLabel="下一页" disabled={!res.hasNextPage || loading()} onPress={() => { void runSearch(page() + 1); }} />
            </View>
          ) : null}
        </View>
      ) : null}
    </Scroll>
  ); }
