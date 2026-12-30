import { expect, open, test } from "nsh/test";

test("Group C RealTopBarMobileShim parity (585x1209 dark)", async () => {
  const app = await open("./RealTopBarMobileShim.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });

  const texts = app.texts();
  expect(texts).toContain("发现");
  await app.screenshot("nsh/real_topbar_mobile_585x1209.png");
});
