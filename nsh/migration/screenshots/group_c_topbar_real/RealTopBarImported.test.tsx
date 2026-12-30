import { expect, open, test } from "nsh/test";

test("Group C real imported PtiloTopBar (calm_m3e dark recommend)", async () => {
  const app = await open("./RealTopBarImported.tsx", {
    platform: "macos",
    width: 870,
    height: 64,
  });
  expect(app.texts()).toContain("推荐");
  await app.screenshot("nsh/real_topbar_imported_recommend.png");
});
