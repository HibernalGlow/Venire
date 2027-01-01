/**
 * `VenireReactionInlineRow` — Unified Score Cookie Badge, Active Reaction Emoji
 * Pills, `+ 添加评价` Radial Wheel Trigger, Rating Popover, and Undo Banner.
 *
 * Designed to live inside `VenireDetailIdentityActionCard` as the upgraded
 * Keep ("暂存") + Emoji Reaction + Rating experience backed by Rust Crux.
 */

import { computed, effect, Overlay, signal, Text, View, windowSize, type Point } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { Button, Card } from "nsh-m3";
import { detailHexAlpha } from "../detail/detail_tokens";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireReactionPickerDialog } from "./VenireReactionPickerAndEditor";
import { ReactionGlyph } from "./ReactionGlyph";
import { ReactionScoreColumn } from "./ReactionScoreColumn";
import { VenireReactionWheel } from "./VenireReactionWheel";
import type { ReactionController, ReactionEmoji, ReactionSubject } from "./types";

export interface VenireReactionInlineRowProps {
  readonly controller: ReactionController;
  readonly subject?: ReactionSubject;
  readonly subjectKey: string;
  readonly isDark: () => boolean;
  readonly keepAnchor?: () => Point | null;
  readonly onKeepChanged?: (isKept: boolean) => void;
}

const RATING_PRESETS: readonly number[] = [6.0, 7.5, 8.5, 9.0, 9.5, 10.0];

export function VenireReactionInlineRow(props: VenireReactionInlineRowProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const subject: ReactionSubject = props.subject ?? "artwork";

  const activeOverlay = signal<"none" | "wheel" | "picker" | "rating" | "presets">("none");

  const anchor = signal<Point>({ x: 0, y: 0 });
  let triggerWidth = 32, scoreWidth = 32;
  let drag = false;
  let wheelPointer: ((point: Point, commit: boolean) => boolean) | undefined;
  const close = () => {
    drag = false;
    wheelPointer = undefined;
    activeOverlay.set("none");
  };
  const openWheel = (point: Point, hold = false) => {
    anchor.set(point);
    drag = hold;
    activeOverlay.set("wheel");
  };
  effect(() => {
    const point = props.keepAnchor?.();
    if (point) openWheel(point);
  });
  effect(() => {
    props.subjectKey;
    props.controller.account?.();
    close();
  });
  const state = computed(() => props.controller.subjectState(subject, props.subjectKey));
  const error = () => props.controller.subjectError ? props.controller.subjectError(subject,props.subjectKey) : props.controller.lastError?.();
  const catalog = () => props.controller.view().catalog;
  const catalogMap = computed(() => new Map(catalog().map((e) => [e.emojiId, e])));
  const activeEmojis = computed(() =>
    state()
      .emojiIds.map((id) => catalogMap().get(id))
      .filter((x): x is ReactionEmoji => Boolean(x)),
  );
  const currentRating = () => state().rating ?? null;
  const lastUndo = () => {
    const u = props.controller.view().lastUndo;
    if (!u || u.token.startsWith("pending:")) return null;
    return u.subject === subject && u.subjectKey === props.subjectKey ? u : null;
  };

  const handleToggleEmoji = (emojiId: string) => {
    props.controller.toggleReaction(subject, props.subjectKey, emojiId);
    const next = props.controller.subjectState(subject, props.subjectKey);
    props.onKeepChanged?.(next.isKept);
  };

  const handleSetRating = (rating: number | null) => {
    props.controller.setRating(subject, props.subjectKey, rating);
    const next = props.controller.subjectState(subject, props.subjectKey);
    props.onKeepChanged?.(next.isKept);
  };

  const stepRating = (delta: number) => {
    const base = currentRating() ?? 8.0;
    const next = Math.max(0, Math.min(10, Math.round((base + delta) * 10) / 10));
    handleSetRating(next);
  };

  return (
    <View class="flex-col gap-[8px]" style={{ maxWidth: "100%" }}>
      {/* Inline row: Score Cookie Badge (`☆` / `★ 8.5`) + Active Emoji Pills + `+ 添加评价` */}
      <View class="flex-row flex-wrap items-center gap-[6px]">
        {/* Score Cookie Badge */}
        <View
          testID="detail-action-star-btn"
          accessibilityLabel={
            currentRating() !== null
              ? `当前评分 ${currentRating()!.toFixed(1)}，点击修改`
              : "添加作品评分"
          }
          accessibilityState={{ selected: currentRating() !== null }}
          role="button"
          onLayout={e => { scoreWidth = e.bounds.size.width; }}
          onLongPress={e => { anchor.set(e.pagePosition); activeOverlay.set("presets"); }}
          onPress={e => {
            anchor.set({x: e.pagePosition.x - e.position.x + scoreWidth / 2, y: e.pagePosition.y - e.position.y + 16});
            activeOverlay.set(activeOverlay() === "rating" ? "none" : "rating");
          }}
          class="h-[32px] px-[8px] flex-row items-center justify-center gap-[4px]"
          style={{
            cursor: "pointer",
            flexShrink: 0,
            minWidth: 32,
            borderRadius: currentRating() !== null ? 999 : 12,
            backgroundColor:
              currentRating() !== null
                ? c().tertiaryContainer
                : c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: detailHexAlpha(
              currentRating() !== null ? c().tertiary : c().outlineVariant,
              props.isDark() ? 0.45 : 0.3,
            ),
          }}
        >
          <Text
            style={{
              fontSize: 15,
              color:
                currentRating() !== null
                  ? c().onTertiaryContainer
                  : c().onSurfaceVariant,
            }}
          >
            {currentRating() !== null ? "★" : "☆"}
          </Text>
          {currentRating() !== null ? (
            <Text
              testID="detail-action-rating-value"
              class="text-[12px] font-extrabold"
              style={{ color: c().onTertiaryContainer }}
            >
              {currentRating()!.toFixed(1)}
            </Text>
          ) : null}
        </View>

        {/* Active Reaction Emoji Pills */}
        {activeEmojis().map((emoji) => (
          <View
            testID={`detail-active-reaction-${emoji.emojiId}`}
            accessibilityLabel={`已添加评价 ${emoji.label}，点击移除`}
            accessibilityState={{ selected: true }}
            onPress={() => handleToggleEmoji(emoji.emojiId)}
            class="h-[34px] px-[10px] rounded-full flex-row items-center gap-[4px]"
            style={{
              cursor: "pointer",
              flexShrink: 0,
              backgroundColor: c().secondaryContainer,
              borderWidth: 1,
              borderColor: detailHexAlpha(c().secondary, 0.45),
            }}
          >
            <ReactionGlyph item={emoji} size={15} />
            <Text
              class="text-[12px] font-bold"
              style={{ color: c().onSecondaryContainer }}
            >
              {emoji.label}
            </Text>
          </View>
        ))}

        {/* `+ 添加评价` Trigger Pill (opens radial Emoji Wheel) */}
        <View
          testID="detail-action-add-review-btn"
          accessibilityLabel={
            activeEmojis().length > 0
              ? `已添加 ${activeEmojis().length} 项评价，点击打开表情轮盘`
              : "打开表情轮盘添加评价"
          }
          accessibilityState={{ expanded: activeOverlay() === "wheel" }}
          role="button"
          onLayout={e => { triggerWidth = e.bounds.size.width; }}
          onPress={e => {
            if (e.clickCount === 0) {
              anchor.set(e.pagePosition);
              activeOverlay.set("picker");
              return;
            }
            openWheel({x: e.pagePosition.x - e.position.x + triggerWidth / 2,
                       y: e.pagePosition.y - e.position.y + 17});
          }}
          delayLongPress={props.controller.view().wheelConfig.longPressDelayMs}
          onLongPress={e => openWheel(e.pagePosition, true)}
          onTouchMove={e => { if (drag) wheelPointer?.({x: e.pageX, y: e.pageY}, false); }}
          onTouchEnd={e => {
            if (!drag) return;
            // Flutter finishDrag leaves an uncommitted long press sticky.
            drag = false;
            if (wheelPointer?.({x: e.pageX, y: e.pageY}, true)) close();
          }}
          onTouchCancel={() => { if (drag) close(); }}
          class="h-[34px] px-[12px] rounded-full flex-row items-center justify-center gap-[4px]"
          style={{
            cursor: "pointer",
            flexShrink: 0,
            backgroundColor:
              activeOverlay() === "wheel"
                ? c().primaryContainer
                : c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: detailHexAlpha(
              activeOverlay() === "wheel" ? c().primary : c().outlineVariant,
              props.isDark() ? 0.4 : 0.24,
            ),
          }}
        >
          <Text
            class="text-[12px] font-semibold"
            style={{
              color:
                activeOverlay() === "wheel"
                  ? c().onPrimaryContainer
                  : c().onSurfaceVariant,
            }}
          >
            {activeEmojis().length > 0 ? "+" : "+ " + tr("detail.add_reaction")}
          </Text>
        </View>
      </View>

      {error() ? <Text accessibilityLiveRegion="polite"
        style={{color:c().error,fontSize:12}}>{tr("detail.action_failed")}</Text> : null}
      {/* Undo Banner */}
      {lastUndo() ? (
        <View
          testID="reaction-undo-banner"
          class="flex-row items-center justify-between gap-[8px] px-[10px] py-[6px] rounded-[12px]"
          style={{
            backgroundColor: c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: detailHexAlpha(c().outlineVariant, 0.4),
          }}
        >
          <Text class="text-[11px] font-semibold" style={{ color: c().onSurfaceVariant }}>
            {lastUndo()!.summary}
          </Text>
          <Button
            testID="reaction-undo-btn"
            variant="text"
            size="extraSmall"
            label={tr("detail.undo")}
            onPress={() => {
              props.controller.undoLast();
              const next = props.controller.subjectState(subject, props.subjectKey);
              props.onKeepChanged?.(next.isKept);
            }}
          />
        </View>
      ) : null}

      {/* Quick Rating Popover */}
      {activeOverlay() === "rating" ? (
        <Overlay anchor={anchor()} placement="top" margin={10} offset={24}
          onCancel={close} onPressOutside={close} style={{width:72}}>
          <ReactionScoreColumn controller={props.controller} rating={currentRating}
            commit={handleSetRating} clear={() => {handleSetRating(null); close();}} />
        </Overlay>
      ) : null}
      {activeOverlay() === "presets" ? (
        <Overlay anchor={anchor()} margin={8} offset={6} onCancel={close} onPressOutside={close}
          style={{width: Math.min(328, windowSize().width - 16)}}>
        <Card
          testID="reaction-rating-presets"
          variant="outlined"
          style={{
            padding: 10,
            gap: 8,
            borderRadius: 16,
            backgroundColor: c().surfaceContainerLow,
            borderColor: detailHexAlpha(c().outlineVariant, 0.55),
          }}
        >
          <View class="flex-row items-center justify-between">
            <Text class="text-[12px] font-bold" style={{ color: c().onSurface }}>
              作品评分（0.0 – 10.0）
            </Text>
            <View class="flex-row items-center gap-[4px]">
              <Button
                testID="rating-step-down"
                variant="tonal"
                size="extraSmall"
                label="−0.5"
                onPress={() => stepRating(-0.5)}
              />
              <Text
                class="text-[13px] font-extrabold px-[6px]"
                style={{ color: c().primary }}
              >
                {currentRating() !== null ? currentRating()!.toFixed(1) : "未评分"}
              </Text>
              <Button
                testID="rating-step-up"
                variant="tonal"
                size="extraSmall"
                label="+0.5"
                onPress={() => stepRating(0.5)}
              />
            </View>
          </View>
          <View class="flex-row flex-wrap items-center gap-[6px]">
            {RATING_PRESETS.map((score) => (
              <View
                testID={`rating-preset-${score}`}
                onPress={() => handleSetRating(score)}
                class="px-[10px] py-[4px] rounded-full"
                style={{
                  cursor: "pointer",
                  backgroundColor:
                    currentRating() === score
                      ? c().tertiaryContainer
                      : c().surfaceContainerHigh,
                }}
              >
                <Text
                  class="text-[11px] font-bold"
                  style={{
                    color:
                      currentRating() === score
                        ? c().onTertiaryContainer
                        : c().onSurface,
                  }}
                >
                  ★ {score.toFixed(1)}
                </Text>
              </View>
            ))}
            {currentRating() !== null ? (
              <Button
                testID="rating-clear-btn"
                variant="text"
                size="extraSmall"
                label={tr("detail.rating_clear")}
                onPress={() => handleSetRating(null)}
              />
            ) : null}
          </View>
        </Card>
        </Overlay>
      ) : null}

      {/* Full Radial Emoji Wheel */}
      {activeOverlay() === "wheel" ? (
        <Overlay testID="reaction-anchor-layer" onCancel={close}
          style={{left: 0, top: 0, right: 0, bottom: 0}}>
          <VenireReactionWheel
            anchor={anchor()}
            stageWidth={windowSize().width}
            stageHeight={windowSize().height}
            bindPointer={handler => { wheelPointer = handler; }}
            controller={props.controller}
            activeEmojiIds={() => state().emojiIds}
            currentRating={currentRating}
            shortcutEmojiIds={() => props.controller.shortcuts?.(subject) ?? []}
            hasRatingBar={true}
            onSelectEmoji={handleToggleEmoji}
            onSelectRating={handleSetRating}
            onOpenMore={() => activeOverlay.set("picker")}
            onClose={close}
          />
        </Overlay>
      ) : null}

      {/* Full Emoji Picker + Custom Emoji Creator */}
      {activeOverlay() === "picker" ? (
        <Overlay anchor={anchor()} margin={8} onCancel={close} onPressOutside={close}
          style={{width: Math.min(376, windowSize().width - 16)}}>
        <VenireReactionPickerDialog
          controller={props.controller}
          subject={subject}
          activeEmojiIds={() => state().emojiIds}
          onSelectEmoji={handleToggleEmoji}
          onClose={close}
        />
        </Overlay>
      ) : null}
    </View>
  );
}
