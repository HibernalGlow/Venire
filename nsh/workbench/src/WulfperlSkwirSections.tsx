/**
 * Presentational sidebar and browser sections extracted from `WulfperlSkwirTabView.tsx`.
 * Keeps root/tag sidebar navigation, browser toolbar, search strip, and grid/list
 * entry cards cleanly decoupled from native Skwir & reader session orchestration.
 */

import { Image, Scroll, Text, View } from "nsh";
import { Input } from "nsh/base";
import { SiteScroll, SiteTitle, SiteTitleWorkspaceAnchor } from "./MobileSiteChrome";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../packages/venire-ui/src/tokens/venire_theme";
import type {
  SkwirTagFacet,
  SkwirTagIndexResult,
  WulfperlFileEntry,
  WulfperlRootLocation,
} from "./wulfperlBackend";
import type { SkwirViewMode } from "./skwirReaderBridge";
import {
  WULFPERL_LABELS,
  buildWulfperlClearTagFilterA11yLabel,
  buildWulfperlEntryCardA11yLabel,
  buildWulfperlModeSwitchA11yLabel,
  buildWulfperlOpenDirAsComicA11yLabel,
  buildWulfperlRootItemA11yLabel,
  buildWulfperlTagFacetA11yLabel,
  buildWulfperlThemeToggleA11yLabel,
  buildWulfperlToolbarActionA11yLabel,
  buildWulfperlViewSwitchA11yLabel,
  formatClearTagFilter,
  formatWulfperlCardTitle,
  formatWulfperlDirectoryStatus,
  formatWulfperlEntryStatus,
  formatWulfperlListTrailingStatus,
  formatWulfperlSidebarTagStatus,
  formatWulfperlTagChipText,
  getModeLabel,
  getThemeToggleLabel,
  getViewSwitchLabel,
  getWulfperlEntryBadgeMeta,
  normalizeWulfperlSafeUrl,
} from "./wulfperlTabViewHelpers";

export interface WulfperlSkwirSectionColors {
  readonly cardBg: string;
  readonly panelBg: string;
  readonly borderColor: string;
  readonly surfaceHigh: string;
  readonly textPrimary: string;
  readonly textMuted: string;
  readonly accent: string;
  readonly accentSoft: string;
}

export interface WulfperlSkwirSidebarPaneProps {
  readonly compact: boolean;
  readonly nativeAvailable: boolean;
  readonly nativeMode: boolean;
  readonly skwirEnabled: boolean;
  readonly roots: readonly WulfperlRootLocation[];
  readonly currentDir: string;
  readonly activeSourcePath: string | null;
  readonly tagIndex: SkwirTagIndexResult | null;
  readonly selectedTag: string | null;
  readonly colors: WulfperlSkwirSectionColors;
  readonly onSelectNativeMode: (native: boolean) => void;
  readonly onSelectRoot: (root: WulfperlRootLocation) => void;
  readonly onSelectTag: (tag: string | null) => void;
}

export function WulfperlSkwirSidebarPane(props: WulfperlSkwirSidebarPaneProps) {
  const { colors } = props;
  const facets = () => props.tagIndex?.facets ?? [];

  return (
    <View
      class={props.compact ? "w-full px-[12px] py-[8px] gap-[8px] shrink-0" : "w-[236px] h-full p-[12px] gap-[14px] shrink-0"}
      style={{
        backgroundColor: colors.panelBg,
        borderRightWidth: props.compact ? 0 : 1,
        borderBottomWidth: props.compact ? 1 : 0,
        borderColor: colors.borderColor,
      }}
    >
      {props.nativeAvailable ? (
        <View class="flex-row gap-[6px]">
          <View
            role="button"
            accessibilityLabel={buildWulfperlModeSwitchA11yLabel("nativeSkwir")}
            accessibilityState={{ selected: props.nativeMode }}
            onPress={() => props.onSelectNativeMode(true)}
            class="flex-1 px-[10px] py-[7px] rounded-[9px] items-center"
            style={{
              backgroundColor: props.nativeMode ? colors.accentSoft : colors.surfaceHigh,
              borderWidth: 1,
              borderColor: props.nativeMode ? colors.accent : "transparent",
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{ color: props.nativeMode ? colors.accent : colors.textMuted }}
            >
              {getModeLabel("nativeSkwir")}
            </Text>
          </View>
          <View
            role="button"
            accessibilityLabel={buildWulfperlModeSwitchA11yLabel("wulfperlReader")}
            accessibilityState={{ selected: !props.nativeMode }}
            onPress={() => props.onSelectNativeMode(false)}
            class="flex-1 px-[10px] py-[7px] rounded-[9px] items-center"
            style={{
              backgroundColor: !props.nativeMode ? colors.accentSoft : colors.surfaceHigh,
              borderWidth: 1,
              borderColor: !props.nativeMode ? colors.accent : "transparent",
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{ color: !props.nativeMode ? colors.accent : colors.textMuted }}
            >
              {getModeLabel("wulfperlReader")}
            </Text>
          </View>
        </View>
      ) : null}

      <View class="gap-[6px]">
        <Text class="text-[11px] leading-[14px] font-bold" style={{ color: colors.textMuted }}>
          {WULFPERL_LABELS.sidebar.rootsTitle}
        </Text>
        <Scroll horizontal={props.compact}>
          <View class={props.compact ? "flex-row gap-[6px]" : "flex-col gap-[4px]"}>
            {props.roots.map((root) => {
              const active =
                props.currentDir === root.path || props.activeSourcePath === root.path;
              return (
                <View
                  role="button"
                  accessibilityLabel={buildWulfperlRootItemA11yLabel(root)}
                  accessibilityState={{ selected: active }}
                  onPress={() => props.onSelectRoot(root)}
                  class="px-[10px] py-[7px] rounded-[10px] flex-row items-center gap-[8px]"
                  style={{
                    backgroundColor: active ? colors.accentSoft : "transparent",
                    borderWidth: 1,
                    borderColor: active ? colors.accent : "transparent",
                  }}
                >
                  <VenireGlyph
                    name={root.kind === "archive" ? "book" : "folder"}
                    size={15}
                    color={() => (active ? colors.accent : colors.textMuted)}
                  />
                  <Text
                    class="text-[12px] leading-[16px] font-semibold"
                    style={{ color: active ? colors.accent : colors.textPrimary }}
                  >
                    {formatWulfperlCardTitle(root.label, 0)}
                  </Text>
                </View>
              );
            })}
          </View>
        </Scroll>
      </View>

      <View class={props.compact ? "gap-[6px] shrink-0" : "gap-[6px] flex-1"}>
        <View class="flex-row items-center justify-between">
          <Text class="text-[11px] leading-[14px] font-bold" style={{ color: colors.textMuted }}>
            {WULFPERL_LABELS.sidebar.tagsTitle}
          </Text>
          <Text class="text-[10px] leading-[14px]" style={{ color: colors.textMuted }}>
            {formatWulfperlSidebarTagStatus(props.tagIndex, props.skwirEnabled)}
          </Text>
        </View>

        {props.selectedTag ? (
          <View
            role="button"
            accessibilityLabel={buildWulfperlClearTagFilterA11yLabel(props.selectedTag)}
            accessibilityState={{ disabled: false }}
            onPress={() => props.onSelectTag(null)}
            class="px-[8px] py-[4px] rounded-[8px] self-start"
            style={{ backgroundColor: colors.accentSoft }}
          >
            <Text class="text-[11px] leading-[14px] font-bold" style={{ color: colors.accent }}>
              {formatClearTagFilter(props.selectedTag)}
            </Text>
          </View>
        ) : null}

        {props.compact ? (
          facets().length > 0 ? (
            <Scroll horizontal>
              <View class="flex-row items-center gap-[6px]">
                {facets().map((facet: SkwirTagFacet) => {
                  const active = props.selectedTag === facet.raw;
                  return (
                    <View
                      role="button"
                      accessibilityLabel={buildWulfperlTagFacetA11yLabel(facet, active)}
                      accessibilityState={{ selected: active }}
                      onPress={() => props.onSelectTag(active ? null : facet.raw)}
                      class="px-[8px] py-[4px] rounded-full flex-row items-center gap-[4px]"
                      style={{
                        backgroundColor: active ? colors.accentSoft : colors.surfaceHigh,
                        borderWidth: 1,
                        borderColor: active ? colors.accent : "transparent",
                      }}
                    >
                      <Text
                        class="text-[11px] leading-[14px] font-semibold"
                        style={{ color: active ? colors.accent : colors.textPrimary }}
                      >
                        {formatWulfperlTagChipText(facet)}
                      </Text>
                      <Text class="text-[10px] leading-[14px]" style={{ color: colors.textMuted }}>
                        {String(facet.count)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </Scroll>
          ) : null
        ) : (
          <Scroll class="flex-1">
            <View class="flex-row flex-wrap gap-[6px]">
              {facets().length > 0 ? (
                facets().map((facet: SkwirTagFacet) => {
                  const active = props.selectedTag === facet.raw;
                  return (
                    <View
                      role="button"
                      accessibilityLabel={buildWulfperlTagFacetA11yLabel(facet, active)}
                      accessibilityState={{ selected: active }}
                      onPress={() => props.onSelectTag(active ? null : facet.raw)}
                      class="px-[8px] py-[4px] rounded-full flex-row items-center gap-[4px]"
                      style={{
                        backgroundColor: active ? colors.accentSoft : colors.surfaceHigh,
                        borderWidth: 1,
                        borderColor: active ? colors.accent : "transparent",
                      }}
                    >
                      <Text
                        class="text-[11px] leading-[14px] font-semibold"
                        style={{ color: active ? colors.accent : colors.textPrimary }}
                      >
                        {formatWulfperlTagChipText(facet)}
                      </Text>
                      <Text class="text-[10px] leading-[14px]" style={{ color: colors.textMuted }}>
                        {String(facet.count)}
                      </Text>
                    </View>
                  );
                })
              ) : (
                <View
                  class="w-full px-[10px] py-[8px] rounded-[10px] gap-[3px]"
                  style={{
                    backgroundColor: colors.cardBg,
                    borderWidth: 1,
                    borderColor: colors.borderColor,
                  }}
                >
                  <Text class="text-[11px] leading-[15px] font-bold" style={{ color: colors.textPrimary }}>
                    暂无本地标签
                  </Text>
                  <Text class="text-[11px] leading-[16px]" style={{ color: colors.textMuted }}>
                    {WULFPERL_LABELS.sidebar.emptyTags}
                  </Text>
                </View>
              )}
            </View>
          </Scroll>
        )}
      </View>
    </View>
  );
}

export interface WulfperlSkwirBrowserPaneProps {
  readonly compact: boolean;
  readonly viewportWidth?: () => number;
  readonly isDark: boolean;
  readonly currentDir: string;
  readonly parentDir: string | null;
  readonly active: () => boolean;
  readonly items: () => readonly WulfperlFileEntry[];
  readonly dirLoading: boolean;
  readonly dirError: string | null;
  readonly searchQuery: string;
  readonly viewMode: SkwirViewMode;
  readonly demoArchivePath: string | null;
  readonly colors: WulfperlSkwirSectionColors;
  readonly onGoParent: (path: string) => void;
  readonly onReadCurrentDir: (path: string) => void;
  readonly onOpenDemoArchive: (path: string) => void;
  readonly onToggleViewMode: () => void;
  readonly onToggleTheme: () => void;
  readonly onSearchQueryChange: (value: string) => void;
  readonly onEntryPress: (
    item: WulfperlFileEntry,
    opts?: { readonly openFolderAsComic?: boolean; readonly forceEnter?: boolean },
  ) => void;
}

export function WulfperlSkwirBrowserPane(props: WulfperlSkwirBrowserPaneProps) {
  const { colors, items } = props;
  const hasImagesInDir = () => items().some((i) => i.isImage);
  const isGrid = () => props.viewMode === "grid";
  const compactCardWidth = () =>
    Math.max(140, Math.floor((Math.max(320, props.viewportWidth?.() ?? 390) - 24 - 10) / 2));

  return (
    <View class="flex-1 flex-col overflow-hidden">
      {/* Top bar */}
      <SiteTitle>
      <View
        class={props.compact ? "px-[12px] py-[8px] flex-row items-center justify-between gap-[8px] flex-wrap" : "px-[14px] py-[10px] flex-row items-center justify-between gap-[10px] flex-wrap"}
        style={{
          backgroundColor: colors.cardBg,
          borderBottomWidth: 1,
          borderColor: colors.borderColor,
        }}
      >
        <View class="flex-row items-center gap-[8px] flex-1" style={{ minWidth: 0 }}>
          <View
            class="w-[30px] h-[30px] rounded-[10px] items-center justify-center shrink-0"
            style={{ backgroundColor: colors.accentSoft }}
          >
            <VenireGlyph name="folder" size={16} color={() => colors.accent} />
          </View>
          <View class="flex-col flex-1" style={{ minWidth: 0 }}>
            {props.compact ? (
              <SiteTitleWorkspaceAnchor class="flex-row items-center" style={{ flexShrink: 0 }}>
                <Text class="text-[15px] leading-[19px] font-extrabold" style={{ color: colors.textPrimary }}>
                  {WULFPERL_LABELS.browser.title}
                </Text>
              </SiteTitleWorkspaceAnchor>
            ) : (
              <Text class="text-[15px] leading-[19px] font-extrabold" style={{ color: colors.textPrimary }}>
                {WULFPERL_LABELS.browser.title}
              </Text>
            )}
            <Text
              class="text-[11px] leading-[14px]"
              style={{ color: colors.textMuted, minWidth: 0, numberOfLines: 1 }}
            >
              {props.currentDir || WULFPERL_LABELS.browser.subtitleFallback}
            </Text>
          </View>
        </View>

        <View class="flex-row items-center gap-[6px] flex-wrap">
          {props.parentDir ? (
            <View
              role="button"
              accessibilityLabel={buildWulfperlToolbarActionA11yLabel("goParent")}
              onPress={() => props.onGoParent(props.parentDir!)}
              class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
              style={{ backgroundColor: colors.surfaceHigh }}
            >
              <Text class="text-[12px] leading-[16px] font-bold" style={{ color: colors.textPrimary }}>
                {WULFPERL_LABELS.browser.goParent}
              </Text>
            </View>
          ) : null}
          {hasImagesInDir() && props.currentDir ? (
            <View
              role="button"
              accessibilityLabel={buildWulfperlToolbarActionA11yLabel("readCurrentDir")}
              onPress={() => props.onReadCurrentDir(props.currentDir)}
              class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
              style={{ backgroundColor: colors.accentSoft }}
            >
              <Text class="text-[12px] leading-[16px] font-bold" style={{ color: colors.accent }}>
                {WULFPERL_LABELS.browser.readCurrentDir}
              </Text>
            </View>
          ) : null}
          {props.demoArchivePath ? (
            <View
              role="button"
              accessibilityLabel={buildWulfperlToolbarActionA11yLabel("openDemoCbz")}
              onPress={() => props.onOpenDemoArchive(props.demoArchivePath!)}
              class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
              style={{ backgroundColor: colors.accentSoft }}
            >
              <Text class="text-[12px] leading-[16px] font-bold" style={{ color: colors.accent }}>
                {WULFPERL_LABELS.browser.openDemoCbz}
              </Text>
            </View>
          ) : null}
          <View
            role="button"
            accessibilityLabel={buildWulfperlViewSwitchA11yLabel(isGrid())}
            accessibilityState={{ selected: !isGrid() }}
            onPress={props.onToggleViewMode}
            class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
            style={{ backgroundColor: colors.surfaceHigh }}
          >
            <Text class="text-[12px] leading-[16px] font-bold" style={{ color: colors.textPrimary }}>
              {getViewSwitchLabel(isGrid())}
            </Text>
          </View>
          <View
            role="button"
            accessibilityLabel={buildWulfperlThemeToggleA11yLabel(props.isDark)}
            accessibilityState={{ checked: props.isDark }}
            onPress={props.onToggleTheme}
            class="h-[30px] px-[10px] rounded-[9px] items-center justify-center"
            style={{ backgroundColor: colors.surfaceHigh }}
          >
            <Text class="text-[12px] leading-[16px] font-bold" style={{ color: colors.textPrimary }}>
              {getThemeToggleLabel(props.isDark)}
            </Text>
          </View>
        </View>
      </View>
      </SiteTitle>

      {/* Search & status strip */}
      <View
        class={props.compact ? "px-[12px] py-[8px] flex-row items-center justify-between gap-[8px]" : "px-[14px] py-[8px] flex-row items-center justify-between gap-[10px]"}
        style={{ borderBottomWidth: 1, borderColor: colors.borderColor }}
      >
        <Input
          value={props.searchQuery}
          readonly={!props.active()}
          accessibilityLabel={buildWulfperlToolbarActionA11yLabel("searchInput")}
          onChange={(e) => { if (props.active()) props.onSearchQueryChange(e.value); }}
          placeholder={WULFPERL_LABELS.browser.searchPlaceholder}
          class="flex-1 h-[32px] px-[10px] rounded-[9px] text-[12px]"
          style={{ backgroundColor: colors.cardBg, color: colors.textPrimary }}
        />
        <Text class="text-[11px] leading-[14px] font-semibold shrink-0" style={{ color: colors.textMuted }}>
          {formatWulfperlDirectoryStatus(props.dirLoading, items().length)}
        </Text>
      </View>

      {/* Directory entries */}
      <SiteScroll class="flex-1" onScroll={() => props.active()}>
        <View class={props.compact ? "p-[12px] gap-[10px]" : "p-[14px] gap-[10px]"}>
          {props.dirError ? (
            <Text
              class="text-[12px] leading-[17px]"
              style={{
                color: props.isDark
                  ? VENIRE_EXPRESSIVE_SURFACES.dark.error
                  : VENIRE_EXPRESSIVE_SURFACES.light.error,
              }}
            >
              {props.dirError}
            </Text>
          ) : items().length === 0 && !props.dirLoading ? (
            <View
              class="p-[20px] rounded-[14px] items-center justify-center gap-[8px]"
              style={{
                backgroundColor: colors.cardBg,
                borderWidth: 1,
                borderColor: colors.borderColor,
              }}
            >
              <Text class="text-[13px] leading-[18px] font-bold" style={{ color: colors.textPrimary }}>
                {WULFPERL_LABELS.browser.emptyTitle}
              </Text>
              <Text class="text-[12px] leading-[17px]" style={{ color: colors.textMuted }}>
                {WULFPERL_LABELS.browser.emptyHint}
              </Text>
            </View>
          ) : isGrid() ? (
            <View class="flex-row flex-wrap gap-[10px]">
              {items().slice(0, 120).map((item) => {
                const badge = getWulfperlEntryBadgeMeta(item, colors.accent);
                const safePreviewUri = normalizeWulfperlSafeUrl(item.previewUri);
                return (
                  <View
                    role="button"
                    accessibilityLabel={buildWulfperlEntryCardA11yLabel(item)}
                    onPress={() => props.onEntryPress(item)}
                    class={props.compact ? "rounded-[12px] overflow-hidden" : "w-[184px] rounded-[12px] overflow-hidden"}
                    style={{
                      ...(props.compact ? { width: compactCardWidth() } : {}),
                      backgroundColor: colors.cardBg,
                      borderWidth: 1,
                      borderColor: colors.borderColor,
                    }}
                  >
                    <View
                      class="w-full h-[112px] items-center justify-center relative"
                      style={{ backgroundColor: colors.surfaceHigh }}
                    >
                      {safePreviewUri ? (
                        <Image
                          src={safePreviewUri}
                          class="w-full h-full"
                          style={{ objectFit: "cover" }}
                        />
                      ) : (
                        <VenireGlyph
                          name={badge.glyph}
                          size={28}
                          color={() => badge.color}
                        />
                      )}
                      <View
                        class="absolute top-[6px] left-[6px] px-[6px] py-[2px] rounded-[6px]"
                        style={{
                          backgroundColor: colors.surfaceHigh,
                          borderWidth: 1,
                          borderColor: colors.borderColor,
                        }}
                      >
                        <Text class="text-[10px] leading-[13px] font-bold" style={{ color: colors.textPrimary }}>
                          {badge.label}
                        </Text>
                      </View>
                      {item.isDir ? (
                        <View
                          role="button"
                          accessibilityLabel={buildWulfperlOpenDirAsComicA11yLabel(item.name)}
                          onPress={() => props.onEntryPress(item, { openFolderAsComic: true })}
                          class="absolute top-[6px] right-[6px] px-[6px] py-[2px] rounded-[6px]"
                          style={{ backgroundColor: colors.accentSoft }}
                        >
                          <Text class="text-[10px] leading-[13px] font-bold" style={{ color: colors.accent }}>
                            {WULFPERL_LABELS.entry.read}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <View class="p-[8px] gap-[4px]">
                      <Text
                        class="text-[12px] leading-[16px] font-bold"
                        style={{ color: colors.textPrimary }}
                      >
                        {formatWulfperlCardTitle(item.name)}
                      </Text>
                      <Text class="text-[10px] leading-[13px]" style={{ color: colors.textMuted }}>
                        {formatWulfperlEntryStatus(item)}
                      </Text>
                      {item.tags.length > 0 ? (
                        <View class="flex-row flex-wrap gap-[4px] pt-[2px]">
                          {item.tags.slice(0, 3).map((t) => {
                            const chip = formatWulfperlTagChipText(t);
                            return chip ? (
                              <View
                                class="px-[6px] py-[1px] rounded-full"
                                style={{ backgroundColor: colors.accentSoft }}
                              >
                                <Text class="text-[10px] leading-[13px]" style={{ color: colors.accent }}>
                                  {chip}
                                </Text>
                              </View>
                            ) : null;
                          })}
                        </View>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View class="flex-col gap-[6px]">
              {items().slice(0, 200).map((item) => {
                const badge = getWulfperlEntryBadgeMeta(item, colors.accent);
                return (
                  <View
                    role="button"
                    accessibilityLabel={buildWulfperlEntryCardA11yLabel(item)}
                    onPress={() => props.onEntryPress(item)}
                    class="px-[12px] py-[9px] rounded-[10px] flex-row items-center justify-between gap-[10px]"
                    style={{
                      backgroundColor: colors.cardBg,
                      borderWidth: 1,
                      borderColor: colors.borderColor,
                    }}
                  >
                    <View class="flex-row items-center gap-[10px] flex-1" style={{ minWidth: 0 }}>
                      <VenireGlyph
                        name={badge.glyph}
                        size={16}
                        color={() => badge.color}
                      />
                      <Text
                        class="text-[12px] leading-[16px] font-bold flex-1"
                        style={{ color: colors.textPrimary, minWidth: 0, numberOfLines: 1 }}
                      >
                        {formatWulfperlCardTitle(item.name)}
                      </Text>
                    </View>
                    <View class="flex-row items-center gap-[8px]">
                      {item.isDir ? (
                        <View
                          role="button"
                          accessibilityLabel={buildWulfperlOpenDirAsComicA11yLabel(item.name)}
                          onPress={() => props.onEntryPress(item, { openFolderAsComic: true })}
                          class="px-[7px] py-[2px] rounded-[6px]"
                          style={{ backgroundColor: colors.accentSoft }}
                        >
                          <Text class="text-[10px] leading-[13px] font-bold" style={{ color: colors.accent }}>
                            {WULFPERL_LABELS.entry.read}
                          </Text>
                        </View>
                      ) : null}
                      {item.tags.slice(0, 2).map((t) => {
                        const chip = formatWulfperlTagChipText(t);
                        return chip ? (
                          <Text class="text-[10px] leading-[13px]" style={{ color: colors.accent }}>
                            {chip}
                          </Text>
                        ) : null;
                      })}
                      <Text class="text-[11px] leading-[14px]" style={{ color: colors.textMuted }}>
                        {formatWulfperlListTrailingStatus(item)}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </SiteScroll>
    </View>
  );
}
