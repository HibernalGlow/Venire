import { mount, Scroll, setColorScheme, signal, Text, View } from "nsh";
import {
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
  PtiloSettingsGroupCard,
  PtiloSettingsPaneHeader,
  PtiloSettingsSectionHeading,
} from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsLeafSections";
import {
  PtiloConnectedPillGroup,
  PtiloLabeledSliderRow,
  PtiloSegmentedSwitchTile,
  PtiloSettingSectionJumpPill,
} from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsLeafInputs";
import {
  PtiloNetworkModeOptionList,
  PtiloNetworkModeSection,
  PtiloNetworkProxyBypassTile,
  PtiloPerformanceProfileSelector,
  PtiloWindowChromeSettingCard,
} from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsBoundLeaves";
import { PtiloSettingsStoreAdapter } from "../../../../packages/venire-ui/src/components/settings/PtiloSettingsStoreAdapter";
import {
  getSettingsScheme,
  ptiloSettingsPaneBackground,
  type VenireThemeMode,
} from "../../../../packages/venire-ui/src/components/settings/settings_tokens";

function SettingsCaptureShowcase() {
  const isDark = signal(true);
  const themeMode = signal<VenireThemeMode>("calm_m3e");
  const scheme = () => getSettingsScheme(isDark(), themeMode());
  const frameStyle = signal<PtiloCardInfoStyle>("overlay");
  const tagMode = signal<"off" | "favoritesOnly" | "all">("favoritesOnly");

  const store = new PtiloSettingsStoreAdapter(async () => JSON.stringify({ ok: true, data: {} }));
  store.seedLocal({
    "network.bypassSystemProxy": "true",
    "network.appApiMode": "AUTO",
    "network.oauthMode": "AUTO",
    "network.webMode": "AUTO",
    "network.imageMode": "COMPATIBLE",
    "ptiloExtensions.venirePerformanceFps": "120",
  });

  setColorScheme("dark");

  return (
    <View
      focusable={true}
      onKeyDown={(e) => {
        if (e.key === "t") {
          const next = !isDark();
          isDark.set(next);
          setColorScheme(next ? "dark" : "light");
        } else if (e.key === "e") {
          themeMode.update((m) => (m === "calm_m3e" ? "energy" : "calm_m3e"));
        }
      }}
      style={{
        flex: 1,
        backgroundColor: ptiloSettingsPaneBackground(scheme()),
      }}
    >
      <Scroll style={{ flex: 1 }}>
        <View style={{ padding: 18, rowGap: 14 }}>
          <PtiloSettingsPaneHeader
            title={() => "画框与卡片"}
            subtitle={() => "画框比例、信息叠层、密度、多图轮播与推荐画师配置"}
            onBack={() => undefined}
            scheme={scheme}
          />

          <PtiloSettingsGroupCard
            title={() => "画框信息栏与质感"}
            subtitle={() => "三枚实时缩略画框 + 直拖数值胶囊"}
            scheme={scheme}
          >
            <View style={{ rowGap: 8 }}>
              <PtiloFrameStyleTileGroup
                selected={frameStyle}
                cornerRadiusDp={() => 8}
                borderWidthDp={() => 0}
                elevationDp={() => 1}
                belowLabel={() => "图下栏"}
                overlayLabel={() => "叠层"}
                minimalLabel={() => "纯图"}
                onSelected={(s) => frameStyle.set(s)}
                scheme={scheme}
              />
              <PtiloExpressiveScrubPill
                label={() => "圆角半径"}
                valueText={() => "8dp"}
                value={() => 8}
                min={4}
                max={32}
                divisions={14}
                leading={() => <PtiloCornerRadiusGlyph radiusDp={() => 8} scheme={scheme} />}
                onChanged={() => undefined}
                scheme={scheme}
              />
              <View style={{ flexDirection: "row", columnGap: 8 }}>
                <View style={{ flex: 1 }}>
                  <PtiloExpressiveScrubPill
                    label={() => "边框"}
                    valueText={() => "0dp"}
                    value={() => 0}
                    min={0}
                    max={4}
                    divisions={4}
                    accentColor={() => scheme().secondary}
                    leading={() => <PtiloBorderStrokeGlyph borderDp={() => 0} scheme={scheme} />}
                    onChanged={() => undefined}
                    scheme={scheme}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <PtiloExpressiveScrubPill
                    label={() => "阴影"}
                    valueText={() => "1dp"}
                    value={() => 1}
                    min={0}
                    max={12}
                    divisions={12}
                    accentColor={() => scheme().tertiary}
                    leading={() => <PtiloElevationShadowGlyph elevationDp={() => 1} scheme={scheme} />}
                    onChanged={() => undefined}
                    scheme={scheme}
                  />
                </View>
              </View>
            </View>
          </PtiloSettingsGroupCard>

          <PtiloSettingsGroupCard title={() => "显示作品标题 & 角标显示"} scheme={scheme}>
            <View style={{ rowGap: 8 }}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
                <PtiloExpressiveToggleChip
                  label={() => "作品标题"}
                  selected={() => true}
                  icon={() => "title"}
                  onTap={() => undefined}
                  scheme={scheme}
                />
                <PtiloExpressiveToggleChip
                  label={() => "Booru 隐藏标题"}
                  selected={() => false}
                  icon={() => "sparkle"}
                  onTap={() => undefined}
                  scheme={scheme}
                />
                <PtiloExpressiveToggleChip
                  label={() => "收藏数"}
                  selected={() => true}
                  activeColor={() => scheme().error}
                  icon={() => "favorite"}
                  onTap={() => undefined}
                  scheme={scheme}
                />
                <PtiloExpressiveToggleChip
                  label={() => "缩写 1.2k"}
                  selected={() => true}
                  activeColor={() => scheme().tertiary}
                  leading={() => (
                    <PtiloMiniBadgePill
                      text={() => "4.8k"}
                      bg={() => scheme().tertiaryContainer}
                      fg={() => scheme().onTertiaryContainer}
                    />
                  )}
                  onTap={() => undefined}
                  scheme={scheme}
                />
                <PtiloExpressiveToggleChip
                  label={() => "禁用态"}
                  selected={() => false}
                  disabled={() => true}
                  icon={() => "lock"}
                  onTap={() => undefined}
                  scheme={scheme}
                />
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 5, rowGap: 5 }}>
                <PtiloExpressiveToggleChip
                  label={() => "总"}
                  selected={() => true}
                  icon={() => "sparkle"}
                  onTap={() => undefined}
                  scheme={scheme}
                />
                <PtiloExpressiveToggleChip
                  selected={() => true}
                  leading={() => (
                    <PtiloMiniBadgePill
                      text={() => "3P"}
                      bg={() => scheme().inverseSurface}
                      fg={() => scheme().onInverseSurface}
                    />
                  )}
                  onTap={() => undefined}
                  scheme={scheme}
                />
                <PtiloExpressiveToggleChip
                  selected={() => true}
                  activeColor={() => scheme().tertiary}
                  leading={() => (
                    <PtiloMiniBadgePill
                      text={() => "AI"}
                      bg={() => scheme().tertiaryContainer}
                      fg={() => scheme().onTertiaryContainer}
                    />
                  )}
                  onTap={() => undefined}
                  scheme={scheme}
                />
                <PtiloExpressiveToggleChip
                  selected={() => true}
                  activeColor={() => scheme().error}
                  leading={() => (
                    <PtiloMiniBadgePill
                      text={() => "R-18"}
                      bg={() => scheme().errorContainer}
                      fg={() => scheme().onErrorContainer}
                    />
                  )}
                  onTap={() => undefined}
                  scheme={scheme}
                />
                <PtiloVisualOptionTile
                  label={() => "悬浮框"}
                  selected={() => true}
                  glyph={() => <PtiloCornerRadiusGlyph radiusDp={() => 18} scheme={scheme} />}
                  onTap={() => undefined}
                  scheme={scheme}
                />
              </View>
            </View>
          </PtiloSettingsGroupCard>

          <PtiloSettingsSectionHeading
            title={() => "卡片标签、枚举与开关叶组件"}
            subtitle={() => "对齐 Flutter settings-cards / settings-network / settings-browse"}
            scheme={scheme}
          />

          <View style={{ rowGap: 10 }}>
            <PtiloConnectedPillGroup<"off" | "favoritesOnly" | "all">
              expand={false}
              selectedValue={tagMode}
              options={() => [
                { value: "off", label: "关闭" },
                { value: "favoritesOnly", label: "仅收藏" },
                { value: "all", label: "全部" },
              ]}
              onSelected={(v) => tagMode.set(v)}
              scheme={scheme}
            />
            <PtiloCompactSlider
              label={() => "最多显示标签数"}
              valueText={() => "3"}
              value={() => 3}
              min={1}
              max={8}
              divisions={7}
              onChanged={() => undefined}
              scheme={scheme}
            />
            <PtiloLabeledSliderRow
              label={() => "图片读取超时"}
              valueText={() => "20 秒"}
              value={() => 20}
              min={5}
              max={120}
              divisions={23}
              minLabel={() => "5s"}
              midLabel={() => "60s"}
              maxLabel={() => "120s"}
              onChanged={() => undefined}
              scheme={scheme}
            />
            <PtiloSettingSectionJumpPill
              sections={() => [
                { id: "export", title: "导出", icon: "backup" },
                { id: "import", title: "导入", icon: "restore" },
                { id: "json", title: "JSON 互导", icon: "dataObject" },
              ]}
              activeIndex={() => 0}
              onSelect={() => undefined}
              scheme={scheme}
            />
          </View>

          <View>
            <PtiloSegmentedSwitchTile
              index={0}
              count={3}
              icon={() => "bookmark"}
              title={() => "记录浏览足迹历史"}
              subtitle={() => "开启后自动保存已查看作品"}
              value={() => true}
              onChanged={() => undefined}
              scheme={scheme}
            />
            <PtiloSegmentedSwitchTile
              index={1}
              count={3}
              icon={() => "lock"}
              title={() => "禁用状态开关示例"}
              subtitle={() => "禁用时不可点击且透明度降低"}
              value={() => false}
              disabled={() => true}
              onChanged={() => undefined}
              scheme={scheme}
            />
            <PtiloNetworkProxyBypassTile
              store={store}
              index={2}
              count={3}
              scheme={scheme}
            />
          </View>

          <PtiloNetworkModeSection
            store={store}
            directConnect={() => true}
            scheme={scheme}
          />
          <PtiloNetworkModeOptionList
            target={() => "IMAGE"}
            selectedMode={() => "COMPATIBLE"}
            directConnect={() => true}
            onSelectMode={() => undefined}
            scheme={scheme}
          />
          <PtiloWindowChromeSettingCard
            supported={() => true}
            current={() => "fused"}
            onChanged={() => undefined}
            scheme={scheme}
          />
          <PtiloPerformanceProfileSelector
            store={store}
            autoSaver={() => false}
            scheme={scheme}
          />
          <Text style={{ color: scheme().onSurfaceVariant, fontSize: 10 }}>
            {`THEME:${themeMode()}:${isDark() ? "dark" : "light"}`}
          </Text>
        </View>
      </Scroll>
    </View>
  );
}

mount(SettingsCaptureShowcase);
