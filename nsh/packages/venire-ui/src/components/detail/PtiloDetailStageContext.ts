import { context } from "nsh";

/** Layout-only signals from the mounted spatial surface. No local gesture store. */
export const DetailStageContext = context<Record<"side" | "expanded" | "artistOpen" | "compactComments" | "mediaVisible", () => boolean>>({
  side: () => false,
  expanded: () => false,
  artistOpen: () => false,
  compactComments: () => false,
  mediaVisible: () => true,
});
