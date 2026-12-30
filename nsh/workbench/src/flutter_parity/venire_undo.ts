/**
 * 1:1 TypeScript port of `flutter/packages/venire_undo/lib/venire_undo.dart`.
 *
 * Preserves the original public contract (`VenireUndo`, `VenireEditHistory`,
 * `VenireDelegatedUndo`) with full undo/redo stacks, capacity limit, optional
 * coalescing/merge, change subscriptions, and async delegated undo guards.
 */

export interface VenireUndo {
  readonly canUndo: boolean;
  undo(): void | Promise<void>;
}

export interface VenireEditEntry<T> {
  readonly before: T;
  readonly after: T;
  readonly mergeKey?: string;
}

export interface VenireEditHistoryOptions<T> {
  /** Maximum number of undoable entries retained. Must be > 0. Defaults to 50. */
  capacity?: number;
  /** Custom equality check used to ignore no-op edits. Defaults to `Object.is`. */
  equals?: (a: T, b: T) => boolean;
  /** Optional predicate to coalesce an incoming edit onto the previous entry. */
  shouldMerge?: (prev: VenireEditEntry<T>, next: VenireEditEntry<T>) => boolean;
}

export interface VenireDelegatedUndoOptions {
  available: () => boolean;
  perform: () => void | Promise<void>;
}

type VoidListener = () => void;

/**
 * For synchronous edits. Supply immutable values and the workspace's normal
 * update callback. Undo/redo reuse the same callback without recording another edit.
 */
export class VenireEditHistory<T> implements VenireUndo {
  public readonly capacity: number;

  private readonly _apply: (value: T) => void;
  private readonly _equals: (a: T, b: T) => boolean;
  private readonly _shouldMerge?: (
    prev: VenireEditEntry<T>,
    next: VenireEditEntry<T>,
  ) => boolean;
  private readonly _undoStack: VenireEditEntry<T>[] = [];
  private readonly _redoStack: VenireEditEntry<T>[] = [];
  private readonly _listeners = new Set<VoidListener>();

  constructor(
    apply: (value: T) => void,
    options: VenireEditHistoryOptions<T> = {},
  ) {
    const capacity = options.capacity ?? 50;
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new RangeError('capacity must be a positive integer');
    }
    this._apply = apply;
    this.capacity = capacity;
    this._equals = options.equals ?? Object.is;
    this._shouldMerge = options.shouldMerge;
  }

  public get length(): number {
    return this._undoStack.length;
  }

  public get redoLength(): number {
    return this._redoStack.length;
  }

  public get canUndo(): boolean {
    return this._undoStack.length > 0;
  }

  public get canRedo(): boolean {
    return this._redoStack.length > 0;
  }

  public apply(before: T, after: T, mergeKey?: string): void {
    if (this._equals(before, after)) return;

    const entry: VenireEditEntry<T> =
      mergeKey === undefined ? { before, after } : { before, after, mergeKey };

    const lastIndex = this._undoStack.length - 1;
    const prev = lastIndex >= 0 ? this._undoStack[lastIndex] : undefined;
    const canMerge =
      prev !== undefined &&
      (this._shouldMerge
        ? this._shouldMerge(prev, entry)
        : mergeKey !== undefined && prev.mergeKey === mergeKey);

    if (canMerge && prev !== undefined) {
      if (this._equals(prev.before, after)) {
        this._undoStack.pop();
      } else {
        this._undoStack[lastIndex] = {
          before: prev.before,
          after,
          ...(mergeKey !== undefined ? { mergeKey } : {}),
        };
      }
    } else {
      this._undoStack.push(entry);
      if (this._undoStack.length > this.capacity) {
        this._undoStack.shift();
      }
    }

    this._redoStack.length = 0;
    this._notify();
  }

  public undo(): void {
    if (!this.canUndo) return;
    const entry = this._undoStack.pop()!;
    this._redoStack.push(entry);
    this._apply(entry.before);
    this._notify();
  }

  public redo(): void {
    if (!this.canRedo) return;
    const entry = this._redoStack.pop()!;
    this._undoStack.push(entry);
    this._apply(entry.after);
    this._notify();
  }

  public clear(): void {
    if (this._undoStack.length === 0 && this._redoStack.length === 0) return;
    this._undoStack.length = 0;
    this._redoStack.length = 0;
    this._notify();
  }

  public subscribe(listener: VoidListener): () => void {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  private _notify(): void {
    for (const listener of this._listeners) {
      listener();
    }
  }
}

/**
 * For persistent histories. The owner decides when to consume an entry and
 * how to recover after a failed write. Never mirror its stack in the UI.
 */
export class VenireDelegatedUndo implements VenireUndo {
  private readonly _available: () => boolean;
  private readonly _perform: () => void | Promise<void>;
  private readonly _listeners = new Set<VoidListener>();
  private _running = false;

  constructor(options: VenireDelegatedUndoOptions) {
    this._available = options.available;
    this._perform = options.perform;
  }

  public get isRunning(): boolean {
    return this._running;
  }

  public get canUndo(): boolean {
    return !this._running && this._available();
  }

  public async undo(): Promise<void> {
    if (!this.canUndo) return;
    this._running = true;
    this._notify();
    try {
      await this._perform();
    } finally {
      this._running = false;
      this._notify();
    }
  }

  public subscribe(listener: VoidListener): () => void {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  private _notify(): void {
    for (const listener of this._listeners) {
      listener();
    }
  }
}
