import { context } from "nsh";

/** Layout-only signals from the mounted spatial surface. No local gesture store. */
export const DetailStageContext = context<{commentLimit: () => number; moduleFrame: () => number} & Record<"side" | "expanded" | "artistOpen" | "compactComments" | "mediaVisible", () => boolean>>({
  commentLimit: () => 200,
  moduleFrame: () => 100,
  side: () => false,
  expanded: () => false,
  artistOpen: () => false,
  compactComments: () => false,
  mediaVisible: () => true,
});
