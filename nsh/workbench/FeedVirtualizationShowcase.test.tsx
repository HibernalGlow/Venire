import { expect, open, test } from "nsh/test";

test("Long feeds virtualize local covers and release the old page on navigation", async () => {
  const app = await open("./FeedVirtualizationShowcase.tsx", { platform: "macos", width: 1100, height: 880 });
  function covers() {
    const labels = app.texts().filter((label) => label.startsWith("cover-"));
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.length).toBeLessThan(100);
    return labels;
  }
  expect(app.shows("id:recommend-masonry-grid")).toBe(true);
  covers();
  await app.wheel("id:page", { y: 6400 });
  const visible = covers().find((label) => {
    if (Number(label.slice(6)) < 40) return false;
    const frame = app.layout(`text:${label}`);
    return frame && !frame.clipped && !frame.hidden;
  });
  expect(visible).toBeDefined();
  await app.press(`text:${visible}`);
  expect(app.texts()).toContain(`illust:${visible!.slice(6)}`);

  await app.press("id:stream");
  expect(app.layout("id:recommend-masonry-grid")).toBeNull();
  covers();
  await app.wheel("id:page", { y: 6400 });
  expect(covers().some((label) => Number(label.slice(6)) > 20)).toBe(true);

  await app.press("id:library");
  covers();
  expect(app.layout("id:lib-card-illust:1000")).toBeNull();
  await app.wheel("id:page", { y: 6400 });
  expect(covers().some((label) => Number(label.slice(6)) > 40)).toBe(true);

  await app.press("id:artists");
  covers();
  expect(app.layout("id:following-grouped-artist-42")).not.toBeNull();
  expect(app.layout("id:following-card-illust:1000")).toBeNull();
});

test("Masonry keeps Flutter insets when the workspace narrows independently of the window", async () => {
  const app = await open("./FeedVirtualizationShowcase.tsx", { platform: "macos", width: 1100, height: 880 });
  // Check the actual covers. A correctly sized grid can still have overflowing children.
  function checkRow(inset: number, columns: number) {
    const page = app.layout("id:page")!;
    const first = app.layout("label:cover-1")!;
    const last = app.layout(`label:cover-${columns}`)!;
    expect(first.x - page.x).toBe(inset);
    expect(last.y).toBe(first.y);
    expect(Math.abs(page.x + page.width - last.x - last.width - inset)).toBeLessThan(1);
  }

  checkRow(20, 4);
  await app.press("id:rail");
  checkRow(20, 4); // 64 collapsed
  await app.press("id:rail");
  checkRow(20, 3); // 220 expanded
  await app.press("id:detail");
  checkRow(20, 2);
  await app.press("id:following");
  checkRow(12, 2);
  await app.press("id:detail");
  checkRow(24, 3);
  await app.press("id:rail");
  checkRow(24, 4);
  await app.press("id:recommend");
  await app.setViewport(1280, 880);
  checkRow(20, 5);
  await app.setViewport(320, 880);
  checkRow(20, 1);
});

for (const mode of ["artwork", "stream"]) {
  test(`${mode} carousel reveals the same size image and opens the selected page`, async () => {
    const app = await open("./FeedVirtualizationShowcase.tsx", { platform: "macos", width: 1100, height: 880 });
    if (mode === "stream") await app.press("id:stream");
    const id = `id:${mode}-carousel-illust:1`;
    await app.waitFor(id + "-page-1");
    const peek = app.layout(id + "-page-1")!;
    const image = app.layout(id + "-image-1")!;
    expect(image.width).toBeGreaterThan(peek.width * 3);
    expect(Math.abs(image.x + image.width / 2 - peek.x - peek.width / 2)).toBeLessThan(1);
    expect(image.height).toBe(peek.height);
    await app.press(id + "-page-1");
    await app.waitUntil(() => app.texts().includes("2/3P") &&
      (app.layout(id + "-page-1")?.width ?? 0) > image.width - 1);
    expect(app.texts()).not.toContain("illust:1@1");
    expect(Math.abs(app.layout(id + "-image-1")!.width - image.width)).toBeLessThan(1);
    await app.press(id + "-page-1");
    expect(app.texts()).toContain("illust:1@1");
  });
}
