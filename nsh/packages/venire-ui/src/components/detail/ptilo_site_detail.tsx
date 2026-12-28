// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_site_detail.dart

import { Each, Show, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { SiteAttachmentList, type SiteAttachmentItem } from "./ptilo_site_detail_sections";

export interface SiteChapterItem {
  readonly chapterId: string;
  readonly title: string;
}

export interface SiteTagCardProps {
  readonly title?: string;
  readonly tags?: readonly string[];
  readonly tagGroups?: Record<string, readonly string[]>;
  readonly onTapTag?: (tag: string) => void;
  readonly onTapArtist?: (name: string) => void;
}

export interface SiteMetadataProps {
  readonly uploaderName?: string;
  readonly followed?: boolean;
  readonly width?: number;
  readonly height?: number;
  readonly fileSize?: number;
  readonly primaryFileType?: string;
  readonly publishedAt?: string;
  readonly score?: number;
  readonly rating?: string;
  readonly md5?: string;
  readonly originUrl?: string;
  readonly chapters?: readonly SiteChapterItem[];
  readonly attachments?: readonly SiteAttachmentItem[];
  readonly onSearchUploader?: (uploader: string) => void;
  readonly onToggleFollowUploader?: () => void;
  readonly onOpenChapter?: (index: number) => void;
  readonly onDownloadAttachment?: (file: SiteAttachmentItem) => void;
  readonly onOpenOrigin?: (url: string) => void;
}

const GROUP_LABELS: Record<string, string> = {
  artist: "画师",
  copyright: "原作",
  character: "角色",
  general: "通用",
  meta: "元数据",
};

export function SiteTagGroupCard(props: {
  readonly title?: string;
  readonly tags?: readonly string[];
  readonly onTapTag?: (tag: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const tags = props.tags ?? [];
  return (
    <Card
      variant="filled"
      radius={16}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 12, flexDirection: "column", gap: 8 }}>
        <Text style={() => ({ fontSize: 12, fontWeight: "700", color: theme().scheme.onSurfaceVariant })}>
          {props.title ?? "标签"}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each of={tags} key={(tag, idx) => `${props.title ?? "tags"}_${tag}_${idx}`}>
            {(tag) => (
              <Chip
                variant="assist"
                label={tag}
                onPress={() => props.onTapTag?.(tag)}
              />
            )}
          </Each>
        </View>
      </View>
    </Card>
  );
}

export function SiteTagsSection(props: SiteTagCardProps) {
  const groups = props.tagGroups ?? {};
  const orderedKeys = [
    ...Object.keys(GROUP_LABELS),
    ...Object.keys(groups).filter((k) => !(k in GROUP_LABELS)),
  ].filter((k) => (groups[k]?.length ?? 0) > 0);

  if (orderedKeys.length === 0) {
    return (
      <SiteTagGroupCard
        title={props.title ?? "标签"}
        tags={props.tags}
        onTapTag={props.onTapTag}
      />
    );
  }

  const groupedSet = new Set(orderedKeys.flatMap((k) => groups[k] ?? []));
  const otherTags = (props.tags ?? []).filter((t) => !groupedSet.has(t));
  const artists = groups.artist ?? [];

  return (
    <View style={{ flexDirection: "column", gap: 8 }}>
      <Show when={() => artists.length > 1}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each of={artists} key={(name, idx) => `artist_${name}_${idx}`}>
            {(name) => (
              <Button variant="text" onPress={() => props.onTapArtist?.(name)}>
                {name}
              </Button>
            )}
          </Each>
        </View>
      </Show>
      <Each of={orderedKeys} key={(key) => `group_${key}`}>
        {(key) => (
          <SiteTagGroupCard
            title={GROUP_LABELS[key] ?? key}
            tags={groups[key]}
            onTapTag={props.onTapTag}
          />
        )}
      </Each>
      <Show when={() => otherTags.length > 0}>
        <SiteTagGroupCard title="其他" tags={otherTags} onTapTag={props.onTapTag} />
      </Show>
    </View>
  );
}

export function BreezeChapterListSection(props: {
  readonly chapters?: readonly SiteChapterItem[];
  readonly onOpenChapter?: (index: number) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const chapters = props.chapters ?? [];
  return (
    <View style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}>
      <Text style={() => ({ fontSize: 12, fontWeight: "700", color: theme().scheme.onSurfaceVariant })}>
        {`章节目录 (${chapters.length})`}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Each of={chapters} key={(ch, idx) => `${ch.chapterId}_${idx}`}>
          {(ch, idx) => (
            <Chip
              variant="assist"
              label={ch.title.trim() || `第 ${idx + 1} 话`}
              icon={() => (
                <DetailGlyph
                  name="openBook"
                  size={14}
                  color={() => theme().scheme.primary}
                />
              )}
              onPress={() => props.onOpenChapter?.(idx)}
            />
          )}
        </Each>
      </View>
    </View>
  );
}

export function SiteMetadataSection(props: SiteMetadataProps) {
  const theme = useVenireExpressiveTheme();
  const ratingLabel = (r?: string) => {
    switch (r) {
      case "general":
        return "全年龄";
      case "sensitive":
        return "轻度";
      case "questionable":
        return "存疑";
      case "explicit":
        return "限制级";
      default:
        return r ?? "";
    }
  };
  const items: string[] = [];
  if (props.uploaderName) items.push(`上传者 · ${props.uploaderName}`);
  if ((props.width ?? 0) > 0 && (props.height ?? 0) > 0) {
    items.push(`${props.width} × ${props.height}`);
  }
  if (props.fileSize != null) items.push(`大小 · ${props.fileSize} B`);
  if (props.primaryFileType) items.push(props.primaryFileType);
  if (props.publishedAt) items.push(props.publishedAt);
  if (props.score != null) items.push(`评分 · ${props.score}`);
  if (props.rating) items.push(`分级 · ${ratingLabel(props.rating)}`);
  if (props.md5) items.push(`MD5 · ${props.md5}`);

  const hasHttpOrigin =
    Boolean(props.originUrl) &&
    (props.originUrl!.startsWith("http://") || props.originUrl!.startsWith("https://"));

  return (
    <View style={{ flexDirection: "column", gap: 8 }}>
      <Show when={() => Boolean(props.uploaderName)}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <Button
            variant="text"
            onPress={() => props.onSearchUploader?.(props.uploaderName ?? "")}
          >
            {`上传者 · ${props.uploaderName ?? ""}`}
          </Button>
          <Button variant="tonal" onPress={() => props.onToggleFollowUploader?.()}>
            {props.followed ? "已关注上传者" : "关注上传者"}
          </Button>
        </View>
      </Show>
      <Show when={() => (props.chapters?.length ?? 0) > 0}>
        <BreezeChapterListSection
          chapters={props.chapters}
          onOpenChapter={props.onOpenChapter}
        />
      </Show>
      <Show when={() => (props.attachments?.length ?? 0) > 0}>
        <SiteAttachmentList
          files={props.attachments}
          onDownload={props.onDownloadAttachment}
        />
      </Show>
      <Show when={() => items.length > 0}>
        <Text
          style={() => ({
            paddingHorizontal: 12,
            paddingVertical: 6,
            fontSize: 12,
            color: theme().scheme.onSurfaceVariant,
          })}
        >
          {items.join("  ·  ")}
        </Text>
      </Show>
      <Show when={() => hasHttpOrigin}>
        <Button
          variant="text"
          onPress={() => props.onOpenOrigin?.(props.originUrl ?? "")}
        >
          {`来源链接 · ${props.originUrl ?? ""}`}
        </Button>
      </Show>
    </View>
  );
}

export function Tree_buildSiteTags_build(props: SiteTagCardProps) {
  return <SiteTagGroupCard {...props} />;
}

export function Tree_buildSiteTags(props: SiteTagCardProps) {
  return <SiteTagsSection {...props} />;
}

export function Tree_buildSiteTags_card(props: SiteTagCardProps) {
  return <SiteTagGroupCard {...props} />;
}

export function Tree__BreezeChapterListSection_build(props: {
  readonly chapters?: readonly SiteChapterItem[];
  readonly onOpenChapter?: (index: number) => void;
}) {
  return <BreezeChapterListSection {...props} />;
}

export function Tree_withSiteMetadata(props: SiteMetadataProps) {
  return <SiteMetadataSection {...props} />;
}
