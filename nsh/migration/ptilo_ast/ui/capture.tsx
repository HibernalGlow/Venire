import { open, test } from "nsh/test";

test("native Ptilo toolbar screenshots", async () => {
  const app = await open("./App.tsx", { width: 720, height: 160, uiScale: 2 });
  for (const mode of ["calm-light", "calm-dark", "energy-dark", "energy-light"]) {
    if (mode === "energy-dark") await app.keyboard.press("e");
    if (mode === "calm-dark" || mode === "energy-light") await app.keyboard.press("t");
    await app.keyboard.press("b");
    await app.waitFor("收藏 0");
    await app.screenshot("../out/nsh-" + mode + "-badges.png");
    await app.keyboard.press("b");
    await app.waitFor("按分类");
    await app.screenshot("../out/nsh-" + mode + ".png");
    await app.press("id:search_history_category_toggle");
    await app.waitFor("分类中");
    await app.screenshot("../out/nsh-" + mode + "-selected.png");
    await app.press("id:search_history_category_toggle");
  }
});
