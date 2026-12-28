// vendor/ptilo/flutter/lib/features/reader/ptilo_novel_reader_view.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { Each, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip, Icon, IconButton } from "nsh-m3";
import {
  ARROW_BACK,
  CHEVRON_LEFT,
  CHEVRON_RIGHT,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export interface PtiloNovelChapterItem {
  readonly id: string;
  readonly title: string;
  readonly content: string;
}

export interface PtiloNovelReaderViewProps {
  /** Novel title displayed in the header bar. */
  title?: string;
  /** Optional author label. */
  author?: string;
  /** Ordered chapter list for fallback reading mode. */
  chapters?: readonly PtiloNovelChapterItem[];
  /** Zero-based initial chapter index. */
  initialChapterIndex?: number;
  /** Initial body font size in sp/dp. */
  initialFontSize?: number;
  /** Optional external Fushi novel reader host slot. */
  renderFushiHost?: () => unknown;
  /** Callback invoked when active chapter changes. */
  onChapterChange?: (index: number) => void;
  /** Callback invoked when user taps back. */
  onBack?: () => void;
  /** Optional bottom safe-area inset in dp. */
  safeAreaBottom?: number;
}

/**
 * Fallback novel reader (`_PtiloNovelReaderViewState._buildFallbackReader`).
 */
export function Tree__PtiloNovelReaderViewState__buildFallbackReader(
  props: PtiloNovelReaderViewProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const chapters = () => props.chapters ?? [];
  const total = () => chapters().length;
  const chapterIndex = signal(
    Math.max(0, Math.min(props.initialChapterIndex ?? 0, Math.max(0, (props.chapters?.length ?? 1) - 1))),
  );
  const fontSize = signal(Math.max(12, Math.min(28, props.initialFontSize ?? 16)));

  const currentChapter = () => chapters()[chapterIndex()];
  const paragraphs = () => {
    const raw = currentChapter()?.content ?? "";
    return raw
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  };

  const goTo = (next: number) => {
    if (total() <= 0) return;
    const clamped = Math.max(0, Math.min(next, total() - 1));
    chapterIndex.set(clamped);
    props.onChapterChange?.(clamped);
  };

  return (
    <View
      testID="ptilo-novel-fallback-reader"
      accessibilityLabel={`小说回退阅读器 ${props.title ?? ""}`}
      class="w-full h-full flex-col"
      style={{ backgroundColor: theme().colors.surface }}
    >
      {/* Header bar */}
      <View
        class="flex-row items-center gap-[8px]"
        style={{
          paddingHorizontal: 12,
          paddingVertical: 8,
          backgroundColor: theme().colors.surfaceContainerHigh,
        }}
      >
        {props.onBack ? (
          <IconButton
            testID="novel-reader-back-btn"
            size="small"
            tooltip="返回"
            icon={<Icon source={ARROW_BACK} size={20} color="onSurface" />}
            onPress={props.onBack}
          />
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            class="text-[14px] font-bold truncate"
            style={{ color: theme().colors.onSurface }}
          >
            {props.title ?? "小说阅读"}
          </Text>
          {props.author ? (
            <Text
              class="text-[11px] truncate"
              style={{ color: theme().colors.onSurfaceVariant }}
            >
              {props.author}
            </Text>
          ) : null}
        </View>
        <View class="flex-row items-center gap-[4px]">
          <Button
            variant="outlined"
            size="small"
            label="A-"
            onPress={() => fontSize.update((v) => Math.max(12, v - 2))}
          />
          <Chip variant="assist" label={`${fontSize()}`} />
          <Button
            variant="outlined"
            size="small"
            label="A+"
            onPress={() => fontSize.update((v) => Math.min(28, v + 2))}
          />
        </View>
      </View>

      {/* Body content */}
      <Scroll style={{ flex: 1 }}>
        {total() === 0 ? (
          <View class="w-full items-center justify-center p-[24px]">
            <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
              <View class="p-[18px] items-center gap-[6px]">
                <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                  暂无可阅读章节
                </Text>
                <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  请先导入本地文本或等待后端同步小说正文。
                </Text>
              </View>
            </Card>
          </View>
        ) : (
          <View class="flex-col gap-[12px]" style={{ paddingHorizontal: 20, paddingVertical: 16 }}>
            <Text
              class="text-[18px] font-bold"
              style={{ color: theme().colors.onSurface }}
            >
              {currentChapter()?.title ?? `第 ${chapterIndex() + 1} 章`}
            </Text>
            <Each items={paragraphs()} key={(item, idx) => `p_${idx}_${item.slice(0, 12)}`}>
              {(para) => (
                <Text
                  style={{
                    color: theme().colors.onSurface,
                    fontSize: fontSize(),
                    lineHeight: Math.round(fontSize() * 1.75),
                  }}
                >
                  {para()}
                </Text>
              )}
            </Each>
          </View>
        )}
      </Scroll>

      {/* Bottom chapter navigation */}
      {total() > 0 ? (
        <View
          class="flex-row items-center justify-between gap-[12px]"
          style={{
            paddingHorizontal: 14,
            paddingTop: 8,
            paddingBottom: Math.max(10, props.safeAreaBottom ?? 0),
            backgroundColor: theme().colors.surfaceContainerHigh,
          }}
        >
          <IconButton
            testID="novel-prev-chapter-btn"
            size="small"
            tooltip="上一章"
            disabled={chapterIndex() <= 0}
            icon={<Icon source={CHEVRON_LEFT} size={20} color="onSurface" />}
            onPress={() => goTo(chapterIndex() - 1)}
          />
          <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSurface }}>
            {`${chapterIndex() + 1} / ${total()}`}
          </Text>
          <IconButton
            testID="novel-next-chapter-btn"
            size="small"
            tooltip="下一章"
            disabled={chapterIndex() >= total() - 1}
            icon={<Icon source={CHEVRON_RIGHT} size={20} color="onSurface" />}
            onPress={() => goTo(chapterIndex() + 1)}
          />
        </View>
      ) : null}
    </View>
  );
}

/**
 * Primary novel reader entry delegating to Fushi host when provided (`_PtiloNovelReaderViewState.build`).
 */
export function Tree__PtiloNovelReaderViewState_build(
  props: PtiloNovelReaderViewProps = {},
) {
  if (props.renderFushiHost) {
    return <View class="w-full h-full">{props.renderFushiHost() as any}</View>;
  }
  return <Tree__PtiloNovelReaderViewState__buildFallbackReader {...props} />;
}

export const PtiloNovelReaderView = Tree__PtiloNovelReaderViewState_build;
