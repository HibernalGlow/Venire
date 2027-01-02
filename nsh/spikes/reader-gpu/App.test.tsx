import { expect, open, test } from "nsh/test";

test("detached reader spike renders TSX placeholder and clamps page navigation", async () => {
  const app = await open("./App.tsx");
  expect(app.texts()).toContain("TSX chrome · reader-gpu-spike-native temporarily detached");
  expect(app.texts()).toContain("Page 1 / 2 · pages/001.png (stub)");

  await app.press("Next page");
  expect(app.texts()).toContain("Page 2 / 2 · pages/002.png (stub)");

  await app.press("Previous page");
  expect(app.texts()).toContain("Page 1 / 2 · pages/001.png (stub)");
});
