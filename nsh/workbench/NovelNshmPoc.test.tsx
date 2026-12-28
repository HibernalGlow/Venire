import { expect, test } from "nsh/test";
import { NovelFacade } from "venire-novel-nshm";

test("NSH-60 PoC: venire-novel-nshm auto-typed async parse, paginate & monotonic progress", async () => {
  const sample = "[chapter:序章]\n你好世界\n[newpage]\n[chapter:第二章]\n尾声\n";
  const parsed = JSON.parse(await NovelFacade.parse(sample));
  expect(parsed.total_utf16).toBe(sample.length);
  expect(parsed.page_break_count).toBe(1);
  expect(parsed.chapters.length).toBe(2);
  expect(parsed.chapters[0].title).toBe("序章");
  expect(parsed.chapters[1].title).toBe("第二章");

  const pages = JSON.parse(await NovelFacade.paginate(parsed.total_utf16, 12));
  expect(pages.length).toBeGreaterThan(1);
  expect(pages[0].start_utf16).toBe(0);
  expect(pages[pages.length - 1].end_utf16).toBe(parsed.total_utf16);

  const p1 = JSON.parse(NovelFacade.setProgress(15));
  expect(p1.anchor_utf16).toBe(15);
  expect(p1.revision).toBeGreaterThan(0);

  const p2 = JSON.parse(NovelFacade.getProgress());
  expect(p2.anchor_utf16).toBe(15);
  expect(p2.revision).toBe(p1.revision);
});
