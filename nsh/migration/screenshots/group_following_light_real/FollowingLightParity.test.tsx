import { expect, open, test } from "nsh/test";

test("Following light2 desktop real capture", async () => {
  const app = await open("./FollowingLightDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = app.texts();
  expect(texts).toContain("关注动态");
  expect(texts).toContain("推荐画师");
  expect(texts).toContain("按画师分组");
  await app.screenshot("nsh/following_desktop_light.png");
});

test("Following light2 mobile real capture", async () => {
  const app = await open("./FollowingLightMobile.tsx", {
    platform: "macos",
    width: 293,
    height: 605,
  });

  const texts = app.texts();
  expect(texts).toContain("关注动态");
  expect(texts).toContain("按画师分组");
  await app.screenshot("nsh/following_mobile_light.png");
});
