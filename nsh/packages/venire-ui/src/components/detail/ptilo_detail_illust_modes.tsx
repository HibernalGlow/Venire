// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_modes.dart

import { Image, Show, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloIllustModePageTileProps {
  readonly imageUrl?: string;
  readonly alt?: string;
  readonly showRetryButton?: boolean;
  readonly onPress?: () => void;
  readonly onRetry?: () => void;
  readonly overlay?: unknown;
}

export interface PtiloIllustInspectorPaneProps {
  readonly title?: string;
  readonly artistName?: string;
  readonly pages?: readonly PtiloIllustModePageTileProps[];
  readonly activePageIndex?: number;
  readonly onSelectPage?: (index: number) => void;
  readonly showTopThumbnails?: boolean;
  readonly showRelatedArtists?: boolean;
  readonly identitySlot?: unknown;
  readonly tagsSlot?: unknown;
  readonly statsSlot?: unknown;
  readonly cloudLinksSlot?: unknown;
  readonly commentarySlot?: unknown;
  readonly commentsSlot?: unknown;
  readonly artistMoreSlot?: unknown;
  readonly relatedWorksSlot?: unknown;
  readonly quickStripSlot?: unknown;
}

function IllustPageTile(props: PtiloIllustModePageTileProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="button"
      accessibilityLabel={props.alt ? `查看图片：${props.alt}` : "查看插画大图"}
      accessibilityState={() => ({ disabled: !props.onPress })}
      onClick={() => props.onPress?.()}
      style={{
        cursor: props.onPress ? "pointer" : "default",
        paddingHorizontal: 5,
        position: "relative",
        minWidth: 0,
      }}
    >
      <View
        style={() => ({
          borderRadius: 16,
          overflow: "hidden",
          minHeight: 220,
          minWidth: 0,
          backgroundColor: theme().scheme.surfaceContainer,
          alignItems: "center",
          justifyContent: "center",
        })}
      >
        <Show
          when={() => Boolean(props.imageUrl)}
          fallback={
            <Text
              style={() => ({
                fontSize: 12,
                flexShrink: 1,
                maxLines: 2,
                textOverflow: "ellipsis",
                textAlign: "center",
                paddingHorizontal: 12,
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              {props.alt ?? "暂无图片预览"}
            </Text>
          }
        >
          <Image
            source={{ uri: props.imageUrl ?? "" }}
            style={{ width: "100%", height: "100%" }}
          />
        </Show>

        <Show when={() => Boolean(props.showRetryButton)}>
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              role="button"
              accessibilityLabel="重新加载图片"
              accessibilityState={() => ({ disabled: !props.onRetry })}
              onClick={() => props.onRetry?.()}
              style={() => ({
                cursor: props.onRetry ? "pointer" : "default",
                width: 40,
                height: 40,
                borderRadius: 999,
                backgroundColor: theme().scheme.secondaryContainer,
                alignItems: "center",
                justifyContent: "center",
              })}
            >
              <DetailGlyph
                name="refresh"
                size={18}
                color={() => theme().scheme.onSecondaryContainer}
              />
            </View>
          </View>
        </Show>

        {props.overlay as any}
      </View>
    </View>
  );
}

function IllustCanvas(props: PtiloIllustInspectorPaneProps) {
  const pages = () => props.pages ?? [];
  const activeIdx = () => {
    const list = pages();
    if (list.length === 0) return 0;
    return Math.min(Math.max(0, props.activePageIndex ?? 0), list.length - 1);
  };
  const current = () => pages()[activeIdx()];

  return (
    <View style={{ flex: 1, flexDirection: "column", gap: 8, minWidth: 0 }}>
      <Show when={() => Boolean(current())}>
        <IllustPageTile {...current()} />
      </Show>
    </View>
  );
}

function IllustTopThumbnailDock(props: PtiloIllustInspectorPaneProps) {
  const theme = useVenireExpressiveTheme();
  const pages = () => props.pages ?? [];
  const activeIdx = () => props.activePageIndex ?? 0;

  return (
    <Show when={() => (props.showTopThumbnails ?? true) && pages().length > 1}>
      <View
        accessibilityLabel="插画多页缩略图栏"
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
          paddingHorizontal: 8,
          paddingVertical: 6,
          minWidth: 0,
        }}
      >
        {pages().map((item, idx) => {
          const active = () => idx === activeIdx();
          return (
            <View
              role="button"
              accessibilityLabel={`切换到第 ${idx + 1} 张图片`}
              accessibilityState={() => ({
                selected: active(),
                disabled: !props.onSelectPage,
              })}
              onClick={() => props.onSelectPage?.(idx)}
              style={() => ({
                cursor: props.onSelectPage ? "pointer" : "default",
                width: 44,
                height: 44,
                borderRadius: 10,
                overflow: "hidden",
                flexShrink: 0,
                borderWidth: active() ? 2 : 1,
                borderColor: active()
                  ? theme().scheme.primary
                  : theme().scheme.outlineVariant,
                backgroundColor: theme().scheme.surfaceContainer,
              })}
            >
              <Show when={() => Boolean(item.imageUrl)}>
                <Image
                  source={{ uri: item.imageUrl ?? "" }}
                  style={{ width: 44, height: 44 }}
                />
              </Show>
            </View>
          );
        })}
      </View>
    </Show>
  );
}

function SectionCard(props: { title: string; children?: unknown }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card
      variant="filled"
      radius={18}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 14, flexDirection: "column", gap: 8, minWidth: 0 }}>
        <Text
          style={() => ({
            fontSize: 13,
            fontWeight: "700",
            flexShrink: 1,
            maxLines: 2,
            textOverflow: "ellipsis",
            color: theme().scheme.onSurface,
          })}
        >
          {props.title}
        </Text>
        {props.children as any}
      </View>
    </Card>
  );
}

export function PtiloIllustInspectorPane(props: PtiloIllustInspectorPaneProps) {
  return (
    <View style={{ flex: 1, flexDirection: "column", gap: 10, minWidth: 0 }}>
      <IllustTopThumbnailDock {...props} />
      <IllustCanvas {...props} />
      <Show when={() => Boolean(props.quickStripSlot)}>
        <View
          accessibilityLabel="快捷操作栏"
          style={{
            flexDirection: "row",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            minWidth: 0,
          }}
        >
          {props.quickStripSlot as any}
        </View>
      </Show>
      <Show when={() => Boolean(props.identitySlot)}>
        <SectionCard title={props.title ?? "作品信息"}>
          {props.identitySlot}
        </SectionCard>
      </Show>
      <Show when={() => Boolean(props.tagsSlot)}>
        <SectionCard title="标签">{props.tagsSlot}</SectionCard>
      </Show>
      <Show when={() => Boolean(props.statsSlot)}>
        <SectionCard title="统计与来源">{props.statsSlot}</SectionCard>
      </Show>
      <Show when={() => Boolean(props.cloudLinksSlot)}>
        <SectionCard title="云盘与外链">{props.cloudLinksSlot}</SectionCard>
      </Show>
      <Show when={() => Boolean(props.commentarySlot)}>
        <SectionCard title="画师附言">{props.commentarySlot}</SectionCard>
      </Show>
      <Show when={() => Boolean(props.commentsSlot)}>
        <SectionCard title="评论">{props.commentsSlot}</SectionCard>
      </Show>
      <Show when={() => Boolean(props.artistMoreSlot)}>
        <SectionCard title={props.artistName ? `${props.artistName} 的更多作品` : "画师更多作品"}>
          {props.artistMoreSlot}
        </SectionCard>
      </Show>
      <Show when={() => Boolean(props.relatedWorksSlot)}>
        <SectionCard title="相关推荐">{props.relatedWorksSlot}</SectionCard>
      </Show>
    </View>
  );
}

export function Tree__PtiloIllustInspectorPaneState_build_buildCanvas_pageTile(
  props: PtiloIllustModePageTileProps,
) {
  return <IllustPageTile {...props} />;
}

export function Tree__PtiloIllustInspectorPaneState_build_buildCanvas_buildMainStage(
  props: PtiloIllustInspectorPaneProps,
) {
  return <IllustCanvas {...props} />;
}

export function Tree__PtiloIllustInspectorPaneState_build_buildCanvas(
  props: PtiloIllustInspectorPaneProps,
) {
  return <IllustCanvas {...props} />;
}

export function Tree__PtiloIllustInspectorPaneState_build_buildIdentityCard(
  props: PtiloIllustInspectorPaneProps,
) {
  return (
    <SectionCard title={props.title ?? "标题与作者"}>
      {props.identitySlot}
    </SectionCard>
  );
}

export function Tree__PtiloIllustInspectorPaneState_build(
  props: PtiloIllustInspectorPaneProps,
) {
  return <PtiloIllustInspectorPane {...props} />;
}

export function Tree__PtiloIllustInspectorPaneState_build_buildCommentsCard(
  props: PtiloIllustInspectorPaneProps,
) {
  return <SectionCard title="评论">{props.commentsSlot}</SectionCard>;
}

export function Tree__PtiloIllustInspectorPaneState_build_buildArtistMoreCard(
  props: PtiloIllustInspectorPaneProps,
) {
  return (
    <View style={{ flexDirection: "column", gap: 8 }}>
      <SectionCard title="画师更多作品">{props.artistMoreSlot}</SectionCard>
      <Show when={() => Boolean(props.showRelatedArtists)}>
        <SectionCard title="相关画师">{null}</SectionCard>
      </Show>
    </View>
  );
}

export function Tree__PtiloIllustInspectorPaneState_build_buildRelatedCard(
  props: PtiloIllustInspectorPaneProps,
) {
  return <SectionCard title="相关推荐">{props.relatedWorksSlot}</SectionCard>;
}

export function Tree__PtiloIllustInspectorPaneState_build_buildTopThumbnailDockBar(
  props: PtiloIllustInspectorPaneProps,
) {
  return <IllustTopThumbnailDock {...props} />;
}

export function Tree__PtiloIllustInspectorPaneState_build_buildGestureQuickStrip(
  props: PtiloIllustInspectorPaneProps,
) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      {props.quickStripSlot as any}
    </View>
  );
}

export function Tree__PtiloIllustInspectorPaneState_build_buildBody(
  props: PtiloIllustInspectorPaneProps,
) {
  return <PtiloIllustInspectorPane {...props} />;
}
