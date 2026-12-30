/**
 * 1:1 TypeScript entry point for Venire browser extension models, storage, Freya
 * backend, and lifecycle manager (`extension_models.dart`, `extension_storage.dart`,
 * `freya_extension_storage_backend.dart`, `extension_manager_service.dart`).
 */

import {
  basenameOf,
  createMemoryExtensionFsAdapter,
  dirnameOf,
  isSafeWebUri,
  isValidVenireExtensionId,
  joinPlatform,
  parseVenireExtensionMatchPattern,
  parseWebUriString,
  resolveFreyaBrowserExtensionsDir,
  resolveFreyaBrowserExtensionStorageDir,
  utf8ByteLength,
  VenireExtensionRunAt,
  type VenireExtensionFsAdapter,
  type VenireUriLike,
} from './extensions_models_storage.ts';

export * from './extensions_models_storage.ts';

export type VenireExtensionHttpFetcher = (uri: string) => Promise<string>;

function resolveRelativeUrl(baseUrl: string, rel: string): string {
  if (/^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(rel)) return rel;
  const base = parseWebUriString(baseUrl);
  if (!base) return rel;
  if (rel.startsWith('/')) return `${base.scheme}://${base.host}${rel}`;
  const baseDir = base.path.includes('/') ? base.path.slice(0, base.path.lastIndexOf('/') + 1) : '/';
  const resolved: string[] = [];
  for (const seg of (baseDir + rel).split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') resolved.pop();
    else resolved.push(seg);
  }
  return `${base.scheme}://${base.host}/${resolved.join('/')}`;
}

function isSafeRelativePath(rawPath: string): boolean {
  const normalized = rawPath.trim().replace(/\\/g, '/');
  if (!normalized || normalized.startsWith('/') || normalized.includes(':')) return false;
  return normalized.split('/').every((seg) => seg.length > 0 && seg !== '.' && seg !== '..');
}

export function compareVenireExtensionVersions(a: string, b: string): number {
  const parse = (raw: string): [number[], string] => {
    const stripped = raw.trim().replace(/^[vV]/, '').split('+')[0];
    const dash = stripped.indexOf('-');
    const core = dash >= 0 ? stripped.slice(0, dash) : stripped;
    const prerelease = dash >= 0 ? stripped.slice(dash + 1) : '';
    const nums = !core ? [0] : core.split('.').map((p) => { const n = Number.parseInt(p, 10); return Number.isFinite(n) ? n : 0; });
    return [nums, prerelease];
  };
  const [va, pa] = parse(a);
  const [vb, pb] = parse(b);
  const len = Math.max(va.length, vb.length);
  for (let i = 0; i < len; i += 1) {
    const diff = (va[i] ?? 0) - (vb[i] ?? 0);
    if (diff !== 0) return diff < 0 ? -1 : 1;
  }
  if (!pa && !pb) return 0;
  if (!pa) return 1;
  if (!pb) return -1;
  return pa < pb ? -1 : pa > pb ? 1 : 0;
}

export interface VenireInstalledExtensionRecordInit {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly enabled: boolean;
  readonly matches: readonly string[];
  readonly runAt: VenireExtensionRunAt;
  readonly dirPath: string;
  readonly description?: string;
  readonly updateUrl?: string | null;
  readonly homepage?: string | null;
  readonly availableUpdateVersion?: string | null;
}

export class VenireInstalledExtensionRecord {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly description: string;
  readonly enabled: boolean;
  readonly matches: readonly string[];
  readonly runAt: VenireExtensionRunAt;
  readonly dirPath: string;
  readonly updateUrl: string | null;
  readonly homepage: string | null;
  readonly availableUpdateVersion: string | null;

  constructor(init: VenireInstalledExtensionRecordInit) {
    this.id = init.id; this.name = init.name; this.version = init.version;
    this.description = init.description ?? ''; this.enabled = init.enabled;
    this.matches = Object.freeze([...init.matches]); this.runAt = init.runAt;
    this.dirPath = init.dirPath; this.updateUrl = init.updateUrl ?? null;
    this.homepage = init.homepage ?? null;
    this.availableUpdateVersion = init.availableUpdateVersion ?? null;
  }

  get hasUpdateUrl(): boolean { return this.updateUrl !== null && isSafeWebUri(this.updateUrl); }
  get hasUpdate(): boolean {
    return this.availableUpdateVersion !== null
      && compareVenireExtensionVersions(this.availableUpdateVersion, this.version) > 0;
  }

  copyWith(patch: { enabled?: boolean; availableUpdateVersion?: string | null; clearAvailableUpdate?: boolean }): VenireInstalledExtensionRecord {
    return new VenireInstalledExtensionRecord({
      id: this.id, name: this.name, version: this.version, description: this.description,
      enabled: patch.enabled ?? this.enabled, matches: this.matches, runAt: this.runAt,
      dirPath: this.dirPath, updateUrl: this.updateUrl, homepage: this.homepage,
      availableUpdateVersion: patch.clearAvailableUpdate ? null : (patch.availableUpdateVersion !== undefined ? patch.availableUpdateVersion : this.availableUpdateVersion),
    });
  }
}

async function defaultHttpFetch(uri: string): Promise<string> {
  if (!isSafeWebUri(uri)) throw new Error(`Unsupported URL: ${uri}`);
  const fetchFn = (globalThis as { fetch?: (url: string, init?: { headers?: Record<string, string> }) => Promise<{ ok: boolean; status: number; text(): Promise<string> }> }).fetch;
  if (typeof fetchFn !== 'function') throw new Error('No HTTP fetcher available in current runtime');
  const res = await fetchFn(uri, { headers: { Accept: 'application/json, text/*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

export class VenireBrowserExtensionManager {
  readonly extensionsDir: string;
  readonly storageDir: string;
  readonly maxAssetBytes: number;
  private readonly _httpFetcher: VenireExtensionHttpFetcher;
  private readonly _fs: VenireExtensionFsAdapter;
  private _installed: readonly VenireInstalledExtensionRecord[] = [];
  private _busy = false;
  private _statusMessage = '';
  private _errorMessage = '';
  private readonly _busyIds = new Set<string>();
  private readonly _knownUpdates = new Map<string, string>();
  private readonly _listeners = new Set<() => void>();
  private _disposed = false;

  constructor(options: { extensionsDir?: string; storageDir?: string; httpFetcher?: VenireExtensionHttpFetcher; maxAssetBytes?: number; fs?: VenireExtensionFsAdapter } = {}) {
    this.extensionsDir = options.extensionsDir ?? resolveFreyaBrowserExtensionsDir();
    this.storageDir = options.storageDir ?? resolveFreyaBrowserExtensionStorageDir();
    this._httpFetcher = options.httpFetcher ?? defaultHttpFetch;
    this.maxAssetBytes = options.maxAssetBytes ?? 256 * 1024;
    this._fs = options.fs ?? createMemoryExtensionFsAdapter();
  }

  get installed(): readonly VenireInstalledExtensionRecord[] { return this._installed; }
  get busy(): boolean { return this._busy; }
  get statusMessage(): string { return this._statusMessage; }
  get errorMessage(): string { return this._errorMessage; }
  isBusyFor(id: string): boolean { return this._busyIds.has(id); }
  get updateAvailableCount(): number { return this._installed.filter((r) => r.hasUpdate).length; }

  addListener(listener: () => void): void { this._listeners.add(listener); }
  removeListener(listener: () => void): void { this._listeners.delete(listener); }
  private _notify(): void { if (!this._disposed) for (const fn of this._listeners) fn(); }
  private _isSafe(target: string): boolean { try { return !this._fs.isLinkSync(target); } catch { return false; } }

  refresh(): void {
    if (!this._isSafe(this.extensionsDir) || !this._fs.existsSync(this.extensionsDir)) {
      this._installed = []; this._notify(); return;
    }
    const children = this._fs.listDirSync(this.extensionsDir).sort();
    const records: VenireInstalledExtensionRecord[] = [];
    for (const dirPath of children) {
      if (!this._isSafe(dirPath)) continue;
      const id = basenameOf(dirPath);
      if (!isValidVenireExtensionId(id) || id.includes('..')) continue;
      const manifestFile = joinPlatform(dirPath, ['manifest.json']);
      if (!this._isSafe(manifestFile) || !this._fs.existsSync(manifestFile)) continue;
      try {
        if (this._fs.lengthSync(manifestFile) > this.maxAssetBytes) continue;
        const manifest = JSON.parse(this._fs.readFileSync(manifestFile)) as Record<string, unknown>;
        if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) continue;
        const name = typeof manifest.name === 'string' && manifest.name.trim() ? manifest.name.trim() : id;
        const version = typeof manifest.version === 'string' && manifest.version.trim() ? manifest.version.trim() : '1.0.0';
        const description = typeof manifest.description === 'string' ? manifest.description.trim() : '';
        const enabled = manifest.enabled !== false;
        const updateUrl = typeof manifest.update_url === 'string' && manifest.update_url.trim() ? manifest.update_url.trim() : null;
        const homepage = typeof manifest.homepage_url === 'string' && manifest.homepage_url.trim() ? manifest.homepage_url.trim() : null;
        const matches: string[] = [];
        let runAt = VenireExtensionRunAt.documentIdle;
        if (Array.isArray(manifest.content_scripts)) {
          for (const g of manifest.content_scripts) {
            if (!g || typeof g !== 'object') continue;
            const gr = g as Record<string, unknown>;
            if (gr.run_at === 'document_start') runAt = VenireExtensionRunAt.documentStart;
            if (Array.isArray(gr.matches)) {
              for (const m of gr.matches) if (typeof m === 'string' && parseVenireExtensionMatchPattern(m) !== null && !matches.includes(m)) matches.push(m);
            }
          }
        }
        const remote = this._knownUpdates.get(id);
        const availableUpdateVersion = remote && compareVenireExtensionVersions(remote, version) > 0 ? remote : null;
        records.push(new VenireInstalledExtensionRecord({ id, name, version, description, enabled, matches, runAt, dirPath, updateUrl, homepage, availableUpdateVersion }));
      } catch { /* skip malformed manifest */ }
    }
    this._installed = Object.freeze(records);
    this._notify();
  }

  async setEnabled(id: string, enabled: boolean): Promise<boolean> {
    if (!isValidVenireExtensionId(id) || id.includes('..')) return false;
    const manifestFile = joinPlatform(this.extensionsDir, [id, 'manifest.json']);
    if (!this._isSafe(manifestFile) || !(await this._fs.exists(manifestFile))) return false;
    this._busyIds.add(id); this._errorMessage = ''; this._notify();
    try {
      const manifest = JSON.parse(await this._fs.readFile(manifestFile)) as Record<string, unknown>;
      manifest.enabled = enabled;
      await this._writeFileAtomically(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
      this.refresh();
      return true;
    } catch (e) { this._errorMessage = String(e); this._notify(); return false; }
    finally { this._busyIds.delete(id); this._notify(); }
  }

  async installFromManifestUrl(manifestUri: string | VenireUriLike, options: { overrideId?: string } = {}): Promise<string> {
    const uriStr = typeof manifestUri === 'string' ? manifestUri : (manifestUri.href ?? manifestUri.toString());
    if (!isSafeWebUri(uriStr)) throw new Error('Only http/https manifest URLs are supported');
    this._busy = true; this._errorMessage = ''; this._statusMessage = 'Downloading manifest...'; this._notify();
    try {
      const manifestRaw = await this._httpFetcher(uriStr);
      if (utf8ByteLength(manifestRaw) > this.maxAssetBytes) throw new Error('Manifest exceeds size limit');
      const manifest = JSON.parse(manifestRaw) as Record<string, unknown>;
      if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) throw new Error('Manifest must be a JSON object');
      const id = this._resolveInstallId(options.overrideId, manifest, uriStr);
      if (!isValidVenireExtensionId(id) || id.includes('..')) throw new Error(`Invalid extension id: ${id}`);
      const rawGroups = manifest.content_scripts;
      if (!Array.isArray(rawGroups) || rawGroups.length === 0) throw new Error('Manifest is missing content_scripts');
      const assetPaths = new Set<string>();
      let hasValidMatch = false;
      for (const group of rawGroups) {
        if (!group || typeof group !== 'object') continue;
        const gr = group as Record<string, unknown>;
        if (Array.isArray(gr.matches) && gr.matches.some((m) => typeof m === 'string' && parseVenireExtensionMatchPattern(m) !== null)) hasValidMatch = true;
        for (const field of ['js', 'css'] as const) {
          const list = gr[field];
          if (Array.isArray(list)) for (const item of list) if (typeof item === 'string' && isSafeRelativePath(item)) assetPaths.add(item);
        }
      }
      if (!hasValidMatch || assetPaths.size === 0) throw new Error('Manifest must contain valid matches and at least one js/css asset');
      const files: Record<string, string> = {};
      for (const rel of assetPaths) {
        this._statusMessage = `Downloading ${rel}...`; this._notify();
        const assetUri = resolveRelativeUrl(uriStr, rel);
        if (!isSafeWebUri(assetUri)) throw new Error(`Unsafe asset URL: ${assetUri}`);
        const body = await this._httpFetcher(assetUri);
        if (utf8ByteLength(body) > this.maxAssetBytes) throw new Error(`Asset exceeds size limit: ${rel}`);
        files[rel] = body;
      }
      const existing = this._installed.find((r) => r.id === id);
      manifest.enabled = existing ? existing.enabled : manifest.enabled !== false;
      if (typeof manifest.update_url !== 'string' || !manifest.update_url.trim()) manifest.update_url = uriStr;
      await this._writeBundle(id, manifest, files);
      this._knownUpdates.delete(id);
      this.refresh();
      return id;
    } catch (e) { this._errorMessage = String(e); throw e; }
    finally { this._busy = false; this._statusMessage = ''; this._notify(); }
  }

  async installManual(options: { id: string; name: string; matches: readonly string[]; js: string; css?: string; version?: string; description?: string; updateUrl?: string; runAt?: VenireExtensionRunAt }): Promise<void> {
    const cleanId = options.id.trim();
    if (!isValidVenireExtensionId(cleanId) || cleanId.includes('..')) throw new Error(`Invalid extension id: ${cleanId}`);
    const validMatches = options.matches.map((m) => m.trim()).filter((m) => parseVenireExtensionMatchPattern(m) !== null);
    if (validMatches.length === 0) throw new Error('At least one valid http/https match pattern is required');
    const css = options.css ?? '';
    if (!options.js.trim() && !css.trim()) throw new Error('Script or CSS content cannot be empty');
    this._busy = true; this._errorMessage = ''; this._statusMessage = `Saving ${cleanId}...`; this._notify();
    try {
      const files: Record<string, string> = {};
      const group: Record<string, unknown> = { matches: validMatches, run_at: options.runAt === VenireExtensionRunAt.documentStart ? 'document_start' : 'document_idle' };
      if (options.js.trim()) { files['content.js'] = options.js; group.js = ['content.js']; }
      if (css.trim()) { files['style.css'] = css; group.css = ['style.css']; }
      const manifest: Record<string, unknown> = {
        manifest_version: 3, name: options.name.trim() || cleanId, version: (options.version ?? '1.0.0').trim() || '1.0.0',
        enabled: true, content_scripts: [group],
      };
      if (options.description?.trim()) manifest.description = options.description.trim();
      if (options.updateUrl?.trim() && isSafeWebUri(options.updateUrl.trim())) manifest.update_url = options.updateUrl.trim();
      await this._writeBundle(cleanId, manifest, files);
      this._knownUpdates.delete(cleanId);
      this.refresh();
    } catch (e) { this._errorMessage = String(e); throw e; }
    finally { this._busy = false; this._statusMessage = ''; this._notify(); }
  }

  async checkForUpdate(id: string): Promise<string | null> {
    const rec = this._installed.find((r) => r.id === id);
    if (!rec || !rec.hasUpdateUrl || !rec.updateUrl) return null;
    this._busyIds.add(id); this._errorMessage = ''; this._notify();
    try {
      const decoded = JSON.parse(await this._httpFetcher(rec.updateUrl)) as Record<string, unknown>;
      const remoteVersion = typeof decoded?.version === 'string' ? decoded.version.trim() : '';
      if (!remoteVersion) return null;
      if (compareVenireExtensionVersions(remoteVersion, rec.version) > 0) {
        this._knownUpdates.set(id, remoteVersion); this.refresh(); return remoteVersion;
      }
      this._knownUpdates.delete(id); this.refresh(); return null;
    } catch (e) { this._errorMessage = String(e); this._notify(); return null; }
    finally { this._busyIds.delete(id); this._notify(); }
  }

  async checkAllUpdates(): Promise<number> {
    this._busy = true; this._errorMessage = ''; this._statusMessage = 'Checking updates...'; this._notify();
    let found = 0;
    try {
      for (const rec of this._installed.filter((r) => r.hasUpdateUrl)) {
        if ((await this.checkForUpdate(rec.id)) !== null) found += 1;
      }
      return found;
    } finally { this._busy = false; this._statusMessage = ''; this._notify(); }
  }

  async updateExtension(id: string): Promise<boolean> {
    const rec = this._installed.find((r) => r.id === id);
    if (!rec || !rec.hasUpdateUrl || !rec.updateUrl) return false;
    this._busyIds.add(id); this._notify();
    try { await this.installFromManifestUrl(rec.updateUrl, { overrideId: id }); return true; }
    finally { this._busyIds.delete(id); this._notify(); }
  }

  async clearStorage(id: string): Promise<void> {
    if (!isValidVenireExtensionId(id) || id.includes('..')) return;
    const file = joinPlatform(this.storageDir, [`${id}.json`]);
    if (!this._isSafe(file)) return;
    try { if (await this._fs.exists(file)) await this._fs.deleteFile(file); } catch { /* ignore */ }
  }

  async uninstall(id: string): Promise<boolean> {
    if (!isValidVenireExtensionId(id) || id.includes('..')) return false;
    const target = joinPlatform(this.extensionsDir, [id]);
    if (!this._isSafe(target)) return false;
    this._busyIds.add(id); this._errorMessage = ''; this._notify();
    try {
      if (await this._fs.exists(target)) await this._fs.deleteDir(target);
      await this.clearStorage(id);
      this._knownUpdates.delete(id);
      this.refresh();
      return true;
    } catch (e) { this._errorMessage = String(e); this._notify(); return false; }
    finally { this._busyIds.delete(id); this._notify(); }
  }

  private async _writeBundle(id: string, manifest: Record<string, unknown>, files: Record<string, string>): Promise<void> {
    await this._fs.mkdirRecursive(this.extensionsDir);
    if (!this._isSafe(this.extensionsDir)) throw new Error('Unsafe extensions directory');
    const extDir = joinPlatform(this.extensionsDir, [id]);
    if (!this._isSafe(extDir)) throw new Error('Unsafe extension directory');
    await this._fs.mkdirRecursive(extDir);
    for (const [rel, body] of Object.entries(files)) {
      if (!isSafeRelativePath(rel)) continue;
      const target = joinPlatform(extDir, rel.replace(/\\/g, '/').split('/'));
      await this._fs.mkdirRecursive(dirnameOf(target));
      await this._writeFileAtomically(target, body);
    }
    await this._writeFileAtomically(joinPlatform(extDir, ['manifest.json']), `${JSON.stringify(manifest, null, 2)}\n`);
  }

  private async _writeFileAtomically(target: string, content: string): Promise<void> {
    if (!this._isSafe(target)) throw new Error('Refusing to write symlink target');
    const tmp = `${target}.tmp`;
    if (!this._isSafe(tmp)) throw new Error('Refusing to write symlink temp file');
    await this._fs.writeFile(tmp, content);
    try { await this._fs.rename(tmp, target); }
    catch { await this._fs.writeFile(target, content); try { if (await this._fs.exists(tmp)) await this._fs.deleteFile(tmp); } catch { /* ignore */ } }
  }

  private _resolveInstallId(overrideId: string | undefined, manifest: Record<string, unknown>, manifestUri: string): string {
    if (overrideId?.trim()) return overrideId.trim();
    if (typeof manifest.id === 'string' && manifest.id.trim()) return manifest.id.trim();
    const parts = parseWebUriString(manifestUri);
    const segs = (parts?.path ?? '').split('/').filter(Boolean);
    if (segs.length >= 2 && segs[segs.length - 1].toLowerCase() === 'manifest.json') {
      const candidate = segs[segs.length - 2].replace(/[^A-Za-z0-9._-]/g, '_');
      if (isValidVenireExtensionId(candidate)) return candidate;
    }
    const rawName = typeof manifest.name === 'string' ? manifest.name : 'ext';
    return rawName.toLowerCase().replace(/[^a-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || 'site.custom';
  }

  dispose(): void { this._disposed = true; this._listeners.clear(); }
}
