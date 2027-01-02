import { SystemMaterial } from "../../../packages/venire-ui/src/components/chrome/system_material";
import { SiteChrome, SiteScroll, SiteTitle } from "../../src/MobileSiteChrome";
/**
 * Dedicated Rossi plugin management page (`NSH-95`, separated from Discover).
 * Supports cloud store search & restricted-source filtering, local JS bundle
 * install, enable/disable toggle, sort order move, debug URL display, and
 * two-step soft deletion confirmation.
 */

import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { RossiPluginForm } from "./RossiPluginForm";
import { computed, signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Switch, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  deleteBreezePlugin,
  installBreezePlugin,
  pluginCatalog,
  listInstalledBreezePlugins,
  reorderBreezePlugins,
  setBreezePluginEnabled,
  type BreezePluginInfoRecord,
} from "../../src/rossiBackend";
import {
  applyRossiCloudCatalog,
  compareRossiPluginVersions,
  hydrateRossiPluginRegistry,
  reorderRossiPluginsCrux,
  requestRossiWebLoginCrux,
  setRossiPluginEnabledCrux,
} from "../../src/rossiCruxBridge";
import { filterPluginStoreItems } from "./rossiUpdatesAdapter";

export interface RossiPluginsPageProps {
  readonly compact: boolean;
  readonly onPluginsChanged?: () => void;
}

export function RossiPluginsPage(props: RossiPluginsPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const material = SystemMaterial();
  const plugins = signal<readonly BreezePluginInfoRecord[]>(listInstalledBreezePlugins());
  const modal = signal<{ plugin: BreezePluginInfoRecord; login: boolean } | null>(null);
  const store = signal<Awaited<ReturnType<typeof pluginCatalog>> | null>(null);
  const storeQuery = signal("");
  const showRestricted = signal(false);
  const pendingRemoveUuid = signal<string | null>(null);
  const pending = signal(false);
  const choice = signal("");

  const browse = async (uuid = "") => {
    if (pending()) return;
    statusMsg.set(null);
    pending.set(true);
    try {
      const result = await pluginCatalog(uuid);
      if (uuid) {
        choice.set("");
        reload();
        statusMsg.set(tr("rossi.installed"));
      } else {
        store.set(result);
        applyRossiCloudCatalog(
          result.map((item) => ({
            uuid: item.uuid,
            version: item.version,
            channel: "stable",
          })),
        );
      }
    } catch (e) {
      statusMsg.set(String(e));
    } finally {
      pending.set(false);
    }
  };

  const filteredStore = computed(() => {
    const raw = store();
    if (!raw) return { visible: [], hiddenRestrictedCount: 0 };
    const enriched = raw.map((item) => ({
      ...item,
      restricted: Boolean((item as Record<string, unknown>).restricted),
    }));
    return filterPluginStoreItems(enriched, storeQuery(), showRestricted());
  });

  const installOpen = signal(false);
  const draftUuid = signal("");
  const draftName = signal("");
  const draftVersion = signal("1.0.0");
  const draftScript = signal("");
  const statusMsg = signal<string | null>(null);

  const reload = () => {
    const next = listInstalledBreezePlugins();
    plugins.set(next);
    hydrateRossiPluginRegistry(
      next.map((p, idx) => ({
        uuid: p.uuid,
        name: p.name,
        version: p.version,
        enabled: p.isEnabled,
        sort_order: p.sortOrder ?? idx,
      })),
    );
    props.onPluginsChanged?.();
  };

  const handleInstall = async () => {
    const uuid = draftUuid().trim();
    const script = draftScript().trim();
    if (!uuid || !script) {
      statusMsg.set(tr("rossi.need_script"));
      return;
    }
    const res = await installBreezePlugin({
      uuid,
      version: draftVersion().trim() || "1.0.0",
      originScript: script,
      getInfoJson: JSON.stringify({
        uuid,
        name: draftName().trim() || uuid,
        version: draftVersion().trim() || "1.0.0",
      }),
    });
    if (res.ok) {
      statusMsg.set(res.loadError ? `已保存，但加载异常：${res.loadError}` : tr("rossi.loaded"));
      draftUuid.set("");
      draftName.set("");
      draftScript.set("");
      installOpen.set(false);
      reload();
    } else {
      statusMsg.set(`安装失败：${res.error ?? tr("rossi.unknown")}`);
    }
  };

  const move = (idx: number, delta: -1 | 1) => {
    const list = [...plugins()];
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(target, 0, item);
    const uuids = list.map((p) => p.uuid);
    reorderBreezePlugins(uuids);
    reorderRossiPluginsCrux(uuids);
    reload();
  };

  const chrome = SiteChrome();
  const title = () => (
    <View class="flex-row items-center justify-between flex-wrap" style={{ rowGap: 8 }}>
      <View class="flex-col" style={{ rowGap: 2 }}>
        <Text style={{ fontSize: 20, fontWeight: "700", color: c().onSurface }}>
          {tr("rossi.plugin_title")}
        </Text>
        <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
          {tr("rossi.plugin_intro")}
        </Text>
      </View>
      <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel={tr("rossi.plugin_title")}>
        <ButtonGroupItem
          testID="rossi-plugin-store"
          selected={Boolean(store())}
          disabled={pending()}
          label={pending() ? tr("rossi.busy") : store() ? tr("rossi.close_store") : tr("rossi.store")}
          onPress={() => {
            if (store()) {
              store.set(null);
              choice.set("");
              storeQuery.set("");
            } else {
              void browse();
            }
          }}
        />
        <ButtonGroupItem
          testID="rossi-plugin-install-toggle"
          selected={installOpen()}
          label={installOpen() ? tr("rossi.hide_install") : tr("rossi.local")}
          onPress={() => installOpen.update((v) => !v)}
        />
        <ButtonGroupItem label={tr("rossi.refresh")} onPress={reload} />
      </ButtonGroup>
    </View>
  );

  return (
    <>
      {chrome ? (
        <SiteTitle>
          <View style={{ paddingHorizontal: 14, paddingTop: 12, backgroundColor: material.content(c().surface) }}>
            {title()}
          </View>
        </SiteTitle>
      ) : null}
      <SiteScroll testID="rossi-plugins-page" style={{ flex: 1, backgroundColor: material.content(c().surface) }}>
        {modal() ? <RossiPluginForm plugin={modal()!.plugin} login={modal()!.login} onClose={() => modal.set(null)} /> : null}
        <View
          class="flex-col"
          style={{
            padding: props.compact ? 14 : 24,
            rowGap: 14,
            maxWidth: 880,
          }}
        >
          {!chrome ? <SiteTitle>{title()}</SiteTitle> : null}
          {statusMsg() ? (
            <Text style={{ fontSize: 12, color: c().primary }}>{statusMsg()}</Text>
          ) : null}

          {store() ? (
            <View
              testID="rossi-plugin-store-panel"
              class="flex-col rounded-[16px] p-[14px]"
              style={{
                rowGap: 10,
                backgroundColor: c().surfaceContainerLow,
                borderWidth: 1,
                borderColor: c().outlineVariant,
              }}
            >
              <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>{tr("rossi.warning")}</Text>
              <View class="flex-row flex-wrap items-center" style={{ columnGap: 10, rowGap: 8 }}>
                <View class="flex-1 min-w-[180px]">
                  <TextField
                    testID="rossi-plugin-store-search"
                    value={storeQuery()}
                    onChange={(e) => storeQuery.set(e.value)}
                    placeholder="搜索插件名称、仓库或 UUID…"
                  />
                </View>
                <View class="flex-row items-center" style={{ columnGap: 6 }}>
                  <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                    受限源{filteredStore().hiddenRestrictedCount > 0 ? `（已隐藏 ${filteredStore().hiddenRestrictedCount}）` : ""}
                  </Text>
                  <Switch
                    testID="rossi-plugin-store-restricted"
                    checked={showRestricted()}
                    onChange={(e) => showRestricted.set(e.checked)}
                  />
                </View>
              </View>
              {filteredStore().visible.length === 0 ? (
                <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>没有匹配的商店插件</Text>
              ) : (
                filteredStore().visible.map((item) => (
                  <View class="flex-row items-center gap-2">
                    <View class="flex-1 flex-col">
                      <Text style={{ color: c().onSurface }}>
                        {item.name} {item.version}
                      </Text>
                      <Text style={{ color: c().onSurfaceVariant, fontSize: 12 }}>{item.repo}</Text>
                    </View>
                    {(() => {
                      const installed = plugins().find((p) => p.uuid === item.uuid);
                      if (installed) {
                        const hasUpdate = compareRossiPluginVersions(item.version, installed.version) === 1;
                        return hasUpdate ? (
                          <Button
                            size="small"
                            disabled={pending()}
                            label={choice() === item.uuid ? tr("rossi.confirm") : `更新 v${item.version}`}
                            onPress={() => {
                              if (choice() === item.uuid) void browse(item.uuid);
                              else choice.set(item.uuid);
                            }}
                          />
                        ) : (
                          <Text style={{ color: c().primary }}>{tr("rossi.installed_badge")}</Text>
                        );
                      }
                      return (
                        <Button
                          size="small"
                          disabled={pending()}
                          label={choice() === item.uuid ? tr("rossi.confirm") : tr("rossi.install")}
                          onPress={() => {
                            if (choice() === item.uuid) void browse(item.uuid);
                            else choice.set(item.uuid);
                          }}
                        />
                      );
                    })()}
                  </View>
                ))
              )}
            </View>
          ) : null}

          {installOpen() ? (
            <View
              class="flex-col rounded-[16px] p-[14px]"
              style={{
                rowGap: 8,
                backgroundColor: c().surfaceContainerLow,
                borderWidth: 1,
                borderColor: c().outlineVariant,
              }}
            >
              <TextField value={draftUuid()} onChange={(e) => draftUuid.set(e.value)} placeholder={tr("rossi.uuid")} />
              <TextField value={draftName()} onChange={(e) => draftName.set(e.value)} placeholder={tr("rossi.display_name")} />
              <TextField value={draftVersion()} onChange={(e) => draftVersion.set(e.value)} placeholder={tr("rossi.version")} />
              <TextField
                value={draftScript()}
                onChange={(e) => draftScript.set(e.value)}
                placeholder={tr("rossi.script")}
                multiline
              />
              <Button variant="filled" size="small" label={tr("rossi.load")} onPress={() => void handleInstall()} />
            </View>
          ) : null}

          {plugins().length === 0 ? (
            <View
              class="rounded-[16px] p-[24px] items-center"
              style={{ backgroundColor: c().surfaceContainerLow }}
            >
              <Text style={{ fontSize: 14, color: c().onSurfaceVariant }}>
                {tr("rossi.no_local")}
              </Text>
            </View>
          ) : (
            <View class="flex-col" style={{ rowGap: 10 }}>
              {plugins().map((p, idx) => (
                <View
                  testID={`rossi-plugin-row-${p.uuid}`}
                  class={props.compact ? "flex-col rounded-[14px] p-[14px] gap-2" : "flex-row items-center justify-between rounded-[14px] p-[14px]"}
                  style={{
                    backgroundColor: c().surfaceContainerLow,
                    borderWidth: 1,
                    borderColor: c().outlineVariant,
                    columnGap: 12,
                  }}
                >
                  <View class="flex-1 flex-col" style={{ rowGap: 2 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
                      {p.name} {p.version ? `v${p.version}` : ""}
                    </Text>
                    <Text class="line-clamp-1" style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                      {p.description || p.uuid}
                    </Text>
                    {p.debug && p.debugUrl ? (
                      <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>{p.debugUrl.split("?")[0]}</Text>
                    ) : null}
                    {p.lastLoadError ? (
                      <Text class="line-clamp-1" style={{ fontSize: 11, color: c().error }}>
                        上次加载错误：{p.lastLoadError}
                      </Text>
                    ) : null}
                  </View>
                  <View class="flex-row flex-wrap items-center" style={{ columnGap: 6 }}>
                    <Button testID={`rossi-config-${p.uuid}`} variant="text" size="small" disabled={!p.isEnabled} label={tr("rossi.settings")} onPress={() => modal.set({ plugin: p, login: false })} />
                    <Button
                      testID={`rossi-login-${p.uuid}`}
                      variant="text"
                      size="small"
                      disabled={!p.isEnabled}
                      label={tr("rossi.login")}
                      onPress={() => {
                        requestRossiWebLoginCrux(p.uuid, p.debugUrl || `plugin://${p.uuid}/login`);
                        modal.set({ plugin: p, login: true });
                      }}
                    />
                    <Button variant="text" size="small" label="↑" disabled={idx === 0} onPress={() => move(idx, -1)} />
                    <Button
                      variant="text"
                      size="small"
                      label="↓"
                      disabled={idx === plugins().length - 1}
                      onPress={() => move(idx, 1)}
                    />
                    <Switch
                      checked={p.isEnabled}
                      onChange={(e) => {
                        setBreezePluginEnabled(p.uuid, e.checked);
                        setRossiPluginEnabledCrux(p.uuid, e.checked);
                        reload();
                      }}
                    />
                    {pendingRemoveUuid() === p.uuid ? (
                      <>
                        <Button
                          variant="text"
                          size="small"
                          label="取消"
                          onPress={() => pendingRemoveUuid.set(null)}
                        />
                        <Button
                          testID={`rossi-remove-confirm-${p.uuid}`}
                          variant="filled"
                          size="small"
                          label="确认删除"
                          onPress={() => {
                            pendingRemoveUuid.set(null);
                            void deleteBreezePlugin(p.uuid).then(() => reload());
                          }}
                        />
                      </>
                    ) : (
                      <Button
                        testID={`rossi-remove-${p.uuid}`}
                        variant="text"
                        size="small"
                        label={tr("rossi.remove")}
                        onPress={() => pendingRemoveUuid.set(p.uuid)}
                      />
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </SiteScroll>
    </>
  );
}
