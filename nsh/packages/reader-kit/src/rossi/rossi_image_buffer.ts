// Presentation only. Rust chooses the ordered pages. Keep the actual mounted
// Image nodes until their replacements have all acknowledged decoding.
export type PageImage = { readonly index: number; readonly src: string };
export type ImageSpread = { readonly items: readonly PageImage[] };

export interface PageTurn {
  begin(delta: number): void;
  enter(): Promise<unknown> | undefined;
  reset(): void;
}

export function createImageBuffer(
  mount: (layers: readonly ImageSpread[]) => void,
  presented: () => void,
  failed: () => void,
  turn?: PageTurn,
) {
  let front: ImageSpread | undefined;
  let pending: ImageSpread | undefined;
  let generation = 0;
  let frontPosition = 0, targetPosition = 0;
  let retiring = false;
  const waiting = new Set<PageImage>();

  function discard() {
    waiting.clear();
    turn?.reset();
    if (!pending && !retiring) return;
    retiring = false;
    pending = undefined;
    mount(front ? [front] : []);
  }

  return {
    reset() {
      ++generation;
      front = pending = undefined;
      turn?.reset();
      retiring = false;
      waiting.clear();
      mount([]);
    },

    async request(indices: readonly number[], resolve: (index: number) => Promise<string>, owns: () => boolean, position = indices[0]) {
      const ticket = ++generation;
      discard();
      if (!indices.length) return;
      if (front && front.items.length === indices.length &&
          front.items.every((item, i) => item.index === indices[i])) {
        frontPosition = position;
        presented();
        return;
      }
      targetPosition = position;
      if (front) turn?.begin(position - frontPosition);
      let items: PageImage[];
      try {
        items = await Promise.all(indices.map(async index => {
          const path = await resolve(index);
          if (!path) throw Error("missing page image");
          return {index, src: path.startsWith("/") ? "file://" + path : path};
        }));
      } catch {
        if (ticket === generation && owns()) { discard(); failed(); }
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
        const ticket = generation;
        const animation = front && turn?.enter();
        front = pending;
        frontPosition = targetPosition;
        pending = undefined;
        // Commit immediately. Keep the departing nodes only for the slide,
        // and retire them synchronously if another turn interrupts it.
        if (animation) {
          retiring = true;
          const finish = () => {
            if (generation === ticket && retiring) discard();
          };
          void animation.then(finish, finish);
        } else {
          turn?.reset();
          mount([front]);
        }
        presented();
      }
    },
  };
}
