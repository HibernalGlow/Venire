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
import { SettingsGlyph } from "./SettingsGlyph";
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
import type { Scope } from "../../ptiloBindings";

export interface MiniPillProps {
  readonly scope?: Scope;
  readonly text?: string;
  readonly backgroundColor?: string;
  readonly color?: string;
}

export function Tree__MiniPill_build(props: MiniPillProps = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        maxWidth: "100%",
        flexShrink: 1,
        backgroundColor: props.backgroundColor ?? theme().colors.primaryContainer,
      }}
    >
      <Text
        numberOfLines={1}
        style={{
          fontSize: 10,
          fontWeight: "700",
          flexShrink: 1,
          color: props.color ?? theme().colors.onPrimaryContainer,
        }}
      >
        {props.text ?? ""}
      </Text>
    </View>
  );
}

export interface BadgeIconProps {
  readonly scope?: Scope;
  readonly icon?: string;
  readonly size?: number;
  readonly backgroundColor?: string;
  readonly color?: string;
  readonly selected?: boolean;
}

export function Tree__BadgeIcon_build(props: BadgeIconProps = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const size = props.size ?? 38;
  return (
    <View
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: props.selected ? Math.round(size * 0.34) : Math.round(size * 0.44),
        backgroundColor: props.backgroundColor ?? theme().colors.primaryContainer,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <SettingsGlyph
        name={props.icon ?? "settings"}
        size={Math.round(size * 0.48)}
        color={props.color ?? theme().colors.onPrimaryContainer}
      />
    </View>
  );
}

export interface CompactTrioTileProps {
  readonly scope?: Scope;
  readonly icon?: string;
  readonly title?: string;
  readonly caption?: string;
  readonly backgroundColor?: string;
  readonly color?: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
}

export function Tree__CompactTrioTile_build(
  props: CompactTrioTileProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const selected = props.selected ?? false;
  const title = props.title ?? "";
  const caption = props.caption ?? "";
  const a11yLabel = caption ? `${title}，${caption}` : title;

  return (
    <View
      role="button"
      accessibilityLabel={a11yLabel}
      accessibilityState={{ selected }}
      onPress={props.onPress}
      style={{
        flex: 1,
        minWidth: 0,
        paddingHorizontal: 8,
        paddingVertical: 10,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme().colors.primary : theme().colors.outlineVariant,
        alignItems: "center",
        justifyContent: "center",
        rowGap: 5,
      }}
    >
      <Tree__BadgeIcon_build
        icon={props.icon}
        size={38}
        backgroundColor={props.backgroundColor}
        color={props.color}
        selected={selected}
      />
      <Text
        numberOfLines={1}
        style={{
          fontSize: 12,
          fontWeight: "800",
          flexShrink: 1,
          textAlign: "center",
          color: theme().colors.onSurface,
        }}
      >
        {title}
      </Text>
      <Text
        numberOfLines={1}
        style={{
          fontSize: 10,
          flexShrink: 1,
          textAlign: "center",
          color: theme().colors.onSurfaceVariant,
        }}
      >
        {caption}
      </Text>
    </View>
  );
}

export interface PtiloSettingsBentoHomeProps {
  readonly scope?: Scope;
  readonly selectedSection?: string;
  readonly showSelectionHighlight?: boolean;
  readonly onSelectSection?: (sectionId: string) => void;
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
    <View style={{ padding: 16, rowGap: 12 }}>
      {/* Row 1-2: Asymmetric Hero mosaic */}
      <View style={{ height: 254, flexDirection: "row", columnGap: 12 }}>
        <View style={{ flex: 106 }}>
          <Tree_PtiloCardsHeroBentoTile_build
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
              selected={isSelected("theme")}
              onPress={select("theme")}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Tree_PtiloReaderBentoTile_build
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
            selected={isSelected("navigation")}
            onPress={select("navigation")}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Tree_PtiloAppearanceBentoTile_build
            selected={isSelected("appearance")}
            onPress={select("appearance")}
          />
        </View>
      </View>

      {/* Row 4: Quick Review + Stack Review */}
      <View style={{ height: 132, flexDirection: "row", columnGap: 12 }}>
        <View style={{ flex: 112 }}>
          <Tree_PtiloQuickReviewBentoTile_build
            selected={isSelected("quickReview")}
            onPress={select("quickReview")}
          />
        </View>
        <View style={{ flex: 88 }}>
          <Tree_PtiloStackReviewBentoTile_build
            selected={isSelected("stackReview")}
            onPress={select("stackReview")}
          />
        </View>
      </View>

      {/* Row 5: Pulse Hub + Gesture Commands */}
      <View style={{ height: 118, flexDirection: "row", columnGap: 12 }}>
        <View style={{ flex: 94 }}>
          <Tree_PtiloPulseHubBentoTile_build
            selected={isSelected("pulseHub")}
            onPress={select("pulseHub")}
          />
        </View>
        <View style={{ flex: 106 }}>
          <Tree_PtiloGestureCommandsBentoTile_build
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
          selected={isSelected("browse")}
          onPress={select("browse")}
        />
        <Tree__CompactTrioTile_build
          icon="bolt"
          title="翻译与 AI"
          caption="标签与正文"
          backgroundColor={theme().colors.tertiaryContainer}
          color={theme().colors.onTertiaryContainer}
          selected={isSelected("aiTranslate")}
          onPress={select("aiTranslate")}
        />
        <Tree__CompactTrioTile_build
          icon="shield"
          title="收藏与屏蔽"
          caption={mutedCount > 0 ? `${mutedCount} 项屏蔽` : "标签 · 画师"}
          backgroundColor={theme().colors.errorContainer}
          color={theme().colors.onErrorContainer}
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
        <View
          role="button"
          accessibilityLabel={`网络与直连，${directConnect ? "直连开" : "直连关"}${secureDns ? "，安全 DNS 已启用" : ""}`}
          accessibilityState={{ selected: isSelected("network") }}
          onPress={select("network")}
          style={{
            flex: 1,
            minWidth: 0,
            padding: 14,
            borderRadius: 24,
            backgroundColor: theme().colors.surfaceContainerHigh,
            borderWidth: isSelected("network") ? 2 : 1,
            borderColor: isSelected("network") ? theme().colors.primary : theme().colors.outlineVariant,
            justifyContent: "space-between",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 6,
            }}
          >
            <Tree__BadgeIcon_build
              icon="public"
              size={36}
              backgroundColor={theme().colors.primaryContainer}
              color={theme().colors.onPrimaryContainer}
              selected={isSelected("network")}
            />
            <Tree__MiniPill_build
              text={`${directConnect ? "直连开" : "直连关"}${secureDns ? " · 安全 DNS" : ""}`}
              backgroundColor={
                directConnect ? theme().colors.primary : theme().colors.surfaceContainerHighest
              }
              color={directConnect ? theme().colors.onPrimary : theme().colors.onSurfaceVariant}
            />
          </View>
          <View style={{ minWidth: 0, rowGap: 2 }}>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 15,
                fontWeight: "800",
                flexShrink: 1,
                color: theme().colors.onSurface,
              }}
            >
              网络与直连
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 11,
                flexShrink: 1,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              直连与安全 DNS 策略
            </Text>
          </View>
        </View>

        <View
          role="button"
          accessibilityLabel={`下载配置，${concurrent} 线程，${ugoiraFmt}`}
          accessibilityState={{ selected: isSelected("download") }}
          onPress={select("download")}
          style={{
            flex: 1,
            minWidth: 0,
            padding: 14,
            borderRadius: 24,
            backgroundColor: theme().colors.surfaceContainerHigh,
            borderWidth: isSelected("download") ? 2 : 1,
            borderColor: isSelected("download") ? theme().colors.primary : theme().colors.outlineVariant,
            justifyContent: "space-between",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 6,
            }}
          >
            <Tree__BadgeIcon_build
              icon="folder"
              size={36}
              backgroundColor={theme().colors.secondaryContainer}
              color={theme().colors.onSecondaryContainer}
              selected={isSelected("download")}
            />
            <Tree__MiniPill_build
              text={`${concurrent} 线程 · ${ugoiraFmt}`}
              backgroundColor={theme().colors.secondaryContainer}
              color={theme().colors.onSecondaryContainer}
            />
          </View>
          <View style={{ minWidth: 0, rowGap: 2 }}>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 15,
                fontWeight: "800",
                flexShrink: 1,
                color: theme().colors.onSurface,
              }}
            >
              下载配置
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 11,
                flexShrink: 1,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              目录、命名模板与动图
            </Text>
          </View>
        </View>
      </View>

      {/* Row 8: System trio */}
      <View style={{ height: 108, flexDirection: "row", columnGap: 10 }}>
        <Tree__CompactTrioTile_build
          icon="hub"
          title="多图源与 Booru"
          caption={extSources > 0 ? `${extSources} 站点启用` : "未启用"}
          backgroundColor={theme().colors.primaryContainer}
          color={theme().colors.onPrimaryContainer}
          selected={isSelected("booruSources")}
          onPress={select("booruSources")}
        />
        <Tree__CompactTrioTile_build
          icon="verified_user"
          title="权限中心"
          caption="存储 · 通知"
          backgroundColor={theme().colors.secondaryContainer}
          color={theme().colors.onSecondaryContainer}
          selected={isSelected("permissions")}
          onPress={select("permissions")}
        />
        <Tree__CompactTrioTile_build
          icon="bug_report"
          title="调试与性能"
          caption="日志 · 性能"
          backgroundColor={theme().colors.tertiaryContainer}
          color={theme().colors.onTertiaryContainer}
          selected={isSelected("diagnostics")}
          onPress={select("diagnostics")}
        />
      </View>

      {/* Row 8.5: Fushi Media Player */}
      <View
        role="button"
        accessibilityLabel={`Fushi 播放器，${playerLabel}，流媒体直链与本地视频`}
        accessibilityState={{ selected: isSelected("fushiMedia") }}
        onPress={select("fushiMedia")}
        style={{
          height: 86,
          minWidth: 0,
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 24,
          backgroundColor: theme().colors.surfaceContainerHigh,
          borderWidth: isSelected("fushiMedia") ? 2 : 1,
          borderColor: isSelected("fushiMedia") ? theme().colors.primary : theme().colors.outlineVariant,
          flexDirection: "row",
          alignItems: "center",
          columnGap: 12,
        }}
      >
        <Tree__BadgeIcon_build
          icon="play_circle"
          size={40}
          backgroundColor={theme().colors.primaryContainer}
          color={theme().colors.onPrimaryContainer}
          selected={isSelected("fushiMedia")}
        />
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 14,
              fontWeight: "800",
              flexShrink: 1,
              color: theme().colors.onSurface,
            }}
          >
            Fushi 播放器
          </Text>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 11,
              flexShrink: 1,
              color: theme().colors.onSurfaceVariant,
            }}
          >
            流媒体直链 · 本地视频 · 独立内核测试
          </Text>
        </View>
        <Tree__MiniPill_build
          text={playerLabel}
          backgroundColor={theme().colors.secondaryContainer}
          color={theme().colors.onSecondaryContainer}
        />
      </View>

      {/* Row 9: Backup + About */}
      <View style={{ height: 78, flexDirection: "row", columnGap: 12 }}>
        <View
          role="button"
          accessibilityLabel="同步与备份，WebDAV 与 GitHub"
          accessibilityState={{ selected: isSelected("backup") }}
          onPress={select("backup")}
          style={{
            flex: 1,
            minWidth: 0,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 24,
            backgroundColor: theme().colors.surfaceContainerHigh,
            borderWidth: isSelected("backup") ? 2 : 1,
            borderColor: isSelected("backup") ? theme().colors.primary : theme().colors.outlineVariant,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 10,
          }}
        >
          <Tree__BadgeIcon_build
            icon="backup"
            size={36}
            backgroundColor={theme().colors.tertiaryContainer}
            color={theme().colors.onTertiaryContainer}
            selected={isSelected("backup")}
          />
          <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 14,
                fontWeight: "800",
                flexShrink: 1,
                color: theme().colors.onSurface,
              }}
            >
              同步与备份
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 11,
                flexShrink: 1,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              WebDAV · GitHub
            </Text>
          </View>
        </View>

        <View
          role="button"
          accessibilityLabel="关于 Ptilo，致谢与开源许可"
          accessibilityState={{ selected: isSelected("about") }}
          onPress={select("about")}
          style={{
            flex: 1,
            minWidth: 0,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 24,
            backgroundColor: theme().colors.surfaceContainerHigh,
            borderWidth: isSelected("about") ? 2 : 1,
            borderColor: isSelected("about") ? theme().colors.primary : theme().colors.outlineVariant,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 10,
          }}
        >
          <Tree__BadgeIcon_build
            icon="info"
            size={36}
            backgroundColor={theme().colors.primaryContainer}
            color={theme().colors.onPrimaryContainer}
            selected={isSelected("about")}
          />
          <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 14,
                fontWeight: "800",
                flexShrink: 1,
                color: theme().colors.onSurface,
              }}
            >
              关于 Ptilo
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 11,
                flexShrink: 1,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              致谢与开源许可
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
