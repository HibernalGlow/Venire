import { expect, open, test } from "nsh/test";

test("Masonry recycles variable-height cards inside a shared scroll viewport", async () => {
  const app = await open("./MasonryVirtualizationShowcase.tsx", {
    platform: "macos", width: 1080, height: 800,
  });
  const mounted = () => app.texts().filter((label) => label.startsWith("item-"));
  const card = (id: string) => app.layout(`id:work-${id}`);
  function checkWindow() {
    const labels = mounted();
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.length).toBeLessThan(80);
    expect(new Set(labels).size).toBe(labels.length);
  }

  expect(mounted().length).toBe(0);
  await app.press("id:load");
  checkWindow();
  expect(card("0")!.y).toBe(app.layout("id:header")!.y + 100);
  expect(card("0")!.width).toBe(241);
  expect(card("1")!.x - card("0")!.x).toBe(253);
  expect(card("4")!.y - card("0")!.y - card("0")!.height).toBe(12);
  expect(card("999")).toBeNull();

  await app.wheel("id:feed", { y: 9500 });
  checkWindow();
  expect(card("0")).toBeNull();
  const visible = mounted().map((label) => label.slice(5)).filter((id) => {
    const frame = card(id);
    return frame && !frame.clipped && !frame.hidden;
  });
  expect(visible.length).toBeGreaterThan(0);
  const target = visible[0];
  expect(Number(target)).toBeGreaterThan(80);
  await app.press(`id:work-${target}`);
  expect(app.texts()).toContain(`selected-${target}`);

  await app.press("id:top");
  expect(card("0")!.y).toBe(app.layout("id:header")!.y + 100);
  await app.press("id:narrow");
  checkWindow();
  expect(card("0")!.width).toBe(252);
  expect(card("2")!.x).toBe(528);
  expect(card("3")!.x).toBe(card("0")!.x);
  expect(card("3")!.y - card("0")!.y - card("0")!.height).toBe(12);

  const before = app.workCounts();
  await app.press("id:append");
  // Appending below the viewport must not rebuild every visible card.
  expect(app.workCounts().mountItems - before.mountItems).toBeLessThan(mounted().length);
  await app.press("id:end");
  checkWindow();
  expect(card("1023")!.clipped).toBe(false);
  expect(app.layout("id:footer")!.clipped).toBe(false);
  await app.press("id:work-1023");
  expect(app.texts()).toContain("selected-1023");

  await app.press("id:replace");
  await app.press("id:top");
  checkWindow();
  expect(card("1012")!.clipped).toBe(false);
  expect(card("0")).toBeNull();
  await app.press("id:work-1012");
  expect(app.texts()).toContain("selected-1012");
});
