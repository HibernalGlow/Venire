// vendor/ptilo/flutter/lib/features/dialogs/ptilo_booru_diag_and_tag_tools.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { Each, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip, Icon, IconButton, LinearProgressIndicator } from "nsh-m3";
import { CLOSE, REFRESH } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface BooruDiagMetric {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly status?: "ok" | "warn" | "error";
}

export interface BooruDiagSheetProps {
  visible?: boolean;
  title?: string;
  siteName?: string;
  metrics?: readonly BooruDiagMetric[];
  activeDownloads?: number;
  failedDownloads?: number;
  onRefresh?: () => void;
  onRetryFailed?: () => void;
  onClose?: () => void;
}

export interface TagCooccurrenceItem {
  readonly tag: string;
  readonly count: number;
  readonly score: number;
}

export interface TagCooccurrenceSheetProps {
  visible?: boolean;
  seedTag?: string;
  items?: readonly TagCooccurrenceItem[];
  onSelectTag?: (tag: string) => void;
  onClose?: () => void;
}

export function Tree__PtiloBooruDiagAndDownloadsSheetState_build(props: BooruDiagSheetProps = {}) {
  const theme = useVenireExpressiveTheme();
  const metrics = () => props.metrics ?? [];

  return (
    <View testID="booru-diag-downloads-sheet" class="w-full flex-col gap-[10px] p-[16px]" style={{ backgroundColor: theme().colors.surface }}>
      <View class="flex-row items-center justify-between gap-[8px]">
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text class="text-[16px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
            {props.title ?? `${props.siteName ?? "Booru"} 诊断与下载`}
          </Text>
          <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {`进行中 ${props.activeDownloads ?? 0} · 失败 ${props.failedDownloads ?? 0}`}
          </Text>
        </View>
        <View class="flex-row items-center gap-[4px]">
          {props.onRefresh ? (
            <IconButton size="small" tooltip="刷新诊断" icon={<Icon source={REFRESH} size={18} color="onSurfaceVariant" />} onPress={props.onRefresh} />
          ) : null}
          {props.onClose ? (
            <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} />
          ) : null}
        </View>
      </View>

      <Scroll style={{ maxHeight: 320 }}>
        {metrics().length === 0 ? (
          <Card variant="outlined" radius={14} containerColor="surfaceContainerLow">
            <View class="p-[16px] items-center">
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                暂无诊断指标，请点击刷新检测连接状态。
              </Text>
            </View>
          </Card>
        ) : (
          <View class="flex-col gap-[6px]">
            <Each items={metrics()} key={(item, idx) => `${item.id}_${idx}`}>
              {(item) => (
                <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
                  <View class="flex-row items-center justify-between px-[12px] py-[10px]">
                    <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
                      {item().label}
                    </Text>
                    <Chip
                      variant="assist"
                      label={item().value}
                    />
                  </View>
                </Card>
              )}
            </Each>
          </View>
        )}
      </Scroll>

      {(props.failedDownloads ?? 0) > 0 && props.onRetryFailed ? (
        <View class="flex-row justify-end">
          <Button variant="tonal" size="small" label="重试失败下载" onPress={props.onRetryFailed} />
        </View>
      ) : null}
    </View>
  );
}

export function Tree_showPtiloBooruDiagnosticsAndDownloadsSheet(props: BooruDiagSheetProps = {}) {
  if (props.visible === false) return null;
  return <Tree__PtiloBooruDiagAndDownloadsSheetState_build {...props} />;
}

export function Tree__PtiloTagCooccurrenceSheetState_build(props: TagCooccurrenceSheetProps = {}) {
  const theme = useVenireExpressiveTheme();
  const sortByScore = signal(true);
  const sortedItems = () => {
    const list = [...(props.items ?? [])];
    list.sort((a, b) => (sortByScore() ? b.score - a.score : b.count - a.count));
    return list;
  };

  return (
    <View testID="tag-cooccurrence-sheet" class="w-full flex-col gap-[10px] p-[16px]" style={{ backgroundColor: theme().colors.surface }}>
      <View class="flex-row items-center justify-between gap-[8px]">
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text class="text-[16px] font-bold truncate" style={{ color: theme().colors.onSurface }}>
            标签共现分析
          </Text>
          <Text class="text-[12px] truncate" style={{ color: theme().colors.onSurfaceVariant }}>
            {props.seedTag ? `锚点标签：${props.seedTag}` : "请选择标签查看共现关系"}
          </Text>
        </View>
        <View class="flex-row items-center gap-[6px]">
          <Chip
            variant="filter"
            selected={sortByScore()}
            label={sortByScore() ? "按相关度" : "按频次"}
            onPress={() => sortByScore.update((v) => !v)}
          />
          {props.onClose ? (
            <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} />
          ) : null}
        </View>
      </View>

      <Scroll style={{ maxHeight: 320 }}>
        {sortedItems().length === 0 ? (
          <Card variant="outlined" radius={14} containerColor="surfaceContainerLow">
            <View class="p-[16px] items-center">
              <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                暂无共现标签结果
              </Text>
            </View>
          </Card>
        ) : (
          <View class="flex-col gap-[8px]">
            <Each items={sortedItems()} key={(item, idx) => `${item.tag}_${idx}`}>
              {(item) => (
                <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
                  <View
                    class="flex-col gap-[6px] px-[12px] py-[10px]"
                    role="button"
                    onPress={() => props.onSelectTag?.(item().tag)}
                  >
                    <View class="flex-row items-center justify-between gap-[8px]">
                      <Text class="text-[13px] font-semibold truncate" style={{ color: theme().colors.onSurface, flex: 1, minWidth: 0 }}>
                        {item().tag}
                      </Text>
                      <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                        {`${item().count} 次 · ${Math.round(item().score * 100)}%`}
                      </Text>
                    </View>
                    <LinearProgressIndicator value={Math.max(0, Math.min(1, item().score))} />
                  </View>
                </Card>
              )}
            </Each>
          </View>
        )}
      </Scroll>
    </View>
  );
}

export function Tree_showPtiloTagCooccurrenceAnalysisSheet(props: TagCooccurrenceSheetProps = {}) {
  if (props.visible === false) return null;
  return <Tree__PtiloTagCooccurrenceSheetState_build {...props} />;
}
