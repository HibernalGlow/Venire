import { signal } from "nsh";

// Cover the workspace from progress restoration through failure/retry and the
// final overlay cleanup. Nested readers may release their layers out of order.
const layers = signal(0);
export const readerLayerVisible = () => layers() > 0;

export function acquireReaderLayer() {
  layers.update(n => n + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    layers.update(n => n - 1);
  };
}
