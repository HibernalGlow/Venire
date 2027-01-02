import { expect, open, test } from "nsh/test";

test("V29-R240T RossiCloudSync Desktop Dark capture (960x605 logical)", async () => {
  const app = await open("./RossiCloudSyncDesktop.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });

  const texts = app.texts();
  expect(texts).toContain("Rossi / Breeze 云同步");
  expect(texts).toContain("WebDAV");
  expect(texts).toContain("S3 对象存储");

  await app.screenshot("nsh/rossi_cloud_sync_desktop_dark.png");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/rossi_cloud_sync_desktop_light.png");
});
