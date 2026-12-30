import { tr } from "../../i18n/nsh_i18n";
import { stageNodes, stageTarget } from "./SettingsLiveScene";
/**
 * Reusable Dynamic Stage modules (Part 3 — Final 5 sections) for Ptilo Settings.
 *
 * Completes 20 / 20 (100%) dynamic preview stage coverage with `settings_dynamic_stage_contract.ts`:
 * - `browse` (浏览历史/记录与安全过滤舞台)
 * - `mute` (屏蔽标签/画师规则管理舞台)
 * - `booruSources` (多图源连接/健康度与权重舞台)
 * - `backup` (配置导出/导入/WebDAV 快照舞台)
 * - `about` (版本/构建号/许可与诊断入口舞台)
 *
 * Reuses `nsh-m3@0.3.3` + `VenireSettingsToggleList` + `SettingsDynamicStageFrame`.
 * Zero hardcoded hex colors: every accent and container tracks `useVenireExpressiveTheme()`.
 */

import { signal, Text, View } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, Slider, TextField, type SliderValue } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireSettingsToggleList,
  type VenireSettingToggleItem,
} from "../expressive/VenireSettingsToggleList";
import { VenireGlyph } from "../icons/VenireGlyph";
import { withAlpha } from "./settings_tokens";
import {
  SettingsDynamicStageFrame,
  type SettingsDynamicStageStoreBridge,
} from "./PtiloSettingsDynamicStages";
import type { PtiloDynamicStageSectionId, SettingsStageViewMode } from "./settings_dynamic_stage_contract";

const clampInt = (v: number, min: number, max: number) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : min;
const sliderNum = (v: SliderValue): number => (Array.isArray(v) ? v[0] : v);

interface StageProps {
  readonly bridge: SettingsDynamicStageStoreBridge;
  readonly mode: () => SettingsStageViewMode;
  readonly compact: boolean;
}

/** 1. `browse` — Browsing history, retention window & safe filter stage. */
export function PtiloSettingsBrowseLiveStage(props: StageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const safeFilter = () => props.bridge.stringValue("browse.safeFilter", "balanced");
  const historyDays = () => props.bridge.numberValue("browse.historyRetentionDays", 30);

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "browse-record-history",
      title: "记录浏览足迹历史",
      description: "写入本地 ~/.freya/ 索引以便跨视图快速回溯",
      leading: <VenireGlyph name="clock" size={16} color={() => c().primary} />,
      value: props.bridge.boolValue("browse.recordHistory", true),
      onChange: (next) => props.bridge.writeSetting("browse.recordHistory", next),
    },
    {
      id: "browse-remember-scroll",
      title: "记住瀑布流滚动位置",
      description: "返回列表或重启后恢复上次浏览锚点",
      leading: <VenireGlyph name="bookmark" size={16} color={() => c().tertiary} />,
      value: props.bridge.boolValue("browse.rememberScroll", true),
      onChange: (next) => props.bridge.writeSetting("browse.rememberScroll", next),
    },
  ];

  const anchor = stageTarget(binding => (
    <View {...binding} style={{ flexShrink: 0 }}>
      <Badge inline label={`${historyDays()} 天`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
    </View>
  ));
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View testID="browse-live-stage" style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>浏览过滤与足迹预览</Text>
          {anchor.live()}
        </View>
        <View style={{ padding: 12, borderRadius: 16, backgroundColor: c().surfaceContainerHigh, rowGap: 8 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Badge inline label={safeFilter() === "strict" ? "严格过滤" : safeFilter() === "off" ? "显示全部" : "均衡过滤"} containerColor="secondaryContainer" contentColor="onSecondaryContainer" />
            <Badge inline label={props.bridge.boolValue("browse.recordHistory", true) ? "足迹已开启" : "无痕浏览"} containerColor="tertiaryContainer" contentColor="onTertiaryContainer" />
          </View>
          <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
            {`本地保留最近 ${historyDays()} 天记录；瀑布流位置记忆${props.bridge.boolValue("browse.rememberScroll", true) ? "已启用" : "已关闭"}。`}
          </Text>
        </View>
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "安全过滤等级与保留时长", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>安全过滤等级与保留时长</Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem testID="browse-filter-strict" label="严格" selected={safeFilter() === "strict"} accessibilityLabel="安全过滤等级：严格" accessibilityState={{ selected: safeFilter() === "strict" }} onPress={() => props.bridge.writeSetting("browse.safeFilter", "strict")} />
            <ButtonGroupItem testID="browse-filter-balanced" label="均衡" selected={safeFilter() === "balanced"} accessibilityLabel="安全过滤等级：均衡" accessibilityState={{ selected: safeFilter() === "balanced" }} onPress={() => props.bridge.writeSetting("browse.safeFilter", "balanced")} />
            <ButtonGroupItem testID="browse-filter-off" label="关闭" selected={safeFilter() === "off"} accessibilityLabel="安全过滤等级：关闭" accessibilityState={{ selected: safeFilter() === "off" }} onPress={() => props.bridge.writeSetting("browse.safeFilter", "off")} />
          </ButtonGroup>
          <View style={{ rowGap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, flexShrink: 1 }}>历史保留天数</Text>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: c().onSurface, flexShrink: 0 }}>{`${historyDays()} 天`}</Text>
            </View>
            <Slider value={clampInt(historyDays(), 7, 180)} min={7} max={180} step={7} size="extraSmall" accessibilityLabel={`历史保留天数，当前 ${clampInt(historyDays(), 7, 180)} 天`} onChange={(e) => props.bridge.writeSetting("browse.historyRetentionDays", clampInt(sliderNum(e.value), 7, 180))} />
          </View>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="browse-toggle-list" items={toggleItems()} />
    ) },
  );

  return <SettingsDynamicStageFrame mode={props.mode} compact={props.compact} variant="browse" left={left} right={right} />;
}

/** 2. `mute` — Muted tags / artists rule management stage. */
export function PtiloSettingsMuteLiveStage(props: StageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const draftRule = signal("");
  const ruleFeedback = signal("");
  const matchMode = () => props.bridge.stringValue("mute.matchMode", "exact");
  const sampleRules = () =>
    props.bridge
      .stringValue("mute.quickTags", "ai_generated,low_res,repost")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const addRule = () => {
    const clean = draftRule().trim();
    if (!clean) {
      ruleFeedback.set("请输入有效的标签或画师 ID 后再添加。");
      return;
    }
    if (sampleRules().includes(clean)) {
      ruleFeedback.set("该规则已存在，无需重复添加。");
      return;
    }
    const next = Array.from(new Set([...sampleRules(), clean])).join(",");
    props.bridge.writeSetting("mute.quickTags", next);
    draftRule.set("");
    ruleFeedback.set("");
  };

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "mute-hide-completely",
      title: "完全隐藏屏蔽作品",
      description: "关闭时以毛玻璃折叠卡片占位，便于临时查看",
      leading: <VenireGlyph name="gavel" size={16} color={() => c().primary} />,
      value: props.bridge.boolValue("mute.hideCompletely", true),
      onChange: (next) => props.bridge.writeSetting("mute.hideCompletely", next),
    },
    {
      id: "mute-sync-artists",
      title: "联动屏蔽关联画师",
      description: "命中屏蔽规则时同步折叠其转发与合集",
      leading: <VenireGlyph name="person" size={16} color={() => c().tertiary} />,
      value: props.bridge.boolValue("mute.syncArtists", false),
      onChange: (next) => props.bridge.writeSetting("mute.syncArtists", next),
    },
  ];

  const anchor = stageTarget(binding => (
    <View {...binding} style={{ flexShrink: 0 }}>
      <Badge inline label={`${sampleRules().length} 条`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
    </View>
  ));
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View testID="mute-live-stage" style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>已生效屏蔽规则</Text>
          {anchor.live()}
        </View>
        <View style={{ padding: 12, borderRadius: 16, backgroundColor: c().surfaceContainerHigh, flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {sampleRules().length > 0 ? (
            sampleRules().map((tag) => (
              <Badge inline label={tag} containerColor="secondaryContainer" contentColor="onSecondaryContainer" />
            ))
          ) : (
            <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
              暂无屏蔽规则，可在右侧输入标签或画师 ID 后点击添加。
            </Text>
          )}
        </View>
        <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
          {`匹配模式：${matchMode() === "regex" ? "正则匹配" : matchMode() === "fuzzy" ? "模糊包含" : "精确标签"}`}
        </Text>
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "新增规则与匹配模式", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>新增规则与匹配模式</Text>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <TextField
                testID="mute-rule-input"
                variant="outlined"
                size="compact"
                value={draftRule()}
                placeholder="输入标签或画师 ID…"
                accessibilityLabel="输入要屏蔽的标签或画师 ID"
                onChange={(e) => {
                  draftRule.set(e.value);
                  if (ruleFeedback()) ruleFeedback.set("");
                }}
              />
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button testID="mute-rule-add" label="添加" variant="filled" size="extraSmall" shape="round" accessibilityLabel="添加屏蔽规则" onPress={addRule} />
            </View>
          </View>
          {ruleFeedback() ? (
            <Text style={{ fontSize: 11, color: c().tertiary }}>
              {ruleFeedback()}
            </Text>
          ) : null}
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem testID="mute-match-exact" label="精确" selected={matchMode() === "exact"} accessibilityLabel="匹配模式：精确" accessibilityState={{ selected: matchMode() === "exact" }} onPress={() => props.bridge.writeSetting("mute.matchMode", "exact")} />
            <ButtonGroupItem testID="mute-match-fuzzy" label="模糊" selected={matchMode() === "fuzzy"} accessibilityLabel="匹配模式：模糊" accessibilityState={{ selected: matchMode() === "fuzzy" }} onPress={() => props.bridge.writeSetting("mute.matchMode", "fuzzy")} />
            <ButtonGroupItem testID="mute-match-regex" label="正则" selected={matchMode() === "regex"} accessibilityLabel="匹配模式：正则" accessibilityState={{ selected: matchMode() === "regex" }} onPress={() => props.bridge.writeSetting("mute.matchMode", "regex")} />
          </ButtonGroup>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="mute-toggle-list" items={toggleItems()} />
    ) },
  );

  return <SettingsDynamicStageFrame mode={props.mode} compact={props.compact} variant="mute" left={left} right={right} />;
}

/** 3. `booruSources` — Multi-source connectivity, health & weight stage. */
export function PtiloSettingsBooruSourcesLiveStage(props: StageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const danbooruWeight = () => props.bridge.numberValue("booru.danbooruWeight", 70);
  const routing = () => props.bridge.stringValue("booru.routingStrategy", "balanced");

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "booru-danbooru",
      title: "启用 Danbooru 图源",
      description: "主图源健康度良好 · 支持标签树补全",
      leading: <VenireGlyph name="apps" size={16} color={() => c().primary} />,
      value: props.bridge.boolValue("booru.enableDanbooru", true),
      onChange: (next) => props.bridge.writeSetting("booru.enableDanbooru", next),
    },
    {
      id: "booru-gelbooru",
      title: "启用 Gelbooru 图源",
      description: "备用聚合源 · 异常时自动降权",
      leading: <VenireGlyph name="globe" size={16} color={() => c().tertiary} />,
      value: props.bridge.boolValue("booru.enableGelbooru", true),
      onChange: (next) => props.bridge.writeSetting("booru.enableGelbooru", next),
    },
  ];

  const anchor = stageTarget(binding => (
    <View {...binding} style={{ flexShrink: 0 }}>
      <Badge inline label={`${danbooruWeight()}% 主源权重`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
    </View>
  ));
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View testID="booru-sources-live-stage" style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>图源健康度与权重</Text>
          {anchor.live()}
        </View>
        <View style={{ padding: 12, borderRadius: 16, backgroundColor: c().surfaceContainerHigh, rowGap: 8 }}>
          {([
            ["Danbooru", `${danbooruWeight()}%`, props.bridge.boolValue("booru.enableDanbooru", true)],
            ["Gelbooru", `${100 - danbooruWeight()}%`, props.bridge.boolValue("booru.enableGelbooru", true)],
          ] as const).map(([name, w, on]) => (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface, flexShrink: 1 }}>{name}</Text>
              <View style={{ flexShrink: 0 }}>
                <Badge inline label={on ? `在线 · ${w}` : "已停用"} containerColor={on ? "secondaryContainer" : "surfaceContainer"} contentColor={on ? "onSecondaryContainer" : "onSurfaceVariant"} />
              </View>
            </View>
          ))}
          {!props.bridge.boolValue("booru.enableDanbooru", true) && !props.bridge.boolValue("booru.enableGelbooru", true) ? (
            <Text style={{ fontSize: 11, color: c().tertiary }}>
              当前未启用任何图源，请至少开启一个图源以恢复浏览与搜索。
            </Text>
          ) : null}
        </View>
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "多源调度策略与权重", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>多源调度策略与权重</Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem testID="booru-route-speed" label="最快优先" selected={routing() === "speed"} accessibilityLabel="调度策略：最快优先" accessibilityState={{ selected: routing() === "speed" }} onPress={() => props.bridge.writeSetting("booru.routingStrategy", "speed")} />
            <ButtonGroupItem testID="booru-route-balanced" label="均衡混排" selected={routing() === "balanced"} accessibilityLabel="调度策略：均衡混排" accessibilityState={{ selected: routing() === "balanced" }} onPress={() => props.bridge.writeSetting("booru.routingStrategy", "balanced")} />
            <ButtonGroupItem testID="booru-route-quality" label="原图优先" selected={routing() === "quality"} accessibilityLabel="调度策略：原图优先" accessibilityState={{ selected: routing() === "quality" }} onPress={() => props.bridge.writeSetting("booru.routingStrategy", "quality")} />
          </ButtonGroup>
          <View style={{ rowGap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, flexShrink: 1 }}>Danbooru 权重</Text>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: c().onSurface, flexShrink: 0 }}>{`${danbooruWeight()}%`}</Text>
            </View>
            <Slider value={clampInt(danbooruWeight(), 10, 90)} min={10} max={90} step={5} size="extraSmall" accessibilityLabel={`Danbooru 权重，当前 ${clampInt(danbooruWeight(), 10, 90)}%`} onChange={(e) => props.bridge.writeSetting("booru.danbooruWeight", clampInt(sliderNum(e.value), 10, 90))} />
          </View>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="booru-toggle-list" items={toggleItems()} />
    ) },
  );

  return <SettingsDynamicStageFrame mode={props.mode} compact={props.compact} variant="booruSources" left={left} right={right} />;
}

/** 4. `backup` — Config export/import & WebDAV snapshot stage. */
export function PtiloSettingsBackupLiveStage(props: StageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const provider = () => props.bridge.stringValue("backup.provider", "webdav");
  const providerLabel = (p: string) =>
    p === "github" ? "GitHub" : p === "local" ? "本地归档" : "WebDAV";
  const lastAction = signal("");
  const busy = signal(false);
  const snapshot = async (save: boolean) => {
    if (!props.bridge.boardSnapshot || busy()) return;
    busy.set(true);
    lastAction.set("");
    try {
      const count = await props.bridge.boardSnapshot(save);
      if (count !== null) lastAction.set(tr(save ? "board.savedFile" : "board.checkedFile", {count}));
    } catch (e) { lastAction.set(String(e)); }
    finally { busy.set(false); }
  };

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "backup-auto-sync",
      title: "启动时自动检查云端快照",
      description: "仅对比配置摘要，不主动覆盖本地未保存更改",
      leading: <VenireGlyph name="cloudSync" size={16} color={() => c().primary} />,
      value: props.bridge.boolValue("backup.autoSyncOnLaunch", true),
      onChange: (next) => props.bridge.writeSetting("backup.autoSyncOnLaunch", next),
    },
    {
      id: "backup-include-rules",
      title: "快照包含屏蔽规则与词典",
      description: "同步 ~/.freya/ 规则清单，排除敏感登录凭据",
      leading: <VenireGlyph name="shield" size={16} color={() => c().tertiary} />,
      value: props.bridge.boolValue("backup.includeRules", true),
      onChange: (next) => props.bridge.writeSetting("backup.includeRules", next),
    },
  ];

  const anchor = stageTarget(binding => (
    <View {...binding} style={{ flexShrink: 0 }}>
      <Badge inline label={providerLabel(provider())} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
    </View>
  ));
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View testID="backup-live-stage" style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>配置快照与同步舞台</Text>
          {anchor.live()}
        </View>
        <View style={{ padding: 12, borderRadius: 16, backgroundColor: c().surfaceContainerHigh, rowGap: 6 }}>
          <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onSurface }}>{busy() ? tr("board.loading") : lastAction() || tr("board.fileHint")}</Text>
          <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
            单一配置真源：~/.freya/（与 Rossi / Flutter 客户端双向互通）
          </Text>
        </View>
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "同步目标与快照操作", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>同步目标与快照操作</Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem testID="backup-provider-webdav" label="WebDAV" selected={provider() === "webdav"} accessibilityLabel="同步目标：WebDAV" accessibilityState={{ selected: provider() === "webdav" }} onPress={() => props.bridge.writeSetting("backup.provider", "webdav")} />
            <ButtonGroupItem testID="backup-provider-github" label="GitHub" selected={provider() === "github"} accessibilityLabel="同步目标：GitHub" accessibilityState={{ selected: provider() === "github" }} onPress={() => props.bridge.writeSetting("backup.provider", "github")} />
            <ButtonGroupItem testID="backup-provider-local" label="本地归档" selected={provider() === "local"} accessibilityLabel="同步目标：本地归档" accessibilityState={{ selected: provider() === "local" }} onPress={() => props.bridge.writeSetting("backup.provider", "local")} />
          </ButtonGroup>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button testID="backup-export-btn" label={tr("board.saveFile")} variant="tonal" size="extraSmall"
              disabled={!props.bridge.boardSnapshot || busy()} onPress={() => void snapshot(true)} />
            <Button testID="backup-import-btn" label={tr("board.checkFile")} variant="outlined" size="extraSmall"
              disabled={!props.bridge.boardSnapshot || busy()} onPress={() => void snapshot(false)} />
          </View>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="backup-toggle-list" items={toggleItems()} />
    ) },
  );

  return <SettingsDynamicStageFrame mode={props.mode} compact={props.compact} variant="backup" left={left} right={right} />;
}

/** 5. `about` — Version, build info, license & diagnostics entry stage. */
export function PtiloSettingsAboutLiveStage(props: StageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const channel = () => props.bridge.stringValue("about.updateChannel", "stable");
  const channelLabel = (ch: string) =>
    ch === "beta" ? "测试版" : ch === "nightly" ? "每夜构建" : "稳定版";

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "about-auto-check-update",
      title: "自动检查版本更新",
      description: "仅在后台拉取 Release 元数据，不自动下载安装包",
      leading: <VenireGlyph name="info" size={16} color={() => c().primary} />,
      value: props.bridge.boolValue("about.autoCheckUpdate", true),
      onChange: (next) => props.bridge.writeSetting("about.autoCheckUpdate", next),
    },
  ];

  const anchor = stageTarget(binding => (
    <View {...binding} style={{ padding: 12, borderRadius: 16, backgroundColor: c().surfaceContainerHigh, borderWidth: 1, borderColor: withAlpha(c().primary, 0.24), rowGap: 5 }}>
      <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>{`更新通道：${channelLabel(channel())} · 界面底座：nsh-m3@0.3.3`}</Text>
      <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>开源许可：GPL-3.0 · 配置真源：~/.freya/</Text>
      <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>{`当前主题种子：${themeState().seed} · 动态舞台覆盖：20 / 20`}</Text>
    </View>
  ));
  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View testID="about-live-stage" style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 15, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>Ptilo · Venire Workbench</Text>
          <View style={{ flexShrink: 0 }}>
            <Badge inline label="v0.11.1" containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
        </View>
        {anchor.live()}
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "更新通道", content: (
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>更新通道</Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem testID="about-channel-stable" label="稳定版" selected={channel() === "stable"} accessibilityLabel="更新通道：稳定版" accessibilityState={{ selected: channel() === "stable" }} onPress={() => props.bridge.writeSetting("about.updateChannel", "stable")} />
            <ButtonGroupItem testID="about-channel-beta" label="测试版" selected={channel() === "beta"} accessibilityLabel="更新通道：测试版" accessibilityState={{ selected: channel() === "beta" }} onPress={() => props.bridge.writeSetting("about.updateChannel", "beta")} />
            <ButtonGroupItem testID="about-channel-nightly" label="每夜构建" selected={channel() === "nightly"} accessibilityLabel="更新通道：每夜构建" accessibilityState={{ selected: channel() === "nightly" }} onPress={() => props.bridge.writeSetting("about.updateChannel", "nightly")} />
          </ButtonGroup>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="about-toggle-list" items={toggleItems()} />
    ) },
  );

  return <SettingsDynamicStageFrame mode={props.mode} compact={props.compact} variant="about" left={left} right={right} />;
}

/** Complete 20 / 20 routing guide mapping every section id to its stage module. */
export const SETTINGS_ALL_20_STAGES_ROUTING_GUIDE: Readonly<
  Record<PtiloDynamicStageSectionId, string>
> = {
  appearance: "PtiloSettingsPage.tsx#renderAppearance",
  cards: "PtiloSettingsPage.tsx#renderCards",
  network: "PtiloSettingsPage.tsx#renderNetwork",
  download: "PtiloSettingsPage.tsx#renderDownload",
  fushiMedia: "PtiloSettingsPage.tsx#renderFushiMedia",
  navigation: "PtiloSettingsPage.tsx#renderNavigation",
  permissions: "PtiloSettingsPage.tsx#renderPermissions",
  theme: "PtiloSettingsDynamicStages.tsx#PtiloSettingsThemeLiveStage",
  aiTranslate: "PtiloSettingsDynamicStages.tsx#PtiloSettingsAiTranslateLiveStage",
  diagnostics: "PtiloSettingsDynamicStages.tsx#PtiloSettingsDiagnosticsLiveStage",
  reader: "PtiloSettingsDynamicStagesPart2.tsx#PtiloSettingsReaderLiveStage",
  quickReview: "PtiloSettingsDynamicStagesPart2.tsx#PtiloSettingsQuickReviewLiveStage",
  stackReview: "PtiloSettingsDynamicStagesPart2.tsx#PtiloSettingsStackReviewLiveStage",
  pulseHub: "PtiloSettingsDynamicStagesPart2.tsx#PtiloSettingsPulseHubLiveStage",
  gestureCommands: "PtiloSettingsDynamicStagesPart2.tsx#PtiloSettingsGestureCommandsLiveStage",
  browse: "PtiloSettingsDynamicStagesPart3.tsx#PtiloSettingsBrowseLiveStage",
  mute: "PtiloSettingsDynamicStagesPart3.tsx#PtiloSettingsMuteLiveStage",
  booruSources: "PtiloSettingsDynamicStagesPart3.tsx#PtiloSettingsBooruSourcesLiveStage",
  backup: "PtiloSettingsDynamicStagesPart3.tsx#PtiloSettingsBackupLiveStage",
  about: "PtiloSettingsDynamicStagesPart3.tsx#PtiloSettingsAboutLiveStage",
};
