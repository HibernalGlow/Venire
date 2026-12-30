import { expect, test } from "nsh/test";
import { buildPtiloSettingsBoardDefaults } from "./pages/ptilo_settings_board";
import { PTILO_SETTINGS_SECTIONS } from "./pages/ptilo_settings_page_shared";

test("Settings home placements come from the migrated Bento engine", () => {
  const placements = buildPtiloSettingsBoardDefaults(PTILO_SETTINGS_SECTIONS);
  expect(placements.length).toBe(PTILO_SETTINGS_SECTIONS.length);
  expect(placements.find((item) => item.id === "cards")?.span.rows).toBe(4);
  expect(placements.find((item) => item.id === "theme")?.span.rows).toBe(3);
  expect(placements.find((item) => item.id === "about")?.span.rows).toBe(2);
  expect(new Set(placements.map((item) => item.id)).size).toBe(PTILO_SETTINGS_SECTIONS.length);
});
