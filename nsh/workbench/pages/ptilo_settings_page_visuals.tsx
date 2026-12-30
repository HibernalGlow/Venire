/**
 * Bento card visual previews and inline detail section renderers for `PtiloSettingsPage`.
 * Mechanically extracted from `PtiloSettingsPage.tsx` (r71).
 */
import { Canvas, Text, View } from "nsh";
import { Badge, Button, Card as M3Card, Divider, List, ListItem, Switch, TextField } from "nsh-m3";
import { VenireGlyph, type VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { withAlpha } from "../../packages/venire-ui/src/components/settings/settings_tokens";
import { normalizeLocaleTag, tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  clampInt,
  paneBg,
  resolveAccent,
  type PtiloSettingSectionSpec,
  type SettingsSectionRenderCtx,
} from "./ptilo_settings_page_shared";

const MOTION_TIER_LABELS: Readonly<Record<string, string>> = {
  off: "关闭",
  reduced: "精简",
  standard: "标准",
  rich: "丰富",
};

const HOST_MODE_LABELS: Readonly<Record<string, string>> = {
  auto: "自动择优",
  official: "官方源",
  mirror: "镜像加速",
};

const PROXY_TYPE_LABELS: Readonly<Record<string, string>> = {
  DIRECT: "直连",
  SYSTEM: "系统代理",
  HTTP: "HTTP",
  SOCKS5: "SOCKS5",
};

function a11yToggleLabel(label: string, selected: boolean, group?: string): string {
  const state = selected ? "已选中" : "未选中";
  return group ? `${group}：${label}，${state}` : `${label}，${state}`;
}

function renderA11yPill(
  Pill: SettingsSectionRenderCtx["Pill"],
  opt: { label: string; active: boolean; onPress: () => void; testID?: string; group?: string },
) {
  return (
    <View
      accessibilityLabel={a11yToggleLabel(opt.label, opt.active, opt.group)}
      accessibilityState={{ selected: opt.active }}
    >
      <Pill testID={opt.testID} label={opt.label} active={opt.active} onPress={opt.onPress} />
    </View>
  );
}

function renderA11yChip(
  Chip: SettingsSectionRenderCtx["Chip"],
  opt: { label: string; active: boolean; onPress: () => void; testID?: string; glyph?: VenireGlyphName; group?: string },
) {
  return (
    <View
      accessibilityLabel={a11yToggleLabel(opt.label, opt.active, opt.group)}
      accessibilityState={{ selected: opt.active }}
    >
      <Chip testID={opt.testID} label={opt.label} active={opt.active} glyph={opt.glyph} onPress={opt.onPress} />
    </View>
  );
}

/** Mini visual artwork preview inside Bento Home cards (domain-specific, matching `settings-index.png`). */
export function BentoCardVisual(props: { section: PtiloSettingSectionSpec; isDark: boolean; colors: { primary: string; secondary: string; tertiary: string; error: string; onSurface: string; onSurfaceVariant: string; onPrimary: string; onPrimaryContainer: string }; heroTall?: boolean }) {
  const s = props.section;
  const c = props.colors;
  const pri = c.primary;
  const secAccent = resolveAccent(s.accent, c);
  switch (s.id) {
    case "cards":
      return (
        <View style={{ flexDirection: "row", columnGap: 5, height: props.heroTall ? 116 : 64 }}>
          <View style={{ flex: 1, borderRadius: 10, backgroundColor: withAlpha(pri, 0.72), padding: 6, justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
              <Text style={{ fontSize: 8, fontWeight: "800", color: c.onPrimary, backgroundColor: withAlpha(c.onSurface, 0.55), paddingHorizontal: 4, borderRadius: 999 }}>3P</Text>
            </View>
            <View style={{ rowGap: 3 }}>
              <View style={{ height: 4, width: "70%", borderRadius: 99, backgroundColor: withAlpha(c.onPrimary, 0.82) }} />
              {props.heroTall ? <View style={{ height: 3, width: "48%", borderRadius: 99, backgroundColor: withAlpha(c.onPrimary, 0.48) }} /> : null}
            </View>
          </View>
          <View style={{ flex: 1, rowGap: 4 }}>
            <View style={{ flex: 1, borderRadius: 8, backgroundColor: withAlpha(pri, 0.44) }} />
            <View style={{ flex: 1.35, borderRadius: 8, backgroundColor: withAlpha(pri, 0.62), padding: 4, alignItems: "flex-end", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 7.5, fontWeight: "800", color: c.onPrimary, backgroundColor: withAlpha(c.onSurface, 0.5), paddingHorizontal: 3, borderRadius: 999 }}>AI</Text>
              {props.heroTall ? <View style={{ height: 3, width: "60%", borderRadius: 99, backgroundColor: withAlpha(c.onPrimary, 0.55), alignSelf: "flex-start" }} /> : null}
            </View>
          </View>
        </View>
      );
    case "theme":
      return (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 40 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {[pri, c.secondary, c.tertiary].map((hex, i) => (
              <View style={{ width: 26, height: 26, borderRadius: 999, backgroundColor: hex, marginLeft: i === 0 ? 0 : -9 }} />
            ))}
          </View>
          <Badge inline label={props.isDark ? "深色" : "浅色"} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
        </View>
      );
    case "reader":
      return (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 40 }}>
          <View style={{ rowGap: 2 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: pri }}>Aa</Text>
            <Badge inline label="分页 · 左至右" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
          <View style={{ width: 32, height: 32, flexDirection: "row", flexWrap: "wrap", gap: 3 }}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <View style={{ width: 8, height: 8, borderRadius: 2.5, backgroundColor: i === 4 ? c.tertiary : withAlpha(pri, 0.45) }} />
            ))}
          </View>
        </View>
      );
    case "navigation":
      return (
        <View style={{ height: 36, borderRadius: 11, backgroundColor: withAlpha(c.onSurface, props.isDark ? 0.14 : 0.1), paddingHorizontal: 10, justifyContent: "flex-end", paddingBottom: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", columnGap: 5, backgroundColor: withAlpha(pri, 0.22), paddingHorizontal: 10, paddingVertical: 3.5, borderRadius: 999, alignSelf: "center" }}>
            <View style={{ width: 13, height: 4, borderRadius: 999, backgroundColor: pri }} />
            <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: withAlpha(pri, 0.6) }} />
            <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: withAlpha(pri, 0.6) }} />
          </View>
        </View>
      );
    case "appearance":
      return (
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 7, height: 36 }}>
          <View style={{ flex: 1, height: 30, borderRadius: 9, backgroundColor: pri }} />
          <View style={{ alignItems: "center", rowGap: 2 }}>
            <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: withAlpha(pri, 0.55) }} />
            <Text style={{ fontSize: 8.5, color: pri, fontWeight: "700" }}>中文</Text>
          </View>
        </View>
      );
    case "gestureCommands":
      return (
        <View style={{ height: 36, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Canvas
            class="w-[74px] h-[30px]"
            draw={(cx, sz) => {
              cx.strokeStyle = pri;
              cx.lineWidth = 2.8;
              cx.lineCap = "round";
              cx.beginPath();
              cx.moveTo(6, sz.height * 0.72);
              cx.bezierCurveTo(24, 4, 48, sz.height - 4, sz.width - 8, sz.height * 0.32);
              cx.stroke();
              cx.fillStyle = c.tertiary;
              cx.beginPath(); cx.arc(6, sz.height * 0.72, 3, 0, Math.PI * 2); cx.fill();
              cx.fillStyle = c.onPrimaryContainer;
              cx.beginPath(); cx.arc(sz.width - 8, sz.height * 0.32, 3, 0, Math.PI * 2); cx.fill();
            }}
          />
          <Badge inline label="已绑 8 项" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
        </View>
      );
    default:
      return (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 30 }}>
          <View style={{ width: 28, height: 28, borderRadius: 10, backgroundColor: withAlpha(secAccent, props.isDark ? 0.22 : 0.14), alignItems: "center", justifyContent: "center" }}>
            <VenireGlyph name={s.glyph} size={15} color={() => secAccent} />
          </View>
          <Badge inline label={s.badge} containerColor="surfaceContainerHigh" contentColor="onSurfaceVariant" />
        </View>
      );
  }
}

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
  return TwoColStage(
    "appearance",
    <>
      <M3Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8, borderRadius: 18, borderWidth: 1, borderColor: withAlpha(sc.primary, 0.3) }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 5 }}>
                <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: sc.error }} />
                <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: withAlpha(tc().tertiary, 0.9) }} />
                <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: withAlpha(tc().primary, 0.9) }} />
              </View>
              <Text
                testID="appearance-lang-preview"
                accessibilityLabel={`外观预览：${langDisplay}，动效等级${motionTierLabel}`}
                style={{ fontSize: 11, fontWeight: "700", color: sc.primary }}
              >{`${langDisplay} · ${motionTierLabel}`}</Text>
            </View>
            <Badge inline label={`${targetHz} Hz`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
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
      <Card glyph="sparkle" title="动效等级（性能与质感）" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "动效等级", label: "关闭", active: motionTier === "off", onPress: () => writeSetting("appearance.motionTier", "off") })}
          {renderA11yPill(Pill, { group: "动效等级", label: "精简", active: motionTier === "reduced", onPress: () => writeSetting("appearance.motionTier", "reduced") })}
          {renderA11yPill(Pill, { group: "动效等级", label: "标准", active: motionTier === "standard", onPress: () => writeSetting("appearance.motionTier", "standard") })}
          {renderA11yPill(Pill, { group: "动效等级", label: "丰富", active: motionTier === "rich", onPress: () => writeSetting("appearance.motionTier", "rich") })}
          {renderA11yChip(Chip, { group: "动效开关", testID: "toggle-shape-morph", label: "MD3E 形状形变动效", glyph: "sparkle", active: shapeMorphEnabled, onPress: () => toggleBool("appearance.shapeMorphEnabled", true) })}
        </View>
      </Card>
      <Card glyph="windowMaximize" title="桌面窗口标题栏" subtitle="内容顶到窗口最上方，红绿灯浮在内容之上" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "窗口标题栏", label: "原生", active: titleBarMode === "native", onPress: () => writeSetting("appearance.desktopTitleBarMode", "native") })}
          {renderA11yPill(Pill, { group: "窗口标题栏", label: "透明", active: titleBarMode === "transparent", onPress: () => writeSetting("appearance.desktopTitleBarMode", "transparent") })}
          {renderA11yPill(Pill, { group: "窗口标题栏", label: "内嵌", active: titleBarMode === "fused", onPress: () => writeSetting("appearance.desktopTitleBarMode", "fused") })}
        </View>
      </Card>
    </>,
    <>
      <Card glyph="translate" title={tr("ptilo.interface_language")} accent={tc().primary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: tr("ptilo.interface_language"), testID: "lang-system", label: tr("ptilo.follow_system"), active: isSystemLang, onPress: () => applyLanguage("system") })}
          {renderA11yPill(Pill, { group: tr("ptilo.interface_language"), testID: "lang-zh", label: "简体中文", active: effectiveLocale === "zh-CN", onPress: () => applyLanguage("zh-CN") })}
          {renderA11yPill(Pill, { group: tr("ptilo.interface_language"), testID: "lang-en", label: "English", active: effectiveLocale === "en", onPress: () => applyLanguage("en-US") })}
          {renderA11yPill(Pill, { group: tr("ptilo.interface_language"), testID: "lang-ja", label: "日本語", active: effectiveLocale === "ja-JP", onPress: () => applyLanguage("ja-JP") })}
        </View>
      </Card>
      <Card glyph="openInFull" title="详情布局与工具区" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "详情布局", testID: "toggle-hide-single-tab", label: "单作品隐藏标签栏", active: hideSingleArtworkTab, onPress: () => toggleBool("appearance.hideSingleArtworkTab", true) })}
          {renderA11yChip(Chip, { group: "详情布局", testID: "toggle-detail-placeholder", label: "空态占位面板", active: showDetailPlaceholder, onPress: () => toggleBool("appearance.showDetailPlaceholder", true) })}
          {renderA11yChip(Chip, { group: "详情布局", testID: "toggle-thumb-bar", label: "缩略图底栏", active: showDetailThumbBar, onPress: () => toggleBool("appearance.showDetailThumbBar", true) })}
          {renderA11yPill(Pill, { group: "详情导航", testID: "open-detail-components", label: "详情组件设置", active: false, onPress: () => selectSection("navigation") })}
        </View>
      </Card>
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
      <Card glyph="speed" title="性能模式" subtitle="屏幕为 60 Hz 或更低，或开启系统省电时，将自动启用省电档。" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "性能模式", testID: "perf-120", label: "120 Hz 流畅", active: targetHz >= 100, onPress: () => writeSetting("performance.targetHz", 120) })}
          {renderA11yPill(Pill, { group: "性能模式", testID: "perf-60", label: "60 Hz 省电", active: targetHz < 100, onPress: () => writeSetting("performance.targetHz", 60) })}
        </View>
      </Card>
    </>,
  );
}

export function renderCardsSection(ctx: SettingsSectionRenderCtx) {
  const { store, scheme, tc, writeSetting, toggleBool, stepNumber, Pill, Chip, Stepper, Card, TwoColStage } = ctx;
  const sc = scheme();
  const infoStyle = store.stringValue("cards.cardInfoStyle", "overlay");
  const layoutMode = store.stringValue("cards.feedLayoutMode", "masonry");
  const aspect = store.stringValue("cards.cardAspectMode", "MASONRY").toUpperCase();
  const radius = store.numberValue("cards.cardCornerRadiusDp", 8);
  const borderW = store.numberValue("cards.cardBorderWidthDp", 0);
  const elevation = store.numberValue("cards.cardElevationDp", 1);
  const minWidth = store.numberValue("cards.cardMinWidthDp", 210);
  const spacing = store.numberValue("cards.cardGridSpacingDp", 12);
  const spotlightDefault = store.stringValue("cards.detailMediaSpotlightDefault", "bottom");
  const tagDisplayFavOnly = store.stringValue("cards.cardTagDisplayMode", "FAVORITES_ONLY") === "FAVORITES_ONLY";
  return TwoColStage(
    "cards",
    <>
      <View style={{ padding: 12, borderRadius: 18, backgroundColor: tc().surfaceContainerLow, borderWidth: 1, borderColor: withAlpha(sc.primary, 0.25), alignItems: "center", rowGap: 7 }}>
        <View style={{ width: 158, height: 146, borderRadius: clampInt(radius, 0, 28), borderWidth: borderW, borderColor: withAlpha(sc.primary, 0.6), backgroundColor: tc().surfaceContainerHigh, padding: 9, justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            {store.boolValue("cards.cardShowPageBadge", true) ? <Text style={{ fontSize: 9.5, fontWeight: "700", color: sc.onPrimary, backgroundColor: withAlpha(sc.onSurface, 0.55), paddingHorizontal: 5, paddingVertical: 1, borderRadius: 999 }}>3P</Text> : <View />}
            {store.boolValue("cards.cardShowAiBadge", true) ? <Badge inline label="AI" containerColor="tertiaryContainer" contentColor="onTertiaryContainer" /> : null}
          </View>
          {infoStyle !== "pure" && infoStyle !== "minimal" ? (
            <View style={{ rowGap: 2 }}>
              {store.boolValue("cards.cardShowTitle", true) ? <Text style={{ fontSize: 11.5, fontWeight: "700", color: tc().onSurface }}>夏夜星轨…</Text> : null}
              <View style={{ flexDirection: "row", justifyContent: "space-between", columnGap: 4 }}>
                <Text style={{ flex: 1, minWidth: 0, fontSize: 9.5, color: tc().onSurfaceVariant }}>纸风车</Text>
                <Text style={{ flexShrink: 0, fontSize: 9.5, fontWeight: "700", color: tc().primary }}>♥ 4.8k</Text>
              </View>
            </View>
          ) : null}
        </View>
        <Text style={{ fontSize: 10.5, color: sc.onSurfaceVariant }}>{`${infoStyle === "overlay" ? "叠层" : infoStyle === "classic" || infoStyle === "below" ? "经典" : "纯图"} · 圆角 ${radius}dp · 间距 ${spacing}dp · 列宽 ${minWidth}dp`}</Text>
      </View>
      <Card glyph="sparkle" title="角标显示" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "角标显示", label: "3P", active: store.boolValue("cards.cardShowPageBadge", true), onPress: () => toggleBool("cards.cardShowPageBadge", true) })}
          {renderA11yChip(Chip, { group: "角标显示", label: "AI", active: store.boolValue("cards.cardShowAiBadge", true), onPress: () => toggleBool("cards.cardShowAiBadge", true) })}
          {renderA11yChip(Chip, { group: "角标显示", label: "多图预览", active: store.boolValue("cards.masonryMultiImageCarousel", true), onPress: () => toggleBool("cards.masonryMultiImageCarousel", true) })}
          {renderA11yChip(Chip, { group: "角标显示", label: "#1", active: store.boolValue("cards.cardShowRankBadge", true), onPress: () => toggleBool("cards.cardShowRankBadge", true) })}
          {renderA11yChip(Chip, { group: "角标显示", label: "R-18", active: store.boolValue("cards.cardShowR18Badge", true), onPress: () => toggleBool("cards.cardShowR18Badge", true) })}
        </View>
      </Card>
      <Card glyph="gridView" title="流式布局与交互 · 组件设置" subtitle="卡片密度、快捷操作与长按菜单" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "流式布局", label: "双列自动切换", active: store.boolValue("cards.autoTwoColumn", true), onPress: () => toggleBool("cards.autoTwoColumn", true) })}
          {renderA11yChip(Chip, { group: "流式布局", label: "长按快速预览", active: store.boolValue("cards.longPressPreview", true), onPress: () => toggleBool("cards.longPressPreview", true) })}
        </View>
      </Card>
      <Card glyph="sparkle" title="默认媒体聚光灯" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {(["bottom", "left", "right", "overflow"] as const).map((pos) =>
            renderA11yPill(Pill, {
              group: "默认媒体聚光灯",
              label: pos === "bottom" ? "底部" : pos === "left" ? "左侧" : pos === "right" ? "右侧" : "越栏铺满",
              active: spotlightDefault === pos,
              onPress: () => writeSetting("cards.detailMediaSpotlightDefault", pos),
            }),
          )}
        </View>
      </Card>
    </>,
    <>
      <Card glyph="dashboard" title="画框信息栏与质感" accent={tc().primary}>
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
      <Card glyph="gridView" title="网格密度与画幅比例" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "网格布局", label: "瀑布流", active: layoutMode === "masonry", onPress: () => writeSetting("cards.feedLayoutMode", "masonry") })}
          {renderA11yPill(Pill, { group: "网格布局", label: "信息流", active: layoutMode === "stream", onPress: () => writeSetting("cards.feedLayoutMode", "stream") })}
          {renderA11yPill(Pill, { group: "画幅比例", label: "原比例", active: aspect === "MASONRY", onPress: () => writeSetting("cards.cardAspectMode", "MASONRY") })}
          {renderA11yPill(Pill, { group: "画幅比例", label: "1:1", active: aspect === "SQUARE", onPress: () => writeSetting("cards.cardAspectMode", "SQUARE") })}
        </View>
        <View style={{ flexDirection: "row", columnGap: 10 }}>
          <View style={{ flex: 1, minWidth: 0 }}><Stepper testID="card-min-width" label="列宽" valueText={`${minWidth}dp`} value={minWidth} min={140} max={320} step={10} onValue={(n) => writeSetting("cards.cardMinWidthDp", n)} onDec={() => stepNumber("cards.cardMinWidthDp", 210, -10, 140, 320)} onInc={() => stepNumber("cards.cardMinWidthDp", 210, 10, 140, 320)} /></View>
          <View style={{ flex: 1, minWidth: 0 }}><Stepper testID="card-spacing" label="间距" valueText={`${spacing}dp`} value={spacing} min={4} max={24} step={2} onValue={(n) => writeSetting("cards.cardGridSpacingDp", n)} onDec={() => stepNumber("cards.cardGridSpacingDp", 12, -2, 4, 24)} onInc={() => stepNumber("cards.cardGridSpacingDp", 12, 2, 4, 24)} /></View>
        </View>
      </Card>
      <Card glyph="edit" title="显示作品标题与作者" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "卡片字段", label: "作品标题", active: store.boolValue("cards.cardShowTitle", true), onPress: () => toggleBool("cards.cardShowTitle", true) })}
          {renderA11yChip(Chip, { group: "卡片字段", label: "收藏数", active: store.boolValue("cards.cardShowBookmarks", true), onPress: () => toggleBool("cards.cardShowBookmarks", true) })}
          {renderA11yChip(Chip, { group: "卡片字段", label: "画师名", active: store.boolValue("cards.cardShowAuthor", true), onPress: () => toggleBool("cards.cardShowAuthor", true) })}
          {renderA11yChip(Chip, { group: "卡片字段", label: "头像", active: store.boolValue("cards.cardShowAuthorAvatar", true), onPress: () => toggleBool("cards.cardShowAuthorAvatar", true) })}
          {renderA11yChip(Chip, { group: "卡片字段", label: "标签", active: store.boolValue("cards.cardShowTags", true), onPress: () => toggleBool("cards.cardShowTags", true) })}
          {renderA11yChip(Chip, { group: "卡片字段", label: "仅收藏标签", active: tagDisplayFavOnly, onPress: () => writeSetting("cards.cardTagDisplayMode", tagDisplayFavOnly ? "ALL" : "FAVORITES_ONLY") })}
        </View>
      </Card>
    </>,
  );
}

export function renderNetworkSection(ctx: SettingsSectionRenderCtx) {
  const { store, scheme, tc, writeSetting, toggleBool, stepNumber, Pill, Chip, Stepper, Card, TwoColStage } = ctx;
  const sc = scheme();
  const proxyType = store.stringValue("network.desktopProxyType", "DIRECT").toUpperCase();
  const proxyTypeLabel = PROXY_TYPE_LABELS[proxyType] ?? "直连";
  const direct = store.boolValue("network.directConnect", true);
  const doh = store.boolValue("network.useSecureDns", true);
  const timeout = store.numberValue("network.imageReadTimeoutSeconds", 20);
  const hostMode = store.stringValue("network.imageHostMode", "auto");
  const hostModeLabel = HOST_MODE_LABELS[hostMode] ?? "自动择优";
  return (
    <View style={{ rowGap: 12 }}>
      {TwoColStage(
        "network",
        <>
          <View style={{ flexDirection: "row", columnGap: 8 }}>
            {([["直连", direct, "wifi", tc().primary], ["DoH", doh, "lock", tc().tertiary], [hostModeLabel, true, "globe", tc().secondary]] as const).map(([label, on, glyph, col]) => (
              <View
                style={{ flex: 1, minWidth: 0 }}
                accessibilityLabel={`网络状态：${label}，${on ? "已启用" : "未启用"}`}
                accessibilityState={{ selected: on }}
              >
                <M3Card variant="filled" radius={18} containerColor={on ? "surfaceContainer" : "surfaceContainerLow"}>
                  <View
                    style={{
                      paddingVertical: 14,
                      alignItems: "center",
                      rowGap: 6,
                      borderRadius: 18,
                      borderWidth: 1,
                      borderColor: on ? withAlpha(col, 0.55) : withAlpha(sc.outlineVariant, 0.35),
                    }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 999,
                        backgroundColor: on ? withAlpha(col, 0.2) : withAlpha(sc.onSurface, 0.08),
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <VenireGlyph name={glyph} size={15} color={() => (on ? col : sc.onSurfaceVariant)} />
                    </View>
                    <Text style={{ fontSize: 11.5, fontWeight: "700", color: on ? sc.onSurface : sc.onSurfaceVariant }}>{label}</Text>
                  </View>
                </M3Card>
              </View>
            ))}
          </View>
          <Card glyph="globe" title="图床镜像" subtitle="自动择优（Parfait 竞速）" badge={hostModeLabel} accent={tc().secondary}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {renderA11yPill(Pill, { group: "图床镜像", label: "自动择优", active: hostMode === "auto", onPress: () => writeSetting("network.imageHostMode", "auto") })}
              {renderA11yPill(Pill, { group: "图床镜像", label: "官方源", active: hostMode === "official", onPress: () => writeSetting("network.imageHostMode", "official") })}
              {renderA11yPill(Pill, { group: "图床镜像", label: "镜像加速", active: hostMode === "mirror", onPress: () => writeSetting("network.imageHostMode", "mirror") })}
            </View>
          </Card>
        </>,
        <>
          <Card glyph="bolt" title="连接方式与直连" badge={direct ? "直连" : "代理"} accent={tc().primary}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {renderA11yChip(Chip, { group: "连接策略", testID: "net-direct", label: "免代理直连", active: direct, onPress: () => toggleBool("network.directConnect", true) })}
              {renderA11yChip(Chip, { group: "连接策略", label: "弱网停滞重试", active: store.boolValue("network.imageLoadRetryOnStall", true), onPress: () => toggleBool("network.imageLoadRetryOnStall", true) })}
            </View>
          </Card>
          <Card glyph="lock" title="直连、DoH 与超时" badge={`${doh ? "已开启" : "关闭"} · ${timeout}s`} accent={tc().tertiary}>
            <Switch
              testID="net-doh"
              label="安全 DNS (DoH)"
              accessibilityLabel={`安全 DNS (DoH)，${doh ? "已开启" : "已关闭"}`}
              accessibilityState={{ checked: doh }}
              icons
              checked={doh}
              onChange={(e) => writeSetting("network.useSecureDns", e.checked)}
            />
            <Stepper testID="net-timeout" label="读取超时" valueText={`${timeout} 秒`} value={timeout} min={5} max={120} step={5} onValue={(n) => writeSetting("network.imageReadTimeoutSeconds", n)} onDec={() => stepNumber("network.imageReadTimeoutSeconds", 20, -5, 5, 120)} onInc={() => stepNumber("network.imageReadTimeoutSeconds", 20, 5, 5, 120)} />
          </Card>
          <Card glyph="networkCheck" title="代理与网络诊断" badge={proxyTypeLabel} accent={tc().secondary}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {(["DIRECT", "SYSTEM", "HTTP", "SOCKS5"] as const).map((m) =>
                renderA11yPill(Pill, {
                  group: "代理模式",
                  testID: `proxy-${m.toLowerCase()}`,
                  label: PROXY_TYPE_LABELS[m] ?? m,
                  active: proxyType === m,
                  onPress: () => writeSetting("network.desktopProxyType", m),
                }),
              )}
            </View>
          </Card>
        </>,
      )}
      <View style={{ padding: 14, borderRadius: 16, backgroundColor: tc().primaryContainer, flexDirection: "row", alignItems: "center", columnGap: 12 }}>
        <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: withAlpha(tc().primary, 0.25), alignItems: "center", justifyContent: "center" }}>
          <VenireGlyph name="networkCheck" size={16} color={() => tc().onPrimaryContainer} />
        </View>
        <View style={{ flex: 1, rowGap: 1 }}>
          <Text style={{ fontSize: 13.5, fontWeight: "800", color: tc().onPrimaryContainer }}>连接方式</Text>
          <Text style={{ fontSize: 11, color: tc().onPrimaryContainer }}>点击切换类型，调整 Pixiv 的 ECH 与 Shaft 的 QUIC / 直连策略。</Text>
        </View>
      </View>
      <List variant="segmented">
        {(["App API", "OAuth"] as const).map((ep) => (
          <View accessibilityLabel={`${ep} 端点策略：自动直连与回退策略`} accessibilityState={{ selected: false }}>
            <ListItem headline={ep} supportingText="自动直连与回退策略" trailing={<VenireGlyph name="chevronRight" size={14} color={() => sc.onSurfaceVariant} />} />
          </View>
        ))}
      </List>
    </View>
  );
}

export function renderDownloadSection(ctx: SettingsSectionRenderCtx) {
  const { store, scheme, tc, writeSetting, toggleBool, stepNumber, Pill, Chip, Stepper, Card, TwoColStage } = ctx;
  const sc = scheme();
  const concurrent = store.numberValue("download.concurrent", 3);
  const conflict = store.stringValue("download.conflictStrategy", "overwrite");
  const ugoira = store.stringValue("download.ugoiraFormat", "GIF").toUpperCase();
  const classifyMode = store.stringValue("download.classifyMode", "artist");
  const pathPreview = classifyMode === "none" ? "123456_夏夜星轨/123456_p1.png" : classifyMode === "tag" ? "123456_夏夜星轨/pixiv/星空/123456_p1.png" : "123456_夏夜星轨/pixiv/白面鸮画师/123456_p1.png";
  return TwoColStage(
    "download",
    <>
      <Card glyph="folder" title="路径模板与目录预览" badge="可见目录" accent={tc().tertiary}>
        <Text style={{ fontSize: 11, color: sc.primary, backgroundColor: paneBg(sc), padding: 10, borderRadius: 12 }}>
          {pathPreview}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "目录分类", testID: "dl-classify-none", label: "不分类", active: classifyMode === "none", onPress: () => writeSetting("download.classifyMode", "none") })}
          {renderA11yChip(Chip, { group: "目录分类", testID: "dl-classify-artist", label: "按画师", active: classifyMode === "artist", onPress: () => writeSetting("download.classifyMode", "artist") })}
          {renderA11yChip(Chip, { group: "目录分类", testID: "dl-classify-tag", label: "按标签", active: classifyMode === "tag", onPress: () => writeSetting("download.classifyMode", "tag") })}
        </View>
      </Card>
      <Card glyph="play" title="动图格式与分类分流" badge={ugoira} accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "动图格式", label: "GIF", active: ugoira === "GIF", onPress: () => writeSetting("download.ugoiraFormat", "GIF") })}
          {renderA11yPill(Pill, { group: "动图格式", label: "WebP", active: ugoira === "WEBP", onPress: () => writeSetting("download.ugoiraFormat", "WEBP") })}
          {renderA11yPill(Pill, { group: "动图格式", label: "ZIP", active: ugoira === "ZIP", onPress: () => writeSetting("download.ugoiraFormat", "ZIP") })}
          {renderA11yChip(Chip, { group: "分类分流", label: "R-18 独立目录", active: store.boolValue("download.r18DivideSave", false), onPress: () => toggleBool("download.r18DivideSave", false) })}
          {renderA11yChip(Chip, { group: "分类分流", label: "AI 作品独立目录", active: store.boolValue("download.aiDivideSave", false), onPress: () => toggleBool("download.aiDivideSave", false) })}
        </View>
      </Card>
      <Card glyph="bolt" title="后台调度与自动联动" subtitle="开启后在下载完成时自动更新索引、快照与点赞状态。" accent={tc().primary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "自动联动", label: "收藏时自动快照", active: store.boolValue("download.autoSnapshotOnBookmark", false), onPress: () => toggleBool("download.autoSnapshotOnBookmark", false) })}
          {renderA11yChip(Chip, { group: "自动联动", label: "下载时自动点赞", active: store.boolValue("download.autoPostLikeWhenDownload", false), onPress: () => toggleBool("download.autoPostLikeWhenDownload", false) })}
        </View>
      </Card>
    </>,
    <>
      <Card glyph="download" title="并发与下载行为" badge={`×${concurrent}`} accent={tc().primary}>
        <Stepper testID="dl-concurrent" label="并发线程" valueText={`×${concurrent}`} value={concurrent} min={1} max={8} step={1} onValue={(n) => writeSetting("download.concurrent", n)} onDec={() => stepNumber("download.concurrent", 3, -1, 1, 8)} onInc={() => stepNumber("download.concurrent", 3, 1, 1, 8)} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "下载行为", label: "多图建子目录", active: store.boolValue("download.createIllustSubfolder", true), onPress: () => toggleBool("download.createIllustSubfolder", true) })}
          {renderA11yChip(Chip, { group: "下载行为", label: "直下全部多图", active: store.boolValue("download.directDownloadAllImage", true), onPress: () => toggleBool("download.directDownloadAllImage", true) })}
          {renderA11yChip(Chip, { group: "下载行为", label: "导出简介", active: store.boolValue("download.autoExportIllustCaption", false), onPress: () => toggleBool("download.autoExportIllustCaption", false) })}
          {renderA11yChip(Chip, { group: "下载行为", label: "静默直下", active: store.boolValue("download.silentDownload", false), onPress: () => toggleBool("download.silentDownload", false) })}
        </View>
      </Card>
      <Card glyph="folder" title="同名策略与页码" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "同名策略", label: "跳过", active: conflict === "skip", onPress: () => writeSetting("download.conflictStrategy", "skip") })}
          {renderA11yPill(Pill, { group: "同名策略", label: "覆盖", active: conflict === "overwrite", onPress: () => writeSetting("download.conflictStrategy", "overwrite") })}
          {renderA11yPill(Pill, { group: "同名策略", label: "另存", active: conflict === "rename", onPress: () => writeSetting("download.conflictStrategy", "rename") })}
          {renderA11yChip(Chip, { group: "页码格式", label: "页码从 1 开始 (p1)", active: store.boolValue("download.pageIndexFrom1", true), onPress: () => toggleBool("download.pageIndexFrom1", true) })}
          {renderA11yChip(Chip, { group: "页码格式", label: "页码补零", active: store.boolValue("download.padPageNumber", false), onPress: () => toggleBool("download.padPageNumber", false) })}
        </View>
      </Card>
      <Card glyph="globe" title="边看边存（按站点）" subtitle="浏览作品时后台自动缓存原图至本地归档目录。" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "边看边存", testID: "dl-save-pixiv", label: "Pixiv", active: store.boolValue("download.saveOnBrowse.pixiv", true), onPress: () => toggleBool("download.saveOnBrowse.pixiv", true) })}
          {renderA11yChip(Chip, { group: "边看边存", testID: "dl-save-danbooru", label: "Danbooru", active: store.boolValue("download.saveOnBrowse.danbooru", false), onPress: () => toggleBool("download.saveOnBrowse.danbooru", false) })}
          {renderA11yChip(Chip, { group: "边看边存", testID: "dl-save-gelbooru", label: "Gelbooru", active: store.boolValue("download.saveOnBrowse.gelbooru", false), onPress: () => toggleBool("download.saveOnBrowse.gelbooru", false) })}
          {renderA11yChip(Chip, { group: "边看边存", testID: "dl-save-yandere", label: "Yande.re", active: store.boolValue("download.saveOnBrowse.yandere", false), onPress: () => toggleBool("download.saveOnBrowse.yandere", false) })}
        </View>
      </Card>
    </>,
  );
}

export function renderFushiMediaSection(ctx: SettingsSectionRenderCtx) {
  const { store, scheme, tc, writeSetting, toggleBool, mediaUrlInput, setMediaUrlInput, Pill, Chip, Card } = ctx;
  const sc = scheme();
  const backend = store.stringValue("media.playerBackend", "rossi");
  const fit = store.stringValue("media.videoFit", "contain");
  const hasMediaUrl = mediaUrlInput().trim().length > 0;
  const backendLabel = backend === "fushi" ? "Fushi 原生内核" : "Rossi 内核";
  const fitLabel = fit === "cover" ? "裁切填满" : "等比包含";
  return (
    <View style={{ rowGap: 12 }}>
      <Card glyph="play" title="播放器与流媒体调试台" subtitle="支持 HLS (.m3u8)、DASH (.mpd)、MP4、RTSP/RTMP 网络流与本地视频文件" badge={backend === "fushi" ? "Fushi" : "Rossi"} accent={tc().primary} raised>
        <View style={{ rowGap: 4 }}>
          <TextField
            variant="outlined"
            size="compact"
            accessibilityLabel={hasMediaUrl ? "流媒体 URL 或本地视频路径，已输入来源" : "流媒体 URL 或本地视频路径，未输入来源"}
            value={mediaUrlInput()}
            placeholder="输入流媒体 URL（如 .m3u8 / .mp4 / rtsp://）或本地视频路径…"
            onChange={(e) => setMediaUrlInput(e.value)}
          />
          <Text style={{ fontSize: 10.5, color: hasMediaUrl ? tc().primary : sc.onSurfaceVariant }}>
            {hasMediaUrl ? "已填写来源，点击“加载并播放”切换至 Fushi 内核预览" : "支持网络流或本地路径，切换下方选项即时生效"}
          </Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <View accessibilityState={{ selected: backend === "fushi" }}>
            <Button
              label="加载并播放"
              accessibilityLabel={hasMediaUrl ? "加载并播放当前输入的视频来源，切换至 Fushi 内核" : "切换至 Fushi 内核并准备播放视频来源"}
              variant="filled"
              size="small"
              shape="round"
              leadingIcon={<VenireGlyph name="play" size={12} color={() => tc().onPrimary} />}
              onPress={() => writeSetting("media.playerBackend", "fushi")}
            />
          </View>
          {renderA11yPill(Pill, { group: "播放内核", label: "Rossi 内核", active: backend === "rossi", onPress: () => writeSetting("media.playerBackend", "rossi") })}
          {renderA11yPill(Pill, { group: "播放内核", label: "Fushi (mpv)", active: backend === "fushi", onPress: () => writeSetting("media.playerBackend", "fushi") })}
          {renderA11yPill(Pill, { group: "画面适配", label: "等比包含", active: fit === "contain", onPress: () => writeSetting("media.videoFit", "contain") })}
          {renderA11yPill(Pill, { group: "画面适配", label: "裁切填满", active: fit === "cover", onPress: () => writeSetting("media.videoFit", "cover") })}
        </View>
        <Divider orientation="horizontal" inset="fullWidth" />
        <View style={{ rowGap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
            <Text style={{ flex: 1, minWidth: 0, fontSize: 11.5, color: sc.onSurfaceVariant }}>硬件解码 · 音频音高修正 · 自动播放</Text>
            <Text style={{ flexShrink: 0, fontSize: 10.5, color: sc.primary }}>最近来源</Text>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {renderA11yChip(Chip, { group: "播放特性", label: "硬件解码", active: store.boolValue("media.hardwareDecode", true), onPress: () => toggleBool("media.hardwareDecode", true) })}
            {renderA11yChip(Chip, { group: "播放特性", label: "反交错", active: store.boolValue("media.deinterlace", false), onPress: () => toggleBool("media.deinterlace", false) })}
            {renderA11yChip(Chip, { group: "播放特性", label: "自动播放", active: store.boolValue("media.autoplay", true), onPress: () => toggleBool("media.autoplay", true) })}
            {renderA11yChip(Chip, { group: "播放特性", label: "音频音高修正", active: store.boolValue("media.fushiAudioPitchCorrection", true), onPress: () => toggleBool("media.fushiAudioPitchCorrection", true) })}
            {renderA11yChip(Chip, { group: "播放特性", label: "去色带 (Deband)", active: store.boolValue("media.fushiDeband", false), onPress: () => toggleBool("media.fushiDeband", false) })}
          </View>
        </View>
      </Card>
      <View
        accessibilityLabel={`Fushi 实时画面视口：当前${backendLabel}，画面${fitLabel}，${hasMediaUrl ? "已就绪待加载" : "暂无视频来源"}`}
        accessibilityState={{ selected: hasMediaUrl }}
        style={{
          height: 320,
          borderRadius: 20,
          backgroundColor: tc().surfaceContainerHigh,
          borderWidth: 1,
          borderColor: hasMediaUrl ? withAlpha(tc().primary, 0.55) : withAlpha(sc.outlineVariant, 0.35),
          padding: 14,
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: tc().onSurface }}>Fushi 实时画面视口</Text>
          <Badge
            inline
            label={backendLabel}
            containerColor={backend === "fushi" ? "primaryContainer" : "surfaceContainerHigh"}
            contentColor={backend === "fushi" ? "onPrimaryContainer" : "onSurfaceVariant"}
          />
        </View>
        <View style={{ alignItems: "center", justifyContent: "center", rowGap: 8 }}>
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 999,
              backgroundColor: withAlpha(hasMediaUrl ? tc().primary : tc().onSurface, hasMediaUrl ? 0.18 : 0.12),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <VenireGlyph name="play" size={24} color={() => (hasMediaUrl ? tc().primary : tc().onSurface)} />
          </View>
          <Text style={{ fontSize: 11.5, color: hasMediaUrl ? tc().primary : tc().onSurfaceVariant }}>
            {hasMediaUrl ? "来源已就绪，点击上方“加载并播放”开始预览" : "输入或选择视频来源后在此预览"}
          </Text>
        </View>
        <View style={{ height: 4 }} />
      </View>
    </View>
  );
}

export function renderNavigationSection(ctx: SettingsSectionRenderCtx) {
  const { store, scheme, tc, writeSetting, toggleBool, onOpenTopBarCustomizer, Pill, Chip, Card, TwoColStage } = ctx;
  const sc = scheme();
  const activeWorkspace = store.stringValue("navigation.activeWorkspace", "ptilo");
  const dockStyle = store.stringValue("navigation.dockStyle", "pill");
  return TwoColStage(
    "navigation",
    <>
      <View style={{ padding: 12, borderRadius: 18, backgroundColor: tc().surfaceContainerLow, borderWidth: 1, borderColor: withAlpha(sc.primary, 0.28), rowGap: 10 }}>
        <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
          <Badge inline label="Rossi" containerColor="surfaceContainerHigh" contentColor="onSurfaceVariant" />
          <Badge inline label="Ptilo" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
        </View>
        <View style={{ flexDirection: "row", columnGap: 8, height: 118 }}>
          <View style={{ flex: 1, borderRadius: 14, backgroundColor: tc().primaryContainer, padding: 8, justifyContent: "space-between" }}>
            <Text style={{ fontSize: 9, fontWeight: "800", color: tc().onPrimaryContainer }}>3P</Text>
            <View style={{ height: 6, width: "60%", borderRadius: 99, backgroundColor: withAlpha(tc().onPrimaryContainer, 0.45) }} />
          </View>
          <View style={{ flex: 1, borderRadius: 14, backgroundColor: tc().secondaryContainer, padding: 8, justifyContent: "space-between" }}>
            <Text style={{ fontSize: 9, fontWeight: "800", color: tc().onSecondaryContainer }}>2P</Text>
            <View style={{ height: 6, width: "50%", borderRadius: 99, backgroundColor: withAlpha(tc().onSecondaryContainer, 0.4) }} />
          </View>
        </View>
      </View>
      <Card glyph="compass" title="顶部自定义入口与布局" accent={tc().primary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "顶栏布局", label: "侧栏默认展开", active: store.boolValue("navigation.sidebarExpanded", false), onPress: () => toggleBool("navigation.sidebarExpanded", false) })}
          {renderA11yChip(Chip, { group: "顶栏布局", label: "分层图标", active: store.boolValue("navigation.layeredIcons", false), onPress: () => toggleBool("navigation.layeredIcons", false) })}
          {renderA11yChip(Chip, { group: "顶栏布局", label: "合并顶栏行", active: store.boolValue("navigation.mergeHeaderRows", true), onPress: () => toggleBool("navigation.mergeHeaderRows", true) })}
          {renderA11yChip(Chip, { group: "顶栏布局", label: "顶栏显示搜索框", active: store.boolValue("navigation.showTopBarSearchBox", true), onPress: () => toggleBool("navigation.showTopBarSearchBox", true) })}
        </View>
        {onOpenTopBarCustomizer ? (
          <View style={{ alignSelf: "flex-start" }} accessibilityState={{ selected: false }}>
            <Button
              testID="open-topbar-customizer"
              label="打开顶栏定制面板"
              accessibilityLabel="打开顶栏定制面板，调整顶部工具栏与搜索框布局"
              variant="tonal"
              size="small"
              shape="round"
              leadingIcon={<VenireGlyph name="tune" size={13} color={() => sc.onPrimaryContainer} />}
              onPress={onOpenTopBarCustomizer}
            />
          </View>
        ) : null}
      </Card>
      <Card glyph="devices" title="桌面端与移动端工作空间入口" accent={tc().primary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "工作区入口", label: "显示工作区气泡", active: store.boolValue("navigation.showWorkspaceBubble", true), onPress: () => toggleBool("navigation.showWorkspaceBubble", true) })}
          {renderA11yChip(Chip, { group: "工作区入口", label: "底栏自适应隐藏", active: store.boolValue("navigation.autoHideBottomBar", true), onPress: () => toggleBool("navigation.autoHideBottomBar", true) })}
        </View>
      </Card>
    </>,
    <>
      <Card glyph="layers" title="切换工作空间" accent={tc().primary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "工作空间", testID: "nav-ws-ptilo", label: "Ptilo", active: activeWorkspace === "ptilo", onPress: () => writeSetting("navigation.activeWorkspace", "ptilo") })}
          {renderA11yPill(Pill, { group: "工作空间", testID: "nav-ws-rossi", label: "Rossi", active: activeWorkspace === "rossi", onPress: () => writeSetting("navigation.activeWorkspace", "rossi") })}
        </View>
      </Card>
      <Card glyph="compass" title="Dock 与导航形态" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "导航形态", testID: "nav-dock-pill", label: "悬浮胶囊", active: dockStyle === "pill", onPress: () => writeSetting("navigation.dockStyle", "pill") })}
          {renderA11yPill(Pill, { group: "导航形态", testID: "nav-dock-rail", label: "侧边导轨", active: dockStyle === "rail", onPress: () => writeSetting("navigation.dockStyle", "rail") })}
          {renderA11yPill(Pill, { group: "导航形态", testID: "nav-dock-minimal", label: "极简底栏", active: dockStyle === "minimal", onPress: () => writeSetting("navigation.dockStyle", "minimal") })}
        </View>
      </Card>
      <Card glyph="sparkle" title="统一单色 Glyph 图标" subtitle="跨 Expressive 与 EnergyUI 保持一致的图标笔触。" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "图标风格", testID: "nav-mono-glyph", label: "单色 Glyph", active: store.boolValue("navigation.monochromeGlyph", true), onPress: () => toggleBool("navigation.monochromeGlyph", true) })}
          {renderA11yChip(Chip, { group: "图标风格", testID: "nav-bubble-badge", label: "气泡显示角标", active: store.boolValue("navigation.showBubbleBadge", true), onPress: () => toggleBool("navigation.showBubbleBadge", true) })}
        </View>
      </Card>
    </>,
  );
}

export function renderPermissionsSection(ctx: SettingsSectionRenderCtx) {
  const { scheme, tc, Card, TwoColStage } = ctx;
  const sc = scheme();
  const rows: readonly [string, string, string][] = [
    ["所有文件访问权限 (All Files Access)", "读写 ~/.freya/ 共享配置与下载归档目录，支持跨 Rossi / Venire 互通。", "无需申请"],
    ["媒体与存储权限", "保存插画、动图与本地缓存视频文件。", "无需申请"],
    ["通知权限", "用于下载队列完成与同步状态提醒。", "无需申请"],
    ["忽略电池优化", "减少后台下载与同步任务被系统挂起概率。", "无需申请"],
    ["安装未知应用", "允许应用内更新后直接唤起系统安装器。", "无需申请"],
  ];
  return (
    <View style={{ rowGap: 10 }}>
      {TwoColStage(
        "permissions",
        <Card glyph="shield" title="当前平台无需额外申请 Android 运行时权限" subtitle="桌面端直接通过 macOS 文件系统权限访问 ~/.freya/ 与下载目录。" accent={tc().primary} raised>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Badge inline label="本地配置 ~/.freya/" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
            <Badge inline label="下载目录可读写" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
        </Card>,
        <View style={{ rowGap: 10 }}>
          <Card glyph="folder" title="存储与文件访问" badge="已就绪" accent={tc().primary}>
            <Text style={{ fontSize: 11, color: sc.onSurfaceVariant }}>所有文件与共享配置目录均可正常读写。</Text>
          </Card>
          <Card glyph="bell" title="系统与后台运行" badge="按需申请" accent={tc().tertiary}>
            <Text style={{ fontSize: 11, color: sc.onSurfaceVariant }}>通知与后台任务提醒均按需弹窗请求。</Text>
          </Card>
        </View>,
      )}
      <List variant="segmented">
        {rows.map(([title, desc, badge]) => (
          <View accessibilityLabel={`${title}，状态：${badge}。${desc}`} accessibilityState={{ selected: false }}>
            <ListItem headline={title} supportingText={desc} interactive={false} trailing={<Badge inline label={badge} containerColor="primaryContainer" contentColor="onPrimaryContainer" />} />
          </View>
        ))}
      </List>
    </View>
  );
}
