/**
 * 1:1 ports of the 5 content widgets in `ptilo_me_content_widgets.dart` &
 * `ptilo_me_downloads_widget.dart`, visually aligned with
 * `flutter_latest/ptilo/desktop/tab-me.png` & `mobile/tab-me.png`.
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

export interface MeLibraryPreviewItem {
  readonly id: string;
  readonly title: string;
  readonly top: string;
  readonly bottom: string;
  readonly coverUrl?: string;
}

export type MeQuickReviewLayout = "stack" | "masonry";

function resolveDefaultPreviewCovers(
  isDark: boolean,
  palette: MeThemePalette,
): readonly MeLibraryPreviewItem[] {
  const s = getMeScheme(isDark, palette);
  return [
    { id: "preview-1", title: "晨雾花房与白面鸮", top: s.primaryContainer, bottom: s.surfaceContainerLow },
    { id: "preview-2", title: "雨夜霓虹站台", top: s.secondaryContainer, bottom: s.surfaceContainerLow },
    { id: "preview-3", title: "海岸物语特辑", top: s.tertiaryContainer, bottom: s.surfaceContainerLow },
    { id: "preview-4", title: "玻璃回廊", top: s.surfaceContainerHighest, bottom: s.surfaceContainerLow },
  ];
}

export interface MeWidgetBaseProps {
  readonly placement: MeWidgetPlacement;
  readonly isDark: () => boolean;
  readonly palette?: () => MeThemePalette;
}

function librarySectionForTab(tab: 0 | 1 | 2): number {
  if (tab === 0) return 0;
  if (tab === 1) return 2;
  return 3;
}

function labelForLibraryTab(tab: 0 | 1 | 2): string {
  if (tab === 0) return "收藏";
  if (tab === 1) return "稍后再看";
  return "历史";
}

/** 1. 收藏与足迹小组件 (`me_library`, 2×2 default, `borderless`). */
export function MeLibraryWidget(
  props: MeWidgetBaseProps & {
    readonly bookmarkCount: number;
    readonly watchLaterCount: number;
    readonly historyCount: number;
    readonly isPhone?: boolean;
    readonly initialTab?: 0 | 1 | 2;
    readonly bookmarks?: readonly MeLibraryPreviewItem[];
    readonly watchLater?: readonly MeLibraryPreviewItem[];
    readonly history?: readonly MeLibraryPreviewItem[];
    readonly onOpenLibrary?: () => void;
    readonly onOpenLibrarySection?: (section: number) => void;
    readonly onOpenDetail?: (item: MeLibraryPreviewItem) => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const s = () => getMeScheme(props.isDark(), pal());
  const activeTab = signal<0 | 1 | 2>(props.initialTab ?? 0);
  const isCompact = () => props.placement.cols === 1 && props.placement.rows === 1;

  const openTabSection = (tab?: 0 | 1 | 2) => {
    const section = librarySectionForTab(tab ?? activeTab());
    if (props.onOpenLibrarySection) {
      props.onOpenLibrarySection(section);
    } else {
      props.onOpenLibrary?.();
    }
  };

  const handleTabPress = (tab: 0 | 1 | 2) => {
    if (activeTab() === tab) {
      openTabSection(tab);
    } else {
      activeTab.set(tab);
    }
  };

  const itemsForTab = (): readonly MeLibraryPreviewItem[] => {
    const tab = activeTab();
    if (tab === 0) {
      return props.bookmarks !== undefined
        ? props.bookmarks
        : resolveDefaultPreviewCovers(props.isDark(), pal());
    }
    if (tab === 1) {
      return props.watchLater !== undefined ? props.watchLater : [];
    }
    return props.history !== undefined ? props.history : [];
  };

  const visibleItems = () => {
    const list = itemsForTab();
    return props.isPhone ? list.slice(0, 2) : list.slice(0, 4);
  };

  const emptyLabel = () => {
    const tab = activeTab();
    if (tab === 0) return "暂无收藏本地缓存预览";
    if (tab === 1) return `稍后再看（${props.watchLaterCount}）`;
    return `浏览历史（${props.historyCount}）`;
  };

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="收藏与足迹"
      subtitle={isCompact() ? undefined : "收藏、稍后再看、浏览历史"}
      accentRole="primary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      palette={props.palette}
      height={props.placement.customHeightDp}
      onCardTap={isCompact() ? props.onOpenLibrary : undefined}
      onOpenFullView={isCompact() ? undefined : props.onOpenLibrary}
    >
      {isCompact() ? (
        <View class="flex-1 flex-col justify-end gap-[6px]">
          <View class="flex-row items-end gap-[4px]">
            <Text class="text-[22px] leading-[24px] font-extrabold" style={{ color: s().primary }}>
              {String(props.bookmarkCount)}
            </Text>
            <Text class="text-[11px] leading-[14px]" style={{ color: s().onSurfaceVariant }}>
              收藏
            </Text>
          </View>
          <View class="flex-row items-center gap-[4px]">
            <View class="flex-1">
              <MeTinyBadge
                testID="me_library_compact_later_badge"
                text={`稍后 ${props.watchLaterCount}`}
                bg={s().secondaryContainer}
                fg={s().onSecondaryContainer}
              />
            </View>
            <View class="flex-1">
              <MeTinyBadge
                testID="me_library_compact_history_badge"
                text={`历史 ${props.historyCount}`}
                bg={s().tertiaryContainer}
                fg={s().onTertiaryContainer}
              />
            </View>
          </View>
        </View>
      ) : (
        <>
          {/* Top tab pills + circular open-section chevron */}
          <View class="flex-row items-center gap-[6px]">
            <MeSelectablePill
              testID="me_library_tab_0"
              text={`收藏 ${props.bookmarkCount}`}
              selected={activeTab() === 0}
              isDark={props.isDark}
              onTap={() => handleTabPress(0)}
            />
            <MeSelectablePill
              testID="me_library_tab_1"
              text={`稍后 ${props.watchLaterCount}`}
              selected={activeTab() === 1}
              isDark={props.isDark}
              onTap={() => handleTabPress(1)}
            />
            <MeSelectablePill
              testID="me_library_tab_2"
              text={`历史 ${props.historyCount}`}
              selected={activeTab() === 2}
              isDark={props.isDark}
              onTap={() => handleTabPress(2)}
            />
            <View
              testID="me_library_open_section_btn"
              role="button"
              accessibilityLabel={`打开${labelForLibraryTab(activeTab())}`}
              accessibilityState={{
                disabled: !(props.onOpenLibrarySection || props.onOpenLibrary),
              }}
              onPress={() => openTabSection()}
              class="w-[32px] h-[32px] rounded-full items-center justify-center"
              style={{ backgroundColor: s().surfaceContainerHigh, flexShrink: 0 }}
            >
              <Text class="text-[15px] leading-[15px]" style={{ color: s().onSurface }}>
                ›
              </Text>
            </View>
          </View>

          {/* Horizontal artwork preview strip or Dart-parity empty state */}
          {visibleItems().length > 0 ? (
            <View class="flex-1 flex-row gap-[8px] mt-[8px]">
              {visibleItems().map((item) => (
                <View
                  testID={`me_library_preview_${item.id}`}
                  role="button"
                  accessibilityLabel={item.title}
                  accessibilityState={{ disabled: !props.onOpenDetail }}
                  onPress={() => props.onOpenDetail?.(item)}
                  class="flex-1 relative overflow-hidden"
                  style={{
                    minWidth: 0,
                    borderRadius: 14,
                    backgroundColor: item.top,
                  }}
                >
                  <View
                    class="absolute left-0 right-0 bottom-0 px-[6px] py-[4px]"
                    style={{
                      backgroundColor: meHexAlpha(
                        props.isDark() ? s().surface : s().onSurface,
                        0.72,
                      ),
                    }}
                  >
                    <Text
                      class="text-[10px] leading-[12px] font-semibold truncate"
                      style={{ color: props.isDark() ? s().onSurface : s().surface }}
                    >
                      {item.title}
                    </Text>
                  </View>
                </View>
              ))}
              {props.onOpenLibrarySection || props.onOpenLibrary ? (
                <View
                  testID="me_library_view_all_card"
                  role="button"
                  accessibilityLabel={`查看全部${labelForLibraryTab(activeTab())}`}
                  onPress={() => openTabSection()}
                  class="w-[64px] items-center justify-center px-[6px]"
                  style={{
                    flexShrink: 0,
                    borderRadius: 14,
                    backgroundColor: meHexAlpha(s().surfaceContainerHigh, 0.85),
                    borderWidth: 1,
                    borderColor: meHexAlpha(s().outlineVariant, 0.35),
                  }}
                >
                  <Text class="text-[14px] leading-[16px] font-bold" style={{ color: s().primary }}>
                    ›
                  </Text>
                  <Text
                    class="text-[10px] leading-[13px] font-bold text-center mt-[4px]"
                    style={{ color: s().onSurfaceVariant }}
                  >
                    {`全部\n${labelForLibraryTab(activeTab())}`}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : (
            <View
              testID="me_library_empty_box"
              class="flex-1 flex-col justify-between mt-[8px] p-[12px]"
              style={{
                borderRadius: 16,
                backgroundColor: meHexAlpha(s().surfaceContainerHigh, 0.72),
              }}
            >
              <Text class="text-[13px] leading-[18px] font-semibold" style={{ color: s().onSurface }}>
                {emptyLabel()}
              </Text>
              <View class="flex-row">
                <Button
                  testID="me_library_empty_open_btn"
                  variant="tonal"
                  size="extraSmall"
                  label={`打开收藏库（${labelForLibraryTab(activeTab())}）`}
                  accessibilityLabel={`打开收藏库（${labelForLibraryTab(activeTab())}）`}
                  onPress={() => openTabSection()}
                />
              </View>
            </View>
          )}
        </>
      )}
    </PtiloMeWidgetCardShell>
  );
}

/** 2. 下载队列小组件 (`me_downloads`, 2×1 default, `tinted` tertiaryContainer). */
export function MeDownloadsWidget(
  props: MeWidgetBaseProps & {
    readonly tasks: readonly PtiloDownloadTaskSummary[];
    readonly completedCount?: number;
    readonly activeCount?: number;
    readonly failedCount?: number;
    readonly progressPct?: number;
    readonly onOpenDownloads?: () => void;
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
      onOpenFullView={props.onOpenDownloads}
    >
      {/* Headline percentage + progress bar */}
      <View class="flex-row items-center gap-[10px]">
        <View
          class="w-[30px] h-[30px] items-center justify-center relative"
          style={{ flexShrink: 0 }}
        >
          <Canvas
            class="absolute left-0 top-0 w-[30px] h-[30px]"
            draw={(cx, sz) => {
              const p = shape();
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 14, p.lobes, p.amplitude, p.rotationRad);
              cx.fillStyle = accent().bg;
              cx.fill();
            }}
          />
          <Canvas
            class="w-[14px] h-[14px]"
            draw={(cx, sz) => {
              const c = sz.width / 2;
              cx.strokeStyle = accent().fg;
              cx.lineWidth = 1.7;
              cx.lineCap = "round";
              cx.lineJoin = "round";
              cx.beginPath();
              cx.moveTo(c - 4, c);
              cx.lineTo(c - 1, c + 3);
              cx.lineTo(c + 4.5, c - 3);
              cx.stroke();
            }}
          />
        </View>
        <Text
          testID="me_downloads_pct"
          class="text-[26px] leading-[28px] font-black"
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
