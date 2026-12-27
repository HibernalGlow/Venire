/**
 * 1:1 ports of the 5 content widgets in `ptilo_me_content_widgets.dart` &
 * `ptilo_me_downloads_widget.dart`:
 * - `MeLibraryWidget` (`me_library`)
 * - `MeDownloadsWidget` (`me_downloads`)
 * - `MeQuickReviewWidget` (`me_quick_review`)
 * - `MeStatisticsWidget` (`me_statistics`)
 * - `MeFollowingArtistsWidget` (`me_following_artists`)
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
  { title: "晨雾花房", top: "#2C4256", bottom: "#131C26" },
  { title: "雨夜站台", top: "#423254", bottom: "#1B1324" },
  { title: "海岸物语", top: "#2E544C", bottom: "#132622" },
  { title: "玻璃回廊", top: "#544632", bottom: "#261E13" },
] as const;

export interface MeWidgetBaseProps {
  readonly placement: MeWidgetPlacement;
  readonly isDark: () => boolean;
}

/** 1. 收藏与足迹小组件 (`me_library`, 2×2 default). */
export function MeLibraryWidget(
  props: MeWidgetBaseProps & {
    readonly bookmarkCount: number;
    readonly watchLaterCount: number;
    readonly historyCount: number;
  },
) {
  const s = () => getMeScheme(props.isDark());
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
      {/* Top tab pills */}
      <View class="flex-row items-center gap-[6px]">
        <MeSelectablePill text={`收藏 ${props.bookmarkCount}`} selected isDark={props.isDark} />
        <MeSelectablePill text={`稍后 ${props.watchLaterCount}`} selected={false} isDark={props.isDark} />
        <MeSelectablePill text={`历史 ${props.historyCount}`} selected={false} isDark={props.isDark} />
      </View>

      {/* Horizontal artwork preview strip + view-all card */}
      <View class="flex-1 flex-row gap-[8px] mt-[8px]">
        {PREVIEW_COVERS.map((item) => (
          <View
            class="flex-1 relative overflow-hidden"
            style={{
              borderRadius: 14,
              backgroundColor: item.top,
            }}
          >
            <View
              class="absolute left-0 right-0 bottom-0 px-[6px] py-[4px]"
              style={{ backgroundColor: "rgba(0,0,0,0.58)" }}
            >
              <Text class="text-[10px] leading-[12px] font-semibold truncate" style={{ color: "#FFFFFF" }}>
                {item.title}
              </Text>
            </View>
          </View>
        ))}
        <View
          class="w-[54px] items-center justify-center px-[4px]"
          style={{
            borderRadius: 14,
            backgroundColor: s().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: meHexAlpha(s().outlineVariant, 0.5),
          }}
        >
          <Text class="text-[14px] leading-[16px]" style={{ color: s().primary }}>
            ›
          </Text>
          <Text class="text-[10px] leading-[13px] font-bold" style={{ color: s().onSurfaceVariant }}>
            全部
          </Text>
        </View>
      </View>
    </PtiloMeWidgetCardShell>
  );
}

/** 2. 下载队列小组件 (`me_downloads`, 2×1 default). */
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
        <Text class="text-[24px] leading-[26px] font-black" style={{ color: accent().onContainer }}>
          {`${props.progressPct}%`}
        </Text>
        <View
          class="flex-1 h-[8px] rounded-full overflow-hidden"
          style={{ backgroundColor: meHexAlpha(s().surface, 0.5) }}
        >
          <View
            class="h-full rounded-full"
            style={{
              width: `${Math.max(4, Math.min(100, props.progressPct))}%`,
              backgroundColor: accent().bg,
            }}
          />
        </View>
      </View>

      {/* Embedded PtiloDownloadActiveStrip */}
      <PtiloDownloadActiveStrip tasks={props.tasks} isDark={props.isDark} />

      {/* Bottom status badges & action buttons */}
      <View class="flex-row items-center justify-between gap-[6px]">
        <View class="flex-row items-center gap-[5px]">
          <MeTinyBadge
            text={`完成 ${props.completedCount}`}
            bg={meHexAlpha(s().surface, 0.65)}
            fg={accent().onContainer}
          />
          {props.activeCount > 0 ? (
            <MeTinyBadge text={`进行中 ${props.activeCount}`} bg={s().primary} fg={s().onPrimary} />
          ) : null}
        </View>
        <View class="flex-row items-center gap-[4px]">
          <View
            class="px-[8px] py-[4px] rounded-full"
            style={{ backgroundColor: s().surfaceContainerHigh }}
          >
            <Text class="text-[10px] leading-[12px] font-semibold" style={{ color: s().onSurface }}>
              目录
            </Text>
          </View>
          <View
            class="px-[8px] py-[4px] rounded-full"
            style={{ backgroundColor: s().surfaceContainerHigh }}
          >
            <Text class="text-[10px] leading-[12px] font-semibold" style={{ color: s().onSurface }}>
              刷新
            </Text>
          </View>
          <View class="px-[10px] py-[4px] rounded-full" style={{ backgroundColor: s().primary }}>
            <Text class="text-[10px] leading-[12px] font-bold" style={{ color: s().onPrimary }}>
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

/** 8. 数据中心小组件 (`me_statistics`, 1×1 default, Ambient expressive shape). */
export function MeStatisticsWidget(
  props: MeWidgetBaseProps & {
    readonly bookmarkCount: number;
    readonly downloadCount: number;
  },
) {
  const accent = () => resolveMeAccent("primary", props.isDark());
  const shape = () => getShapeParams(props.placement.shapeToken);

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
      <View class="flex-1 flex-col items-center justify-center gap-[4px]">
        <View class="w-[28px] h-[28px] items-center justify-center relative">
          <Canvas
            class="absolute left-0 top-0 w-[28px] h-[28px]"
            draw={(cx, sz) => {
              const p = shape();
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 13, p.lobes, p.amplitude, p.rotationRad);
              cx.fillStyle = accent().bg;
              cx.fill();
            }}
          />
          <Canvas
            class="w-[14px] h-[14px]"
            draw={(cx, sz) => {
              cx.strokeStyle = accent().fg;
              cx.lineWidth = 1.6;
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
        <Text class="text-[30px] leading-[32px] font-black" style={{ color: accent().onContainer }}>
          {String(props.bookmarkCount)}
        </Text>
        <Text class="text-[11px] leading-[14px] font-bold truncate" style={{ color: accent().onContainer }}>
          {`收藏 · ${props.downloadCount} 下载`}
        </Text>
      </View>
    </PtiloMeWidgetCardShell>
  );
}

/** 9. 关注画师小组件 (`me_following_artists`, 1×1 default, Ambient expressive shape). */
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
      <View class="flex-1 flex-col items-center justify-center gap-[4px]">
        <View class="w-[28px] h-[28px] items-center justify-center relative">
          <Canvas
            class="absolute left-0 top-0 w-[28px] h-[28px]"
            draw={(cx, sz) => {
              const p = shape();
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 13, p.lobes, p.amplitude, p.rotationRad);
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
        <Text class="text-[30px] leading-[32px] font-black" style={{ color: accent().onContainer }}>
          {String(props.artistCount)}
        </Text>
        <Text class="text-[11px] leading-[14px] font-bold truncate" style={{ color: accent().onContainer }}>
          关注画师
        </Text>
      </View>
    </PtiloMeWidgetCardShell>
  );
}
