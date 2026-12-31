// 1:1 Rossi MD3E Bento popover for Manga Translation (`reader_translate_detail_popover.dart`
// + `reader_translate_detail_cards.dart`).
// Structure:
// 1. Expressive status header card + master M3 Switch
// 2. Stage preprocess Bento card (OCR / 擦字 / 翻译 status pills + target stage ButtonGroup)
// 3. Chapter pre-translate queue Bento card (LinearProgressIndicator + per-page status strip + controls)
// 4. Display mode & quick toggles Bento card (叠层/烘焙, 翻页自动译, 跳过擦字, 双语对照)
// Zero hardcoded hex colors — strictly bound to `useVenireExpressiveTheme()`.

import { Scroll, Text, View, signal } from "nsh";
import {
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Icon,
  IconButton,
  LinearProgressIndicator,
  Switch,
} from "nsh-m3";
import {
  CHECK_CIRCLE,
  CLOSE,
  LAYERS,
  PLAY_ARROW,
  TRANSLATE,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";
import type { ReaderTranslateState, TranslateDisplayMode } from "./rossi_native_session";

export type TranslatePreprocessStage = "ocr" | "inpaint" | "translate";

export interface RossiTranslatePopoverProps {
  readonly translate: ReaderTranslateState;
  readonly currentPage: number;
  readonly totalPages: number;
  readonly maxHeight?: number;
  readonly preprocessStage?: TranslatePreprocessStage;
  readonly autoTranslateEnabled?: boolean;
  readonly skipInpaintEnabled?: boolean;
  readonly onSetPreprocessStage?: (stage: TranslatePreprocessStage) => void;
  readonly onSetAutoTranslate?: (enabled: boolean) => void;
  readonly onSetSkipInpaint?: (enabled: boolean) => void;
  readonly onClose: () => void;
  readonly onTogglePageTranslation?: () => void;
  readonly onSetDisplayMode?: (mode: TranslateDisplayMode) => void;
  readonly onToggleBilingualPanel?: () => void;
  readonly onStartChapterPreTranslate?: () => void;
  readonly onPauseChapterPreTranslate?: () => void;
  readonly onStopChapterPreTranslate?: () => void;
}

function TranslateBadge(props: { readonly text: string; readonly active?: boolean }) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: props.active
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerHighest,
      }}
    >
      <Text
        style={{
          fontSize: 10.5,
          lineHeight: 13,
          fontWeight: "700",
          color: props.active
            ? theme().colors.onSecondaryContainer
            : theme().colors.onSurfaceVariant,
        }}
      >
        {props.text}
      </Text>
    </View>
  );
}

function StageStatusPill(props: { readonly label: string; readonly ready: boolean }) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      class="flex-1 flex-row items-center justify-center gap-[4px] px-[6px] py-[4px]"
      style={{
        borderRadius: 8,
        backgroundColor: props.ready
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerHighest,
      }}
    >
      {props.ready ? (
        <Icon source={CHECK_CIRCLE} size={12} color="onSecondaryContainer" />
      ) : null}
      <Text
        class="truncate"
        style={{
          fontSize: 10.5,
          fontWeight: "600",
          color: props.ready
            ? theme().colors.onSecondaryContainer
            : theme().colors.onSurfaceVariant,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

/**
 * 1:1 port of `ReaderTranslateDetailPopover` (`reader_translate_detail_popover.dart`).
 */
export function RossiTranslatePopover(props: RossiTranslatePopoverProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();
  const localTargetStage = signal<TranslatePreprocessStage>("translate");
  const localAutoTranslate = signal(false);
  const localSkipInpaint = signal(false);
  const targetStage = () => props.preprocessStage ?? localTargetStage();
  const autoTranslate = () => props.autoTranslateEnabled ?? localAutoTranslate();
  const skipInpaint = () => props.skipInpaintEnabled ?? localSkipInpaint();
  const setTargetStage = (next: TranslatePreprocessStage) => {
    if (props.onSetPreprocessStage) props.onSetPreprocessStage(next);
    else localTargetStage.set(next);
  };
  const setAutoTranslate = (next: boolean) => {
    if (props.onSetAutoTranslate) props.onSetAutoTranslate(next);
    else localAutoTranslate.set(next);
  };
  const setSkipInpaint = (next: boolean) => {
    if (props.onSetSkipInpaint) props.onSetSkipInpaint(next);
    else localSkipInpaint.set(next);
  };

  const tr = () => props.translate;
  const isShowing = () => tr().pageEnabled && tr().phase === "showing";
  const isBlocked = () => tr().phase === "blocked_by_original_preview";
  const isPageOn = () => tr().pageEnabled || isBlocked();
  const chapterRunning = () => tr().chapterPhase === "running";
  const chapterPaused = () => tr().chapterPhase === "paused";
  const effectiveTotal = () => (tr().chapterTotal > 0 ? tr().chapterTotal : props.totalPages);
  const progressRatio = () =>
    effectiveTotal() > 0 ? Math.max(0, Math.min(1, tr().chapterDone / effectiveTotal())) : 0;
  const hasBlocks = () => (tr().blocks?.length ?? 0) > 0;

  const modeBadge = () =>
    skipInpaint()
      ? "轻量覆盖"
      : tr().displayMode === "overlay"
        ? readerLabel("translateOverlay")
        : readerLabel("translateBaked");

  const headerTitle = () => {
    if (chapterRunning()) return "整章预翻译中";
    if (isBlocked()) return "正在对比原图";
    if (isShowing()) return "当前页译文已开启";
    if (tr().phase === "failed") return "翻译存在失败项";
    return "漫画翻译";
  };

  const headerSubtitle = () => {
    if (isBlocked()) return "关闭原图对比后恢复译文显示";
    if (chapterRunning()) return `已完成 ${tr().chapterDone} / ${effectiveTotal()} 页`;
    if (hasBlocks()) return `当前页识别 ${tr().blocks?.length ?? 0} 处气泡`;
    return `第 ${props.currentPage + 1} 页 · ${tr().displayMode === "overlay" ? "叠层渲染" : "烘焙重绘"}`;
  };

  const chapterStatusBadge = () => {
    if (chapterRunning()) return `${tr().chapterDone}/${effectiveTotal()}`;
    if (chapterPaused()) return "已暂停";
    if (tr().chapterPhase === "completed") return "已完成";
    return "空闲";
  };

  // Show up to 24 page cells in the horizontal chapter status strip so it stays snappy.
  const visibleStripCount = () => Math.min(effectiveTotal(), 24);

  return (
    <Card
      testID="rossi-topbar-panel-translate"
      variant="filled"
      radius={22}
      containerColor="surfaceContainerLow"
      style={{ width: 324, maxWidth: "100%" }}
    >
      <Scroll style={{ maxHeight: props.maxHeight ?? 540 }}>
        <View class="flex-col gap-[8px] p-[14px]">
          {/* 1. Expressive status header card + master Switch */}
          <View class="flex-row items-center gap-[10px]">
            <View
              class="items-center justify-center"
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: isPageOn()
                  ? theme().colors.primaryContainer
                  : theme().colors.surfaceContainerHighest,
              }}
            >
              <Icon
                source={tr().pageEnabled && tr().displayMode === "overlay" ? LAYERS : TRANSLATE}
                size={19}
                color={isPageOn() ? "onPrimaryContainer" : "onSurfaceVariant"}
              />
            </View>
            <View class="flex-1 flex-col gap-[2px]" style={{ minWidth: 0 }}>
              <View class="flex-row items-center gap-[6px]">
                <Text
                  class="truncate"
                  style={{
                    fontSize: 13.5,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                  }}
                >
                  {headerTitle()}
                </Text>
                <TranslateBadge text={modeBadge()} active={isPageOn()} />
              </View>
              <Text
                class="truncate"
                style={{ fontSize: 10.5, color: theme().colors.onSurfaceVariant }}
              >
                {headerSubtitle()}
              </Text>
            </View>
            <Switch
              testID="rossi-translate-page-toggle"
              checked={isPageOn()}
              icons
              accessibilityLabel={readerLabel("translatePage")}
              onChange={() => props.onTogglePageTranslation?.()}
            />
          </View>

          {/* 2. Stage preprocess Bento card (OCR / 擦字 / 翻译) */}
          <View
            class="flex-col gap-[8px] px-[11px] py-[9px]"
            style={{
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainerHigh,
            }}
          >
            <View class="flex-row items-center justify-between">
              <View class="flex-row items-center gap-[6px]">
                <Icon
                  source={LAYERS}
                  size={15}
                  color={isPageOn() ? "primary" : "onSurfaceVariant"}
                />
                <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
                  分阶段预处理
                </Text>
              </View>
              <View class="flex-row items-center gap-[4px]">
                <TranslateBadge text={`P${props.currentPage + 1}`} active={isPageOn()} />
                <IconButton
                  testID="rossi-topbar-panel-close-btn"
                  size="small"
                  accessibilityLabel={readerLabel("closePanel")}
                  onPress={props.onClose}
                >
                  <Icon source={CLOSE} size={16} color="onSurfaceVariant" />
                </IconButton>
              </View>
            </View>

            <View class="flex-row items-center gap-[6px]">
              <StageStatusPill label="OCR" ready={hasBlocks() || isPageOn()} />
              <StageStatusPill
                label={skipInpaint() ? "擦字(跳过)" : "擦字"}
                ready={skipInpaint() || (isPageOn() && tr().displayMode === "baked")}
              />
              <StageStatusPill label="翻译" ready={isPageOn()} />
            </View>

            <ButtonGroup variant="connected" size="extraSmall" class="w-full">
              <ButtonGroupItem
                class="flex-1"
                label="仅OCR"
                selected={targetStage() === "ocr"}
                disabled={chapterRunning()}
                onPress={() => setTargetStage("ocr")}
              />
              <ButtonGroupItem
                class="flex-1"
                label="含擦字"
                selected={targetStage() === "inpaint"}
                disabled={chapterRunning()}
                onPress={() => setTargetStage("inpaint")}
              />
              <ButtonGroupItem
                class="flex-1"
                label="完整译"
                selected={targetStage() === "translate"}
                disabled={chapterRunning()}
                onPress={() => setTargetStage("translate")}
              />
            </ButtonGroup>
          </View>

          {/* 3. Chapter pre-translate queue Bento card */}
          <View
            class="flex-col gap-[8px] px-[11px] py-[9px]"
            style={{
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainerHigh,
            }}
          >
            <View class="flex-row items-center justify-between">
              <View class="flex-row items-center gap-[6px]">
                <Icon
                  source={PLAY_ARROW}
                  size={15}
                  color={chapterRunning() ? "primary" : "onSurfaceVariant"}
                />
                <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
                  整章预翻译
                </Text>
              </View>
              <TranslateBadge
                text={chapterStatusBadge()}
                active={chapterRunning() || tr().chapterPhase === "completed"}
              />
            </View>

            {tr().chapterPhase !== "idle" && effectiveTotal() > 0 ? (
              <LinearProgressIndicator
                value={progressRatio()}
                thickness={5}
                stopIndicator={false}
              />
            ) : null}

            {/* Horizontal page status strip (`_ChapterPageStatusStrip`) */}
            {visibleStripCount() > 0 ? (
              <Scroll horizontal style={{ height: 24 }}>
                <View class="flex-row items-center gap-[4px]">
                  {Array.from({ length: visibleStripCount() }, (_, i) => {
                    const isCurrent = i === props.currentPage;
                    const isDone = i < tr().chapterDone;
                    const isActive = chapterRunning() && i === tr().chapterDone;
                    return (
                      <View
                        class="items-center justify-center"
                        style={{
                          minWidth: 24,
                          height: 22,
                          paddingHorizontal: 5,
                          borderRadius: 6,
                          borderWidth: isCurrent ? 1.5 : 1,
                          borderColor: isCurrent || isActive
                            ? theme().colors.primary
                            : theme().colors.outlineVariant,
                          backgroundColor: isDone
                            ? theme().colors.primaryContainer
                            : isActive
                              ? theme().colors.secondaryContainer
                              : theme().colors.surfaceContainer,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: isCurrent || isActive ? "700" : "600",
                            color: isDone
                              ? theme().colors.onPrimaryContainer
                              : isActive
                                ? theme().colors.onSecondaryContainer
                                : theme().colors.onSurfaceVariant,
                          }}
                        >
                          {`${i + 1}`}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </Scroll>
            ) : null}

            {chapterRunning() ? (
              <ButtonGroup variant="connected" size="extraSmall" class="w-full">
                <ButtonGroupItem
                  testID="rossi-translate-chapter-pause"
                  class="flex-1"
                  label={readerLabel("pause")}
                  selected
                  onPress={props.onPauseChapterPreTranslate}
                />
                <ButtonGroupItem
                  testID="rossi-translate-chapter-stop"
                  class="flex-1"
                  label={readerLabel("stop")}
                  onPress={props.onStopChapterPreTranslate}
                />
              </ButtonGroup>
            ) : chapterPaused() ? (
              <ButtonGroup variant="connected" size="extraSmall" class="w-full">
                <ButtonGroupItem
                  testID="rossi-translate-chapter-start"
                  class="flex-1"
                  label={readerLabel("resume")}
                  selected
                  onPress={props.onStartChapterPreTranslate}
                />
                <ButtonGroupItem
                  testID="rossi-translate-chapter-stop"
                  class="flex-1"
                  label={readerLabel("stop")}
                  onPress={props.onStopChapterPreTranslate}
                />
              </ButtonGroup>
            ) : (
              <ButtonGroup variant="connected" size="extraSmall" class="w-full">
                <ButtonGroupItem
                  testID="rossi-translate-chapter-start"
                  class="flex-1"
                  label={
                    effectiveTotal() > 0
                      ? `开始整章 (${effectiveTotal()}页)`
                      : readerLabel("translateChapter")
                  }
                  onPress={props.onStartChapterPreTranslate}
                />
              </ButtonGroup>
            )}
          </View>

          {/* 4. Display mode & quick toggles Bento card */}
          <View
            class="flex-col gap-[8px] px-[11px] py-[9px]"
            style={{
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainerHigh,
            }}
          >
            <View class="flex-col gap-[5px]">
              <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurface }}>
                渲染模式
              </Text>
              <ButtonGroup variant="connected" size="extraSmall" class="w-full">
                <ButtonGroupItem
                  class="flex-1"
                  label={readerLabel("translateOverlay")}
                  selected={tr().displayMode === "overlay"}
                  onPress={() => props.onSetDisplayMode?.("overlay")}
                />
                <ButtonGroupItem
                  class="flex-1"
                  label={readerLabel("translateBaked")}
                  selected={tr().displayMode === "baked"}
                  onPress={() => props.onSetDisplayMode?.("baked")}
                />
                <ButtonGroupItem
                  testID="rossi-translate-bilingual-toggle"
                  class="flex-1"
                  label={readerLabel("translateBilingual")}
                  selected={tr().bilingualOpen}
                  onPress={props.onToggleBilingualPanel}
                />
              </ButtonGroup>
            </View>

            <View class="flex-row items-center justify-between gap-[8px]">
              <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurface }}>
                翻页自动翻译
              </Text>
              <Switch
                testID="rossi-translate-auto-switch"
                checked={autoTranslate()}
                icons
                accessibilityLabel="翻页自动翻译"
                onChange={e => setAutoTranslate(e.checked)}
              />
            </View>

            <View class="flex-row items-center justify-between gap-[8px]">
              <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurface }}>
                跳过擦字（轻量覆盖）
              </Text>
              <Switch
                testID="rossi-translate-skip-inpaint-switch"
                checked={skipInpaint()}
                icons
                accessibilityLabel="跳过擦字"
                onChange={e => setSkipInpaint(e.checked)}
              />
            </View>
          </View>
        </View>
      </Scroll>
    </Card>
  );
}
