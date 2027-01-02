import QuickReviewHarnessDefault, { QuickReviewHarness } from "./QuickReviewHarness";

export function QuickReviewMobileParity() {
  return <QuickReviewHarness isCompact={true} />;
}

export function QuickReviewStackParity() {
  return <QuickReviewHarness isCompact={false} initialPresentation="stack" />;
}

export function QuickReviewDialCustomizerParity() {
  return <QuickReviewHarness isCompact={false} showDialCustomizerOnly={true} />;
}

export default QuickReviewHarnessDefault;
