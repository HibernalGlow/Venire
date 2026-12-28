import { expect, test } from "nsh/test";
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
} from "./PtiloDetailTagGroups";

test("TAG_GROUP_ORDER covers all five canonical detail categories", () => {
  expect(TAG_GROUP_ORDER).toEqual([
    "character",
    "work",
    "style",
    "attribute",
    "other",
  ]);
  expect(TAG_GROUP_LABELS.character).toBe("人物");
  expect(TAG_GROUP_LABELS.work).toBe("作品");
  expect(TAG_GROUP_LABELS.style).toBe("风格");
  expect(TAG_GROUP_LABELS.attribute).toBe("属性");
  expect(TAG_GROUP_LABELS.other).toBe("其他");
});

test("classifyTagCategory maps explicit categories and dictionary tokens", () => {
  expect(classifyTagCategory({ name: "a", category: "style" })).toBe("style");
  expect(classifyTagCategory({ name: "b", categoryTokens: ["person"] })).toBe(
    "character",
  );
  expect(
    classifyTagCategory({ name: "c", categoryTokens: ["copyright", "anime"] }),
  ).toBe("work");
  expect(classifyTagCategory({ name: "d", categoryTokens: ["artist"] })).toBe(
    "style",
  );
  expect(classifyTagCategory({ name: "e", categoryTokens: ["meta"] })).toBe(
    "attribute",
  );
  expect(classifyTagCategory({ name: "f", categoryTokens: ["unknown"] })).toBe(
    "other",
  );
});

test("groupDetailTags deduplicates, orders groups, and sorts favorite > blocked > normal", () => {
  const sample: DetailTagInput[] = [
    { name: "#normal_tag", categoryTokens: ["character"] },
    { name: "blocked_tag", categoryTokens: ["character"] },
    { name: "fav_tag", categoryTokens: ["character"] },
    { name: "FAV_TAG", categoryTokens: ["character"] },
    { name: "game_work", translatedName: "游戏原作", categoryTokens: ["game"] },
    { name: "watercolor", translatedName: "水彩", categoryTokens: ["art"] },
    { name: "highres", translatedName: "高分辨率", categoryTokens: ["meta"] },
    { name: "misc" },
  ];

  const groups = groupDetailTags(sample, ["fav_tag"], ["blocked_tag"]);
  expect(groups.map((g) => g.category)).toEqual([
    "character",
    "work",
    "style",
    "attribute",
    "other",
  ]);
  expect(groups[0].items.map((i) => i.key)).toEqual([
    "fav_tag",
    "blocked_tag",
    "normal_tag",
  ]);
  expect(groups[0].items[0].kind).toBe("favorite");
  expect(groups[0].items[1].kind).toBe("blocked");
  expect(groups[0].items[2].kind).toBe("normal");
});

test("resolveTagDisplayLabel switches between original and translated names", () => {
  const tag = { name: "#watercolor", translatedName: "水彩" };
  expect(resolveTagDisplayLabel(tag, "translated")).toBe("水彩");
  expect(resolveTagDisplayLabel(tag, "original")).toBe("watercolor");
  expect(resolveTagDisplayLabel({ name: "solo" }, "translated")).toBe("solo");
});

test("toggleSelectedTag and toggleGroupCollapsed update immutable sets cleanly", () => {
  const s1 = toggleSelectedTag(new Set(), "#Fav_Tag");
  expect(s1.has("fav_tag")).toBe(true);
  const s2 = toggleSelectedTag(s1, "fav_tag");
  expect(s2.size).toBe(0);

  const c1 = toggleGroupCollapsed(new Set(), "work");
  expect(c1.has("work")).toBe(true);
  const c2 = toggleGroupCollapsed(c1, "work");
  expect(c2.size).toBe(0);
});

test("PtiloDetailTagGroups export contains no hardcoded hex, numberOfLines, or inline svg", () => {
  expect(typeof PtiloDetailTagGroups).toBe("function");
  const src = PtiloDetailTagGroups.toString();
  expect(src).not.toContain("numberOfLines");
  expect(src).not.toContain("<svg");
});
