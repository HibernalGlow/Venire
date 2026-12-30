/**
 * Atomic 1:1 adapter for `PtiloSaveWhileReadingSettingsSection`
 * (`vendor/ptilo/flutter/lib/features/downloads/ptilo_save_while_reading.dart`).
 */

import { Each, Text, View } from "nsh";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  getDownloadScheme,
  K_PTILO_SAVE_WHILE_READING_SITES,
  normalizePtiloSaveWhileReadingSiteId,
  ptiloSaveWhileReadingSitesFor,
} from "./ptilo_download_models";

export interface PtiloSaveWhileReadingSettingsSectionProps {
  readonly isDark: () => boolean;
  readonly enabledSiteIds: () => ReadonlySet<string> | readonly string[];
  readonly extraSiteIds?: readonly string[];
  readonly locale?: "zh" | "en";
  readonly onToggle: (sourceId: string, enabled: boolean) => void;
  readonly testID?: string;
}

export function PtiloSaveWhileReadingSettingsSectionAdapter(
  props: PtiloSaveWhileReadingSettingsSectionProps,
) {
  const scheme = () => getDownloadScheme(props.isDark());
  const isEn = () => props.locale === "en";

  const sites = () =>
    ptiloSaveWhileReadingSitesFor([
      ...K_PTILO_SAVE_WHILE_READING_SITES.map((s) => s.id),
      ...(props.extraSiteIds ?? []),
    ]);

  const isEnabled = (siteId: string) => {
    const normalized = normalizePtiloSaveWhileReadingSiteId(siteId);
    const raw = props.enabledSiteIds();
    if (raw instanceof Set) return raw.has(normalized);
    return (raw as readonly string[]).some(
      (id) => normalizePtiloSaveWhileReadingSiteId(id) === normalized,
    );
  };

  return (
    <View
      testID={props.testID ?? "download_save_while_reading_sites"}
      style={{ flexDirection: "column", alignItems: "flex-start" }}
    >
      <Text
        style={{
          fontSize: 13,
          lineHeight: 18,
          fontWeight: "800",
          flexShrink: 1,
          color: scheme().onSurface,
        }}
      >
        {isEn()
          ? "Save While Reading (Auto-Save on Reader)"
          : "边看边存（发送到阅读器时自动保存）"}
      </Text>
      <View style={{ height: 4 }} />
      <Text
        style={{
          fontSize: 11,
          lineHeight: 16,
          flexShrink: 1,
          color: scheme().onSurfaceVariant,
        }}
      >
        {isEn()
          ? "Opens local downloaded files first; uncached works view immediately and enqueue to Download Center with auto-resume."
          : "已下载的作品优先直读本地文件；未下载的直接打开阅读并后台自动加入下载中心，中断后自动续传。"}
      </Text>
      <View style={{ height: 8 }} />
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          columnGap: 6,
          rowGap: 6,
        }}
      >
        <Each of={sites()} key={(site) => site.id}>
          {(site) => {
            const selected = () => isEnabled(site().id);
            return (
              <View
                testID={`dl_save_while_reading_${site().id}`}
                role="button"
                accessibilityLabel={
                  isEn()
                    ? `Toggle Save While Reading for ${site().labelEn}`
                    : `切换 ${site().labelZh} 边看边存`
                }
                accessibilityState={{ selected: selected() }}
                onPress={() => props.onToggle(site().id, !selected())}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 5,
                  maxWidth: "100%",
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: selected()
                    ? scheme().primary
                    : scheme().outlineVariant,
                  backgroundColor: selected()
                    ? scheme().secondaryContainer
                    : scheme().surfaceContainerLow,
                }}
              >
                {selected() ? (
                  <DownloadGlyph
                    name="check"
                    size={13}
                    color={() => scheme().onSecondaryContainer}
                  />
                ) : null}
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 16,
                    flexShrink: 1,
                    fontWeight: selected() ? "700" : "500",
                    color: selected()
                      ? scheme().onSecondaryContainer
                      : scheme().onSurface,
                  }}
                >
                  {isEn() ? site().labelEn : site().labelZh}
                </Text>
              </View>
            );
          }}
        </Each>
      </View>
    </View>
  );
}
