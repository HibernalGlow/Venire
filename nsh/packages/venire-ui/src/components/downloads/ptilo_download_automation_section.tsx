/**
 * PtiloDownloadAutomationSettingsSection — rewritten NSH TSX component
 * Grounded in `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_automation_section.dart`.
 */

import { Each, If, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";

export type PtiloDownloadPostActionTrigger = "onComplete" | "onEnqueue";

export interface PtiloDownloadAutomationEmojiOption {
  readonly emojiId: string;
  readonly glyph: string;
  readonly label: string;
}

export interface PtiloDownloadAutomationConfigState {
  readonly backgroundMaxRetries: number;
  readonly autoBookmark: boolean;
  readonly autoKeep: boolean;
  readonly autoReact: boolean;
  readonly autoWatchLater: boolean;
  readonly applyOnSaveWhileReading: boolean;
  readonly trigger: PtiloDownloadPostActionTrigger;
  readonly autoReactEmojiIds: readonly string[];
}

export interface PtiloDownloadAutomationSectionProps {
  readonly config: () => PtiloDownloadAutomationConfigState;
  readonly emojiCatalog: readonly PtiloDownloadAutomationEmojiOption[];
  readonly showHeader?: boolean;
  readonly compact?: boolean;
  readonly locale?: "zh" | "en";
  readonly onChangeRetries: (retries: number) => void;
  readonly onToggleAutoBookmark: (next: boolean) => void;
  readonly onToggleAutoKeep: (next: boolean) => void;
  readonly onToggleAutoReact: (next: boolean) => void;
  readonly onToggleAutoWatchLater: (next: boolean) => void;
  readonly onToggleApplyOnSaveWhileReading: (next: boolean) => void;
  readonly onChangeTrigger: (trigger: PtiloDownloadPostActionTrigger) => void;
  readonly onToggleEmoji: (emojiId: string) => void;
  readonly testID?: string;
}

export function describePtiloDownloadAutomationSteps(
  cfg: PtiloDownloadAutomationConfigState,
  emojiCatalog: readonly PtiloDownloadAutomationEmojiOption[],
  locale: "zh" | "en" = "zh",
): readonly string[] {
  const isEn = locale === "en";
  const byId = new Map(emojiCatalog.map((e) => [e.emojiId, e]));
  const steps: string[] = [];
  if (cfg.autoBookmark) steps.push(isEn ? "Auto Bookmark" : "自动收藏作品");
  if (cfg.autoKeep) steps.push(isEn ? "Auto Keep" : "自动加入留存");
  if (cfg.autoReact && cfg.autoReactEmojiIds.length > 0) {
    const glyphs = cfg.autoReactEmojiIds
      .slice(0, 4)
      .map((id) => byId.get(id)?.glyph || id)
      .join(" ");
    steps.push(isEn ? `Auto React (${glyphs})` : `自动打 Emoji (${glyphs})`);
  }
  if (cfg.autoWatchLater) steps.push(isEn ? "Auto Watch Later" : "自动加入稍后再看");
  return steps;
}

function AutomationToggleChip(props: {
  readonly testID: string;
  readonly label: string;
  readonly icon: "heart" | "bookmark" | "sparkles" | "clock" | "check";
  readonly selected: () => boolean;
  readonly onPress: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="button"
      testID={props.testID}
      accessibilityLabel={props.label}
      accessibilityState={{ selected: props.selected() }}
      onPress={props.onPress}
      style={() => ({
        flexDirection: "row",
        alignItems: "center",
        columnGap: 5,
        maxWidth: "100%",
        paddingHorizontal: 11,
        paddingVertical: 7,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: props.selected() ? theme().colors.primary : theme().colors.outlineVariant,
        backgroundColor: props.selected()
          ? theme().colors.primaryContainer
          : theme().colors.surfaceContainer,
      })}
    >
      <DownloadGlyph
        name={props.icon}
        size={14}
        color={() =>
          props.selected() ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant
        }
      />
      <Text
        style={() => ({
          fontSize: 12,
          lineHeight: 16,
          flexShrink: 1,
          fontWeight: props.selected() ? "700" : "500",
          color: props.selected() ? theme().colors.onPrimaryContainer : theme().colors.onSurface,
        })}
      >
        {props.label}
      </Text>
    </View>
  );
}

/**
 * Rewritten implementation for `PtiloDownloadAutomationSettingsSection`.
 */
export function Tree_PtiloDownloadAutomationSettingsSection_build(
  props: PtiloDownloadAutomationSectionProps,
) {
  const theme = useVenireExpressiveTheme();
  const isEn = () => props.locale === "en";
  const cfg = () => props.config();
  const hasAnyPostAction = () =>
    cfg().autoBookmark || cfg().autoKeep || cfg().autoWatchLater || cfg().autoReact;
  const selectedEmojiSet = () => new Set(cfg().autoReactEmojiIds);

  const retryOptions: readonly { readonly value: number; readonly label: string }[] = [
    { value: 0, label: isEn() ? "Off" : "关闭" },
    { value: 1, label: isEn() ? "1x" : "1次" },
    { value: 2, label: isEn() ? "2x" : "2次" },
    { value: 3, label: isEn() ? "3x" : "3次" },
  ];

  const triggerOptions: readonly {
    readonly value: PtiloDownloadPostActionTrigger;
    readonly label: string;
  }[] = [
    { value: "onComplete", label: isEn() ? "On Complete" : "下载完成后" },
    { value: "onEnqueue", label: isEn() ? "On Enqueue" : "加入队列时" },
  ];

  return (
    <Card variant="filled" radius={18} containerColor="surfaceContainerLow">
      <View
        testID={props.testID ?? "download_automation_settings_section"}
        style={{ padding: 14, rowGap: 10 }}
      >
        <If when={props.showHeader !== false}>
          <Text
            style={() => ({
              fontSize: 14,
              lineHeight: 20,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().colors.onSurface,
            })}
          >
            {isEn() ? "Background Queue & Auto-Actions" : "后台下载调度与自动联动"}
          </Text>
        </If>

        <Text
          style={() => ({
            fontSize: 12,
            lineHeight: 17,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          })}
        >
          {isEn()
            ? "Queues downloads with bounded concurrency & retries, and optionally bookmarks, keeps, or reacts with custom emojis."
            : "按并发槽位后台排队并自动重试，下载时可按需自动收藏、留存、稍后再看或打上自定义 Emoji。"}
        </Text>

        {/* Auto-retry connected pill selector */}
        <View
          style={{
            flexDirection: props.compact ? "column" : "row",
            alignItems: props.compact ? "flex-start" : "center",
            columnGap: 10,
            rowGap: 6,
          }}
        >
          <Text
            style={() => ({
              fontSize: 12,
              lineHeight: 16,
              fontWeight: "600",
              flexShrink: 1,
              color: theme().colors.onSurfaceVariant,
            })}
          >
            {isEn() ? "Auto-Retry" : "失败自动重试"}
          </Text>
          <View style={{ flexDirection: "row", columnGap: 4, rowGap: 6, flexWrap: "wrap" }}>
            <Each of={retryOptions} key={(opt, idx) => `retry-${opt.value}-${idx}`}>
              {(opt) => {
                const active = () => Math.max(0, Math.min(3, cfg().backgroundMaxRetries)) === opt.value;
                return (
                  <View
                    role="button"
                    testID={`dl_bg_retries_${opt.value}`}
                    accessibilityLabel={
                      isEn() ? `Auto-retry ${opt.label}` : `失败自动重试：${opt.label}`
                    }
                    accessibilityState={{ selected: active() }}
                    onPress={() => props.onChangeRetries(opt.value)}
                    style={() => ({
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 999,
                      backgroundColor: active()
                        ? theme().colors.primary
                        : theme().colors.surfaceContainerHigh,
                    })}
                  >
                    <Text
                      style={() => ({
                        fontSize: 12,
                        lineHeight: 16,
                        flexShrink: 1,
                        fontWeight: active() ? "700" : "500",
                        color: active()
                          ? theme().colors.onPrimary
                          : theme().colors.onSurface,
                      })}
                    >
                      {opt.label}
                    </Text>
                  </View>
                );
              }}
            </Each>
          </View>
        </View>

        {/* Action toggle chips */}
        <View
          testID="download_automation_action_chips"
          style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}
        >
          <AutomationToggleChip
            testID="dl_auto_bookmark_chip"
            label={isEn() ? "Auto Bookmark" : "自动收藏"}
            icon="heart"
            selected={() => cfg().autoBookmark}
            onPress={() => props.onToggleAutoBookmark(!cfg().autoBookmark)}
          />
          <AutomationToggleChip
            testID="dl_auto_keep_chip"
            label={isEn() ? "Auto Keep" : "自动留存"}
            icon="bookmark"
            selected={() => cfg().autoKeep}
            onPress={() => props.onToggleAutoKeep(!cfg().autoKeep)}
          />
          <AutomationToggleChip
            testID="dl_auto_react_chip"
            label={isEn() ? "Auto Emoji" : "自动打 Emoji"}
            icon="sparkles"
            selected={() => cfg().autoReact}
            onPress={() => props.onToggleAutoReact(!cfg().autoReact)}
          />
          <AutomationToggleChip
            testID="dl_auto_watch_later_chip"
            label={isEn() ? "Watch Later" : "自动稍后再看"}
            icon="clock"
            selected={() => cfg().autoWatchLater}
            onPress={() => props.onToggleAutoWatchLater(!cfg().autoWatchLater)}
          />
          <AutomationToggleChip
            testID="dl_auto_include_swr_chip"
            label={isEn() ? "Include Auto-Save" : "含边看边存"}
            icon="check"
            selected={() => cfg().applyOnSaveWhileReading}
            onPress={() =>
              props.onToggleApplyOnSaveWhileReading(!cfg().applyOnSaveWhileReading)
            }
          />
        </View>

        {/* Trigger selector */}
        <If when={hasAnyPostAction()}>
          <View
            style={{
              flexDirection: props.compact ? "column" : "row",
              alignItems: props.compact ? "flex-start" : "center",
              columnGap: 10,
              rowGap: 6,
            }}
          >
            <Text
              style={() => ({
                fontSize: 12,
                lineHeight: 16,
                fontWeight: "600",
                flexShrink: 1,
                color: theme().colors.onSurfaceVariant,
              })}
            >
              {isEn() ? "Trigger" : "触发时机"}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 4, rowGap: 6 }}>
              <Each of={triggerOptions} key={(opt, idx) => `trigger-${opt.value}-${idx}`}>
                {(opt) => {
                  const active = () => cfg().trigger === opt.value;
                  return (
                    <View
                      role="button"
                      testID={`dl_post_trigger_${opt.value}`}
                      accessibilityLabel={
                        isEn() ? `Trigger timing: ${opt.label}` : `触发时机：${opt.label}`
                      }
                      accessibilityState={{ selected: active() }}
                      onPress={() => props.onChangeTrigger(opt.value)}
                      style={() => ({
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 999,
                        backgroundColor: active()
                          ? theme().colors.secondaryContainer
                          : theme().colors.surfaceContainerHigh,
                      })}
                    >
                      <Text
                        style={() => ({
                          fontSize: 12,
                          lineHeight: 16,
                          flexShrink: 1,
                          fontWeight: active() ? "700" : "500",
                          color: active()
                            ? theme().colors.onSecondaryContainer
                            : theme().colors.onSurface,
                        })}
                      >
                        {opt.label}
                      </Text>
                    </View>
                  );
                }}
              </Each>
            </View>
          </View>
        </If>

        {/* Auto-react emoji picker */}
        <If when={cfg().autoReact}>
          <View
            testID="dl_auto_react_emoji_picker"
            style={() => ({
              padding: 10,
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainer,
              borderWidth: 1,
              borderColor: theme().colors.outlineVariant,
              rowGap: 8,
            })}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                columnGap: 8,
              }}
            >
              <Text
                style={() => ({
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: "700",
                  color: theme().colors.onSurface,
                  flex: 1,
                  flexShrink: 1,
                  minWidth: 0,
                })}
              >
                {isEn()
                  ? "Select Emojis to Auto-Apply (Multi-Select)"
                  : "选择下载后自动打上的 Emoji（可多选，含自定义）"}
              </Text>
              <Badge
                inline
                label={
                  isEn()
                    ? `${selectedEmojiSet().size} selected`
                    : `已选 ${selectedEmojiSet().size}`
                }
                containerColor={
                  selectedEmojiSet().size > 0 ? "tertiaryContainer" : "surfaceContainerHigh"
                }
                contentColor={
                  selectedEmojiSet().size > 0 ? "onTertiaryContainer" : "onSurfaceVariant"
                }
              />
            </View>

            <If when={props.emojiCatalog.length === 0}>
              <Text
                style={() => ({
                  fontSize: 12,
                  lineHeight: 16,
                  flexShrink: 1,
                  color: theme().colors.onSurfaceVariant,
                })}
              >
                {isEn()
                  ? "No emojis available yet. Add emojis to your catalog first."
                  : "暂无可选 Emoji，请先在表情库中添加。"}
              </Text>
            </If>

            <If when={props.emojiCatalog.length > 0}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
                <Each of={props.emojiCatalog} key={(emoji, idx) => `${emoji.emojiId}-${idx}`}>
                  {(emoji) => {
                    const selected = () => selectedEmojiSet().has(emoji.emojiId);
                    return (
                      <View
                        role="button"
                        testID={`dl_auto_emoji_${emoji.emojiId}`}
                        accessibilityLabel={
                          isEn() ? `Emoji ${emoji.label}` : `选择 Emoji：${emoji.label}`
                        }
                        accessibilityState={{ selected: selected() }}
                        onPress={() => props.onToggleEmoji(emoji.emojiId)}
                        style={() => ({
                          flexDirection: "row",
                          alignItems: "center",
                          columnGap: 4,
                          maxWidth: "100%",
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 999,
                          borderWidth: 1,
                          borderColor: selected()
                            ? theme().colors.tertiary
                            : theme().colors.outlineVariant,
                          backgroundColor: selected()
                            ? theme().colors.tertiaryContainer
                            : theme().colors.surfaceContainerLow,
                        })}
                      >
                        <Text style={{ fontSize: 13, lineHeight: 16 }}>{emoji.glyph}</Text>
                        <Text
                          style={() => ({
                            fontSize: 12,
                            lineHeight: 16,
                            flexShrink: 1,
                            fontWeight: selected() ? "700" : "500",
                            color: selected()
                              ? theme().colors.onTertiaryContainer
                              : theme().colors.onSurface,
                          })}
                        >
                          {emoji.label}
                        </Text>
                      </View>
                    );
                  }}
                </Each>
              </View>
            </If>

            <If when={selectedEmojiSet().size === 0}>
              <Text
                style={() => ({
                  fontSize: 12,
                  lineHeight: 16,
                  flexShrink: 1,
                  color: theme().colors.error,
                })}
              >
                {isEn()
                  ? "Pick at least one emoji; reacting also keeps the work automatically."
                  : "请至少选择一个 Emoji；打上 Emoji 也会自动加入留存库。"}
              </Text>
            </If>
          </View>
        </If>
      </View>
    </Card>
  );
}
