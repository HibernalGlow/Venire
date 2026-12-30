/**
 * Atomic 1:1 adapter for `PtiloDownloadAutomationSettingsSection` and
 * `describePtiloDownloadAutomationSteps`
 * (`vendor/ptilo/flutter/lib/features/downloads/ptilo_download_automation_section.dart`).
 */

import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";

export type PtiloDownloadPostActionTrigger = "on_complete" | "on_enqueue";

export interface PtiloReactionEmojiDef {
  readonly emojiId: string;
  readonly label: string;
  readonly glyph: string;
}

export const BUILTIN_AUTOMATION_EMOJIS: readonly PtiloReactionEmojiDef[] = [
  { emojiId: "heart", label: "心动", glyph: "❤️" },
  { emojiId: "fire", label: "神作", glyph: "🔥" },
  { emojiId: "star", label: "精选", glyph: "⭐" },
  { emojiId: "bookmark", label: "收藏", glyph: "🔖" },
];

export interface PtiloDownloadAutomationConfig {
  readonly maxRetries: number;
  readonly trigger: PtiloDownloadPostActionTrigger;
  readonly autoBookmark: boolean;
  readonly autoKeep: boolean;
  readonly autoReact: boolean;
  readonly autoReactEmojiIds: readonly string[];
  readonly autoWatchLater: boolean;
  readonly applyOnSaveWhileReading: boolean;
}

export const DEFAULT_DOWNLOAD_AUTOMATION_CONFIG: PtiloDownloadAutomationConfig = {
  maxRetries: 2,
  trigger: "on_complete",
  autoBookmark: false,
  autoKeep: false,
  autoReact: false,
  autoReactEmojiIds: [],
  autoWatchLater: false,
  applyOnSaveWhileReading: true,
};

export function hasAnyDownloadPostAction(cfg: PtiloDownloadAutomationConfig): boolean {
  return cfg.autoBookmark || cfg.autoKeep || cfg.autoWatchLater || (cfg.autoReact && cfg.autoReactEmojiIds.length > 0);
}

/** 1:1 port of `describePtiloDownloadAutomationSteps`. */
export function describePtiloDownloadAutomationSteps(
  cfg: PtiloDownloadAutomationConfig,
  catalog: readonly PtiloReactionEmojiDef[] = BUILTIN_AUTOMATION_EMOJIS,
  locale: "zh" | "en" = "zh",
): string[] {
  const byId = new Map<string, PtiloReactionEmojiDef>();
  for (const e of catalog) byId.set(e.emojiId, e);
  const steps: string[] = [];
  if (cfg.autoBookmark) steps.push(locale === "en" ? "Auto Bookmark" : "自动收藏作品");
  if (cfg.autoKeep) steps.push(locale === "en" ? "Auto Keep" : "自动加入留存");
  if (cfg.autoReact && cfg.autoReactEmojiIds.length > 0) {
    const glyphs = cfg.autoReactEmojiIds
      .slice(0, 4)
      .map((id) => {
        const hit = byId.get(id);
        return hit && hit.glyph.length > 0 ? hit.glyph : id;
      })
      .join(" ");
    steps.push(locale === "en" ? `Auto React (${glyphs})` : `自动添加表情 (${glyphs})`);
  }
  if (cfg.autoWatchLater) steps.push(locale === "en" ? "Auto Watch Later" : "自动加入稍后再看");
  return steps;
}

export interface PtiloDownloadAutomationSettingsSectionProps {
  readonly config: () => PtiloDownloadAutomationConfig;
  readonly isDark: () => boolean;
  readonly catalog?: readonly PtiloReactionEmojiDef[];
  readonly showHeader?: boolean;
  readonly compact?: () => boolean;
  readonly locale?: "zh" | "en";
  readonly onChange: (next: PtiloDownloadAutomationConfig) => void;
  readonly testID?: string;
}

export function PtiloDownloadAutomationSettingsSectionAdapter(
  props: PtiloDownloadAutomationSettingsSectionProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isEn = () => props.locale === "en";
  const isCompact = () => Boolean(props.compact?.());
  const catalog = () => (props.catalog && props.catalog.length > 0 ? props.catalog : BUILTIN_AUTOMATION_EMOJIS);

  const update = (patch: Partial<PtiloDownloadAutomationConfig>) => {
    props.onChange({ ...props.config(), ...patch });
  };

  const toggleAutoReact = () => {
    const cfg = props.config();
    const nextEnabled = !cfg.autoReact;
    const nextEmojis =
      nextEnabled && cfg.autoReactEmojiIds.length === 0 && catalog().length > 0
        ? [catalog()[0].emojiId]
        : cfg.autoReactEmojiIds;
    update({ autoReact: nextEnabled, autoReactEmojiIds: nextEmojis });
  };

  const toggleEmoji = (emojiId: string) => {
    const cur = props.config().autoReactEmojiIds;
    const next = cur.includes(emojiId) ? cur.filter((id) => id !== emojiId) : [...cur, emojiId];
    update({ autoReactEmojiIds: next });
  };

  const pillOption = (opts: {
    testID: string;
    label: string;
    selected: () => boolean;
    onPress: () => void;
  }) => (
    <View
      testID={opts.testID}
      role="button"
      accessibilityLabel={opts.label}
      accessibilityState={{ selected: opts.selected() }}
      onPress={opts.onPress}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: opts.selected() ? c().primaryContainer : c().surfaceContainerHigh,
        flexShrink: 1,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "700",
          color: opts.selected() ? c().onPrimaryContainer : c().onSurfaceVariant,
          flexShrink: 1,
        }}
      >
        {opts.label}
      </Text>
    </View>
  );

  const toggleChip = (opts: {
    testID: string;
    label: string;
    selected: () => boolean;
    onPress: () => void;
  }) => (
    <View
      testID={opts.testID}
      role="button"
      accessibilityLabel={opts.label}
      accessibilityState={{ selected: opts.selected() }}
      onPress={opts.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 5,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: opts.selected() ? c().primary : c().outlineVariant,
        backgroundColor: opts.selected() ? c().secondaryContainer : c().surfaceContainerLow,
        flexShrink: 1,
      }}
    >
      {opts.selected() ? (
        <DownloadGlyph name="check" size={12} color={() => c().onSecondaryContainer} />
      ) : null}
      <Text
        style={{
          fontSize: 11,
          fontWeight: opts.selected() ? "700" : "500",
          color: opts.selected() ? c().onSecondaryContainer : c().onSurface,
          flexShrink: 1,
        }}
      >
        {opts.label}
      </Text>
    </View>
  );

  const retryOptions: readonly { value: number; zh: string; en: string }[] = [
    { value: 0, zh: "关闭", en: "Off" },
    { value: 1, zh: "1 次", en: "1x" },
    { value: 2, zh: "2 次", en: "2x" },
    { value: 3, zh: "3 次", en: "3x" },
  ];

  return (
    <View
      testID={props.testID ?? "download_automation_settings_section"}
      style={{ width: "100%", minWidth: 0, flexDirection: "column", alignItems: "flex-start", rowGap: 8 }}
    >
      {props.showHeader !== false ? (
        <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
          {isEn() ? "Background Queue & Auto-Actions" : "后台下载调度与自动联动"}
        </Text>
      ) : null}
      <Text style={{ fontSize: 11, lineHeight: 16, color: c().onSurfaceVariant, flexShrink: 1 }}>
        {isEn()
          ? "Queues downloads with bounded concurrency & retries, and optionally bookmarks, keeps, or reacts with custom emojis."
          : "按并发槽位后台排队并自动重试，下载时可按需自动收藏、留存、稍后再看或添加自定义表情。"}
      </Text>

      {/* Auto-retry row */}
      <View
        style={{
          width: "100%",
          minWidth: 0,
          flexDirection: isCompact() ? "column" : "row",
          flexWrap: isCompact() ? "nowrap" : "wrap",
          alignItems: isCompact() ? "flex-start" : "center",
          columnGap: 8,
          rowGap: 6,
        }}
      >
        <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurfaceVariant, flexShrink: 1 }}>
          {isEn() ? "Auto-Retry" : "失败自动重试"}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 4, rowGap: 4 }}>
          <Each of={retryOptions} key={(opt) => String(opt.value)}>
            {(opt) =>
              pillOption({
                testID: `dl_bg_retries_${opt().value}`,
                label: isEn() ? opt().en : opt().zh,
                selected: () => Math.max(0, Math.min(3, props.config().maxRetries)) === opt().value,
                onPress: () => update({ maxRetries: opt().value }),
              })
            }
          </Each>
        </View>
      </View>

      {/* Action chips */}
      <View
        testID="download_automation_action_chips"
        style={{ width: "100%", flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}
      >
        {toggleChip({
          testID: "dl_auto_bookmark_chip",
          label: isEn() ? "Auto Bookmark" : "自动收藏",
          selected: () => props.config().autoBookmark,
          onPress: () => update({ autoBookmark: !props.config().autoBookmark }),
        })}
        {toggleChip({
          testID: "dl_auto_keep_chip",
          label: isEn() ? "Auto Keep" : "自动留存",
          selected: () => props.config().autoKeep,
          onPress: () => update({ autoKeep: !props.config().autoKeep }),
        })}
        {toggleChip({
          testID: "dl_auto_react_chip",
          label: isEn() ? "Auto Emoji" : "自动添加表情",
          selected: () => props.config().autoReact,
          onPress: toggleAutoReact,
        })}
        {toggleChip({
          testID: "dl_auto_watch_later_chip",
          label: isEn() ? "Watch Later" : "自动稍后再看",
          selected: () => props.config().autoWatchLater,
          onPress: () => update({ autoWatchLater: !props.config().autoWatchLater }),
        })}
        {toggleChip({
          testID: "dl_auto_include_swr_chip",
          label: isEn() ? "Include Auto-Save" : "含边看边存",
          selected: () => props.config().applyOnSaveWhileReading,
          onPress: () => update({ applyOnSaveWhileReading: !props.config().applyOnSaveWhileReading }),
        })}
      </View>

      {/* Post-action trigger row */}
      <If when={hasAnyDownloadPostAction(props.config()) || props.config().autoReact}>
        <View
          testID="dl_post_trigger_row"
          style={{
            width: "100%",
            minWidth: 0,
            flexDirection: isCompact() ? "column" : "row",
            flexWrap: isCompact() ? "nowrap" : "wrap",
            alignItems: isCompact() ? "flex-start" : "center",
            columnGap: 8,
            rowGap: 6,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurfaceVariant, flexShrink: 1 }}>
            {isEn() ? "Trigger" : "触发时机"}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 4, rowGap: 4 }}>
            {pillOption({
              testID: "dl_post_trigger_on_complete",
              label: isEn() ? "On Complete" : "下载完成后",
              selected: () => props.config().trigger === "on_complete",
              onPress: () => update({ trigger: "on_complete" }),
            })}
            {pillOption({
              testID: "dl_post_trigger_on_enqueue",
              label: isEn() ? "On Enqueue" : "加入队列时",
              selected: () => props.config().trigger === "on_enqueue",
              onPress: () => update({ trigger: "on_enqueue" }),
            })}
          </View>
        </View>
      </If>

      {/* Emoji multi-select picker */}
      <If when={props.config().autoReact}>
        <View
          testID="dl_auto_react_emoji_picker"
          style={{
            width: "100%",
            minWidth: 0,
            padding: 10,
            borderRadius: 14,
            backgroundColor: c().surfaceContainerLow,
            borderWidth: 1,
            borderColor: c().outlineVariant,
            rowGap: 8,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
            <Text style={{ flex: 1, minWidth: 0, flexShrink: 1, fontSize: 11, fontWeight: "700", color: c().onSurface }}>
              {isEn() ? "Select Emojis to Auto-Apply (Multi-Select)" : "选择下载后自动添加的表情（可多选）"}
            </Text>
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 999,
                flexShrink: 0,
                backgroundColor:
                  props.config().autoReactEmojiIds.length > 0
                    ? c().primaryContainer
                    : c().surfaceContainerHigh,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "700",
                  color:
                    props.config().autoReactEmojiIds.length > 0
                      ? c().onPrimaryContainer
                      : c().onSurfaceVariant,
                }}
              >
                {isEn()
                  ? `${props.config().autoReactEmojiIds.length} selected`
                  : `已选 ${props.config().autoReactEmojiIds.length}`}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            <Each of={catalog()} key={(e) => e.emojiId}>
              {(emoji) =>
                toggleChip({
                  testID: `dl_auto_emoji_${emoji().emojiId}`,
                  label: emoji().label,
                  selected: () => props.config().autoReactEmojiIds.includes(emoji().emojiId),
                  onPress: () => toggleEmoji(emoji().emojiId),
                })
              }
            </Each>
          </View>

          <If when={props.config().autoReactEmojiIds.length === 0}>
            <Text testID="dl_auto_emoji_empty_error" style={{ fontSize: 11, color: c().error, flexShrink: 1 }}>
              {isEn()
                ? "Pick at least one emoji; reacting also keeps the work automatically."
                : "请至少选择一个表情；添加表情也会自动加入留存库。"}
            </Text>
          </If>
        </View>
      </If>
    </View>
  );
}
