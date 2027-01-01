import { describe, expect, test } from "nsh/test";
import {
  VenireTagActionMenu,
  Tree_PtiloTagMenuRegion_build,
  cleanTagName,
  defaultTagCopyUrl,
  resolveTagMenuItems,
  resolveTagTapAction,
  createVenireContextMenuGuard,
} from "../packages/venire-ui/src/components/dialogs/ptilo_tag_action_menu";
import {
  PtiloDetailTagGroups,
  TAG_GROUP_LABELS,
  TAG_GROUP_ORDER,
  classifyTagCategory,
  groupDetailTags,
  resolveTagDisplayLabel,
  toggleGroupCollapsed,
  toggleSelectedTag,
  type DetailTagInput,
} from "../packages/venire-ui/src/components/detail/PtiloDetailTagGroups";

describe("NSH-118 VenireTagActionMenu & PtiloDetailTagGroups", () => {
  test("cleanTagName strips leading hashes and whitespace", () => {
    expect(cleanTagName("  ##original_tag  ")).toBe("original_tag");
    expect(cleanTagName("   ")).toBe("");
  });

  test("defaultTagCopyUrl generates Pixiv URL and returns null for unknown sites", () => {
    expect(defaultTagCopyUrl("#原创角色", "pixiv")).toContain(
      "https://www.pixiv.net/tags/",
    );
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

  test("createVenireContextMenuGuard blocks re-entrant calls and holds lock across acquire/release", () => {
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

    const releaseFirst = guard.acquire();
    expect(releaseFirst).not.toBeNull();
    expect(guard.isOpening()).toBe(true);
    expect(guard.acquire()).toBeNull();
    expect(guard.runExclusive(() => "blocked")).toBeNull();

    releaseFirst?.();
    expect(guard.isOpening()).toBe(false);
    // Double release must be idempotent and not unlock a subsequent owner.
    const releaseSecond = guard.acquire();
    expect(releaseSecond).not.toBeNull();
    releaseFirst?.();
    expect(guard.isOpening()).toBe(true);
    releaseSecond?.();
    expect(guard.isOpening()).toBe(false);
  });

  test("VenireTagActionMenu exports function and compat alias", () => {
    expect(typeof VenireTagActionMenu).toBe("function");
    expect(typeof Tree_PtiloTagMenuRegion_build).toBe("function");
    expect(VenireTagActionMenu.toString()).not.toContain('"noop"');
  });

  test("PtiloDetailTagGroups category order, grouping, and selection helpers", () => {
    expect(TAG_GROUP_ORDER).toEqual([
      "character",
      "work",
      "style",
      "attribute",
      "other",
    ]);
    expect(TAG_GROUP_LABELS.character).toBe("人物");
    expect(classifyTagCategory({ name: "a", category: "style" })).toBe("style");
    expect(classifyTagCategory({ name: "b", categoryTokens: ["person"] })).toBe(
      "character",
    );

    const sample: DetailTagInput[] = [
      { name: "#normal_tag", categoryTokens: ["character"] },
      { name: "blocked_tag", categoryTokens: ["character"] },
      { name: "fav_tag", categoryTokens: ["character"] },
      { name: "FAV_TAG", categoryTokens: ["character"] },
    ];
    const groups = groupDetailTags(sample, ["fav_tag"], ["blocked_tag"]);
    expect(groups[0].items.map((i) => i.key)).toEqual([
      "fav_tag",
      "blocked_tag",
      "normal_tag",
    ]);
    expect(
      resolveTagDisplayLabel({ name: "#watercolor", translatedName: "水彩" }, "translated"),
    ).toBe("水彩");

    const s1 = toggleSelectedTag(new Set(), "#Fav_Tag");
    expect(s1.has("fav_tag")).toBe(true);
    expect(toggleSelectedTag(s1, "fav_tag").size).toBe(0);

    const c1 = toggleGroupCollapsed(new Set(), "work");
    expect(c1.has("work")).toBe(true);
    expect(toggleGroupCollapsed(c1, "work").size).toBe(0);
    expect(typeof PtiloDetailTagGroups).toBe("function");
  });
});
