import { expect, open, test } from "nsh/test";

const options = { platform: "macos", width: 760, height: 640 } as const;

// Documents confirmed Dart parity gaps in the READ-ONLY shared
// `shaft_rank_cards/PtiloShaftTrendingArtistCard.tsx` (do not modify that file
// in Group C; fixed in Group C adapter `discover/PtiloShaftRankCardsAdapter.tsx`).
test("read-only shared PtiloShaftTrendingArtistCard exhibits known Dart parity gaps", async () => {
  const app = await open("./BaselineAuditApp.tsx", options);
  // Gap 1: empty account still renders lone "@".
  expect(app.texts("id:shared-empty-account").join("")).toContain("@+109 关注");
  // Gap 2: empty name renders "" instead of "ID 42".
  expect(app.texts("id:shared-empty-name").join("")).not.toContain("ID 42");
  expect(app.texts("id:shared-empty-name").join("")).toBe("#4@no_name+85 关注");
  // Normal row renders initial letter avatar fallback instead of person icon.
  expect(app.texts("id:shared-normal").join("")).toBe("#2mmisaka@980326355+99 关注");
});
