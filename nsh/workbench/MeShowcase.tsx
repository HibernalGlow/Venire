/**
 * Faithful composition of `PtiloMePage` (`vendor/ptilo/flutter/lib/features/me/ptilo_me_page.dart`).
 *
 * Mirrors the real page hierarchy instead of stacking loose demo cards:
 * - Page title row (`PtiloPageBadge` + `我的`)
 * - Desktop: `3:1` split of `_MeCompactAccountHeader` + stacked `推荐历史` / `收藏相似度` quick tiles
 * - Mobile: `_MeCompactAccountHeader` + 2-up (`推荐历史` / `设置`) + `收藏相似度`
 * - `_MeDirectEntriesStrip`: 4-up desktop / 2×2 mobile (`收藏` / `留存` / `收件` / `历史`)
 * - `我的工作台` board header + responsive widget board (`下载队列` embeds `PtiloDownloadActiveStrip`)
 */

import { Canvas, mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  PtiloDownloadActiveStrip,
  PtiloMeAccountHeader,
  type PtiloDownloadTaskSummary,
  type PtiloMeAccountProfile,
} from "../packages/venire-ui/src/components/me";
import {
  drawMeOrganicBlob,
  getMeScheme,
  meHexAlpha,
} from "../packages/venire-ui/src/components/me/me_tokens";

const PIXIV_PROFILE: PtiloMeAccountProfile = {
  displayName: "白面鸮工房",
  handle: "ptilopsis_lab",
  userId: "48102934",
  authenticated: true,
  avatarInitial: "白",
};

const ACTIVE_DOWNLOAD_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-1",
    title: "晨雾中的白面鸮与玻璃花房 (3P)",
    status: "downloading",
    progress: 0.64,
    downloadedBytes: Math.round(6.4 * (1 << 20)),
    totalBytes: 10 * (1 << 20),
    updatedAt: 300,
  },
];

interface QuickTileProps {
  readonly label: string;
  readonly kind: "history" | "similarity" | "settings";
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
  readonly usePrimaryContainer?: boolean;
}

function MeQuickActionTile(props: QuickTileProps) {
  const s = () => getMeScheme(props.isDark());
  const badgeBg = () =>
    props.usePrimaryContainer ? s().primaryContainer : s().secondaryContainer;
  const badgeFg = () =>
    props.usePrimaryContainer ? s().onPrimaryContainer : s().onSecondaryContainer;

  return (
    <View
      class="flex-1 flex-row items-center gap-[10px]"
      style={{
        backgroundColor: s().surfaceContainerLow,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: meHexAlpha(s().outlineVariant, 0.45),
        paddingHorizontal: props.isPhone() ? 12 : 16,
        paddingVertical: props.isPhone() ? 12 : 14,
      }}
    >
      <View class="w-[34px] h-[34px] items-center justify-center relative">
        <Canvas
          class="absolute left-0 top-0 w-[34px] h-[34px]"
          draw={(cx, sz) => {
            drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 16.5, 4, 0.16, Math.PI / 4);
            cx.fillStyle = badgeBg();
            cx.fill();
          }}
        />
        <Canvas
          class="w-[16px] h-[16px]"
          draw={(cx, sz) => {
            const c = sz.width / 2;
            cx.strokeStyle = badgeFg();
            cx.lineWidth = 1.7;
            cx.lineCap = "round";
            cx.lineJoin = "round";
            if (props.kind === "history") {
              cx.beginPath();
              cx.arc(c, c, 5.8, -Math.PI * 0.4, Math.PI * 1.45);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(c, c - 3);
              cx.lineTo(c, c);
              cx.lineTo(c + 2.4, c + 1.4);
              cx.stroke();
            } else if (props.kind === "settings") {
              cx.beginPath();
              cx.arc(c, c, 3.2, 0, Math.PI * 2);
              cx.stroke();
              cx.beginPath();
              cx.arc(c, c, 6, 0, Math.PI * 2);
              cx.setLineDash([2, 2.2]);
              cx.stroke();
              cx.setLineDash([]);
            } else {
              cx.beginPath();
              cx.moveTo(c - 5.5, c - 3);
              cx.lineTo(c + 2, c - 3);
              cx.moveTo(c - 2, c + 3);
              cx.lineTo(c + 5.5, c + 3);
              cx.moveTo(c, c - 5.5);
              cx.lineTo(c, c + 5.5);
              cx.stroke();
            }
          }}
        />
      </View>
      <Text
        class="flex-1 text-[13px] leading-[18px] font-bold truncate"
        style={{ color: s().onSurface }}
      >
        {props.label}
      </Text>
      <Text class="text-[16px] leading-[16px]" style={{ color: s().onSurfaceVariant }}>
        ›
      </Text>
    </View>
  );
}

interface DirectEntryProps {
  readonly label: string;
  readonly count: number;
  readonly tone: "primary" | "secondary" | "tertiary" | "muted";
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
}

function MeDirectEntryTile(props: DirectEntryProps) {
  const s = () => getMeScheme(props.isDark());
  const boxBg = () => {
    switch (props.tone) {
      case "primary":
        return s().primaryContainer;
      case "secondary":
        return s().secondaryContainer;
      case "tertiary":
        return props.isDark() ? "#202430" : "#EAEFF9";
      default:
        return s().surfaceContainerHighest;
    }
  };
  const boxFg = () => {
    switch (props.tone) {
      case "primary":
        return s().onPrimaryContainer;
      case "secondary":
        return s().onSecondaryContainer;
      case "tertiary":
        return s().tertiary;
      default:
        return s().onSurfaceVariant;
    }
  };
  const size = () => (props.isPhone() ? 30 : 34);

  return (
    <View
      class="flex-1 flex-row items-center gap-[8px]"
      style={{
        backgroundColor: s().surfaceContainerHigh,
        borderRadius: 18,
        paddingHorizontal: props.isPhone() ? 10 : 14,
        paddingVertical: props.isPhone() ? 10 : 12,
      }}
    >
      <View
        class="items-center justify-center"
        style={{
          width: size(),
          height: size(),
          borderRadius: 11,
          backgroundColor: boxBg(),
        }}
      >
        <Canvas
          class="w-[16px] h-[16px]"
          draw={(cx, sz) => {
            const c = sz.width / 2;
            cx.strokeStyle = boxFg();
            cx.fillStyle = boxFg();
            cx.lineWidth = 1.6;
            cx.lineCap = "round";
            cx.lineJoin = "round";
            if (props.tone === "primary") {
              cx.beginPath();
              cx.moveTo(c - 4.5, c - 5.5);
              cx.lineTo(c + 4.5, c - 5.5);
              cx.lineTo(c + 4.5, c + 5.5);
              cx.lineTo(c, c + 2.5);
              cx.lineTo(c - 4.5, c + 5.5);
              cx.closePath();
              cx.fill();
            } else if (props.tone === "secondary") {
              cx.beginPath();
              cx.roundRect(c - 5.2, c - 4.5, 10.4, 9, 2);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(c - 2, c - 1);
              cx.lineTo(c + 2, c - 1);
              cx.stroke();
            } else if (props.tone === "tertiary") {
              cx.beginPath();
              cx.arc(c, c, 5.5, 0, Math.PI * 2);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(c, c - 3);
              cx.lineTo(c, c + 0.3);
              cx.lineTo(c + 2.4, c + 1.5);
              cx.stroke();
            } else {
              cx.beginPath();
              cx.arc(c, c, 5.5, -Math.PI * 0.35, Math.PI * 1.4);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(c, c - 2.6);
              cx.lineTo(c, c + 0.2);
              cx.lineTo(c - 2.1, c + 1.4);
              cx.stroke();
            }
          }}
        />
      </View>
      <View class="flex-1 flex-col">
        <Text
          class="text-[13px] leading-[17px] font-bold truncate"
          style={{ color: s().onSurface }}
        >
          {props.label}
        </Text>
        <Text
          class="text-[11px] leading-[14px] font-semibold"
          style={{ color: s().onSurfaceVariant }}
        >
          {String(props.count)}
        </Text>
      </View>
    </View>
  );
}

interface BoardCardProps {
  readonly title: string;
  readonly subtitle: string;
  readonly isDark: () => boolean;
  readonly children?: unknown;
}

function MeBoardWidgetCard(props: BoardCardProps) {
  const s = () => getMeScheme(props.isDark());
  return (
    <View
      class="flex-1 flex-col gap-[10px] p-[16px]"
      style={{
        backgroundColor: s().surfaceContainerLow,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: meHexAlpha(s().outlineVariant, 0.45),
      }}
    >
      <View class="flex-row items-center justify-between">
        <Text
          class="text-[14px] leading-[18px] font-bold"
          style={{ color: s().onSurface }}
        >
          {props.title}
        </Text>
        <Text
          class="text-[11px] leading-[14px]"
          style={{ color: s().onSurfaceVariant }}
        >
          {props.subtitle}
        </Text>
      </View>
      {props.children as any}
    </View>
  );
}

interface ShowcaseState {
  readonly isDark: boolean;
  readonly isPhone: boolean;
}

const STATES: readonly ShowcaseState[] = [
  { isDark: true, isPhone: false },
  { isDark: false, isPhone: false },
  { isDark: true, isPhone: true },
  { isDark: false, isPhone: true },
];

function MeShowcase() {
  const idx = signal(0);
  const cur = () => STATES[idx() % STATES.length];
  const s = () => getMeScheme(cur().isDark);

  return (
    <View
      class="flex-1 flex-col relative"
      style={{
        backgroundColor: s().surface,
        paddingHorizontal: cur().isPhone ? 14 : 24,
        paddingVertical: cur().isPhone ? 10 : 16,
        gap: cur().isPhone ? 10 : 12,
      }}
    >
      {/* Page Title Row (matches PtiloWorkspaceTitleAnchor + PtiloPageBadge) */}
      <View class="flex-row items-center justify-between">
        <View class="flex-row items-center gap-[8px]">
          <View
            class="w-[24px] h-[24px] rounded-[8px] items-center justify-center"
            style={{ backgroundColor: s().primaryContainer }}
          >
            <Canvas
              class="w-[14px] h-[14px]"
              draw={(cx, sz) => {
                const c = sz.width / 2;
                cx.fillStyle = s().onPrimaryContainer;
                cx.beginPath();
                cx.arc(c, c - 2.6, 2.6, 0, Math.PI * 2);
                cx.fill();
                cx.beginPath();
                cx.arc(c, c + 5.8, 4.6, Math.PI * 1.15, Math.PI * 1.85);
                cx.fill();
              }}
            />
          </View>
          <Text
            class="text-[20px] leading-[26px] font-extrabold"
            style={{ color: s().onSurface }}
          >
            我的
          </Text>
        </View>
      </View>

      {/* Hero Row: Desktop 3:1 split / Mobile stacked */}
      {cur().isPhone ? (
        <View class="flex-col gap-[10px]">
          <PtiloMeAccountHeader
            profile={PIXIV_PROFILE}
            isPhone={() => true}
            isDark={() => cur().isDark}
            onOpenAuth={() => {}}
            onOpenProfile={() => {}}
            onOpenSettings={() => {}}
          />
          <View class="flex-row gap-[10px]">
            <MeQuickActionTile
              label="推荐历史"
              kind="history"
              isPhone={() => true}
              isDark={() => cur().isDark}
            />
            <MeQuickActionTile
              label="设置"
              kind="settings"
              usePrimaryContainer
              isPhone={() => true}
              isDark={() => cur().isDark}
            />
          </View>
          <MeQuickActionTile
            label="收藏相似度"
            kind="similarity"
            isPhone={() => true}
            isDark={() => cur().isDark}
          />
        </View>
      ) : (
        <View class="flex-row items-stretch gap-[12px]">
          <View style={{ flex: 3 }}>
            <PtiloMeAccountHeader
              profile={PIXIV_PROFILE}
              isPhone={() => false}
              isDark={() => cur().isDark}
              onOpenAuth={() => {}}
              onOpenProfile={() => {}}
              onOpenSettings={() => {}}
            />
          </View>
          <View class="flex-col gap-[10px]" style={{ flex: 1 }}>
            <MeQuickActionTile
              label="推荐历史"
              kind="history"
              isPhone={() => false}
              isDark={() => cur().isDark}
            />
            <MeQuickActionTile
              label="收藏相似度"
              kind="similarity"
              isPhone={() => false}
              isDark={() => cur().isDark}
            />
          </View>
        </View>
      )}

      {/* _MeDirectEntriesStrip: 4-up desktop / 2×2 mobile */}
      {cur().isPhone ? (
        <View class="flex-col gap-[8px]">
          <View class="flex-row gap-[8px]">
            <MeDirectEntryTile label="收藏" count={128} tone="primary" isPhone={() => true} isDark={() => cur().isDark} />
            <MeDirectEntryTile label="留存" count={42} tone="secondary" isPhone={() => true} isDark={() => cur().isDark} />
          </View>
          <View class="flex-row gap-[8px]">
            <MeDirectEntryTile label="收件" count={9} tone="tertiary" isPhone={() => true} isDark={() => cur().isDark} />
            <MeDirectEntryTile label="历史" count={314} tone="muted" isPhone={() => true} isDark={() => cur().isDark} />
          </View>
        </View>
      ) : (
        <View class="flex-row gap-[10px]">
          <MeDirectEntryTile label="收藏" count={128} tone="primary" isPhone={() => false} isDark={() => cur().isDark} />
          <MeDirectEntryTile label="留存" count={42} tone="secondary" isPhone={() => false} isDark={() => cur().isDark} />
          <MeDirectEntryTile label="收件" count={9} tone="tertiary" isPhone={() => false} isDark={() => cur().isDark} />
          <MeDirectEntryTile label="历史" count={314} tone="muted" isPhone={() => false} isDark={() => cur().isDark} />
        </View>
      )}

      {/* VenireWidgetBoardHeader */}
      <View class="flex-row items-center justify-between pt-[4px]">
        <Text
          class="text-[16px] leading-[22px] font-bold"
          style={{ color: s().onSurface }}
        >
          我的工作台
        </Text>
        <View
          class="px-[12px] py-[6px] rounded-full"
          style={{ backgroundColor: s().secondaryContainer }}
        >
          <Text
            class="text-[12px] leading-[14px] font-semibold"
            style={{ color: s().onSecondaryContainer }}
          >
            编辑布局
          </Text>
        </View>
      </View>

      {/* Representative VenireWidgetBoard row: Downloads widget embeds PtiloDownloadActiveStrip */}
      {cur().isPhone ? (
        <MeBoardWidgetCard title="下载队列" subtitle="1 项进行中" isDark={() => cur().isDark}>
          <PtiloDownloadActiveStrip
            tasks={ACTIVE_DOWNLOAD_TASKS}
            isDark={() => cur().isDark}
            onOpen={() => {}}
            onRetry={() => {}}
          />
        </MeBoardWidgetCard>
      ) : (
        <View class="flex-row items-stretch gap-[12px]">
          <View style={{ flex: 2 }}>
            <MeBoardWidgetCard title="下载队列" subtitle="1 项进行中" isDark={() => cur().isDark}>
              <PtiloDownloadActiveStrip
                tasks={ACTIVE_DOWNLOAD_TASKS}
                isDark={() => cur().isDark}
                onOpen={() => {}}
                onRetry={() => {}}
              />
            </MeBoardWidgetCard>
          </View>
          <View style={{ flex: 1 }}>
            <MeBoardWidgetCard title="外观主题" subtitle="Energy" isDark={() => cur().isDark}>
              <Text
                class="text-[12px] leading-[17px]"
                style={{ color: s().onSurfaceVariant }}
              >
                {cur().isDark ? "深色 · 纯中性灰度" : "浅色 · 纯中性灰度"}
              </Text>
            </MeBoardWidgetCard>
          </View>
          <View style={{ flex: 1 }}>
            <MeBoardWidgetCard title="数据中心" subtitle="本周" isDark={() => cur().isDark}>
              <Text
                class="text-[22px] leading-[26px] font-extrabold"
                style={{ color: s().onSurface }}
              >
                493
              </Text>
              <Text
                class="text-[11px] leading-[14px]"
                style={{ color: s().onSurfaceVariant }}
              >
                浏览与收藏条目
              </Text>
            </MeBoardWidgetCard>
          </View>
        </View>
      )}

      <View class="absolute right-0 bottom-0" style={{ opacity: 0.001 }}>
        <Button onPress={() => idx.update((n) => n + 1)}>NEXT_STATE</Button>
      </View>
    </View>
  );
}

mount(MeShowcase);
