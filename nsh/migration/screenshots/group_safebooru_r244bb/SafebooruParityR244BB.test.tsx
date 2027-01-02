import { expect, open, test } from "nsh/test";

test("NSH-24 R244BB Safebooru 1:1 Flutter Empty-State Parity (Desktop 960x604 & Mobile 293x605)", async () => {
  const parityDesktop = await open("./SafebooruRealParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });
  await parityDesktop.press("id:toggle-parity-empty");
  await new Promise((r) => setTimeout(r, 120));
  expect(parityDesktop.texts()).toContain("No posts");
  await parityDesktop.screenshot("nsh/safebooru_r244bb_desktop_empty_parity.png");

  const parityMobile = await open("./SafebooruRealParity.tsx", {
    platform: "macos",
    width: 293,
    height: 605,
  });
  await parityMobile.press("id:toggle-compact");
  await parityMobile.press("id:toggle-parity-empty");
  await new Promise((r) => setTimeout(r, 120));
  expect(parityMobile.texts()).toContain("No posts");
  await parityMobile.screenshot("nsh/safebooru_r244bb_mobile_empty_parity.png");
});
