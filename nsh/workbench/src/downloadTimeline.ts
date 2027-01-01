import { buildTimelineSections } from "./ptiloTimelineClient";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { CenterRow } from "../../packages/venire-ui/src/components/downloads/centerContract";
import type { PtiloTimelineSection } from "../../packages/venire-ui/src/components/discover/ptilo_timeline_feed";

// The native timeline engine only needs IDs and timestamps for the visible
// page. Bind its section IDs back to the same task objects and file actions.
export function downloadTimeline(
  rows: readonly CenterRow[],
  oldestFirst: boolean,
): readonly PtiloTimelineSection<CenterRow>[] {
  const byId = new Map(rows.map((row) => [row.taskId, row]));
  const sections = buildTimelineSections(
    rows.map((row) => {
      const ms =
        "lastDownloadedAt" in row ? row.lastDownloadedAt : row.updatedAt;
      // Use the offset of each download, including dates across DST changes.
      return {
        id: row.taskId,
        ingestedAtMs:
          ms > 0 ? ms - new Date(ms).getTimezoneOffset() * 60000 : null,
      };
    }),
    {
      enabled: true,
      axis: "ingestedAt",
      order: oldestFirst ? "ascending" : "descending",
      granularity: "day",
      intraSort: "preserveOrder",
    },
    Date.now(),
    0,
  );
  const result: PtiloTimelineSection<CenterRow>[] = [];
  for (const section of sections) {
    const items: CenterRow[] = [];
    for (const id of section.itemIds) {
      const row = byId.get(id);
      if (!row) return [];
      items.push(row);
      byId.delete(id);
    }
    result.push({
      key: section.bucketKey,
      label: section.isUndated
        ? tr("downloads.undated")
        : section.bucketKey.replace(/^day:/, ""),
      items,
    });
  }
  return byId.size ? [] : result;
}
