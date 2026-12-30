/**
 * 1:1 Flutter -> NSH parity port for `flutter/modules/module_prisma/lib/src/creator_ui/`:
 * - `creator_profile_filter.dart`
 * - `creator_profile_filter_sheet.dart`
 * - `creator_list_page.dart`
 */
import { Image, Scroll, Text, View, cleanup, computed, signal, type JSX, type ViewStyle } from "nsh";
import { Button, Card, Chip, Divider, IconButton, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  CreatorArchiveService, CreatorCatalogSort, CreatorCatalogSortLabel,
  CreatorQuery, CreatorRef, CreatorSummary,
  type CreatorCatalogCapability, type CreatorWorkSearchCapability,
} from "../venire_source_contracts/creator_catalog";
import { CreatorArchiveServiceLabels, MediaWork, MediaWorkKind, SourceCreatorTag } from "../venire_source_contracts/source_models";

// ---------------------------------------------------------------------------
// 1. creator_profile_filter.dart
// ---------------------------------------------------------------------------

export enum CreatorMediaFilter { all = "all", images = "images", video = "video", attachments = "attachments", multiPage = "multiPage", text = "text" }
export const CreatorMediaFilterLabels: Readonly<Record<CreatorMediaFilter, string>> = Object.freeze({
  [CreatorMediaFilter.all]: "全部", [CreatorMediaFilter.images]: "仅图片", [CreatorMediaFilter.video]: "含视频",
  [CreatorMediaFilter.attachments]: "含附件", [CreatorMediaFilter.multiPage]: "多图集", [CreatorMediaFilter.text]: "文字帖",
});

export enum CreatorRatioFilter { all = "all", landscape = "landscape", portrait = "portrait", square = "square" }
export const CreatorRatioFilterLabels: Readonly<Record<CreatorRatioFilter, string>> = Object.freeze({
  [CreatorRatioFilter.all]: "不限", [CreatorRatioFilter.landscape]: "横图", [CreatorRatioFilter.portrait]: "竖图", [CreatorRatioFilter.square]: "方形",
});

export enum CreatorTimeRangeFilter { all = "all", h24 = "h24", d7 = "d7", m1 = "m1", y1 = "y1" }
export const CreatorTimeRangeFilterLabels: Readonly<Record<CreatorTimeRangeFilter, string>> = Object.freeze({
  [CreatorTimeRangeFilter.all]: "不限", [CreatorTimeRangeFilter.h24]: "24h", [CreatorTimeRangeFilter.d7]: "1周", [CreatorTimeRangeFilter.m1]: "1月", [CreatorTimeRangeFilter.y1]: "1年",
});

export enum CreatorCollectionSort { defaultOrder = "defaultOrder", newest = "newest", oldest = "oldest", mostPages = "mostPages", mostAttachments = "mostAttachments" }
export const CreatorCollectionSortLabels: Readonly<Record<CreatorCollectionSort, string>> = Object.freeze({
  [CreatorCollectionSort.defaultOrder]: "默认顺序", [CreatorCollectionSort.newest]: "最新发布",
  [CreatorCollectionSort.oldest]: "最早发布", [CreatorCollectionSort.mostPages]: "页数最多", [CreatorCollectionSort.mostAttachments]: "附件最多",
});

export enum CreatorLayoutMode { masonry = "masonry", grid = "grid", stream = "stream" }
export const CreatorLayoutModeLabels: Readonly<Record<CreatorLayoutMode, string>> = Object.freeze({
  [CreatorLayoutMode.masonry]: "瀑布流", [CreatorLayoutMode.grid]: "网格", [CreatorLayoutMode.stream]: "信息流",
});
export function nextCreatorLayoutMode(mode: CreatorLayoutMode): CreatorLayoutMode {
  return mode === CreatorLayoutMode.masonry ? CreatorLayoutMode.grid : mode === CreatorLayoutMode.grid ? CreatorLayoutMode.stream : CreatorLayoutMode.masonry;
}

export interface CreatorCollectionFilterInit {
  readonly query?: string; readonly tag?: string | null; readonly media?: CreatorMediaFilter;
  readonly ratio?: CreatorRatioFilter; readonly timeRange?: CreatorTimeRangeFilter; readonly sort?: CreatorCollectionSort;
}

export class CreatorCollectionFilter {
  static readonly empty = new CreatorCollectionFilter();
  readonly query: string; readonly tag: string | null; readonly media: CreatorMediaFilter;
  readonly ratio: CreatorRatioFilter; readonly timeRange: CreatorTimeRangeFilter; readonly sort: CreatorCollectionSort;

  constructor(init: CreatorCollectionFilterInit = {}) {
    this.query = init.query ?? ""; this.tag = init.tag ?? null;
    this.media = init.media ?? CreatorMediaFilter.all; this.ratio = init.ratio ?? CreatorRatioFilter.all;
    this.timeRange = init.timeRange ?? CreatorTimeRangeFilter.all; this.sort = init.sort ?? CreatorCollectionSort.defaultOrder;
  }

  get isActive(): boolean { return this.activeCount > 0; }
  get activeCount(): number {
    return (this.query.trim().length > 0 ? 1 : 0) + (this.tag !== null && this.tag.trim().length > 0 ? 1 : 0)
      + (this.media !== CreatorMediaFilter.all ? 1 : 0) + (this.ratio !== CreatorRatioFilter.all ? 1 : 0)
      + (this.timeRange !== CreatorTimeRangeFilter.all ? 1 : 0) + (this.sort !== CreatorCollectionSort.defaultOrder ? 1 : 0);
  }
  get summaryChips(): ReadonlyArray<readonly [string, string]> {
    const out: Array<readonly [string, string]> = [];
    if (this.query.trim().length > 0) out.push(["query", `“${this.query.trim()}”`]);
    if (this.tag !== null && this.tag.trim().length > 0) out.push(["tag", `#${this.tag.trim()}`]);
    if (this.media !== CreatorMediaFilter.all) out.push(["media", CreatorMediaFilterLabels[this.media]]);
    if (this.ratio !== CreatorRatioFilter.all) out.push(["ratio", CreatorRatioFilterLabels[this.ratio]]);
    if (this.timeRange !== CreatorTimeRangeFilter.all) out.push(["time", CreatorTimeRangeFilterLabels[this.timeRange]]);
    if (this.sort !== CreatorCollectionSort.defaultOrder) out.push(["sort", CreatorCollectionSortLabels[this.sort]]);
    return out;
  }
  copyWith(patch: { readonly query?: string; readonly tag?: string | null; readonly clearTag?: boolean; readonly media?: CreatorMediaFilter; readonly ratio?: CreatorRatioFilter; readonly timeRange?: CreatorTimeRangeFilter; readonly sort?: CreatorCollectionSort }): CreatorCollectionFilter {
    return new CreatorCollectionFilter({
      query: patch.query ?? this.query, tag: patch.clearTag ? null : (patch.tag ?? this.tag),
      media: patch.media ?? this.media, ratio: patch.ratio ?? this.ratio,
      timeRange: patch.timeRange ?? this.timeRange, sort: patch.sort ?? this.sort,
    });
  }
  clearDimension(key: string): CreatorCollectionFilter {
    if (key === "query") return this.copyWith({ query: "" });
    if (key === "tag") return this.copyWith({ clearTag: true });
    if (key === "media") return this.copyWith({ media: CreatorMediaFilter.all });
    if (key === "ratio") return this.copyWith({ ratio: CreatorRatioFilter.all });
    if (key === "time") return this.copyWith({ timeRange: CreatorTimeRangeFilter.all });
    if (key === "sort") return this.copyWith({ sort: CreatorCollectionSort.defaultOrder });
    return this;
  }
  equals(other: unknown): boolean {
    return this === other || (other instanceof CreatorCollectionFilter && this.query === other.query && this.tag === other.tag && this.media === other.media && this.ratio === other.ratio && this.timeRange === other.timeRange && this.sort === other.sort);
  }
  get hashCode(): number {
    const raw = `${this.query}\0${this.tag ?? ""}\0${this.media}\0${this.ratio}\0${this.timeRange}\0${this.sort}`;
    let h = 2166136261;
    for (let i = 0; i < raw.length; i += 1) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
}

export function isCreatorWorkVideo(w: MediaWork): boolean {
  return w.kind === MediaWorkKind.audioVideo || w.attachments.some((a) => a.kind === "video");
}
export function creatorWorkAttachmentCount(w: MediaWork): number {
  return w.attachments.filter((a) => a.kind !== "photo" && a.kind !== "gif").length;
}
export function isCreatorWorkTextPost(w: MediaWork): boolean {
  return w.previewUrl.length === 0 && w.originalUrl.length === 0 && w.description.trim().length > 0;
}

export interface CreatorTagFacet { readonly tag: string; readonly count: number; }

export function buildCreatorTagFacets(params: { readonly profileTags?: readonly SourceCreatorTag[]; readonly works?: readonly MediaWork[] } = {}): CreatorTagFacet[] {
  const counts = new Map<string, { display: string; count: number }>();
  for (const t of params.profileTags ?? []) {
    const name = t.tag.trim();
    if (!name) continue;
    const key = name.toLowerCase(), prev = counts.get(key), nextCount = t.postCount > 0 ? t.postCount : 1;
    if (!prev || nextCount > prev.count) counts.set(key, { display: name, count: nextCount });
  }
  const hasProfile = counts.size > 0;
  for (const w of params.works ?? []) {
    for (const raw of w.tags) {
      const name = raw.trim();
      if (!name) continue;
      const key = name.toLowerCase(), prev = counts.get(key);
      if (!hasProfile) counts.set(key, { display: prev?.display ?? name, count: (prev?.count ?? 0) + 1 });
      else if (!prev) counts.set(key, { display: name, count: 1 });
    }
  }
  return Array.from(counts.values()).map((e) => ({ tag: e.display, count: e.count })).sort((a, b) => b.count - a.count);
}

interface ParsedTerm { readonly negate: boolean; readonly term: string; }
function parseQueryTerms(raw: string): ParsedTerm[][] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  return trimmed.split(/\s+OR\s+/i).map((group) => group.split(/\s+/).map((t) => t.trim()).filter(Boolean)
    .map((tok) => tok.startsWith("-") && tok.length > 1 ? { negate: true, term: tok.slice(1).toLowerCase() } : { negate: false, term: tok.toLowerCase() }))
    .filter((g) => g.length > 0);
}
function matchesMedia(w: MediaWork, media: CreatorMediaFilter): boolean {
  if (media === CreatorMediaFilter.images) return !isCreatorWorkVideo(w) && !isCreatorWorkTextPost(w);
  if (media === CreatorMediaFilter.video) return isCreatorWorkVideo(w);
  if (media === CreatorMediaFilter.attachments) return creatorWorkAttachmentCount(w) > 0;
  if (media === CreatorMediaFilter.multiPage) return w.pageCount > 1;
  if (media === CreatorMediaFilter.text) return isCreatorWorkTextPost(w);
  return true;
}
function matchesRatio(w: MediaWork, ratio: CreatorRatioFilter): boolean {
  if (ratio === CreatorRatioFilter.all) return true;
  if (w.aspectRatio <= 0) return false;
  if (ratio === CreatorRatioFilter.landscape) return w.aspectRatio > 1.05;
  if (ratio === CreatorRatioFilter.portrait) return w.aspectRatio < 0.95;
  return w.aspectRatio >= 0.95 && w.aspectRatio <= 1.05;
}
function matchesQuery(w: MediaWork, orGroups: ParsedTerm[][]): boolean {
  const text = [w.title, w.translatedTitle ?? "", w.description, w.tags.join(" "), w.attachments.map((a) => a.name).join(" ")].join(" ").toLowerCase();
  return orGroups.some((group) => group.every((tok) => tok.negate ? !text.includes(tok.term) : text.includes(tok.term)));
}

export function applyCreatorCollectionFilter(items: readonly MediaWork[], filter: CreatorCollectionFilter, options: { readonly now?: Date } = {}): MediaWork[] {
  if (items.length === 0 || !filter.isActive) return [...items];
  const ms = (options.now ?? new Date()).getTime();
  const cutoffMs = filter.timeRange === CreatorTimeRangeFilter.h24 ? ms - 86400e3
    : filter.timeRange === CreatorTimeRangeFilter.d7 ? ms - 7 * 86400e3
      : filter.timeRange === CreatorTimeRangeFilter.m1 ? ms - 30 * 86400e3
        : filter.timeRange === CreatorTimeRangeFilter.y1 ? ms - 365 * 86400e3 : null;
  const targetTag = filter.tag?.trim().toLowerCase() ?? "";
  const orGroups = parseQueryTerms(filter.query);
  const filtered = items.filter((w) =>
    (targetTag.length === 0 || w.tags.some((t) => t.trim().toLowerCase() === targetTag))
    && matchesMedia(w, filter.media) && matchesRatio(w, filter.ratio)
    && (cutoffMs === null || (w.publishedAt !== undefined && w.publishedAt.getTime() >= cutoffMs))
    && (orGroups.length === 0 || matchesQuery(w, orGroups)));
  if (filter.sort === CreatorCollectionSort.newest) filtered.sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0));
  else if (filter.sort === CreatorCollectionSort.oldest) filtered.sort((a, b) => (a.publishedAt?.getTime() ?? 0) - (b.publishedAt?.getTime() ?? 0));
  else if (filter.sort === CreatorCollectionSort.mostPages) filtered.sort((a, b) => b.pageCount - a.pageCount);
  else if (filter.sort === CreatorCollectionSort.mostAttachments) filtered.sort((a, b) => creatorWorkAttachmentCount(b) - creatorWorkAttachmentCount(a));
  return filtered;
}

// ---------------------------------------------------------------------------
// 2. creator_profile_filter_sheet.dart
// ---------------------------------------------------------------------------

export interface CreatorActiveFilterChipsProps {
  readonly filter: CreatorCollectionFilter; readonly totalCount: number; readonly filteredCount: number;
  readonly onChanged: (next: CreatorCollectionFilter) => void;
}
export function CreatorActiveFilterChips(props: CreatorActiveFilterChipsProps): JSX.Element {
  const colors = useVenireExpressiveTheme()().colors;
  const chips = props.filter.summaryChips;
  if (chips.length === 0) return <View style={{ width: 0, height: 0 }} />;
  const badgeStyle: ViewStyle = { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: colors.secondaryContainer };
  return (
    <View testID="creator_collection_active_chips" class="flex-row flex-wrap items-center gap-1.5">
      <View style={badgeStyle}><Text class="text-xs font-bold" style={{ color: colors.onSecondaryContainer }}>{`${props.filteredCount} / ${props.totalCount}`}</Text></View>
      {chips.map(([dimKey, label]) => (
        <Chip testID={`creator_collection_chip_${dimKey}`} variant="filter" label={`${label} ×`} selected onPress={() => props.onChanged(props.filter.clearDimension(dimKey))} />
      ))}
      <Chip testID="creator_collection_reset" variant="assist" label="重置" onPress={() => props.onChanged(CreatorCollectionFilter.empty)} />
    </View>
  );
}

export interface CreatorCollectionFilterSheetOptions {
  readonly initialFilter: CreatorCollectionFilter; readonly onApply: (next: CreatorCollectionFilter) => void;
  readonly title?: string; readonly totalCount?: number; readonly tagFacets?: readonly CreatorTagFacet[]; readonly onClose?: () => void;
}
export interface CreatorCollectionFilterSheetProps extends CreatorCollectionFilterSheetOptions { readonly isDesktopTwoCol?: boolean; }

export function CreatorCollectionFilterSheet(props: CreatorCollectionFilterSheetProps): JSX.Element {
  const colors = useVenireExpressiveTheme()().colors;
  const draft = signal<CreatorCollectionFilter>(props.initialFilter);
  const queryText = signal<string>(props.initialFilter.query);
  const facets = props.tagFacets ?? [];
  const activeCount = computed(() => draft().activeCount);
  const activeTagLower = computed(() => draft().tag?.trim().toLowerCase() ?? "");
  const cardStyle: ViewStyle = { padding: 14, borderRadius: 18, backgroundColor: colors.surfaceContainer, gap: 8 };
  const shellStyle: ViewStyle = { paddingHorizontal: 20, paddingVertical: 16, borderRadius: 28, backgroundColor: colors.surfaceContainerLow, gap: 10, maxHeight: 740 };
  const pillStyle: ViewStyle = { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: activeCount() > 0 ? colors.primaryContainer : colors.surfaceContainerHigh };
  const resetAll = () => { queryText.set(""); draft.set(CreatorCollectionFilter.empty); };

  return (
    <View testID="creator_collection_filter_sheet" style={shellStyle}>
      <View class="flex-row items-center justify-between gap-2">
        <View class="flex-1 flex-row flex-wrap items-center gap-2">
          <Text class="text-lg font-extrabold" style={{ color: colors.onSurface }}>{props.title ? `${props.title} · 集合筛选` : "集合筛选"}</Text>
          <View style={pillStyle}><Text class="text-xs font-bold" style={{ color: activeCount() > 0 ? colors.onPrimaryContainer : colors.onSurfaceVariant }}>{activeCount() > 0 ? `已启用 ${activeCount()} 项` : "未启用筛选"}</Text></View>
          {props.totalCount !== undefined ? <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`已加载 ${props.totalCount} 项`}</Text> : null}
        </View>
        {props.onClose ? <IconButton accessibilityLabel="关闭筛选面板" variant="tonal" size={34} onPress={props.onClose}><VenireGlyph name="close" size={18} color={() => colors.onSurface} /></IconButton> : null}
      </View>
      <TextField testID="creator_collection_filter_query_input" variant="outlined" value={queryText()} placeholder="集合内检索（支持标题、描述、标签、附件名、-排除、OR）" onChange={(e) => { queryText.set(e.value); draft.update((f) => f.copyWith({ query: e.value })); }} />
      <Scroll class="flex-1" contentClass="pb-2">
        <View class={props.isDesktopTwoCol ? "flex-row gap-3.5" : "gap-2.5"}>
          <View class="flex-1 gap-2.5">
            {facets.length > 0 ? (
              <View style={cardStyle}>
                <View class="flex-row items-center justify-between">
                  <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>标签筛选</Text>
                  {activeTagLower() ? <Button variant="text" label="全部" accessibilityLabel="清除标签筛选" onPress={() => draft.update((f) => f.copyWith({ clearTag: true }))} /> : null}
                </View>
                <View class="flex-row flex-wrap gap-1.5">
                  <Chip testID="creator_tag_filter_all" variant="filter" label="全部" selected={!activeTagLower()} onPress={() => draft.update((f) => f.copyWith({ clearTag: true }))} />
                  {facets.slice(0, 24).map((facet) => (
                    <Chip testID={`creator_tag_filter_${facet.tag}`} variant="filter" label={`#${facet.tag} (${facet.count})`} selected={activeTagLower() === facet.tag.toLowerCase()} onPress={() => draft.update((f) => f.tag?.trim().toLowerCase() === facet.tag.toLowerCase() ? f.copyWith({ clearTag: true }) : f.copyWith({ tag: facet.tag }))} />
                  ))}
                </View>
              </View>
            ) : null}
            <View style={cardStyle}>
              <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>排序方式</Text>
              <View class="flex-row flex-wrap gap-1.5">
                {Object.values(CreatorCollectionSort).map((s) => <Chip variant="filter" label={CreatorCollectionSortLabels[s]} selected={draft().sort === s} onPress={() => draft.update((f) => f.copyWith({ sort: s }))} />)}
              </View>
            </View>
            <View style={cardStyle}>
              <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>发布时间</Text>
              <View class="flex-row flex-wrap gap-1.5">
                {Object.values(CreatorTimeRangeFilter).map((tr) => <Chip variant="filter" label={CreatorTimeRangeFilterLabels[tr]} selected={draft().timeRange === tr} onPress={() => draft.update((f) => f.copyWith({ timeRange: tr }))} />)}
              </View>
            </View>
          </View>
          <View class="flex-1 gap-2.5">
            <View style={cardStyle}>
              <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>内容形态</Text>
              <View class="flex-row flex-wrap gap-1.5">
                {Object.values(CreatorMediaFilter).map((m) => <Chip variant="filter" label={CreatorMediaFilterLabels[m]} selected={draft().media === m} onPress={() => draft.update((f) => f.copyWith({ media: m }))} />)}
              </View>
            </View>
            <View style={cardStyle}>
              <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>画幅比例</Text>
              <View class="flex-row flex-wrap gap-1.5">
                {([CreatorRatioFilter.landscape, CreatorRatioFilter.portrait, CreatorRatioFilter.square] as const).map((r) => (
                  <Chip variant="filter" label={CreatorRatioFilterLabels[r]} selected={draft().ratio === r} onPress={() => draft.update((f) => f.copyWith({ ratio: f.ratio === r ? CreatorRatioFilter.all : r }))} />
                ))}
              </View>
            </View>
          </View>
        </View>
      </Scroll>
      <Divider />
      <View class="flex-row items-center justify-between gap-2">
        <Button testID="creator_collection_filter_reset_btn" variant="text" label="重置" accessibilityLabel="重置全部筛选条件" disabled={activeCount() === 0} onPress={resetAll} />
        <View class="flex-row items-center gap-2">
          {props.onClose ? <Button variant="outlined" label="关闭" accessibilityLabel="关闭筛选面板" onPress={props.onClose} /> : null}
          <Button testID="creator_collection_filter_apply_btn" variant="filled" label="应用筛选" accessibilityLabel="应用集合筛选条件" onPress={() => { props.onClose?.(); props.onApply(draft()); }} />
        </View>
      </View>
    </View>
  );
}

type SheetPresenter = (options: CreatorCollectionFilterSheetOptions) => Promise<void> | void;
let activeSheetPresenter: SheetPresenter | null = null;
export function registerCreatorCollectionFilterSheetPresenter(presenter: SheetPresenter | null): void { activeSheetPresenter = presenter; }
export async function showCreatorCollectionFilterSheet(options: CreatorCollectionFilterSheetOptions): Promise<CreatorCollectionFilterSheetOptions> {
  if (activeSheetPresenter) await activeSheetPresenter(options);
  return options;
}

// ---------------------------------------------------------------------------
// 3. creator_list_page.dart
// ---------------------------------------------------------------------------

export interface CreatorListFavorites {
  readonly creators: readonly CreatorSummary[];
  toggle(creator: CreatorSummary): Promise<void>;
  addListener(listener: () => void): void;
  removeListener(listener: () => void): void;
}
export class CreatorListWorkFavorites {
  readonly creatorsLabel: string; readonly worksLabel: string; readonly buildWorksSliver: () => JSX.Element;
  constructor(init: { readonly creatorsLabel: string; readonly worksLabel: string; readonly buildWorksSliver: () => JSX.Element }) {
    this.creatorsLabel = init.creatorsLabel; this.worksLabel = init.worksLabel; this.buildWorksSliver = init.buildWorksSliver;
  }
}
export interface CreatorListPageProps {
  readonly catalog: CreatorCatalogCapability & Partial<CreatorWorkSearchCapability>;
  readonly onOpenCreator: (creator: CreatorSummary) => void;
  readonly onOpenWork?: (work: MediaWork, all: readonly MediaWork[]) => void;
  readonly title?: string; readonly onOpenAccounts?: () => void; readonly onBack?: () => void; readonly backTooltip?: string;
  readonly hostFavorites?: CreatorListFavorites; readonly hostWorkFavorites?: CreatorListWorkFavorites;
  readonly services?: readonly CreatorArchiveService[];
}

const DEFAULT_SERVICES: readonly CreatorArchiveService[] = [
  CreatorArchiveService.all, CreatorArchiveService.patreon, CreatorArchiveService.fanbox,
  CreatorArchiveService.fantia, CreatorArchiveService.gumroad, CreatorArchiveService.subscribestar, CreatorArchiveService.discord,
];
function formatRelativeDate(d: Date, now: Date): string {
  const diffMs = now.getTime() - d.getTime();
  if (diffMs >= 0 && diffMs < 3600e3) return "刚刚";
  if (diffMs >= 0 && diffMs < 86400e3) return `${Math.floor(diffMs / 3600e3)} 小时前`;
  if (diffMs >= 0 && diffMs < 7 * 86400e3) return `${Math.floor(diffMs / 86400e3)} 天前`;
  const two = (v: number) => String(v).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
function serviceLabelOf(service: string): string {
  const lower = service.toLowerCase();
  for (const s of Object.values(CreatorArchiveService)) if (s.toLowerCase() === lower) return CreatorArchiveServiceLabels[s];
  return service;
}
function sortGlyphOf(s: CreatorCatalogSort): VenireGlyphName {
  return s === CreatorCatalogSort.popularityDesc ? "fire" : s === CreatorCatalogSort.updatedDesc ? "clock" : "sortAlpha";
}

function CreatorListPageImpl(props: CreatorListPageProps): JSX.Element {
  const colors = useVenireExpressiveTheme()().colors;
  const services = props.services ?? DEFAULT_SERVICES;
  const tab = signal<"catalog" | "favorites">("catalog");
  const favoriteKind = signal<"creators" | "works">("creators");
  const showFilters = signal<boolean>(true), showRecommended = signal<boolean>(true);
  const searchText = signal<string>(""), query = signal<CreatorQuery>(new CreatorQuery());
  const items = signal<readonly CreatorSummary[]>([]), loading = signal<boolean>(false), hasMore = signal<boolean>(true), error = signal<string | null>(null);
  const recommended = signal<readonly CreatorSummary[]>([]), works = signal<readonly MediaWork[]>([]), favRefs = signal<readonly CreatorRef[]>([]);
  const known = new Map<string, CreatorSummary>();
  let generation = 0, worksGeneration = 0;
  let searchTimer: ReturnType<typeof setTimeout> | null = null;
  const worksSearchEnabled = Boolean(props.onOpenWork && typeof props.catalog.searchWorks === "function");

  const remember = (list: readonly CreatorSummary[]) => { for (const c of list) known.set(c.ref.pairKey, c); };
  const isFav = (ref: CreatorRef): boolean => favRefs().some((r) => r.equals(ref));
  const summaryFor = (ref: CreatorRef): CreatorSummary => known.get(ref.pairKey) ?? new CreatorSummary({ ref, name: ref.creatorId });
  const loadRecommended = async () => { try { const list = await props.catalog.recommendedCreators(); remember(list); recommended.set(list); } catch { /* 忽略推荐失败 */ } };
  const loadMore = async (reset = false) => {
    if (loading() || (!reset && !hasMore())) return;
    const gen = reset ? ++generation : generation;
    const q = reset ? query().copyWith({ page: 1 }) : query();
    if (reset) { items.set([]); hasMore.set(true); error.set(null); query.set(q); }
    loading.set(true);
    try {
      const page = await props.catalog.listCreators({ query: q });
      if (gen !== generation) return;
      remember(page.items); items.set(reset ? page.items : [...items(), ...page.items]); hasMore.set(page.hasMore); query.set(q.copyWith({ page: q.page + 1 }));
    } catch (e) { if (gen === generation) error.set(String(e)); } finally { if (gen === generation) loading.set(false); }
  };
  const reloadWorks = async () => {
    const gen = ++worksGeneration, text = query().query.trim();
    works.set([]);
    if (!worksSearchEnabled || !text || !props.catalog.searchWorks) return;
    try { const page = await props.catalog.searchWorks({ query: text, service: query().service, page: 1, limit: 24 }); if (gen === worksGeneration) works.set(page.items); } catch { /* 保留画师结果 */ }
  };
  const submitSearch = (nextText?: string) => {
    if (searchTimer) { clearTimeout(searchTimer); searchTimer = null; }
    query.set(query().copyWith({ query: (nextText ?? searchText()).trim(), page: 1 }));
    void loadMore(true); if (worksSearchEnabled) void reloadWorks();
  };
  const onSearchChange = (val: string) => { searchText.set(val); if (searchTimer) clearTimeout(searchTimer); searchTimer = setTimeout(() => submitSearch(val), 300); };
  const toggleFav = async (c: CreatorSummary) => {
    if (props.hostFavorites) { await props.hostFavorites.toggle(c); return; }
    await props.catalog.toggleFavorite(c.ref);
    favRefs.set(isFav(c.ref) ? favRefs().filter((r) => !r.equals(c.ref)) : [...favRefs(), c.ref]);
  };

  if (props.hostFavorites) {
    const syncHost = () => { remember(props.hostFavorites!.creators); favRefs.set(props.hostFavorites!.creators.map((c) => c.ref)); };
    syncHost(); props.hostFavorites.addListener(syncHost); cleanup(() => props.hostFavorites?.removeListener(syncHost));
  }
  cleanup(() => { if (searchTimer) clearTimeout(searchTimer); });
  void loadRecommended(); void loadMore(true);

  const listToShow = computed(() => tab() === "catalog" ? items() : favRefs().map(summaryFor).sort((a, b) => a.effectiveName.localeCompare(b.effectiveName)));
  const showRec = computed(() => tab() === "catalog" && showRecommended() && query().query.length === 0 && query().service === CreatorArchiveService.all && recommended().length > 0);
  const avatarFallbackStyle: ViewStyle = { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primaryContainer, alignItems: "center", justifyContent: "center" };
  const badgeStyle: ViewStyle = { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: colors.secondaryContainer };

  return (
    <Scroll testID="creator_list_page" class="flex-1 w-full" contentClass="px-3 pt-3 pb-24 gap-3">
      <View class="flex-row items-center justify-between gap-2">
        <View class="flex-row items-center gap-2">
          {props.onBack ? <IconButton accessibilityLabel={props.backTooltip ?? "返回"} variant="tonal" size={36} onPress={props.onBack}><VenireGlyph name="arrowBack" size={18} color={() => colors.onSurface} /></IconButton> : null}
          <Text class="text-xl font-extrabold" style={{ color: colors.onSurface }}>{props.title ?? "创作者"}</Text>
        </View>
        <View class="flex-row items-center gap-1.5">
          <IconButton testID="creator_list_toggle_filters_btn" accessibilityLabel={showFilters() ? "收起筛选栏" : "展开筛选栏"} variant={showFilters() ? "tonal" : "text"} size={34} onPress={() => showFilters.set(!showFilters())}><VenireGlyph name="sliders" size={18} color={() => colors.onSurface} /></IconButton>
          {props.onOpenAccounts ? <IconButton testID="creator_list_accounts_btn" accessibilityLabel="账号与同步" variant="text" size={34} onPress={props.onOpenAccounts}><VenireGlyph name="account" size={18} color={() => colors.onSurface} /></IconButton> : null}
          <IconButton testID="creator_list_refresh_btn" accessibilityLabel="刷新创作者列表" variant="text" size={34} onPress={() => { void loadRecommended(); void loadMore(true); }}><VenireGlyph name="refresh" size={18} color={() => colors.onSurface} /></IconButton>
          <IconButton testID="creator_list_toggle_recommended_btn" accessibilityLabel={showRecommended() ? "隐藏推荐画师" : "显示推荐画师"} variant={showRecommended() ? "tonal" : "text"} size={34} onPress={() => showRecommended.set(!showRecommended())}><VenireGlyph name="sparkle" size={18} color={() => colors.onSurface} /></IconButton>
        </View>
      </View>
      <View class="flex-row gap-2">
        <Chip testID="creator_list_tab_catalog" variant="filter" label="目录" selected={tab() === "catalog"} onPress={() => tab.set("catalog")} />
        <Chip testID="creator_list_tab_favorites" variant="filter" label={!props.hostWorkFavorites && favRefs().length > 0 ? `收藏 (${favRefs().length})` : "收藏"} selected={tab() === "favorites"} onPress={() => tab.set("favorites")} />
      </View>
      {tab() === "catalog" ? (
        <View class="gap-2">
          <TextField testID="creator_list_standalone_search" variant="outlined" value={searchText()} placeholder={worksSearchEnabled ? "搜索画师 / 作品…" : "搜索画师…"} onChange={(e) => onSearchChange(e.value)} onSubmit={() => submitSearch()} />
          {showFilters() ? (
            <View class="gap-2">
              <View class="flex-row flex-wrap gap-1.5">{Object.values(CreatorCatalogSort).map((s) => <Chip variant="filter" label={CreatorCatalogSortLabel[s]} selected={query().sort === s} onPress={() => { query.set(query().copyWith({ sort: s, page: 1 })); void loadMore(true); }} />)}</View>
              <Scroll horizontal contentClass="flex-row gap-1.5">{services.map((s) => <Chip variant="filter" label={CreatorArchiveServiceLabels[s]} selected={query().service === s} onPress={() => { query.set(query().copyWith({ service: s, page: 1 })); void loadMore(true); if (worksSearchEnabled) void reloadWorks(); }} />)}</Scroll>
            </View>
          ) : null}
        </View>
      ) : null}
      {showRec() ? (
        <View class="gap-2">
          <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{`推荐画师 (${recommended().length})`}</Text>
          <Scroll horizontal contentClass="flex-row gap-2.5">
            {recommended().map((c) => (
              <Card variant="filled" containerColor="surfaceContainerHigh" shape="large">
                <View role="button" accessibilityLabel={`打开推荐画师 ${c.effectiveName}`} onPress={() => props.onOpenCreator(c)} style={{ width: 200, padding: 12, gap: 6 }}>
                  <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{c.effectiveName}</Text>
                  <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{serviceLabelOf(c.ref.service)}</Text>
                </View>
              </Card>
            ))}
          </Scroll>
        </View>
      ) : null}
      {tab() === "catalog" && worksSearchEnabled && query().query.trim().length > 0 && works().length > 0 ? (
        <View class="gap-2">
          <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{`相关作品 (${works().length})`}</Text>
          <Scroll horizontal contentClass="flex-row gap-2">
            {works().map((w) => (
              <View role="button" accessibilityLabel={`打开作品 ${w.title}`} onPress={() => props.onOpenWork?.(w, works())} style={{ width: 140, padding: 8, borderRadius: 14, backgroundColor: colors.surfaceContainerHigh, gap: 4 }}>
                <Text class="text-xs font-bold" style={{ color: colors.onSurface }}>{w.title || "未命名作品"}</Text>
                <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{w.artistName}</Text>
              </View>
            ))}
          </Scroll>
        </View>
      ) : null}
      {tab() === "favorites" && props.hostWorkFavorites ? (
        <View class="flex-row gap-2">
          <Chip variant="filter" label={props.hostWorkFavorites.creatorsLabel} selected={favoriteKind() === "creators"} onPress={() => favoriteKind.set("creators")} />
          <Chip variant="filter" label={props.hostWorkFavorites.worksLabel} selected={favoriteKind() === "works"} onPress={() => favoriteKind.set("works")} />
        </View>
      ) : null}
      {tab() === "favorites" && props.hostWorkFavorites && favoriteKind() === "works" ? props.hostWorkFavorites.buildWorksSliver()
        : error() && listToShow().length === 0 ? (
          <View style={{ padding: 14, borderRadius: 16, backgroundColor: colors.surfaceContainerHigh, gap: 8 }}>
            <Text class="text-sm font-bold" style={{ color: colors.error }}>画师目录加载失败</Text>
            <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{error()}</Text>
            <Button variant="tonal" label="重试" accessibilityLabel="重试加载画师目录" onPress={() => { void loadMore(true); }} />
          </View>
        ) : listToShow().length === 0 && !loading() ? (
          <View style={{ padding: 20, borderRadius: 16, backgroundColor: colors.surfaceContainerHigh, alignItems: "center", gap: 4 }}>
            <VenireGlyph name={tab() === "catalog" ? "people" : "star"} size={24} color={() => colors.onSurfaceVariant} />
            <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{tab() === "catalog" ? "没有找到画师" : "还没有收藏的画师"}</Text>
            <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{tab() === "catalog" ? "换个关键词或平台试试" : "在画师卡片或画师页点星标即可收藏"}</Text>
          </View>
        ) : (
          <View class="gap-2">
            <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>
              {tab() === "favorites" ? `已收藏画师 (${listToShow().length})` : `${query().query.trim().length === 0 ? "全部画师" : "相关画师"} (${listToShow().length}${hasMore() ? "+" : ""})`}
            </Text>
            {listToShow().map((c) => {
              const fav = isFav(c.ref);
              const meta = [c.postCount != null ? `${c.postCount} 帖` : "", c.updatedAt ? `更新 ${formatRelativeDate(c.updatedAt, CreatorListPage.clock())}` : ""].filter(Boolean).join(" · ");
              return (
                <Card variant="filled" containerColor="surfaceContainerLow" shape="large">
                  <View role="button" accessibilityLabel={`打开创作者 ${c.effectiveName}`} onPress={() => props.onOpenCreator(c)} class="flex-row items-center gap-3 p-3">
                    {c.avatarUrl ? <Image src={c.avatarUrl} style={{ width: 46, height: 46, borderRadius: 23 }} /> : <View style={avatarFallbackStyle}><Text class="text-base font-bold" style={{ color: colors.onPrimaryContainer }}>{c.effectiveName.slice(0, 1).toUpperCase()}</Text></View>}
                    <View class="flex-1 gap-1">
                      <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{c.effectiveName}</Text>
                      <View class="flex-row items-center gap-1.5">
                        <View style={badgeStyle}><Text class="text-xs font-semibold" style={{ color: colors.onSecondaryContainer }}>{serviceLabelOf(c.ref.service)}</Text></View>
                        {meta ? <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{meta}</Text> : null}
                      </View>
                    </View>
                    <IconButton accessibilityLabel={fav ? `取消收藏 ${c.effectiveName}` : `收藏 ${c.effectiveName}`} variant={fav ? "tonal" : "text"} size={36} onPress={() => { void toggleFav(c); }}>
                      <VenireGlyph name="star" size={18} filled={fav} color={() => (fav ? colors.primary : colors.onSurfaceVariant)} />
                    </IconButton>
                  </View>
                </Card>
              );
            })}
            {tab() === "catalog" && hasMore() ? <Button variant="tonal" label={loading() ? "加载中..." : "加载更多"} accessibilityLabel="加载更多创作者" disabled={loading()} onPress={() => { void loadMore(false); }} /> : null}
          </View>
        )}
    </Scroll>
  );
}

export const CreatorListPage = Object.assign(CreatorListPageImpl, { clock: () => new Date() });
export { sortGlyphOf as _creatorListSortGlyph };
