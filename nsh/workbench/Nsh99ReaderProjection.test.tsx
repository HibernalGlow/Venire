import { expect, open, test } from "nsh/test";

test("reader keeps the original and ignores late enhancement loads", async () => {
  const app = await open("./Nsh99ReaderProjection.tsx");
  await app.waitFor("enhanced-1");
  await app.press("id:turn");
  await app.waitFor("enhanced-2");
  await app.press("id:late");
  expect(app.texts()).toContain("processing");
  expect(app.texts()).toContain("show-original");
  await app.press("id:load");
  await app.waitFor("applied");
  expect(app.texts()).toContain("show-enhanced");
  await app.press("id:close");
  await app.waitFor("original");
});
