/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_download_workbenches.dart`.
 *
 * Modal sheet workbenches for download storage management, path planning, and
 * save-while-reading per-site toggles.
 */

import { Text, TextInput, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloSaveWhileReadingSiteItem {
  readonly id: string;
  readonly labelZh: string;
  readonly labelEn?: string;
  readonly enabled?: boolean;
}

function WorkbenchHeader(props: {
  readonly title: string;
  readonly subtitle?: string;
  readonly onClose?: () => void;
}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
        <Text style={{ flexShrink: 1, fontSize: 16, fontWeight: "800", color: theme().colors.onSurface }}>
          {props.title}
        </Text>
        {props.subtitle ? (
          <Text style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>
      {props.onClose ? (
        <Button variant="text" size="extraSmall" shape="round" accessibilityLabel="关闭" onPress={props.onClose}>
          关闭
        </Button>
      ) : null}
    </View>
  );
}

export function Tree_showPtiloDownloadStorageWorkbench(props: {
  readonly scope?: Scope;
  readonly storageSummary?: string;
  readonly onClose?: () => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      testID={props.testID ?? "ptilo_download_storage_workbench"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surface,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <WorkbenchHeader title="可见下载域、多目录与相册管理" onClose={props.onClose} />
      {props.children ?? (
        <View
          style={{
            padding: 12,
            borderRadius: 14,
            backgroundColor: theme().colors.surfaceContainerLow,
            rowGap: 4,
          }}
        >
          <Text style={{ flexShrink: 1, fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
            下载存储根目录与系统相册联动
          </Text>
          <Text style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {props.storageSummary ?? "管理默认下载目录、额外挂载目录及可见范围。"}
          </Text>
        </View>
      )}
    </View>
  );
}

export function Tree_showPtiloDownloadPathPlannerWorkbench(props: {
  readonly scope?: Scope;
  readonly template?: string;
  readonly onApply?: (template: string) => void;
  readonly onRollback?: () => void;
  readonly onClose?: () => void;
  readonly children?: JSX.Element;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const tpl = signal(props.template ?? "{site}/{artist}/{id}_{title}");

  return (
    <View
      testID={props.testID ?? "ptilo_download_path_planner_workbench"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surface,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <WorkbenchHeader title="下载路径与命名规划器" onClose={props.onClose} />
      {props.children ?? (
        <View style={{ rowGap: 10 }}>
          <TextInput
            value={tpl()}
            accessibilityLabel="下载路径与命名模板"
            onChange={(next: string) => tpl.set(next)}
            placeholder="{site}/{artist}/{id}_{title}"
          />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button
              variant="filled"
              size="extraSmall"
              shape="round"
              accessibilityLabel="应用模板"
              onPress={() => props.onApply?.(tpl())}
            >
              应用模板
            </Button>
            <Button
              variant="outlined"
              size="extraSmall"
              shape="round"
              accessibilityLabel="回滚上一版"
              onPress={() => props.onRollback?.()}
            >
              回滚上一版
            </Button>
          </View>
        </View>
      )}
    </View>
  );
}

export function Tree_showPtiloSaveWhileReadingSitesSheet(props: {
  readonly scope?: Scope;
  readonly sites?: readonly PtiloSaveWhileReadingSiteItem[];
  readonly onToggleSite?: (siteId: string, enabled: boolean) => void;
  readonly onClose?: () => void;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const query = signal("");
  const defaultSites: readonly PtiloSaveWhileReadingSiteItem[] = props.sites ?? [
    { id: "pixiv", labelZh: "Pixiv", enabled: true },
    { id: "danbooru", labelZh: "Danbooru", enabled: true },
    { id: "gelbooru", labelZh: "Gelbooru", enabled: false },
    { id: "yandere", labelZh: "Yande.re", enabled: false },
    { id: "ehentai", labelZh: "E-Hentai", enabled: false },
  ];
  const enabledMap = signal<Record<string, boolean>>(
    Object.fromEntries(defaultSites.map((s) => [s.id, Boolean(s.enabled)])),
  );

  const filtered = () => {
    const q = query().trim().toLowerCase();
    if (!q) return defaultSites;
    return defaultSites.filter(
      (s) =>
        s.id.toLowerCase().includes(q) ||
        s.labelZh.toLowerCase().includes(q) ||
        (s.labelEn ?? "").toLowerCase().includes(q),
    );
  };

  const enabledCount = () =>
    defaultSites.filter((s) => enabledMap()[s.id]).length;

  return (
    <View
      testID={props.testID ?? "ptilo_save_while_reading_sites_sheet"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surface,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <WorkbenchHeader
        title={`边看边存站点 (${enabledCount()}/${defaultSites.length})`}
        subtitle="已下载作品优先直读本地；未下载直接阅读并后台入队自动续传"
        onClose={props.onClose}
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <SettingsGlyph name="search" size={16} color={theme().colors.onSurfaceVariant} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <TextInput
            value={query()}
            accessibilityLabel="筛选站点名称"
            onChange={(next: string) => query.set(next)}
            placeholder="筛选站点名称…"
          />
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {filtered().map((site) => (
          <Button
            variant={enabledMap()[site.id] ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={site.labelZh}
            accessibilityState={{ selected: Boolean(enabledMap()[site.id]) }}
            onPress={() => {
              const next = !(enabledMap()[site.id] ?? false);
              enabledMap.set({ ...enabledMap(), [site.id]: next });
              props.onToggleSite?.(site.id, next);
            }}
          >
            {site.labelZh}
          </Button>
        ))}
      </View>
    </View>
  );
}
