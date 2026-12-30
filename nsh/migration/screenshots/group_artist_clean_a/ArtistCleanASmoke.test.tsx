import { expect, open, test } from "nsh/test";

test("Artist Clean A R210 components smoke render", async () => {
  const app = await open("./ArtistCleanASmoke.tsx", {
    platform: "macos",
    width: 960,
    height: 720,
  });

  const texts = app.texts();
  expect(texts).toContain("已选 2 / 8");
  expect(texts).toContain("成田大进");
  await app.screenshot("nsh/artist_clean_a_r210_smoke.png");
});
