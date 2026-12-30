/**
 * 1:1 Flutter -> NSH parity port for `flutter/modules/module_prisma/lib/src/creator_ui/`:
 * - `creator_profile_page.dart`
 * - `creator_profile_identity_controls.dart` (referenced helpers)
 * - Re-exports `creator_work_detail_page.dart` & `pawchive_accounts_sheet.dart` from `./creator_pages_part2`
 */
import { Image, Scroll, Text, View, cleanup, computed, signal, type JSX, type ViewStyle } from "nsh";
import { Button, Card, Chip, Divider, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  CreatorArchiveService, CreatorProfile, CreatorRef,
  CreatorWorkFilter, CreatorWorkFilterLabel,
  type CreatorCatalogCapability,
} from "../venire_source_contracts/creator_catalog";
import { CreatorArchiveServiceLabels, MediaWork, SourceCreatorLink } from "../venire_source_contracts/source_models";
import {
  CreatorActiveFilterChips, CreatorCollectionFilter, CreatorLayoutMode, CreatorLayoutModeLabels,
  applyCreatorCollectionFilter, buildCreatorTagFacets, creatorWorkAttachmentCount,
  isCreatorWorkTextPost, isCreatorWorkVideo, nextCreatorLayoutMode, showCreatorCollectionFilterSheet,
} from "./creator_list_and_filter";

export {
  buildCreatorWorkReaderRequest,
  CreatorWorkDetailPage,
  CreatorWorkImageGalleryPage,
  PawchiveAccountsSheet,
  registerPawchiveAccountsSheetPresenter,
  showPawchiveAccountsSheet,
  type CreatorWorkDetailPageProps,
  type CreatorWorkImageGalleryPageProps,
  type PawchiveAccountsSheetOptions,
  type PawchiveAccountsSheetProps,
  type PawchiveAccountsStoreLike,
  type PawchiveAppSettings,
  type PawchiveSyncResult,
  type PawchiveSyncServiceLike,
} from "./creator_pages_part2";

// ---------------------------------------------------------------------------
// Top-workspace & host bridge contracts used by CreatorProfilePage
// ---------------------------------------------------------------------------

export enum VenireTopWorkspaceTabMode { expanded = "expanded", compact = "compact", hidden = "hidden" }
export enum VenireTopWorkspaceItemPlacement { bar = "bar", overflow = "overflow", hidden = "hidden" }

export class VenireTopWorkspaceConfig {
  readonly showInlineSearch: boolean;
  readonly mergeHeaderRows: boolean;
  readonly tabDisplayMode: VenireTopWorkspaceTabMode;
  constructor(init: { readonly showInlineSearch?: boolean; readonly mergeHeaderRows?: boolean; readonly tabDisplayMode?: VenireTopWorkspaceTabMode } = {}) {
    this.showInlineSearch = init.showInlineSearch ?? false;
    this.mergeHeaderRows = init.mergeHeaderRows ?? true;
    this.tabDisplayMode = init.tabDisplayMode ?? VenireTopWorkspaceTabMode.expanded;
  }
  toJsonString(): string {
    return JSON.stringify({ showInlineSearch: this.showInlineSearch, mergeHeaderRows: this.mergeHeaderRows, tabDisplayMode: this.tabDisplayMode });
  }
  static tryParseJsonString(raw: string): VenireTopWorkspaceConfig {
    try {
      const o = JSON.parse(raw) as Record<string, unknown>;
      const mode = o.tabDisplayMode === "compact" ? VenireTopWorkspaceTabMode.compact : o.tabDisplayMode === "hidden" ? VenireTopWorkspaceTabMode.hidden : VenireTopWorkspaceTabMode.expanded;
      return new VenireTopWorkspaceConfig({ showInlineSearch: o.showInlineSearch === true, mergeHeaderRows: o.mergeHeaderRows !== false, tabDisplayMode: mode });
    } catch { return new VenireTopWorkspaceConfig(); }
  }
}

export interface VenireTopWorkspaceTabOption<T> {
  readonly key: string;
  readonly value: T;
  readonly label: string;
  readonly badgeText?: string;
  readonly icon: VenireGlyphName;
}

export interface VenireTopWorkspaceActionSpec {
  readonly id: string;
  readonly key: string;
  readonly label: string;
  readonly tooltip: string;
  readonly selected?: boolean;
  readonly enabled?: boolean;
  readonly icon: VenireGlyphName;
  readonly defaultPlacement?: VenireTopWorkspaceItemPlacement;
  readonly onPressed: (() => void) | null;
}

type DownloadWorksHandler = (works: readonly MediaWork[]) => Promise<void> | void;
let registeredDownloadHandler: DownloadWorksHandler | null = null;
export const VenireCreatorPageHost = {
  get canDownloadWorks(): boolean { return registeredDownloadHandler !== null; },
  registerDownloadHandler(handler: DownloadWorksHandler | null): void { registeredDownloadHandler = handler; },
  async downloadWorks(works: readonly MediaWork[]): Promise<void> {
    if (registeredDownloadHandler) await registeredDownloadHandler(works);
  },
};

// ---------------------------------------------------------------------------
// creator_profile_identity_controls.dart helpers
// ---------------------------------------------------------------------------

const NUMERIC_ID_REGEX = /^\d+$/;
const PIXIV_USER_URL_REGEX =
  /https?:\/\/(?:www\.)?pixiv\.net\/(?:[a-z]{2}\/)?users\/(\d+)|https?:\/\/(?:www\.)?pixiv\.net\/member(?:_illust)?\.php\?(?:[^#\s]*&)?id=(\d+)|https?:\/\/(?:www\.)?fanbox\.cc\/@?(\d+)|https?:\/\/(?:[^/\s]+\.)?pixiv\.net\/fanbox\/creator\/(\d+)/i;
const HTTP_URL_REGEX = /https?:\/\/[^\s<>")\]]+/gi;
const PROFILE_URL_REGEX = /https?:\/\/[^\s<>"]+/g;

function extractPixivUidFromText(text: string): string | null {
  const m = PIXIV_USER_URL_REGEX.exec(text);
  if (!m) return null;
  for (let i = 1; i < m.length; i += 1) {
    const g = m[i];
    if (g && NUMERIC_ID_REGEX.test(g)) return g;
  }
  return null;
}

export function resolveCreatorPixivUserId(params: {
  readonly creator: CreatorRef;
  readonly profile?: CreatorProfile | null;
  readonly explicitPixivUserId?: string | null;
}): string | null {
  const explicit = params.explicitPixivUserId?.trim() ?? "";
  if (NUMERIC_ID_REGEX.test(explicit)) return explicit;
  const service = params.creator.service.trim().toLowerCase();
  const creatorId = params.creator.creatorId.trim();
  if ((service === "fanbox" || service === "pixiv") && NUMERIC_ID_REGEX.test(creatorId)) return creatorId;
  const p = params.profile;
  if (p) {
    for (const link of p.links) {
      const ls = link.service.trim().toLowerCase(), lid = link.id.trim();
      if ((ls === "fanbox" || ls === "pixiv") && NUMERIC_ID_REGEX.test(lid)) return lid;
    }
    const fromUrl = extractPixivUidFromText(p.url);
    if (fromUrl) return fromUrl;
    for (const ann of p.announcements) {
      const fromAnn = extractPixivUidFromText(ann.content);
      if (fromAnn) return fromAnn;
    }
  }
  return null;
}

export function creatorLinkTargetUrl(params: { readonly link: SourceCreatorLink; readonly profileUrl?: string | null }): string | null {
  const svc = params.link.service.trim().toLowerCase(), lid = params.link.id.trim();
  if (!svc || !lid) return null;
  if (svc === "fanbox" && NUMERIC_ID_REGEX.test(lid)) return `https://www.pixiv.net/users/${lid}`;
  try {
    const parsed = new URL((params.profileUrl ?? "").trim());
    if (parsed.protocol && parsed.host) return `${parsed.protocol}//${parsed.host}/${svc}/user/${lid}`;
  } catch { /* ignore invalid profileUrl */ }
  return null;
}

export function extractCreatorReportMetadata(params: {
  readonly creator: CreatorRef;
  readonly profile: CreatorProfile;
}): { readonly bio: string; readonly urls: string[]; readonly aliases: string[] } {
  const seenUrls = new Set<string>(), urls: string[] = [];
  const addUrl = (raw: string) => {
    const clean = raw.trim().replace(/[.,;!?)\]]+$/, "");
    if (clean && !seenUrls.has(clean)) { seenUrls.add(clean); urls.push(clean); }
  };
  if (params.profile.url.trim()) addUrl(params.profile.url);
  const pid = resolveCreatorPixivUserId(params);
  if (pid) addUrl(`https://www.pixiv.net/users/${pid}`);
  for (const link of params.profile.links) {
    const svc = link.service.trim().toLowerCase(), lid = link.id.trim();
    if (svc === "fanbox" && NUMERIC_ID_REGEX.test(lid)) {
      addUrl(`https://www.pixiv.net/users/${lid}`);
      if (link.publicId.trim()) addUrl(`https://${link.publicId.trim()}.fanbox.cc`);
    } else if (svc === "patreon" && lid) addUrl(`https://www.patreon.com/user?u=${lid}`);
    else if (svc === "fantia" && lid) addUrl(`https://fantia.jp/fanclubs/${lid}`);
    else if (svc === "boosty" && lid) addUrl(`https://boosty.to/${lid}`);
    else if (svc === "gumroad" && lid) addUrl(`https://${lid}.gumroad.com`);
    else if (svc === "subscribestar" && lid) addUrl(`https://www.subscribestar.com/${lid}`);
    else if (svc === "dlsite" && lid) addUrl(`https://www.dlsite.com/home/circle/profile/=/maker_id/${lid}.html`);
    const target = creatorLinkTargetUrl({ link, profileUrl: params.profile.url });
    if (target) addUrl(target);
  }
  const bioParts: string[] = [];
  for (const ann of params.profile.announcements) {
    const text = ann.content.trim();
    if (!text) continue;
    if (bioParts.length < 3) bioParts.push(text);
    for (const m of text.matchAll(HTTP_URL_REGEX)) if (m[0]) addUrl(m[0]);
  }
  const seenAliases = new Set<string>(), aliases: string[] = [];
  const addAlias = (raw: string) => {
    const clean = raw.trim();
    if (clean && !seenAliases.has(clean)) { seenAliases.add(clean); aliases.push(clean); }
  };
  addAlias(params.profile.name); addAlias(params.profile.displayName);
  for (const link of params.profile.links) addAlias(link.name);
  return { bio: bioParts.join("\n\n"), urls, aliases };
}

// ---------------------------------------------------------------------------
// creator_profile_page.dart
// ---------------------------------------------------------------------------

export enum CreatorProfileSection {
  all = "all",
  images = "images",
  video = "video",
  attachments = "attachments",
  text = "text",
  announcements = "announcements",
}

export interface CreatorProfilePageProps {
  readonly catalog: CreatorCatalogCapability;
  readonly creator: CreatorRef;
  readonly onOpenWork: (work: MediaWork, all: readonly MediaWork[]) => void;
  readonly initialName?: string;
  readonly onPlayVideo?: (work: MediaWork) => void;
  readonly onOpenLink?: (url: string) => void;
  readonly onDownloadWorks?: (works: readonly MediaWork[]) => void;
  readonly initialWorkspaceConfig?: VenireTopWorkspaceConfig;
  readonly persistWorkspaceConfig?: boolean;
  readonly onBack?: () => void;
  readonly isFavorite?: boolean;
  readonly onToggleFavorite?: () => void;
  readonly pixivUserId?: string;
  readonly onOpenPixiv?: (pixivUserId: string | null) => void;
  readonly onTapCreatorLink?: (url: string) => void;
  readonly onProfileLoaded?: (bio: string, urls: readonly string[], aliases: readonly string[]) => void;
}

const PAGE_SIZE = 50;
function serviceLabelOf(service: string): string {
  const lower = service.toLowerCase();
  for (const s of Object.values(CreatorArchiveService)) {
    if (s.toLowerCase() === lower) return CreatorArchiveServiceLabels[s];
  }
  return service;
}
function formatRelativeDate(d: Date): string {
  const diffMs = Date.now() - d.getTime();
  if (diffMs >= 0 && diffMs < 3600e3) return "刚刚";
  if (diffMs >= 0 && diffMs < 86400e3) return `${Math.floor(diffMs / 3600e3)} 小时前`;
  if (diffMs >= 0 && diffMs < 7 * 86400e3) return `${Math.floor(diffMs / 86400e3)} 天前`;
  const two = (v: number) => String(v).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
function extractUrls(text: string): string[] {
  const seen = new Set<string>();
  for (const m of text.matchAll(PROFILE_URL_REGEX)) {
    if (m[0]) seen.add(m[0].replace(/[.,)]+$/, ""));
  }
  return Array.from(seen);
}

export function CreatorProfilePage(props: CreatorProfilePageProps): JSX.Element {
  const colors = useVenireExpressiveTheme()().colors;
  const profile = signal<CreatorProfile | null>(null);
  const profileError = signal<string | null>(null);
  const filter = signal<CreatorWorkFilter>(CreatorWorkFilter.all);
  const localFilter = signal<CreatorCollectionFilter>(CreatorCollectionFilter.empty);
  const layoutMode = signal<CreatorLayoutMode>(CreatorLayoutMode.masonry);
  const showAnnouncements = signal<boolean>(false);
  const showProfileCard = signal<boolean>(true);
  const workspaceConfig = signal<VenireTopWorkspaceConfig>(props.initialWorkspaceConfig ?? new VenireTopWorkspaceConfig());
  const works = signal<readonly MediaWork[]>([]);
  const nextOffset = signal<number>(0);
  const loading = signal<boolean>(false);
  const hasMore = signal<boolean>(true);
  const worksError = signal<string | null>(null);
  const selectionMode = signal<boolean>(false);
  const selected = signal<ReadonlySet<string>>(new Set());
  const favorites = signal<ReadonlySet<CreatorRef>>(new Set());
  const textPostModal = signal<MediaWork | null>(null);
  const statusToast = signal<string | null>(null);
  let generation = 0;
  let disposed = false;

  const selecting = computed(() => selectionMode() || selected().size > 0);
  const canDownload = computed(() => props.onDownloadWorks !== undefined || VenireCreatorPageHost.canDownloadWorks);
  const visibleWorks = computed(() => applyCreatorCollectionFilter(works(), localFilter()));
  const activeSection = computed<CreatorProfileSection>(() => {
    if (showAnnouncements()) return CreatorProfileSection.announcements;
    const f = filter();
    return f === CreatorWorkFilter.images ? CreatorProfileSection.images
      : f === CreatorWorkFilter.video ? CreatorProfileSection.video
        : f === CreatorWorkFilter.attachments ? CreatorProfileSection.attachments
          : f === CreatorWorkFilter.text ? CreatorProfileSection.text : CreatorProfileSection.all;
  });
  const creatorName = computed(() => profile()?.effectiveName ?? props.initialName ?? props.creator.creatorId);
  const isFav = computed(() => {
    if (props.isFavorite !== undefined) return props.isFavorite;
    for (const r of favorites()) if (r.equals(props.creator)) return true;
    return false;
  });

  const loadProfile = async () => {
    try {
      const p = await props.catalog.fetchCreator(props.creator);
      if (disposed) return;
      profile.set(p); profileError.set(null);
      if (props.onProfileLoaded) {
        const meta = extractCreatorReportMetadata({ creator: props.creator, profile: p });
        props.onProfileLoaded(meta.bio, meta.urls, meta.aliases);
      }
    } catch (e) { if (!disposed) profileError.set(String(e)); }
  };
  const loadMore = async () => {
    if (loading() || !hasMore() || showAnnouncements()) return;
    const gen = generation; loading.set(true);
    try {
      let added = 0;
      while (added === 0 && hasMore() && !disposed && gen === generation) {
        const page = await props.catalog.fetchWorks(props.creator, { offset: nextOffset(), filter: filter() });
        if (disposed || gen !== generation) return;
        nextOffset.set(nextOffset() + PAGE_SIZE); hasMore.set(page.hasMore);
        works.set([...works(), ...page.items]); added += page.items.length;
      }
    } catch (e) { if (!disposed && gen === generation) worksError.set(String(e)); }
    finally { if (!disposed && gen === generation) loading.set(false); }
  };
  const reloadWorks = async () => {
    generation += 1; works.set([]); selectionMode.set(false); selected.set(new Set());
    nextOffset.set(0); hasMore.set(true); worksError.set(null);
    await loadMore();
  };
  const selectSection = (section: CreatorProfileSection) => {
    if (section === CreatorProfileSection.announcements) { showAnnouncements.set(true); return; }
    const nextFilter = section === CreatorProfileSection.images ? CreatorWorkFilter.images
      : section === CreatorProfileSection.video ? CreatorWorkFilter.video
        : section === CreatorProfileSection.attachments ? CreatorWorkFilter.attachments
          : section === CreatorProfileSection.text ? CreatorWorkFilter.text : CreatorWorkFilter.all;
    if (!showAnnouncements() && filter() === nextFilter) return;
    filter.set(nextFilter); showAnnouncements.set(false); void reloadWorks();
  };
  const toggleSelect = (w: MediaWork) => {
    selectionMode.set(true);
    const next = new Set(selected());
    if (!next.delete(w.id)) next.add(w.id);
    selected.set(next);
  };
  const exitSelection = () => { selectionMode.set(false); selected.set(new Set()); };
  const downloadSelected = async () => {
    const picked = visibleWorks().filter((w) => selected().has(w.id));
    if (picked.length === 0) return;
    if (props.onDownloadWorks) props.onDownloadWorks(picked);
    else if (VenireCreatorPageHost.canDownloadWorks) await VenireCreatorPageHost.downloadWorks(picked);
    else return;
    exitSelection(); statusToast.set(`已将 ${picked.length} 个作品加入下载队列`);
  };
  const openWork = (w: MediaWork) => {
    if (selecting()) { toggleSelect(w); return; }
    if (isCreatorWorkVideo(w) && props.onPlayVideo) { props.onPlayVideo(w); return; }
    if (isCreatorWorkTextPost(w)) { textPostModal.set(w); return; }
    props.onOpenWork(w, visibleWorks());
  };

  void (async () => {
    try {
      for await (const next of props.catalog.watchFavorites()) {
        if (disposed) break;
        favorites.set(next);
      }
    } catch { /* ignore closed favorite stream */ }
  })();
  cleanup(() => { disposed = true; });
  void loadProfile(); void reloadWorks();

  const tabs = computed<VenireTopWorkspaceTabOption<CreatorProfileSection>[]>(() => {
    const annCount = profile()?.announcements.length ?? 0;
    const out: VenireTopWorkspaceTabOption<CreatorProfileSection>[] = [
      { key: "creator_profile_filter_all", value: CreatorProfileSection.all, label: CreatorWorkFilterLabel[CreatorWorkFilter.all], icon: "dashboard" },
      { key: "creator_profile_filter_images", value: CreatorProfileSection.images, label: CreatorWorkFilterLabel[CreatorWorkFilter.images], icon: "palette" },
      { key: "creator_profile_filter_video", value: CreatorProfileSection.video, label: CreatorWorkFilterLabel[CreatorWorkFilter.video], icon: "playCircle" },
      { key: "creator_profile_filter_attachments", value: CreatorProfileSection.attachments, label: CreatorWorkFilterLabel[CreatorWorkFilter.attachments], icon: "attach" },
      { key: "creator_profile_filter_text", value: CreatorProfileSection.text, label: CreatorWorkFilterLabel[CreatorWorkFilter.text], icon: "textShort" },
    ];
    if (annCount > 0) out.push({ key: "creator_profile_filter_announcements", value: CreatorProfileSection.announcements, label: "公告", badgeText: String(annCount), icon: "bell" });
    return out;
  });

  const actionSpecs = computed<VenireTopWorkspaceActionSpec[]>(() => {
    const p = profile();
    const originUrl = p?.url ?? "";
    const resolvedUid = resolveCreatorPixivUserId({ creator: props.creator, profile: p, explicitPixivUserId: props.pixivUserId });
    return [
      ...(!showAnnouncements() ? [
        { id: "layout", key: "creator_profile_layout_mode", label: `布局：${CreatorLayoutModeLabels[layoutMode()]}`, tooltip: `切换布局（当前：${CreatorLayoutModeLabels[layoutMode()]}）`, icon: layoutMode() === CreatorLayoutMode.masonry ? "dashboard" as VenireGlyphName : layoutMode() === CreatorLayoutMode.grid ? "gridView" as VenireGlyphName : "viewAgenda" as VenireGlyphName, onPressed: () => layoutMode.set(nextCreatorLayoutMode(layoutMode())) },
        { id: "filter", key: "creator_profile_collection_filter", label: localFilter().isActive ? `筛选 (${localFilter().activeCount})` : "筛选作品", tooltip: "筛选作品与标签", selected: localFilter().isActive, icon: "sliders" as VenireGlyphName, onPressed: () => { void showCreatorCollectionFilterSheet({ initialFilter: localFilter(), title: creatorName(), totalCount: works().length, tagFacets: buildCreatorTagFacets({ profileTags: p?.tags ?? [], works: works() }), onApply: (next) => { localFilter.set(next); selected.set(new Set()); } }); } },
      ] : []),
      ...(!showAnnouncements() && canDownload() ? [{ id: "select", key: "creator_profile_select_mode", label: "多选", tooltip: "多选批量操作", selected: selecting(), enabled: visibleWorks().length > 0 || selecting(), icon: "checklist" as VenireGlyphName, onPressed: () => { selectionMode.set(!selectionMode()); if (!selectionMode()) selected.set(new Set()); } }] : []),
      { id: "favorite", key: "creator_profile_favorite", label: isFav() ? "取消收藏" : "收藏画师", tooltip: isFav() ? "取消收藏" : "收藏", selected: isFav(), icon: "star" as VenireGlyphName, onPressed: props.onToggleFavorite ?? (() => { void props.catalog.toggleFavorite(props.creator); }) },
      ...(props.onOpenPixiv ? [{ id: "open_pixiv", key: "creator_profile_action_pixiv", label: resolvedUid ? "跳转 Pixiv" : "Pixiv 搜作者", tooltip: resolvedUid ? `跳转 Pixiv (UID: ${resolvedUid})` : "在 Pixiv 搜索该画师", selected: Boolean(resolvedUid), icon: (resolvedUid ? "pixiv" : "pixivSearch") as VenireGlyphName, onPressed: () => props.onOpenPixiv?.(resolvedUid) }] : []),
      ...(props.onOpenLink && originUrl ? [{ id: "open_origin", key: "creator_profile_open_origin", label: "打开原站", tooltip: "打开原站", icon: "openExternal" as VenireGlyphName, onPressed: () => props.onOpenLink?.(originUrl) }] : []),
      { id: "refresh", key: "creator_profile_refresh", label: "刷新", tooltip: "刷新", icon: "refresh" as VenireGlyphName, onPressed: () => { void loadProfile(); void reloadWorks(); } },
      { id: "profile_card", key: "creator_profile_toggle_card", label: showProfileCard() ? "收起画师资料卡" : "展开画师资料卡", tooltip: showProfileCard() ? "收起画师资料卡" : "展开画师资料卡", selected: showProfileCard(), icon: "account" as VenireGlyphName, defaultPlacement: VenireTopWorkspaceItemPlacement.overflow, onPressed: () => showProfileCard.set(!showProfileCard()) },
    ];
  });

  const badgeStyle: ViewStyle = { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: colors.secondaryContainer };
  const avatarFallback: ViewStyle = { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primaryContainer, alignItems: "center", justifyContent: "center" };

  return (
    <Scroll testID="creator_profile_page" class="flex-1 w-full" contentClass="px-3 pt-3 pb-24 gap-3">
      {selecting() ? (
        <View class="flex-row items-center justify-between gap-2">
          <View class="flex-row items-center gap-2">
            <IconButton accessibilityLabel="取消选择" variant="tonal" size={36} onPress={exitSelection}><VenireGlyph name="close" size={18} color={() => colors.onSurface} /></IconButton>
            <Text class="text-lg font-extrabold" style={{ color: colors.onSurface }}>{`已选 ${selected().size} 项`}</Text>
          </View>
          <View class="flex-row items-center gap-1.5">
            <IconButton accessibilityLabel="全选或取消全选" variant="text" size={36} onPress={() => {
              const ids = visibleWorks().map((w) => w.id);
              const all = ids.length > 0 && ids.every((id) => selected().has(id));
              const next = new Set(selected());
              for (const id of ids) { if (all) next.delete(id); else next.add(id); }
              selected.set(next);
            }}><VenireGlyph name="selectAll" size={18} color={() => colors.onSurface} /></IconButton>
            {canDownload() ? <IconButton testID="creator_profile_bulk_download" accessibilityLabel="批量下载" variant="tonal" size={36} disabled={selected().size === 0} onPress={() => { void downloadSelected(); }}><VenireGlyph name="download" size={18} color={() => colors.onPrimaryContainer} /></IconButton> : null}
          </View>
        </View>
      ) : (
        <View testID="creator_profile_top_workspace" class="gap-2">
          <View class="flex-row items-center justify-between gap-2">
            <View class="flex-row items-center gap-2">
              {props.onBack ? <IconButton accessibilityLabel="返回" variant="tonal" size={36} onPress={props.onBack}><VenireGlyph name="arrowBack" size={18} color={() => colors.onSurface} /></IconButton> : null}
              <View class="gap-0.5">
                <Text class="text-xl font-extrabold" style={{ color: colors.onSurface }}>{creatorName()}</Text>
                <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{serviceLabelOf(props.creator.service)}</Text>
              </View>
            </View>
            <View class="flex-row items-center gap-1">
              {actionSpecs().slice(0, 5).map((a) => (
                <IconButton testID={a.key} accessibilityLabel={a.tooltip} variant={a.selected ? "tonal" : "text"} size={34} disabled={a.enabled === false || !a.onPressed} onPress={() => a.onPressed?.()}>
                  <VenireGlyph name={a.icon} size={18} filled={a.id === "favorite" && Boolean(a.selected)} color={() => (a.selected ? colors.primary : colors.onSurface)} />
                </IconButton>
              ))}
            </View>
          </View>
          <Scroll horizontal contentClass="flex-row gap-1.5">
            {tabs().map((t) => <Chip testID={t.key} variant="filter" label={t.badgeText ? `${t.label} (${t.badgeText})` : t.label} selected={activeSection() === t.value} onPress={() => selectSection(t.value)} />)}
          </Scroll>
        </View>
      )}
      {statusToast() ? (
        <View style={{ padding: 10, borderRadius: 12, backgroundColor: colors.primaryContainer }} class="flex-row items-center justify-between">
          <Text class="text-xs font-semibold" style={{ color: colors.onPrimaryContainer }}>{statusToast()}</Text>
          <Button variant="text" label="知道了" accessibilityLabel="关闭提示" onPress={() => statusToast.set(null)} />
        </View>
      ) : null}
      {showProfileCard() ? (
        <View class="gap-2">
          {profileError() && !profile() ? (
            <View style={{ padding: 12, borderRadius: 14, backgroundColor: colors.error, gap: 6 }}>
              <Text class="text-sm font-bold" style={{ color: colors.onError }}>画师资料加载失败</Text>
              <Text class="text-xs" style={{ color: colors.onError }}>{profileError()}</Text>
              <Button variant="tonal" label="重试" accessibilityLabel="重试加载画师资料" onPress={() => { void loadProfile(); }} />
            </View>
          ) : null}
          <Card variant="filled" containerColor="surfaceContainerLow" shape="large">
            <View class="p-3 gap-2.5">
              <View class="flex-row items-center gap-3">
                {profile()?.avatarUrl ? <Image src={profile()!.avatarUrl} style={{ width: 60, height: 60, borderRadius: 30 }} /> : <View style={avatarFallback}><Text class="text-xl font-bold" style={{ color: colors.onPrimaryContainer }}>{creatorName().slice(0, 1).toUpperCase()}</Text></View>}
                <View class="flex-1 gap-1">
                  <Text class="text-base font-extrabold" style={{ color: colors.onSurface }}>{creatorName()}</Text>
                  <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`${serviceLabelOf(props.creator.service)} · ID ${props.creator.creatorId}`}</Text>
                  <View class="flex-row flex-wrap gap-1.5">
                    {profile()?.postCount != null ? <View style={badgeStyle}><Text class="text-xs font-bold" style={{ color: colors.onSecondaryContainer }}>{`${profile()!.postCount} 帖`}</Text></View> : null}
                    {profile()?.updatedAt ? <View style={badgeStyle}><Text class="text-xs" style={{ color: colors.onSecondaryContainer }}>{`更新 ${formatRelativeDate(profile()!.updatedAt!)}`}</Text></View> : null}
                    {(profile()?.tags.length ?? 0) > 0 ? <View style={badgeStyle}><Text class="text-xs" style={{ color: colors.onSecondaryContainer }}>{`${profile()!.tags.length} 个标签`}</Text></View> : null}
                  </View>
                </View>
              </View>
              {(profile()?.links.length ?? 0) > 0 ? (
                <View class="flex-row flex-wrap gap-1.5">
                  {profile()!.links.map((link) => {
                    const svc = link.service.trim().toLowerCase(), lid = link.id.trim();
                    const isPixivLink = (svc === "fanbox" || svc === "pixiv") && NUMERIC_ID_REGEX.test(lid) && Boolean(props.onOpenPixiv);
                    const target = creatorLinkTargetUrl({ link, profileUrl: profile()?.url });
                    return <Chip variant="assist" label={`${serviceLabelOf(link.service)} · ${link.name} (${link.id})`} onPress={() => { if (isPixivLink) props.onOpenPixiv?.(lid); else if (target) (props.onTapCreatorLink ?? props.onOpenLink)?.(target); }} />;
                  })}
                </View>
              ) : null}
            </View>
          </Card>
        </View>
      ) : null}
      {!showAnnouncements() && localFilter().isActive ? (
        <CreatorActiveFilterChips filter={localFilter()} totalCount={works().length} filteredCount={visibleWorks().length} onChanged={(next) => { localFilter.set(next); selected.set(new Set()); }} />
      ) : null}
      {showAnnouncements() ? (
        <View class="gap-2">
          {(profile()?.announcements ?? []).map((a) => (
            <Card variant="filled" containerColor="surfaceContainerLow" shape="medium">
              <View class="p-3 gap-1.5">
                {a.addedAt ? <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{formatRelativeDate(a.addedAt)}</Text> : null}
                <Text class="text-sm" style={{ color: colors.onSurface }}>{a.content}</Text>
              </View>
            </Card>
          ))}
        </View>
      ) : worksError() && works().length === 0 ? (
        <View style={{ padding: 14, borderRadius: 14, backgroundColor: colors.error, gap: 6 }}>
          <Text class="text-sm font-bold" style={{ color: colors.onError }}>作品加载失败</Text>
          <Text class="text-xs" style={{ color: colors.onError }}>{worksError()}</Text>
          <Button variant="tonal" label="重试" accessibilityLabel="重试加载作品" onPress={() => { void reloadWorks(); }} />
        </View>
      ) : !loading() && works().length === 0 ? (
        <View style={{ padding: 20, borderRadius: 16, backgroundColor: colors.surfaceContainerHigh, alignItems: "center", gap: 6 }}>
          <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{`这里还没有${CreatorWorkFilterLabel[filter()]}内容`}</Text>
        </View>
      ) : !loading() && visibleWorks().length === 0 && localFilter().isActive ? (
        <View style={{ padding: 20, borderRadius: 16, backgroundColor: colors.surfaceContainerHigh, alignItems: "center", gap: 8 }}>
          <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>当前筛选条件暂无匹配作品</Text>
          <Button variant="text" label="清除筛选" accessibilityLabel="清除当前筛选条件" onPress={() => { localFilter.set(CreatorCollectionFilter.empty); selected.set(new Set()); }} />
        </View>
      ) : (
        <View class="gap-2">
          <View class={layoutMode() === CreatorLayoutMode.stream ? "gap-2.5" : "flex-row flex-wrap gap-2.5"}>
            {visibleWorks().map((w) => {
              const isSelected = selected().has(w.id), isText = isCreatorWorkTextPost(w), isVid = isCreatorWorkVideo(w);
              const attCount = creatorWorkAttachmentCount(w);
              return (
                <Card variant="filled" containerColor={isSelected ? "primaryContainer" : "surfaceContainerLow"} shape="medium">
                  <View role="button" accessibilityLabel={`打开作品 ${w.title || w.id}`} onPress={() => openWork(w)} style={{ width: layoutMode() === CreatorLayoutMode.stream ? 640 : 210, padding: 8, gap: 6 }}>
                    {isText ? (
                      <View style={{ padding: 10, borderRadius: 10, backgroundColor: colors.secondaryContainer }}><Text class="text-xs" style={{ color: colors.onSecondaryContainer }}>{w.description.trim().slice(0, 140)}</Text></View>
                    ) : w.previewUrl ? (
                      <Image src={w.previewUrl} style={{ width: "100%", height: 150, borderRadius: 10 }} />
                    ) : (
                      <View style={{ width: "100%", height: 120, borderRadius: 10, backgroundColor: colors.surfaceContainerHighest, alignItems: "center", justifyContent: "center" }}>
                        <VenireGlyph name={isVid ? "playCircle" : "attach"} size={22} color={() => colors.onSurfaceVariant} />
                      </View>
                    )}
                    <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{w.title || "未命名作品"}</Text>
                    <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{[w.publishedAt ? formatRelativeDate(w.publishedAt) : "", w.pageCount > 1 ? `${w.pageCount}P` : "", attCount > 0 ? `${attCount} 附件` : "", isVid ? "视频" : ""].filter(Boolean).join(" · ")}</Text>
                  </View>
                </Card>
              );
            })}
          </View>
          {hasMore() ? <Button variant="tonal" label={loading() ? "加载中..." : "加载更多作品"} accessibilityLabel="加载更多作品" disabled={loading()} onPress={() => { void loadMore(); }} /> : null}
        </View>
      )}
      {textPostModal() ? (
        <Card variant="filled" containerColor="surfaceContainerHigh" shape="large">
          <View class="p-4 gap-2">
            <View class="flex-row items-center justify-between">
              <Text class="text-base font-bold" style={{ color: colors.onSurface }}>{textPostModal()!.title}</Text>
              <IconButton accessibilityLabel="关闭文字帖" variant="text" size={32} onPress={() => textPostModal.set(null)}><VenireGlyph name="close" size={16} color={() => colors.onSurface} /></IconButton>
            </View>
            <Divider />
            <Text class="text-sm" style={{ color: colors.onSurface }}>{textPostModal()!.description}</Text>
            {props.onOpenLink ? (
              <View class="flex-row flex-wrap gap-1.5">
                {extractUrls(textPostModal()!.description).map((url) => <Chip variant="assist" label={url} onPress={() => props.onOpenLink?.(url)} />)}
              </View>
            ) : null}
          </View>
        </Card>
      ) : null}
    </Scroll>
  );
}
