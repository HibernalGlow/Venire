/**
 * Sub-blocks, feed/stack stage, floating controls, options+dial drawer,
 * end-batch dialog, and persistence-error helpers for `PtiloQuickReviewShellPage.tsx`.
 */
import { List, Scroll, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, Card, Chip, Dialog, LoadingIndicator } from "nsh-m3";
import {
  PtiloMasonryGrid,
  resolvePtiloGridSpacing,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
} from "../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  Tree_PtiloQuickReviewControlDial_build,
  Tree__PtiloQuickReviewControlDialCustomizerState_build,
} from "../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial";
import type {
  PtiloQuickReviewControlConfig,
  QuickReviewDialActionId,
  QuickReviewPresentationMode,
} from "../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";
import {
  Tree__PtiloSpringStackReviewStageState_build,
  type StackReviewStageItem,
} from "../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_stage";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  QuickReviewBottomBar,
  QuickReviewOptionsContent,
  type QuickReviewPreferences,
  type QuickReviewResetScope,
} from "../src/flutter_parity/venire_quick_review/quick_review_widgets";
import type { LivePtiloArtwork } from "../src/ptiloBackend";
import { RecommendArtworkCard } from "./ptilo_recommend_page_cards";

export const PRESENTATION_LABELS: Readonly<Record<QuickReviewPresentationMode, string>> = {
  stack: tr("quick_review.mode_stack"),
  social: tr("quick_review.mode_social"),
  grid: tr("quick_review.mode_grid"),
  masonry: tr("quick_review.mode_masonry"),
};

export const PERSIST_OPERATION_LABELS: Readonly<Record<string, string>> = {
  controlConfig: tr("quick_review.op_control_config"),
  presentation: tr("quick_review.op_presentation"),
  autoAdvance: tr("quick_review.op_auto_advance"),
  autoEnterReview: tr("quick_review.op_auto_enter"),
};

export interface QuickReviewPersistError {
  readonly key: string;
  readonly operation: string;
  readonly message: string;
  readonly timestamp: string;
}

export function formatQuickReviewPersistError(
  key: string,
  operation: string,
  err: unknown,
): QuickReviewPersistError {
  const message =
    err instanceof Error && err.message.trim().length > 0
      ? err.message
      : typeof err === "string" && err.trim().length > 0
        ? err
        : tr("quick_review.unknown_write_error");
  return {
    key,
    operation,
    message,
    timestamp: new Date().toISOString(),
  };
}

export interface QuickReviewPersistErrorBannerProps {
  readonly isCompact: boolean;
  readonly errorText: string;
  readonly onDismiss: () => void;
}

export function QuickReviewPersistErrorBanner(
  props: QuickReviewPersistErrorBannerProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <View
      accessibilityLabel={tr("quick_review.persist_error_a11y", { error: props.errorText })}
      accessibilityState={{ expanded: true }}
      style={{
        marginHorizontal: props.isCompact ? 12 : 20,
      }}
    >
      <Card
        testID="qr-shell-persist-error"
        variant="outlined"
        shape="medium"
        containerColor="surfaceContainerHigh"
        accessibilityLabel={tr("quick_review.persist_error_a11y", { error: props.errorText })}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderColor: scheme().error,
          columnGap: 10,
        }}
      >
        <Text
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: 12.5,
            fontWeight: "600",
            color: scheme().error,
          }}
        >
          {props.errorText}
        </Text>
        <View
          style={{ flexShrink: 0 }}
          accessibilityLabel={tr("quick_review.dismiss_error_a11y")}
          accessibilityState={{ disabled: false }}
        >
          <Button
            testID="qr-shell-dismiss-error-btn"
            variant="text"
            size="extraSmall"
            label={tr("quick_review.got_it")}
            accessibilityLabel={tr("quick_review.dismiss_error_a11y")}
            onPress={props.onDismiss}
          />
        </View>
      </Card>
    </View>
  );
}

export interface QuickReviewFeedViewProps {
  readonly presentation: QuickReviewPresentationMode;
  readonly isCompact: boolean;
  readonly isDark: () => boolean;
  readonly contentWidth: number;
  readonly busy: boolean;
  readonly works: readonly LivePtiloArtwork[];
  readonly currentIndex: number;
  readonly bookmarkedSet: ReadonlySet<string>;
  readonly keptSet: ReadonlySet<string>;
  readonly resolvedStackCovers: Readonly<Record<string, string>>;
  readonly gridSpacing: number;
  readonly cornerRadius: number;
  readonly cardMinWidth: number;
  readonly densityOffset: number;
  readonly aspectMode: PtiloCardAspectMode;
  readonly infoStyle: PtiloCardInfoStyle;
  readonly showTags: boolean;
  readonly showAiBadge: boolean;
  readonly enableMultiCarousel: boolean;
  readonly getReadBadge: (art: LivePtiloArtwork) => string | null;
  readonly onAdvanceIndex: (nextIndex: number) => void;
  readonly onTapWork: (art: LivePtiloArtwork, page?: number) => void;
  readonly onOpenDetail: (art: LivePtiloArtwork, page?: number) => void;
  readonly onOpenReader?: (art: LivePtiloArtwork, page?: number) => void | Promise<void>;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly onToggleBookmark: (art: LivePtiloArtwork) => void;
  readonly onToggleKeep: (art: LivePtiloArtwork) => void;
  readonly onSkipWork: (art: LivePtiloArtwork) => void;
  readonly onStartNextBatch: () => void;
  readonly onOpenSettings: () => void;
}

function resolveRawCover(art: LivePtiloArtwork): string | undefined {
  if (typeof art.cover === "string" && art.cover.trim().length > 0) return art.cover.trim();
  const candidates = [art.previewUrl, art.pagePreviewUrls?.[0], art.pageUrls?.[0]];
  for (const url of candidates) {
    if (typeof url === "string" && url.trim().length > 0) return url.trim();
  }
  return undefined;
}

export function QuickReviewFeedView(props: QuickReviewFeedViewProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  const renderArtworkWithBadge = (
    art: LivePtiloArtwork,
    width: number,
    imageHeight: number,
    infoStyle: PtiloCardInfoStyle,
  ) => {
    const readBadge = () => props.getReadBadge(art);
    const isSkipped = () => readBadge() === "已跳过";
    return (
      <View style={{ position: "relative", width }}>
        <RecommendArtworkCard
          testID={`qr-work-card-${art.id}`}
          artwork={art}
          width={width}
          imageHeight={imageHeight}
          cornerRadius={props.cornerRadius}
          infoStyle={infoStyle}
          showTags={props.showTags}
          showAiBadge={props.showAiBadge}
          enableMultiCarousel={props.enableMultiCarousel}
          isDark={props.isDark}
          bookmarked={() => props.bookmarkedSet.has(art.id)}
          onOpenDetail={(page) => props.onTapWork(art, page)}
          onOpenReader={props.onOpenReader ? (page) => props.onOpenReader?.(art, page) : undefined}
          onToggleBookmark={() => props.onToggleBookmark(art)}
          onOpenArtist={() => {
            if (art.authorId > 0 && props.onOpenArtist) props.onOpenArtist(String(art.authorId), art.artistName);
            else props.onOpenDetail(art);
          }}
          onTagPress={() => props.onOpenDetail(art)}
        />
        {readBadge() ? (
          <View
            style={{
              position: "absolute",
              top: 8,
              left: 8,
              pointerEvents: "none",
            }}
          >
            <Badge
              inline={true}
              label={readBadge()!}
              accessibilityLabel={`阅读状态：${readBadge()!}`}
              containerColor={isSkipped() ? "surfaceContainerHighest" : "primaryContainer"}
              contentColor={isSkipped() ? "onSurfaceVariant" : "onPrimaryContainer"}
            />
          </View>
        ) : null}
      </View>
    );
  };

  const buildStackItems = (): readonly StackReviewStageItem[] =>
    props.works.map((art) => ({
      id: art.id,
      title: art.title,
      artistName: art.artistName,
      previewUrl: props.resolvedStackCovers[art.id] ?? resolveRawCover(art),
      pageCount: art.pageCount ?? art.pageUrls?.length ?? 1,
      width: art.width,
      height: art.height,
      bookmarked: props.bookmarkedSet.has(art.id),
      kept: props.keptSet.has(art.id),
    }));

  const socialCols = () => (props.isCompact ? 1 : 2);
  const socialGap = () => (props.isCompact ? 10 : 14);
  const socialCardW = () =>
    Math.max(
      200,
      Math.floor(
        (Math.max(240, props.contentWidth) - socialGap() * (socialCols() - 1)) / socialCols(),
      ),
    );
  const effectiveWidth = () => Math.max(240, props.contentWidth);
  const resolvedSpacing = () => resolvePtiloGridSpacing(props.gridSpacing);
  const gridLayoutMode = () => (props.presentation === "grid" ? "grid" : "masonry");
  const gridAspectMode = (): PtiloCardAspectMode =>
    props.presentation === "grid" ? "square" : props.aspectMode;

  return (
    <View style={{ flex: 1, minHeight: 0, width: "100%" }}>
      {props.busy && props.works.length === 0 ? (
        <View
          testID="qr-batch-loading"
          accessibilityLabel="正在加载快速回顾批次"
          accessibilityState={{ busy: true }}
          style={{
            flex: 1,
            minHeight: 260,
            alignItems: "center",
            justifyContent: "center",
            rowGap: 12,
            paddingVertical: 40,
          }}
        >
          <LoadingIndicator size={40} accessibilityLabel="正在加载回顾作品" />
          <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
            正在整理当前回顾批次…
          </Text>
        </View>
      ) : props.works.length === 0 ? (
        <View
          testID="qr-batch-empty"
          accessibilityLabel="当前批次暂无未读作品"
          style={{
            flex: 1,
            minHeight: 260,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: props.isCompact ? 16 : 24,
            paddingVertical: 32,
          }}
        >
          <Card
            variant="filled"
            shape="extraLarge"
            containerColor="surfaceContainerLow"
            style={{
              width: "100%",
              maxWidth: 460,
              padding: 24,
              rowGap: 12,
              borderWidth: 1,
              borderColor: scheme().outlineVariant,
            }}
          >
            <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
              当前批次没有更多待回顾作品
            </Text>
            <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
              可以尝试拉取下一批，或在回顾设置中切换来源、调整已读过滤。
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
              <Button
                testID="qr-empty-next-batch-btn"
                variant="filled"
                size="small"
                label="获取下一批"
                accessibilityLabel="获取下一批快速回顾"
                onPress={props.onStartNextBatch}
              />
              <Button
                testID="qr-empty-settings-btn"
                variant="tonal"
                size="small"
                label="回顾设置"
                accessibilityLabel="打开回顾设置"
                onPress={props.onOpenSettings}
              />
            </View>
          </Card>
        </View>
      ) : props.presentation === "stack" ? (
        <View
          testID="qr-stack-stage-host"
          style={{
            flex: 1,
            minHeight: 0,
            width: "100%",
            paddingHorizontal: props.isCompact ? 12 : 20,
          }}
        >
          <Tree__PtiloSpringStackReviewStageState_build
            artworks={buildStackItems()}
            currentIndex={props.currentIndex}
            onAdvanceIndex={props.onAdvanceIndex}
            onOpenDetail={(item) => {
              const art = props.works.find((w) => w.id === item.id);
              if (art) props.onTapWork(art);
            }}
            onToggleBookmark={(item) => {
              const art = props.works.find((w) => w.id === item.id);
              if (art) props.onToggleBookmark(art);
            }}
            onToggleKeep={(item) => {
              const art = props.works.find((w) => w.id === item.id);
              if (art) props.onToggleKeep(art);
            }}
          />
        </View>
      ) : props.presentation === "social" ? (
        <List
          viewport="parent"
          each={props.works}
          keyExtractor={(art) => art.id}
          numColumns={socialCols()}
          estimatedItemSize={380}
          contentStyle={{ gap: socialGap() }}
        >
          {(artSig) => {
            const art = artSig();
            const cardW = socialCardW();
            const aspect = art.width > 0 && art.height > 0 ? art.height / art.width : 1.05;
            const imgH = Math.round(Math.max(200, Math.min(460, cardW * aspect)));
            const kept = () => props.keptSet.has(art.id);
            return (
              <View style={{ width: cardW, rowGap: 6 }}>
                {renderArtworkWithBadge(art, cardW, imgH, "below")}
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    columnGap: 6,
                    rowGap: 4,
                    paddingHorizontal: 2,
                  }}
                >
                  <Button
                    variant="tonal"
                    size="extraSmall"
                    label="详情"
                    accessibilityLabel={`查看 ${art.title} 详情`}
                    onPress={() => props.onOpenDetail(art)}
                  />
                  <Button
                    variant={kept() ? "filled" : "outlined"}
                    size="extraSmall"
                    label={kept() ? "已保留" : "保留"}
                    accessibilityLabel={kept() ? `取消保留 ${art.title}` : `保留 ${art.title}`}
                    onPress={() => props.onToggleKeep(art)}
                  />
                  <Button
                    variant="text"
                    size="extraSmall"
                    label="跳过"
                    accessibilityLabel={`跳过 ${art.title}`}
                    onPress={() => props.onSkipWork(art)}
                  />
                </View>
              </View>
            );
          }}
        </List>
      ) : (
        <PtiloMasonryGrid<LivePtiloArtwork>
          testID={`qr-feed-${gridLayoutMode()}`}
          itemKey={(art) => art.id}
          items={props.works}
          viewportWidth={effectiveWidth()}
          layoutMode={gridLayoutMode()}
          densityOffset={props.densityOffset}
          cardMinWidthDp={props.cardMinWidth}
          spacing={resolvedSpacing()}
          aspectMode={gridAspectMode()}
          getItemSize={(art) => ({ width: art.width, height: art.height })}
          renderItem={(art, geometry) =>
            renderArtworkWithBadge(
              art,
              geometry.width,
              Math.round(geometry.height),
              props.infoStyle,
            )
          }
        />
      )}
    </View>
  );
}

export interface QuickReviewFloatingControlsProps {
  readonly presentation: QuickReviewPresentationMode;
  readonly isCompact: boolean;
  readonly hasActiveBatch: boolean;
  readonly enabled: boolean;
  readonly canGoPreviousBatch: boolean;
  readonly canGoNextSavedBatch: boolean;
  readonly bubbleCount: number;
  readonly controlConfig: PtiloQuickReviewControlConfig;
  readonly onPreviousBatch: () => void;
  readonly onNextBatch: () => void;
  readonly onCompleteBatch: () => void;
  readonly onEndBatch: () => void;
  readonly onOpenBubbles?: () => void;
  readonly onDispatchDialAction: (action: QuickReviewDialActionId) => void;
}

export function QuickReviewFloatingControls(
  props: QuickReviewFloatingControlsProps,
): JSX.Element {
  return (
    <>
      {!props.hasActiveBatch ? null : props.presentation === "stack" ? (
        <View
          testID="qr-floating-bottom-bar"
          style={{
            width: "100%",
            paddingHorizontal: props.isCompact ? 10 : 18,
            paddingTop: 4,
            paddingBottom: props.isCompact ? 14 : 12,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <QuickReviewBottomBar
            hasActiveBatch={props.hasActiveBatch}
            enabled={props.enabled}
            canGoPreviousBatch={props.canGoPreviousBatch}
            canGoNextSavedBatch={props.canGoNextSavedBatch}
            onPreviousBatch={props.onPreviousBatch}
            onNextBatch={props.onNextBatch}
            onCompleteBatch={props.onCompleteBatch}
            onEndBatch={props.onEndBatch}
            onPopOutToBubble={props.onOpenBubbles}
          />
        </View>
      ) : (
        <View
          testID="qr-floating-control-dial-host"
          style={{
            position: "absolute",
            left: props.isCompact ? 12 : 20,
            right: props.isCompact ? 12 : 20,
            bottom: props.isCompact ? 14 : 16,
            zIndex: 12,
            pointerEvents: "box-none",
          }}
        >
          <Tree_PtiloQuickReviewControlDial_build
            config={props.controlConfig}
            isPhone={props.isCompact}
            enabled={props.enabled}
            hasActiveBatch={props.hasActiveBatch}
            canGoPreviousBatch={props.canGoPreviousBatch}
            bubbleCount={props.bubbleCount}
            onDispatchAction={props.onDispatchDialAction}
          />
        </View>
      )}
    </>
  );
}

export interface QuickReviewOptionsDrawerProps {
  readonly open: boolean;
  readonly isCompact: boolean;
  readonly preferences: QuickReviewPreferences;
  readonly hasAccount: boolean;
  readonly hasBatch: boolean;
  readonly busy: boolean;
  readonly presentation: QuickReviewPresentationMode;
  readonly autoAdvance: boolean;
  readonly autoEnterReview: boolean;
  readonly controlConfig: PtiloQuickReviewControlConfig;
  readonly saveError: () => string | null;
  readonly onDismiss: () => void;
  readonly onPresentationChange: (next: string) => Promise<boolean>;
  readonly onAutoAdvanceChange: (enabled: boolean) => Promise<boolean>;
  readonly onAutoEnterReviewChange: (enabled: boolean) => Promise<boolean>;
  readonly onSavePreferences: (next: QuickReviewPreferences) => Promise<boolean>;
  readonly onResetRead: (scope: QuickReviewResetScope) => void;
  readonly onConfigChange: (next: PtiloQuickReviewControlConfig) => void;
  readonly onResetConfig: () => void;
}

export function QuickReviewOptionsDrawer(
  props: QuickReviewOptionsDrawerProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const activeTab = signal<"options" | "dial">("options");

  return (
    <>
      {!props.open ? null : (
        <View
          testID="qr-shell-options-overlay"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 24,
            flexDirection: "row",
            justifyContent: "flex-end",
          }}
        >
          {!props.isCompact ? (
            <View
              role="button"
              accessibilityLabel="点击遮罩关闭回顾设置"
              onPress={props.onDismiss}
              style={{
                flex: 1,
                backgroundColor: scheme().scrim,
                opacity: 0.36,
              }}
            />
          ) : null}
          <View
            testID="qr-shell-options-panel"
            accessibilityLabel="快速回顾原版选项面板"
            style={{
              width: props.isCompact ? "100%" : 440,
              height: "100%",
              backgroundColor: scheme().surfaceContainerLow,
              borderLeftWidth: props.isCompact ? 0 : 1,
              borderColor: scheme().outlineVariant,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 14,
                paddingTop: 10,
                paddingBottom: 6,
                borderBottomWidth: 1,
                borderColor: scheme().outlineVariant,
                columnGap: 8,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
                <Chip
                  testID="qr-options-tab-general"
                  variant="filter"
                  label="回顾选项"
                  selected={activeTab() === "options"}
                  accessibilityLabel="切换到回顾选项"
                  onPress={() => activeTab.set("options")}
                />
                <Chip
                  testID="qr-options-tab-dial"
                  variant="filter"
                  label="轮盘与操控"
                  selected={activeTab() === "dial"}
                  accessibilityLabel="切换到悬浮轮盘与操控设置"
                  onPress={() => activeTab.set("dial")}
                />
              </View>
              <Button
                testID="qr-options-drawer-close"
                variant="text"
                size="extraSmall"
                label="完成"
                accessibilityLabel="关闭回顾设置抽屉"
                onPress={props.onDismiss}
              />
            </View>

            {activeTab() === "options" ? (
              <View style={{ flex: 1, minHeight: 0 }}>
                <QuickReviewOptionsContent
                  preferences={props.preferences}
                  hasAccount={props.hasAccount}
                  hasBatch={props.hasBatch}
                  busy={props.busy}
                  presentation={props.presentation}
                  gridLabel="网格"
                  autoAdvance={props.autoAdvance}
                  autoEnterReview={props.autoEnterReview}
                  saveError={props.saveError}
                  onDismiss={props.onDismiss}
                  onPresentationChange={props.onPresentationChange}
                  onAutoAdvanceChange={props.onAutoAdvanceChange}
                  onAutoEnterReviewChange={props.onAutoEnterReviewChange}
                  onSave={props.onSavePreferences}
                  onReset={props.onResetRead}
                />
              </View>
            ) : (
              <Scroll class="flex-1" contentClass="p-3.5 pb-6">
                <Tree__PtiloQuickReviewControlDialCustomizerState_build
                  config={props.controlConfig}
                  title="悬浮轮盘与操控自定义"
                  subtitle="自定义是否启用轮盘、停靠位置、展开手感与最多 8 个扇叶按钮位置"
                  onChanged={props.onConfigChange}
                  onReset={props.onResetConfig}
                />
              </Scroll>
            )}
          </View>
        </View>
      )}
    </>
  );
}

export interface QuickReviewEndBatchDialogProps {
  readonly open: boolean;
  readonly reviewedCount: number;
  readonly totalCount: number;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function QuickReviewEndBatchDialog(
  props: QuickReviewEndBatchDialogProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <Dialog
      open={props.open}
      title="结束当前回顾批次？"
      accessibilityLabel="确认结束当前回顾批次"
      onDismiss={props.onCancel}
      actions={
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <Button
            testID="qr-end-batch-cancel"
            variant="text"
            label="取消"
            accessibilityLabel="取消结束批次"
            onPress={props.onCancel}
          />
          <Button
            testID="qr-end-batch-confirm"
            variant="filled"
            label="结束批次"
            accessibilityLabel="确认结束当前批次"
            onPress={props.onConfirm}
          />
        </View>
      }
    >
      <Text style={{ fontSize: 13.5, color: scheme().onSurfaceVariant }}>
        {`当前批次已回顾 ${props.reviewedCount} / ${props.totalCount} 件。结束后将返回开始页，已产生的阅读记录与上一批历史会保留。`}
      </Text>
    </Dialog>
  );
}
