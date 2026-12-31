import { useDownloadScheme } from "./downloadTheme";
/**
 * Atomic 1:1 adapter for `PtiloSaveWhileReadingSettingsSection`
 * (`vendor/ptilo/flutter/lib/features/downloads/ptilo_save_while_reading.dart`).
 */

import { Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { DownloadGlyph } from "./DownloadGlyph";
import {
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
  const scheme = useDownloadScheme();
  const localeOpt = () =>
    props.locale === "en" ? "en" : props.locale === "zh" ? "zh-CN" : undefined;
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
        {tr("ingest.dl_swr_title", { locale: localeOpt() })}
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
        {tr("ingest.dl_swr_desc", { locale: localeOpt() })}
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
        {sites().map((site) => {
          const selected = () => isEnabled(site.id);
          return (
            <View
              testID={`dl_save_while_reading_${site.id}`}
              role="button"
              accessibilityLabel={tr("ingest.dl_swr_toggle_a11y", {
                site: isEn() ? site.labelEn : site.labelZh,
                locale: localeOpt(),
              })}
              accessibilityState={{ selected: selected() }}
              onPress={() => props.onToggle(site.id, !selected())}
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
                {isEn() ? site.labelEn : site.labelZh}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
