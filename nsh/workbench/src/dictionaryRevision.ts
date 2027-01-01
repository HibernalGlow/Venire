import {signal} from "nsh";

// One invalidation marker for mounted inspectors, bubbles, and cached card labels.
// The native dictionary is authoritative. Only successful writes advance it.
export const dictionaryRevision = signal(0);
