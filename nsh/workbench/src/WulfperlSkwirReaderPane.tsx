import { skwirMediaLaunch } from "./skwirMedia";
import { Text, View } from "nsh";
import { Input } from "nsh/base";
import { Button } from "nsh-m3";
import type { RossiImageDetailPayload } from "../../packages/reader-kit/src/rossi";
import type { SkwirReaderLaunchRequest } from "./skwirReaderBridge";
import type { SkwirDisplayTag, WulfperlSourceInfo } from "./wulfperlBackend";
import { PtiloReaderHost } from "./PtiloReaderHost";

export interface WulfperlSkwirReaderPaneProps {
  readonly compact?: boolean;
  readonly request: SkwirReaderLaunchRequest;
  readonly siblings?: readonly import("./wulfperlBackend").WulfperlFileEntry[];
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
  const path = request.initialPageName ?
    request.source.replace(/\/$/,"")+"/"+request.initialPageName : request.source;
  const media = skwirMediaLaunch(path, request.mediaPaths?.map(path=>({
    path, isImage:true, isVideo:false, isDir:false,
  })) ?? props.siblings ?? []);
  const hasTagDraft = props.newTagDraft.trim().length > 0;
  const footer = (
    <View
      testID="wulfperl-skwir-reader"
      accessibilityLabel="阅读器底部操作栏与 Skwir 标签"
      class={props.compact ? "px-[10px] py-[8px] flex-row items-center gap-[8px] flex-wrap" : "px-[14px] py-[10px] flex-row items-center gap-[10px] flex-wrap"}
      style={{
        backgroundColor: colors.cardBg,
        borderTopWidth: 1,
        borderColor: colors.borderColor,
      }}
    >
      {nav && nav.items.length > 0 ? (
        <View
          class="flex-row items-center gap-[6px] pr-[10px]"
          style={{
            borderRightWidth: props.compact ? 0 : 1,
            borderColor: colors.borderColor,
            flexShrink: 0,
          }}
        >
          {nav.currentIndex > 0 ? (
            <Button
              label="上一本"
              variant="text"
              accessibilityLabel="切换到上一本"
              onPress={() => props.onStepBook(-1)}
            />
          ) : null}
          <View
            accessibilityLabel={`第 ${nav.currentIndex + 1} 本，共 ${nav.items.length} 本`}
            class="px-[8px] py-[3px] rounded-full"
            style={{
              backgroundColor: colors.surfaceHigh,
              borderWidth: 1,
              borderColor: colors.borderColor,
              flexShrink: 0,
            }}
          >
            <Text class="text-[11px] leading-[15px]" style={{ color: colors.textMuted }}>
              {`${nav.currentIndex + 1} / ${nav.items.length}`}
            </Text>
          </View>
          {nav.currentIndex + 1 < nav.items.length ? (
            <Button
              label="下一本"
              variant="text"
              accessibilityLabel="切换到下一本"
              onPress={() => props.onStepBook(1)}
            />
          ) : null}
        </View>
      ) : null}

      <View
        class="flex-row items-center gap-[6px] flex-wrap"
        style={{ minWidth: 0, flexShrink: 1 }}
      >
        <Text
          class="text-[11px] leading-[15px] font-bold mr-[2px]"
          style={{ color: colors.textMuted, flexShrink: 0 }}
        >
          Skwir 标签
        </Text>
        {(() => {
          const source = props.source();
          const tags = source?.tags ?? [];
          if (!source) {
            return (
              <View
                accessibilityLabel="当前未读取到书籍标签信息，请稍后重试"
                class="px-[9px] py-[4px] rounded-full"
                style={{
                  backgroundColor: colors.surfaceHigh,
                  borderWidth: 1,
                  borderColor: colors.borderColor,
                  minWidth: 0,
                  flexShrink: 1,
                }}
              >
                <Text
                  class="text-[11px] leading-[15px]"
                  style={{ color: colors.textMuted, minWidth: 0 }}
                >
                  未读取到标签信息，请稍后重试
                </Text>
              </View>
            );
          }
          if (tags.length === 0) {
            return (
              <View
                accessibilityLabel="当前暂无 Skwir 标签，可输入后点击打标签添加"
                class="px-[9px] py-[4px] rounded-full"
                style={{
                  backgroundColor: colors.surfaceHigh,
                  borderWidth: 1,
                  borderColor: colors.borderColor,
                  minWidth: 0,
                  flexShrink: 1,
                }}
              >
                <Text
                  class="text-[11px] leading-[15px]"
                  style={{ color: colors.textMuted, minWidth: 0 }}
                >
                  暂无标签，输入后可添加
                </Text>
              </View>
            );
          }
          return tags.map((t) => {
            const label = t.short || t.text;
            return (
              <View
                role="button"
                accessibilityLabel={`移除标签 ${label}`}
                onPress={() => props.onRemoveTag(t)}
                class="px-[9px] py-[4px] rounded-full flex-row items-center gap-[4px]"
                style={{
                  backgroundColor: colors.surfaceHigh,
                  borderWidth: 1,
                  borderColor: colors.borderColor,
                  minWidth: 0,
                  maxWidth: "100%",
                }}
              >
                <Text
                  class="text-[11px] leading-[15px]"
                  style={{ color: colors.textPrimary, minWidth: 0, flexShrink: 1 }}
                >
                  {`#${label}`}
                </Text>
                <Text
                  class="text-[11px] leading-[15px]"
                  style={{ color: colors.textMuted, flexShrink: 0 }}
                >
                  ×
                </Text>
              </View>
            );
          });
        })()}
      </View>

      <View
        class={props.compact ? "w-full flex-row items-center gap-[6px] flex-wrap" : "flex-row items-center gap-[6px] flex-wrap"}
        style={{ minWidth: 0, flexShrink: 1 }}
      >
        <Input
          value={props.newTagDraft}
          accessibilityLabel="新增本地标签输入框"
          onChange={(e) => props.onTagDraftChange(e.value)}
          onSubmit={props.onAddTag}
          placeholder="新增本地标签…"
          class={props.compact ? "flex-1 h-[30px] px-[10px] rounded-[8px] text-[11px]" : "h-[28px] w-[156px] px-[10px] rounded-[8px] text-[11px]"}
          style={{
            backgroundColor: colors.surfaceHigh,
            borderWidth: 1,
            borderColor: colors.borderColor,
            color: colors.textPrimary,
            minWidth: 0,
            maxWidth: "100%",
            flexShrink: 1,
          }}
        />
        <View
          role="button"
          accessibilityLabel="添加本地标签"
          accessibilityState={{ disabled: !hasTagDraft }}
          onPress={props.onAddTag}
          class="h-[28px] px-[12px] rounded-[8px] items-center justify-center"
          style={{
            backgroundColor: colors.accentSoft,
            borderWidth: 1,
            borderColor: colors.accent,
            flexShrink: 0,
            opacity: hasTagDraft ? 1 : 0.6,
          }}
        >
          <Text class="text-[11px] leading-[15px] font-bold" style={{ color: colors.accent }}>
            打标签
          </Text>
        </View>
        {props.tagEditFeedback ? (
          <View
            accessibilityLabel={`标签操作反馈：${props.tagEditFeedback}`}
            class="px-[8px] py-[4px] rounded-[6px]"
            style={{
              backgroundColor: colors.surfaceHigh,
              borderWidth: 1,
              borderColor: colors.borderColor,
              minWidth: 0,
              flexShrink: 1,
            }}
          >
            <Text
              class="text-[11px] leading-[15px]"
              style={{ color: colors.textMuted, minWidth: 0 }}
            >
              {props.tagEditFeedback}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
  return (
    <PtiloReaderHost
      launch={media ?? {
        title: request.source.split("/").pop() ?? request.source,
        source: { kind: "local", path: request.source, initialPageName: request.initialPageName },
      }}
      footer={footer}
      onPageChange={props.onPageChange}
      onClose={props.onClose}
    />
  );
}
