/**
 * Atomic 1:1 adapter for `PtiloStackReviewPlaygroundPane`
 * (`vendor/ptilo/flutter/lib/features/quick_review/ptilo_stack_review_playground_pane.dart`).
 */

import { signal, Text, View } from "nsh";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import { DownloadGlyph } from "../downloads/DownloadGlyph";
import { getDownloadScheme } from "../downloads/ptilo_download_models";

export interface StackPlaygroundSample {
  readonly title: string;
  readonly artist: string;
  readonly bookmarks: number;
  readonly pages: number;
  readonly tags: readonly string[];
  readonly topColor: string;
}

export const K_STACK_PLAYGROUND_SAMPLES: readonly StackPlaygroundSample[] = [
  { title: "云海天台与白羽", artist: "雾屿", bookmarks: 6840, pages: 4, tags: ["#原创", "#光影", "#云海"], topColor: "#285560" },
  { title: "雨后车站与青柠苏打", artist: "街子まき", bookmarks: 4120, pages: 2, tags: ["#夏", "#透明感", "#日常"], topColor: "#355C4C" },
  { title: "星轨观测台 · 凌晨三点", artist: "澄川", bookmarks: 5390, pages: 6, tags: ["#星空", "#风景", "#厚涂"], topColor: "#2E435A" },
  { title: "白面鸮的午后书房", artist: "纸风车工作室", bookmarks: 7910, pages: 3, tags: ["#白面鸮", "#室内", "#阳光"], topColor: "#475B38" },
  { title: "潮汐与白色草帽", artist: "汐月", bookmarks: 3680, pages: 1, tags: ["#海边", "#少女", "#水彩"], topColor: "#2D5D66" },
  { title: "旧电车穿过银杏道", artist: "チャイ", bookmarks: 2950, pages: 5, tags: ["#秋", "#街景", "#暖光"], topColor: "#5D4C2F" },
  { title: "雾霭森林与提灯少女", artist: "森下", bookmarks: 6210, pages: 2, tags: ["#奇幻", "#森林", "#光影"], topColor: "#2D4F40" },
  { title: "初雪落下的玻璃温室", artist: "白露", bookmarks: 4870, pages: 3, tags: ["#雪景", "#植物", "#氛围"], topColor: "#39505C" },
];

export interface PtiloStackReviewPlaygroundPaneProps {
  readonly isDark: () => boolean;
  readonly embedded?: boolean;
  readonly onBack?: () => void;
  readonly onStackModeChanged?: (enabled: boolean) => void;
  readonly testID?: string;
}

export function PtiloStackReviewPlaygroundPaneAdapter(props: PtiloStackReviewPlaygroundPaneProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const onCardInk = () =>
    props.isDark()
      ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurface
      : VENIRE_EXPRESSIVE_SURFACES.light.onPrimary;
  const index = signal(0);
  const history = signal<number[]>([]);
  const expanded = signal(false);
  const bookmarked = signal(false);
  const stackModeEnabled = signal(false);

  const sample = () => K_STACK_PLAYGROUND_SAMPLES[index()];
  const progressPct = () =>
    Math.min(100, Math.round((history().length / K_STACK_PLAYGROUND_SAMPLES.length) * 100));

  const nextCard = () => {
    history.update((h) => [...h, index()]);
    index.set((index() + 1) % K_STACK_PLAYGROUND_SAMPLES.length);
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

  const renderStageCard = () => (
    <View
      testID={props.testID ?? "stack_review_playground_pane"}
      style={{
        padding: 16,
        borderRadius: 24,
        backgroundColor: scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "800", color: scheme().onSurface }}>交互测试区</Text>
          <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
            向下轻拖切下一张，深拉超过 68% 展开多卡
          </Text>
        </View>
        <View
          testID="playground_phase_pill"
          style={{ paddingHorizontal: 11, paddingVertical: 4, borderRadius: 999, backgroundColor: scheme().primaryContainer }}
        >
          <Text style={{ fontSize: 11, fontWeight: "800", color: scheme().onPrimaryContainer }}>
            {expanded() ? "多卡展开" : "单卡收起"}
          </Text>
        </View>
      </View>

      {/* Active Preview Card */}
      <View
        testID="playground_active_card"
        style={{
          padding: 16,
          minHeight: expanded() ? 196 : 164,
          borderRadius: 22,
          backgroundColor: sample().topColor,
          justifyContent: "space-between",
          rowGap: 12,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.42)" }}>
            <Text style={{ fontSize: 11, fontWeight: "800", color: onCardInk() }}>{`${sample().pages}P`}</Text>
          </View>
          <View
            testID="playground_like_btn"
            role="button"
            onPress={() => bookmarked.update((v) => !v)}
            style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.38)" }}
          >
            <Text style={{ fontSize: 11, fontWeight: "700", color: onCardInk() }}>
              {bookmarked() ? "已收藏" : "收藏"}
            </Text>
          </View>
        </View>

        <View style={{ rowGap: 4 }}>
          <Text style={{ fontSize: 17, fontWeight: "800", color: onCardInk() }}>{sample().title}</Text>
          <Text style={{ fontSize: 11, color: "rgba(255,255,255,0.86)" }}>
            {`画师 · ${sample().artist} · 收藏 ${sample().bookmarks}`}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 4, marginTop: 4 }}>
            <Each of={sample().tags} key={(t) => t}>
              {(tag) => (
                <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.16)" }}>
                  <Text style={{ fontSize: 10, fontWeight: "600", color: onCardInk() }}>{tag()}</Text>
                </View>
              )}
            </Each>
          </View>
        </View>
      </View>

      {/* Lab Status Pills */}
      <View testID="playground_status_pills" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}>
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
            {`当前 ${index() + 1}/${K_STACK_PLAYGROUND_SAMPLES.length}`}
          </Text>
        </View>
        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}>
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
            {`历史 ${history().length}`}
          </Text>
        </View>
        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}>
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>
            {`进度 ${progressPct()}%`}
          </Text>
        </View>
      </View>

      {/* Controls */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
        <View
          testID="playground_undo_btn"
          role="button"
          onPress={undoCard}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 999,
            backgroundColor: scheme().secondaryContainer,
            opacity: history().length > 0 ? 1 : 0.45,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>撤销上一张</Text>
        </View>
        <View
          testID="playground_next_btn"
          role="button"
          onPress={nextCard}
          style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>切换下一张</Text>
        </View>
        <View
          testID="playground_expand_btn"
          role="button"
          onPress={() => expanded.update((v) => !v)}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: scheme().outlineVariant,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>
            {expanded() ? "收起堆叠" : "展开多卡"}
          </Text>
        </View>
        <View
          testID="playground_reset_btn"
          role="button"
          onPress={resetQueue}
          style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>重置队列</Text>
        </View>
      </View>
    </View>
  );

  if (props.embedded) return renderStageCard();

  return (
    <View style={{ flexDirection: "column", rowGap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
        {props.onBack ? (
          <View
            testID="playground_back_btn"
            role="button"
            onPress={props.onBack}
            style={{
              width: 34,
              height: 34,
              borderRadius: 999,
              backgroundColor: scheme().secondaryContainer,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <DownloadGlyph name="close" size={15} color={() => scheme().onSecondaryContainer} />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: "800", color: scheme().onSurface }}>卡片栈回顾原型</Text>
          <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
            空间堆叠交互预览 · 下拉短拖切卡 / 深拉展开多卡
          </Text>
        </View>
      </View>

      {renderStageCard()}

      <View
        testID="playground_stack_mode_toggle"
        role="button"
        onPress={() => {
          const next = !stackModeEnabled();
          stackModeEnabled.set(next);
          props.onStackModeChanged?.(next);
        }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          padding: 12,
          borderRadius: 16,
          backgroundColor: scheme().surfaceContainerLow,
          borderWidth: 1,
          borderColor: scheme().outlineVariant,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().onSurface }}>
            在快速回顾中启用卡片栈模式
          </Text>
          <Text style={{ fontSize: 10, color: scheme().onSurfaceVariant }}>
            开启后快速回顾默认使用卡片栈空间视图
          </Text>
        </View>
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: stackModeEnabled() ? scheme().primaryContainer : scheme().surfaceContainerHigh,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: stackModeEnabled() ? scheme().onPrimaryContainer : scheme().onSurfaceVariant,
            }}
          >
            {stackModeEnabled() ? "已开启" : "已关闭"}
          </Text>
        </View>
      </View>
    </View>
  );
}
