import { describe, expect, test } from "nsh/test";
import {
  buildPtiloTagActionMenuItems,
  createPtiloDialogSubmitGuard,
} from "./ptilo_dialog_models.ts";

describe("buildPtiloTagActionMenuItems", () => {
  test("returns default 6 items in exact order when optional flags are omitted", () => {
    const items = buildPtiloTagActionMenuItems({
      tag: "landscape",
      isFavorite: false,
      isMuted: false,
      isSelected: false,
    });

    expect(items.length).toBe(6);
    expect(items).toEqual([
      {
        id: "ptilo_tag_menu_meaning",
        icon: "translate_rounded",
        label: "查看标签释义",
      },
      {
        id: "ptilo_tag_menu_favorite",
        icon: "star_outline_rounded",
        label: "收藏标签",
        checked: false,
      },
      {
        id: "ptilo_tag_menu_mute",
        icon: "block_rounded",
        label: "屏蔽此标签",
        danger: true,
      },
      {
        id: "ptilo_tag_menu_search",
        icon: "search_rounded",
        label: "搜索此标签",
      },
      {
        id: "ptilo_tag_menu_select",
        icon: "check_box_outline_blank_rounded",
        label: "选中标签",
        checked: false,
      },
      {
        id: "ptilo_tag_menu_copy",
        icon: "content_copy_rounded",
        label: "复制标签",
        dividerBefore: true,
      },
    ]);
  });

  test("switches icons, labels, checked, and danger flags for active states and includes copy link when enabled", () => {
    const items = buildPtiloTagActionMenuItems({
      tag: "1girl",
      isFavorite: true,
      isMuted: true,
      isSelected: true,
      canCopyLink: true,
    });

    expect(items.length).toBe(7);
    expect(items[1]).toEqual({
      id: "ptilo_tag_menu_favorite",
      icon: "star_rounded",
      label: "取消收藏标签",
      checked: true,
    });
    expect(items[2]).toEqual({
      id: "ptilo_tag_menu_mute",
      icon: "check_circle_outline_rounded",
      label: "取消屏蔽标签",
      danger: false,
    });
    expect(items[4]).toEqual({
      id: "ptilo_tag_menu_select",
      icon: "check_box_rounded",
      label: "取消选中",
      checked: true,
    });
    expect(items[6]).toEqual({
      id: "ptilo_tag_menu_copy_link",
      icon: "link_rounded",
      label: "复制标签链接",
    });
  });

  test("returns an empty array when all capability flags are disabled", () => {
    const items = buildPtiloTagActionMenuItems({
      tag: "",
      isFavorite: false,
      isMuted: false,
      isSelected: false,
      canViewMeaning: false,
      canToggleFavorite: false,
      canToggleMute: false,
      canSearch: false,
      canSelect: false,
      canCopy: false,
      canCopyLink: false,
    });

    expect(items).toEqual([]);
    expect(items.length).toBe(0);
  });

  test("handles empty tag string and individual capability opt-outs", () => {
    const items = buildPtiloTagActionMenuItems({
      tag: "",
      isFavorite: false,
      isMuted: false,
      isSelected: false,
      canViewMeaning: false,
      canSearch: false,
      canCopy: false,
      canCopyLink: true,
    });

    expect(items.map((item) => item.id)).toEqual([
      "ptilo_tag_menu_favorite",
      "ptilo_tag_menu_mute",
      "ptilo_tag_menu_select",
      "ptilo_tag_menu_copy_link",
    ]);
  });

  test("omits copy link when canCopyLink is explicitly false or undefined", () => {
    const withFalse = buildPtiloTagActionMenuItems({
      tag: "monochrome",
      isFavorite: false,
      isMuted: false,
      isSelected: false,
      canCopyLink: false,
    });
    const withUndefined = buildPtiloTagActionMenuItems({
      tag: "monochrome",
      isFavorite: false,
      isMuted: false,
      isSelected: false,
      canCopyLink: undefined,
    });

    expect(withFalse.some((item) => item.id === "ptilo_tag_menu_copy_link")).toBe(false);
    expect(withUndefined.some((item) => item.id === "ptilo_tag_menu_copy_link")).toBe(false);
  });
});

describe("createPtiloDialogSubmitGuard", () => {
  test("starts pending and not settled", () => {
    const guard = createPtiloDialogSubmitGuard();

    expect(guard.isSettled()).toBe(false);
    expect(guard.outcome()).toBe("pending");
  });

  test("fires confirmOnce at most once in order and blocks subsequent confirm or cancel", () => {
    const guard = createPtiloDialogSubmitGuard();
    const calls: string[] = [];

    const first = guard.confirmOnce(
      () => calls.push("confirm"),
      () => calls.push("restore"),
    );
    const secondConfirm = guard.confirmOnce(
      () => calls.push("confirm-2"),
      () => calls.push("restore-2"),
    );
    const afterCancel = guard.cancelOnce(
      () => calls.push("cancel"),
      () => calls.push("restore-3"),
    );

    expect(first).toBe(true);
    expect(secondConfirm).toBe(false);
    expect(afterCancel).toBe(false);
    expect(guard.isSettled()).toBe(true);
    expect(guard.outcome()).toBe("confirmed");
    expect(calls).toEqual(["confirm", "restore"]);
  });

  test("fires cancelOnce at most once in order and blocks subsequent confirm or cancel", () => {
    const guard = createPtiloDialogSubmitGuard();
    const calls: string[] = [];

    const first = guard.cancelOnce(
      () => calls.push("cancel"),
      () => calls.push("restore"),
    );
    const afterConfirm = guard.confirmOnce(
      () => calls.push("confirm"),
      () => calls.push("restore-2"),
    );
    const secondCancel = guard.cancelOnce(
      () => calls.push("cancel-2"),
      () => calls.push("restore-3"),
    );

    expect(first).toBe(true);
    expect(afterConfirm).toBe(false);
    expect(secondCancel).toBe(false);
    expect(guard.isSettled()).toBe(true);
    expect(guard.outcome()).toBe("cancelled");
    expect(calls).toEqual(["cancel", "restore"]);
  });

  test("handles omitted optional callbacks cleanly", () => {
    const confirmGuard = createPtiloDialogSubmitGuard();
    let confirmed = 0;

    expect(confirmGuard.confirmOnce(() => { confirmed += 1; })).toBe(true);
    expect(confirmed).toBe(1);
    expect(confirmGuard.outcome()).toBe("confirmed");

    const cancelGuard = createPtiloDialogSubmitGuard();
    expect(cancelGuard.cancelOnce()).toBe(true);
    expect(cancelGuard.isSettled()).toBe(true);
    expect(cancelGuard.outcome()).toBe("cancelled");
  });

  test("reset restores pending state for a new dialog session", () => {
    const guard = createPtiloDialogSubmitGuard();
    const calls: string[] = [];

    expect(guard.confirmOnce(() => calls.push("confirm-1"))).toBe(true);
    expect(guard.outcome()).toBe("confirmed");

    guard.reset();
    expect(guard.isSettled()).toBe(false);
    expect(guard.outcome()).toBe("pending");

    expect(
      guard.cancelOnce(
        () => calls.push("cancel-2"),
        () => calls.push("restore-2"),
      ),
    ).toBe(true);
    expect(guard.isSettled()).toBe(true);
    expect(guard.outcome()).toBe("cancelled");
    expect(calls).toEqual(["confirm-1", "cancel-2", "restore-2"]);
  });

  test("keeps separate guard instances isolated", () => {
    const guardA = createPtiloDialogSubmitGuard();
    const guardB = createPtiloDialogSubmitGuard();

    expect(guardA.confirmOnce(() => {})).toBe(true);
    expect(guardA.isSettled()).toBe(true);
    expect(guardB.isSettled()).toBe(false);
    expect(guardB.outcome()).toBe("pending");
  });
});
