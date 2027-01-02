import { QuickReviewHarness } from "./QuickReviewHarness";

export default function QuickReviewMobile(): ReturnType<typeof QuickReviewHarness> {
  return <QuickReviewHarness isCompact={true} />;
}
