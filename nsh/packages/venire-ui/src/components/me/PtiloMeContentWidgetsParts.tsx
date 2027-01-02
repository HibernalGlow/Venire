/**
 * Secondary content & metric widget cards split from `PtiloMeContentWidgets.tsx`:
 * - `MeDownloadsWidget` (`me_downloads`)
 * - `MeQuickReviewWidget` (`me_quick_review`)
 * - `MeStatisticsWidget` (`me_statistics`)
 * - `MeFollowingArtistsWidget` (`me_following_artists`)
 */

import { Canvas, signal, Text, View } from "nsh";
import { Button } from "nsh-m3";
import { getShapeParams, type MeWidgetPlacement } from "./me_freya_board";
import {
  drawMeOrganicBlob,
  getMeScheme,
  meHexAlpha,
  type MeThemePalette,
} from "./me_tokens";
import {
  PtiloDownloadActiveStrip,
  type PtiloDownloadTaskSummary,
} from "./PtiloDownloadActiveStrip";
import {
  MeSelectablePill,
  MeTinyBadge,
  PtiloMeWidgetCardShell,
  resolveMeAccent,
} from "./PtiloMeWidgetShell";

export type MeQuickReviewLayout = "stack" | "masonry";

export interface MeWidgetBaseProps {
  readonly placement: MeWidgetPlacement;
  readonly isDark: () => boolean;
  readonly palette?: () => MeThemePalette;
}

/** 2. 下载队列小组件 (`me_downloads`, 2×1 default, `tinted` tertiaryContainer). */
export function MeDownloadsWidget(
  props: MeWidgetBaseProps & {
    readonly tasks: readonly PtiloDownloadTaskSummary[];
    readonly completedCount?: number;
    readonly activeCount?: number;
    readonly failedCount?: number;
    readonly progressPct?: number;
    readonly sharedSiteBadgeText?: string;
    readonly sharedSiteHasFailure?: boolean;
    readonly diagBadgeText?: string;
    readonly hasDiagIssue?: boolean;
    readonly onOpenDownloads?: () => void;
    readonly onOpenDiagnostics?: () => void;
    readonly onOpenDirectory?: () => void;
    readonly onRefresh?: () => void;
    readonly onRetryAllFailed?: () => void;
    readonly onOpenTask?: (task: PtiloDownloadTaskSummary) => void;
    readonly onRetryTask?: (task: PtiloDownloadTaskSummary) => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const s = () => getMeScheme(props.isDark(), pal());
  const accent = () => resolveMeAccent("tertiary", props.isDark(), pal());
  const shape = () => getShapeParams(props.placement.shapeToken);

  const completed = () =>
    props.completedCount !== undefined
      ? props.completedCount
      : props.tasks.filter((t) => t.status === "completed").length;

  const active = () =>
    props.activeCount !== undefined
      ? props.activeCount
      : props.tasks.filter(
          (t) =>
            t.status === "downloading" ||
            t.status === "queued" ||
            t.status === "running" ||
            t.status === "paused",
        ).length;

  const failed = () =>
    props.failedCount !== undefined
      ? props.failedCount
      : props.tasks.filter((t) => t.status === "failed").length;

  const progressPct = () => {
    if (props.progressPct !== undefined) return props.progressPct;
    if (props.tasks.length === 0) return 100;
    return Math.round((completed() / props.tasks.length) * 100);
  };

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="下载队列"
      accentRole="tertiary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      palette={props.palette}
      height={props.placement.customHeightDp}
      onCardTap={props.onOpenDownloads}
      onOpenFullView={props.onOpenDownloads}
    >
      {/* Headline percentage + progress bar */}
      <View class="flex-row items-center gap-[8px]">
        <View
          class="w-[24px] h-[24px] items-center justify-center relative"
          style={{ flexShrink: 0 }}
        >
          <Canvas
            class="absolute left-0 top-0 w-[24px] h-[24px]"
            draw={(cx, sz) => {
              const p = shape();
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 11.5, p.lobes, p.amplitude, p.rotationRad);
              cx.fillStyle = accent().bg;
              cx.fill();
            }}
          />
          <Canvas
            class="w-[12px] h-[12px]"
            draw={(cx, sz) => {
              const c = sz.width / 2;
              cx.strokeStyle = accent().fg;
              cx.lineWidth = 1.7;
              cx.lineCap = "round";
              cx.lineJoin = "round";
              cx.beginPath();
              cx.moveTo(c - 3.5, c);
              cx.lineTo(c - 0.8, c + 2.6);
              cx.lineTo(c + 4, c - 2.6);
              cx.stroke();
            }}
          />
        </View>
        <Text
          testID="me_downloads_pct"
          class="text-[22px] leading-[24px] font-black"
          style={{ color: accent().onContainer, flexShrink: 0 }}
        >
          {`${progressPct()}%`}
        </Text>
        <View
          accessibilityLabel={`下载进度 ${progressPct()}%`}
          class="flex-1 h-[8px] rounded-full overflow-hidden"
          style={{ backgroundColor: meHexAlpha(s().surface, 0.45), minWidth: 0 }}
        >
          <View
            class="h-full rounded-full"
            style={{
              width: `${Math.max(4, Math.min(100, progressPct()))}%`,
              backgroundColor: s().primary,
            }}
          />
        </View>
      </View>

      {/* Embedded PtiloDownloadActiveStrip */}
      <PtiloDownloadActiveStrip
        testIDPrefix="me_downloads_strip"
        tasks={props.tasks}
        isDark={props.isDark}
        palette={props.palette}
        compact
        showEmptyState
        emptyLabel="暂无下载任务"
        onOpen={props.onOpenTask}
        onRetry={props.onRetryTask}
      />

      {/* Bottom status badges & action buttons */}
      <View class="flex-row flex-wrap items-center justify-between gap-[6px]">
        <View class="flex-row flex-wrap items-center gap-[5px]" style={{ minWidth: 0 }}>
          <MeTinyBadge
            testID="me_downloads_done_badge"
            text={`完成 ${completed()}`}
            bg={meHexAlpha(s().surface, 0.72)}
            fg={accent().onContainer}
          />
          {active() > 0 ? (
            <MeTinyBadge
              testID="me_downloads_active_badge"
              text={`进行中 ${active()}`}
              bg={s().primary}
              fg={s().onPrimary}
            />
          ) : failed() > 0 ? (
            <MeTinyBadge
              testID="me_downloads_failed_badge"
              text={`失败 ${failed()}`}
              bg={s().errorContainer}
              fg={s().onErrorContainer}
            />
          ) : null}
          {props.sharedSiteBadgeText ? (
            <MeTinyBadge
              testID="me_shared_download_status_badge"
              text={props.sharedSiteBadgeText}
              bg={props.sharedSiteHasFailure ? s().errorContainer : meHexAlpha(s().surface, 0.72)}
              fg={props.sharedSiteHasFailure ? s().onErrorContainer : accent().onContainer}
            />
          ) : null}
          {props.diagBadgeText ? (
            <MeTinyBadge
              testID="me_diagnostics_status_badge"
              text={props.diagBadgeText}
              bg={props.hasDiagIssue ? s().errorContainer : meHexAlpha(s().surface, 0.72)}
              fg={props.hasDiagIssue ? s().onErrorContainer : accent().onContainer}
            />
          ) : null}
        </View>
        <View class="flex-row items-center gap-[4px]" style={{ flexShrink: 0 }}>
          <Button
            testID="me_downloads_dir_btn"
            variant="tonal"
            size="extraSmall"
            label="目录"
            accessibilityLabel="打开下载目录"
            onPress={() => props.onOpenDirectory?.()}
          />
          <Button
            testID="me_downloads_refresh_btn"
            variant="tonal"
            size="extraSmall"
            label="刷新"
            accessibilityLabel="刷新下载队列"
            onPress={() => props.onRefresh?.()}
          />
          {failed() > 0 && props.onRetryAllFailed && props.onOpenDownloads ? (
            <Button
              testID="me_downloads_queue_btn"
              variant="tonal"
              size="extraSmall"
              label="队列"
              accessibilityLabel="打开下载队列"
              onPress={() => props.onOpenDownloads?.()}
            />
          ) : null}
          <Button
            testID="me_downloads_primary_btn"
            variant="filled"
            size="extraSmall"
            label={failed() > 0 ? "重试" : "队列"}
            accessibilityLabel={failed() > 0 ? "重试失败任务" : "打开下载队列"}
            onPress={() => {
              if (failed() > 0 && props.onRetryAllFailed) {
                props.onRetryAllFailed();
              } else {
                props.onOpenDownloads?.();
              }
            }}
          />
        </View>
      </View>
    </PtiloMeWidgetCardShell>
  );
}

/** 7. 快速回顾小组件 (`me_quick_review`, 2×1 default). */
export function MeQuickReviewWidget(
  props: MeWidgetBaseProps & {
    readonly layoutMode?: MeQuickReviewLayout;
    readonly onChangeLayout?: (mode: MeQuickReviewLayout) => void;
    readonly onOpenQuickReview?: () => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const accent = () => resolveMeAccent("secondary", props.isDark(), pal());
  const shape = () => getShapeParams(props.placement.shapeToken);
  const localLayout = signal<MeQuickReviewLayout>(props.layoutMode ?? "masonry");
  const currentLayout = () => props.layoutMode ?? localLayout();

  const selectLayout = (mode: MeQuickReviewLayout) => {
    localLayout.set(mode);
    props.onChangeLayout?.(mode);
  };

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="快速回顾"
      accentRole="secondary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      palette={props.palette}
      height={props.placement.customHeightDp}
      onOpenFullView={props.onOpenQuickReview}
    >
      <View class="flex-row items-center gap-[8px]">
        <View class="w-[26px] h-[26px] items-center justify-center relative">
          <Canvas
            class="absolute left-0 top-0 w-[26px] h-[26px]"
            draw={(cx, sz) => {
              const p = shape();
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 12.5, p.lobes, p.amplitude, p.rotationRad);
              cx.fillStyle = accent().bg;
              cx.fill();
            }}
          />
          <Canvas
            class="w-[10px] h-[10px]"
            draw={(cx, sz) => {
              cx.fillStyle = accent().fg;
              cx.beginPath();
              cx.moveTo(2, 1.5);
              cx.lineTo(8.8, sz.height / 2);
              cx.lineTo(2, sz.height - 1.5);
              cx.closePath();
              cx.fill();
            }}
          />
        </View>
        <Text class="text-[13px] leading-[17px] font-extrabold" style={{ color: accent().onContainer }}>
          快速回顾
        </Text>
      </View>

      <View class="flex-row items-center gap-[6px]">
        <MeSelectablePill
          testID="me_quick_review_opt_stack"
          text="堆叠卡片"
          selected={currentLayout() === "stack"}
          isDark={props.isDark}
          onTap={() => selectLayout("stack")}
        />
        <MeSelectablePill
          testID="me_quick_review_opt_masonry"
          text="标准瀑布"
          selected={currentLayout() === "masonry"}
          isDark={props.isDark}
          onTap={() => selectLayout("masonry")}
        />
        <Button
          testID="me_quick_review_start_btn"
          variant="filled"
          size="extraSmall"
          label="开始"
          accessibilityLabel="开始快速回顾"
          onPress={() => props.onOpenQuickReview?.()}
        />
      </View>
    </PtiloMeWidgetCardShell>
  );
}

/** 8. 数据中心小组件 (`me_statistics`, 1×1 default, `slanted` expressiveShape). */
export function MeStatisticsWidget(
  props: MeWidgetBaseProps & {
    readonly bookmarkCount: number;
    readonly downloadCount: number;
    readonly onOpenStats?: () => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const accent = () => resolveMeAccent("primary", props.isDark(), pal());

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="数据中心"
      accentRole="primary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      palette={props.palette}
      height={props.placement.customHeightDp}
      onCardTap={props.onOpenStats}
      onOpenFullView={props.onOpenStats}
    >
      <View class="flex-1 flex-col items-center justify-center gap-[5px]">
        <View
          class="w-[28px] h-[28px] rounded-[8px] items-center justify-center"
          style={{ backgroundColor: accent().bg }}
        >
          <Canvas
            class="w-[14px] h-[14px]"
            draw={(cx, sz) => {
              cx.strokeStyle = accent().fg;
              cx.lineWidth = 1.7;
              cx.lineCap = "round";
              cx.lineJoin = "round";
              cx.beginPath();
              cx.moveTo(2, sz.height - 3.5);
              cx.lineTo(5.5, sz.height - 7);
              cx.lineTo(8.5, sz.height - 5);
              cx.lineTo(12, 3.5);
              cx.stroke();
            }}
          />
        </View>
        <Text class="text-[32px] leading-[34px] font-black" style={{ color: accent().onContainer }}>
          {String(props.bookmarkCount)}
        </Text>
        <Text class="text-[11px] leading-[14px] font-bold truncate" style={{ color: accent().onContainer }}>
          {`收藏 · ${props.downloadCount} 下载`}
        </Text>
      </View>
    </PtiloMeWidgetCardShell>
  );
}

/** 9. 关注画师小组件 (`me_following_artists`, 1×1 default, `cookie9Sided` expressiveShape). */
export function MeFollowingArtistsWidget(
  props: MeWidgetBaseProps & {
    readonly artistCount: number;
    readonly onOpenFollowingUsers?: () => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const accent = () => resolveMeAccent("secondary", props.isDark(), pal());
  const shape = () => getShapeParams(props.placement.shapeToken);

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="关注画师"
      accentRole="secondary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      palette={props.palette}
      height={props.placement.customHeightDp}
      onCardTap={props.onOpenFollowingUsers}
      onOpenFullView={props.onOpenFollowingUsers}
    >
      <View class="flex-1 flex-col items-center justify-center gap-[5px]">
        <View class="w-[28px] h-[28px] items-center justify-center relative">
          <Canvas
            class="absolute left-0 top-0 w-[28px] h-[28px]"
            draw={(cx, sz) => {
              const p = shape();
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 13.5, p.lobes, p.amplitude, p.rotationRad);
              cx.fillStyle = accent().bg;
              cx.fill();
            }}
          />
          <Canvas
            class="w-[14px] h-[14px]"
            draw={(cx, sz) => {
              const c = sz.width / 2;
              cx.fillStyle = accent().fg;
              cx.beginPath();
              cx.arc(c, c - 2.4, 2.5, 0, Math.PI * 2);
              cx.fill();
              cx.beginPath();
              cx.arc(c, c + 5.6, 4.4, Math.PI * 1.15, Math.PI * 1.85);
              cx.fill();
            }}
          />
        </View>
        <Text class="text-[32px] leading-[34px] font-black" style={{ color: accent().onContainer }}>
          {String(props.artistCount)}
        </Text>
        <Text class="text-[11px] leading-[14px] font-bold truncate" style={{ color: accent().onContainer }}>
          关注画师
        </Text>
      </View>
    </PtiloMeWidgetCardShell>
  );
}
