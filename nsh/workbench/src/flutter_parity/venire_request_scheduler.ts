/**
 * 1:1 TypeScript port of
 * `flutter/packages/venire_request_scheduler/lib/venire_request_scheduler.dart`.
 *
 * Exports:
 * - `VenireRequestPriority`
 * - `VenireRequestCancelled`
 * - `VenireRequestScope`
 * - `VenireRequestScheduler`
 * - `VenireRequestGroup`
 */

/** Increasing demand, from retained views to the user's current request. */
export enum VenireRequestPriority {
  background = 0,
  normal = 1,
  high = 2,
  focused = 3,
}

const ALL_PRIORITIES: readonly VenireRequestPriority[] = [
  VenireRequestPriority.background,
  VenireRequestPriority.normal,
  VenireRequestPriority.high,
  VenireRequestPriority.focused,
];

/** Only returned when a request loses its last consumer before dispatch. */
export class VenireRequestCancelled extends Error {
  constructor(message = 'VenireRequestCancelled') {
    super(message);
    this.name = 'VenireRequestCancelled';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export interface VenireRequestSchedulerOptions {
  maxConcurrent?: number;
  reserved?: number;
  secondaryDuringFocus?: number;
}

export interface VenireRequestRunOptions {
  priority?: VenireRequestPriority;
  scope?: VenireRequestScope | null;
}

export interface VenireRequestGroupOptions {
  scheduler?: VenireRequestScheduler;
}

/**
 * One view's interest in any number of requests. Lower `ceiling` when the
 * view loses focus, restore it on return, and `dispose()` it on permanent exit.
 */
export class VenireRequestScope {
  /** @internal */
  public readonly _jobs = new Set<Job<unknown>>();
  private _ceiling: VenireRequestPriority;
  private _disposed = false;

  constructor(ceiling: VenireRequestPriority = VenireRequestPriority.focused) {
    this._ceiling = ceiling;
  }

  public get isDisposed(): boolean {
    return this._disposed;
  }

  public get ceiling(): VenireRequestPriority {
    return this._ceiling;
  }

  public set ceiling(value: VenireRequestPriority) {
    if (this._disposed || value === this._ceiling) return;
    this._ceiling = value;
    this._refresh();
  }

  public dispose(): void {
    if (this._disposed) return;
    this._disposed = true;
    this._refresh();
    this._jobs.clear();
  }

  private _refresh(): void {
    const schedulers = new Set<VenireRequestScheduler>();
    for (const job of Array.from(this._jobs)) {
      if (this._disposed) {
        job.consumers.delete(this);
      }
      job.reprioritize();
      schedulers.add(job.scheduler);
    }
    for (const scheduler of schedulers) {
      scheduler._drain();
    }
  }
}

/**
 * Admission control for leaf operations. Do not await another job in the same
 * scheduler from inside an admitted operation. Transport owns its timeouts.
 */
export class VenireRequestScheduler {
  /** Shared by all participating modules in the current JS runtime. */
  public static readonly shared = new VenireRequestScheduler();

  public readonly maxConcurrent: number;
  public readonly reserved: number;
  public readonly secondaryDuringFocus: number;

  /** @internal */
  public readonly _queues = new Map<VenireRequestPriority, Set<Job<unknown>>>(
    ALL_PRIORITIES.map((priority) => [priority, new Set<Job<unknown>>()]),
  );
  /** @internal */
  public readonly _active = new Set<Job<unknown>>();
  /** @internal */
  public _sequence = 0;
  private _bypasses = 0;
  private _draining = false;

  constructor(options: VenireRequestSchedulerOptions = {}) {
    const maxConcurrent = options.maxConcurrent ?? 16;
    const reserved = options.reserved ?? 2;
    const secondaryDuringFocus = options.secondaryDuringFocus ?? 4;

    if (
      maxConcurrent < 1 ||
      reserved < 0 ||
      reserved >= maxConcurrent ||
      secondaryDuringFocus < 1 ||
      secondaryDuringFocus > maxConcurrent - reserved
    ) {
      throw new RangeError('Invalid concurrency limits');
    }

    this.maxConcurrent = maxConcurrent;
    this.reserved = reserved;
    this.secondaryDuringFocus = secondaryDuringFocus;
  }

  public get activeCount(): number {
    return this._active.size;
  }

  public get queuedCount(): number {
    let total = 0;
    for (const queue of this._queues.values()) {
      total += queue.size;
    }
    return total;
  }

  public run<T>(
    load: () => Promise<T>,
    options: VenireRequestRunOptions = {},
  ): Promise<T> {
    const priority = options.priority ?? VenireRequestPriority.normal;
    const scope = options.scope ?? null;
    return new Job<T>(this, load).attach(priority, scope);
  }

  /** @internal */
  public _drain(): void {
    if (this._draining) return;
    this._draining = true;
    try {
      while (this._active.size < this.maxConcurrent) {
        const next = this._next();
        if (next === null) break;
        if (next.priority !== null) {
          this._queues.get(next.priority)?.delete(next);
        }
        this._active.add(next);
        void next.start();
      }
    } finally {
      this._draining = false;
    }
  }

  private _next(): Job<unknown> | null {
    const focus = VenireRequestPriority.focused;
    const urgent = this._queues.get(focus)!;
    if (urgent.size > 0) {
      return urgent.values().next().value ?? null;
    }

    let focused = 0;
    for (const job of this._active) {
      if (job.priority === focus) focused++;
    }
    const limit =
      focused === 0
        ? this.maxConcurrent - this.reserved
        : this.secondaryDuringFocus;
    if (this._active.size - focused >= limit) return null;

    // FIFO within each class. Every fifth contested secondary slot goes to
    // the oldest head, so a stream of adjacent pages cannot starve thumbnails.
    let oldest: Job<unknown> | null = null;
    let highest: Job<unknown> | null = null;
    for (const priority of ALL_PRIORITIES) {
      const queue = this._queues.get(priority)!;
      if (queue.size === 0) continue;
      const head = queue.values().next().value!;
      highest = head;
      if (oldest === null || head.sequence < oldest.sequence) {
        oldest = head;
      }
    }
    if (highest === oldest || this._bypasses >= 4) {
      this._bypasses = 0;
      return oldest;
    }
    this._bypasses++;
    return highest;
  }
}

/**
 * A typed, caller-owned namespace for coalescing equivalent reads. Include
 * account, source and request headers in `K` where they affect the result.
 * Completed results are never cached by the scheduler.
 */
export class VenireRequestGroup<K, T> {
  public readonly scheduler: VenireRequestScheduler;
  private readonly _pending = new Map<K, Job<T>>();

  constructor(options: VenireRequestGroupOptions = {}) {
    this.scheduler = options.scheduler ?? VenireRequestScheduler.shared;
  }

  public run(
    key: K,
    load: () => Promise<T>,
    options: VenireRequestRunOptions = {},
  ): Promise<T> {
    const priority = options.priority ?? VenireRequestPriority.normal;
    const scope = options.scope ?? null;
    if (scope?.isDisposed === true) {
      return Promise.reject(new VenireRequestCancelled());
    }
    let job = this._pending.get(key);
    if (!job) {
      const created = new Job<T>(this.scheduler, load);
      created.onDone = () => {
        if (this._pending.get(key) === created) {
          this._pending.delete(key);
        }
      };
      this._pending.set(key, created);
      job = created;
    }
    return job.attach(priority, scope);
  }

  /** Whether an equivalent read is still queued or running. */
  public isPending(key: K): boolean {
    return this._pending.has(key);
  }

  /** Detach invalidated reads. Existing callers still get their result. */
  public forget(key: K): void {
    this._pending.delete(key);
  }

  public clear(): void {
    this._pending.clear();
  }
}

class Job<T> {
  public readonly scheduler: VenireRequestScheduler;
  public readonly load: () => Promise<T>;
  public readonly consumers = new Map<
    VenireRequestScope | null,
    VenireRequestPriority
  >();
  public onDone?: () => void;
  public priority: VenireRequestPriority | null = null;
  public sequence = 0;

  private readonly _promise: Promise<T>;
  private _resolve!: (value: T | PromiseLike<T>) => void;
  private _reject!: (reason?: unknown) => void;
  private _settled = false;

  constructor(scheduler: VenireRequestScheduler, load: () => Promise<T>) {
    this.scheduler = scheduler;
    this.load = load;
    this._promise = new Promise<T>((resolve, reject) => {
      this._resolve = resolve;
      this._reject = reject;
    });
  }

  public attach(
    demand: VenireRequestPriority,
    scope: VenireRequestScope | null,
  ): Promise<T> {
    if (scope?.isDisposed === true) {
      return Promise.reject(new VenireRequestCancelled());
    }
    scope?._jobs.add(this as Job<unknown>);
    const previous = this.consumers.get(scope);
    if (previous === undefined || previous < demand) {
      this.consumers.set(scope, demand);
    }
    this.reprioritize();
    this.scheduler._drain();
    return this._promise;
  }

  public reprioritize(): void {
    let next = VenireRequestPriority.background;
    for (const [scope, demand] of this.consumers) {
      const cap = scope?.ceiling ?? demand;
      const effective = cap < demand ? cap : demand;
      if (effective > next) next = effective;
    }
    if (this.scheduler._active.has(this as Job<unknown>)) {
      this.priority = next;
      return;
    }
    if (this.consumers.size > 0 && this.priority === next) return;
    if (this.priority !== null) {
      this.scheduler._queues.get(this.priority)?.delete(this as Job<unknown>);
    }
    if (this.consumers.size === 0) {
      this.onDone?.();
      this._rejectOnce(new VenireRequestCancelled());
      return;
    }
    this.priority = next;
    this.sequence = this.scheduler._sequence++;
    this.scheduler._queues.get(next)!.add(this as Job<unknown>);
  }

  public async start(): Promise<void> {
    try {
      this._resolveOnce(await this.load());
    } catch (error) {
      this._rejectOnce(error);
    } finally {
      for (const scope of this.consumers.keys()) {
        scope?._jobs.delete(this as Job<unknown>);
      }
      this.consumers.clear();
      this.onDone?.();
      this.scheduler._active.delete(this as Job<unknown>);
      this.scheduler._drain();
    }
  }

  private _resolveOnce(value: T): void {
    if (this._settled) return;
    this._settled = true;
    this._resolve(value);
  }

  private _rejectOnce(reason: unknown): void {
    if (this._settled) return;
    this._settled = true;
    this._reject(reason);
  }
}
