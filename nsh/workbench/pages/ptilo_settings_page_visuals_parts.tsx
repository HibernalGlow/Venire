import { stageNodes, stagePin } from "../../packages/venire-ui/src/components/settings/SettingsLiveScene";
/**
 * Extracted visual settings section renderers and shared a11y toggle helpers
 * for `ptilo_settings_page_visuals.tsx` (r178).
 */
import { Text, View } from "nsh";
import { Badge, Button, Card as M3Card, Divider, List, ListItem, Switch, TextField } from "nsh-m3";
import { VenireGlyph, type VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { withAlpha } from "../../packages/venire-ui/src/components/settings/settings_tokens";
import { paneBg, type SettingsSectionRenderCtx } from "./ptilo_settings_page_shared";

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

export function renderA11yPill(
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

export function renderA11yChip(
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

export function renderNetworkSection(ctx: SettingsSectionRenderCtx) {
  const { store, scheme, tc, writeSetting, toggleBool, stepNumber, Pill, Chip, Stepper, Card, TwoColStage } = ctx;
  const sc = scheme();
  const directPin = stagePin(), dnsPin = stagePin(), proxyPin = stagePin();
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
    stageNodes(
      { id: "stage", content: (
          <View style={{ flexDirection: "row", columnGap: 8 }}>
            {([["直连", direct, "wifi", tc().primary, directPin], ["DoH", doh, "lock", tc().tertiary, dnsPin], [proxyTypeLabel, !direct, "globe", tc().secondary, proxyPin]] as const).map(([label, on, glyph, col, pin]) => (
              <View
                style={{ flex: 1, minWidth: 0 }}
                ref={pin.ref} onLayout={pin.measure}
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
      ) },
      { id: "host", title: "图床镜像", content: (
          <Card glyph="globe" title="图床镜像" subtitle="自动择优（Parfait 竞速）" badge={hostModeLabel} accent={tc().secondary}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {renderA11yPill(Pill, { group: "图床镜像", label: "自动择优", active: hostMode === "auto", onPress: () => writeSetting("network.imageHostMode", "auto") })}
              {renderA11yPill(Pill, { group: "图床镜像", label: "官方源", active: hostMode === "official", onPress: () => writeSetting("network.imageHostMode", "official") })}
              {renderA11yPill(Pill, { group: "图床镜像", label: "镜像加速", active: hostMode === "mirror", onPress: () => writeSetting("network.imageHostMode", "mirror") })}
            </View>
          </Card>
      ) },
    ),
    stageNodes(
      { id: "direct", title: "连接方式与直连", target: "stage", pin: directPin, content: (
          <Card glyph="bolt" title="连接方式与直连" badge={direct ? "直连" : "代理"} accent={tc().primary}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {renderA11yChip(Chip, { group: "连接策略", testID: "net-direct", label: "免代理直连", active: direct, onPress: () => toggleBool("network.directConnect", true) })}
              {renderA11yChip(Chip, { group: "连接策略", label: "弱网停滞重试", active: store.boolValue("network.imageLoadRetryOnStall", true), onPress: () => toggleBool("network.imageLoadRetryOnStall", true) })}
            </View>
          </Card>
      ) },
      { id: "dns", title: "直连、DoH 与超时", target: "stage", pin: dnsPin, content: (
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
      ) },
      { id: "proxy", title: "代理与网络诊断", target: "stage", pin: proxyPin, content: (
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
      ) },
    ),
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
    stageNodes(
      { id: "directory", title: "路径模板与目录预览", content: (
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
      ) },
      { id: "format", title: "动图格式与分类分流", content: (
      <Card glyph="play" title="动图格式与分类分流" badge={ugoira} accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "动图格式", label: "GIF", active: ugoira === "GIF", onPress: () => writeSetting("download.ugoiraFormat", "GIF") })}
          {renderA11yPill(Pill, { group: "动图格式", label: "WebP", active: ugoira === "WEBP", onPress: () => writeSetting("download.ugoiraFormat", "WEBP") })}
          {renderA11yPill(Pill, { group: "动图格式", label: "ZIP", active: ugoira === "ZIP", onPress: () => writeSetting("download.ugoiraFormat", "ZIP") })}
          {renderA11yChip(Chip, { group: "分类分流", label: "R-18 独立目录", active: store.boolValue("download.r18DivideSave", false), onPress: () => toggleBool("download.r18DivideSave", false) })}
          {renderA11yChip(Chip, { group: "分类分流", label: "AI 作品独立目录", active: store.boolValue("download.aiDivideSave", false), onPress: () => toggleBool("download.aiDivideSave", false) })}
        </View>
      </Card>
      ) },
      { id: "schedule", title: "后台调度与自动联动", content: (
      <Card glyph="bolt" title="后台调度与自动联动" subtitle="开启后在下载完成时自动更新索引、快照与点赞状态。" accent={tc().primary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "自动联动", label: "收藏时自动快照", active: store.boolValue("download.autoSnapshotOnBookmark", false), onPress: () => toggleBool("download.autoSnapshotOnBookmark", false) })}
          {renderA11yChip(Chip, { group: "自动联动", label: "下载时自动点赞", active: store.boolValue("download.autoPostLikeWhenDownload", false), onPress: () => toggleBool("download.autoPostLikeWhenDownload", false) })}
        </View>
      </Card>
      ) },
    ),
    stageNodes(
      { id: "concurrency", title: "并发与下载行为", target: "schedule", content: (
      <Card glyph="download" title="并发与下载行为" badge={`×${concurrent}`} accent={tc().primary}>
        <Stepper testID="dl-concurrent" label="并发线程" valueText={`×${concurrent}`} value={concurrent} min={1} max={8} step={1} onValue={(n) => writeSetting("download.concurrent", n)} onDec={() => stepNumber("download.concurrent", 3, -1, 1, 8)} onInc={() => stepNumber("download.concurrent", 3, 1, 1, 8)} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "下载行为", label: "多图建子目录", active: store.boolValue("download.createIllustSubfolder", true), onPress: () => toggleBool("download.createIllustSubfolder", true) })}
          {renderA11yChip(Chip, { group: "下载行为", label: "直下全部多图", active: store.boolValue("download.directDownloadAllImage", true), onPress: () => toggleBool("download.directDownloadAllImage", true) })}
          {renderA11yChip(Chip, { group: "下载行为", label: "导出简介", active: store.boolValue("download.autoExportIllustCaption", false), onPress: () => toggleBool("download.autoExportIllustCaption", false) })}
          {renderA11yChip(Chip, { group: "下载行为", label: "静默直下", active: store.boolValue("download.silentDownload", false), onPress: () => toggleBool("download.silentDownload", false) })}
        </View>
      </Card>
      ) },
      { id: "name", title: "同名策略与页码", target: "directory", content: (
      <Card glyph="folder" title="同名策略与页码" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "同名策略", label: "跳过", active: conflict === "skip", onPress: () => writeSetting("download.conflictStrategy", "skip") })}
          {renderA11yPill(Pill, { group: "同名策略", label: "覆盖", active: conflict === "overwrite", onPress: () => writeSetting("download.conflictStrategy", "overwrite") })}
          {renderA11yPill(Pill, { group: "同名策略", label: "另存", active: conflict === "rename", onPress: () => writeSetting("download.conflictStrategy", "rename") })}
          {renderA11yChip(Chip, { group: "页码格式", label: "页码从 1 开始 (p1)", active: store.boolValue("download.pageIndexFrom1", true), onPress: () => toggleBool("download.pageIndexFrom1", true) })}
          {renderA11yChip(Chip, { group: "页码格式", label: "页码补零", active: store.boolValue("download.padPageNumber", false), onPress: () => toggleBool("download.padPageNumber", false) })}
        </View>
      </Card>
      ) },
      { id: "cache", title: "边看边存（按站点）", content: (
      <Card glyph="globe" title="边看边存（按站点）" subtitle="浏览作品时后台自动缓存原图至本地归档目录。" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "边看边存", testID: "dl-save-pixiv", label: "Pixiv", active: store.boolValue("download.saveOnBrowse.pixiv", true), onPress: () => toggleBool("download.saveOnBrowse.pixiv", true) })}
          {renderA11yChip(Chip, { group: "边看边存", testID: "dl-save-danbooru", label: "Danbooru", active: store.boolValue("download.saveOnBrowse.danbooru", false), onPress: () => toggleBool("download.saveOnBrowse.danbooru", false) })}
          {renderA11yChip(Chip, { group: "边看边存", testID: "dl-save-gelbooru", label: "Gelbooru", active: store.boolValue("download.saveOnBrowse.gelbooru", false), onPress: () => toggleBool("download.saveOnBrowse.gelbooru", false) })}
          {renderA11yChip(Chip, { group: "边看边存", testID: "dl-save-yandere", label: "Yande.re", active: store.boolValue("download.saveOnBrowse.yandere", false), onPress: () => toggleBool("download.saveOnBrowse.yandere", false) })}
        </View>
      </Card>
      ) },
    ),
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
  return ctx.TwoColStage("fushiMedia",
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
    ,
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
  );
}

export function renderNavigationSection(ctx: SettingsSectionRenderCtx) {
  const { store, scheme, tc, writeSetting, toggleBool, onOpenTopBarCustomizer, Pill, Chip, Card, TwoColStage } = ctx;
  const sc = scheme();
  const activeWorkspace = store.stringValue("navigation.activeWorkspace", "ptilo");
  const dockStyle = store.stringValue("navigation.dockStyle", "pill");
  const workspacePin = stagePin(), dockPin = stagePin();
  return TwoColStage(
    "navigation",
    stageNodes(
      { id: "stage", content: (
      <View style={{ padding: 12, borderRadius: 18, backgroundColor: tc().surfaceContainerLow, borderWidth: 1, borderColor: withAlpha(sc.primary, 0.28), rowGap: 10 }}>
        <View ref={workspacePin.ref} onLayout={workspacePin.measure} class="flex-row gap-[8px]">
          {["Rossi", "Ptilo"].map(name => <Badge inline label={name}
            containerColor={activeWorkspace === name.toLowerCase() ? "primaryContainer" : "surfaceContainerHigh"}
            contentColor={activeWorkspace === name.toLowerCase() ? "onPrimaryContainer" : "onSurfaceVariant"} />)}
        </View>
        <View style={{ flexDirection: dockStyle === "rail" ? "row" : "column", gap: 8 }}>
          <View style={{ height: 92, borderRadius: 14, backgroundColor: tc().surfaceContainerHigh, flexGrow: 1 }} />
          <View ref={dockPin.ref} onLayout={dockPin.measure} style={{ alignSelf: "center", padding: 8,
            flexDirection: dockStyle === "rail" ? "column" : "row", gap: 8, borderRadius: 22,
            backgroundColor: dockStyle === "minimal" ? "transparent" : tc().primaryContainer }}>
            {(["compass", "layers", "tune"] as const).map(glyph =>
              <VenireGlyph name={glyph} size={16} color={() => sc.primary} />)}
          </View>
        </View>
      </View>
      ) },
      { id: "toolbar", title: "顶部自定义入口与布局", content: (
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
      ) },
      { id: "entry", title: "桌面端与移动端工作空间入口", content: (
      <Card glyph="devices" title="桌面端与移动端工作空间入口" accent={tc().primary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "工作区入口", label: "显示工作区气泡", active: store.boolValue("navigation.showWorkspaceBubble", true), onPress: () => toggleBool("navigation.showWorkspaceBubble", true) })}
          {renderA11yChip(Chip, { group: "工作区入口", label: "底栏自适应隐藏", active: store.boolValue("navigation.autoHideBottomBar", true), onPress: () => toggleBool("navigation.autoHideBottomBar", true) })}
        </View>
      </Card>
      ) },
    ),
    stageNodes(
      { id: "workspace", title: "切换工作空间", target: "stage", pin: workspacePin, layer: () => activeWorkspace, content: (
      <Card glyph="layers" title="切换工作空间" accent={tc().primary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "工作空间", testID: "nav-ws-ptilo", label: "Ptilo", active: activeWorkspace === "ptilo", onPress: () => writeSetting("navigation.activeWorkspace", "ptilo") })}
          {renderA11yPill(Pill, { group: "工作空间", testID: "nav-ws-rossi", label: "Rossi", active: activeWorkspace === "rossi", onPress: () => writeSetting("navigation.activeWorkspace", "rossi") })}
        </View>
      </Card>
      ) },
      { id: "dock", title: "Dock 与导航形态", target: "stage", pin: dockPin, layer: () => dockStyle, content: (
      <Card glyph="compass" title="Dock 与导航形态" accent={tc().tertiary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yPill(Pill, { group: "导航形态", testID: "nav-dock-pill", label: "悬浮胶囊", active: dockStyle === "pill", onPress: () => writeSetting("navigation.dockStyle", "pill") })}
          {renderA11yPill(Pill, { group: "导航形态", testID: "nav-dock-rail", label: "侧边导轨", active: dockStyle === "rail", onPress: () => writeSetting("navigation.dockStyle", "rail") })}
          {renderA11yPill(Pill, { group: "导航形态", testID: "nav-dock-minimal", label: "极简底栏", active: dockStyle === "minimal", onPress: () => writeSetting("navigation.dockStyle", "minimal") })}
        </View>
      </Card>
      ) },
      { id: "glyphs", title: "统一单色 Glyph 图标", content: (
      <Card glyph="sparkle" title="统一单色 Glyph 图标" subtitle="跨 Expressive 与 EnergyUI 保持一致的图标笔触。" accent={tc().secondary}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {renderA11yChip(Chip, { group: "图标风格", testID: "nav-mono-glyph", label: "单色 Glyph", active: store.boolValue("navigation.monochromeGlyph", true), onPress: () => toggleBool("navigation.monochromeGlyph", true) })}
          {renderA11yChip(Chip, { group: "图标风格", testID: "nav-bubble-badge", label: "气泡显示角标", active: store.boolValue("navigation.showBubbleBadge", true), onPress: () => toggleBool("navigation.showBubbleBadge", true) })}
        </View>
      </Card>
      ) },
    ),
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
