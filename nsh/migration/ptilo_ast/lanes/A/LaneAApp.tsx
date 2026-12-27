import { mount, Scroll, setColorScheme, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { PtiloBackend } from "venire-ptilo-native";
import {
  DEFAULT_PTILO_CARD_INFO_STYLE,
  PtiloBorderStrokeGlyph,
  PtiloCompactSlider,
  PtiloCornerRadiusGlyph,
  PtiloElevationShadowGlyph,
  PtiloExpressiveScrubPill,
  PtiloExpressiveToggleChip,
  PtiloFrameStyleTileGroup,
  PtiloMiniBadgePill,
  PtiloVisualOptionTile,
  type PtiloCardInfoStyle,
} from "../../../../packages/venire-ui/src/components/settings/PtiloCardsSettingControls";
import {
  PtiloExpressiveDialogShell,
  PtiloSegmentedTile,
  PtiloSettingsGroupCard,
  PtiloSettingsPaneHeader,
  PtiloSettingsSectionHeading,
  PtiloSyncSectionHeading,
} from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsLeafSections";
import {
  PtiloConnectedPillGroup,
  PtiloLabeledSliderRow,
  PtiloSegmentedSwitchTile,
  PtiloSettingSectionJumpPill,
  type PtiloJumpSectionItem,
} from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsLeafInputs";
import {
  PtiloNetworkModeOptionList,
  PtiloNetworkModeSection,
  PtiloNetworkProxyBypassTile,
  PtiloPerformanceProfileSelector,
  PtiloSyncDomainChipsWrap,
  PtiloWindowChromeSettingCard,
  readBypassSystemProxy,
  type PtiloNetworkMode,
  type PtiloNetworkTarget,
  type VenireTitleBarStyle,
} from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsBoundLeaves";
import {
  PtiloDirectTargetResultCard,
  PtiloDirectTestCheckboxRow,
  PtiloTunerTierChip,
} from "../../../../packages/venire-ui/src/components/settings/PtiloDirectTestLeaves";
import {
  PtiloSettingsStoreAdapter,
  type PtiloSettingsRpcDispatch,
} from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsStoreAdapter";
import {
  getSettingsScheme,
  ptiloSettingsPaneBackground,
  type VenireThemeMode,
} from "../../../../packages/venire-ui/src/components/settings/settings_tokens";

function createInMemoryMockDispatch(
  backing: Map<string, string>,
  shouldFail: () => boolean,
): PtiloSettingsRpcDispatch {
  return async (method, paramsJson) => {
    if (shouldFail()) {
      return JSON.stringify({
        ok: false,
        error: { code: "MOCK_WRITE_FAILED", message: "simulated backend failure" },
      });
    }
    const params = JSON.parse(paramsJson || "{}") as Record<string, string>;
    if (method === "settings.get") {
      const value = backing.get(params.key) ?? null;
      return JSON.stringify({ ok: true, data: { key: params.key, value } });
    }
    if (method === "settings.set") {
      backing.set(params.key, String(params.value ?? ""));
      return JSON.stringify({
        ok: true,
        data: { key: params.key, value: backing.get(params.key) },
      });
    }
    if (method === "settings.export") {
      const obj: Record<string, string> = {};
      for (const [k, v] of backing.entries()) obj[k] = v;
      return JSON.stringify({
        ok: true,
        data: { json: JSON.stringify(obj), count: backing.size },
      });
    }
    return JSON.stringify({
      ok: false,
      error: { code: "UNSUPPORTED_METHOD", message: method },
    });
  };
}

export function LaneAApp() {
  const isDark = signal(true);
  const themeMode = signal<VenireThemeMode>("calm_m3e");
  const scheme = () => getSettingsScheme(isDark(), themeMode());

  // Card controls state & counters
  const titleChipSelected = signal(true);
  const titleChipClicks = signal(0);
  const disabledChipClicks = signal(0);
  const emptyLabelChipSelected = signal(false);
  const emptyLabelChipClicks = signal(0);

  const frameStyle = signal<PtiloCardInfoStyle>(DEFAULT_PTILO_CARD_INFO_STYLE);
  const frameClicks = signal(0);
  const frameDisabled = signal(false);

  const cornerRadiusDp = signal(18);
  const borderWidthDp = signal(1);
  const elevationDp = signal(2);
  const maxVisibleTags = signal(3);
  const sliderChanges = signal(0);
  const visualTileSelected = signal(false);
  const visualTileClicks = signal(0);

  // Sections, headings, switches, enum pills, jump menu state & counters
  const backClicks = signal(0);
  const backDisabled = signal(false);
  const switchVal = signal(false);
  const switchClicks = signal(0);
  const switchDisabled = signal(false);
  const tagMode = signal<"off" | "favoritesOnly" | "all">("favoritesOnly");
  const tagModeClicks = signal(0);
  const jumpIdx = signal(0);
  const jumpClicks = signal(0);
  const showJumpSections = signal(true);

  const jumpSections: readonly PtiloJumpSectionItem[] = [
    { id: "export", title: "导出", icon: "backup" },
    { id: "import", title: "导入", icon: "restore" },
    { id: "json", title: "JSON 互导", icon: "dataObject" },
  ];

  // Bound leaves with mock store (for deterministic failure/disabled/legacy checks)
  const mockKv = new Map<string, string>([
    ["network.bypass_system_proxy", "false"],
    ["network.pixivNetworkPolicy.appApi", "PIPIXIV_ECH"],
  ]);
  const failWrites = signal(false);
  const mockStore = new PtiloSettingsStoreAdapter(
    createInMemoryMockDispatch(mockKv, failWrites),
  );
  mockStore.seedLocal({
    "network.bypass_system_proxy": "false",
    "network.pixivNetworkPolicy.appApi": "PIPIXIV_ECH",
  });

  const bypassPersistCount = signal(0);
  const selectedNetTarget = signal<PtiloNetworkTarget>("IMAGE");
  const selectedNetMode = signal<PtiloNetworkMode>("AUTO");
  const netModeClicks = signal(0);
  const directConnect = signal(true);

  const windowChromeSupported = signal(true);
  const windowChromeStyle = signal<VenireTitleBarStyle>("native");
  const windowChromeClicks = signal(0);

  const syncSettings = signal(true);
  const syncEmoji = signal(true);
  const syncChipClicks = signal(0);

  const directChecked = signal(false);
  const directEnabled = signal(true);
  const directClicks = signal(0);
  const dialogCloseClicks = signal(0);
  const dialogCloseDisabled = signal(false);

  // Live Rust persistence store (safe when PTILO_RUST_DB_PATH is isolated)
  const liveRustStatus = signal("IDLE");
  const liveRustStore = new PtiloSettingsStoreAdapter((method, paramsJson) =>
    PtiloBackend.dispatchJson(method, paramsJson),
  );

  async function runLiveRustVerify(): Promise<void> {
    try {
      const isolated = Boolean(process.env.PTILO_RUST_DB_PATH?.trim());
      const pingRaw = await PtiloBackend.dispatchJson("system.ping", "{}");
      const ping = JSON.parse(pingRaw) as { data?: { engine?: string; pong?: string } };
      if (ping.data?.engine !== "venire-single-rust") {
        liveRustStatus.set("PING_FAIL:" + pingRaw);
        return;
      }
      const badRaw = await PtiloBackend.dispatchJson("settings.get", "{");
      const bad = JSON.parse(badRaw) as { ok?: boolean; error?: { code?: string } };
      if (bad.ok !== false || bad.error?.code !== "INVALID_JSON") {
        liveRustStatus.set("INVALID_JSON_FAIL:" + badRaw);
        return;
      }
      if (!isolated) {
        const readVal = await liveRustStore.getFromBackend("network.bypassSystemProxy");
        liveRustStatus.set("READONLY_OK:" + String(readVal));
        return;
      }
      const r1 = await liveRustStore.setAndVerify("cards.cardShowTitle", false);
      const r2 = await liveRustStore.setAndVerify("cards.cardInfoStyle", "overlay");
      const r3 = await liveRustStore.setAndVerify("network.bypassSystemProxy", false);
      const r4 = await liveRustStore.setAndVerify("network.imageReadTimeoutSeconds", 999);
      const r5 = await liveRustStore.setAndVerify(
        "ptiloExtensions.venirePerformanceFps",
        60,
      );
      const hydrated = await liveRustStore.hydrate();
      const allOk =
        r1.ok &&
        r1.persistedValue === "false" &&
        r2.ok &&
        r2.persistedValue === "overlay" &&
        r3.ok &&
        r3.persistedValue === "false" &&
        r4.ok &&
        r4.clampedValue === "120" &&
        r4.persistedValue === "120" &&
        r5.ok &&
        r5.persistedValue === "60" &&
        hydrated &&
        liveRustStore.boolValue("cards.cardShowTitle", true) === false &&
        liveRustStore.intValue("network.imageReadTimeoutSeconds", 20) === 120;
      liveRustStatus.set(
        allOk
          ? "RUST_PERSIST_VERIFIED"
          : `MISMATCH:${JSON.stringify({ r1, r2, r3, r4, r5, hydrated })}`,
      );
    } catch (error) {
      liveRustStatus.set("RUST_ERR:" + String(error));
    }
  }

  return (
    <View
      testID="lane-a-root"
      style={{
        flex: 1,
        backgroundColor: ptiloSettingsPaneBackground(scheme()),
      }}
    >
      <Scroll style={{ flex: 1 }}>
        <View style={{ padding: 14, rowGap: 12 }}>
          {/* Theme & harness controls */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
            <Button
              testID="toggle-dark"
              onPress={() => {
                const next = !isDark();
                isDark.set(next);
                setColorScheme(next ? "dark" : "light");
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().secondaryContainer,
              }}
            >
              <Text style={{ color: scheme().onSecondaryContainer, fontSize: 11 }}>
                {isDark() ? "MODE:DARK" : "MODE:LIGHT"}
              </Text>
            </Button>
            <Button
              testID="toggle-theme-mode"
              onPress={() =>
                themeMode.update((m) => (m === "calm_m3e" ? "energy" : "calm_m3e"))
              }
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().secondaryContainer,
              }}
            >
              <Text style={{ color: scheme().onSecondaryContainer, fontSize: 11 }}>
                {themeMode() === "calm_m3e" ? "PACK:CALM" : "PACK:ENERGY"}
              </Text>
            </Button>
            <Button
              testID="toggle-frame-disabled"
              onPress={() => frameDisabled.update((v) => !v)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <Text style={{ color: scheme().onSurface, fontSize: 11 }}>
                {frameDisabled() ? "FRAME:DISABLED" : "FRAME:ENABLED"}
              </Text>
            </Button>
            <Button
              testID="toggle-switch-disabled"
              onPress={() => switchDisabled.update((v) => !v)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <Text style={{ color: scheme().onSurface, fontSize: 11 }}>
                {switchDisabled() ? "SWITCH:DISABLED" : "SWITCH:ENABLED"}
              </Text>
            </Button>
            <Button
              testID="toggle-fail-writes"
              onPress={() => failWrites.update((v) => !v)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <Text style={{ color: scheme().onSurface, fontSize: 11 }}>
                {failWrites() ? "WRITE:FAIL" : "WRITE:OK"}
              </Text>
            </Button>
            <Button
              testID="toggle-chrome-supported"
              onPress={() => windowChromeSupported.update((v) => !v)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <Text style={{ color: scheme().onSurface, fontSize: 11 }}>
                {windowChromeSupported() ? "CHROME:ON" : "CHROME:OFF"}
              </Text>
            </Button>
            <Button
              testID="toggle-jump-empty"
              onPress={() => showJumpSections.update((v) => !v)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <Text style={{ color: scheme().onSurface, fontSize: 11 }}>
                {showJumpSections() ? "JUMP:NONEMPTY" : "JUMP:EMPTY"}
              </Text>
            </Button>
            <Button
              testID="run-live-rust"
              onPress={() => void runLiveRustVerify()}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: scheme().primaryContainer,
              }}
            >
              <Text style={{ color: scheme().onPrimaryContainer, fontSize: 11 }}>
                RUN_RUST_VERIFY
              </Text>
            </Button>
          </View>

          <Text testID="rust-status" style={{ color: scheme().primary, fontSize: 12 }}>
            {`RUST:${liveRustStatus()}`}
          </Text>

          {/* 1. Pane header & section headings */}
          <PtiloSettingsPaneHeader
            testID="pane-header"
            title={() => "画框与卡片"}
            subtitle={() => "画框比例、信息叠层、密度、多图轮播与推荐画师配置"}
            onBack={() => backClicks.update((n) => n + 1)}
            backDisabled={backDisabled}
            scheme={scheme}
          />
          <Text testID="back-clicks" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
            {`BACK_CLICKS:${backClicks()}`}
          </Text>

          <PtiloSettingsSectionHeading
            testID="heading-with-sub"
            title={() => "画框信息栏与质感"}
            subtitle={() => "实时同步圆角、边框与阴影质感"}
            scheme={scheme}
          />
          <PtiloSettingsSectionHeading
            testID="heading-no-sub"
            title={() => "仅标题分段"}
            subtitle={() => ""}
            scheme={scheme}
          />
          <PtiloSyncSectionHeading
            testID="sync-heading"
            icon={() => "backup"}
            title={() => "导出"}
            scheme={scheme}
          />

          {/* 2. ptilo_cards_setting_controls.dart leaves */}
          <PtiloSettingsGroupCard
            testID="cards-controls-card"
            title={() => "画框信息栏与质感"}
            subtitle={() => "图下栏 / 叠层 / 纯图 + 紧凑开关胶囊"}
            scheme={scheme}
          >
            <View style={{ rowGap: 10 }}>
              <PtiloFrameStyleTileGroup
                testID="frame-style-group"
                selected={frameStyle}
                cornerRadiusDp={cornerRadiusDp}
                borderWidthDp={borderWidthDp}
                elevationDp={elevationDp}
                belowLabel={() => "图下栏"}
                overlayLabel={() => "叠层"}
                minimalLabel={() => "纯图"}
                disabled={frameDisabled}
                onSelected={(style) => {
                  frameStyle.set(style);
                  frameClicks.update((n) => n + 1);
                }}
                scheme={scheme}
              />
              <Text testID="frame-state" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
                {`FRAME:${frameStyle()}:${frameClicks()}`}
              </Text>

              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
                <PtiloExpressiveToggleChip
                  testID="chip-title"
                  label={() => "作品标题"}
                  selected={titleChipSelected}
                  icon={() => "title"}
                  onTap={() => {
                    titleChipSelected.update((v) => !v);
                    titleChipClicks.update((n) => n + 1);
                  }}
                  scheme={scheme}
                />
                <PtiloExpressiveToggleChip
                  testID="chip-disabled"
                  label={() => "禁用胶囊"}
                  selected={() => false}
                  disabled={() => true}
                  icon={() => "lock"}
                  onTap={() => disabledChipClicks.update((n) => n + 1)}
                  scheme={scheme}
                />
                <PtiloExpressiveToggleChip
                  testID="chip-badge-only"
                  label={() => ""}
                  selected={emptyLabelChipSelected}
                  accessibilityLabel={() => "3P角标开关"}
                  leading={() => (
                    <PtiloMiniBadgePill
                      text={() => "3P"}
                      bg={() => scheme().inverseSurface}
                      fg={() => scheme().onInverseSurface}
                    />
                  )}
                  onTap={() => {
                    emptyLabelChipSelected.update((v) => !v);
                    emptyLabelChipClicks.update((n) => n + 1);
                  }}
                  scheme={scheme}
                />
                <PtiloVisualOptionTile
                  testID="visual-option-tile"
                  label={() => "圆角示意"}
                  selected={visualTileSelected}
                  glyph={() => (
                    <PtiloCornerRadiusGlyph radiusDp={cornerRadiusDp} scheme={scheme} />
                  )}
                  onTap={() => {
                    visualTileSelected.update((v) => !v);
                    visualTileClicks.update((n) => n + 1);
                  }}
                  scheme={scheme}
                />
              </View>
              <Text testID="chip-state" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
                {`CHIPS:${titleChipSelected()}:${titleChipClicks()}:${disabledChipClicks()}:${emptyLabelChipSelected()}:${emptyLabelChipClicks()}:${visualTileSelected()}:${visualTileClicks()}`}
              </Text>

              <PtiloExpressiveScrubPill
                testID="scrub-corner"
                label={() => "圆角半径"}
                valueText={() => `${cornerRadiusDp()}dp`}
                value={cornerRadiusDp}
                min={4}
                max={32}
                divisions={14}
                leading={() => (
                  <PtiloCornerRadiusGlyph radiusDp={cornerRadiusDp} scheme={scheme} />
                )}
                onChanged={(v) => cornerRadiusDp.set(Math.round(v))}
                scheme={scheme}
              />
              <View style={{ flexDirection: "row", columnGap: 8 }}>
                <View style={{ flex: 1 }}>
                  <PtiloExpressiveScrubPill
                    testID="scrub-border"
                    label={() => "边框"}
                    valueText={() => `${borderWidthDp()}dp`}
                    value={borderWidthDp}
                    min={0}
                    max={4}
                    divisions={4}
                    accentColor={() => scheme().secondary}
                    leading={() => (
                      <PtiloBorderStrokeGlyph borderDp={borderWidthDp} scheme={scheme} />
                    )}
                    onChanged={(v) => borderWidthDp.set(Math.round(v))}
                    scheme={scheme}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <PtiloExpressiveScrubPill
                    testID="scrub-elev"
                    label={() => "阴影"}
                    valueText={() => `${elevationDp()}dp`}
                    value={elevationDp}
                    min={0}
                    max={12}
                    divisions={12}
                    accentColor={() => scheme().tertiary}
                    leading={() => (
                      <PtiloElevationShadowGlyph elevationDp={elevationDp} scheme={scheme} />
                    )}
                    onChanged={(v) => elevationDp.set(Math.round(v))}
                    scheme={scheme}
                  />
                </View>
              </View>

              <PtiloCompactSlider
                testID="compact-max-tags"
                label={() => "最多显示标签数"}
                valueText={() => String(maxVisibleTags())}
                value={maxVisibleTags}
                min={1}
                max={8}
                divisions={7}
                onChanged={(v) => {
                  maxVisibleTags.set(Math.round(v));
                  sliderChanges.update((n) => n + 1);
                }}
                scheme={scheme}
              />
            </View>
          </PtiloSettingsGroupCard>

          {/* 3. Enum selector, switch tile, jump pill, labeled slider */}
          <PtiloSettingsGroupCard
            testID="enum-switch-card"
            title={() => "卡片标签与开关叶组件"}
            scheme={scheme}
          >
            <View style={{ rowGap: 10 }}>
              <PtiloConnectedPillGroup<"off" | "favoritesOnly" | "all">
                testID="tag-mode-pills"
                keyPrefix="tag_mode"
                expand={false}
                selectedValue={tagMode}
                options={() => [
                  { value: "off", label: "关闭" },
                  { value: "favoritesOnly", label: "仅收藏" },
                  { value: "all", label: "全部", disabled: false },
                ]}
                onSelected={(next) => {
                  tagMode.set(next);
                  tagModeClicks.update((n) => n + 1);
                }}
                scheme={scheme}
              />
              <Text testID="tag-mode-state" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
                {`TAG_MODE:${tagMode()}:${tagModeClicks()}`}
              </Text>

              <PtiloSegmentedSwitchTile
                testID="leaf-switch-tile"
                index={0}
                count={2}
                icon={() => "bookmark"}
                title={() => "记录浏览足迹历史"}
                subtitle={() => "关闭后不再记录最近打开的插画"}
                value={switchVal}
                disabled={switchDisabled}
                onChanged={(next) => {
                  switchVal.set(next);
                  switchClicks.update((n) => n + 1);
                }}
                scheme={scheme}
              />
              <PtiloSegmentedTile
                testID="leaf-static-tile"
                index={1}
                count={2}
                scheme={scheme}
              >
                <Text style={{ color: scheme().onSurfaceVariant, fontSize: 12 }}>
                  {`SWITCH_STATE:${switchVal()}:${switchClicks()}`}
                </Text>
              </PtiloSegmentedTile>

              <View testID="jump-pill-wrap">
                <PtiloSettingSectionJumpPill
                  testID="ptilo_settings_jump_pill"
                  sections={() => (showJumpSections() ? jumpSections : [])}
                  activeIndex={jumpIdx}
                  onSelect={(i) => {
                    jumpIdx.set(i);
                    jumpClicks.update((n) => n + 1);
                  }}
                  scheme={scheme}
                />
              </View>
              <Text testID="jump-state" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
                {`JUMP:${jumpIdx()}:${jumpClicks()}`}
              </Text>

              <PtiloLabeledSliderRow
                testID="labeled-slider-row"
                label={() => "缓存上限"}
                valueText={() => `${maxVisibleTags()} GB`}
                value={maxVisibleTags}
                min={1}
                max={8}
                divisions={7}
                minLabel={() => "1 GB"}
                midLabel={() => "4 GB"}
                maxLabel={() => "8 GB"}
                trailingIcon={() => "tune"}
                onChanged={(v) => maxVisibleTags.set(Math.round(v))}
                scheme={scheme}
              />
            </View>
          </PtiloSettingsGroupCard>

          {/* 4. Bound leaves: bypass tile, network modes (IMAGE disables ECH/QUIC), window chrome, performance */}
          <PtiloNetworkProxyBypassTile
            testID="net_bypass_system_proxy"
            store={mockStore}
            index={0}
            count={1}
            onPersisted={(_next, _ok) => bypassPersistCount.update((n) => n + 1)}
            scheme={scheme}
          />
          <Text testID="bypass-state" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
            {`BYPASS:${readBypassSystemProxy(mockStore)}:${mockStore.hasKey("network.bypassSystemProxy")}:${bypassPersistCount()}`}
          </Text>

          <PtiloNetworkModeSection
            testID="net-mode-section"
            store={mockStore}
            directConnect={directConnect}
            onSelectTarget={(t) => selectedNetTarget.set(t)}
            scheme={scheme}
          />
          <PtiloNetworkModeOptionList
            testID="net-mode-options"
            target={selectedNetTarget}
            selectedMode={selectedNetMode}
            directConnect={directConnect}
            onSelectMode={(m) => {
              selectedNetMode.set(m);
              netModeClicks.update((n) => n + 1);
            }}
            scheme={scheme}
          />
          <Text testID="net-mode-state" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
            {`NET_MODE:${selectedNetTarget()}:${selectedNetMode()}:${netModeClicks()}`}
          </Text>

          <View testID="chrome-wrap">
            <PtiloWindowChromeSettingCard
              supported={windowChromeSupported}
              current={windowChromeStyle}
              onChanged={(s) => {
                windowChromeStyle.set(s);
                windowChromeClicks.update((n) => n + 1);
              }}
              scheme={scheme}
            />
          </View>
          <Text testID="chrome-state" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
            {`CHROME:${windowChromeStyle()}:${windowChromeClicks()}`}
          </Text>

          <PtiloPerformanceProfileSelector
            testID="perf-selector"
            store={mockStore}
            autoSaver={() => true}
            scheme={scheme}
          />

          <PtiloSyncDomainChipsWrap
            testID="sync-domain-chips-full"
            includeSettings={syncSettings}
            includeSearchPresets={() => true}
            includeHistory={() => false}
            includeWatchLater={() => false}
            includeMutes={() => true}
            includeCollections={() => true}
            includeTagDictionary={() => true}
            includeEmojiReactions={syncEmoji}
            onSettingsChanged={(next) => {
              syncSettings.set(next);
              syncChipClicks.update((n) => n + 1);
            }}
            onSearchPresetsChanged={() => undefined}
            onHistoryChanged={() => undefined}
            onWatchLaterChanged={() => undefined}
            onMutesChanged={() => undefined}
            onCollectionsChanged={() => undefined}
            onTagDictionaryChanged={() => undefined}
            onEmojiReactionsChanged={(next) => {
              syncEmoji.set(next);
              syncChipClicks.update((n) => n + 1);
            }}
            scheme={scheme}
          />
          <PtiloSyncDomainChipsWrap
            testID="sync-domain-chips-no-emoji"
            includeSettings={() => true}
            includeSearchPresets={() => true}
            includeHistory={() => false}
            includeWatchLater={() => false}
            includeMutes={() => true}
            includeCollections={() => true}
            includeTagDictionary={() => true}
            onSettingsChanged={() => undefined}
            onSearchPresetsChanged={() => undefined}
            onHistoryChanged={() => undefined}
            onWatchLaterChanged={() => undefined}
            onMutesChanged={() => undefined}
            onCollectionsChanged={() => undefined}
            onTagDictionaryChanged={() => undefined}
            scheme={scheme}
          />
          <Text testID="sync-chips-state" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
            {`SYNC_CHIPS:${syncSettings()}:${syncEmoji()}:${syncChipClicks()}`}
          </Text>

          {/* 5. ptilo_direct_test_widgets.dart leaves */}
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <PtiloTunerTierChip
              testID="tuner-tier-chip"
              label={() => "Tier 1 · ECH"}
              scheme={scheme}
            />
            <Button
              testID="toggle-direct-enabled"
              onPress={() => directEnabled.update((v) => !v)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerHigh,
              }}
            >
              <Text style={{ color: scheme().onSurface, fontSize: 11 }}>
                {directEnabled() ? "DIRECT:ENABLED" : "DIRECT:DISABLED"}
              </Text>
            </Button>
          </View>
          <PtiloDirectTestCheckboxRow
            testID="direct-checkbox-row"
            checked={directChecked}
            enabled={directEnabled}
            title={() => "探测图床直连"}
            description={() => "检测 i.pximg.net SNI 通道可达性"}
            onChanged={(next) => {
              directChecked.set(next);
              directClicks.update((n) => n + 1);
            }}
            scheme={scheme}
          />
          <Text testID="direct-check-state" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
            {`DIRECT_CHECK:${directChecked()}:${directClicks()}`}
          </Text>
          <PtiloDirectTargetResultCard
            testID="direct-result-card"
            report={() => ({
              title: "App API",
              statusLabel: "通过",
              subtitle: "ECH TLS 1.3 · 42ms",
              steps: [
                { statusLabel: "OK", label: "DNS 解析", detail: "DoH 1.1.1.1" },
                { statusLabel: "OK", label: "TLS 握手" },
              ],
            })}
            scheme={scheme}
          />

          {/* 6. ptilo_expressive_dialog_shell.dart */}
          <PtiloExpressiveDialogShell
            testID="dialog-shell"
            title={() => "设置预览弹窗"}
            subtitle={() => "28dp 纯色调无边框容器"}
            badgeText={() => "M3E"}
            showHeaderDivider={true}
            closeDisabled={dialogCloseDisabled}
            onClose={() => dialogCloseClicks.update((n) => n + 1)}
            scheme={scheme}
          >
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              <Text testID="dialog-close-state" style={{ color: scheme().onSurfaceVariant, fontSize: 11 }}>
                {`DIALOG_CLOSE:${dialogCloseClicks()}`}
              </Text>
              <Button
                testID="toggle-dialog-close-disabled"
                onPress={() => dialogCloseDisabled.update((v) => !v)}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: scheme().surfaceContainerHigh,
                }}
              >
                <Text style={{ color: scheme().onSurface, fontSize: 11 }}>
                  {dialogCloseDisabled() ? "CLOSE:DISABLED" : "CLOSE:ENABLED"}
                </Text>
              </Button>
            </View>
          </PtiloExpressiveDialogShell>
        </View>
      </Scroll>
    </View>
  );
}

mount(LaneAApp);
