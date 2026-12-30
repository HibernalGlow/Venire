/**
 * Secondary store-bound leaf settings components split from `PtiloSettingsBoundLeaves.tsx`:
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_window_chrome.dart`
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_performance_settings.dart`
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_sync_backup_sections.dart`
 *
 * Re-exported from `PtiloSettingsBoundLeaves.tsx` for zero caller breakage.
 */
import { signal, Text, View } from "nsh";
import { PtiloExpressiveToggleChip } from "./PtiloCardsSettingControls";
import { SettingsGlyph, type SettingsGlyphName } from "./SettingsGlyph";
import {
  PtiloSegmentedTile,
  PtiloSettingsGroupCard,
} from "./PtiloSettingsLeafSections";
import { PtiloConnectedPillGroup } from "./PtiloSettingsLeafInputs";
import type { PtiloSettingsStoreAdapter } from "./PtiloSettingsStoreAdapter";
import { SETTINGS_FONT_SANS, type SettingsScheme } from "./settings_tokens";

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
