// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_detail_and_workspace_views.dart
import { signal, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  detailSchemeFromExpressiveColors,
  type DetailCommentItem,
  type DetailStatItem,
  type DetailTagItem,
  type PtiloArtworkDetailData,
  type VenireDetailScheme,
} from "./detail_tokens";
import { Tree_PtiloDetailPaneHeaderBar_build, Tree__PtiloDetailIdentityActionCardState_build } from "./ptilo_detail_bento_cards";
import {
  Tree__PtiloDetailCommentsBentoCardState_build,
  Tree__PtiloDetailStatsCaptionCardState_build,
  Tree__PtiloDetailTagsBentoCardState_build,
} from "./ptilo_detail_bento_sections";
import {
  Tree__PtiloIllustLayout__buildDetailLayout,
  Tree__PtiloIllustLayout__buildStackedSpatialLayout,
} from "./ptilo_detail_illust_layout";

export interface PtiloBentoDetailViewProps {
  readonly artwork?: PtiloArtworkDetailData;
  readonly wideLayout?: boolean;
  readonly mediaSlot?: unknown;
  readonly isBookmarked?: boolean;
  readonly isFollowing?: boolean;
  readonly scheme?: VenireDetailScheme;
  readonly onBack?: () => void;
  readonly onClose?: () => void;
  readonly onPressArtist?: () => void;
  readonly onToggleFollow?: () => void;
  readonly onToggleBookmark?: () => void;
  readonly onDownload?: () => void;
  readonly onTranslate?: () => void;
  readonly onPressTag?: (tag: DetailTagItem) => void;
  readonly onCopyStat?: (stat: DetailStatItem) => void;
  readonly onExpandComments?: () => void;
  readonly onPressComment?: (comment: DetailCommentItem) => void;
}

export function Tree__PtiloBentoDetailViewState_build(props: PtiloBentoDetailViewProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const pinned = signal(false);
  const art = () => props.artwork;

  const stats = (): readonly DetailStatItem[] => {
    const a = art();
    if (!a) return [];
    return [
      { label: "ID", value: a.id },
      { label: "分辨率", value: a.resolution },
      { label: "收藏", value: String(a.bookmarks) },
      { label: "浏览", value: String(a.views) },
      { label: "日期", value: a.publishDate },
    ];
  };

  if (!art()) {
    return (
      <Card
        testID="ptilo_bento_detail_empty"
        variant="outlined"
        class="flex-1 items-center justify-center"
        style={{ padding: 24, backgroundColor: s().surfaceContainer }}
      >
        <Text style={{ fontSize: 13, color: s().onSurfaceVariant }}>未选择作品</Text>
      </Card>
    );
  }

  const header = (
    <Tree_PtiloDetailPaneHeaderBar_build
      title={art()?.title}
      pageLabel={art() && art()!.pageCount > 1 ? `1/${art()!.pageCount}` : undefined}
      pinned={pinned()}
      scheme={s()}
      onBack={props.onBack}
      onTogglePin={() => pinned.set(!pinned())}
      onClose={props.onClose}
    />
  );

  const media = props.mediaSlot ?? (
    <Card
      variant="filled"
      class="flex-1 items-center justify-center"
      style={{
        minHeight: 320,
        borderRadius: 24,
        backgroundColor: s().surfaceContainerHigh,
      }}
    >
      <Text style={{ fontSize: 13, color: s().onSurfaceVariant }}>
        {art()?.title ?? "作品预览"}
      </Text>
    </Card>
  );

  const cards = [
    <Tree__PtiloDetailIdentityActionCardState_build
      title={art()?.title}
      artistName={art()?.artistName}
      artistInitial={art()?.artistInitial}
      seriesTitle={art()?.seriesTitle}
      isFollowing={props.isFollowing}
      isBookmarked={props.isBookmarked}
      scheme={s()}
      onPressArtist={props.onPressArtist}
      onToggleFollow={props.onToggleFollow}
      onToggleBookmark={props.onToggleBookmark}
      onDownload={props.onDownload}
      onTranslate={props.onTranslate}
    />,
    <Tree__PtiloDetailTagsBentoCardState_build
      tags={art()?.tags ?? []}
      scheme={s()}
      onPressTag={props.onPressTag}
      onTranslate={props.onTranslate}
    />,
    <Tree__PtiloDetailStatsCaptionCardState_build
      stats={stats()}
      caption={art()?.description}
      scheme={s()}
      onCopyStat={props.onCopyStat}
    />,
    <Tree__PtiloDetailCommentsBentoCardState_build
      comments={art()?.comments ?? []}
      scheme={s()}
      onExpandAll={props.onExpandComments}
      onPressComment={props.onPressComment}
    />,
  ];

  return props.wideLayout !== false ? (
    <Tree__PtiloIllustLayout__buildDetailLayout
      header={header}
      media={media}
      cards={cards}
      scheme={s()}
    />
  ) : (
    <Tree__PtiloIllustLayout__buildStackedSpatialLayout
      header={header}
      media={media}
      cards={cards}
      scheme={s()}
    />
  );
}
