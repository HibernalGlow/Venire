// Preview adapters bind values through accessors. Missing conditions, builders
// and independent return paths are opt-in, never render all branches at once.
export interface Frame {
  readonly text?: () => string;
  readonly press?: () => void;
  readonly visible?: () => boolean;
  readonly rows?: () => readonly Scope[];
}

export interface Scope {
  readonly [key: string]: Frame | undefined;
}
