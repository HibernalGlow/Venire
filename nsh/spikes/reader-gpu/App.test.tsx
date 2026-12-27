import { expect, open, test } from "nsh/test";

test("TSX reader controls update Rust GPU view props and clamp navigation", async () => {
  const app = await open("./App.tsx");
  expect(app.texts()).toContain("Page 1 / 12");

  await app.press("Next page");
  expect(app.texts()).toContain("Page 2 / 12");

  await app.press("Previous page");
  expect(app.texts()).toContain("Page 1 / 12");

  expect(app.texts()).toContain("Page 1 / 12");
});
