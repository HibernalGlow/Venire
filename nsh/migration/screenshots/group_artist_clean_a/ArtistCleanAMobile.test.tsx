import { expect, open, test } from "nsh/test";

test("Group Artist Clean A mobile parity (585x1209 dark)", async () => {
  const app = await open("./ArtistCleanAMobile.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });

  const texts = app.texts();
  expect(texts).toContain("人气画师");
  expect(texts).toContain("成田大进");
  expect(texts).toContain("发现");
  await app.screenshot("nsh/artist_clean_a_mobile_585x1209.png");
});
