// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_module_order_editor.dart

import { Each, Pressable, Show, Text, View } from "nsh";
import { Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

const DEFAULT_ORDER = [
  "identity",
  "tags",
  "comments",
  "artistMore",
  "related",
  "stats",
] as const;

const MODULE_META: Record<string, { label: string; subtitle: string }> = {
  tabs: { label: "作品标签页", subtitle: "在多个已打开作品间快速切换" },
  identity: { label: "标题与作者", subtitle: "作品标题、画师与关注按钮" },
  tags: { label: "标签", subtitle: "分类分组与快捷搜索标签" },
  comments: { label: "评论", subtitle: "作品评论摘要与展开入口" },
  artistMore: { label: "画师更多作品", subtitle: "横向胶片或网格预览" },
  related: { label: "相关推荐", subtitle: "相似作品瀑布流" },
  stats: { label: "统计与原网址", subtitle: "浏览、收藏与来源链接" },
};

export interface PtiloDetailModuleOrderEditorProps {
  readonly order?: readonly string[];
  readonly onChanged?: (next: string[]) => void;
}

export function PtiloDetailModuleOrderEditor(
  props: PtiloDetailModuleOrderEditorProps,
) {
  const theme = useVenireExpressiveTheme();
  const order = props.order ? [...props.order] : [...DEFAULT_ORDER];
  const defaults = order.includes("tabs")
    ? ["tabs", ...DEFAULT_ORDER]
    : [...DEFAULT_ORDER];
  const isDefault =
    order.length === defaults.length &&
    order.every((id, idx) => id === defaults[idx]);

  const move = (from: number, to: number) => {
    if (from < 0 || from >= order.length || to < 0 || to >= order.length) return;
    if (from === to) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    props.onChanged?.(next);
  };

  return (
    <View style={{ flexDirection: "column", gap: 6 }}>
      <Each of={order} key={(id, idx) => `${id}_${idx}`}>
        {(id, idx) => {
          const meta = MODULE_META[id] ?? { label: id, subtitle: "详情模块" };
          const canUp = idx > 0;
          const canDown = idx < order.length - 1;
          return (
            <Card
              variant="filled"
              radius={14}
              containerColor={theme().scheme.surfaceContainerHigh}
            >
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <View
                  style={() => ({
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: theme().scheme.primaryContainer,
                  })}
                >
                  <Text style={() => ({ fontSize: 11, fontWeight: "800", color: theme().scheme.onPrimaryContainer })}>
                    {String(idx + 1)}
                  </Text>
                </View>

                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
                    {meta.label}
                  </Text>
                  <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
                    {meta.subtitle}
                  </Text>
                </View>

                <Pressable
                  disabled={!canUp}
                  onPress={() => move(idx, idx - 1)}
                  style={{ width: 30, height: 30, alignItems: "center", justifyContent: "center", opacity: canUp ? 1 : 0.35 }}
                >
                  <DetailGlyph name="chevronUp" size={16} color={() => theme().scheme.onSurfaceVariant} />
                </Pressable>
                <Pressable
                  disabled={!canDown}
                  onPress={() => move(idx, idx + 1)}
                  style={{ width: 30, height: 30, alignItems: "center", justifyContent: "center", opacity: canDown ? 1 : 0.35 }}
                >
                  <DetailGlyph name="chevronDown" size={16} color={() => theme().scheme.onSurfaceVariant} />
                </Pressable>
              </View>
            </Card>
          );
        }}
      </Each>

      <Show when={() => !isDefault}>
        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <Button variant="text" onPress={() => props.onChanged?.([...defaults])}>
            恢复默认顺序
          </Button>
        </View>
      </Show>
    </View>
  );
}

export function Tree_PtiloDetailModuleOrderEditor_build(
  props: PtiloDetailModuleOrderEditorProps,
) {
  return <PtiloDetailModuleOrderEditor {...props} />;
}
