import {
  colorScheme,
  keymap,
  mount,
  Scroll,
  setColorScheme,
  signal,
  Text,
  View,
} from "nsh";
import { getDetailScheme } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  buildPtiloTagActionMenuItems,
  type PtiloTagActionMenuItemSpec,
} from "../../../../packages/venire-ui/src/components/dialogs/ptilo_dialog_models";
import { PtiloDialogActionRow } from "../../../../packages/venire-ui/src/components/dialogs/PtiloDialogActionButtons";
import { PtiloTagActionMenuList } from "../../../../packages/venire-ui/src/components/dialogs/PtiloTagActionMenuRow";
import {
  PTILO_DEFAULT_REACTION_EMOJIS,
  toggleReactionEmojiId,
  type PtiloReactionMatchMode,
} from "../../../../packages/venire-ui/src/components/reactions/ptilo_reaction_models";
import {
  PtiloReactionRatingColumnAdapter,
  PtiloReactionRatingItem,
  PtiloScoreCookieBadgeAdapter,
} from "../../../../packages/venire-ui/src/components/reactions/PtiloReactionRatingItem";
import {
  PtiloReactionEmojiPill,
  PtiloReactionFilterChip,
  PtiloReactionMatchModeRow,
} from "../../../../packages/venire-ui/src/components/reactions/PtiloReactionInlineChip";

function App() {
  setColorScheme("dark");
  const themeMode = signal<"calm_m3e" | "energy">("calm_m3e");
  const disabledAll = signal(false);
  const resetToken = signal(0);

  // Focus restoration telemetry (simulated trigger -> surface -> restored trigger).
  const activeFocus = signal<"trigger_btn" | "dialog_surface">("dialog_surface");
  const focusRestoreCount = signal(0);

  // Dialog action telemetry.
  const confirmCalls = signal(0);
  const cancelCalls = signal(0);
  const batchConfirmCalls = signal(0);
  const batchCancelCalls = signal(0);

  // Menu row telemetry.
  const menuCalls = signal(0);
  const lastMenuId = signal("none");

  // Rating telemetry.
  const currentRating = signal<number | null>(8.5);
  const ratingCommitCalls = signal(0);
  const ratingClearCalls = signal(0);

  // Reaction chips & match mode telemetry.
  const selectedEmojiIds = signal<readonly string[]>(["fire"]);
  const matchMode = signal<PtiloReactionMatchMode>("any");
  const reactionToggleCalls = signal(0);

  const scheme = () => getDetailScheme(colorScheme() === "dark", themeMode());

  const restoreFocus = () => {
    focusRestoreCount.set(focusRestoreCount() + 1);
    activeFocus.set("trigger_btn");
  };

  const resetSession = () => {
    resetToken.set(resetToken() + 1);
    activeFocus.set("dialog_surface");
  };

  keymap.bind({
    t: () => setColorScheme(colorScheme() === "dark" ? "light" : "dark"),
    m: () => themeMode.set(themeMode() === "calm_m3e" ? "energy" : "calm_m3e"),
    d: () => disabledAll.set(!disabledAll()),
    r: () => resetSession(),
  });

  const menuItems: readonly PtiloTagActionMenuItemSpec[] = [
    ...buildPtiloTagActionMenuItems({
      tag: "landscape",
      isFavorite: true,
      isMuted: false,
      isSelected: false,
      canCopyLink: true,
    }),
    {
      id: "ptilo_tag_menu_disabled",
      icon: "link_rounded",
      label: "已禁用操作",
      disabled: true,
    },
  ];

  return (
    <Scroll style={{ flex: 1, backgroundColor: scheme().surface }}>
      <View style={{ padding: 16, rowGap: 16 }}>
        {/* Telemetry strip for deterministic headless tests */}
        <View style={{ rowGap: 2 }}>
          <Text testID="telemetry-focus">{`${focusRestoreCount()}:${activeFocus()}`}</Text>
          <Text testID="telemetry-confirm">{`${confirmCalls()}`}</Text>
          <Text testID="telemetry-cancel">{`${cancelCalls()}`}</Text>
          <Text testID="telemetry-batch-confirm">{`${batchConfirmCalls()}`}</Text>
          <Text testID="telemetry-batch-cancel">{`${batchCancelCalls()}`}</Text>
          <Text testID="telemetry-menu">{`${menuCalls()}:${lastMenuId()}`}</Text>
          <Text testID="telemetry-rating">{`${ratingCommitCalls()}:${ratingClearCalls()}:${currentRating() ?? "null"}`}</Text>
          <Text testID="telemetry-reaction">{`${reactionToggleCalls()}:${selectedEmojiIds().join(",")}:${matchMode()}`}</Text>
        </View>

        {/* Section 1: Tag Action Menu Rows */}
        <View style={{ rowGap: 8 }}>
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 13,
              fontWeight: "700",
              color: scheme().onSurfaceVariant,
            }}
          >
            {"1. 标签操作菜单行（ptilo_tag_action_menu）"}
          </Text>
          <PtiloTagActionMenuList
            items={menuItems}
            scheme={scheme}
            resetToken={resetToken}
            onSelect={(item) => {
              menuCalls.set(menuCalls() + 1);
              lastMenuId.set(item.id);
            }}
            onRestoreFocus={restoreFocus}
          />
        </View>

        {/* Section 2: Reaction Rating Item, Cookie Seal & Vertical Column */}
        <View style={{ rowGap: 8 }}>
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 13,
              fontWeight: "700",
              color: scheme().onSurfaceVariant,
            }}
          >
            {"2. 反应评分项与徽章（ptilo_reaction_rating_widgets）"}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              flexWrap: "wrap",
              columnGap: 8,
              rowGap: 8,
            }}
          >
            <PtiloScoreCookieBadgeAdapter
              rating={currentRating}
              subject="artwork"
              showUnratedPlaceholder={true}
              disabled={disabledAll}
              scheme={scheme}
              onPress={() => activeFocus.set("dialog_surface")}
            />
            {[6.0, 8.5, 10.0].map((score) => (
              <PtiloReactionRatingItem
                score={score}
                selected={() => currentRating() === score}
                disabled={disabledAll}
                singleFire={true}
                resetToken={resetToken}
                scheme={scheme}
                onCommit={(next) => {
                  ratingCommitCalls.set(ratingCommitCalls() + 1);
                  currentRating.set(next);
                }}
                onRestoreFocus={restoreFocus}
              />
            ))}
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
            <PtiloReactionRatingColumnAdapter
              rating={currentRating}
              subject="artwork"
              disabled={disabledAll}
              scheme={scheme}
              onCommit={(next) => {
                ratingCommitCalls.set(ratingCommitCalls() + 1);
                currentRating.set(next);
              }}
              onClear={() => {
                ratingClearCalls.set(ratingClearCalls() + 1);
                currentRating.set(null);
              }}
              onRestoreFocus={restoreFocus}
            />
          </View>
        </View>

        {/* Section 3: Dialog Cancel & Confirm Buttons */}
        <View
          testID="dialog_footer_card"
          style={{
            padding: 14,
            borderRadius: 18,
            backgroundColor: scheme().surfaceContainer,
            rowGap: 10,
          }}
        >
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 13,
              fontWeight: "700",
              color: scheme().onSurfaceVariant,
            }}
          >
            {"3. 弹层取消 / 确认按钮（单次确认守卫 + 焦点恢复）"}
          </Text>
          <PtiloDialogActionRow
            testID="mirror_filter_footer"
            cancelTestID="mirror_cancel_btn"
            confirmTestID="mirror_confirm_btn"
            cancelLabel={() => "取消"}
            confirmLabel={() => "查看 42 件"}
            scheme={scheme}
            cancelDisabled={disabledAll}
            confirmDisabled={disabledAll}
            resetToken={resetToken}
            onCancel={() => cancelCalls.set(cancelCalls() + 1)}
            onConfirm={() => confirmCalls.set(confirmCalls() + 1)}
            onRestoreFocus={restoreFocus}
          />
        </View>

        {/* Section 4: Reaction Chips, Match Modes & Batch Confirm Guard */}
        <View
          testID="batch_reaction_card"
          style={{
            padding: 14,
            borderRadius: 18,
            backgroundColor: scheme().surfaceContainer,
            rowGap: 10,
          }}
        >
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 13,
              fontWeight: "700",
              color: scheme().onSurfaceVariant,
            }}
          >
            {"4. 批量反应筛选芯片与空选禁用确认（ptilo_reaction_batch_dialogs）"}
          </Text>
          <PtiloReactionMatchModeRow
            scopeName="artwork"
            mode={matchMode}
            disabled={disabledAll}
            scheme={scheme}
            onChangeMode={(next) => matchMode.set(next)}
          />
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: 6,
              rowGap: 6,
            }}
          >
            {PTILO_DEFAULT_REACTION_EMOJIS.map((emoji) => (
              <PtiloReactionFilterChip
                emoji={emoji}
                selected={() => selectedEmojiIds().includes(emoji.emojiId)}
                disabled={disabledAll}
                scheme={scheme}
                onToggle={(id) => {
                  reactionToggleCalls.set(reactionToggleCalls() + 1);
                  selectedEmojiIds.set(
                    toggleReactionEmojiId(selectedEmojiIds(), id),
                  );
                }}
              />
            ))}
          </View>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: 6,
              rowGap: 6,
            }}
          >
            {PTILO_DEFAULT_REACTION_EMOJIS.filter((e) =>
              selectedEmojiIds().includes(e.emojiId),
            ).map((emoji) => (
              <PtiloReactionEmojiPill
                emoji={emoji}
                subject="artwork"
                disabled={disabledAll}
                scheme={scheme}
                onToggle={(id) => {
                  reactionToggleCalls.set(reactionToggleCalls() + 1);
                  selectedEmojiIds.set(
                    toggleReactionEmojiId(selectedEmojiIds(), id),
                  );
                }}
              />
            ))}
          </View>
          <PtiloDialogActionRow
            testID="batch_reaction_footer"
            cancelTestID="ptilo_batch_cancel_btn"
            confirmTestID="ptilo_batch_add_confirm_btn"
            cancelLabel={() => "取消"}
            confirmLabel={() => "确认"}
            scheme={scheme}
            cancelDisabled={disabledAll}
            confirmDisabled={() =>
              disabledAll() || selectedEmojiIds().length === 0
            }
            resetToken={resetToken}
            onCancel={() => batchCancelCalls.set(batchCancelCalls() + 1)}
            onConfirm={() => batchConfirmCalls.set(batchConfirmCalls() + 1)}
            onRestoreFocus={restoreFocus}
          />
        </View>
      </View>
    </Scroll>
  );
}

mount(App);
