// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_external_detail_widgets.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloExternalPostNote {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly body: string;
  readonly plainBody: string;
}

export interface PtiloCloudLinkItem {
  readonly url: string;
  readonly service: string;
  readonly title: string;
  readonly directStreamUrl?: string;
  readonly detectedCode?: string;
}

export interface PtiloArtistCommentary {
  readonly postId: string;
  readonly originalTitle: string;
  readonly originalDescription: string;
  readonly translatedTitle: string;
  readonly translatedDescription: string;
  readonly originalMarkdown: string;
  readonly translatedMarkdown: string;
}

export function PtiloDtextRichView(props: {
  readonly markdown?: string;
  readonly maxLines?: number;
}) {
  const theme = useVenireExpressiveTheme();
  const rawLines = (props.markdown ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);
  const lines =
    props.maxLines != null && rawLines.length > props.maxLines
      ? rawLines.slice(0, props.maxLines)
      : rawLines;
  if (lines.length === 0) return null;

  return (
    <View style={{ flexDirection: "column", gap: 3, minWidth: 0 }}>
      <Each of={lines} key={(line, idx) => `dtext_${idx}_${line.slice(0, 12)}`}>
        {(line) => {
          const isQuote = line.startsWith("> ");
          const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
          const display = headingMatch ? headingMatch[2] : isQuote ? line.slice(2) : line;
          return (
            <View
              style={() => ({
                paddingLeft: isQuote ? 8 : 0,
                paddingVertical: headingMatch ? 2 : 1,
                borderRadius: isQuote ? 4 : 0,
                borderLeftWidth: isQuote ? 2 : 0,
                borderLeftColor: isQuote ? theme().scheme.outlineVariant : "transparent",
                backgroundColor: isQuote
                  ? theme().scheme.surfaceContainerHigh
                  : "transparent",
                minWidth: 0,
              })}
            >
              <Text
                style={() => ({
                  fontSize: headingMatch ? 14 : 12,
                  fontWeight: headingMatch ? "800" : "400",
                  flexShrink: 1,
                  color: isQuote
                    ? theme().scheme.onSurfaceVariant
                    : theme().scheme.onSurface,
                })}
              >
                {display}
              </Text>
            </View>
          );
        }}
      </Each>
    </View>
  );
}

export function PtiloNotesOverlayLayer(props: {
  readonly notes?: readonly PtiloExternalPostNote[];
  readonly children?: unknown;
}) {
  const theme = useVenireExpressiveTheme();
  const visible = signal(true);
  const activeId = signal<string | null>(null);
  const notes = props.notes ?? [];
  if (notes.length === 0) return <View style={{ flex: 1 }}>{props.children}</View>;

  const activeNote = () => notes.find((n) => n.id === activeId()) ?? null;

  return (
    <View style={{ flex: 1, flexDirection: "column", gap: 8, minWidth: 0 }}>
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <Pressable
          accessibilityLabel={visible() ? `隐藏注释（共 ${notes.length} 条）` : `显示注释（共 ${notes.length} 条）`}
          accessibilityState={{ expanded: visible(), selected: visible() }}
          onPress={() => {
            const next = !visible();
            visible.set(next);
            if (!next) activeId.set(null);
          }}
          style={() => ({
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            backgroundColor: visible()
              ? theme().scheme.primaryContainer
              : theme().scheme.surfaceContainerHigh,
          })}
        >
          <DetailGlyph
            name="translate"
            size={14}
            color={() =>
              visible()
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurfaceVariant
            }
          />
          <Text
            style={() => ({
              fontSize: 11,
              fontWeight: "700",
              flexShrink: 1,
              color: visible()
                ? theme().scheme.onPrimaryContainer
                : theme().scheme.onSurfaceVariant,
            })}
          >
            {`注释 ${notes.length}`}
          </Text>
        </Pressable>
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>{props.children}</View>

      <Show when={() => visible()}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each of={notes} key={(n, idx) => `${n.id}_${idx}`}>
            {(note, idx) => (
              <Chip
                variant={activeId() === note.id ? "filter" : "assist"}
                selected={activeId() === note.id}
                label={`#${idx + 1}`}
                onPress={() => activeId.set(activeId() === note.id ? null : note.id)}
              />
            )}
          </Each>
        </View>
      </Show>

      <Show when={() => visible() && activeNote() !== null}>
        <Card
          variant="filled"
          radius={16}
          containerColor={theme().scheme.surfaceContainerHighest}
        >
          <View style={{ padding: 10, flexDirection: "row", alignItems: "flex-start", gap: 8, minWidth: 0 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <PtiloDtextRichView
                markdown={activeNote()?.plainBody || activeNote()?.body || ""}
              />
            </View>
            <Pressable
              accessibilityLabel="关闭注释"
              accessibilityState={{ selected: false }}
              onPress={() => activeId.set(null)}
              style={{ flexShrink: 0, padding: 2 }}
            >
              <DetailGlyph name="close" size={16} color={() => theme().scheme.onSurfaceVariant} />
            </Pressable>
          </View>
        </Card>
      </Show>
    </View>
  );
}

const SERVICE_NAMES: Record<string, string> = {
  google_drive: "Google Drive",
  mega: "MEGA",
  dropbox: "Dropbox",
  pixeldrain: "Pixeldrain",
  catbox: "Catbox",
  mediafire: "MediaFire",
  gofile: "GoFile",
  terabox: "TeraBox",
  generic_video: "直链视频",
};

function formatCloudServiceLabel(service: string): string {
  const key = service.trim().toLowerCase();
  return SERVICE_NAMES[key] ?? "外部网盘";
}

export function PtiloCloudLinksBentoCard(props: {
  readonly links?: readonly PtiloCloudLinkItem[];
  readonly onOpenUrl?: (url: string) => void;
  readonly onCopyCode?: (code: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const links = props.links ?? [];
  if (links.length === 0) return null;

  return (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 12, flexDirection: "column", gap: 8, minWidth: 0 }}>
        <Text
          style={() => ({
            fontSize: 13,
            fontWeight: "700",
            flexShrink: 1,
            color: theme().scheme.onSurface,
          })}
        >
          {`云盘外链与附件 · ${links.length}`}
        </Text>
        <Each of={links} key={(item, idx) => `${item.url}_${idx}`}>
          {(item) => {
            const label = item.title.trim() || formatCloudServiceLabel(item.service);
            return (
              <View
                style={() => ({
                  padding: 10,
                  borderRadius: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  backgroundColor: theme().scheme.surfaceContainerHigh,
                  minWidth: 0,
                })}
              >
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Text
                    style={() => ({
                      fontSize: 12,
                      fontWeight: "700",
                      flexShrink: 1,
                      color: theme().scheme.onSurface,
                    })}
                  >
                    {label}
                  </Text>
                  <Text
                    style={() => ({
                      fontSize: 11,
                      flexShrink: 1,
                      color: theme().scheme.onSurfaceVariant,
                    })}
                  >
                    {item.url}
                  </Text>
                  <Show when={() => Boolean(item.detectedCode)}>
                    <Chip
                      variant="assist"
                      label={`提取码：${item.detectedCode ?? ""}`}
                      onPress={() => item.detectedCode && props.onCopyCode?.(item.detectedCode)}
                    />
                  </Show>
                </View>
                <Button
                  variant="tonal"
                  onPress={() => props.onOpenUrl?.(item.directStreamUrl ?? item.url)}
                >
                  打开
                </Button>
              </View>
            );
          }}
        </Each>
      </View>
    </Card>
  );
}

export function PtiloArtistCommentaryBentoCard(props: {
  readonly commentary?: PtiloArtistCommentary;
}) {
  const theme = useVenireExpressiveTheme();
  const cm = props.commentary;
  if (!cm) return null;

  const hasOriginal =
    cm.originalTitle.trim().length > 0 || cm.originalDescription.trim().length > 0;
  const hasTranslation =
    cm.translatedTitle.trim().length > 0 || cm.translatedDescription.trim().length > 0;
  if (!hasOriginal && !hasTranslation) return null;

  const showTranslated = signal(hasTranslation);
  const useTrans = () => showTranslated() && hasTranslation;
  const title = () => (useTrans() ? cm.translatedTitle : cm.originalTitle).trim();
  const body = () =>
    useTrans()
      ? cm.translatedMarkdown || cm.translatedDescription
      : cm.originalMarkdown || cm.originalDescription;

  return (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 12, flexDirection: "column", gap: 6, minWidth: 0 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <Text
            style={() => ({
              fontSize: 13,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().scheme.onSurface,
            })}
          >
            画师说明
          </Text>
          <Show when={() => hasOriginal && hasTranslation}>
            <Chip
              variant="filter"
              selected={useTrans()}
              label={useTrans() ? "译文" : "原文"}
              onPress={() => showTranslated.set(!showTranslated())}
            />
          </Show>
        </View>
        <Show when={() => title().length > 0}>
          <Text
            style={() => ({
              fontSize: 13,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().scheme.onSurface,
            })}
          >
            {title()}
          </Text>
        </Show>
        <Show when={() => body().trim().length > 0}>
          <PtiloDtextRichView markdown={body()} />
        </Show>
      </View>
    </Card>
  );
}

export function Tree__PtiloNotesOverlayLayerState_build(props: {
  readonly notes?: readonly PtiloExternalPostNote[];
  readonly children?: unknown;
}) {
  return <PtiloNotesOverlayLayer {...props} />;
}

export function Tree__PtiloDtextRichViewState_build(props: {
  readonly markdown?: string;
  readonly maxLines?: number;
}) {
  return <PtiloDtextRichView {...props} />;
}

export function Tree_PtiloCloudLinksBentoCard_build(props: {
  readonly links?: readonly PtiloCloudLinkItem[];
  readonly onOpenUrl?: (url: string) => void;
  readonly onCopyCode?: (code: string) => void;
}) {
  return <PtiloCloudLinksBentoCard {...props} />;
}

export function Tree__PtiloArtistCommentaryBentoCardState_build(props: {
  readonly commentary?: PtiloArtistCommentary;
}) {
  return <PtiloArtistCommentaryBentoCard {...props} />;
}
