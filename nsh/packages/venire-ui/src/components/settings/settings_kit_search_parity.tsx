import { Overlay, Scroll, signal, Text, View, type ViewRef } from "nsh";
import { VenireGlyph } from "../icons/VenireGlyph";
import { Input } from "nsh/base";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface VenireSettingSectionSpec {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly keywords?: readonly string[];
  readonly icon?: string;
  readonly iconToken?: unknown;
}

export interface VenireSettingSearchCategory<T = string> {
  readonly id: T;
  readonly title: string;
  readonly subtitle: string;
  readonly icon: string;
  readonly keywords?: readonly string[];
  readonly sections?: readonly VenireSettingSectionSpec[];
}

export interface VenireSettingSearchFieldItem<T = string> {
  readonly categoryId: T;
  readonly entryId: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly keywords?: readonly string[];
  readonly sectionId?: string;
}

export interface VenireSettingSearchHit<T = string> {
  readonly categoryId: T;
  readonly categoryTitle: string;
  readonly categoryIcon: string;
  readonly title: string;
  readonly description: string;
  readonly score: number;
  readonly sectionId?: string;
  readonly sectionTitle?: string;
  readonly entryId?: string;
  readonly matchedKeyword?: string;
  readonly isFieldHit?: boolean;
}

export interface VenireSettingSectionJumpTarget {
  readonly pageId?: string;
  readonly sectionId: string;
  readonly entryId?: string;
  readonly serial: number;
}

export interface VenireSettingDetailBridgeLike {
  updateActiveSection: (pageId: string, sectionId: string | null) => void;
  updateSections: (pageId: string, sections: readonly VenireSettingSectionSpec[]) => void;
}

export type VenireSettingSectionIconBuilder = (
  spec: VenireSettingSectionSpec,
  color: string,
  size: number,
) => unknown;

function sectionMatchesQuery(spec: VenireSettingSectionSpec, normalizedQuery: string): boolean {
  const q = normalizedQuery.trim().toLowerCase();
  if (!q) return true;
  const tokens = q.split(/\s+/).filter((t) => t.length > 0);
  if (tokens.length === 0) return true;
  const haystack = `${spec.title.toLowerCase()} ${(spec.subtitle ?? "").toLowerCase()} ${(spec.keywords ?? []).join(" ").toLowerCase()} ${spec.id.toLowerCase()}`;
  return tokens.every((t) => haystack.includes(t));
}

function sectionMatchedKeyword(spec: VenireSettingSectionSpec, normalizedQuery: string): string | undefined {
  const q = normalizedQuery.trim().toLowerCase();
  if (!q) return undefined;
  if (spec.title.toLowerCase().includes(q)) return undefined;
  for (const kw of spec.keywords ?? []) {
    if (kw.toLowerCase().includes(q)) return kw;
  }
  if ((spec.subtitle ?? "").toLowerCase().includes(q)) return spec.subtitle;
  return undefined;
}

function tokenizeQuery(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter((t) => t.length > 0);
}

function firstMatchedKeyword(
  tokens: readonly string[],
  keywords: readonly string[],
  titleLower: string,
): string | undefined {
  if (tokens.every((t) => titleLower.includes(t))) return undefined;
  for (const kw of keywords) {
    const lower = kw.toLowerCase();
    if (tokens.some((t) => lower.includes(t))) return kw;
  }
  return undefined;
}

function sectionSpecsEqual(
  a: readonly VenireSettingSectionSpec[],
  b: readonly VenireSettingSectionSpec[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].id !== b[i].id || a[i].title !== b[i].title || a[i].subtitle !== b[i].subtitle) {
      return false;
    }
  }
  return true;
}

function useSearchScheme(isDark?: boolean) {
  const theme = useVenireExpressiveTheme();
  return () => {
    const state = theme();
    if (isDark !== undefined && isDark !== state.isDark) {
      const fb = isDark ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
      return {
        ...fb,
        onSecondaryContainer: isDark ? "#DDEAC9" : "#161E0C",
        onTertiaryContainer: isDark ? "#BCEBEC" : "#052020",
      };
    }
    const c = state.colors;
    return {
      canvas: c.surface,
      surfaceLow: c.surfaceContainerLow,
      surfaceContainer: c.surfaceContainer,
      surfaceHigh: c.surfaceContainerHigh,
      surfaceHighest: c.surfaceContainerHighest,
      onSurface: c.onSurface,
      onSurfaceVariant: c.onSurfaceVariant,
      primary: c.primary,
      onPrimary: c.onPrimary,
      primaryContainer: c.primaryContainer,
      onPrimaryContainer: c.onPrimaryContainer,
      secondaryContainer: c.secondaryContainer,
      onSecondaryContainer: c.onSecondaryContainer,
      tertiary: c.tertiary,
      tertiaryContainer: c.tertiaryContainer,
      onTertiaryContainer: c.onTertiaryContainer,
      borderHex: c.outlineVariant,
      outlineHairline: c.outlineVariant,
      error: c.error,
    };
  };
}

/** 统一设置搜索引擎：4 层优先级匹配 + 多词分词 + 分数排序。 */
export class VenireSettingSearchEngine {
  private constructor() {}

  static search<T = string>(params: {
    readonly query: string;
    readonly categories: readonly VenireSettingSearchCategory<T>[];
    readonly curatedEntries?: readonly VenireSettingSearchFieldItem<T>[];
    readonly fieldItems?: readonly VenireSettingSearchFieldItem<T>[];
    readonly maxFieldHits?: number;
  }): VenireSettingSearchHit<T>[] {
    const { query, categories, curatedEntries = [], fieldItems = [], maxFieldHits = 30 } = params;
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];
    const tokens = tokenizeQuery(normalized);
    if (tokens.length === 0) return [];

    const categoryById = new Map<T, VenireSettingSearchCategory<T>>();
    for (const c of categories) categoryById.set(c.id, c);

    const hits: VenireSettingSearchHit<T>[] = [];
    const seenSectionKeys = new Set<string>();
    const seenFieldKeys = new Set<string>();

    // 1. 精选主题词条（最高优先级）
    for (const item of curatedEntries) {
      const cat = categoryById.get(item.categoryId);
      if (!cat) continue;
      const titleLower = item.title.toLowerCase();
      const subtitle = item.subtitle ?? "";
      const keywords = item.keywords ?? [];
      const haystack = `${titleLower} ${subtitle.toLowerCase()} ${keywords.join(" ").toLowerCase()} ${cat.title.toLowerCase()}`;
      if (!tokens.every((t) => haystack.includes(t))) continue;
      const score = titleLower === normalized ? 120 : titleLower.startsWith(normalized) ? 110 : titleLower.includes(normalized) ? 100 : 82;
      hits.push({
        categoryId: cat.id,
        categoryTitle: cat.title,
        categoryIcon: cat.icon,
        title: item.title,
        description: subtitle,
        sectionId: item.sectionId,
        entryId: item.entryId.length > 0 ? item.entryId : undefined,
        matchedKeyword: firstMatchedKeyword(tokens, keywords, titleLower),
        score,
      });
      if (item.sectionId) seenSectionKeys.add(`${String(cat.id)}::${item.sectionId}`);
    }

    // 2. 页内二级分组
    for (const cat of categories) {
      for (const section of cat.sections ?? []) {
        if (!sectionMatchesQuery(section, normalized)) continue;
        const dedupeKey = `${String(cat.id)}::${section.id}`;
        if (seenSectionKeys.has(dedupeKey)) continue;
        seenSectionKeys.add(dedupeKey);
        const titleLower = section.title.toLowerCase();
        const score = titleLower === normalized ? 108 : titleLower.includes(normalized) ? 92 : 76;
        hits.push({
          categoryId: cat.id,
          categoryTitle: cat.title,
          categoryIcon: section.icon ?? cat.icon,
          title: section.title,
          description: section.subtitle && section.subtitle.length > 0 ? section.subtitle : cat.subtitle,
          sectionId: section.id,
          sectionTitle: section.title,
          matchedKeyword: sectionMatchedKeyword(section, normalized),
          score,
        });
      }
    }

    // 3. 一级分类本身
    const hitCategories = new Set<T>(hits.map((h) => h.categoryId));
    for (const cat of categories) {
      const titleLower = cat.title.toLowerCase();
      const keywords = cat.keywords ?? [];
      const haystack = `${titleLower} ${cat.subtitle.toLowerCase()} ${keywords.join(" ").toLowerCase()}`;
      if (!tokens.every((t) => haystack.includes(t))) continue;
      if (hitCategories.has(cat.id) && !titleLower.includes(normalized)) continue;
      const score = titleLower === normalized ? 115 : titleLower.includes(normalized) ? 96 : 72;
      hits.push({
        categoryId: cat.id,
        categoryTitle: cat.title,
        categoryIcon: cat.icon,
        title: cat.title,
        description: cat.subtitle,
        matchedKeyword: firstMatchedKeyword(tokens, keywords, titleLower),
        score,
      });
    }

    // 4. 具体设置字段
    let fieldCount = 0;
    for (const field of fieldItems) {
      if (fieldCount >= maxFieldHits) break;
      const cat = categoryById.get(field.categoryId);
      if (!cat) continue;
      const titleLower = field.title.toLowerCase();
      const entryLower = field.entryId.toLowerCase();
      const subtitle = field.subtitle ?? "";
      const keywords = field.keywords ?? [];
      const haystack = `${titleLower} ${entryLower} ${subtitle.toLowerCase()} ${keywords.join(" ").toLowerCase()}`;
      if (!tokens.every((t) => haystack.includes(t))) continue;
      const dedupeKey = `${String(cat.id)}::${field.entryId}`;
      if (seenFieldKeys.has(dedupeKey)) continue;
      seenFieldKeys.add(dedupeKey);
      fieldCount++;
      const score = titleLower === normalized || entryLower === normalized ? 88 : titleLower.includes(normalized) ? 64 : 48;
      hits.push({
        categoryId: cat.id,
        categoryTitle: cat.title,
        categoryIcon: cat.icon,
        title: field.title,
        description: subtitle.length > 0 ? subtitle : field.entryId,
        sectionId: field.sectionId,
        entryId: field.entryId,
        matchedKeyword: entryLower.includes(normalized) ? field.entryId : firstMatchedKeyword(tokens, keywords, titleLower),
        score,
        isFieldHit: true,
      });
    }

    hits.sort((a, b) => b.score - a.score);
    return hits;
  }
}

export interface VenireSettingSearchBarProps {
  readonly query: string;
  readonly hintText: string;
  readonly onChanged: (value: string) => void;
  readonly onClear?: () => void;
  readonly onSubmitted?: (value: string) => void;
  readonly clearTooltip?: string;
  readonly testID?: string;
  readonly isDark?: boolean;
}

/** 统一 MD3 Expressive 胶囊设置搜索栏。 */
export function VenireSettingSearchBar(props: VenireSettingSearchBarProps) {
  const scheme = useSearchScheme(props.isDark);
  const s = () => scheme();
  return (
    <View
      class="w-full flex-row items-center rounded-full"
      style={{
        height: 42,
        paddingLeft: 14,
        paddingRight: 8,
        gap: 8,
        backgroundColor: s().surfaceHigh,
      }}
    >
      <VenireGlyph name="search" size={18} color={() => s().onSurfaceVariant} />
      <Input
        testID={props.testID}
        value={props.query}
        placeholder={props.hintText}
        returnKeyType="search"
        onChange={(e) => props.onChanged(e.value)}
        onSubmit={() => props.onSubmitted?.(props.query)}
        style={{
          flex: 1,
          minWidth: 0,
          height: 38,
          fontSize: 14,
          color: s().onSurface,
          placeholderColor: s().onSurfaceVariant,
          backgroundColor: "transparent",
          borderWidth: 0,
        }}
      />
      {props.query.length > 0 ? (
        <View
          role="button"
          testID={props.testID ? props.testID + "-clear" : undefined}
          accessibilityLabel={props.clearTooltip ?? "清空搜索词"}
          onPress={() => {
            props.onChanged("");
            props.onClear?.();
          }}
          class="items-center justify-center rounded-full"
          style={{ width: 28, height: 28, cursor: "pointer" }}
        >
          <Text style={{ fontSize: 13, color: s().onSurfaceVariant }}>{"✕"}</Text>
        </View>
      ) : null}
    </View>
  );
}

export interface VenireSettingSearchResultsListProps<T = string> {
  readonly hits: readonly VenireSettingSearchHit<T>[];
  readonly emptyText: string;
  readonly onSelectHit: (hit: VenireSettingSearchHit<T>) => void;
  readonly testID?: string;
  readonly isDark?: boolean;
}

/** 统一设置搜索结果列表：分组徽标、命中关键词胶囊与直达回调。 */
export function VenireSettingSearchResultsList<T = string>(props: VenireSettingSearchResultsListProps<T>) {
  const s = useSearchScheme(props.isDark)();
  const tertiaryFg = s.onTertiaryContainer;

  return (
    <Scroll testID={props.testID} style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 96, gap: 6 }}>
        {props.hits.length === 0 ? (
          <View style={{ paddingVertical: 20, paddingHorizontal: 24 }}>
            <Text style={{ fontSize: 14, color: s.onSurfaceVariant }}>{props.emptyText}</Text>
          </View>
        ) : null}
        {props.hits.map((hit, index) => {
          const parts: string[] = [];
          if (hit.sectionTitle && hit.sectionTitle !== hit.title) parts.push(hit.sectionTitle);
          if (hit.description.length > 0) parts.push(hit.description);
          return (
            <View
              role="button"
              testID={props.testID ? props.testID + "-" + index : undefined}
              accessibilityLabel={`跳转到设置项 ${hit.title}`}
              onPress={() => props.onSelectHit(hit)}
              class="flex-row items-center rounded-[16px]"
              style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 12, backgroundColor: s.surfaceContainer, cursor: "pointer" }}
            >
              <Text style={{ fontSize: 16, color: s.onSurfaceVariant }}>
                {hit.isFieldHit ? "⚙" : hit.categoryIcon}
              </Text>
              <View class="flex-1" style={{ minWidth: 0, gap: 2 }}>
                <Text style={{ fontSize: 14, fontWeight: "600", color: s.onSurface }}>{hit.title}</Text>
                {parts.length > 0 ? (
                  <Text style={{ fontSize: 12, color: s.onSurfaceVariant }}>{parts.join(" · ")}</Text>
                ) : null}
              </View>
              <View style={{ alignItems: "flex-end", gap: 3 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", color: s.onSurfaceVariant }}>{hit.categoryTitle}</Text>
                {hit.matchedKeyword ? (
                  <View style={{ paddingHorizontal: 7, paddingVertical: 1.5, borderRadius: 999, backgroundColor: s.tertiaryContainer }}>
                    <Text style={{ fontSize: 10, fontWeight: "600", color: tertiaryFg }}>{hit.matchedKeyword}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </Scroll>
  );
}

let jumpSerial = 0;
export const venireSettingSectionJumpRequest = signal<VenireSettingSectionJumpTarget | null>(null);
const jumpListeners = new Set<() => void>();

export function requestVenireSettingSectionJump(params: {
  readonly sectionId: string;
  readonly pageId?: string;
  readonly entryId?: string;
}): void {
  jumpSerial += 1;
  venireSettingSectionJumpRequest.set({
    pageId: params.pageId,
    sectionId: params.sectionId,
    entryId: params.entryId,
    serial: jumpSerial,
  });
  for (const fn of jumpListeners) fn();
}

/** 页内 Scroll Spy 宿主控制器：管理分组发现、主分组锁定与脉冲高亮。 */
export class VenireSettingPageScrollSpyController {
  readonly pageId?: string;
  readonly bridge?: VenireSettingDetailBridgeLike;
  readonly instantTransitions: boolean;
  readonly onFocusEntry?: (entryId: string) => void;

  readonly sections = signal<readonly VenireSettingSectionSpec[]>([]);
  readonly activeSectionId = signal<string | null>(null);
  readonly highlightedSectionId = signal<string | null>(null);
  readonly scrollProgress = signal<number>(0);

  private declaredSections: readonly VenireSettingSectionSpec[];
  private readonly discoveredSpecs = new Map<string, VenireSettingSectionSpec>();
  private readonly mountedOrder: string[] = [];
  private readonly anchorHandlers = new Map<string, () => void>();
  private highlightTimer: ReturnType<typeof setTimeout> | null = null;
  private lockTimer: ReturnType<typeof setTimeout> | null = null;
  private lockedSectionId: string | null = null;

  constructor(options?: {
    readonly pageId?: string;
    readonly declaredSections?: readonly VenireSettingSectionSpec[];
    readonly bridge?: VenireSettingDetailBridgeLike;
    readonly instantTransitions?: boolean;
    readonly onFocusEntry?: (entryId: string) => void;
  }) {
    this.pageId = options?.pageId;
    this.bridge = options?.bridge;
    this.instantTransitions = options?.instantTransitions ?? false;
    this.onFocusEntry = options?.onFocusEntry;
    this.declaredSections = options?.declaredSections ?? [];
    this.sections.set([...this.declaredSections]);
    if (this.declaredSections.length > 0) {
      this.activeSectionId.set(this.declaredSections[0].id);
    }
  }

  get currentSections(): readonly VenireSettingSectionSpec[] {
    return this.sections();
  }

  get currentActiveSectionId(): string | null {
    return this.activeSectionId();
  }

  updateDeclaredSections(next: readonly VenireSettingSectionSpec[]): void {
    if (sectionSpecsEqual(this.declaredSections, next)) return;
    this.declaredSections = next;
    this.rebuildSectionList();
  }

  registerAnchorHandler(sectionId: string, handler: () => void): () => void {
    this.anchorHandlers.set(sectionId, handler);
    if (!this.mountedOrder.includes(sectionId)) this.mountedOrder.push(sectionId);
    return () => {
      if (this.anchorHandlers.get(sectionId) === handler) this.anchorHandlers.delete(sectionId);
    };
  }

  resolveAndRegisterGroup(params: {
    readonly explicitId?: string;
    readonly title?: string;
    readonly icon?: string;
    readonly iconToken?: unknown;
  }): string | null {
    const cleanTitle = params.title?.trim() ?? "";
    if (params.explicitId && params.explicitId.length > 0) {
      const declared = this.declaredSections.find((s) => s.id === params.explicitId);
      this.discoveredSpecs.set(
        params.explicitId,
        declared ?? { id: params.explicitId, title: cleanTitle || params.explicitId, icon: params.icon, iconToken: params.iconToken },
      );
      this.rebuildSectionList();
      return params.explicitId;
    }
    if (!cleanTitle) return null;
    for (const spec of this.declaredSections) {
      if (spec.title === cleanTitle || spec.id === cleanTitle) {
        this.discoveredSpecs.set(spec.id, { ...spec, icon: spec.icon ?? params.icon, iconToken: spec.iconToken ?? params.iconToken });
        this.rebuildSectionList();
        return spec.id;
      }
    }
    const fallbackId = `section:${cleanTitle}`;
    this.discoveredSpecs.set(fallbackId, { id: fallbackId, title: cleanTitle, icon: params.icon, iconToken: params.iconToken });
    this.rebuildSectionList();
    return fallbackId;
  }

  setActiveSection(id: string | null): void {
    if (this.lockedSectionId && id !== this.lockedSectionId) return;
    if (this.activeSectionId() === id) return;
    this.activeSectionId.set(id);
    if (this.pageId && this.bridge) this.bridge.updateActiveSection(this.pageId, id);
  }

  setScrollProgress(progress: number): void {
    const clamped = Math.max(0, Math.min(1, progress));
    if (Math.abs(this.scrollProgress() - clamped) > 0.005) this.scrollProgress.set(clamped);
  }

  canClaimJump(target: VenireSettingSectionJumpTarget): boolean {
    if (target.pageId && this.pageId && target.pageId !== this.pageId) return false;
    if (target.pageId && this.pageId === target.pageId) return true;
    if (this.sections().some((s) => s.id === target.sectionId)) return true;
    return this.discoveredSpecs.has(target.sectionId) || this.anchorHandlers.has(target.sectionId);
  }

  scrollToSection(sectionId: string, entryId?: string): void {
    if (sectionId.length > 0) {
      this.lockedSectionId = sectionId;
      if (this.lockTimer) clearTimeout(this.lockTimer);
      this.lockTimer = setTimeout(() => {
        this.lockedSectionId = null;
      }, 520);
      this.activeSectionId.set(sectionId);
      if (this.pageId && this.bridge) this.bridge.updateActiveSection(this.pageId, sectionId);
      this.triggerPulseHighlight(sectionId);
    }
    if (entryId && entryId.length > 0) {
      this.onFocusEntry?.(entryId);
    } else if (sectionId.includes(".")) {
      this.onFocusEntry?.(sectionId);
    }
    const handler = this.anchorHandlers.get(sectionId) ?? (entryId ? this.anchorHandlers.get(entryId) : undefined);
    handler?.();
  }

  private triggerPulseHighlight(sectionId: string): void {
    if (this.highlightTimer) clearTimeout(this.highlightTimer);
    this.highlightedSectionId.set(sectionId);
    this.highlightTimer = setTimeout(() => {
      if (this.highlightedSectionId() === sectionId) this.highlightedSectionId.set(null);
    }, 950);
  }

  private rebuildSectionList(): void {
    const merged: VenireSettingSectionSpec[] = [];
    const seen = new Set<string>();
    const addUnique = (spec: VenireSettingSectionSpec) => {
      if (!seen.has(spec.id)) {
        seen.add(spec.id);
        merged.push(spec);
      }
    };
    if (this.declaredSections.length > 0) {
      for (const spec of this.declaredSections) addUnique(this.discoveredSpecs.get(spec.id) ?? spec);
      for (const id of this.mountedOrder) {
        const s = this.discoveredSpecs.get(id);
        if (s) addUnique(s);
      }
    } else {
      for (const id of this.mountedOrder) {
        const s = this.discoveredSpecs.get(id);
        if (s) addUnique(s);
      }
      for (const s of this.discoveredSpecs.values()) addUnique(s);
    }
    if (!sectionSpecsEqual(this.sections(), merged)) {
      this.sections.set(merged);
      if (this.pageId && this.bridge) this.bridge.updateSections(this.pageId, merged);
    }
    const cur = this.activeSectionId();
    if ((!cur || !seen.has(cur)) && merged.length > 0) this.setActiveSection(merged[0].id);
  }

  dispose(): void {
    if (this.highlightTimer) clearTimeout(this.highlightTimer);
    if (this.lockTimer) clearTimeout(this.lockTimer);
    this.anchorHandlers.clear();
  }
}

const activeSpyStack: VenireSettingPageScrollSpyController[] = [];

export function getActiveVenireSettingScrollSpyController(): VenireSettingPageScrollSpyController | null {
  return activeSpyStack.length > 0 ? activeSpyStack[activeSpyStack.length - 1] : null;
}

export interface VenireSettingScrollSpyScopeProps {
  readonly controller?: VenireSettingPageScrollSpyController;
  readonly pageId?: string;
  readonly declaredSections?: readonly VenireSettingSectionSpec[];
  readonly bridge?: VenireSettingDetailBridgeLike;
  readonly instantTransitions?: boolean;
  readonly onFocusEntry?: (entryId: string) => void;
  readonly children?: unknown;
}

/** 设置详情页内部挂载的 Scroll Spy 作用域。 */
export function VenireSettingScrollSpyScope(props: VenireSettingScrollSpyScopeProps) {
  const controller =
    props.controller ??
    new VenireSettingPageScrollSpyController({
      pageId: props.pageId,
      declaredSections: props.declaredSections,
      bridge: props.bridge,
      instantTransitions: props.instantTransitions,
      onFocusEntry: props.onFocusEntry,
    });
  if (props.declaredSections && props.controller) {
    controller.updateDeclaredSections(props.declaredSections);
  }
  const claim = () => {
    const target = venireSettingSectionJumpRequest();
    if (!target || !controller.canClaimJump(target)) return;
    venireSettingSectionJumpRequest.set(null);
    controller.scrollToSection(target.sectionId, target.entryId);
  };
  jumpListeners.add(claim);
  activeSpyStack.push(controller);
  const content = props.children as never;
  activeSpyStack.pop();
  return <View style={{ flex: 1 }}>{content}</View>;
}

export interface VenireSettingSectionAnchorProps {
  readonly sectionId: string;
  readonly title?: string;
  readonly icon?: string;
  readonly borderRadius?: number;
  readonly controller?: VenireSettingPageScrollSpyController;
  readonly onScrollIntoView?: () => void;
  readonly isDark?: boolean;
  readonly children?: unknown;
}

/** 将任意设置分组块包装为 Scroll Spy 锚点，并在命中时显示脉冲高亮边框。 */
export function VenireSettingSectionAnchor(props: VenireSettingSectionAnchorProps) {
  const spy = props.controller ?? getActiveVenireSettingScrollSpyController();
  const s = useSearchScheme(props.isDark)();
  const resolvedId = spy
    ? spy.resolveAndRegisterGroup({ explicitId: props.sectionId, title: props.title, icon: props.icon }) ?? props.sectionId
    : props.sectionId;
  if (spy && props.onScrollIntoView) spy.registerAnchorHandler(resolvedId, props.onScrollIntoView);
  const highlighted = () => (spy ? spy.highlightedSectionId() === resolvedId : false);
  const radius = props.borderRadius ?? 24;

  return (
    <View
      testID={`venire-setting-spy:${resolvedId}`}
      style={{
        borderRadius: radius,
        backgroundColor: highlighted() ? "rgba(71, 103, 46, 0.08)" : "transparent",
        borderWidth: highlighted() ? 1.5 : 0,
        borderColor: highlighted() ? s.primary : "transparent",
      }}
    >
      {props.children as never}
    </View>
  );
}

export interface VenireSettingStickyOutlineBarProps {
  readonly controller: VenireSettingPageScrollSpyController;
  readonly maxWidth?: number;
  readonly compact?: boolean;
  readonly iconBuilder?: VenireSettingSectionIconBuilder;
  readonly testID?: string;
  readonly isDark?: boolean;
}

/** MD3 Expressive 吸顶可展开目录胶囊：仅在分组数 >= 2 时渲染。 */
export function VenireSettingStickyOutlineBar(props: VenireSettingStickyOutlineBarProps) {
  const expanded = signal(false);
  const pillRef = signal<ViewRef | null>(null);
  const s = useSearchScheme(props.isDark)();
  const secFg = s.onSecondaryContainer;
  const sections = () => props.controller.sections();
  const activeIdx = () => Math.max(0, sections().findIndex((sec) => sec.id === props.controller.activeSectionId()));
  const activeSpec = () => sections()[activeIdx()];

  return sections().length >= 2 && Boolean(activeSpec()) ? (
    <View style={{ alignItems: props.compact ? "flex-start" : "center", paddingHorizontal: 16, paddingVertical: 4 }}>
      <View
        ref={(el) => pillRef.set(el)}
        role="button"
        testID={props.testID ?? "setting-sticky-outline-pill"}
        accessibilityLabel={`章节目录：${activeSpec().title}（第 ${activeIdx() + 1} 项，共 ${sections().length} 项）`}
        accessibilityState={{ expanded: expanded() }}
        onPress={() => expanded.set(!expanded())}
        class="flex-row items-center"
        style={{
          maxWidth: props.compact ? 220 : props.maxWidth ?? 768,
          paddingHorizontal: props.compact ? 10 : 14,
          paddingVertical: props.compact ? 5 : 7,
          borderRadius: expanded() ? 18 : 999,
          backgroundColor: expanded() ? s.secondaryContainer : s.surfaceHigh,
          borderWidth: 1,
          borderColor: expanded() ? s.primary : s.outlineHairline,
          gap: 8,
          cursor: "pointer",
        }}
      >
        <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: expanded() ? s.primary : s.primaryContainer }}>
          <Text style={{ fontSize: 11, fontWeight: "700", color: expanded() ? s.onPrimary : s.onPrimaryContainer }}>
            {`${activeIdx() + 1}/${sections().length}`}
          </Text>
        </View>
        <Text style={{ fontSize: 13, fontWeight: "700", color: expanded() ? secFg : s.onSurface, flexShrink: 1 }}>
          {`· ${activeSpec().title}`}
        </Text>
        <Text style={{ fontSize: 12, color: expanded() ? secFg : s.onSurfaceVariant }}>
          {expanded() ? "⌄" : "›"}
        </Text>
      </View>
      {expanded() ? (
        <Overlay anchor={pillRef()} placement="bottom" align="start" offset={6} onPressOutside={() => expanded.set(false)}>
          <View
            testID="setting-sticky-outline-menu"
            style={{
              minWidth: 240,
              maxWidth: 320,
              padding: 8,
              gap: 2,
              borderRadius: 18,
              backgroundColor: s.surfaceContainer,
              borderWidth: 1,
              borderColor: s.borderHex,
            }}
          >
            {sections().map((spec, idx) => {
              const selected = spec.id === activeSpec().id;
              return (
                <View
                  role="button"
                  testID={`outline-item:${spec.id}`}
                  accessibilityLabel={`跳转到分组 ${spec.title}`}
                  onPress={() => {
                    expanded.set(false);
                    props.controller.scrollToSection(spec.id);
                  }}
                  class="flex-row items-center"
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    gap: 10,
                    borderRadius: selected ? 999 : 14,
                    backgroundColor: selected ? s.secondaryContainer : "transparent",
                    cursor: "pointer",
                  }}
                >
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: selected ? 11 : 7,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: selected ? s.primary : s.surfaceHighest,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "700", color: selected ? s.onPrimary : s.onSurfaceVariant }}>
                      {String(idx + 1)}
                    </Text>
                  </View>
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: selected ? "700" : "500", color: selected ? secFg : s.onSurface }}>
                    {spec.title}
                  </Text>
                  {selected ? (
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: s.primary }} />
                  ) : null}
                </View>
              );
            })}
          </View>
        </Overlay>
      ) : null}
    </View>
  ) : null;
}

export interface VenireSecretFieldProps {
  readonly testID?: string;
  readonly value: string;
  readonly onChanged: (value: string) => void;
  readonly label: string;
  readonly saved: boolean;
  readonly savedLabel: string;
  readonly show: string;
  readonly hide: string;
  readonly onSubmit: () => void;
  readonly validator?: (value: string) => string | null;
  readonly isDark?: boolean;
}

/** 宿主托管密码输入字段：已保存密码仅作占位提示，绝不回填明文。 */
export function VenireSecretField(props: VenireSecretFieldProps) {
  const visible = signal(false);
  const s = useSearchScheme(props.isDark)();
  const error = () => props.validator?.(props.value) ?? null;
  const canToggle = () => props.value.length > 0;

  return (
    <View testID={props.testID} style={{ gap: 4 }}>
      <Text style={{ fontSize: 12, fontWeight: "600", color: s.onSurfaceVariant }}>{props.label}</Text>
      <View
        class="flex-row items-center"
        style={{
          height: 44,
          paddingHorizontal: 12,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: error() ? s.error : s.borderHex,
          backgroundColor: s.surfaceLow,
          gap: 8,
        }}
      >
        <Input
          value={props.value}
          placeholder={props.saved ? "••••••••" : ""}
          masked={!visible()}
          returnKeyType="done"
          onChange={(e) => {
            if (e.value.length === 0) visible.set(false);
            props.onChanged(e.value);
          }}
          onSubmit={props.onSubmit}
          style={{
            flex: 1,
            minWidth: 0,
            height: 40,
            fontSize: 14,
            color: s.onSurface,
            placeholderColor: s.onSurfaceVariant,
            backgroundColor: "transparent",
            borderWidth: 0,
          }}
        />
        <View
          role="button"
          accessibilityLabel={visible() ? props.hide || "隐藏密码" : props.show || "显示密码"}
          accessibilityState={{ disabled: !canToggle() }}
          onPress={() => {
            if (canToggle()) visible.set(!visible());
          }}
          style={{ paddingHorizontal: 6, paddingVertical: 4, opacity: canToggle() ? 1 : 0.4, cursor: canToggle() ? "pointer" : "default" }}
        >
          <Text style={{ fontSize: 12, fontWeight: "600", color: s.onSurfaceVariant }}>
            {visible() ? props.hide : props.show}
          </Text>
        </View>
      </View>
      {props.saved && props.value.length === 0 && !error() ? (
        <Text style={{ fontSize: 11, color: s.onSurfaceVariant }}>{props.savedLabel}</Text>
      ) : null}
      {error() ? (
        <Text style={{ fontSize: 11, color: s.error }}>{error()}</Text>
      ) : null}
    </View>
  );
}

export interface VenireWebDavFormProps {
  readonly url: string;
  readonly user: string;
  readonly password: string;
  readonly saved: boolean;
  readonly urlLabel: string;
  readonly userLabel: string;
  readonly passwordLabel: string;
  readonly savedLabel: string;
  readonly invalidUrl: string;
  readonly requiredValue: string;
  readonly show: string;
  readonly hide: string;
  readonly httpWarning: string;
  readonly onUrlChanged: (value: string) => void;
  readonly onUserChanged: (value: string) => void;
  readonly onPasswordChanged: (value: string) => void;
  readonly onTargetChanged: () => void;
  readonly onSubmit: () => void;
  readonly isDark?: boolean;
}

function validateWebDavUrl(raw: string, invalidUrl: string): string | null {
  try {
    const u = new URL(raw.trim());
    const ok = (u.protocol === "http:" || u.protocol === "https:") && u.hostname.length > 0 && u.username === "" && u.password === "" && u.search === "" && u.hash === "";
    return ok ? null : invalidUrl;
  } catch {
    return invalidUrl;
  }
}

/** WebDAV 同步登录表单（含 HTTPS/URL 校验、HTTP 警告与安全密码框）。 */
export function VenireWebDavForm(props: VenireWebDavFormProps) {
  const s = useSearchScheme(props.isDark)();
  const urlErr = () => (props.url.trim().length === 0 ? null : validateWebDavUrl(props.url, props.invalidUrl));
  const isHttp = () => props.url.trim().toLowerCase().startsWith("http://");
  const userErr = () => (props.user.length > 0 && props.user.trim().length === 0 ? props.requiredValue : null);

  return (
    <View style={{ gap: 10 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 12, fontWeight: "600", color: s.onSurfaceVariant }}>{props.urlLabel}</Text>
        <View style={{ height: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: urlErr() ? s.error : s.borderHex, backgroundColor: s.surfaceLow, justifyContent: "center" }}>
          <Input
            testID="sync_webdav_url"
            value={props.url}
            placeholder="https://dav.jianguoyun.com/dav/"
            returnKeyType="next"
            onChange={(e) => {
              props.onUrlChanged(e.value);
              props.onTargetChanged();
            }}
            style={{ fontSize: 14, color: s.onSurface, placeholderColor: s.onSurfaceVariant, backgroundColor: "transparent", borderWidth: 0 }}
          />
        </View>
        {urlErr() ? (
          <Text style={{ fontSize: 11, color: s.error }}>{urlErr()}</Text>
        ) : null}
        {isHttp() ? (
          <Text style={{ fontSize: 11, color: s.error }}>{props.httpWarning}</Text>
        ) : null}
      </View>

      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 12, fontWeight: "600", color: s.onSurfaceVariant }}>{props.userLabel}</Text>
        <View style={{ height: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: userErr() ? s.error : s.borderHex, backgroundColor: s.surfaceLow, justifyContent: "center" }}>
          <Input
            testID="sync_webdav_user"
            value={props.user}
            returnKeyType="next"
            onChange={(e) => {
              props.onUserChanged(e.value);
              props.onTargetChanged();
            }}
            style={{ fontSize: 14, color: s.onSurface, backgroundColor: "transparent", borderWidth: 0 }}
          />
        </View>
        {userErr() ? (
          <Text style={{ fontSize: 11, color: s.error }}>{userErr()}</Text>
        ) : null}
      </View>

      <VenireSecretField
        testID="sync_webdav_pass"
        value={props.password}
        onChanged={props.onPasswordChanged}
        label={props.passwordLabel}
        saved={props.saved}
        savedLabel={props.savedLabel}
        show={props.show}
        hide={props.hide}
        onSubmit={props.onSubmit}
        validator={(v) => (!props.saved && v.length === 0 ? props.requiredValue : null)}
        isDark={props.isDark}
      />
    </View>
  );
}
