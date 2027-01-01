/**
 * Independent Rossi Manga Page OCR Overlay & Result Display module (`NSH-98`).
 *
 * Provides:
 * 1. Speech-bubble translation overlay (`testID="rossi-ocr-overlay"`) with normalized
 *    0..1 positioning, horizontal/vertical orientation cues, and tap-to-pick sync.
 * 2. Non-blocking offline / model-unavailable fallback banner (`testID="rossi-ocr-fallback-banner"`)
 *    so reading the original image is never blocked.
 * 3. Bilingual OCR word-picking & result panel (`testID="rossi-ocr-result-panel"`)
 *    with cache-hit/status pills and interactive block selection.
 *
 * Strictly reuses `nsh/i18n` and `useVenireExpressiveTheme()` (zero hardcoded hex colors).
 */

import { Scroll, Text, View } from "nsh";
import { addTranslations, t } from "nsh/i18n";
import { Button, Card, Icon, IconButton } from "nsh-m3";
import { CHECK_CIRCLE, CLOSE, REFRESH, TRANSLATE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import type { ReaderTranslateState, ReaderTranslatedBlock } from "./rossi_native_session";
import type { OcrFallbackReason } from "./rossi_ocr_controller";

const ocrLabels = {
  bilingualTitle: ["OCR 双语对照", "OCR bilingual"],
  cacheHit: ["已复用缓存", "Cached"],
  bubblesCount: ["%{count} 处气泡", "%{count} bubbles"],
  emptyLoading: ["正在识别当前页文字…", "Recognizing page text…"],
  emptyIdle: ["开启翻译后显示取词结果", "Enable translation to inspect OCR results"],
  offlineNotice: ["当前离线，已继续显示原图", "Offline — showing original page"],
  modelMissingNotice: ["OCR 模型不可用，已继续显示原图", "OCR model unavailable — showing original page"],
  errorNotice: ["识别失败，已保留原图", "OCR failed — showing original page"],
  originalPreviewNotice: ["原图对比中，已暂停译文覆盖", "Original preview — overlay paused"],
  retry: ["重试", "Retry"],
  close: ["关闭", "Close"],
  sourceLabel: ["原文", "Source"],
  translatedLabel: ["译文", "Translation"],
  lightweightBadge: ["轻量覆盖", "Lightweight"],
  verticalBadge: ["竖排", "Vertical"],
} as const;

let ocrLabelsRegistered = false;

export function registerOcrLabels() {
  if (ocrLabelsRegistered) return;
  const zh: Record<string, string> = {};
  const en: Record<string, string> = {};
  for (const [key, [zhText, enText]] of Object.entries(ocrLabels)) {
    zh["rossi.ocr." + key] = zhText;
    en["rossi.ocr." + key] = enText;
  }
  addTranslations({ en, zh, "zh-CN": zh });
  ocrLabelsRegistered = true;
}

export function ocrLabel(key: keyof typeof ocrLabels, args?: Record<string, number>) {
  registerOcrLabels();
  return t("rossi.ocr." + key, args);
}

export interface RossiOcrOverlayProps {
  readonly translate: ReaderTranslateState;
  readonly selectedBlockId?: number | null;
  readonly cacheHit?: boolean;
  readonly fallbackReason?: OcrFallbackReason | null;
  readonly onSelectBlock?: (blockId: number | null) => void;
  readonly onCloseBilingual?: () => void;
  readonly onRetry?: () => void;
}

function StatusPill(props: { readonly text: string; readonly active?: boolean }) {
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
          fontSize: 10,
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

function fallbackText(reason: OcrFallbackReason | null | undefined): string {
  if (reason === "offline") return ocrLabel("offlineNotice");
  if (reason === "model_unavailable") return ocrLabel("modelMissingNotice");
  return ocrLabel("errorNotice");
}

function bubbleText(block: ReaderTranslatedBlock): string {
  return block.translatedText.trim() || block.sourceText;
}

export function RossiOcrOverlay(props: RossiOcrOverlayProps) {
  registerOcrLabels();
  const theme = useVenireExpressiveTheme();

  const tr = () => props.translate;
  const blocks = () => tr().blocks ?? [];
  const hasBlocks = () => blocks().length > 0;
  const showOverlay = () =>
    tr().pageEnabled &&
    tr().phase === "showing" &&
    tr().displayMode === "overlay" &&
    hasBlocks();
  const showFallback = () =>
    Boolean(props.fallbackReason) || (tr().pageEnabled && tr().phase === "failed");
  const showBlockedHint = () => tr().phase === "blocked_by_original_preview";

  return (
    <View class="absolute inset-0" style={{ pointerEvents: "none" }}>
      {/* 1. Speech-bubble translation overlay */}
      {showOverlay() ? (
        <View
          testID="rossi-ocr-overlay"
          class="absolute inset-0"
          style={{ pointerEvents: "none" }}
        >
          {blocks().map(block => {
            const isSelected = props.selectedBlockId === block.id;
            return (
              <View
                testID={`rossi-ocr-bubble-${block.id}`}
                style={{
                  position: "absolute",
                  left: `${Math.max(0, Math.min(92, Math.round(block.x * 100)))}%`,
                  top: `${Math.max(0, Math.min(92, Math.round(block.y * 100)))}%`,
                  width: `${Math.max(8, Math.min(96, Math.round(block.width * 100)))}%`,
                  minHeight: `${Math.max(4, Math.min(96, Math.round(block.height * 100)))}%`,
                  padding: 3,
                  pointerEvents: "auto",
                }}
                onPress={() => props.onSelectBlock?.(isSelected ? null : block.id)}
              >
                <Card
                  variant={isSelected ? "outlined" : "filled"}
                  radius={8}
                  containerColor={isSelected ? "primaryContainer" : "surfaceContainerHighest"}
                  style={{
                    borderWidth: isSelected ? 1.5 : 0,
                    borderColor: isSelected ? theme().colors.primary : "transparent",
                  }}
                >
                  <View class="flex-col gap-[2px] px-[6px] py-[4px]">
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: isSelected ? "700" : "500",
                        color: isSelected
                          ? theme().colors.onPrimaryContainer
                          : theme().colors.onSurface,
                      }}
                    >
                      {bubbleText(block)}
                    </Text>
                    {tr().skipInpaint && block.vertical ? (
                      <Text
                        style={{
                          fontSize: 9.5,
                          color: theme().colors.onSurfaceVariant,
                        }}
                      >
                        {ocrLabel("verticalBadge")}
                      </Text>
                    ) : null}
                  </View>
                </Card>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* 2. Non-blocking offline / model-missing / original-preview banner */}
      {showFallback() || showBlockedHint() ? (
        <View
          testID="rossi-ocr-fallback-banner"
          style={{
            position: "absolute",
            top: 68,
            left: 16,
            right: 16,
            alignItems: "center",
            pointerEvents: "none",
          }}
        >
          <View style={{ pointerEvents: "auto", maxWidth: 420 }}>
            <Card variant="filled" radius={999} containerColor="surfaceContainerHigh">
              <View class="flex-row items-center gap-[8px] px-[12px] py-[6px]">
                <Icon
                  source={TRANSLATE}
                  size={15}
                  color={showBlockedHint() ? "primary" : "onSurfaceVariant"}
                />
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: "600",
                    color: theme().colors.onSurface,
                  }}
                >
                  {showBlockedHint()
                    ? ocrLabel("originalPreviewNotice")
                    : fallbackText(props.fallbackReason)}
                </Text>
                {showFallback() && props.onRetry ? (
                  <Button
                    testID="rossi-ocr-retry-btn"
                    variant="text"
                    size="small"
                    label={ocrLabel("retry")}
                    onPress={props.onRetry}
                  >
                    <Icon source={REFRESH} size={14} color="primary" />
                  </Button>
                ) : null}
              </View>
            </Card>
          </View>
        </View>
      ) : null}

      {/* 3. Bilingual OCR word-picking & result panel */}
      {tr().bilingualOpen ? (
        <View
          testID="rossi-ocr-result-panel"
          style={{
            position: "absolute",
            right: 12,
            top: 88,
            bottom: 96,
            width: 292,
            pointerEvents: "auto",
          }}
        >
          <Card variant="filled" radius={20} containerColor="surfaceContainerLow" style={{ flex: 1 }}>
            <View class="flex-1 flex-col gap-[8px] p-[12px]">
              <View class="flex-row items-center justify-between gap-[6px]">
                <View class="flex-row items-center gap-[6px]">
                  <Icon source={TRANSLATE} size={16} color="primary" />
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: theme().colors.onSurface,
                    }}
                  >
                    {ocrLabel("bilingualTitle")}
                  </Text>
                </View>
                <IconButton
                  testID="rossi-ocr-panel-close-btn"
                  size="small"
                  accessibilityLabel={ocrLabel("close")}
                  onPress={props.onCloseBilingual}
                >
                  <Icon source={CLOSE} size={16} color="onSurfaceVariant" />
                </IconButton>
              </View>

              <View class="flex-row flex-wrap items-center gap-[6px]">
                {hasBlocks() ? (
                  <StatusPill
                    text={ocrLabel("bubblesCount", { count: blocks().length })}
                    active
                  />
                ) : null}
                {props.cacheHit || tr().notice === "cache_hit" ? (
                  <View class="flex-row items-center gap-[3px]">
                    <Icon source={CHECK_CIRCLE} size={12} color="primary" />
                    <StatusPill text={ocrLabel("cacheHit")} active />
                  </View>
                ) : null}
                {tr().skipInpaint ? <StatusPill text={ocrLabel("lightweightBadge")} /> : null}
              </View>

              {!hasBlocks() ? (
                <View class="flex-1 items-center justify-center px-[8px]">
                  <Text
                    style={{
                      fontSize: 12,
                      color: theme().colors.onSurfaceVariant,
                    }}
                  >
                    {showFallback()
                      ? fallbackText(props.fallbackReason)
                      : tr().pageEnabled
                        ? ocrLabel("emptyLoading")
                        : ocrLabel("emptyIdle")}
                  </Text>
                </View>
              ) : (
                <Scroll class="flex-1">
                  <View class="flex-col gap-[6px]">
                    {blocks().map(block => {
                      const isSelected = props.selectedBlockId === block.id;
                      return (
                        <View
                          testID={`rossi-ocr-result-item-${block.id}`}
                          onPress={() => props.onSelectBlock?.(isSelected ? null : block.id)}
                        >
                          <Card
                            variant={isSelected ? "filled" : "outlined"}
                            radius={12}
                            containerColor={isSelected ? "primaryContainer" : "surfaceContainerHigh"}
                          >
                            <View class="flex-col gap-[3px] p-[9px]">
                              <View class="flex-row items-center justify-between gap-[4px]">
                                <Text
                                  style={{
                                    fontSize: 10,
                                    fontWeight: "600",
                                    color: isSelected
                                      ? theme().colors.onPrimaryContainer
                                      : theme().colors.onSurfaceVariant,
                                  }}
                                >
                                  {`${ocrLabel("sourceLabel")} #${block.id + 1}`}
                                </Text>
                                {block.vertical ? (
                                  <StatusPill text={ocrLabel("verticalBadge")} />
                                ) : null}
                              </View>
                              <Text
                                style={{
                                  fontSize: 11.5,
                                  color: isSelected
                                    ? theme().colors.onPrimaryContainer
                                    : theme().colors.onSurfaceVariant,
                                }}
                              >
                                {block.sourceText}
                              </Text>
                              <Text
                                style={{
                                  fontSize: 12.5,
                                  fontWeight: "700",
                                  color: isSelected
                                    ? theme().colors.onPrimaryContainer
                                    : theme().colors.onSurface,
                                }}
                              >
                                {block.translatedText || block.sourceText}
                              </Text>
                            </View>
                          </Card>
                        </View>
                      );
                    })}
                  </View>
                </Scroll>
              )}
            </View>
          </Card>
        </View>
      ) : null}
    </View>
  );
}
