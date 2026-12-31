import { expect, open, test } from "nsh/test";

test("NSH-49 Following desktop 1280x806 parity capture", async () => {
  const win = await open("./Nsh49FollowingDesktopParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 806,
  });
  const texts = win.texts();
  expect(texts.join(" ")).toContain("佐藤空气");
  await win.screenshot("nsh/following_desktop.png");
});

test("NSH-49 Following mobile 430x889 parity capture", async () => {
  const win = await open("./Nsh49FollowingMobileParity.tsx", {
    platform: "macos",
    width: 430,
    height: 889,
    safeArea: { bottom: 34 },
  });
  const texts = win.texts();
  expect(texts.join(" ")).toContain("佐藤空气");
  await win.screenshot("nsh/following_mobile.png");
});

test("NSH-49 Search desktop 1280x806 parity capture", async () => {
  const win = await open("./Nsh49SearchDesktopParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 806,
  });
  const texts = win.texts();
  expect(texts.join(" ")).toContain("搜索");
  await win.screenshot("nsh/search_desktop.png");
});

test("NSH-49 Search mobile 430x889 parity capture", async () => {
  const win = await open("./Nsh49SearchMobileParity.tsx", {
    platform: "macos",
    width: 430,
    height: 889,
    safeArea: { bottom: 34 },
  });
  const texts = win.texts();
  expect(texts.join(" ")).toContain("搜索");
  await win.screenshot("nsh/search_mobile.png");
});
