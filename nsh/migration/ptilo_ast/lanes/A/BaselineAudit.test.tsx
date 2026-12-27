import { expect, open, test } from "nsh/test";

const options = { platform: "macos", width: 720, height: 520 } as const;

// Red-first baseline audit against read-only `.gen.tsx` settings skeletons:
// proves which nodes are strictly implemented (PtiloMiniBadgePill) vs
// structural placeholders lacking labels, state, disabled guards, and Rust RPC.
test("read-only generated settings trees expose known unresolved gaps", async () => {
  const app = await open("./BaselineAuditApp.tsx", options);

  // Strictly generated component works out of the box (2/97 nodes in ptilo_cards_setting_controls.dart).
  expect(app.texts("id:gen-mini-badge")).toEqual(["3P"]);

  // Gap 1: Tree_PtiloExpressiveToggleChip_build hides root without Scope and emits ⟦n6⟧ placeholder.
  expect(app.texts("id:gen-toggle-chip-default")).toEqual([]);
  expect(app.texts("id:gen-toggle-chip-scoped")).toEqual(["⟦n6⟧"]);

  // Gap 2: Tree_PtiloCompactSlider_build emits ⟦n13⟧ / ⟦n16⟧ placeholders and empty VenireSlider <View />.
  expect(app.texts("id:gen-compact-slider")).toEqual(["⟦n13⟧", "⟦n16⟧"]);

  // Gap 3: Tree_PtiloFrameStyleTileGroup_build hides all 3 frame tiles by default without Scope rows.
  expect(app.texts("id:gen-frame-group")).toEqual([]);

  // Gap 4: Tree_PtiloSettingsSectionHeading_build & Tree_PtiloSegmentedSwitchTile_build emit ⟦n*⟧ placeholders.
  expect(app.texts("id:gen-section-heading")).toEqual(["⟦n38⟧"]);
  expect(app.texts("id:gen-switch-tile")).toEqual(["⟦n61⟧"]);

  // Gap 5: Tree_PtiloNetworkProxyBypassTile_build emits ⟦n6⟧/⟦n8⟧ and empty <View /> switch without Rust binding.
  expect(app.texts("id:gen-proxy-bypass")).toEqual(["⟦n6⟧", "⟦n8⟧"]);
});
