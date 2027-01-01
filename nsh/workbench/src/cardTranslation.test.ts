import type {RpcDispatcher} from "./ptiloBackend";
import { describe, expect, test } from "nsh/test";
import {
  classifyAndSortArtworkTags,
  resetCardTranslationCachesForTest,
  resolveCardTranslationConfig,
  scheduleCardTextTranslation,
  scheduleTagBatchLookup,
  shouldTranslateCardText,
} from "./cardTranslation";
import { mapIllustSummary } from "./ptiloBackendCodec";

describe("cardTranslation & tag classification", () => {
  test("mapIllustSummary preserves raw tag name and translated label", () => {
    const art = mapIllustSummary(
      {
        id: 12345,
        title: "空崎ヒナ",
        authorName: "ナグス",
        tagDetails: [
          { name: "空崎ヒナ", translatedName: "空崎阳奈 (蔚蓝档案)" },
          { name: "ロリ", translatedName: "萝莉" },
          { name: "オリジナル", translatedName: "原创" },
        ],
      },
      "",
    );
    expect(art.tags).toEqual([
      { name: "空崎ヒナ", label: "空崎阳奈 (蔚蓝档案)" },
      { name: "ロリ", label: "萝莉" },
      { name: "オリジナル", label: "原创" },
    ]);
  });

  test("classifyAndSortArtworkTags marks favorites by name or label and sorts favorites first", () => {
    const sorted = classifyAndSortArtworkTags(
      [
        { name: "オリジナル", label: "原创" },
        { name: "R-18" },
        { name: "空崎ヒナ", label: "空崎阳奈 (蔚蓝档案)" },
        { name: "ロリ", label: "萝莉" },
      ],
      ["空崎阳奈 (蔚蓝档案)", "ロリ"],
      ["r-18"],
    );
    expect(sorted.map((t) => ({ name: t.name, label: t.label, kind: t.kind }))).toEqual([
      { name: "空崎ヒナ", label: "空崎阳奈 (蔚蓝档案)", kind: "favorite" },
      { name: "ロリ", label: "萝莉", kind: "favorite" },
      { name: "オリジナル", label: "原创", kind: "normal" },
      { name: "R-18", label: undefined, kind: "blocked" },
    ]);
  });

  test("resolveCardTranslationConfig parses ptiloExtensions.detailTranslation", () => {
    const cfg = resolveCardTranslationConfig({
      stringValue: (key, fallback) => {
        if (key === "novelReader.translateTargetLang") return "zh-CN";
        if (key === "ptiloExtensions.detailTranslation") {
          return JSON.stringify({
            automatic: true,
            display: "translatedOnly",
            engine: "index_translate",
            model: "Index-Translate-1.9B",
          });
        }
        return fallback;
      },
    });
    expect(cfg).toEqual({
      automatic: true,
      display: "translatedOnly",
      provider: "index_translate",
      model: "Index-Translate-1.9B",
      targetLang: "zh-CN",
      locale: "zh_CN",
    });
  });

  test("shouldTranslateCardText skips pure Chinese and punctuation, translates Japanese & English", () => {
    expect(shouldTranslateCardText("女仆凯酱", "zh-CN")).toBe(false);
    expect(shouldTranslateCardText("12345", "zh-CN")).toBe(false);
    expect(shouldTranslateCardText("メイドケイちゃん", "zh-CN")).toBe(true);
    expect(shouldTranslateCardText("What if: Married to", "zh-CN")).toBe(true);
  });

  test("scheduleCardTextTranslation & scheduleTagBatchLookup batch RPCs and cache results", async () => {
    resetCardTranslationCachesForTest();
    const calls: { method: string; params?: Record<string, unknown> }[] = [];
    const mockRpc = async <T,>(method: string, params?: Record<string, unknown>): Promise<T> => {
      calls.push({ method, params });
      if (method === "translation.translate") {
        return { texts: ["女仆凯酱", "空崎雏"] } as T;
      }
      if (method === "tags.translate_batch") {
        return {
          items: [{ tag: "空崎ヒナ", found: true, displayName: "空崎阳奈 (蔚蓝档案)" }],
        } as T;
      }
      return {} as T;
    };

    const cfg = {
      automatic: true,
      display: "translatedOnly" as const,
      provider: "google",
      targetLang: "zh-CN",
      locale: "zh_CN",
    };

    expect(scheduleCardTextTranslation("メイドケイちゃん", cfg, mockRpc)).toBe("メイドケイちゃん");
    expect(scheduleCardTextTranslation("空崎ヒナ", cfg, mockRpc)).toBe("空崎ヒナ");
    scheduleTagBatchLookup([{ name: "空崎ヒナ" }], "pixiv", "zh_CN", mockRpc);

    await new Promise((r) => setTimeout(r, 60));

    expect(calls.filter((c) => c.method === "translation.translate").length).toBe(1);
    expect(calls.filter((c) => c.method === "tags.translate_batch").length).toBe(1);
    expect(scheduleCardTextTranslation("メイドケイちゃん", cfg, mockRpc)).toBe("女仆凯酱");
    expect(scheduleCardTextTranslation("空崎ヒナ", cfg, mockRpc)).toBe("空崎雏");
    const resolvedTags = scheduleTagBatchLookup([{ name: "空崎ヒナ" }], "pixiv", "zh_CN", mockRpc);
    expect(resolvedTags.get("空崎ヒナ")).toBe("空崎阳奈 (蔚蓝档案)");
  });
});

test("a late lookup cannot replace the label saved from detail settings",async()=>{
  const {dictionaryRevision}=await import("./dictionaryRevision");
  resetCardTranslationCachesForTest();
  let finish!:(value:unknown)=>void;
  const delayed = new Promise<unknown>(resolve=>{finish=resolve;});
  const old:RpcDispatcher=async<T,>()=>await delayed as T;
  const current:RpcDispatcher=async<T,>()=>({items:[{tag:"猫",displayName:"cat"}]} as T);
  const tags=[{name:"猫"}];
  scheduleTagBatchLookup(tags,"pixiv","en_US",old);
  await new Promise(r=>setTimeout(r,55));
  dictionaryRevision.update(r=>r+1);
  scheduleTagBatchLookup(tags,"pixiv","en_US",current);
  await new Promise(r=>setTimeout(r,55));
  finish({items:[{tag:"猫",displayName:"stale"}]});
  await delayed;
  await new Promise(r=>setTimeout(r,0));
  expect(scheduleTagBatchLookup(tags,"pixiv","en_US",current).get("猫")).toBe("cat");
});
