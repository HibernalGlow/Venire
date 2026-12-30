/**
 * Store-bound leaf settings components porting:
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_network_proxy_bypass_tile.dart`
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_network_mode_settings.dart`
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_window_chrome.dart`
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_performance_settings.dart`
 *
 * All persistence goes through `PtiloSettingsStoreAdapter` (`settings.get` / `settings.set`),
 * matching exact Dart defaults, legacy key fallbacks, disabled/unavailable guards,
 * and single-callback semantics.
 */
import { signal, Text, View } from "nsh";
import { PtiloExpressiveToggleChip } from "./PtiloCardsSettingControls";
import { SettingsGlyph, type SettingsGlyphName } from "./SettingsGlyph";
import {
  PtiloSegmentedTile,
  PtiloSettingsGroupCard,
} from "./PtiloSettingsLeafSections";
import {
  PtiloConnectedPillGroup,
  PtiloSegmentedSwitchTile,
} from "./PtiloSettingsLeafInputs";
import type { PtiloSettingsStoreAdapter } from "./PtiloSettingsStoreAdapter";
import { SETTINGS_FONT_SANS, type SettingsScheme } from "./settings_tokens";

// ── 1. PtiloNetworkProxyBypassTile (ptilo_network_proxy_bypass_tile.dart) ──

export const PTILO_BYPASS_SYSTEM_PROXY_KEY = "network.bypassSystemProxy";
export const PTILO_BYPASS_SYSTEM_PROXY_LEGACY_KEY = "network.bypass_system_proxy";

/** Port of `PtiloNetworkProxyBypassTile._value` (defaults to `true`). */
export function readBypassSystemProxy(store: PtiloSettingsStoreAdapter): boolean {
  return store.hasKey(PTILO_BYPASS_SYSTEM_PROXY_KEY)
    ? store.boolValue(PTILO_BYPASS_SYSTEM_PROXY_KEY, true)
    : store.boolValue(PTILO_BYPASS_SYSTEM_PROXY_LEGACY_KEY, true);
}

export interface PtiloNetworkProxyBypassTileProps {
  readonly testID?: string;
  readonly store: PtiloSettingsStoreAdapter;
  readonly index: number;
  readonly count: number;
  readonly title?: () => string;
  readonly subtitle?: () => string;
  readonly disabled?: () => boolean;
  readonly onPersisted?: (next: boolean, ok: boolean) => void;
  readonly scheme: () => SettingsScheme;
}

export function PtiloNetworkProxyBypassTile(props: PtiloNetworkProxyBypassTileProps) {
  function value(): boolean {
    return readBypassSystemProxy(props.store);
  }
  function handleChanged(next: boolean): void {
    if (props.disabled?.()) return;
    void props.store.setValue(PTILO_BYPASS_SYSTEM_PROXY_KEY, next).then((ok) => {
      props.onPersisted?.(next, ok);
    });
  }

  return (
    <PtiloSegmentedSwitchTile
      testID={props.testID ?? "net_bypass_system_proxy"}
      index={props.index}
      count={props.count}
      icon={() => "split"}
      title={() => props.title?.() ?? "直连绕过系统代理"}
      subtitle={() =>
        props.subtitle?.() ?? "直连请求自动忽略系统代理环境变量，避免回环冲突"
      }
      value={value}
      disabled={props.disabled}
      onChanged={handleChanged}
      scheme={props.scheme}
    />
  );
}

// ── 2. PtiloNetworkModeSettings (ptilo_network_mode_settings.dart) ─────────

export type PtiloNetworkTarget = "APP_API" | "OAUTH" | "WEB" | "IMAGE";
export type PtiloNetworkMode = "AUTO" | "ENHANCED" | "QUIC" | "COMPATIBLE" | "STANDARD";

export const PTILO_NETWORK_TARGETS: readonly {
  readonly code: PtiloNetworkTarget;
  readonly policyKey: string;
  readonly icon: SettingsGlyphName;
  readonly displayName: string;
  readonly purpose: string;
}[] = [
  {
    code: "APP_API",
    policyKey: "appApi",
    icon: "viewDay",
    displayName: "App API",
    purpose: "用于推荐、搜索、详情、收藏等主接口请求",
  },
  {
    code: "OAUTH",
    policyKey: "oauth",
    icon: "lock",
    displayName: "OAuth",
    purpose: "用于登录与刷新令牌认证请求",
  },
  {
    code: "WEB",
    policyKey: "web",
    icon: "public",
    displayName: "Web",
    purpose: "用于网页补充信息与扩展站点请求",
  },
  {
    code: "IMAGE",
    policyKey: "image",
    icon: "gridView",
    displayName: "图片加载",
    purpose: "用于插画缩略图与原图拉取",
  },
];

export const PTILO_NETWORK_MODES: readonly PtiloNetworkMode[] = [
  "AUTO",
  "ENHANCED",
  "QUIC",
  "COMPATIBLE",
  "STANDARD",
];

/** Exact port of `PtiloNetworkMode.fromCode` (`ptilo_network_mode_settings.dart:68-78`). */
export function parsePtiloNetworkMode(raw: string): PtiloNetworkMode {
  const normalized = raw.trim().toUpperCase();
  for (const mode of PTILO_NETWORK_MODES) {
    if (mode === normalized) return mode;
  }
  if (normalized === "PIPIXIV_ECH") return "ENHANCED";
  if (normalized === "SHAFT_QUIC") return "QUIC";
  if (normalized === "COMPAT_DIRECT") return "COMPATIBLE";
  return "AUTO";
}

export function networkModeDisplayName(mode: PtiloNetworkMode): string {
  switch (mode) {
    case "AUTO":
      return "自动选择";
    case "ENHANCED":
      return "增强直连 (ECH)";
    case "QUIC":
      return "QUIC 直连";
    case "COMPATIBLE":
      return "兼容直连 (SNI)";
    case "STANDARD":
      return "标准 HTTPS";
  }
}

export function networkModeSummary(mode: PtiloNetworkMode, directConnect: boolean): string {
  switch (mode) {
    case "AUTO":
      return directConnect
        ? "已开启直连，将按请求自动选择可用传输方式"
        : "直连已关闭，当前使用标准 HTTPS";
    case "ENHANCED":
      return "优先使用 ECH 加密客户端握手";
    case "QUIC":
      return "使用 HTTP/3 QUIC 通道降低握手延迟";
    case "COMPATIBLE":
      return "使用兼容 SNI 绕过直连方案";
    case "STANDARD":
      return "走系统标准 HTTPS 连接";
  }
}

/** Exact port of `PtiloNetworkMode.unavailableReason` (`ptilo_network_mode_settings.dart:91-101`). */
export function networkModeUnavailableReason(
  mode: PtiloNetworkMode,
  target: PtiloNetworkTarget,
): string | null {
  if (mode === "ENHANCED" && target === "IMAGE") {
    return "该请求类型暂不支持 ECH";
  }
  if (mode === "QUIC" && target === "IMAGE") {
    return "图片请求暂不支持 QUIC";
  }
  return null;
}

export function resolveTargetNetworkMode(
  store: PtiloSettingsStoreAdapter,
  target: PtiloNetworkTarget,
): PtiloNetworkMode {
  const meta = PTILO_NETWORK_TARGETS.find((item) => item.code === target);
  if (!meta) return "AUTO";
  const canonical = store.stringValue(`network.${meta.policyKey}Mode`, "");
  if (canonical.length > 0) return parsePtiloNetworkMode(canonical);
  const legacy = store.stringValue(`network.pixivNetworkPolicy.${meta.policyKey}`, "");
  if (legacy.length > 0) return parsePtiloNetworkMode(legacy);
  return "AUTO";
}

export interface PtiloNetworkModeOptionListProps {
  readonly testID?: string;
  readonly target: () => PtiloNetworkTarget;
  readonly selectedMode: () => PtiloNetworkMode;
  readonly directConnect: () => boolean;
  readonly disabled?: () => boolean;
  readonly onSelectMode: (mode: PtiloNetworkMode) => void;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of the radio option list in `PtiloNetworkModeSection._showTransportPicker`
 * (`ptilo_network_mode_settings.dart:188-252`).
 * Enforces disabled state (`opacity: 0.5`, blocked callback) when `unavailableReason != null`.
 */
export function PtiloNetworkModeOptionList(props: PtiloNetworkModeOptionListProps) {
  return (
    <View testID={props.testID} style={{ flexDirection: "column", alignItems: "stretch" }}>
      {PTILO_NETWORK_MODES.map((mode, i) => {
        const unavailable = () => networkModeUnavailableReason(mode, props.target());
        const enabled = () => !(props.disabled?.() ?? false) && unavailable() === null;
        const isSelected = () => props.selectedMode() === mode;
        const summaryText = () => {
          const base = networkModeSummary(mode, props.directConnect());
          const reason = unavailable();
          return reason ? `${base}\n${reason}` : base;
        };

        return (
          <PtiloSegmentedTile
            testID={`net_mode_${props.target()}_${mode}`}
            index={i}
            count={PTILO_NETWORK_MODES.length}
            disabled={() => !enabled()}
            onTap={() => {
              if (!enabled()) return;
              props.onSelectMode(mode);
            }}
            semanticLabel={() => {
              const reason = unavailable();
              const base = networkModeDisplayName(mode);
              return reason ? `${base}，${reason}` : base;
            }}
            accessibilityState={() => ({
              checked: isSelected(),
              selected: isSelected(),
              disabled: !enabled(),
            })}
            scheme={props.scheme}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ flex: 1, flexShrink: 1, minWidth: 0, flexDirection: "column", alignItems: "flex-start" }}>
                <Text
                  style={{
                    fontFamily: SETTINGS_FONT_SANS,
                    fontSize: 13.5,
                    lineHeight: 19,
                    fontWeight: "600",
                    color: props.scheme().onSurface,
                    flexShrink: 1,
                  }}
                >
                  {networkModeDisplayName(mode)}
                </Text>
                <View style={{ height: 2 }} />
                <Text
                  style={{
                    fontFamily: SETTINGS_FONT_SANS,
                    fontSize: 11.5,
                    lineHeight: 16,
                    color: unavailable() !== null
                      ? props.scheme().error
                      : props.scheme().onSurfaceVariant,
                    flexShrink: 1,
                  }}
                >
                  {summaryText()}
                </Text>
              </View>
              <View style={{ width: 12, flexShrink: 0 }} />
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 999,
                  borderWidth: 2,
                  borderColor: isSelected()
                    ? props.scheme().primary
                    : props.scheme().outline,
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <If when={isSelected()}>
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      backgroundColor: props.scheme().primary,
                    }}
                  />
                </If>
              </View>
            </View>
          </PtiloSegmentedTile>
        );
      })}
    </View>
  );
}

export interface PtiloNetworkModeSectionProps {
  readonly testID?: string;
  readonly store: PtiloSettingsStoreAdapter;
  readonly directConnect: () => boolean;
  readonly onSelectTarget?: (target: PtiloNetworkTarget) => void;
  readonly scheme: () => SettingsScheme;
}

/** Port of `PtiloNetworkModeSection` (`ptilo_network_mode_settings.dart:255-363`). */
export function PtiloNetworkModeSection(props: PtiloNetworkModeSectionProps) {
  return (
    <View testID={props.testID} style={{ flexDirection: "column", alignItems: "stretch" }}>
      <View
        style={{
          backgroundColor: props.scheme().primaryContainer,
          borderRadius: 28,
          padding: 16,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 16,
            backgroundColor: props.scheme().primary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <SettingsGlyph
            name={() => "bolt"}
            size={22}
            color={() => props.scheme().onPrimary}
          />
        </View>
        <View style={{ width: 12, flexShrink: 0 }} />
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0, flexDirection: "column", alignItems: "flex-start" }}>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 16,
              lineHeight: 22,
              fontWeight: "600",
              color: props.scheme().onPrimaryContainer,
              flexShrink: 1,
            }}
          >
            连接方式
          </Text>
          <View style={{ height: 4 }} />
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 12.5,
              lineHeight: 17,
              color: props.scheme().onPrimaryContainer,
              flexShrink: 1,
            }}
          >
            点选请求类型，切换 PiPixiv 的 ECH 或 Shaft 的 QUIC。
          </Text>
        </View>
      </View>
      <View style={{ height: 8 }} />
      {PTILO_NETWORK_TARGETS.map((target, i) => (
        <PtiloSegmentedTile
          testID={`net_target_${target.code}`}
          index={i}
          count={PTILO_NETWORK_TARGETS.length}
          onTap={() => props.onSelectTarget?.(target.code)}
          semanticLabel={() =>
            `${target.displayName}，当前：${networkModeDisplayName(resolveTargetNetworkMode(props.store, target.code))}`
          }
          scheme={props.scheme}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <SettingsGlyph
              name={() => target.icon}
              size={22}
              color={() => props.scheme().onSurfaceVariant}
            />
            <View style={{ width: 16, flexShrink: 0 }} />
            <View style={{ flex: 1, flexShrink: 1, minWidth: 0, flexDirection: "column", alignItems: "flex-start" }}>
              <Text
                style={{
                  fontFamily: SETTINGS_FONT_SANS,
                  fontSize: 14,
                  lineHeight: 19,
                  fontWeight: "600",
                  color: props.scheme().onSurface,
                  flexShrink: 1,
                }}
              >
                {target.displayName}
              </Text>
              <View style={{ height: 2 }} />
              <Text
                style={{
                  fontFamily: SETTINGS_FONT_SANS,
                  fontSize: 12,
                  lineHeight: 16,
                  color: props.scheme().primary,
                  flexShrink: 1,
                }}
              >
                {networkModeDisplayName(resolveTargetNetworkMode(props.store, target.code))}
              </Text>
            </View>
            <SettingsGlyph
              name={() => "chevronForward"}
              size={18}
              color={() => props.scheme().onSurfaceVariant}
            />
          </View>
        </PtiloSegmentedTile>
      ))}
    </View>
  );
}

// ── 3. PtiloWindowChromeSettingCard (ptilo_settings_window_chrome.dart) ───

export type VenireTitleBarStyle = "native" | "transparent" | "fused";

const TITLE_BAR_OPTIONS: readonly {
  readonly style: VenireTitleBarStyle;
  readonly icon: SettingsGlyphName;
  readonly title: string;
  readonly subtitle: string;
}[] = [
  {
    style: "native",
    icon: "cropPortrait",
    title: "原生标题栏",
    subtitle: "系统默认：占一行、有底色，内容从栏下方开始",
  },
  {
    style: "transparent",
    icon: "gradient",
    title: "透明标题栏",
    subtitle: "不画底色，内容背景透上来，栏仍占一行",
  },
  {
    style: "fused",
    icon: "viewAgenda",
    title: "内嵌标题栏",
    subtitle: "内容顶到窗口最上方，红绿灯浮在内容之上",
  },
];

export interface PtiloWindowChromeSettingCardProps {
  readonly testID?: string;
  readonly supported: () => boolean;
  readonly current: () => VenireTitleBarStyle;
  readonly disabled?: () => boolean;
  readonly onChanged: (style: VenireTitleBarStyle) => void;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `buildPtiloWindowChromeSettings` (`ptilo_settings_window_chrome.dart:15-124`).
 * Renders nothing when `supported()` is `false` (mobile/web parity).
 */
export function PtiloWindowChromeSettingCard(props: PtiloWindowChromeSettingCardProps) {
  return (
    <If when={props.supported()}>
      <PtiloSettingsGroupCard
        testID={props.testID ?? "ptilo_settings_window_chrome_card"}
        title={() => "桌面窗口标题栏"}
        subtitle={() => "控制 macOS / Windows / Linux 窗口顶部那条栏的画法"}
        scheme={props.scheme}
      >
        <View style={{ flexDirection: "column", alignItems: "stretch" }}>
          {TITLE_BAR_OPTIONS.map((item, i) => {
            const isSelected = () => props.current() === item.style;
            return (
              <PtiloSegmentedTile
                testID={`ptilo_settings_title_bar_${item.style}`}
                index={i}
                count={TITLE_BAR_OPTIONS.length}
                disabled={props.disabled}
                onTap={() => props.onChanged(item.style)}
                semanticLabel={() => item.title}
                accessibilityState={() => ({
                  selected: isSelected(),
                  disabled: props.disabled?.() ?? false,
                })}
                scheme={props.scheme}
              >
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <SettingsGlyph
                    name={() => item.icon}
                    size={20}
                    color={() =>
                      isSelected()
                        ? props.scheme().primary
                        : props.scheme().onSurfaceVariant
                    }
                  />
                  <View style={{ width: 14, flexShrink: 0 }} />
                  <View style={{ flex: 1, flexShrink: 1, minWidth: 0, flexDirection: "column", alignItems: "flex-start" }}>
                    <Text
                      style={{
                        fontFamily: SETTINGS_FONT_SANS,
                        fontSize: 13.5,
                        lineHeight: 19,
                        fontWeight: "700",
                        color: props.scheme().onSurface,
                        flexShrink: 1,
                      }}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={{
                        fontFamily: SETTINGS_FONT_SANS,
                        fontSize: 12,
                        lineHeight: 16,
                        color: props.scheme().onSurfaceVariant,
                        flexShrink: 1,
                      }}
                    >
                      {item.subtitle}
                    </Text>
                  </View>
                  <If when={isSelected()}>
                    <SettingsGlyph
                      name={() => "checkCircle"}
                      size={20}
                      color={() => props.scheme().primary}
                    />
                  </If>
                </View>
              </PtiloSegmentedTile>
            );
          })}
        </View>
      </PtiloSettingsGroupCard>
    </If>
  );
}

// ── 4. PtiloPerformanceProfileSelector (ptilo_performance_settings.dart) ───

export type PtiloPerformanceProfile = "smooth" | "efficient";

export const PTILO_PERFORMANCE_SETTING_KEY = "ptiloExtensions.venirePerformanceFps";

export function performanceProfileTargetHz(profile: PtiloPerformanceProfile): number {
  return profile === "efficient" ? 60 : 120;
}

/** Exact port of `PtiloPerformanceProfile.read` (`ptilo_performance.dart:20-21`). */
export function readPtiloPerformanceProfile(
  store: PtiloSettingsStoreAdapter,
): PtiloPerformanceProfile {
  return store.intValue(PTILO_PERFORMANCE_SETTING_KEY, 120) === 60
    ? "efficient"
    : "smooth";
}

export interface PtiloPerformanceProfileSelectorProps {
  readonly testID?: string;
  readonly store: PtiloSettingsStoreAdapter;
  readonly autoSaver?: () => boolean;
  readonly onSaved?: (profile: PtiloPerformanceProfile, ok: boolean) => void;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloPerformanceSettings` enum control & non-optimistic save state
 * (`ptilo_performance_settings.dart:25-144`).
 * Disables both options while `_saving` is true to prevent concurrent writes,
 * and shows error text when backend persistence fails.
 */
export function PtiloPerformanceProfileSelector(
  props: PtiloPerformanceProfileSelectorProps,
) {
  const saving = signal(false);
  const saveFailed = signal(false);

  function selected(): PtiloPerformanceProfile {
    return readPtiloPerformanceProfile(props.store);
  }

  async function save(profile: PtiloPerformanceProfile): Promise<void> {
    if (saving()) return;
    saving.set(true);
    saveFailed.set(false);
    const ok = await props.store.setValues(
      { [PTILO_PERFORMANCE_SETTING_KEY]: performanceProfileTargetHz(profile) },
      { optimistic: false },
    );
    saving.set(false);
    saveFailed.set(!ok);
    props.onSaved?.(profile, ok);
  }

  return (
    <PtiloSettingsGroupCard
      testID={props.testID ?? "ptilo_performance_card"}
      title={() => "性能与帧率策略"}
      subtitle={() => "切换高刷流畅 (120 Hz) 或省电高效 (60 Hz) 模式"}
      scheme={props.scheme}
    >
      <View style={{ flexDirection: "column", alignItems: "stretch", rowGap: 8 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 4 }}>
          <SettingsGlyph
            name={() => (selected() === "smooth" ? "motionPhotos" : "eco")}
            size={20}
            color={() => props.scheme().primary}
          />
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 18,
              lineHeight: 24,
              fontWeight: "700",
              color: props.scheme().onSurface,
              flexShrink: 0,
            }}
          >
            {`${performanceProfileTargetHz(selected())} Hz`}
          </Text>
          <If when={selected() === "smooth" && Boolean(props.autoSaver?.())}>
            <Text
              style={{
                fontFamily: SETTINGS_FONT_SANS,
                fontSize: 11.5,
                color: props.scheme().onSurfaceVariant,
                flexShrink: 1,
              }}
            >
              省电模式已自动降频
            </Text>
          </If>
          <If when={saving()}>
            <Text
              style={{
                fontFamily: SETTINGS_FONT_SANS,
                fontSize: 11.5,
                color: props.scheme().onSurfaceVariant,
                flexShrink: 1,
              }}
            >
              正在保存配置…
            </Text>
          </If>
        </View>
        <PtiloConnectedPillGroup<PtiloPerformanceProfile>
          testID="ptilo_performance_profile"
          keyPrefix="ptilo_performance_profile"
          expand={true}
          disabled={saving}
          selectedValue={selected}
          options={() => [
            { value: "smooth", label: "流畅 120 Hz" },
            { value: "efficient", label: "省电 60 Hz" },
          ]}
          onSelected={(profile) => void save(profile)}
          scheme={props.scheme}
        />
        <If when={saveFailed()}>
          <Text
            testID="ptilo_performance_save_failed"
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 12,
              color: props.scheme().error,
              flexShrink: 1,
            }}
          >
            保存性能配置失败，请重试
          </Text>
        </If>
      </View>
    </PtiloSettingsGroupCard>
  );
}

// ── 5. PtiloSyncDomainChipsWrap (ptilo_sync_backup_sections.dart) ─────────

export interface PtiloSyncDomainChipsWrapProps {
  readonly testID?: string;
  readonly includeSettings: () => boolean;
  readonly includeSearchPresets: () => boolean;
  readonly includeHistory: () => boolean;
  readonly includeWatchLater: () => boolean;
  readonly includeMutes: () => boolean;
  readonly includeCollections: () => boolean;
  readonly includeTagDictionary: () => boolean;
  readonly includeEmojiReactions?: () => boolean;
  readonly disabled?: () => boolean;
  readonly onSettingsChanged: (next: boolean) => void;
  readonly onSearchPresetsChanged: (next: boolean) => void;
  readonly onHistoryChanged: (next: boolean) => void;
  readonly onWatchLaterChanged: (next: boolean) => void;
  readonly onMutesChanged: (next: boolean) => void;
  readonly onCollectionsChanged: (next: boolean) => void;
  readonly onTagDictionaryChanged: (next: boolean) => void;
  readonly onEmojiReactionsChanged?: ((next: boolean) => void) | null;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloSyncDomainChipsWrap` (`ptilo_sync_backup_sections.dart:451-539`).
 * Default `includeEmojiReactions = true`; 8th chip only renders when
 * `onEmojiReactionsChanged != null`.
 */
export function PtiloSyncDomainChipsWrap(props: PtiloSyncDomainChipsWrapProps) {
  function emojiValue(): boolean {
    return props.includeEmojiReactions?.() ?? true;
  }

  return (
    <View
      testID={props.testID}
      style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}
    >
      <PtiloExpressiveToggleChip
        testID="sync_include_settings_switch"
        label={() => "设置"}
        selected={props.includeSettings}
        disabled={props.disabled}
        onTap={() => props.onSettingsChanged(!props.includeSettings())}
        scheme={props.scheme}
      />
      <PtiloExpressiveToggleChip
        testID="sync_include_search_presets_switch"
        label={() => "搜索预设"}
        selected={props.includeSearchPresets}
        disabled={props.disabled}
        onTap={() => props.onSearchPresetsChanged(!props.includeSearchPresets())}
        scheme={props.scheme}
      />
      <PtiloExpressiveToggleChip
        testID="sync_include_history_switch"
        label={() => "浏览足迹"}
        selected={props.includeHistory}
        disabled={props.disabled}
        onTap={() => props.onHistoryChanged(!props.includeHistory())}
        scheme={props.scheme}
      />
      <PtiloExpressiveToggleChip
        testID="sync_include_watch_later_switch"
        label={() => "稍后再看"}
        selected={props.includeWatchLater}
        disabled={props.disabled}
        onTap={() => props.onWatchLaterChanged(!props.includeWatchLater())}
        scheme={props.scheme}
      />
      <PtiloExpressiveToggleChip
        testID="sync_include_mutes_switch"
        label={() => "收藏与屏蔽"}
        selected={props.includeMutes}
        disabled={props.disabled}
        onTap={() => props.onMutesChanged(!props.includeMutes())}
        scheme={props.scheme}
      />
      <PtiloExpressiveToggleChip
        testID="sync_include_collections_switch"
        label={() => "收藏库"}
        selected={props.includeCollections}
        disabled={props.disabled}
        onTap={() => props.onCollectionsChanged(!props.includeCollections())}
        scheme={props.scheme}
      />
      <PtiloExpressiveToggleChip
        testID="sync_include_tag_dictionary_switch"
        label={() => "标签词典"}
        selected={props.includeTagDictionary}
        disabled={props.disabled}
        onTap={() => props.onTagDictionaryChanged(!props.includeTagDictionary())}
        scheme={props.scheme}
      />
      <If when={props.onEmojiReactionsChanged != null}>
        <PtiloExpressiveToggleChip
          testID="sync_include_emoji_reactions_switch"
          label={() => "表情评价"}
          selected={emojiValue}
          disabled={props.disabled}
          onTap={() => props.onEmojiReactionsChanged?.(!emojiValue())}
          scheme={props.scheme}
        />
      </If>
    </View>
  );
}
