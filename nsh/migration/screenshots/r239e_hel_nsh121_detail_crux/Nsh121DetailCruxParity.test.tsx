import { expect, open, test } from "nsh/test";
import {
  flutterZones,
  readPlacement,
  type DetailPosition,
} from "../../../packages/venire-ui/src/components/detail/detail_zone";

test("NSH-121 readPlacement normalizes all 7 positions and clamps width", () => {
  const cases: Array<[DetailPosition, Parameters<typeof readPlacement>[0]]> = [
    ["dockedLeft", { presentationStyle: "sidePanel", sidebarSide: "left", sidebarPinned: true, sidebarWidth: 100 }],
    ["dockedRight", { presentationStyle: "sidePanel", sidebarSide: "right", sidebarPinned: true, sidebarWidth: 1200 }],
    ["floatingLeft", { presentationStyle: "sidePanel", sidebarSide: "left", sidebarPinned: false, freeFloating: false }],
    ["floatingRight", { presentationStyle: "sidePanel", sidebarSide: "right", sidebarPinned: false, freeFloating: false }],
    ["floatingCenter", { presentationStyle: "floatingCenter" }],
    ["domeSheet", { presentationStyle: "domeSheet" }],
    ["fullFloating", { presentationStyle: "sidePanel", sidebarPinned: false, freeFloating: true }],
  ];
  for (const [expected, raw] of cases) {
    expect(readPlacement(raw).position).toBe(expected);
  }
  expect(readPlacement(cases[0][1]).sidebarWidth).toBe(280);
  expect(readPlacement(cases[1][1]).sidebarWidth).toBe(820);
});

test("NSH-121 flutterZones maps toolbar visibility and overflow placement", () => {
  const mapped = flutterZones({
    globalZone: {
      tabsMode: "inline",
      tabsStyle: "standard",
      tabsMaxWidth: 176,
      moduleOrder: ["identity", "tags"],
      hiddenModules: [],
      toolbarActions: [
        { id: "pin", visible: true, overflowOnly: false, shaped: true },
        { id: "bubble", visible: true, overflowOnly: true, shaped: false },
        { id: "close", visible: false, overflowOnly: false, shaped: false },
      ],
    },
    contextOverrides: {},
  } as any);
  expect(mapped.default.toolbarActions.map((a: any) => a.placement)).toEqual([
    "visible",
    "overflow",
    "hidden",
  ]);
  expect(mapped.default.toolbarActions[0].shaped).toBe(true);
});

test("NSH-121 DetailPositionMenu desktop & mobile screenshot harness", async () => {
  const desktop = await open("./Nsh121DetailCruxParity.tsx", {
    platform: "macos",
    width: 960,
    height: 604,
  });
  expect(desktop.texts().some((t) => t.includes("dockedRight"))).toBe(true);
  await desktop.screenshot("nsh/r239e_desktop_dockedRight_dark.png");
  await desktop.press("id:detail-position-floatingCenter");
  await desktop.screenshot("nsh/r239e_desktop_floatingCenter_dark.png");

  const mobile = await open("./Nsh121DetailCruxParity.tsx", {
    platform: "macos",
    width: 292,
    height: 604,
  });
  await mobile.screenshot("nsh/r239e_mobile_dockedRight_dark.png");
});
