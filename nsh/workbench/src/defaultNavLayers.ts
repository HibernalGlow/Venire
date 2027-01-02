/**
 * Pure TypeScript deterministic navigation shape-pair resolver for non-Ptilo
 * workspaces (Rossi, X, Telegram). Zero DOM, zero `nsh`, zero reactive signals.
 */

import type { VenireNavigationLayersSpec } from "../../packages/venire-ui/src/components/sidebar/VenireNavigationMark";

const DEFAULT_LAYER_SHAPES = [
  "clover4Leaf",
  "cookie6Sided",
  "softBurst",
  "gem",
  "flower",
  "sunny",
  "clamShell",
  "puffy",
] as const;

function stableSeed(id: string): number {
  let hash = 17;
  for (let i = 0; i < id.length; i++) {
    hash = (Math.imul(hash, 31) + id.charCodeAt(i)) & 0x7fffffff;
  }
  return hash;
}

/** Deterministic non-empty shape pair mirroring `VenireNavigationLayers.forId(id)`. */
export function defaultNavLayersForId(id: string, seed = 0): VenireNavigationLayersSpec {
  const h = stableSeed(id) + seed;
  const backIdx = Math.abs(h) % DEFAULT_LAYER_SHAPES.length;
  const step = 1 + (Math.abs(Math.imul(h, 2654435761)) % (DEFAULT_LAYER_SHAPES.length - 1));
  const frontIdx = (backIdx + step) % DEFAULT_LAYER_SHAPES.length;
  return {
    back: DEFAULT_LAYER_SHAPES[backIdx],
    front: DEFAULT_LAYER_SHAPES[frontIdx],
    overlap: false,
    randomOnSelect: false,
  };
}
