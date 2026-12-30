/**
 * 1:1 TypeScript parity port of
 * `flutter/packages/venire_source_contracts/lib/src/qjs_plugin_host.dart`.
 *
 * Pure TypeScript with zero Flutter/DOM/Node/NSH runtime dependencies.
 */

import type { ContentSourceDescriptor } from './breeze_plugin_bridge';

export class VenireQjsBundleInstallResult {
  readonly usedBytecode: boolean;
  readonly bytecodeError: string | null;

  constructor(params: { usedBytecode: boolean; bytecodeError?: string | null }) {
    this.usedBytecode = params.usedBytecode;
    this.bytecodeError = params.bytecodeError ?? null;
  }
}

export class VenireQjsRemoteFetchResponse {
  readonly status: number;
  readonly url: string;
  readonly body: Uint8Array;
  readonly headers: Readonly<Record<string, string>>;

  constructor(params: {
    status: number;
    url: string;
    body: Uint8Array;
    headers?: Record<string, string>;
  }) {
    this.status = params.status;
    this.url = params.url;
    this.body = params.body;
    this.headers = params.headers ? { ...params.headers } : {};
  }

  get ok(): boolean {
    return this.status >= 200 && this.status < 300;
  }

  header(name: string): string | null {
    const target = name.toLowerCase();
    for (const [k, v] of Object.entries(this.headers)) {
      if (k.toLowerCase() === target) return v;
    }
    return null;
  }
}

export interface VenireQjsPluginHost {
  readonly hostName: string;
  readonly isAvailable: boolean;
  ensureBundle(params: {
    runtimeName: string;
    bundleName: string;
    bundleJs: string;
    bytecode?: Uint8Array;
    forceReplace?: boolean;
  }): Promise<VenireQjsBundleInstallResult>;
  callJson(params: {
    runtimeName: string;
    sourceId: string;
    fnPath: string;
    args: Record<string, unknown>;
    extern?: Record<string, unknown>;
    siteNetworkProfile?: Record<string, unknown> | null;
    taskGroupKey?: string;
  }): Promise<Record<string, unknown>>;
  cancelTaskGroup(params: { runtimeName: string; taskGroupKey: string }): Promise<void>;
  dropRuntime(runtimeName: string): Promise<boolean>;
}

export interface VenireQjsPluginUpdateHost extends VenireQjsPluginHost {
  inspectBundleInfo(bundleJs: string): Promise<Record<string, unknown>>;
  decompressBrotli(bytes: Uint8Array | readonly number[]): Promise<Uint8Array>;
  fetchRemoteBytes(
    url: string,
    options?: {
      headers?: Record<string, string>;
      connectTimeoutMs?: number;
      receiveTimeoutMs?: number;
    },
  ): Promise<VenireQjsRemoteFetchResponse>;
}

export type VenireQjsHostListener = () => void;

export class VenireQjsPluginHostRegistry {
  static readonly instance = new VenireQjsPluginHostRegistry();

  private _host: VenireQjsPluginHost | null = null;
  private readonly _listeners: VenireQjsHostListener[] = [];

  get activeHost(): VenireQjsPluginHost | null {
    return this._host;
  }

  get isAvailable(): boolean {
    return this._host?.isAvailable ?? false;
  }

  addListener(listener: VenireQjsHostListener): void {
    if (!this._listeners.includes(listener)) this._listeners.push(listener);
  }

  removeListener(listener: VenireQjsHostListener): void {
    const idx = this._listeners.indexOf(listener);
    if (idx >= 0) this._listeners.splice(idx, 1);
  }

  private _notify(): void {
    for (const listener of [...this._listeners]) listener();
  }

  registerHost(host: VenireQjsPluginHost): void {
    if (this._host === host) return;
    this._host = host;
    this._notify();
  }

  unregisterHost(host: VenireQjsPluginHost): void {
    if (this._host !== host) return;
    this._host = null;
    this._notify();
  }
}

export interface VenireQjsSitePluginParams {
  pluginId: string;
  sourceId: string;
  runtimeName: string;
  version: string;
  bundleJs: string;
  descriptor: ContentSourceDescriptor;
  archetype?: string;
  aliases?: readonly string[];
  supportsPopular?: boolean;
  supportsAutocomplete?: boolean;
  supportsRemoteFavorite?: boolean;
  supportsRemoteFollow?: boolean;
  supportsComments?: boolean;
  supportsNotes?: boolean;
  supportsRelated?: boolean;
  manifestJson?: string | null;
  npmName?: string;
  updateUrl?: string;
  isExternalOverride?: boolean;
  overrideSourceLabel?: string | null;
  updatedAt?: Date | null;
}

export class VenireQjsSitePlugin {
  readonly pluginId: string;
  readonly sourceId: string;
  readonly runtimeName: string;
  readonly version: string;
  readonly bundleJs: string;
  readonly descriptor: ContentSourceDescriptor;
  readonly archetype: string;
  readonly aliases: readonly string[];
  readonly supportsPopular: boolean;
  readonly supportsAutocomplete: boolean;
  readonly supportsRemoteFavorite: boolean;
  readonly supportsRemoteFollow: boolean;
  readonly supportsComments: boolean;
  readonly supportsNotes: boolean;
  readonly supportsRelated: boolean;
  readonly manifestJson: string | null;
  readonly npmName: string;
  readonly updateUrl: string;
  readonly isExternalOverride: boolean;
  readonly overrideSourceLabel: string | null;
  readonly updatedAt: Date | null;

  constructor(params: VenireQjsSitePluginParams) {
    this.pluginId = params.pluginId;
    this.sourceId = params.sourceId;
    this.runtimeName = params.runtimeName;
    this.version = params.version;
    this.bundleJs = params.bundleJs;
    this.descriptor = params.descriptor;
    this.archetype = params.archetype ?? 'booru';
    this.aliases = params.aliases ? [...params.aliases] : [];
    this.supportsPopular = params.supportsPopular ?? false;
    this.supportsAutocomplete = params.supportsAutocomplete ?? false;
    this.supportsRemoteFavorite = params.supportsRemoteFavorite ?? false;
    this.supportsRemoteFollow = params.supportsRemoteFollow ?? false;
    this.supportsComments = params.supportsComments ?? false;
    this.supportsNotes = params.supportsNotes ?? false;
    this.supportsRelated = params.supportsRelated ?? false;
    this.manifestJson = params.manifestJson ?? null;
    this.npmName = params.npmName ?? '';
    this.updateUrl = params.updateUrl ?? '';
    this.isExternalOverride = params.isExternalOverride ?? false;
    this.overrideSourceLabel = params.overrideSourceLabel ?? null;
    this.updatedAt = params.updatedAt ?? null;
  }

  copyWith(patch: Partial<VenireQjsSitePluginParams>): VenireQjsSitePlugin {
    return new VenireQjsSitePlugin({
      pluginId: patch.pluginId ?? this.pluginId,
      sourceId: patch.sourceId ?? this.sourceId,
      runtimeName: patch.runtimeName ?? this.runtimeName,
      version: patch.version ?? this.version,
      bundleJs: patch.bundleJs ?? this.bundleJs,
      descriptor: patch.descriptor ?? this.descriptor,
      archetype: patch.archetype ?? this.archetype,
      aliases: patch.aliases ?? this.aliases,
      supportsPopular: patch.supportsPopular ?? this.supportsPopular,
      supportsAutocomplete: patch.supportsAutocomplete ?? this.supportsAutocomplete,
      supportsRemoteFavorite: patch.supportsRemoteFavorite ?? this.supportsRemoteFavorite,
      supportsRemoteFollow: patch.supportsRemoteFollow ?? this.supportsRemoteFollow,
      supportsComments: patch.supportsComments ?? this.supportsComments,
      supportsNotes: patch.supportsNotes ?? this.supportsNotes,
      supportsRelated: patch.supportsRelated ?? this.supportsRelated,
      manifestJson: patch.manifestJson !== undefined ? patch.manifestJson : this.manifestJson,
      npmName: patch.npmName ?? this.npmName,
      updateUrl: patch.updateUrl ?? this.updateUrl,
      isExternalOverride: patch.isExternalOverride ?? this.isExternalOverride,
      overrideSourceLabel:
        patch.overrideSourceLabel !== undefined
          ? patch.overrideSourceLabel
          : this.overrideSourceLabel,
      updatedAt: patch.updatedAt !== undefined ? patch.updatedAt : this.updatedAt,
    });
  }
}

export class VenireQjsSitePluginRegistry {
  static readonly instance = new VenireQjsSitePluginRegistry();

  private readonly _hostRegistry: VenireQjsPluginHostRegistry;
  private readonly _builtInBySourceKey = new Map<string, VenireQjsSitePlugin>();
  private readonly _overrideBySourceKey = new Map<string, VenireQjsSitePlugin>();
  private readonly _bySourceKey = new Map<string, VenireQjsSitePlugin>();
  private readonly _installedRuntimeKeys = new Set<string>();
  private readonly _installing = new Map<string, Promise<void>>();
  private readonly _runtimeGeneration = new Map<string, number>();
  private readonly _listeners: VenireQjsHostListener[] = [];

  constructor(hostRegistry?: VenireQjsPluginHostRegistry) {
    this._hostRegistry = hostRegistry ?? VenireQjsPluginHostRegistry.instance;
  }

  static normalizeSourceKey(raw: string): string {
    let s = raw.trim().toLowerCase();
    if (s.startsWith('booru.')) s = s.slice('booru.'.length);
    if (s.startsWith('prisma.')) s = s.slice('prisma.'.length);
    if (s === 'pawarchive') return 'pawchive';
    return s;
  }

  addListener(listener: VenireQjsHostListener): void {
    if (!this._listeners.includes(listener)) this._listeners.push(listener);
  }

  removeListener(listener: VenireQjsHostListener): void {
    const idx = this._listeners.indexOf(listener);
    if (idx >= 0) this._listeners.splice(idx, 1);
  }

  private _notify(): void {
    for (const listener of [...this._listeners]) listener();
  }

  private _keysForPlugin(
    plugin: VenireQjsSitePlugin,
    fallbackBuiltIn?: VenireQjsSitePlugin,
  ): Set<string> {
    const keys = new Set<string>([VenireQjsSitePluginRegistry.normalizeSourceKey(plugin.sourceId)]);
    for (const alias of plugin.aliases) {
      const k = VenireQjsSitePluginRegistry.normalizeSourceKey(alias);
      if (k.length > 0) keys.add(k);
    }
    if (fallbackBuiltIn) {
      keys.add(VenireQjsSitePluginRegistry.normalizeSourceKey(fallbackBuiltIn.sourceId));
      for (const alias of fallbackBuiltIn.aliases) {
        const k = VenireQjsSitePluginRegistry.normalizeSourceKey(alias);
        if (k.length > 0) keys.add(k);
      }
    }
    keys.delete('');
    return keys;
  }

  private _invalidateRuntime(runtimeName: string): void {
    this._runtimeGeneration.set(runtimeName, (this._runtimeGeneration.get(runtimeName) ?? 0) + 1);
    const marker = `::${runtimeName}::`;
    for (const key of [...this._installedRuntimeKeys]) {
      if (key.includes(marker)) this._installedRuntimeKeys.delete(key);
    }
  }

  register(plugin: VenireQjsSitePlugin): void {
    const keys = this._keysForPlugin(plugin);
    for (const key of keys) {
      this._builtInBySourceKey.set(key, plugin);
      if (!this._overrideBySourceKey.has(key)) this._bySourceKey.set(key, plugin);
    }
    let hasAnyOverride = false;
    for (const key of keys) {
      if (this._overrideBySourceKey.has(key)) {
        hasAnyOverride = true;
        break;
      }
    }
    if (!hasAnyOverride) {
      const marker = `::${plugin.runtimeName}::`;
      for (const key of [...this._installedRuntimeKeys]) {
        if (key.includes(marker)) this._installedRuntimeKeys.delete(key);
      }
    }
  }

  registerAll(plugins: Iterable<VenireQjsSitePlugin>): void {
    for (const p of plugins) this.register(p);
  }

  applyOverride(plugin: VenireQjsSitePlugin): void {
    const primaryKey = VenireQjsSitePluginRegistry.normalizeSourceKey(plugin.sourceId);
    const builtIn = this._builtInBySourceKey.get(primaryKey);
    const effective = plugin.isExternalOverride
      ? plugin
      : plugin.copyWith({ isExternalOverride: true });
    const keys = this._keysForPlugin(effective, builtIn);
    for (const key of keys) {
      this._overrideBySourceKey.set(key, effective);
      this._bySourceKey.set(key, effective);
    }
    this._invalidateRuntime(effective.runtimeName);
    if (builtIn && builtIn.runtimeName !== effective.runtimeName) {
      this._invalidateRuntime(builtIn.runtimeName);
    }
    this._notify();
  }

  async applyOverrideAndReload(plugin: VenireQjsSitePlugin): Promise<void> {
    this.applyOverride(plugin);
    const active = this.bySourceId(plugin.sourceId);
    if (!active) return;
    const host = this._hostRegistry.activeHost;
    if (!host || !host.isAvailable) return;
    await this.ensureLoaded(active, { forceReplace: true });
  }

  removeOverride(sourceId: string): boolean {
    const key = VenireQjsSitePluginRegistry.normalizeSourceKey(sourceId);
    const existing = this._overrideBySourceKey.get(key);
    if (!existing) return false;
    const builtIn = this._builtInBySourceKey.get(key);
    const keys = this._keysForPlugin(existing, builtIn);
    for (const k of keys) {
      this._overrideBySourceKey.delete(k);
      const bi = this._builtInBySourceKey.get(k);
      if (bi) this._bySourceKey.set(k, bi);
      else this._bySourceKey.delete(k);
    }
    this._invalidateRuntime(existing.runtimeName);
    if (builtIn && builtIn.runtimeName !== existing.runtimeName) {
      this._invalidateRuntime(builtIn.runtimeName);
    }
    this._notify();
    return true;
  }

  async removeOverrideAndReload(sourceId: string): Promise<boolean> {
    const existing = this.overrideBySourceId(sourceId);
    const removed = this.removeOverride(sourceId);
    if (!removed || !existing) return false;
    const host = this._hostRegistry.activeHost;
    if (host && host.isAvailable) {
      try {
        await host.dropRuntime(existing.runtimeName);
      } catch {
        // 运行时尚未初始化或释放失败时不阻断回退流程。
      }
    }
    return true;
  }

  bySourceId(sourceId: string): VenireQjsSitePlugin | null {
    return this._bySourceKey.get(VenireQjsSitePluginRegistry.normalizeSourceKey(sourceId)) ?? null;
  }

  builtInBySourceId(sourceId: string): VenireQjsSitePlugin | null {
    return (
      this._builtInBySourceKey.get(VenireQjsSitePluginRegistry.normalizeSourceKey(sourceId)) ?? null
    );
  }

  overrideBySourceId(sourceId: string): VenireQjsSitePlugin | null {
    return (
      this._overrideBySourceKey.get(VenireQjsSitePluginRegistry.normalizeSourceKey(sourceId)) ??
      null
    );
  }

  hasOverride(sourceId: string): boolean {
    return this.overrideBySourceId(sourceId) !== null;
  }

  hasPluginForSource(sourceId: string): boolean {
    return this.bySourceId(sourceId) !== null;
  }

  get all(): VenireQjsSitePlugin[] {
    const seen = new Set<string>();
    const out: VenireQjsSitePlugin[] = [];
    for (const p of this._bySourceKey.values()) {
      const k = `${p.pluginId}::${p.sourceId}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push(p);
      }
    }
    return out;
  }

  get overrides(): VenireQjsSitePlugin[] {
    const seen = new Set<string>();
    const out: VenireQjsSitePlugin[] = [];
    for (const p of this._overrideBySourceKey.values()) {
      const k = `${p.pluginId}::${p.sourceId}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push(p);
      }
    }
    return out;
  }

  clear(): void {
    this._builtInBySourceKey.clear();
    this._overrideBySourceKey.clear();
    this._bySourceKey.clear();
    this._installedRuntimeKeys.clear();
    this._installing.clear();
    this._runtimeGeneration.clear();
    this._notify();
  }

  get hasAvailableHost(): boolean {
    return this._hostRegistry.isAvailable;
  }

  get activeHost(): VenireQjsPluginHost | null {
    return this._hostRegistry.activeHost;
  }

  async ensureLoaded(
    plugin: VenireQjsSitePlugin,
    options?: { forceReplace?: boolean },
  ): Promise<VenireQjsPluginHost | null> {
    const forceReplace = options?.forceReplace ?? false;
    const host = this._hostRegistry.activeHost;
    if (!host || !host.isAvailable) return null;
    const gen = this._runtimeGeneration.get(plugin.runtimeName) ?? 0;
    const installKey = `${host.hostName}::${plugin.runtimeName}::${plugin.version}::g${gen}`;
    if (!forceReplace && this._installedRuntimeKeys.has(installKey)) return host;

    const inflight = this._installing.get(installKey);
    if (!forceReplace && inflight) {
      await inflight;
      return host;
    }

    const shouldForce = forceReplace || gen > 0;
    const bundleName =
      gen === 0
        ? `${plugin.pluginId}@${plugin.version}`
        : `${plugin.pluginId}@${plugin.version}#g${gen}`;
    const future = (async () => {
      await host.ensureBundle({
        runtimeName: plugin.runtimeName,
        bundleName,
        bundleJs: plugin.bundleJs,
        forceReplace: shouldForce,
      });
      this._installedRuntimeKeys.add(installKey);
    })();
    this._installing.set(installKey, future);
    try {
      await future;
      return host;
    } finally {
      this._installing.delete(installKey);
    }
  }

  async invokeSite(params: {
    sourceId: string;
    fnPath: string;
    args: Record<string, unknown>;
    extern?: Record<string, unknown>;
    siteNetworkProfile?: Record<string, unknown> | null;
    taskGroupKey?: string;
  }): Promise<Record<string, unknown> | null> {
    const plugin = this.bySourceId(params.sourceId);
    if (!plugin) return null;
    const host = await this.ensureLoaded(plugin);
    if (!host) return null;
    return host.callJson({
      runtimeName: plugin.runtimeName,
      sourceId: plugin.sourceId,
      fnPath: params.fnPath,
      args: params.args,
      extern: params.extern ?? {},
      siteNetworkProfile: params.siteNetworkProfile ?? null,
      taskGroupKey: params.taskGroupKey ?? '',
    });
  }
}
