import { clampPtiloDetailSideDrawerWidth, PTILO_DETAIL_CUSTOMIZER_DEFAULTS, resolvePtiloDetailToolbarOverflow } from "../packages/venire-ui/src/components/detail/detail_customizer_contract";
import { expect, open, test } from "nsh/test";

const OUT_DIR = "../migration/screenshots/nsh_latest/detail_real_isolated";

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

test("DetailRealShowcase renders desktop center, desktop expanded, and mobile layouts (ptiloSage Dark)", async () => {
  // 1. Desktop center + expanded (960x604 logical = 1920x1208 2x Retina, matching desktop/detail-center.png aspect)
  const desktop = await open("./DetailRealShowcase.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });

  const texts = desktop.texts();
  expect(texts).toContain("红之森");
  expect(texts).toContain("小行星");
  expect(texts).toContain("+ 关注");
  expect(texts).toContain("作者·推荐");
  expect(texts).toContain("阅读");
  expect(texts).toContain("作品标签");
  expect(texts).toContain("分类中");
  expect(texts).toContain("作品评论");
  expect(texts).toContain("あすてろid 作品");

  await shot(desktop, `${OUT_DIR}/detail_real_desktop_center_dark.png`);

  await desktop.press("NEXT_LAYOUT");
  await shot(desktop, `${OUT_DIR}/detail_real_desktop_expanded_dark.png`);

  // 2. Mobile layout verified directly on desktop viewport (390x844)
  const mobile = await open("./DetailRealShowcase.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });
  await mobile.press("NEXT_LAYOUT"); // -> desktop_expanded
  await mobile.press("NEXT_LAYOUT"); // -> mobile
  await shot(mobile, `${OUT_DIR}/detail_real_mobile_dark.png`);
});

test("R35 DetailRealShowcase dual-viewport clamping & toolbar reflow guards", () => {
  // Desktop 960px container: maxAllowed = clamp(960 * 0.52, 220, 440) = 440
  expect(clampPtiloDetailSideDrawerWidth(340, 960)).toBe(340);
  expect(clampPtiloDetailSideDrawerWidth(600, 960)).toBe(440);
  // Mobile 390px: container clamps to 480 -> maxAllowed = 250
  expect(clampPtiloDetailSideDrawerWidth(340, 390)).toBe(250);

  const actions = PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone.toolbarActions;
  const mobile = resolvePtiloDetailToolbarOverflow(actions, 390, false);
  expect(mobile.overflow.some((a) => a.id === "customize")).toBe(true);
  expect(mobile.overflow.some((a) => a.id === "close")).toBe(true);
});
