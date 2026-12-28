/**
 * NSH Reader pane embedded inside `WulfperlSkwirTabView`.
 *
 * Wraps `RossiReaderView` (`@venire/reader-kit/rossi`) with:
 * - Prev/Next book actions from Rossi's `bookNavigationJson` / sibling archives
 * - Return-context exit (`onClose`) restoring either native Skwir NSView or
 *   the fallback browser pane
 * - Local Skwir tag editor bar (`editLocalTag`)
 */

import { Text, View } from "nsh";
import { Input } from "nsh/base";
import {
  RossiReaderView,
  type RossiExternalActionItem,
  type RossiImageDetailPayload,
  type RossiPrefetchTask,
} from "../../packages/reader-kit/src/rossi";
import type { SkwirBookNavigation } from "./skwirOpenContract";
import {
  buildRossiReaderPages,
  formatSkwirReaderSubtitle,
} from "./skwirReaderBridge";
import type {
  SkwirDisplayTag,
  WulfperlRenderedPage,
  WulfperlSourceInfo,
} from "./wulfperlBackend";

export interface WulfperlSkwirReaderPaneProps {
  readonly source: WulfperlSourceInfo;
  readonly currentPageIndex: number;
  readonly epoch: number;
  readonly bookNavigation: SkwirBookNavigation | null;
  readonly renderedPages: Readonly<Record<number, WulfperlRenderedPage>>;
  readonly readerLoading: boolean;
  readonly readerError: string | null;
  readonly newTagDraft: string;
  readonly tagEditFeedback: string | null;
  readonly colors: {
    readonly cardBg: string;
    readonly borderColor: string;
    readonly surfaceHigh: string;
    readonly textPrimary: string;
    readonly textMuted: string;
    readonly accent: string;
    readonly accentSoft: string;
  };
  readonly onClose: () => void;
  readonly onPageChange: (nextIndex: number) => void;
  readonly onPrefetchRequest: (tasks: readonly RossiPrefetchTask[], epoch: number) => void;
  readonly onStepBook: (delta: -1 | 1) => void;
  readonly onTagDraftChange: (value: string) => void;
  readonly onAddTag: () => void;
  readonly onRemoveTag: (tag: SkwirDisplayTag) => void;
  readonly onImageTapDetail?: (payload: RossiImageDetailPayload) => void;
}

export function WulfperlSkwirReaderPane(props: WulfperlSkwirReaderPaneProps) {
  const { source, currentPageIndex, bookNavigation, colors } = props;
  const currentRendered = props.renderedPages[currentPageIndex];
  const pages = buildRossiReaderPages(source, props.renderedPages);

  const externalActions: RossiExternalActionItem[] = [];
  if (bookNavigation && bookNavigation.items.length > 1) {
    if (bookNavigation.currentIndex > 0) {
      externalActions.push({
        id: "skwir-prev-book",
        label: "上一本",
        tooltip: `切换到第 ${bookNavigation.currentIndex} 本`,
        onPress: () => props.onStepBook(-1),
      });
    }
    if (bookNavigation.currentIndex < bookNavigation.items.length - 1) {
      externalActions.push({
        id: "skwir-next-book",
        label: "下一本",
        tooltip: `切换到第 ${bookNavigation.currentIndex + 2} 本`,
        onPress: () => props.onStepBook(1),
      });
    }
  }

  return (
    <View testID="wulfperl-skwir-reader" class="flex-1 flex-col overflow-hidden">
      {props.readerError ? (
        <View
          class="px-[14px] py-[8px] flex-row items-center justify-between gap-[8px]"
          style={{ backgroundColor: "#D9304E" }}
        >
          <Text class="text-[12px] leading-[16px] font-semibold" style={{ color: "#FFFFFF" }}>
            {props.readerError}
          </Text>
          <View
            role="button"
            onPress={props.onClose}
            class="px-[10px] py-[4px] rounded-[8px]"
            style={{ backgroundColor: "rgba(0,0,0,0.28)" }}
          >
            <Text class="text-[11px] leading-[14px] font-bold" style={{ color: "#FFFFFF" }}>
              返回
            </Text>
          </View>
        </View>
      ) : null}

      <View class="flex-1 overflow-hidden">
        <RossiReaderView
          title={source.name}
          subtitle={formatSkwirReaderSubtitle(
            source,
            currentPageIndex,
            bookNavigation,
            currentRendered,
          )}
          pages={pages}
          epoch={props.epoch}
          initialPageIndex={currentPageIndex}
          externalActions={externalActions}
          onBack={props.onClose}
          onPageChange={props.onPageChange}
          onPrefetchRequest={props.onPrefetchRequest}
          onImageTapDetail={props.onImageTapDetail}
        />
      </View>

      <View
        class="px-[14px] py-[8px] flex-row items-center gap-[8px] flex-wrap"
        style={{
          backgroundColor: colors.cardBg,
          borderTopWidth: 1,
          borderColor: colors.borderColor,
        }}
      >
        <Text class="text-[11px] leading-[14px] font-bold" style={{ color: colors.textMuted }}>
          Skwir 标签:
        </Text>
        {source.tags.map((t) => (
          <View
            role="button"
            onPress={() => props.onRemoveTag(t)}
            class="px-[8px] py-[3px] rounded-full"
            style={{ backgroundColor: colors.surfaceHigh }}
          >
            <Text class="text-[11px] leading-[14px]" style={{ color: colors.textPrimary }}>
              {`#${t.short || t.text} ×`}
            </Text>
          </View>
        ))}
        <Input
          value={props.newTagDraft}
          onChange={(e) => props.onTagDraftChange(e.value)}
          onSubmit={props.onAddTag}
          placeholder="新增本地标签…"
          class="h-[26px] w-[140px] px-[8px] rounded-[7px] text-[11px]"
          style={{ backgroundColor: colors.surfaceHigh, color: colors.textPrimary }}
        />
        <View
          role="button"
          onPress={props.onAddTag}
          class="h-[26px] px-[10px] rounded-[7px] items-center justify-center"
          style={{ backgroundColor: colors.accentSoft }}
        >
          <Text class="text-[11px] leading-[14px] font-bold" style={{ color: colors.accent }}>
            打标签
          </Text>
        </View>
        {props.readerLoading ? (
          <Text class="text-[11px] leading-[14px]" style={{ color: colors.textMuted }}>
            解码中…
          </Text>
        ) : null}
        {props.tagEditFeedback ? (
          <Text class="text-[11px] leading-[14px]" style={{ color: colors.textMuted }}>
            {props.tagEditFeedback}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
