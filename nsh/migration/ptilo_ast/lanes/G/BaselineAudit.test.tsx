import { expect, open, test } from "nsh/test";

const options = { platform: "macos", width: 760, height: 640 } as const;

// Documents confirmed AST baseline gaps in unmodified .gen.tsx trees for Group G
// (downloads, quick_review, web_media, gesture) prior to adapter migration.
test("unmodified Group G .gen.tsx trees exhibit documented AST placeholder and visibility gaps", async () => {
  const app = await open("./BaselineAuditApp.tsx", options);

  // Gap 1: PtiloDownloadThumbnail .gen.tsx hides both local Image and network fallback (no placeholder/image/size logic).
  expect(app.texts("id:gen-thumbnail").length).toBe(0);

  // Gap 2: PtiloSaveWhileReadingSettingsSection .gen.tsx emits raw placeholder tokens and renders 0 site chips.
  const swrText = app.texts("id:gen-save-while-reading").join("");
  expect(swrText).toContain("⟦n1⟧");
  expect(swrText).toContain("⟦n3⟧");

  // Gap 3: PtiloDownloadCompactStatsBar metricPill .gen.tsx hides container/button by default without scope.
  expect(app.texts("id:gen-stats-pill").length).toBe(0);

  // Gap 4: _BrowserUnavailableState .gen.tsx renders unresolved placeholder text tokens.
  const browserText = app.texts("id:gen-browser-unavailable").join("");
  expect(browserText).toContain("⟦n10⟧");
  expect(browserText).toContain("⟦n12⟧");

  // Gap 5: showPtiloWebMediaRejectionDialog .gen.tsx is guarded hidden by default without rejection logic.
  expect(app.texts("id:gen-web-media-rejection").length).toBe(0);

  // Gap 6: PtiloGestureCommandLayer .gen.tsx renders an empty View with no child or dispatch host.
  expect(app.texts("id:gen-gesture-layer").length).toBe(0);

  // Gap 7: _QuickReviewExpressiveHeader .gen.tsx is guarded hidden with no progress bar or count badge.
  expect(app.texts("id:gen-quick-review-header").length).toBe(0);
});
