/**
 * Dedicated Rossi plugin management page (`NSH-95`, separated from Discover).
 * Supports local JS bundle install, enable/disable toggle, sort order move,
 * debug URL display, and soft deletion.
 */

import { Scroll, signal, Text, View } from "nsh";
import { Button, Switch, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  deleteBreezePlugin,
  installBreezePlugin,
  listInstalledBreezePlugins,
  reorderBreezePlugins,
  setBreezePluginEnabled,
  type BreezePluginInfoRecord,
} from "../../src/rossiBackend";

export interface RossiPluginsPageProps {
  readonly compact: boolean;
  readonly onPluginsChanged?: () => void;
}

export function RossiPluginsPage(props: RossiPluginsPageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const plugins = signal<readonly BreezePluginInfoRecord[]>(listInstalledBreezePlugins());
  const installOpen = signal(false);
  const draftUuid = signal("");
  const draftName = signal("");
  const draftVersion = signal("1.0.0");
  const draftScript = signal("");
  const statusMsg = signal<string | null>(null);

  const reload = () => {
    plugins.set(listInstalledBreezePlugins());
    props.onPluginsChanged?.();
  };

  const handleInstall = async () => {
    const uuid = draftUuid().trim();
    const script = draftScript().trim();
    if (!uuid || !script) {
      statusMsg.set("请填写插件 UUID 与 CJS 脚本内容");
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
      statusMsg.set(res.loadError ? `已保存，但加载异常：${res.loadError}` : "插件已安装并加载");
      draftUuid.set("");
      draftName.set("");
      draftScript.set("");
      installOpen.set(false);
      reload();
    } else {
      statusMsg.set(`安装失败：${res.error ?? "未知错误"}`);
    }
  };

  const move = (idx: number, delta: -1 | 1) => {
    const list = [...plugins()];
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(target, 0, item);
    reorderBreezePlugins(list.map((p) => p.uuid));
    reload();
  };

  return (
    <Scroll testID="rossi-plugins-page" style={{ flex: 1, backgroundColor: c().surface }}>
      <View
        class="flex-col"
        style={{
          padding: props.compact ? 14 : 24,
          rowGap: 14,
          maxWidth: 880,
        }}
      >
        <View class="flex-row items-center justify-between flex-wrap" style={{ rowGap: 8 }}>
          <View class="flex-col" style={{ rowGap: 2 }}>
            <Text style={{ fontSize: 20, fontWeight: "700", color: c().onSurface }}>
              Breeze 插件管理
            </Text>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              已独立于「发现」页；管理启停、顺序、本地安装与调试来源。
            </Text>
          </View>
          <View class="flex-row" style={{ columnGap: 8 }}>
            <Button
              testID="rossi-plugin-install-toggle"
              variant="filled"
              size="small"
              label={installOpen() ? "收起安装表单" : "安装本地插件"}
              onPress={() => installOpen.update((v) => !v)}
            />
            <Button variant="outlined" size="small" label="刷新" onPress={reload} />
          </View>
        </View>

        {statusMsg() ? (
          <Text style={{ fontSize: 12, color: c().primary }}>{statusMsg()}</Text>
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
            <TextField value={draftUuid()} onChange={(e) => draftUuid.set(e.value)} placeholder="插件 UUID（必填）" />
            <TextField value={draftName()} onChange={(e) => draftName.set(e.value)} placeholder="展示名称" />
            <TextField value={draftVersion()} onChange={(e) => draftVersion.set(e.value)} placeholder="版本号（默认 1.0.0）" />
            <TextField
              value={draftScript()}
              onChange={(e) => draftScript.set(e.value)}
              placeholder="粘贴 Breeze CJS Bundle 脚本"
              multiline
            />
            <Button variant="filled" size="small" label="保存并加载插件" onPress={() => void handleInstall()} />
          </View>
        ) : null}

        {plugins().length === 0 ? (
          <View
            class="rounded-[16px] p-[24px] items-center"
            style={{ backgroundColor: c().surfaceContainerLow }}
          >
            <Text style={{ fontSize: 14, color: c().onSurfaceVariant }}>
              暂无已安装插件，点击上方「安装本地插件」导入 Breeze CJS 包。
            </Text>
          </View>
        ) : (
          <View class="flex-col" style={{ rowGap: 10 }}>
            {plugins().map((p, idx) => (
              <View
                key={p.uuid}
                testID={`rossi-plugin-row-${p.uuid}`}
                class="flex-row items-center justify-between rounded-[14px] p-[14px]"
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
                  <Text style={{ fontSize: 12, color: c().onSurfaceVariant, numberOfLines: 1 }}>
                    {p.description || p.uuid}
                  </Text>
                  {p.lastLoadError ? (
                    <Text style={{ fontSize: 11, color: c().error, numberOfLines: 1 }}>
                      上次加载错误：{p.lastLoadError}
                    </Text>
                  ) : null}
                </View>
                <View class="flex-row items-center" style={{ columnGap: 6 }}>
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
                      reload();
                    }}
                  />
                  <Button
                    variant="text"
                    size="small"
                    label="移除"
                    onPress={() => {
                      void deleteBreezePlugin(p.uuid).then(() => reload());
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </Scroll>
  );
}
