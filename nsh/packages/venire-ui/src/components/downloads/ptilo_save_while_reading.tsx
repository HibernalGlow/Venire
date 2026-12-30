/**
 * PtiloSaveWhileReadingSettingsSection — rewritten NSH TSX component
 * Grounded in `vendor/ptilo/flutter/lib/features/downloads/ptilo_save_while_reading.dart`.
 */

import { Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  K_PTILO_SAVE_WHILE_READING_SITES,
  ptiloSaveWhileReadingSitesFor,
} from "./ptilo_download_models";

export interface PtiloSaveWhileReadingSiteOption {
  readonly id: string;
  readonly labelZh: string;
  readonly labelEn: string;
}

export interface PtiloSaveWhileReadingProps {
  readonly enabledSiteIds: () => ReadonlySet<string> | readonly string[];
  readonly extraSiteIds?: readonly string[];
  readonly locale?: "zh" | "en";
  readonly onToggle: (sourceId: string, enabled: boolean) => void;
  readonly testID?: string;
}

function isSiteEnabled(
  raw: ReadonlySet<string> | readonly string[],
  siteId: string,
): boolean {
  const key = siteId.trim().toLowerCase();
  if (raw instanceof Set) return raw.has(key);
  return (raw as readonly string[]).some((item) => item.trim().toLowerCase() === key);
}

/**
 * Rewritten implementation for `PtiloSaveWhileReadingSettingsSection`
 * preserving the `Tree_PtiloSaveWhileReadingSettingsSection_build` export name.
 */
export function Tree_PtiloSaveWhileReadingSettingsSection_build(
  props: PtiloSaveWhileReadingProps,
) {
  const theme = useVenireExpressiveTheme();
  const isEn = () => props.locale === "en";

  const sites = (): readonly PtiloSaveWhileReadingSiteOption[] =>
    ptiloSaveWhileReadingSitesFor([
      ...K_PTILO_SAVE_WHILE_READING_SITES.map((site) => site.id),
      ...(props.extraSiteIds ?? []),
    ]);

  const enabledCount = () =>
    sites().filter((site) => isSiteEnabled(props.enabledSiteIds(), site.id)).length;

  return (
    <Card variant="filled" radius={18} containerColor={theme().colors.surfaceContainerLow}>
      <View
        testID={props.testID ?? "download_save_while_reading_section"}
        style={{ padding: 14, rowGap: 8 }}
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
            style={{
              fontSize: 14,
              lineHeight: 20,
              fontWeight: "700",
              color: theme().colors.onSurface,
              flex: 1,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {isEn()
              ? "Save While Reading (Auto-Save on Reader)"
              : "边看边存（发送到阅读器时自动保存）"}
          </Text>
          <Badge
            inline
            label={isEn() ? `${enabledCount()} active` : `已启用 ${enabledCount()}`}
            containerColor={enabledCount() > 0 ? theme().colors.primaryContainer : theme().colors.surfaceContainerHigh}
            contentColor={enabledCount() > 0 ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant}
          />
        </View>

        <Text
          style={{
            fontSize: 12,
            lineHeight: 17,
            flexShrink: 1,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {isEn()
            ? "Opens local downloaded files first; uncached works view immediately and enqueue to Download Center with auto-resume."
            : "已下载的作品优先直读本地文件；未下载的直接打开阅读并后台自动加入下载中心，中断后自动续传。"}
        </Text>

        <View
          testID="download_save_while_reading_sites"
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            columnGap: 6,
            rowGap: 6,
            paddingTop: 2,
          }}
        >
          {sites().map((site) => {
            {(site) => {
              const selected = () => isSiteEnabled(props.enabledSiteIds(), site.id);
              const label = () => (isEn() ? site.labelEn : site.labelZh);
              return (
                <View
                  role="button"
                  testID={`dl_save_while_reading_${site.id}`}
                  accessibilityLabel={
                    isEn()
                      ? `Toggle Save While Reading for ${site.labelEn}`
                      : `切换 ${site.labelZh} 边看边存`
                  }
                  accessibilityState={{ selected: selected() }}
                  onClick={() => props.onToggle(site.id, !selected())}
                  style={{
                    cursor: "pointer",
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 6,
                    maxWidth: "100%",
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: selected()
                      ? theme().colors.primary
                      : theme().colors.outlineVariant,
                    backgroundColor: selected()
                      ? theme().colors.primaryContainer
                      : theme().colors.surfaceContainer,
                  }}
                >
                  <DownloadGlyph
                    name={selected() ? "check" : "download"}
                    size={14}
                    color={() =>
                      selected()
                        ? theme().colors.onPrimaryContainer
                        : theme().colors.onSurfaceVariant
                    }
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      lineHeight: 16,
                      flexShrink: 1,
                      fontWeight: selected() ? "700" : "500",
                      color: selected()
                        ? theme().colors.onPrimaryContainer
                        : theme().colors.onSurface,
                    }}
                  >
                    {label()}
                  </Text>
                </View>
              );
            })}
        </View>
      </View>
    </Card>
  );
}
