import { expect, open, test } from "nsh/test";

async function shot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    const msg = String(err);
    if (!msg.includes("needs a real platform")) {
      throw err;
    }
  }
}

test("PtiloImageDetailPage renders Energy Dark/Light & heart bounce (390x844)", async () => {
  const app = await open("./DetailShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });

  const texts = app.texts();
  expect(texts).toContain("作品详情");
  expect(texts).toContain("晨雾中的白面鸮与玻璃花房");
  expect(texts).toContain("白面鸮工房");
  expect(texts).toContain("标签");
  expect(texts).toContain("作品信息");
  expect(texts).toContain("简介与评论");
  expect(texts).toContain("收起详情");

  await shot(app, "../migration/screenshots/nsh_latest/ptilo_detail_energy_dark.png");

  await app.press("NEXT_STATE");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_detail_energy_light.png");

  await app.press("NEXT_STATE");
  await shot(app, "../migration/screenshots/nsh_latest/ptilo_detail_heart_bounce.png");
});
