import { cleanup, effect, untracked, type ViewRef } from "nsh";
import type { MasonryAnchorTracker } from "../../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";

export interface CardAnchor { key: string; inset: number }

// Track virtual rows by their current key, including when a native row is
// recycled. Only measure the first visible card at rest, never during a fling.
export function createFeedAnchor(onMount: (key:string) => void) {
  const cells = new Map<string, ViewRef>();
  let first: string | undefined;
  let body: ViewRef | undefined;
  const tracker: MasonryAnchorTracker = {
    firstVisible(key) { first = key; },
    cell(key) {
      let ref: ViewRef | undefined;
      let id = key();
      const remove = () => { if (cells.get(id) === ref) cells.delete(id); };
      const attach = () => {
        if (!ref) return;
        cells.set(id,ref);
        untracked(() => onMount(id));
      };
      effect(() => {
        const next = key();
        if (id === next) return;
        remove();
        id = next;
        attach();
      });
      cleanup(remove);
      return node => { ref = node; attach(); };
    },
  };

  async function top(key:string, relativeTo:ViewRef, visible = false) {
    const ref = cells.get(key);
    if (!ref) return;
    try {
      const [row, origin] = await Promise.all([ref.measure(), relativeTo.measure()]);
      if (!row?.bounds.size.height || !origin?.bounds.size.height || cells.get(key) !== ref) return;
      const y = row.pagePosition.y - origin.pagePosition.y;
      if (visible && (y >= origin.bounds.size.height || y + row.bounds.size.height <= 0)) return;
      return Math.round(y);
    } catch { return; } // A native host can disappear during measurement.
  }

  return {
    tracker, contentRef:(ref:ViewRef) => { body = ref; },
    capture(scroll:ViewRef) {
      const key = first;
      if (!key || key.length > 256 || !cells.has(key)) return;
      return top(key,scroll,true).then(y => y == null ? undefined : {key,inset:-y});
    },
    locate(anchor:CardAnchor) {
      if (!body || !cells.has(anchor.key)) return;
      return top(anchor.key,body).then(y => y == null ? undefined : y + anchor.inset);
    },
  };
}
