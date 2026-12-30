/**
 * 1:1 Flutter -> NSH parity port for `venire_quick_review` UI widgets:
 * - `flutter/packages/venire_quick_review/lib/src/quick_review_bottom_bar.dart`
 * - `flutter/packages/venire_quick_review/lib/src/quick_review_options_panel.dart`
 * - Types & helper referenced from `quick_review_models.dart`
 *
 * Reuses `nsh-m3` (0.3.3) components, `useVenireExpressiveTheme` semantic roles,
 * and `VenireGlyph` exact vector icons.
 */

import { Scroll, Text, View, computed, signal, type JSX } from "nsh";
import {
  Button, Card, Chip, Dialog, Divider,
  IconButton, Switch, TextField, Tooltip,
} from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";

// ---------------------------------------------------------------------------
// Types & helpers 1:1 aligned with `quick_review_models.dart`
// ---------------------------------------------------------------------------

/** 1:1 对齐 Flutter `QuickReviewLayout`。 */
export type QuickReviewLayout = "grid" | "focused";
export const QUICK_REVIEW_LAYOUT_LABELS: Readonly<Record<QuickReviewLayout, string>> = {
  grid: "网格总览",
  focused: "逐件回顾",
};

/** 1:1 对齐 Flutter `QuickReviewSource`。 */
export type QuickReviewSource = "following" | "bookmarks" | "history" | "both";
export const QUICK_REVIEW_SOURCES: readonly QuickReviewSource[] = ["following", "bookmarks", "history", "both"];
export const QUICK_REVIEW_SOURCE_LABELS: Readonly<Record<QuickReviewSource, string>> = {
  following: "关注动态",
  bookmarks: "收藏",
  history: "浏览历史",
  both: "收藏与历史",
};

/** 1:1 对齐 Flutter `QuickReviewMedia`。 */
export type QuickReviewMedia = "illustrations" | "novels" | "both";
export const QUICK_REVIEW_MEDIAS: readonly QuickReviewMedia[] = ["illustrations", "novels", "both"];
export const QUICK_REVIEW_MEDIA_LABELS: Readonly<Record<QuickReviewMedia, string>> = {
  illustrations: "仅图片",
  novels: "仅小说",
  both: "图片与小说",
};

/** 1:1 对齐 Flutter `QuickReviewResetScope`。 */
export type QuickReviewResetScope = "currentBatch" | "account";

/** 1:1 对齐 Flutter `QuickReviewPreferences`。 */
export interface QuickReviewPreferences {
  readonly layout: QuickReviewLayout;
  readonly source: QuickReviewSource;
  readonly batchSize: number;
  readonly filterRead: boolean;
  readonly includePartialImages: boolean;
  readonly media: QuickReviewMedia;
  readonly openDetailOnImageTap: boolean;
}

/** 1:1 对齐 Flutter `parseReviewSize`。 */
export function parseReviewSize(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function preferencesEqual(a: QuickReviewPreferences, b: QuickReviewPreferences): boolean {
  return (
    a.layout === b.layout &&
    a.source === b.source &&
    a.batchSize === b.batchSize &&
    a.filterRead === b.filterRead &&
    a.includePartialImages === b.includePartialImages &&
    a.media === b.media &&
    a.openDetailOnImageTap === b.openDetailOnImageTap
  );
}

// ---------------------------------------------------------------------------
// `shouldShowQuickReviewBottomBarBubble` & `QuickReviewBottomBar`
// ---------------------------------------------------------------------------

export interface ShouldShowQuickReviewBottomBarBubbleInput {
  readonly hasWorkspaces: boolean;
  readonly isPhone: boolean;
  readonly mobileBubbleInTopBar: boolean;
  readonly desktopBubbleInBottomDock?: boolean;
}

/** 1:1 对齐 Flutter `shouldShowQuickReviewBottomBarBubble`。 */
export function shouldShowQuickReviewBottomBarBubble(
  input: ShouldShowQuickReviewBottomBarBubbleInput,
): boolean {
  if (!input.hasWorkspaces) return false;
  return input.isPhone ? !input.mobileBubbleInTopBar : (input.desktopBubbleInBottomDock ?? true);
}

export interface QuickReviewBottomBarProps {
  readonly hasActiveBatch: boolean;
  readonly enabled: boolean;
  readonly canGoPreviousBatch: boolean;
  readonly canGoNextSavedBatch: boolean;
  readonly onPreviousBatch: () => void;
  readonly onNextBatch: () => void;
  readonly onCompleteBatch: () => void;
  readonly onEndBatch: () => void;
  readonly onMinimize?: () => void;
  readonly onPopOutToBubble?: () => void;
  readonly onClose?: () => void;
  readonly trailingBubbleSlot?: JSX.Element;
}

/** 1:1 对齐 Flutter `QuickReviewBottomBar` + `WorkspaceContextBottomBar` 居中悬浮超椭圆胶囊。 */
export function QuickReviewBottomBar(props: QuickReviewBottomBarProps) {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const nextLabel = props.canGoNextSavedBatch ? "下一批" : "快进下一批";
  const prevEnabled = props.enabled && props.canGoPreviousBatch;
  const hasLeadingWindow = Boolean(props.onMinimize || props.onPopOutToBubble);
  const hasTrailingWindow = Boolean(props.onClose || props.trailingBubbleSlot);

  if (!props.hasActiveBatch && !hasLeadingWindow && !hasTrailingWindow) {
    return null;
  }

  return (
    <View
      testID="quick_review_bottom_bar"
      accessibilityLabel="快速回顾底栏"
      style={{
        alignSelf: "center",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        borderCurve: "continuous",
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        backgroundColor: scheme().surfaceContainerHigh,
        columnGap: 4,
      }}
    >
      {props.onMinimize ? (
        <Tooltip text="收起为气泡" placement="top">
          <IconButton
            testID="quick_review_minimize"
            accessibilityLabel="收起为气泡"
            variant="text"
            size={38}
            onPress={props.onMinimize}
          >
            <VenireGlyph name="windowMinimize" size={18} color={() => scheme().onSurfaceVariant} />
          </IconButton>
        </Tooltip>
      ) : props.onPopOutToBubble ? (
        <Tooltip text="转为悬浮气泡" placement="top">
          <IconButton
            testID="quick_review_pop_out"
            accessibilityLabel="转为悬浮气泡"
            variant="text"
            size={38}
            onPress={props.onPopOutToBubble}
          >
            <VenireGlyph name="openInFull" size={18} color={() => scheme().onSurfaceVariant} />
          </IconButton>
        </Tooltip>
      ) : null}

      {props.hasActiveBatch ? (
        <>
          <Tooltip text="上一批" placement="top">
            <IconButton
              testID="quick_review_prev_batch"
              accessibilityLabel="上一批"
              variant="text"
              size={38}
              disabled={!prevEnabled}
              onPress={props.onPreviousBatch}
            >
              <VenireGlyph
                name="chevronBack"
                size={18}
                color={() => (prevEnabled ? scheme().onSurface : scheme().onSurfaceVariant)}
              />
            </IconButton>
          </Tooltip>
          <Tooltip text={nextLabel} placement="top">
            <IconButton
              testID="quick_review_next_batch"
              accessibilityLabel={nextLabel}
              variant="tonal"
              size={38}
              selected={true}
              disabled={!props.enabled}
              onPress={props.onNextBatch}
            >
              <VenireGlyph name="chevronForward" size={18} color={() => scheme().onSecondaryContainer} />
            </IconButton>
          </Tooltip>
          <Tooltip text="本批全部标为已读" placement="top">
            <IconButton
              testID="quick_review_complete_batch"
              accessibilityLabel="本批全部标为已读"
              variant="text"
              size={38}
              disabled={!props.enabled}
              onPress={props.onCompleteBatch}
            >
              <VenireGlyph
                name="check"
                size={18}
                color={() => (props.enabled ? scheme().onSurface : scheme().onSurfaceVariant)}
              />
            </IconButton>
          </Tooltip>
          <Tooltip text="结束批次" placement="top">
            <IconButton
              testID="quick_review_end_batch"
              accessibilityLabel="结束批次"
              variant="text"
              size={38}
              disabled={!props.enabled}
              onPress={props.onEndBatch}
            >
              <VenireGlyph
                name="stopCircle"
                fill={1}
                size={18}
                color={() => (props.enabled ? scheme().onSurface : scheme().onSurfaceVariant)}
              />
            </IconButton>
          </Tooltip>
        </>
      ) : null}

      {props.onClose ? (
        <Tooltip text="关闭" placement="top">
          <IconButton
            testID="quick_review_close"
            accessibilityLabel="关闭快速回顾"
            variant="text"
            size={38}
            onPress={props.onClose}
          >
            <VenireGlyph name="close" size={18} color={() => scheme().error} />
          </IconButton>
        </Tooltip>
      ) : null}

      {props.trailingBubbleSlot ?? null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// `QuickReviewOptionsContent`
// ---------------------------------------------------------------------------

export interface QuickReviewOptionsContentProps {
  readonly preferences: QuickReviewPreferences;
  readonly hasAccount: boolean;
  readonly hasBatch: boolean;
  readonly busy: boolean;
  readonly onDismiss: () => void;
  readonly onSave: (next: QuickReviewPreferences) => Promise<boolean>;
  readonly onReset: (scope: QuickReviewResetScope) => void;
  readonly presentation?: string;
  readonly onPresentationChange?: (next: string) => Promise<boolean>;
  readonly saveError?: () => string | null;
  readonly gridLabel?: string;
  readonly autoAdvance?: boolean;
  readonly onAutoAdvanceChange?: (enabled: boolean) => Promise<boolean>;
  readonly autoEnterReview?: boolean;
  readonly onAutoEnterReviewChange?: (enabled: boolean) => Promise<boolean>;
  readonly fixedSourceLabel?: string;
}

const BATCH_SIZE_PRESETS = [20, 40, 80, 120, 0] as const;

/** 1:1 对齐 Flutter `QuickReviewOptionsContent`。 */
export function QuickReviewOptionsContent(props: QuickReviewOptionsContentProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  const source = signal<QuickReviewSource>(props.preferences.source);
  const sizeText = signal<string>(props.preferences.batchSize > 0 ? String(props.preferences.batchSize) : "");
  const filterRead = signal<boolean>(props.preferences.filterRead);
  const includePartial = signal<boolean>(props.preferences.includePartialImages);
  const media = signal<QuickReviewMedia>(props.preferences.media);
  const openDetailOnTap = signal<boolean>(props.preferences.openDetailOnImageTap);
  const presentation = signal<string>(props.presentation ?? "masonry");
  const savingPresentation = signal<boolean>(false);
  const savingPreferences = signal<boolean>(false);
  const saveError = signal<string | null>(null);
  const autoAdvance = signal<boolean>(props.autoAdvance ?? false);
  const savingAutoAdvance = signal<boolean>(false);
  const autoEnterReview = signal<boolean>(props.autoEnterReview ?? true);
  const savingAutoEnterReview = signal<boolean>(false);
  const pendingResetScope = signal<QuickReviewResetScope | null>(null);

  const isBusy = computed(() => props.busy || savingPreferences());
  const parsedSize = computed(() => parseReviewSize(sizeText()));
  const nextPreferences = computed<QuickReviewPreferences | null>(() => {
    const parsed = parsedSize();
    if (parsed === null) return null;
    return {
      layout: props.preferences.layout,
      source: source(),
      batchSize: parsed,
      filterRead: filterRead(),
      includePartialImages: includePartial(),
      media: media(),
      openDetailOnImageTap: openDetailOnTap(),
    };
  });
  const canSave = computed(() => {
    const next = nextPreferences();
    return !isBusy() && next !== null && !preferencesEqual(next, props.preferences);
  });

  const layoutEntries: readonly (readonly [string, string])[] = [
    ["masonry", "瀑布流"],
    ...(props.gridLabel ? ([["grid", props.gridLabel]] as const) : []),
    ["social", "信息流"],
    ["stack", "卡片栈"],
  ];

  const handleSavePreferences = async (next: QuickReviewPreferences) => {
    if (isBusy()) return;
    savingPreferences.set(true);
    saveError.set(null);
    try {
      if (!(await props.onSave(next))) saveError.set(props.saveError?.() ?? null);
    } finally {
      savingPreferences.set(false);
    }
  };

  const handleChangePresentation = async (next: string) => {
    const save = props.onPresentationChange;
    if (!save || savingPresentation() || next === presentation()) return;
    savingPresentation.set(true);
    try {
      if (await save(next)) presentation.set(next);
    } finally {
      savingPresentation.set(false);
    }
  };

  const handleChangeAutoAdvance = async (enabled: boolean) => {
    const save = props.onAutoAdvanceChange;
    if (!save || savingAutoAdvance()) return;
    savingAutoAdvance.set(true);
    try {
      if (await save(enabled)) autoAdvance.set(enabled);
    } finally {
      savingAutoAdvance.set(false);
    }
  };

  const handleChangeAutoEnterReview = async (enabled: boolean) => {
    const save = props.onAutoEnterReviewChange;
    if (!save || savingAutoEnterReview()) return;
    savingAutoEnterReview.set(true);
    try {
      if (await save(enabled)) autoEnterReview.set(enabled);
    } finally {
      savingAutoEnterReview.set(false);
    }
  };

  const sectionTitle = (title: string) => (
    <View class="px-1 py-1">
      <Text class="text-sm font-bold" style={{ color: colors().primary }}>{title}</Text>
    </View>
  );

  return (
    <View class="flex-1 w-full">
      <Scroll class="flex-1" contentClass="px-4 pb-4 gap-3">
        <View class="flex-row items-center justify-between gap-2 pt-1">
          <Text class="flex-1 text-xl font-semibold" role="header" style={{ color: colors().onSurface }}>回顾设置</Text>
          <Button variant="text" label="关闭" accessibilityLabel="关闭回顾设置" onPress={props.onDismiss} />
        </View>

        {sectionTitle("浏览与交互")}
        <Card variant="filled" containerColor="surfaceContainerLow" shape="large">
          <View class="p-3.5 gap-2.5 w-full">
            <View class="flex-row items-center gap-2.5">
              <VenireGlyph name="dashboard" fill={1} size={20} color={() => colors().onSurface} />
              <Text class="text-sm font-semibold" style={{ color: colors().onSurface }}>浏览布局</Text>
            </View>
            <View class="flex-row flex-wrap gap-2">
              {layoutEntries.map(([id, label]) => (
                <Chip
                  testID={`quick_review_layout_${id}`}
                  variant="filter"
                  label={label}
                  selected={presentation() === id}
                  disabled={isBusy() || savingPresentation() || !props.onPresentationChange}
                  onPress={() => { void handleChangePresentation(id); }}
                />
              ))}
            </View>
            <Divider />
            <SwitchRow
              testID="quick_review_open_detail_tap"
              checked={openDetailOnTap()}
              disabled={isBusy()}
              title="点击图片进入详情页"
              subtitle="关闭后点击图片只标记为已看，留在当前回顾批次"
              onChange={(checked) => openDetailOnTap.set(checked)}
            />
            <SwitchRow
              testID="quick_review_auto_advance"
              checked={autoAdvance()}
              disabled={isBusy() || savingAutoAdvance() || !props.onAutoAdvanceChange}
              title="完成后进入下一批"
              subtitle="开启后点「完成」把整批标为已读，并直接开始下一批"
              onChange={(checked) => { void handleChangeAutoAdvance(checked); }}
            />
            <SwitchRow
              testID="quick_review_auto_enter_review"
              checked={autoEnterReview()}
              disabled={isBusy() || savingAutoEnterReview() || !props.onAutoEnterReviewChange}
              title="进入时直接开始回顾"
              subtitle="开启后进入回顾页若无活跃批次，自动开始回顾，跳过初始引导页"
              onChange={(checked) => { void handleChangeAutoEnterReview(checked); }}
            />
          </View>
        </Card>

        {sectionTitle("作品来源与已读过滤")}
        <Card variant="filled" containerColor="surfaceContainerLow" shape="large">
          <View class="p-3.5 gap-2.5 w-full">
            <Text class="text-sm font-semibold" style={{ color: colors().onSurface }}>作品类型</Text>
            {props.fixedSourceLabel ? (
              <Text class="text-sm" style={{ color: colors().onSurface }}>{QUICK_REVIEW_MEDIA_LABELS[media()]}</Text>
            ) : (
              <View class="flex-row flex-wrap gap-2">
                {QUICK_REVIEW_MEDIAS.map((m) => (
                  <Chip variant="filter" label={QUICK_REVIEW_MEDIA_LABELS[m]} selected={media() === m} disabled={isBusy()} onPress={() => media.set(m)} />
                ))}
              </View>
            )}
            <Divider />
            <Text class="text-sm font-semibold" style={{ color: colors().onSurface }}>作品来源</Text>
            {props.fixedSourceLabel ? (
              <Text class="text-sm" style={{ color: colors().onSurface }}>{props.fixedSourceLabel}</Text>
            ) : props.hasAccount ? (
              <View class="flex-row flex-wrap gap-2">
                {QUICK_REVIEW_SOURCES.map((s) => (
                  <Chip variant="filter" label={QUICK_REVIEW_SOURCE_LABELS[s]} selected={source() === s} disabled={isBusy()} onPress={() => source.set(s)} />
                ))}
              </View>
            ) : (
              <Text class="text-xs" style={{ color: colors().onSurfaceVariant }}>未登录时使用本机浏览历史；登录后可选关注动态与收藏。</Text>
            )}
            <Divider />
            <SwitchRow checked={filterRead()} disabled={isBusy()} title="过滤已读内容" subtitle="跳过已看过的作品，仅展示未读内容" onChange={(checked) => filterRead.set(checked)} />
            {media() !== "novels" ? (
              <SwitchRow
                checked={includePartial()}
                disabled={!filterRead() || isBusy()}
                title="保留首张已读、尚未看完的图组"
                subtitle="即使首张已读，也从第一张未读图片开始回顾"
                onChange={(checked) => includePartial.set(checked)}
              />
            ) : null}
          </View>
        </Card>

        {sectionTitle("批次数量")}
        <Card variant="filled" containerColor="surfaceContainerLow" shape="large">
          <View class="p-3.5 gap-2.5 w-full">
            <Text class="text-sm font-semibold" style={{ color: colors().onSurface }}>每批作品数</Text>
            <View class="flex-row flex-wrap gap-2">
              {BATCH_SIZE_PRESETS.map((preset) => (
                <Chip
                  variant="filter"
                  label={preset === 0 ? "不限" : `${preset} 件`}
                  selected={parsedSize() === preset}
                  disabled={isBusy()}
                  onPress={() => sizeText.set(preset === 0 ? "" : String(preset))}
                />
              ))}
            </View>
            <TextField
              variant="outlined"
              shape="large"
              value={sizeText()}
              disabled={isBusy()}
              keyboardType="number-pad"
              label="自定义每批作品数"
              placeholder="不限"
              errorText={parsedSize() === null ? "请输入正整数，或留空表示不限。" : null}
              supportingText="按作品计数，图组算 1 件；留空不限。保存后立即按新批次数生成。"
              onChange={(e) => sizeText.set(e.value)}
            />
            <View class="flex-row items-center gap-2 pt-1">
              <Button
                variant="filled"
                label="保存并应用"
                accessibilityLabel="保存并应用回顾设置"
                disabled={!canSave()}
                loading={savingPreferences()}
                onPress={() => {
                  const next = nextPreferences();
                  if (next) void handleSavePreferences(next);
                }}
              />
            </View>
            {saveError() ? (
              <Text testID="quick_review_preferences_save_error" class="text-xs" role="alert" style={{ color: colors().error }}>
                {saveError()}
              </Text>
            ) : null}
          </View>
        </Card>

        {sectionTitle("修复已读记录")}
        <Card variant="filled" containerColor="surfaceContainerLow" shape="large">
          <View class="p-3.5 gap-2.5 w-full">
            <Text class="text-sm" style={{ color: colors().onSurfaceVariant }}>
              清除误标的已读及逐页阅读进度，同时移除旧回顾批次。不会取消收藏、删除作品或推荐历史，也不影响其他账号；已跳过记录保留。
            </Text>
            <View class="flex-row flex-wrap gap-2">
              {props.hasBatch ? (
                <Button variant="outlined" label="重置本批已读" accessibilityLabel="重置本批已读" disabled={isBusy()} onPress={() => pendingResetScope.set("currentBatch")} />
              ) : null}
              <Button
                variant="text"
                label={props.hasAccount ? "重置当前账号全部已读" : "重置本机游客已读"}
                accessibilityLabel={props.hasAccount ? "重置当前账号全部已读" : "重置本机游客已读"}
                disabled={isBusy()}
                onPress={() => pendingResetScope.set("account")}
              />
            </View>
          </View>
        </Card>
      </Scroll>

      <Dialog
        open={pendingResetScope() !== null}
        title={pendingResetScope() === "currentBatch" ? "重置本批已读？" : "重置全部已读？"}
        accessibilityLabel="确认重置已读记录"
        onDismiss={() => pendingResetScope.set(null)}
        actions={
          <View class="flex-row items-center gap-2">
            <Button variant="text" label="取消" accessibilityLabel="取消重置已读" onPress={() => pendingResetScope.set(null)} />
            <Button
              variant="filled"
              label="重置已读"
              accessibilityLabel="确认重置已读"
              onPress={() => {
                const scope = pendingResetScope();
                pendingResetScope.set(null);
                if (scope) props.onReset(scope);
              }}
            />
          </View>
        }
      >
        <Text class="text-sm" style={{ color: colors().onSurfaceVariant }}>
          此操作无法撤销。旧批次缓存会一并清除，按已保存的设置生成新回顾；若网络不可用，下次开始时会重新生成。重新打开或收藏作品后仍会正常记录已读。
        </Text>
      </Dialog>
    </View>
  );
}

interface SwitchRowProps {
  readonly testID?: string;
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly title: string;
  readonly subtitle: string;
  readonly onChange: (checked: boolean) => void;
}

function SwitchRow(props: SwitchRowProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View class="flex-row items-center justify-between gap-3 py-1">
      <View class="flex-1 gap-0.5">
        <Text class="text-sm font-medium" style={{ color: theme().colors.onSurface }}>{props.title}</Text>
        <Text class="text-xs" style={{ color: theme().colors.onSurfaceVariant }}>{props.subtitle}</Text>
      </View>
      <Switch testID={props.testID} checked={props.checked} disabled={props.disabled} accessibilityLabel={props.title} onChange={(e) => props.onChange(e.checked)} />
    </View>
  );
}
