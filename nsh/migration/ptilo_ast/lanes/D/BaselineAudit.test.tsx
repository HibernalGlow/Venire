import { expect, open, test } from "nsh/test";

const desktop = { platform: "macos", width: 900, height: 420 } as const;

// Post-fix verification against BaselineAuditApp: confirms all 3 pre-fix
// PtiloSearchBar Dart parity gaps are resolved.
test("post-fix PtiloSearchBar closes all pre-fix baseline audit gaps", async () => {
  const app = await open("./BaselineAuditApp.tsx", desktop);

  // Fix 1: searchType === "illustId" hides tag chips (supportsTagChips === false).
  expect(app.shows("星空")).toBe(false);

  // Fix 2: isLoading === true disables submit (NSH rejects press with ERR_NSH_TEST_DISABLED).
  await expect(app.press("id:ptilo_search_submit_btn")).rejects.toMatchObject({
    code: "ERR_NSH_TEST_DISABLED",
  });
  expect(app.texts("id:audit-submit-count")).toEqual(["0"]);

  // Fix 3: real <Input testID="ptilo_search_input"> is mounted and wired.
  expect(app.value("id:ptilo_search_input")).toBe("123456");
});
