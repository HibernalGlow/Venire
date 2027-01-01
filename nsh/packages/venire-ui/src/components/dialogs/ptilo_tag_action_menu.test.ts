import { describe, expect, test } from "nsh/test";
import {
  cleanTagName,
  createVenireContextMenuGuard,
  defaultTagCopyUrl,
  resolveTagMenuItems,
  resolveTagTapAction,
} from "./ptilo_dialog_models.ts";

describe("NSH-118 tag menu helpers", () => {
  test("cleanTagName strips leading hashes and whitespace", () => {
    expect(cleanTagName("  ##original_tag  ")).toBe("original_tag");
    expect(cleanTagName("   ")).toBe("");
  });

  test("defaultTagCopyUrl generates Pixiv URL and returns null for unknown sites", () => {
    expect(defaultTagCopyUrl("#原创角色", "pixiv")).toContain("https://www.pixiv.net/tags/");
    expect(defaultTagCopyUrl("1girl", "danbooru")).toBeNull();
    expect(defaultTagCopyUrl("   ", "pixiv")).toBeNull();
  });

  test("resolveTagTapAction follows Flutter priority order", () => {
    expect(
      resolveTagTapAction({
        multiSelectMode: true,
        hasToggleSelection: true,
        openMenuOnTap: true,
        hasDirectTap: true,
      }),
    ).toBe("toggleSelection");
    expect(
      resolveTagTapAction({
        multiSelectMode: false,
        hasToggleSelection: true,
        openMenuOnTap: true,
        hasDirectTap: true,
      }),
    ).toBe("openMenu");
    expect(
      resolveTagTapAction({
        multiSelectMode: false,
        hasToggleSelection: false,
        openMenuOnTap: false,
        hasDirectTap: true,
      }),
    ).toBe("directTap");
    expect(
      resolveTagTapAction({
        multiSelectMode: false,
        hasToggleSelection: false,
        openMenuOnTap: false,
        hasDirectTap: false,
      }),
    ).toBe("none");
  });

  test("resolveTagMenuItems supports full replacement and extraItems append", () => {
    const customOnly = resolveTagMenuItems({
      tag: "landscape",
      isFavorite: false,
      isMuted: false,
      isSelected: false,
      items: [{ id: "custom_1", label: "自定义动作" }],
    });
    expect(customOnly.map((i) => i.id)).toEqual(["custom_1"]);

    const appended = resolveTagMenuItems({
      tag: "landscape",
      isFavorite: false,
      isMuted: false,
      isSelected: false,
      extraItems: [{ id: "extra_1", label: "追加动作", dividerBefore: true }],
    });
    expect(appended.length).toBe(7);
    expect(appended[6].id).toBe("extra_1");
  });

  test("createVenireContextMenuGuard blocks re-entrant calls", () => {
    const guard = createVenireContextMenuGuard();
    let nestedResult: string | null = "uncalled";

    const outer = guard.runExclusive(() => {
      expect(guard.isOpening()).toBe(true);
      nestedResult = guard.runExclusive(() => "nested");
      return "outer";
    });

    expect(outer).toBe("outer");
    expect(nestedResult).toBeNull();
    expect(guard.isOpening()).toBe(false);
  });
});
