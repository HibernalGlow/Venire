import { CardFieldControls } from "../src/CardFieldControls";
import localPreview from "../FeedCardsShowcase_cover_main.png";
import { SpotlightControls, ReactionControls } from "../src/WidgetMediaControls";
import { WidgetTagControl } from "../src/WidgetTagControl";
import { ConfiguredArtworkCard } from "../src/ConfiguredArtworkCard";
import { stageNodes, stagePin, stageTarget } from "../../packages/venire-ui/src/components/settings/SettingsLiveScene";
/**
 * Bento card visual previews and inline detail section renderers for `PtiloSettingsPage`.
 * Mechanically extracted from `PtiloSettingsPage.tsx` (r71), split with
 * `ptilo_settings_page_visuals_parts.tsx` (r178).
 */
import { signal, Text, View } from "nsh";
import { Badge, Card as M3Card, Switch } from "nsh-m3";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { withAlpha } from "../../packages/venire-ui/src/components/settings/settings_tokens";
import { normalizeLocaleTag, tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  clampInt,
  type SettingsSectionRenderCtx,
} from "./ptilo_settings_page_shared";
import { renderA11yChip, renderA11yPill } from "./ptilo_settings_page_visuals_parts";

export {
  renderDownloadSection,
  renderFushiMediaSection,
  renderNavigationSection,
  renderNetworkSection,
  renderPermissionsSection,
} from "./ptilo_settings_page_visuals_parts";

const MOTION_TIER_LABELS: Readonly<Record<string, string>> = {
  off: "关闭",
  reduced: "精简",
  standard: "标准",
  rich: "丰富",
};

export function renderAppearanceSection(ctx: SettingsSectionRenderCtx) {
  const { store, scheme, tc, writeSetting, toggleBool, selectSection, setLastWriteError, Pill, Chip, Card, TwoColStage } = ctx;
  const sc = scheme();
  const rawLanguage = store.languagePreference();
  const activeLocale = normalizeLocaleTag(rawLanguage);
  const isSystemLang = activeLocale === null && rawLanguage.trim().toLowerCase() === "system";
  const effectiveLocale = activeLocale ?? (isSystemLang ? null : "zh-CN");
  const applyLanguage = (next: string) => {
    setLastWriteError(null);
    void store.setLanguagePreference(next).catch((err) => {
      setLastWriteError(err instanceof Error ? err.message : String(err));
    });
  };
  const motionTier = store.stringValue("appearance.motionTier", "rich");
  const motionTierLabel = MOTION_TIER_LABELS[motionTier] ?? "丰富";
  const targetHz = store.numberValue("performance.targetHz", 60);
  const titleBarMode = store.stringValue("appearance.desktopTitleBarMode", "fused");
  const danmakuSpamFilter = store.boolValue("appearance.danmakuSpamFilter", true);
  const danmakuDrawerOpen = store.boolValue("appearance.danmakuDrawerOpen", false);
  const shapeMorphEnabled = store.boolValue("appearance.shapeMorphEnabled", true);
  const hideSingleArtworkTab = store.boolValue("appearance.hideSingleArtworkTab", true);
  const showDetailPlaceholder = store.boolValue("appearance.showDetailPlaceholder", true);
  const showDetailThumbBar = store.boolValue("appearance.showDetailThumbBar", true);
  const langDisplay =
    effectiveLocale === "en"
      ? "English"
      : effectiveLocale === "ja-JP"
        ? "日本語"
        : effectiveLocale === null
          ? tr("ptilo.follow_system")
          : tr("ptilo.simplified_chinese");
  const hzPin = stageTarget(binding => (
    <View {...binding}><Badge inline label={`${targetHz} Hz`} containerColor="primaryContainer" contentColor="onPrimaryContainer" /></View>
  ));
  const langPin = stageTarget(binding => (
    <Text
      {...binding} testID={binding.ref ? "appearance-lang-preview" : undefined}
      accessibilityLabel={`外观预览：${langDisplay}，动效等级${motionTierLabel}`}
      style={{ fontSize: 11, fontWeight: "700", color: sc.primary }}
    >{`${langDisplay} · ${motionTierLabel}`}</Text>
  ));
  return TwoColStage(
    "appearance",
    stageNodes(
      { id: "stage", content: (
      <M3Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8, borderRadius: 18, borderWidth: 1, borderColor: withAlpha(sc.primary, 0.3) }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 5 }}>
                <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: sc.error }} />
                <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: withAlpha(tc().tertiary, 0.9) }} />
                <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: withAlpha(tc().primary, 0.9) }} />
              </View>
              {langPin.live()}
            </View>
            {hzPin.live()}
          </View>
          <View style={{ height: 126, borderRadius: 14, backgroundColor: tc().surfaceContainerHigh, padding: 12, justifyContent: "space-between", borderWidth: 1, borderColor: withAlpha(tc().primary, 0.36) }}>
            <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: withAlpha(sc.surfaceContainerLow, 0.88), alignSelf: "flex-start" }}>
              <Text style={{ fontSize: 10.5, color: sc.onSurfaceVariant }}>{`弹幕流 · 全部评论 · ${titleBarMode === "fused" ? "内嵌" : titleBarMode === "transparent" ? "透明" : "原生"}`}</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", columnGap: 8 }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontSize: 14, fontWeight: "800", color: sc.onSurface }}>夏夜星轨与海风</Text>
                <Text style={{ fontSize: 10.5, color: sc.onSurfaceVariant }}>纸风车工作室 · ♥ 4.8k</Text>
              </View>
              <View style={{ flexShrink: 0 }}><Badge inline label="悬浮居中" containerColor="primaryContainer" contentColor="onPrimaryContainer" /></View>
            </View>
          </View>
        </View>
      </M3Card>
      ) },
      { id: "motion", title: "动效等级（性能与质感）", content: (
      <Card glyph="sparkle" title="动效等级（性能与质感）" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "动效等级", label: "关闭", active: motionTier === "off", onPress: () => writeSetting("appearance.motionTier", "off") })}
          {renderA11yPill(Pill, { group: "动效等级", label: "精简", active: motionTier === "reduced", onPress: () => writeSetting("appearance.motionTier", "reduced") })}
          {renderA11yPill(Pill, { group: "动效等级", label: "标准", active: motionTier === "standard", onPress: () => writeSetting("appearance.motionTier", "standard") })}
          {renderA11yPill(Pill, { group: "动效等级", label: "丰富", active: motionTier === "rich", onPress: () => writeSetting("appearance.motionTier", "rich") })}
          {renderA11yChip(Chip, { group: "动效开关", testID: "toggle-shape-morph", label: "MD3E 形状形变动效", glyph: "sparkle", active: shapeMorphEnabled, onPress: () => toggleBool("appearance.shapeMorphEnabled", true) })}
        </View>
      </Card>
      ) },
      { id: "titlebar", title: "桌面窗口标题栏", content: (
      <Card glyph="windowMaximize" title="桌面窗口标题栏" subtitle="内容顶到窗口最上方，红绿灯浮在内容之上" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "窗口标题栏", label: "原生", active: titleBarMode === "native", onPress: () => writeSetting("appearance.desktopTitleBarMode", "native") })}
          {renderA11yPill(Pill, { group: "窗口标题栏", label: "透明", active: titleBarMode === "transparent", onPress: () => writeSetting("appearance.desktopTitleBarMode", "transparent") })}
          {renderA11yPill(Pill, { group: "窗口标题栏", label: "内嵌", active: titleBarMode === "fused", onPress: () => writeSetting("appearance.desktopTitleBarMode", "fused") })}
        </View>
      </Card>
      ) },
    ),
    stageNodes(
      { id: "language", title: tr("ptilo.interface_language"), target: "stage", pin: langPin, layer: () => langDisplay, content: (
      <Card glyph="translate" title={tr("ptilo.interface_language")} accent={tc().primary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: tr("ptilo.interface_language"), testID: "lang-system", label: tr("ptilo.follow_system"), active: isSystemLang, onPress: () => applyLanguage("system") })}
          {renderA11yPill(Pill, { group: tr("ptilo.interface_language"), testID: "lang-zh", label: "简体中文", active: effectiveLocale === "zh-CN", onPress: () => applyLanguage("zh-CN") })}
          {renderA11yPill(Pill, { group: tr("ptilo.interface_language"), testID: "lang-en", label: "English", active: effectiveLocale === "en", onPress: () => applyLanguage("en-US") })}
          {renderA11yPill(Pill, { group: tr("ptilo.interface_language"), testID: "lang-ja", label: "日本語", active: effectiveLocale === "ja-JP", onPress: () => applyLanguage("ja-JP") })}
        </View>
      </Card>
      ) },
      { id: "detail", title: "详情布局与工具区", content: (
      <Card glyph="openInFull" title="详情布局与工具区" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "详情布局", testID: "toggle-hide-single-tab", label: "单作品隐藏标签栏", active: hideSingleArtworkTab, onPress: () => toggleBool("appearance.hideSingleArtworkTab", true) })}
          {renderA11yChip(Chip, { group: "详情布局", testID: "toggle-detail-placeholder", label: "空态占位面板", active: showDetailPlaceholder, onPress: () => toggleBool("appearance.showDetailPlaceholder", true) })}
          {renderA11yChip(Chip, { group: "详情布局", testID: "toggle-thumb-bar", label: "缩略图底栏", active: showDetailThumbBar, onPress: () => toggleBool("appearance.showDetailThumbBar", true) })}
          {renderA11yPill(Pill, { group: "详情导航", testID: "open-detail-components", label: "详情组件设置", active: false, onPress: () => selectSection("navigation") })}
        </View>
      </Card>
      ) },
      { id: "comments", title: "启用垃圾评论与非文字评论过滤", content: (
      <Card glyph="comment" title="启用垃圾评论与非文字评论过滤" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <Switch
            testID="toggle-danmaku-filter"
            label="过滤水军弹幕"
            accessibilityLabel={`过滤水军弹幕，${danmakuSpamFilter ? "已开启" : "已关闭"}`}
            accessibilityState={{ checked: danmakuSpamFilter }}
            icons
            checked={danmakuSpamFilter}
            onChange={(e) => writeSetting("appearance.danmakuSpamFilter", e.checked)}
          />
          {renderA11yPill(Pill, { group: "弹幕控制", testID: "toggle-danmaku-drawer", label: "弹幕控制抽屉", active: danmakuDrawerOpen, onPress: () => toggleBool("appearance.danmakuDrawerOpen", false) })}
        </View>
      </Card>
      ) },
      { id: "performance", title: "性能模式", target: "stage", pin: hzPin, layer: () => targetHz + " Hz", content: (
      <Card glyph="speed" title="性能模式" subtitle="屏幕为 60 Hz 或更低，或开启系统省电时，将自动启用省电档。" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "性能模式", testID: "perf-120", label: "120 Hz 流畅", active: targetHz >= 100, onPress: () => writeSetting("performance.targetHz", 120) })}
          {renderA11yPill(Pill, { group: "性能模式", testID: "perf-60", label: "60 Hz 省电", active: targetHz < 100, onPress: () => writeSetting("performance.targetHz", 60) })}
        </View>
      </Card>
      ) },
    ),
  );
}

export function renderCardsSection(ctx: SettingsSectionRenderCtx) {
  const { store, scheme, tc, writeSetting, toggleBool, stepNumber, Pill, Chip, Stepper, Card, TwoColStage } = ctx;
  const sc = scheme();
  const framePin = stagePin(), metaPin = stagePin(), authorPin = stagePin();
  // The direct settings route can run before any feed exists. The local
  // example mounts the production card without fetching or favoriting a work.
  const artwork = ctx.previewArtwork?.() ?? {
    id: "settings-example", cover: localPreview, title: tr("board.sampleTitle"),
    artistName: tr("board.sampleArtist"), bookmarkCount: 415, pageCount: 3,
    rankBadge: 1, tags: [{name: tr("board.sampleTag"), kind: "favorite" as const}],
  };
  const previewBookmark = signal(false);
  const infoStyle = store.stringValue("cards.cardInfoStyle", "overlay");
  const layoutMode = store.stringValue("cards.feedLayoutMode", "masonry");
  const aspect = store.stringValue("cards.cardAspectMode", "MASONRY").toUpperCase();
  const radius = store.numberValue("cards.cardCornerRadiusDp", 8);
  const borderW = store.numberValue("cards.cardBorderWidthDp", 0);
  const elevation = store.numberValue("cards.cardElevationDp", 1);
  const minWidth = store.numberValue("cards.cardMinWidthDp", 210);
  const spacing = store.numberValue("cards.cardGridSpacingDp", 12);
  const artistCount = store.numberValue("cards.recommendedArtistPreviewCount", 6);
  const renderArtwork = (interactive: boolean) => (
    <ConfiguredArtworkCard testID={interactive ? "settings-artwork-preview" : undefined} store={store} artwork={artwork}
      width={Math.min(260, minWidth)} height={aspect === "SQUARE" ? Math.min(260, minWidth) : 244}
      cornerRadius={radius} bookmarked={previewBookmark}
      onToggleBookmark={() => { if (interactive) previewBookmark.update(v => !v); }}
      metadataAnchor={interactive ? metaPin : undefined} authorAnchor={interactive ? authorPin : undefined} />
  );
  const densityPin = stageTarget(binding => (
    <Text {...binding} style={{ fontSize: 10.5, color: sc.onSurfaceVariant }}>{`${infoStyle === "overlay" ? "叠层" : infoStyle === "classic" || infoStyle === "below" ? "经典" : "纯图"} · 圆角 ${radius}dp · 间距 ${spacing}dp · 列宽 ${minWidth}dp`}</Text>
  ));
  const fragment = { frame: framePin, render: () => renderArtwork(false) };
  return TwoColStage(
    "cards",
    stageNodes(
      { id: "stage", content: (
      <View style={{ padding: 12, borderRadius: 18, backgroundColor: tc().surfaceContainerLow, borderWidth: 1, borderColor: withAlpha(sc.primary, 0.25), alignItems: "center", rowGap: 7 }}>
        <View ref={framePin.ref} onLayout={framePin.measure} style={{ maxWidth: "100%" }}>
          {renderArtwork(true)}
        </View>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          <Switch testID="preview-show-title" label={tr("board.title")} checked={store.boolValue("cards.cardShowTitle", true)}
            onChange={e => writeSetting("cards.cardShowTitle", e.checked)} />
          <Switch testID="preview-show-author" label={tr("board.author")} checked={store.boolValue("cards.cardShowAuthor", true)}
            onChange={e => writeSetting("cards.cardShowAuthor", e.checked)} />
        </View>
        <WidgetTagControl store={store} onError={ctx.setLastWriteError} />
        {densityPin.live()}
      </View>
      ) },
      { id: "badges", title: tr("board.setting:cards.badges"), content: (
      <Card pin="cards.badges" glyph="sparkle" title={tr("board.setting:cards.badges")} accent={tc().secondary}>
        <CardFieldControls group="cards.badges" store={store} onError={ctx.setLastWriteError} />
      </Card>
      ) },
      { id: "interaction", title: "流式布局与交互 · 组件设置", content: (
      <Card glyph="gridView" title="流式布局与交互 · 组件设置" subtitle="卡片密度、快捷操作与长按菜单" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "流式布局", label: "双列自动切换", active: store.boolValue("cards.autoTwoColumn", true), onPress: () => toggleBool("cards.autoTwoColumn", true) })}
          {renderA11yChip(Chip, { group: "流式布局", label: "长按快速预览", active: store.boolValue("cards.longPressPreview", true), onPress: () => toggleBool("cards.longPressPreview", true) })}
        </View>
      </Card>
      ) },
      { id: "spotlight", title: "默认媒体聚光灯", content: (
      <Card pin="cards.spotlight" glyph="sparkle" title={tr("board.setting:cards.spotlight")} accent={tc().tertiary}>
        <SpotlightControls store={store} onError={ctx.setLastWriteError} />
      </Card>
      ) },
    ),
    stageNodes(
      { id: "frame", title: "画框信息栏与质感", target: "stage", pin: framePin, fragment, layer: () => infoStyle + " · " + radius + " dp", content: (
      <Card pin="cards.surface" glyph="dashboard" title="画框信息栏与质感" accent={tc().primary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "信息栏风格", label: "经典", active: infoStyle === "classic" || infoStyle === "below", onPress: () => writeSetting("cards.cardInfoStyle", "classic") })}
          {renderA11yPill(Pill, { group: "信息栏风格", label: "叠层", active: infoStyle === "overlay", onPress: () => writeSetting("cards.cardInfoStyle", "overlay") })}
          {renderA11yPill(Pill, { group: "信息栏风格", label: "纯图", active: infoStyle === "pure" || infoStyle === "minimal", onPress: () => writeSetting("cards.cardInfoStyle", "pure") })}
        </View>
        <Stepper testID="card-radius" label="圆角半径" valueText={`${radius}dp`} value={radius} min={0} max={28} step={2} onValue={(n) => writeSetting("cards.cardCornerRadiusDp", n)} onDec={() => stepNumber("cards.cardCornerRadiusDp", 8, -2, 0, 28)} onInc={() => stepNumber("cards.cardCornerRadiusDp", 8, 2, 0, 28)} />
        <View style={{ flexDirection: "row", columnGap: 10 }}>
          <View style={{ flex: 1, minWidth: 0 }}><Stepper label="边框" valueText={`${borderW}dp`} value={borderW} min={0} max={4} step={1} onValue={(n) => writeSetting("cards.cardBorderWidthDp", n)} onDec={() => stepNumber("cards.cardBorderWidthDp", 0, -1, 0, 4)} onInc={() => stepNumber("cards.cardBorderWidthDp", 0, 1, 0, 4)} /></View>
          <View style={{ flex: 1, minWidth: 0 }}><Stepper label="阴影" valueText={`${elevation}dp`} value={elevation} min={0} max={8} step={1} onValue={(n) => writeSetting("cards.cardElevationDp", n)} onDec={() => stepNumber("cards.cardElevationDp", 1, -1, 0, 8)} onInc={() => stepNumber("cards.cardElevationDp", 1, 1, 0, 8)} /></View>
        </View>
      </Card>
      ) },
      { id: "metadata", title: tr("board.setting:cards.title"), target: "stage", pin: metaPin, fragment, layer: () => store.boolValue("cards.cardShowTitle", true) ? artwork.title : "—", content: (
      <Card pin="cards.title" glyph="edit" title={tr("board.setting:cards.title")} accent={tc().secondary}>
        <CardFieldControls group="cards.title" store={store} onError={ctx.setLastWriteError} />
      </Card>
      ) },
      { id: "artist", title: tr("board.setting:cards.author"), target: "stage", pin: authorPin, fragment, lowerPort: true,
        layer: () => store.boolValue("cards.cardShowAuthor", true) ? artwork.artistName : "—", content: (
      <Card pin="cards.author" glyph="edit" title={tr("board.setting:cards.author")} accent={tc().tertiary}>
        <CardFieldControls group="cards.author" store={store} onError={ctx.setLastWriteError} />
      </Card>
      ) },
      { id: "density", title: "网格密度与画幅比例", target: "stage", pin: densityPin, layer: () => minWidth + " × " + spacing + " dp", content: (
      <Card pin="cards.feed_density_component" glyph="gridView" title="网格密度与画幅比例" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "网格布局", label: "瀑布流", active: layoutMode === "masonry", onPress: () => writeSetting("cards.feedLayoutMode", "masonry") })}
          {renderA11yPill(Pill, { group: "网格布局", label: "信息流", active: layoutMode === "stream", onPress: () => writeSetting("cards.feedLayoutMode", "stream") })}
          {renderA11yPill(Pill, { group: "画幅比例", label: "原比例", active: aspect === "MASONRY", onPress: () => writeSetting("cards.cardAspectMode", "MASONRY") })}
          {renderA11yPill(Pill, { group: "画幅比例", label: "1:1", active: aspect === "SQUARE", onPress: () => writeSetting("cards.cardAspectMode", "SQUARE") })}
          {renderA11yChip(Chip, { group: "瀑布流展墙", testID: "toggle-masonry-weighted-wall", label: "展墙权重占比", glyph: "sparkle", active: store.boolValue("cards.masonryWeightedWall", false), onPress: () => toggleBool("cards.masonryWeightedWall", false) })}
        </View>
        <View style={{ flexDirection: "row", columnGap: 10 }}>
          <View style={{ flex: 1, minWidth: 0 }}><Stepper testID="card-min-width" label="列宽" valueText={`${minWidth}dp`} value={minWidth} min={140} max={320} step={10} onValue={(n) => writeSetting("cards.cardMinWidthDp", n)} onDec={() => stepNumber("cards.cardMinWidthDp", 210, -10, 140, 320)} onInc={() => stepNumber("cards.cardMinWidthDp", 210, 10, 140, 320)} /></View>
          <View style={{ flex: 1, minWidth: 0 }}><Stepper testID="card-spacing" label="间距" valueText={`${spacing}dp`} value={spacing} min={4} max={24} step={2} onValue={(n) => writeSetting("cards.cardGridSpacingDp", n)} onDec={() => stepNumber("cards.cardGridSpacingDp", 12, -2, 4, 24)} onInc={() => stepNumber("cards.cardGridSpacingDp", 12, 2, 4, 24)} /></View>
        </View>
      </Card>
      ) },
      { id: "artist-count", title: tr("board.setting:cards.recommended_artists"), content: (
        <Card pin="cards.recommended_artists" glyph="gridView" title={tr("board.setting:cards.recommended_artists")}>
          <Stepper testID="artist-preview-count" label={tr("board.setting:cards.recommended_artists")} valueText={String(artistCount)}
            value={artistCount} min={1} max={12} step={1}
            onValue={n => writeSetting("cards.recommendedArtistPreviewCount", n)}
            onDec={() => stepNumber("cards.recommendedArtistPreviewCount", 6, -1, 1, 12)}
            onInc={() => stepNumber("cards.recommendedArtistPreviewCount", 6, 1, 1, 12)} />
        </Card>
      ) },
      { id: "reactions", title: tr("board.setting:cards.reactions"), content: (
        <Card pin="cards.reactions" glyph="heart" title={tr("board.setting:cards.reactions")} accent={tc().primary}>
          <ReactionControls store={store} onError={ctx.setLastWriteError} />
        </Card>
      ) },
    ),
  );
}
