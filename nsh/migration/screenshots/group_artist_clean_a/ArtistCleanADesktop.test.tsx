import { expect, open, test } from "nsh/test";

test("Group Artist Clean A desktop parity (1920x1209 dark)", async () => {
  const app = await open("./ArtistCleanADesktop.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });

  const texts = app.texts();
  expect(texts).toContain("人气画师");
  expect(texts).toContain("成田大进");
  expect(texts).toContain("misaka");
  await app.screenshot("nsh/artist_clean_a_desktop_1920x1209.png");
});
