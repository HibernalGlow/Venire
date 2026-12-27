import { expect, open, test } from "nsh/test";
import {
  buildPtiloTagActionMenuItems,
  createPtiloDialogSubmitGuard,
} from "../../../../packages/venire-ui/src/components/dialogs/ptilo_dialog_models";
import {
  formatVenireRating,
  snapVenireRating,
  toggleReactionEmojiId,
  venireRatingAtHorizontal,
  venireRatingAtVertical,
} from "../../../../packages/venire-ui/src/components/reactions/ptilo_reaction_models";

const desktop = { platform: "macos", width: 960, height: 1200 } as const;

async function expectDisabledPress(app: Awaited<ReturnType<typeof open>>, selector: string) {
  let threw = false;
  try {
    await app.press(selector);
  } catch (err) {
    threw = String(err).includes("is disabled");
  }
  expect(threw).toBe(true);
}

test("pure dialog & reaction model helpers match Dart implementations", () => {
  const items = buildPtiloTagActionMenuItems({
    tag: "landscape",
    isFavorite: true,
    isMuted: false,
    isSelected: true,
    canCopyLink: true,
  });
  expect(items.length).toBe(7);
  expect(items[1]).toMatchObject({ id: "ptilo_tag_menu_favorite", checked: true });
  expect(items[2]).toMatchObject({ id: "ptilo_tag_menu_mute", danger: true });
  expect(items[5]).toMatchObject({ id: "ptilo_tag_menu_copy", dividerBefore: true });

  expect(formatVenireRating(null)).toBe(null);
  expect(formatVenireRating(8.56)).toBe("8.6");
  expect(formatVenireRating(10)).toBe("10");
  expect(snapVenireRating(11.4)).toBe(10);
  expect(snapVenireRating(-2)).toBe(0);
  expect(venireRatingAtVertical(0, 162)).toBe(10);
  expect(venireRatingAtVertical(162, 162)).toBe(0);
  expect(venireRatingAtHorizontal(50, 100)).toBe(5);
  expect(toggleReactionEmojiId(["fire"], "art")).toEqual(["fire", "art"]);
  expect(toggleReactionEmojiId(["fire", "art"], "fire")).toEqual(["art"]);

  // Single-fire submit guard unit verification.
  const guard = createPtiloDialogSubmitGuard();
  let confirms = 0;
  let restores = 0;
  expect(guard.confirmOnce(() => confirms++, () => restores++)).toBe(true);
  expect(guard.confirmOnce(() => confirms++, () => restores++)).toBe(false);
  expect(confirms).toBe(1);
  expect(restores).toBe(1);
  expect(guard.cancelOnce(() => confirms++, () => restores++)).toBe(false);
  guard.reset();
  let cancels = 0;
  expect(guard.cancelOnce(() => cancels++, () => restores++)).toBe(true);
  expect(guard.confirmOnce(() => confirms++, () => restores++)).toBe(false);
  expect(cancels).toBe(1);
  expect(confirms).toBe(1);
  expect(restores).toBe(2);
});

test("menu row respects disabled state, checked/danger semantics, single-fire, and focus restore", async () => {
  const app = await open("./App.tsx", desktop);

  expect(Boolean(app.accessibility("id:ptilo_tag_menu_favorite")?.checked)).toBe(true);
  expect(Boolean(app.accessibility("id:ptilo_tag_menu_disabled")?.disabled)).toBe(true);
  expect(app.layout("id:ptilo_tag_menu_copy_divider")).not.toBeNull();

  // Pressing disabled row is rejected by native accessibility disabled state and restores nothing.
  await expectDisabledPress(app, "id:ptilo_tag_menu_disabled");
  expect(app.texts("id:telemetry-menu")).toEqual(["0:none"]);
  expect(app.texts("id:telemetry-focus")).toEqual(["0:dialog_surface"]);

  // Pressing enabled row fires once and locks against duplicate second press, restoring focus.
  await app.press("id:ptilo_tag_menu_mute");
  await expectDisabledPress(app, "id:ptilo_tag_menu_mute");
  expect(app.texts("id:telemetry-menu")).toEqual(["1:ptilo_tag_menu_mute"]);
  expect(app.texts("id:telemetry-focus")).toEqual(["1:trigger_btn"]);
});

test("cancel button does not submit, locks confirm, and restores focus", async () => {
  const app = await open("./App.tsx", desktop);

  await app.press("id:mirror_cancel_btn");
  await expectDisabledPress(app, "id:mirror_confirm_btn");
  expect(app.texts("id:telemetry-cancel")).toEqual(["1"]);
  expect(app.texts("id:telemetry-confirm")).toEqual(["0"]);
  expect(app.texts("id:telemetry-focus")).toEqual(["1:trigger_btn"]);
});

test("confirm button fires only once under repeated presses and re-arms after reset", async () => {
  const app = await open("./App.tsx", desktop);

  await app.press("id:mirror_confirm_btn");
  await expectDisabledPress(app, "id:mirror_confirm_btn");
  await expectDisabledPress(app, "id:mirror_confirm_btn");
  expect(app.texts("id:telemetry-confirm")).toEqual(["1"]);
  expect(app.texts("id:telemetry-cancel")).toEqual(["0"]);
  expect(app.texts("id:telemetry-focus")).toEqual(["1:trigger_btn"]);

  // Reset session re-arms single-fire guard.
  await app.keyboard.press("r");
  await app.press("id:mirror_confirm_btn");
  expect(app.texts("id:telemetry-confirm")).toEqual(["2"]);
  expect(app.texts("id:telemetry-focus")).toEqual(["2:trigger_btn"]);
});

test("disabled state blocks cancel, confirm, rating items, and reaction chips", async () => {
  const app = await open("./App.tsx", desktop);
  await app.keyboard.press("d");

  expect(Boolean(app.accessibility("id:mirror_cancel_btn")?.disabled)).toBe(true);
  expect(Boolean(app.accessibility("id:mirror_confirm_btn")?.disabled)).toBe(true);
  expect(Boolean(app.accessibility("id:ptilo_rating_item_10")?.disabled)).toBe(true);

  await expectDisabledPress(app, "id:mirror_cancel_btn");
  await expectDisabledPress(app, "id:mirror_confirm_btn");
  await expectDisabledPress(app, "id:ptilo_rating_item_10");
  await expectDisabledPress(app, "id:venire_rating_clear_badge");
  await expectDisabledPress(app, "id:ptilo_reaction_filter_chip_art");

  expect(app.texts("id:telemetry-cancel")).toEqual(["0"]);
  expect(app.texts("id:telemetry-confirm")).toEqual(["0"]);
  expect(app.texts("id:telemetry-rating")).toEqual(["0:0:8.5"]);
  expect(app.texts("id:telemetry-reaction")).toEqual(["0:fire:any"]);
  expect(app.texts("id:telemetry-focus")).toEqual(["0:dialog_surface"]);
});

test("rating item commits score once, clears to null, and restores focus", async () => {
  const app = await open("./App.tsx", desktop);
  expect(app.texts("id:ptilo_score_cookie_artwork")).toEqual(["8.5"]);

  await app.press("id:ptilo_rating_item_10");
  await expectDisabledPress(app, "id:ptilo_rating_item_10");
  expect(app.texts("id:telemetry-rating")).toEqual(["1:0:10"]);
  expect(app.texts("id:ptilo_score_cookie_artwork")).toEqual(["10"]);
  expect(app.texts("id:telemetry-focus")).toEqual(["1:trigger_btn"]);

  await app.press("id:venire_rating_clear_badge");
  expect(app.texts("id:telemetry-rating")).toEqual(["1:1:null"]);
  expect(app.texts("id:telemetry-focus")).toEqual(["2:trigger_btn"]);
});

test("batch reaction dialog disables confirm when selection is empty and toggles match modes", async () => {
  const app = await open("./App.tsx", desktop);

  // Deselect initial 'fire' -> confirm becomes disabled and cannot submit.
  await app.press("id:ptilo_reaction_filter_chip_fire");
  expect(Boolean(app.accessibility("id:ptilo_batch_add_confirm_btn")?.disabled)).toBe(true);
  await expectDisabledPress(app, "id:ptilo_batch_add_confirm_btn");
  expect(app.texts("id:telemetry-batch-confirm")).toEqual(["0"]);

  // Select 'art' and switch mode to 'all' -> confirm enables and fires once.
  await app.press("id:ptilo_reaction_filter_chip_art");
  await app.press("id:ptilo_reaction_filter_artwork_mode_all");
  expect(app.texts("id:telemetry-reaction")).toEqual(["2:art:all"]);
  await app.press("id:ptilo_batch_add_confirm_btn");
  await expectDisabledPress(app, "id:ptilo_batch_add_confirm_btn");
  expect(app.texts("id:telemetry-batch-confirm")).toEqual(["1"]);
  expect(app.texts("id:telemetry-focus")).toEqual(["1:trigger_btn"]);
});

test("dark/light theme toggle updates dialog text colors and 390px mobile layout stays within bounds", async () => {
  const app = await open("./App.tsx", { platform: "macos", width: 390, height: 844 });
  const darkColor = app.spanStyle("text:查看 42 件").color;
  await app.keyboard.press("t");
  const lightColor = app.spanStyle("text:查看 42 件").color;
  expect(lightColor).not.toBe(darkColor);

  const footer = app.layout("id:dialog_footer_card");
  const confirmBtn = app.layout("id:mirror_confirm_btn");
  expect(footer).not.toBeNull();
  expect(confirmBtn).not.toBeNull();
  expect(footer!.x + footer!.width).toBeLessThanOrEqual(390);
  expect(confirmBtn!.x + confirmBtn!.width).toBeLessThanOrEqual(
    footer!.x + footer!.width,
  );
});
