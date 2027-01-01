/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_bento_home.dart`.
 *
 * Asymmetric Expressive Bento Settings Home:
 * - Row 1-2: Hero mosaic (Cards + Theme + Reader)
 * - Row 3: Navigation & Bubbles + Appearance & Details
 * - Row 4: Quick Review + Card Stack Review
 * - Row 5: Pulse Hub + Gesture Commands
 * - Row 6: 3-column compact trio (Browse / AI Translate / Mute)
 * - Section: Connection, Storage & System
 * - Row 7: Network & Direct + Download Config
 * - Row 8: 3-column system trio (Multi-source Booru / Permissions / Diagnostics)
 * - Row 8.5: Fushi Media Player workbench banner
 * - Row 9: Sync & Backup + About Ptilo
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree_PtiloAppearanceBentoTile_build,
  Tree_PtiloCardsHeroBentoTile_build,
  Tree_PtiloNavigationBentoTile_build,
  Tree_PtiloReaderBentoTile_build,
  Tree_PtiloThemeBentoTile_build,
} from "./ptilo_settings_bento_visual_tiles";
import {
  Tree_PtiloGestureCommandsBentoTile_build,
  Tree_PtiloPulseHubBentoTile_build,
  Tree_PtiloQuickReviewBentoTile_build,
  Tree_PtiloStackReviewBentoTile_build,
} from "./ptilo_settings_bento_interaction_tiles";
import {
  BentoBannerTile,
  BentoRowTile,
  BentoStatusTile,
  Tree__CompactTrioTile_build,
} from "./ptilo_settings_bento_home_parts";
import type { Scope } from "../../ptiloBindings";

export {
  Tree__BadgeIcon_build,
  Tree__CompactTrioTile_build,
  Tree__MiniPill_build,
  type BadgeIconProps,
  type CompactTrioTileProps,
  type MiniPillProps,
} from "./ptilo_settings_bento_home_parts";

export interface PtiloSettingsBentoHomeProps {
  readonly scope?: Scope;
  readonly selectedSection?: string;
  readonly showSelectionHighlight?: boolean;
  readonly onSelectSection?: (sectionId: string) => void;
  readonly spacingDp?: number;
  readonly cornerDp?: number;
  readonly aspectLabel?: string;
  readonly readerModeLabel?: string;
  readonly fontSizeSp?: number;
  readonly rtl?: boolean;
  readonly bubblesOn?: boolean;
  readonly autoAdvance?: boolean;
  readonly stackEnabled?: boolean;
  readonly pulseEnabled?: boolean;
  readonly pulseAuto?: boolean;
  readonly pulseInterval?: number;
  readonly gestureBindingCount?: number;
  readonly presetName?: string;
  readonly isDark?: boolean;
  readonly blackTheme?: boolean;
  readonly directConnect?: boolean;
  readonly secureDns?: boolean;
  readonly concurrentDownloads?: number;
  readonly ugoiraFormat?: string;
  readonly activeFilterCount?: number;
  readonly mutedTagCount?: number;
  readonly enabledExternalSources?: number;
  readonly playerBackend?: "fushi" | "rossi";
}

export function Tree_PtiloSettingsBentoHome_build(
  props: PtiloSettingsBentoHomeProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const highlight = props.showSelectionHighlight ?? false;
  const isSelected = (id: string) => highlight && props.selectedSection === id;
  const select = (id: string) => () => props.onSelectSection?.(id);

  const directConnect = props.directConnect ?? true;
  const secureDns = props.secureDns ?? true;
  const concurrent = props.concurrentDownloads ?? 3;
  const ugoiraFmt = props.ugoiraFormat ?? "GIF";
  const activeFilters = props.activeFilterCount ?? 0;
  const mutedCount = props.mutedTagCount ?? 0;
  const extSources = props.enabledExternalSources ?? 0;
  const playerLabel = props.playerBackend === "rossi" ? "Rossi · MPV" : "Fushi · MPV";

  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 110, rowGap: 12 }}>
      {/* Row 1-2: Asymmetric Hero mosaic */}
      <View style={{ height: 254, flexDirection: "row", columnGap: 12 }}>
        <View style={{ flex: 106 }}>
          <Tree_PtiloCardsHeroBentoTile_build
            testID="settings-nav-cards"
            spacingDp={props.spacingDp} cornerDp={props.cornerDp} aspectLabel={props.aspectLabel}
            selected={isSelected("cards")}
            onPress={select("cards")}
          />
        </View>
        <View style={{ flex: 94, rowGap: 12 }}>
          <View style={{ flex: 1 }}>
            <Tree_PtiloThemeBentoTile_build
              presetName={props.presetName}
              isDark={props.isDark}
              blackTheme={props.blackTheme}
              testID="settings-nav-theme"
              selected={isSelected("theme")}
              onPress={select("theme")}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Tree_PtiloReaderBentoTile_build
              testID="settings-nav-reader"
              modeLabel={props.readerModeLabel} fontSizeSp={props.fontSizeSp} rtl={props.rtl}
              selected={isSelected("reader")}
              onPress={select("reader")}
            />
          </View>
        </View>
      </View>

      {/* Row 3: Navigation & Appearance */}
      <View style={{ height: 136, flexDirection: "row", columnGap: 12 }}>
        <View style={{ flex: 1 }}>
          <Tree_PtiloNavigationBentoTile_build
            testID="settings-nav-navigation"
            bubblesOn={props.bubblesOn}
            selected={isSelected("navigation")}
            onPress={select("navigation")}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Tree_PtiloAppearanceBentoTile_build
            testID="settings-nav-appearance"
            selected={isSelected("appearance")}
            onPress={select("appearance")}
          />
        </View>
      </View>

      {/* Row 4: Quick Review + Stack Review */}
      <View style={{ height: 132, flexDirection: "row", columnGap: 12 }}>
        <View style={{ flex: 112 }}>
          <Tree_PtiloQuickReviewBentoTile_build
            testID="settings-nav-quickReview"
            autoAdvance={props.autoAdvance}
            selected={isSelected("quickReview")}
            onPress={select("quickReview")}
          />
        </View>
        <View style={{ flex: 88 }}>
          <Tree_PtiloStackReviewBentoTile_build
            testID="settings-nav-stackReview"
            stackEnabled={props.stackEnabled}
            selected={isSelected("stackReview")}
            onPress={select("stackReview")}
          />
        </View>
      </View>

      {/* Row 5: Pulse Hub + Gesture Commands */}
      <View style={{ height: 118, flexDirection: "row", columnGap: 12 }}>
        <View style={{ flex: 94 }}>
          <Tree_PtiloPulseHubBentoTile_build
            testID="settings-nav-pulseHub"
            pulseEnabled={props.pulseEnabled} pulseAuto={props.pulseAuto} pulseInterval={props.pulseInterval}
            selected={isSelected("pulseHub")}
            onPress={select("pulseHub")}
          />
        </View>
        <View style={{ flex: 106 }}>
          <Tree_PtiloGestureCommandsBentoTile_build
            testID="settings-nav-gestureCommands"
            bindingCount={props.gestureBindingCount}
            selected={isSelected("gestureCommands")}
            onPress={select("gestureCommands")}
          />
        </View>
      </View>

      {/* Row 6: Compact trio */}
      <View style={{ height: 106, flexDirection: "row", columnGap: 10 }}>
        <Tree__CompactTrioTile_build
          icon="bookmark"
          title="浏览过滤"
          caption={activeFilters > 0 ? `${activeFilters} 项已开启` : "足迹 · 收藏"}
          backgroundColor={theme().colors.secondaryContainer}
          color={theme().colors.onSecondaryContainer}
          testID="settings-nav-browse"
          selected={isSelected("browse")}
          onPress={select("browse")}
        />
        <Tree__CompactTrioTile_build
          icon="translate"
          title="翻译与 AI"
          caption="标签与正文"
          backgroundColor={theme().colors.tertiaryContainer}
          color={theme().colors.onTertiaryContainer}
          testID="settings-nav-aiTranslate"
          selected={isSelected("aiTranslate")}
          onPress={select("aiTranslate")}
        />
        <Tree__CompactTrioTile_build
          icon="gavel"
          title="收藏与屏蔽"
          caption={mutedCount > 0 ? `${mutedCount} 项屏蔽` : "标签 · 画师"}
          backgroundColor={theme().colors.error}
          color={theme().colors.onError}
          testID="settings-nav-mute"
          selected={isSelected("mute")}
          onPress={select("mute")}
        />
      </View>

      {/* Section header */}
      <View style={{ paddingLeft: 8, paddingTop: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: "800", color: theme().colors.primary }}>
          连接、存储与系统
        </Text>
      </View>

      {/* Row 7: Network + Download */}
      <View style={{ height: 110, flexDirection: "row", columnGap: 12 }}>
        <BentoStatusTile
          icon="networkCheck"
          badgeBg={theme().colors.primaryContainer}
          badgeColor={theme().colors.onPrimaryContainer}
          pillText={`${directConnect ? "直连开" : "直连关"}${secureDns ? " · DoH" : ""}`}
          pillBg={directConnect ? theme().colors.primary : theme().colors.surfaceContainerHighest}
          pillColor={directConnect ? theme().colors.onPrimary : theme().colors.onSurfaceVariant}
          title="网络与直连"
          subtitle="直连与安全 DNS 策略"
          accessibilityLabel={`网络与直连，${directConnect ? "直连开" : "直连关"}${secureDns ? "，安全 DNS 已启用" : ""}`}
          testID="settings-nav-network"
          selected={isSelected("network")}
          onPress={select("network")}
        />
        <BentoStatusTile
          icon="download"
          badgeBg={theme().colors.secondaryContainer}
          badgeColor={theme().colors.onSecondaryContainer}
          pillText={`${concurrent} 线程 · ${ugoiraFmt}`}
          pillBg={theme().colors.secondaryContainer}
          pillColor={theme().colors.onSecondaryContainer}
          title="下载配置"
          subtitle="目录、命名模板与动图"
          accessibilityLabel={`下载配置，${concurrent} 线程，${ugoiraFmt}`}
          testID="settings-nav-download"
          selected={isSelected("download")}
          onPress={select("download")}
        />
      </View>

      {/* Row 8: System trio */}
      <View style={{ height: 108, flexDirection: "row", columnGap: 10 }}>
        <Tree__CompactTrioTile_build
          icon="apps"
          title="多图源与 Booru"
          caption={extSources > 0 ? `${extSources} 站点启用` : "未启用"}
          backgroundColor={theme().colors.primaryContainer}
          color={theme().colors.onPrimaryContainer}
          testID="settings-nav-booruSources"
          selected={isSelected("booruSources")}
          onPress={select("booruSources")}
        />
        <Tree__CompactTrioTile_build
          icon="shield"
          title="权限中心"
          caption="存储 · 通知"
          backgroundColor={theme().colors.secondaryContainer}
          color={theme().colors.onSecondaryContainer}
          testID="settings-nav-permissions"
          selected={isSelected("permissions")}
          onPress={select("permissions")}
        />
        <Tree__CompactTrioTile_build
          icon="bug"
          title="调试与性能"
          caption="日志 · 性能"
          backgroundColor={theme().colors.tertiaryContainer}
          color={theme().colors.onTertiaryContainer}
          testID="settings-nav-diagnostics"
          selected={isSelected("diagnostics")}
          onPress={select("diagnostics")}
        />
      </View>

      {/* Row 8.5: Fushi Media Player */}
      <BentoBannerTile
        icon="play"
        badgeBg={theme().colors.primaryContainer}
        badgeColor={theme().colors.onPrimaryContainer}
        pillText={playerLabel}
        pillBg={theme().colors.secondaryContainer}
        pillColor={theme().colors.onSecondaryContainer}
        title="Fushi 播放器"
        subtitle="流媒体直链 · 本地视频 · 独立内核测试"
        accessibilityLabel={`Fushi 播放器，${playerLabel}，流媒体直链与本地视频`}
        testID="settings-nav-fushiMedia"
        selected={isSelected("fushiMedia")}
        onPress={select("fushiMedia")}
      />

      {/* Row 9: Backup + About */}
      <View style={{ height: 78, flexDirection: "row", columnGap: 12 }}>
        <BentoRowTile
          icon="cloudSync"
          badgeBg={theme().colors.tertiaryContainer}
          badgeColor={theme().colors.onTertiaryContainer}
          title="同步与备份"
          subtitle="WebDAV · GitHub"
          accessibilityLabel="同步与备份，WebDAV 与 GitHub"
          testID="settings-nav-backup"
          selected={isSelected("backup")}
          onPress={select("backup")}
        />
        <BentoRowTile
          icon="info"
          badgeBg={theme().colors.primaryContainer}
          badgeColor={theme().colors.onPrimaryContainer}
          title="关于 Ptilo"
          subtitle="致谢与开源许可"
          accessibilityLabel="关于 Ptilo，致谢与开源许可"
          testID="settings-nav-about"
          selected={isSelected("about")}
          onPress={select("about")}
        />
      </View>
    </View>
  );
}
