// Rewrite of vendor/ptilo/flutter/lib/features/quick_review/ptilo_stack_review_playground_pane.dart
import { Each, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface StackPlaygroundSample {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly bookmarks: number;
  readonly pages: number;
  readonly tags: readonly string[];
}

export interface LabStatusPillProps {
  readonly label?: string;
}

export interface StackReviewPlaygroundPaneProps {
  readonly embedded?: boolean;
  readonly samples?: readonly StackPlaygroundSample[];
  readonly stackModeEnabled?: boolean;
  readonly onStackModeChange?: (enabled: boolean) => void;
  readonly onBack?: () => void;
}

const DEFAULT_PLAYGROUND_SAMPLES: readonly StackPlaygroundSample[] = [
  { id: "s1", title: "云海天台与白羽", artist: "雾屿", bookmarks: 6840, pages: 4, tags: ["#原创", "#光影", "#云海"] },
  { id: "s2", title: "雨后车站与青柠苏打", artist: "街子まき", bookmarks: 4120, pages: 2, tags: ["#夏", "#透明感", "#日常"] },
  { id: "s3", title: "星轨观测台 · 凌晨三点", artist: "澄川", bookmarks: 5390, pages: 6, tags: ["#星空", "#风景", "#厚涂"] },
  { id: "s4", title: "白面鸮的午后书房", artist: "纸风车工作室", bookmarks: 7910, pages: 3, tags: ["#白面鸮", "#室内", "#阳光"] },
];

/**
 * Compact status pill used in the Card Stack Review Lab footer.
 */
export function Tree__LabStatusPill_build(props: LabStatusPillProps = {}): VNode {
  const label = props.label ?? "状态";
  return (
    <Badge
      inline
      accessibilityLabel={label}
      label={label}
      containerColor="secondaryContainer"
      contentColor="onSecondaryContainer"
    />
  );
}

/**
 * Interactive Card Stack Review Playground Pane with next/undo/expand/reset controls
 * and a live stack-mode toggle using dynamic semantic theme roles.
 */
export function Tree__PtiloStackReviewPlaygroundPaneState_build(
  props: StackReviewPlaygroundPaneProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const samples = props.samples && props.samples.length > 0 ? props.samples : DEFAULT_PLAYGROUND_SAMPLES;

  const index = signal(0);
  const history = signal<readonly number[]>([]);
  const expanded = signal(false);
  const bookmarked = signal(false);
  const localStackMode = signal(Boolean(props.stackModeEnabled));

  const activeIdx = index() % samples.length;
  const sample = samples[activeIdx];
  const progressPct = Math.round(Math.min(1, history().length / samples.length) * 100);
  const phaseLabel = expanded() ? "多卡展开" : "单卡收起";
  const stackModeEnabled = props.stackModeEnabled ?? localStackMode();

  const nextCard = () => {
    history.set([...history(), activeIdx]);
    index.set((activeIdx + 1) % samples.length);
    bookmarked.set(false);
  };

  const undoCard = () => {
    const h = history();
    if (h.length === 0) return;
    index.set(h[h.length - 1]);
    history.set(h.slice(0, -1));
    bookmarked.set(false);
  };

  const resetQueue = () => {
    index.set(0);
    history.set([]);
    expanded.set(false);
    bookmarked.set(false);
  };

  const stageCard = (
    <Card
      testID="stack_review_playground_pane"
      variant="outlined"
      shape="extraLarge"
      containerColor="surfaceContainerLow"
      accessibilityLabel="卡片栈回顾交互测试区"
      style={{ padding: 16, rowGap: 12, width: "100%" }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 10,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "800", color: scheme().onSurface }}>
            交互测试区
          </Text>
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
            向下轻拖切下一张，深拉超过 68% 展开多卡
          </Text>
        </View>
        <Badge
          inline
          accessibilityLabel={`当前状态 ${phaseLabel}`}
          label={phaseLabel}
          containerColor="primaryContainer"
          contentColor="onPrimaryContainer"
        />
      </View>

      <Card
        testID={`stack-lab-card-${sample.id}`}
        variant="filled"
        shape="extraLarge"
        containerColor={expanded() ? "tertiaryContainer" : "secondaryContainer"}
        accessibilityLabel={`演示卡片 ${sample.title}，画师 ${sample.artist}`}
        style={{
          padding: 18,
          minHeight: expanded() ? 220 : 180,
          justifyContent: "space-between",
          rowGap: 10,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Badge
            inline
            accessibilityLabel={`${sample.pages} 页`}
            label={`${sample.pages}P`}
            containerColor="surfaceContainerHigh"
            contentColor="onSurface"
          />
          <Chip
            variant="filter"
            testID="stack-lab-bookmark-chip"
            label={bookmarked() ? "已收藏" : "收藏"}
            selected={bookmarked()}
            accessibilityLabel={bookmarked() ? "取消收藏演示卡片" : "收藏演示卡片"}
            onPress={() => bookmarked.update((v) => !v)}
          />
        </View>

        <View style={{ rowGap: 4 }}>
          <Text style={{ fontSize: 19, fontWeight: "800", color: scheme().onSurface }}>
            {sample.title}
          </Text>
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
            {`画师 · ${sample.artist} · 收藏 ${sample.bookmarks}`}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6, paddingTop: 4 }}>
            <Each items={sample.tags} key={(tag) => `${sample.id}-${tag}`}>
              {(tag) => (
                <Badge
                  inline
                  accessibilityLabel={`标签 ${tag}`}
                  label={tag}
                  containerColor="surfaceContainerHigh"
                  contentColor="onSurfaceVariant"
                />
              )}
            </Each>
          </View>
        </View>
      </Card>

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
        <Tree__LabStatusPill_build label={`当前 ${activeIdx + 1}/${samples.length}`} />
        <Tree__LabStatusPill_build label={`历史 ${history().length}`} />
        <Tree__LabStatusPill_build label={`进度 ${progressPct}%`} />
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
        <Button
          testID="stack-lab-undo"
          variant="tonal"
          size="extraSmall"
          label="撤销上一张"
          disabled={history().length === 0}
          accessibilityLabel={history().length === 0 ? "撤销上一张（无历史）" : "撤销上一张"}
          onPress={undoCard}
        />
        <Button
          testID="stack-lab-next"
          variant="tonal"
          size="extraSmall"
          label="切换下一张"
          accessibilityLabel="切换下一张演示卡片"
          onPress={nextCard}
        />
        <Button
          testID="stack-lab-expand"
          variant="outlined"
          size="extraSmall"
          label={expanded() ? "收起堆叠" : "展开多卡"}
          accessibilityLabel={expanded() ? "收起多卡展开视图" : "展开多卡视图"}
          onPress={() => expanded.update((v) => !v)}
        />
        <Button
          testID="stack-lab-reset"
          variant="text"
          size="extraSmall"
          label="重置队列"
          accessibilityLabel="重置演示队列"
          onPress={resetQueue}
        />
      </View>
    </Card>
  );

  if (props.embedded) {
    return stageCard;
  }

  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View
        testID="stack-lab-page"
        accessibilityLabel="卡片栈回顾原型页"
        style={{ padding: 20, rowGap: 14, maxWidth: 720 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
          {props.onBack ? (
            <Button
              testID="stack-lab-back"
              variant="tonal"
              size="extraSmall"
              label="返回"
              accessibilityLabel="返回上一页"
              onPress={props.onBack}
            />
          ) : null}
          <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
            <Text style={{ fontSize: 22, fontWeight: "700", color: scheme().onSurface }}>
              卡片栈回顾原型
            </Text>
            <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
              空间堆叠交互预览 · 下拉短拖切卡 / 深拉展开多卡
            </Text>
          </View>
        </View>

        {stageCard}

        <Chip
          variant="filter"
          testID="stack-lab-mode-toggle"
          label={stackModeEnabled ? "已启用卡片栈默认模式" : "在快速回顾中启用卡片栈模式"}
          selected={stackModeEnabled}
          accessibilityLabel="切换快速回顾默认卡片栈模式"
          onPress={() => {
            const next = !stackModeEnabled;
            localStackMode.set(next);
            props.onStackModeChange?.(next);
          }}
        />
      </View>
    </Scroll>
  );
}
