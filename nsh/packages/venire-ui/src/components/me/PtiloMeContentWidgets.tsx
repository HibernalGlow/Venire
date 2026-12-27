/**
 * 1:1 ports of the 5 content widgets in `ptilo_me_content_widgets.dart` &
 * `ptilo_me_downloads_widget.dart`, visually aligned with
 * `flutter_latest/ptilo/desktop/tab-me.png` & `mobile/tab-me.png`.
 */

import { Canvas, Text, View } from "nsh";
import { getShapeParams, type MeWidgetPlacement } from "./me_freya_board";
import { drawMeOrganicBlob, getMeScheme, meHexAlpha } from "./me_tokens";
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

const PREVIEW_COVERS = [
  { title: "晨雾花房与白面鸮", top: "#4E6A7E", bottom: "#1E2A33" },
  { title: "雨夜霓虹站台", top: "#6A5A6E", bottom: "#27212B" },
  { title: "海岸物语特辑", top: "#6E4B45", bottom: "#2B1E1C" },
  { title: "玻璃回廊", top: "#3C5E5A", bottom: "#182826" },
] as const;

export interface MeWidgetBaseProps {
  readonly placement: MeWidgetPlacement;
  readonly isDark: () => boolean;
}

/** 1. 收藏与足迹小组件 (`me_library`, 2×2 default, `borderless`). */
export function MeLibraryWidget(
  props: MeWidgetBaseProps & {
    readonly bookmarkCount: number;
    readonly watchLaterCount: number;
    readonly historyCount: number;
    readonly isPhone?: boolean;
  },
) {
  const s = () => getMeScheme(props.isDark());
  const covers = () => (props.isPhone ? PREVIEW_COVERS.slice(0, 2) : PREVIEW_COVERS);

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="收藏与足迹"
      subtitle="收藏、稍后再看、浏览历史"
      accentRole="primary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      height={props.placement.customHeightDp}
    >
      {/* Top tab pills + circular open-section chevron */}
      <View class="flex-row items-center gap-[6px]">
        <MeSelectablePill text={`收藏 ${props.bookmarkCount}`} selected isDark={props.isDark} />
        <MeSelectablePill text={`稍后 ${props.watchLaterCount}`} selected={false} isDark={props.isDark} />
        <MeSelectablePill text={`历史 ${props.historyCount}`} selected={false} isDark={props.isDark} />
        <View
          class="w-[32px] h-[32px] rounded-full items-center justify-center"
          style={{ backgroundColor: s().surfaceContainerHigh }}
        >
          <Text class="text-[15px] leading-[15px]" style={{ color: s().onSurface }}>
            ›
          </Text>
        </View>
      </View>

      {/* Horizontal artwork preview strip */}
      <View class="flex-1 flex-row gap-[8px] mt-[8px]">
        {covers().map((item) => (
          <View
            class="flex-1 relative overflow-hidden"
            style={{
              borderRadius: 14,
              backgroundColor: item.top,
            }}
          >
            <View
              class="absolute left-0 right-0 bottom-0 px-[6px] py-[4px]"
              style={{ backgroundColor: "rgba(0,0,0,0.68)" }}
            >
              <Text class="text-[10px] leading-[12px] font-semibold truncate" style={{ color: "#FFFFFF" }}>
                {item.title}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </PtiloMeWidgetCardShell>
  );
}

/** 2. 下载队列小组件 (`me_downloads`, 2×1 default, `tinted` tertiaryContainer). */
export function MeDownloadsWidget(
  props: MeWidgetBaseProps & {
    readonly tasks: readonly PtiloDownloadTaskSummary[];
    readonly completedCount: number;
    readonly activeCount: number;
    readonly failedCount: number;
    readonly progressPct: number;
  },
) {
  const s = () => getMeScheme(props.isDark());
  const accent = () => resolveMeAccent("tertiary", props.isDark());
  const shape = () => getShapeParams(props.placement.shapeToken);

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="下载队列"
      accentRole="tertiary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      height={props.placement.customHeightDp}
    >
      {/* Headline percentage + progress bar */}
      <View class="flex-row items-center gap-[10px]">
        <View class="w-[30px] h-[30px] items-center justify-center relative">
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
        <Text class="text-[26px] leading-[28px] font-black" style={{ color: accent().onContainer }}>
          {`${props.progressPct}%`}
        </Text>
        <View
          class="flex-1 h-[8px] rounded-full overflow-hidden"
          style={{ backgroundColor: meHexAlpha(s().surface, 0.45) }}
        >
          <View
            class="h-full rounded-full"
            style={{
              width: `${Math.max(4, Math.min(100, props.progressPct))}%`,
              backgroundColor: s().primary,
            }}
          />
        </View>
      </View>

      {/* Embedded PtiloDownloadActiveStrip */}
      <PtiloDownloadActiveStrip tasks={props.tasks} isDark={props.isDark} onOpen={() => {}} onRetry={() => {}} />

      {/* Bottom status badges & action buttons */}
      <View class="flex-row items-center justify-between gap-[6px]">
        <View class="flex-row items-center gap-[5px]">
          <MeTinyBadge
            text={`完成 ${props.completedCount}`}
            bg={meHexAlpha(s().surface, 0.72)}
            fg={accent().onContainer}
          />
          {props.activeCount > 0 ? (
            <MeTinyBadge text={`进行中 ${props.activeCount}`} bg={s().primary} fg={s().onPrimary} />
          ) : null}
        </View>
        <View class="flex-row items-center gap-[4px]">
          <View class="px-[9px] py-[5px] rounded-full" style={{ backgroundColor: s().surfaceContainerHigh }}>
            <Text class="text-[11px] leading-[12px] font-semibold" style={{ color: s().onSurface }}>
              目录
            </Text>
          </View>
          <View class="px-[9px] py-[5px] rounded-full" style={{ backgroundColor: s().surfaceContainerHigh }}>
            <Text class="text-[11px] leading-[12px] font-semibold" style={{ color: s().onSurface }}>
              刷新
            </Text>
          </View>
          <View class="px-[11px] py-[5px] rounded-full" style={{ backgroundColor: s().primary }}>
            <Text class="text-[11px] leading-[12px] font-bold" style={{ color: s().onPrimary }}>
              {props.failedCount > 0 ? "重试" : "队列"}
            </Text>
          </View>
        </View>
      </View>
    </PtiloMeWidgetCardShell>
  );
}

/** 7. 快速回顾小组件 (`me_quick_review`, 2×1 default). */
export function MeQuickReviewWidget(props: MeWidgetBaseProps) {
  const s = () => getMeScheme(props.isDark());
  const accent = () => resolveMeAccent("secondary", props.isDark());
  const shape = () => getShapeParams(props.placement.shapeToken);

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="快速回顾"
      accentRole="secondary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      height={props.placement.customHeightDp}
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
        <MeSelectablePill text="堆叠卡片" selected={false} isDark={props.isDark} />
        <MeSelectablePill text="标准瀑布" selected isDark={props.isDark} />
        <View class="px-[12px] py-[6px] rounded-full" style={{ backgroundColor: s().primary }}>
          <Text class="text-[11px] leading-[13px] font-bold" style={{ color: s().onPrimary }}>
            开始
          </Text>
        </View>
      </View>
    </PtiloMeWidgetCardShell>
  );
}

/** 8. 数据中心小组件 (`me_statistics`, 1×1 default, `slanted` expressiveShape). */
export function MeStatisticsWidget(
  props: MeWidgetBaseProps & {
    readonly bookmarkCount: number;
    readonly downloadCount: number;
  },
) {
  const accent = () => resolveMeAccent("primary", props.isDark());

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="数据中心"
      accentRole="primary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      height={props.placement.customHeightDp}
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
  props: MeWidgetBaseProps & { readonly artistCount: number },
) {
  const accent = () => resolveMeAccent("secondary", props.isDark());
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
      height={props.placement.customHeightDp}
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
