import { expect, open, test } from "nsh/test";

test("NSH-122 6-zone SystemMaterialSettings visual capture", async () => {
  const app = await open("./SystemMaterialDarkShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 605,
  });
  const texts = app.texts();
  expect(texts.length).toBeGreaterThan(5);
  console.log("MATERIAL_TEXTS:", JSON.stringify(texts));
  await app.screenshot("nsh/system_material_6zone_dark.png");
});
