// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_config_sheet.dart
import { Each, Input, Scroll, signal, Text, View, type VNode } from "nsh";
import { Button, Card, Divider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloLocalRankingToggleOption {
  readonly key: string;
  readonly title: string;
  readonly subtitle: string;
  readonly value: boolean;
}

export interface PtiloLocalRankingConfigSheetProps {
  readonly presetName?: string;
  readonly autoCollect?: boolean;
  readonly collectOnOpen?: boolean;
  readonly collectOnStartup?: boolean;
  readonly collectOnNetworkRestore?: boolean;
  readonly recordSnapshots?: boolean;
  readonly unlimitedTimeRange?: boolean;
  readonly incrementalIntervalMinutes?: number;
  readonly fullRefreshIntervalMinutes?: number;
  readonly maxPagesPerRun?: number;
  readonly maxDetailUpdatesPerRun?: number;
  readonly recentWindowMinutes?: number;
  readonly onToggle?: (key: string, next: boolean) => void;
  readonly onNumberChange?: (key: string, value: number) => void;
  readonly onSave?: () => void;
  readonly onClose?: () => void;
}

/**
 * Toggle switch group matching `_ConfigBody.build._buildToggles`.
 */
export function Tree__ConfigBody_build_buildToggles(
  props: PtiloLocalRankingConfigSheetProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  const toggles: readonly PtiloLocalRankingToggleOption[] = [
    {
      key: "autoCollect",
      title: "自动采集",
      subtitle: "按设定周期在后台自动增量更新该预设",
      value: props.autoCollect ?? true,
    },
    {
      key: "collectOnOpen",
      title: "打开榜单时采集",
      subtitle: "切入本预设榜单时自动触发一次增量检测",
      value: props.collectOnOpen ?? true,
    },
    {
      key: "collectOnStartup",
      title: "启动时采集",
      subtitle: "应用启动并就绪后检查是否到期更新",
      value: props.collectOnStartup ?? false,
    },
    {
      key: "collectOnNetworkRestore",
      title: "网络恢复时采集",
      subtitle: "离线切回在线后自动续采未完成任务",
      value: props.collectOnNetworkRestore ?? true,
    },
    {
      key: "recordSnapshots",
      title: "记录热度快照",
      subtitle: "保留历次采集的热度变化，用于历史趋势对比",
      value: props.recordSnapshots ?? true,
    },
    {
      key: "unlimitedTimeRange",
      title: "不限时间范围",
      subtitle: "开启后自动采集与补采不再限制投稿日期窗口，直到命中页数上限",
      value: props.unlimitedTimeRange ?? false,
    },
  ];

  return (
    <View style={{ rowGap: 8 }}>
      <Each items={toggles} key={(t) => t.key}>
        {(opt) => {
          const localVal = signal(opt.value);
          return (
            <Card
              testID={`local_ranking_cfg_toggle_${opt.key}`}
              variant="outlined"
              shape="large"
              containerColor="surfaceContainerLow"
              accessibilityLabel={opt.title}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 10,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                columnGap: 10,
              }}
            >
              <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
                <Text style={{ fontSize: 13.5, fontWeight: "700", color: scheme().onSurface }}>
                  {opt.title}
                </Text>
                <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
                  {opt.subtitle}
                </Text>
              </View>
              <Switch
                checked={localVal()}
                accessibilityLabel={`切换${opt.title}`}
                onChange={(next) => {
                  localVal.set(next);
                  props.onToggle?.(opt.key, next);
                }}
              />
            </Card>
          );
        }}
      </Each>
    </View>
  );
}

/**
 * Config sheet body matching `_ConfigBody.build`.
 */
export function Tree__ConfigBody_build(
  props: PtiloLocalRankingConfigSheetProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const presetName = props.presetName ?? "默认预设";

  const fields = [
    { key: "incrementalIntervalMinutes", label: "增量间隔（分钟）", value: String(props.incrementalIntervalMinutes ?? 60) },
    { key: "fullRefreshIntervalMinutes", label: "全量刷新间隔（分钟）", value: String(props.fullRefreshIntervalMinutes ?? 1440) },
    { key: "maxPagesPerRun", label: "单次最大页数", value: String(props.maxPagesPerRun ?? 10) },
    { key: "maxDetailUpdatesPerRun", label: "单次最多更新详情", value: String(props.maxDetailUpdatesPerRun ?? 100) },
    { key: "recentWindowMinutes", label: "最新作品窗口（分钟）", value: String(props.recentWindowMinutes ?? 180) },
  ];

  return (
    <Scroll style={{ width: "100%", backgroundColor: scheme().surface }}>
      <View
        testID="ptilo_local_ranking_config_sheet"
        accessibilityLabel={`采集设置 · ${presetName}`}
        style={{ padding: 16, rowGap: 12, paddingBottom: 24 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <Text style={{ flex: 1, fontSize: 16, fontWeight: "800", color: scheme().onSurface }}>
            {`采集设置 · ${presetName}`}
          </Text>
          {props.onClose ? (
            <Button
              variant="text"
              size="extraSmall"
              label="取消"
              accessibilityLabel="关闭采集设置"
              onPress={props.onClose}
            />
          ) : null}
        </View>

        <Tree__ConfigBody_build_buildToggles {...props} />

        <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

        <View style={{ rowGap: 8 }}>
          <Each items={fields} key={(f) => f.key}>
            {(field) => {
              const localText = signal(field.value);
              return (
                <View style={{ rowGap: 4 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: scheme().onSurfaceVariant }}>
                    {field.label}
                  </Text>
                  <Input
                    testID={`local_ranking_cfg_input_${field.key}`}
                    value={localText()}
                    placeholder={field.value}
                    accessibilityLabel={field.label}
                    onChange={(v) => {
                      localText.set(v);
                      const parsed = Number.parseInt(v.trim(), 10);
                      if (Number.isFinite(parsed) && parsed >= 0) {
                        props.onNumberChange?.(field.key, parsed);
                      }
                    }}
                    style={{
                      borderRadius: 10,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      backgroundColor: scheme().surfaceContainerHigh,
                      color: scheme().onSurface,
                    }}
                  />
                </View>
              );
            }}
          </Each>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
          {props.onClose ? (
            <Button
              variant="outlined"
              size="small"
              label="取消"
              accessibilityLabel="取消修改采集设置"
              onPress={props.onClose}
            />
          ) : null}
          <Button
            testID="local_ranking_cfg_save_btn"
            variant="filled"
            size="small"
            label="保存设置"
            accessibilityLabel="保存本地榜单采集设置"
            onPress={() => props.onSave?.()}
          />
        </View>
      </View>
    </Scroll>
  );
}

/**
 * Presentation wrapper matching `showPtiloLocalRankingConfigSheet`.
 */
export function Tree_showPtiloLocalRankingConfigSheet(
  props: PtiloLocalRankingConfigSheetProps = {},
): VNode {
  return <Tree__ConfigBody_build {...props} />;
}
