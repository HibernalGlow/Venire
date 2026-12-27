import { expect, open, test } from "nsh/test";

test("Group C real Ptilo top bar (870x36 inside 880x46 frame)", async () => {
  const app = await open("./TopBarRealParity.tsx", {
    platform: "macos",
    width: 880,
    height: 46,
  });
  expect(app.texts()).toContain("推荐");
  await app.screenshot("nsh/ptilo_real_topbar_framed.png");
});
