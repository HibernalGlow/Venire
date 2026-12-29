import { Text, View } from "nsh";
import { Input } from "nsh/base";
import { Button } from "nsh-m3";
import type { RossiImageDetailPayload } from "../../packages/reader-kit/src/rossi";
import type { SkwirReaderLaunchRequest } from "./skwirReaderBridge";
import type { SkwirDisplayTag, WulfperlSourceInfo } from "./wulfperlBackend";
import { PtiloReaderHost } from "./PtiloReaderHost";

export interface WulfperlSkwirReaderPaneProps {
  readonly request: SkwirReaderLaunchRequest;
  readonly source: () => WulfperlSourceInfo | null;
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
  readonly onStepBook: (delta: -1 | 1) => void;
  readonly onTagDraftChange: (value: string) => void;
  readonly onAddTag: () => void;
  readonly onRemoveTag: (tag: SkwirDisplayTag) => void;
  readonly onImageTapDetail?: (payload: RossiImageDetailPayload) => void;
}

export function WulfperlSkwirReaderPane(props: WulfperlSkwirReaderPaneProps) {
  const { request, colors } = props;
  const nav = request.bookNavigation;
  const footer = (
      <View
        testID="wulfperl-skwir-reader"
        class="px-[14px] py-[8px] flex-row items-center gap-[8px] flex-wrap"
        style={{
          backgroundColor: colors.cardBg,
          borderTopWidth: 1,
          borderColor: colors.borderColor,
        }}
      >
        {nav && nav.currentIndex > 0 ? <Button label="上一本" variant="text" onPress={() => props.onStepBook(-1)} /> : null}
        {nav && nav.currentIndex + 1 < nav.items.length ? <Button label="下一本" variant="text" onPress={() => props.onStepBook(1)} /> : null}
        <Text class="text-[11px] leading-[14px] font-bold" style={{ color: colors.textMuted }}>
          Skwir 标签:
        </Text>
        {props.source()?.tags.map((t) => (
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
        {props.tagEditFeedback ? (
          <Text class="text-[11px] leading-[14px]" style={{ color: colors.textMuted }}>
            {props.tagEditFeedback}
          </Text>
        ) : null}
      </View>
  );
  return (
    <PtiloReaderHost
      launch={{
        title: request.source.split("/").pop() ?? request.source,
        source: {kind: "local", path: request.source, initialPageName: request.initialPageName},
      }}
      footer={footer}
      onPageChange={props.onPageChange}
      onClose={props.onClose}
    />
  );
}
