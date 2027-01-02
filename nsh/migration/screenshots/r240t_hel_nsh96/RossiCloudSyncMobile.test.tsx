import { expect, open, test } from "nsh/test";

test("V29-R240T RossiCloudSync Mobile Dark capture (390x806 logical)", async () => {
  const app = await open("./RossiCloudSyncMobile.tsx", {
    platform: "macos",
    width: 390,
    height: 806,
  });

  const texts = app.texts();
  expect(texts).toContain("Rossi / Breeze 云同步");
  expect(texts).toContain("WebDAV");
  expect(texts).toContain("S3 对象存储");

  await app.screenshot("nsh/rossi_cloud_sync_mobile_dark.png");
});
