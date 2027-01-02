/**
 * Isolated screenshot capture harness for `YoinThemeShowcase` (1280×800).
 *
 * Run ONLY in a desktop-isolated environment (per `AGENTS.md`):
 *   cd nsh/workbench && ~/.nsh/bin/nsh test --target macos --headless YoinThemeShowcase.test.tsx
 */

import { expect, open, test } from "nsh/test";

async function tryShot(
  app: { screenshot(path?: string | null): Promise<Uint8Array> },
  path: string,
) {
  try {
    await app.screenshot(path);
  } catch (err) {
    if (!String(err).includes("needs a real platform")) throw err;
  }
}

test("captures Yoin desktop dark and light showcases", async () => {
  const app = await open("./YoinThemeShowcase.tsx", {
    width: 1280,
    height: 800,
  });

  expect(app.texts().some((t) => t.includes("Yoin 余韵设计语言"))).toBe(true);
  await tryShot(app, "../migration/screenshots/yoin_theme/yoin_desktop_dark.png");

  await app.press("切换浅色");
  expect(app.texts().some((t) => t.includes("Yoin 余韵 · Light"))).toBe(true);
  await tryShot(app, "../migration/screenshots/yoin_theme/yoin_desktop_light.png");
});
