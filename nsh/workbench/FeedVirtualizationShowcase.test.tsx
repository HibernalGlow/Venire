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
