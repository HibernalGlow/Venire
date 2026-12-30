/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_cards_setting_entries.dart`.
 *
 * Live artwork preview card and settings entry list for card styling preferences.
 */

import { Each, Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloCardsSettingEntryItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly control?: JSX.Element;
}

export interface PtiloRealArtworkPreviewCardProps {
  readonly title?: string;
  readonly author?: string;
  readonly cornerRadius?: number;
  readonly borderWidth?: number;
  readonly infoStyle?: "below" | "overlay" | "pure";
  readonly testID?: string;
}

export interface PtiloCardsSettingEntriesProps {
  readonly entries?: readonly PtiloCardsSettingEntryItem[];
  readonly testID?: string;
}

/** Real-time preview card reflecting corner radius, border stroke, and info overlay style. */
export function Tree__PtiloRealArtworkPreviewCardState_build(
  props: PtiloRealArtworkPreviewCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const radius = () => Math.max(0, Math.min(28, props.cornerRadius ?? 12));
  const borderWidth = () => Math.max(0, Math.min(4, props.borderWidth ?? 1));
  const infoStyle = () => props.infoStyle ?? "overlay";

  return (
    <View
      testID={props.testID ?? "ptilo_real_artwork_preview_card"}
      accessibilityLabel={`${props.title ?? "示例作品预览"}，${props.author ?? "Ptilo 预览"}`}
      style={{
        borderRadius: radius(),
        borderWidth: borderWidth(),
        borderColor: theme().colors.outlineVariant,
        backgroundColor: theme().colors.surfaceContainerHigh,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          height: 120,
          backgroundColor: theme().colors.surfaceContainerHighest,
          justifyContent: "flex-end",
          padding: 10,
        }}
      >
        {infoStyle() === "overlay" ? (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 10,
              backgroundColor: theme().colors.surfaceContainerLow,
            }}
          >
            <Text style={{ flexShrink: 1, fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
              {props.title ?? "示例作品预览"}
            </Text>
            <Text style={{ flexShrink: 1, fontSize: 11, color: theme().colors.onSurfaceVariant }}>
              {props.author ?? "Ptilo 预览"}
            </Text>
          </View>
        ) : null}
      </View>

      {infoStyle() === "below" ? (
        <View style={{ padding: 10, rowGap: 2 }}>
          <Text style={{ flexShrink: 1, fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
            {props.title ?? "示例作品预览"}
          </Text>
          <Text style={{ flexShrink: 1, fontSize: 11, color: theme().colors.onSurfaceVariant }}>
            {props.author ?? "Ptilo 预览"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Renders the ordered list of card customization setting entries. */
export function Tree_ptiloCardsSettingEntries(
  props: PtiloCardsSettingEntriesProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const entries = () => props.entries ?? [];

  return (
    <View testID={props.testID ?? "ptilo_cards_setting_entries"} style={{ rowGap: 8 }}>
      <Each
        items={entries()}
        key={(entry, idx) => `card_entry_${entry.id}_${idx}`}
      >
        {(entry) => (
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 10,
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainerLow,
              borderWidth: 1,
              borderColor: theme().colors.outlineVariant,
              rowGap: 6,
              minWidth: 0,
            }}
          >
            <View style={{ rowGap: 2, minWidth: 0 }}>
              <Text style={{ flexShrink: 1, fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
                {entry.title}
              </Text>
              {entry.subtitle ? (
                <Text style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onSurfaceVariant }}>
                  {entry.subtitle}
                </Text>
              ) : null}
            </View>
            {entry.control ?? null}
          </View>
        )}
      </Each>
    </View>
  );
}
