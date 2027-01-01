import { expect, test } from "nsh/test";
import { PtiloFeedTimelineSection } from "../discover/PtiloFeedTimelineSection";
import { Tree__PtiloPawchiveAccountCardState__loginFields } from "../settings/ptilo_pawchive_account_card";
import { Tree__SyncLogin__loginFields } from "../settings/ptilo_sync_login";
import { Tree__PtiloAuthManageDialogState_build } from "../me/ptilo_me_dialogs";
import {
  Tree_showPtiloAddSettingWidgetDialog,
  Tree_showPtiloPinSettingDialog,
} from "../settings/ptilo_composable_setting_widgets";
import { Tree__PtiloLibrarySections__buildTrailingSlivers } from "../library/ptilo_library_sections";

const SWITCHER_COMPONENTS = [
  ["PtiloFeedTimelineSection", PtiloFeedTimelineSection],
  ["PawchiveAccountLoginFields", Tree__PtiloPawchiveAccountCardState__loginFields],
  ["SyncLoginFields", Tree__SyncLogin__loginFields],
  ["AuthManageDialog", Tree__PtiloAuthManageDialogState_build],
  ["PinSettingDialog", Tree_showPtiloPinSettingDialog],
  ["AddSettingWidgetDialog", Tree_showPtiloAddSettingWidgetDialog],
  ["LibraryTrailingSlivers", Tree__PtiloLibrarySections__buildTrailingSlivers],
] as const;

test("all updated switcher components are exported functions", () => {
  for (const [, fn] of SWITCHER_COMPONENTS) {
    expect(typeof fn).toBe("function");
  }
});

test("PtiloFeedTimelineSection uses connected ButtonGroup for axis, order, subGroupLayout, and collapseAfter", () => {
  const src = PtiloFeedTimelineSection.toString();
  expect(src).toContain("ButtonGroup");
  expect(src).toContain('variant: "connected"');
  expect(src).toContain("AXIS_OPTIONS");
  expect(src).toContain("ORDER_OPTIONS");
  expect(src).toContain("SUB_GROUP_LAYOUT_OPTIONS");
  expect(src).toContain("COLLAPSE_OPTIONS");
});

test("Pawchive login fields include Cookie / Password connected group", () => {
  const src = Tree__PtiloPawchiveAccountCardState__loginFields.toString();
  expect(src).toContain("ptilo_pawchive_mode_group");
  expect(src).toContain("ptilo_pawchive_mode_cookie");
  expect(src).toContain("ptilo_pawchive_mode_password");
  expect(src).toContain("onChangeCookieMode");
});

test("Sync login fields include Builtin / Host CLI connected group and clear password on switch", () => {
  const src = Tree__SyncLogin__loginFields.toString();
  expect(src).toContain("sync_github_mode_group");
  expect(src).toContain("sync_github_mode_builtin");
  expect(src).toContain("sync_github_mode_host_cli");
  expect(src).toContain("onChangeUseCli");
  expect(src).toContain('password.set("")');
});

test("Auth manage dialog includes PKCE / Token login tab connected group", () => {
  const src = Tree__PtiloAuthManageDialogState_build.toString();
  expect(src).toContain("ptilo_auth_login_tab_group");
  expect(src).toContain("ptilo_auth_login_tab_pkce");
  expect(src).toContain("ptilo_auth_login_tab_token");
  expect(src).toContain("onChangeLoginTab");
});

test("Composable setting dialogs include widget/native presentation connected groups", () => {
  expect(Tree_showPtiloPinSettingDialog.toString()).toContain(
    "ptilo_pin_setting_presentation_group",
  );
  expect(Tree_showPtiloAddSettingWidgetDialog.toString()).toContain(
    "ptilo_add_widget_presentation_group",
  );
});

test("Library trailing slivers include gallery / list view mode connected group", () => {
  const src = Tree__PtiloLibrarySections__buildTrailingSlivers.toString();
  expect(src).toContain("library-history-view-mode");
  expect(src).toContain("library-history-view-gallery");
  expect(src).toContain("library-history-view-list");
  expect(src).toContain("onViewModeChange");
});

test("all updated switcher components avoid numberOfLines and inline svg", () => {
  for (const [, fn] of SWITCHER_COMPONENTS) {
    const src = fn.toString();
    expect(src).not.toContain("numberOfLines");
    expect(src).not.toContain("<svg");
  }
});
