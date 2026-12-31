// Presentation only. Rust chooses the ordered pages. Keep the actual mounted
// Image nodes until their replacements have all acknowledged decoding.
export type PageImage = { readonly index: number; readonly src: string };
export type ImageSpread = { readonly items: readonly PageImage[] };

export function createImageBuffer(
  mount: (layers: readonly ImageSpread[]) => void,
  presented: () => void,
  failed: () => void,
) {
  let front: ImageSpread | undefined;
  let pending: ImageSpread | undefined;
  let generation = 0;
  const waiting = new Set<PageImage>();

  function discard() {
    waiting.clear();
    if (!pending) return;
    pending = undefined;
    mount(front ? [front] : []);
  }

  return {
    reset() {
      ++generation;
      front = pending = undefined;
      waiting.clear();
      mount([]);
    },

    async request(indices: readonly number[], resolve: (index: number) => Promise<string>, owns: () => boolean) {
      const ticket = ++generation;
      discard();
      if (!indices.length) return;
      if (front && front.items.length === indices.length &&
          front.items.every((item, i) => item.index === indices[i])) {
        presented();
        return;
      }
      let items: PageImage[];
      try {
        items = await Promise.all(indices.map(async index => {
          const path = await resolve(index);
          if (!path) throw Error("missing page image");
          return {index, src: path.startsWith("/") ? "file://" + path : path};
        }));
      } catch {
        if (ticket === generation && owns()) failed();
        return;
      }
      if (ticket !== generation || !owns()) return;
      pending = {items};
      for (const item of items) waiting.add(item);
      mount(front ? [front, pending] : [pending]);
    },

    // Object identity also rejects late callbacks for a second visit to the
    // same page. Promotion keeps the layer key, so it cannot restart a load.
    settled(item: PageImage, ok: boolean) {
      if (!pending || !waiting.delete(item)) return;
      if (!ok) {
        discard();
        failed();
      } else if (!waiting.size) {
        front = pending;
        pending = undefined;
        mount([front]);
        presented();
      }
    },
  };
}
