/**
 * 1:1 Flutter -> NSH parity port for `venire_browser` host & extension manager UI:
 * - `flutter/packages/venire_browser/lib/venire_browser.dart` (`VenireBrowser`)
 * - `flutter/packages/venire_browser/lib/src/extension_host/extension_host_feature.dart`
 *   (`VenireExtensionMessageHandler`, `VenireBrowserExtensionHostFeature`)
 * - `flutter/packages/venire_browser/lib/src/extension_host/extension_manager_page.dart`
 *   (`VenireBrowserExtensionsPage`)
 */

import { Scroll, Text, View, computed, signal, type JSX } from "nsh";
import { Button, Card, Chip, Dialog, IconButton, Switch, TextField, Toolbar, Tooltip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";

export const kVenireExtensionHandler = "venireExt";
export const kVenireExtensionInstalledFlag = "__venireExtHostInstalled";

export type VenireExtensionRunAt = "documentStart" | "documentIdle";
export type OtobanMediaType = "image" | "video";

export interface VenireBrowserExtension {
  readonly id: string; readonly name: string; readonly version?: string;
  readonly matches: readonly string[]; readonly js?: readonly string[];
  readonly css?: string; readonly runAt?: VenireExtensionRunAt; readonly enabled?: boolean;
}

export interface OtobanMediaItem {
  readonly uri: string; readonly type: OtobanMediaType; readonly pageUri: string; readonly pageTitle: string;
  readonly referer?: string | null; readonly poster?: string | null; readonly mimeType?: string | null;
  readonly headers: Readonly<Record<string, string>>; release?: () => void;
}

export interface OtobanMediaCollection {
  readonly pageUri: string; readonly pageTitle: string; readonly downloadOnSend?: boolean;
  readonly referer?: string | null; readonly items: readonly OtobanMediaItem[]; isReleased?: boolean; release?: () => void;
}

export interface OtobanWebViewController {
  addJavaScriptHandler(name: string, callback: (args: readonly unknown[]) => Promise<unknown>): void;
  evaluateJavascript(source: string): Promise<unknown>;
}

export interface OtobanBrowserTab {
  readonly id: string;
  url: string | null;
  title: string;
  readonly incognito?: boolean;
  controller: OtobanWebViewController | null;
}

export interface VenireExtensionUserScript {
  readonly groupName: string;
  readonly source: string;
  readonly injectionTime: "AT_DOCUMENT_START";
  readonly forMainFrameOnly: boolean;
}

export interface VenireExtensionStorageChange {
  readonly oldValue?: unknown;
  readonly newValue?: unknown;
}

export interface VenireExtensionStorageEvent {
  readonly extensionId: string;
  readonly changes: Readonly<Record<string, VenireExtensionStorageChange>>;
}

export interface VenireBrowserExtensionStorage {
  get(extensionId: string, keys?: readonly string[] | null): Promise<Record<string, unknown>>;
  set(extensionId: string, items: Record<string, unknown>): Promise<boolean>;
  remove(extensionId: string, keys: readonly string[]): Promise<void>;
  subscribe(listener: (event: VenireExtensionStorageEvent) => void): () => void;
  dispose(): void;
}

export interface VenireInstalledExtensionRecord {
  readonly id: string; readonly name: string; readonly version: string; readonly description: string;
  readonly enabled: boolean; readonly matches: readonly string[]; readonly runAt: VenireExtensionRunAt;
  readonly dirPath: string; readonly updateUrl?: string | null; readonly homepage?: string | null; readonly availableUpdateVersion?: string | null;
}

export interface VenireBrowserExtensionManager {
  readonly installed: () => readonly VenireInstalledExtensionRecord[];
  readonly busy: () => boolean; readonly statusMessage: () => string; readonly errorMessage: () => string;
  readonly updateAvailableCount: () => number; isBusyFor(id: string): boolean; refresh(): void;
  setEnabled(id: string, enabled: boolean): Promise<boolean>;
  installFromManifestUrl(manifestUrl: string, overrideId?: string): Promise<string>;
  installManual(input: { id: string; name: string; matches: readonly string[]; js: string; css?: string; version?: string; description?: string; updateUrl?: string | null; runAt?: VenireExtensionRunAt; }): Promise<void>;
  checkForUpdate(id: string): Promise<string | null>; checkAllUpdates(): Promise<number>;
  updateExtension(id: string): Promise<boolean>; clearStorage(id: string): Promise<void>;
  uninstall(id: string): Promise<boolean>; dispose(): void;
}

/** 1:1 对齐 Flutter `VenireExtensionMessageHandler`。 */
export type VenireExtensionMessageHandler = (
  tab: OtobanBrowserTab,
  extensionId: string,
  message: Record<string, unknown>,
) => unknown | Promise<unknown>;

function isSafeWebUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed || /[\x00-\x1f]/.test(trimmed)) return null;
  try {
    const u = new URL(trimmed);
    return (u.protocol === "http:" || u.protocol === "https:") && u.hostname && !u.username && !u.password ? u.toString() : null;
  } catch {
    return null;
  }
}

function isValidExtId(id: string): boolean {
  return /^[A-Za-z0-9._-]{1,64}$/.test(id) && !id.includes("..");
}

function parseMatchPattern(pattern: string): { scheme: string; host: string; path: string } | null {
  const m = pattern.trim().match(/^(\*|https?):\/\/([^/]+)(\/.*)$/);
  if (!m) return null;
  const scheme = m[1].toLowerCase();
  const host = m[2].toLowerCase().replace(/\.$/, "");
  const path = m[3];
  if (!host || host.includes("@") || host.includes(":")) return null;
  if (host !== "*" && host.includes("*") && !host.startsWith("*.")) return null;
  if (host.startsWith("*.") && (host.length <= 2 || host.slice(2).includes("*"))) return null;
  return { scheme, host, path };
}

function compareVersions(a: string, b: string): number {
  const parse = (raw: string): [number[], string] => {
    const stripped = raw.trim().replace(/^[vV]/, "").split("+")[0] ?? "";
    const dash = stripped.indexOf("-");
    const core = dash >= 0 ? stripped.slice(0, dash) : stripped;
    return [core ? core.split(".").map((p) => Number.parseInt(p, 10) || 0) : [0], dash >= 0 ? stripped.slice(dash + 1) : ""];
  };
  const [va, pa] = parse(a);
  const [vb, pb] = parse(b);
  for (let i = 0; i < Math.max(va.length, vb.length); i++) {
    const diff = (va[i] ?? 0) - (vb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return !pa && !pb ? 0 : !pa ? 1 : !pb ? -1 : pa.localeCompare(pb);
}

function createMemoryStorage(): VenireBrowserExtensionStorage {
  const store = new Map<string, Record<string, unknown>>();
  const listeners = new Set<(event: VenireExtensionStorageEvent) => void>();
  let disposed = false;
  return {
    async get(extId, keys) {
      if (disposed || !isValidExtId(extId)) return {};
      const data = store.get(extId) ?? {};
      if (!keys) return { ...data };
      const out: Record<string, unknown> = {};
      for (const k of keys) if (k in data) out[k] = data[k];
      return out;
    },
    async set(extId, items) {
      if (disposed || !isValidExtId(extId)) return false;
      const next = { ...(store.get(extId) ?? {}) };
      const changes: Record<string, VenireExtensionStorageChange> = {};
      for (const [rawKey, value] of Object.entries(items)) {
        const key = rawKey.trim();
        if (!key || key.length > 128) continue;
        if (key in next && JSON.stringify(next[key]) === JSON.stringify(value)) continue;
        changes[key] = { oldValue: next[key], newValue: value };
        next[key] = value;
      }
      if (Object.keys(changes).length === 0) return true;
      if (Object.keys(next).length > 64 || JSON.stringify(next).length > 128 * 1024) return false;
      store.set(extId, next);
      for (const fn of listeners) fn({ extensionId: extId, changes });
      return true;
    },
    async remove(extId, keys) {
      if (disposed || !isValidExtId(extId) || keys.length === 0) return;
      const data = store.get(extId);
      if (!data) return;
      const changes: Record<string, VenireExtensionStorageChange> = {};
      for (const k of keys) {
        if (k in data) { changes[k] = { oldValue: data[k], newValue: undefined }; delete data[k]; }
      }
      if (Object.keys(changes).length > 0) for (const fn of listeners) fn({ extensionId: extId, changes });
    },
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    dispose() { disposed = true; listeners.clear(); },
  };
}

function buildExtensionBundle(extensions: readonly VenireBrowserExtension[], secret: string): string {
  const blocks = extensions
    .filter((e) => e.enabled !== false && e.matches.length > 0 && ((e.js?.length ?? 0) > 0 || (e.css?.length ?? 0) > 0))
    .map((ext) => {
      const patterns = ext.matches.map(parseMatchPattern).filter((p): p is NonNullable<typeof p> => p !== null);
      if (patterns.length === 0) return "";
      const cssLine = ext.css ? `__injectCss(__id,${JSON.stringify(ext.css)});` : "";
      const jsBody = (ext.js ?? []).map((s) => `try{${s}}catch(_){}`).join("\n");
      const runner = ext.runAt === "documentStart" ? "(function(f){f();})" : "__whenReady";
      return `if(__matches(${JSON.stringify(patterns)})){(function(){var __id=${JSON.stringify(ext.id)};var venireExt=__api(__id);var chrome=venireExt.chrome;${cssLine}${jsBody ? `${runner}(function(){${jsBody}});` : ""}})();}`;
    }).filter(Boolean);
  if (blocks.length === 0) return "";
  return `(function(){if(window.top!==window.self)return;if(!/^https?:$/.test(location.protocol))return;if(window.${kVenireExtensionInstalledFlag})return;try{Object.defineProperty(window,${JSON.stringify(kVenireExtensionInstalledFlag)},{value:true});}catch(_){return;}var __sec=${JSON.stringify(secret)};${blocks.join("\n")}})();`;
}

function newSecret(): string {
  const bytes = new Uint8Array(24);
  if (typeof globalThis.crypto?.getRandomValues === "function") globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function stripCookieHeaders(raw: Readonly<Record<string, string>> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw) return out;
  for (const [k, v] of Object.entries(raw)) {
    const key = k.trim(), val = String(v ?? "").trim();
    if (key && val && key.toLowerCase() !== "cookie") out[key] = val;
  }
  return out;
}

export interface VenireBrowserExtensionHostFeatureOptions {
  readonly extensions: readonly VenireBrowserExtension[]; readonly storage?: VenireBrowserExtensionStorage;
  readonly onMediaReported?: (selection: OtobanMediaCollection) => void; readonly onMessage?: VenireExtensionMessageHandler; readonly secret?: string;
}

/** 1:1 对齐 Flutter `VenireBrowserExtensionHostFeature`。 */
export class VenireBrowserExtensionHostFeature {
  readonly id = "venire_extension_host";
  readonly secret: string;
  private _extensions: readonly VenireBrowserExtension[];
  private readonly _storage: VenireBrowserExtensionStorage;
  private readonly _ownsStorage: boolean;
  private readonly _onMediaReported?: (selection: OtobanMediaCollection) => void;
  private readonly _onMessage?: VenireExtensionMessageHandler;
  private readonly _enabledIds = new Set<string>();
  private readonly _tabs = new Map<string, OtobanBrowserTab>();
  private readonly _tabsMissingStartScript = new Set<string>();
  private readonly _pendingRequests = new Map<string, (response: unknown) => void>();
  private readonly _unsubscribeStorage: () => void;
  private _bundle = "";
  private _requestSeq = 0;
  private _disposed = false;
  constructor(options: VenireBrowserExtensionHostFeatureOptions) {
    this._extensions = Object.freeze([...options.extensions]);
    this._storage = options.storage ?? createMemoryStorage();
    this._ownsStorage = !options.storage;
    this._onMediaReported = options.onMediaReported;
    this._onMessage = options.onMessage;
    this.secret = options.secret ?? newSecret();
    this._rebuildBundle();
    this._unsubscribeStorage = this._storage.subscribe((event) => this._broadcastStorageChange(event));
  }

  get extensions(): readonly VenireBrowserExtension[] { return this._extensions; }
  get available(): boolean { return this._bundle.length > 0; }
  get bundleSource(): string { return this._bundle; }

  reloadExtensions(nextExtensions: readonly VenireBrowserExtension[]): void {
    if (this._disposed) return;
    this._extensions = Object.freeze([...nextExtensions]);
    this._rebuildBundle();
    this._tabsMissingStartScript.clear();
    if (this._bundle) for (const tabId of this._tabs.keys()) this._tabsMissingStartScript.add(tabId);
  }

  private _rebuildBundle(): void {
    this._enabledIds.clear();
    for (const ext of this._extensions) if (ext.enabled !== false) this._enabledIds.add(ext.id);
    this._bundle = buildExtensionBundle(this._extensions, this.secret);
  }

  userScripts(): readonly VenireExtensionUserScript[] {
    return this._disposed || !this._bundle ? [] : [{ groupName: this.id, source: this._bundle, injectionTime: "AT_DOCUMENT_START", forMainFrameOnly: true }];
  }

  onWebViewCreated(tab: OtobanBrowserTab, controller: OtobanWebViewController): void {
    if (this._disposed) return;
    tab.controller = controller;
    this._tabs.set(tab.id, tab);
    if (!this._bundle) this._tabsMissingStartScript.add(tab.id);
    else this._tabsMissingStartScript.delete(tab.id);
    controller.addJavaScriptHandler(kVenireExtensionHandler, async (args) => {
      if (this._disposed || args.length === 0) return null;
      const first = args[0];
      return first && typeof first === "object" && !Array.isArray(first) ? this.handleCall(tab, first as Record<string, unknown>) : null;
    });
  }

  async onLoadStop(tab: OtobanBrowserTab, controller: OtobanWebViewController, _url: string | null): Promise<void> {
    if (this._disposed) return;
    this._tabs.set(tab.id, tab);
    if (!this._tabsMissingStartScript.delete(tab.id) || !this._bundle) return;
    try { await controller.evaluateJavascript(this._bundle); } catch { /* ignore late inject error */ }
  }

  onTabClosed(tab: OtobanBrowserTab): void { this._tabs.delete(tab.id); this._tabsMissingStartScript.delete(tab.id); }
  onWebViewDisposed(tab: OtobanBrowserTab): void { this._tabs.delete(tab.id); this._tabsMissingStartScript.delete(tab.id); }

  async handleCall(tab: OtobanBrowserTab, body: Record<string, unknown>): Promise<unknown> {
    if (this._disposed || body.secret !== this.secret) return null;
    const extId = body.extensionId;
    if (typeof extId !== "string" || !this._enabledIds.has(extId)) return null;
    switch (body.op) {
      case "storageGet": return this._storage.get(extId, Array.isArray(body.keys) ? body.keys.map((k) => String(k)) : null);
      case "storageSet": return !tab.incognito && body.items && typeof body.items === "object" && !Array.isArray(body.items) ? this._storage.set(extId, body.items as Record<string, unknown>) : false;
      case "storageRemove":
        if (!tab.incognito && Array.isArray(body.keys)) await this._storage.remove(extId, body.keys.map((k) => String(k)));
        return null;
      case "sendMedia": return body.payload && typeof body.payload === "object" && !Array.isArray(body.payload) ? this._handleSendMedia(tab, body.payload as Record<string, unknown>) : false;
      case "message": return body.message && typeof body.message === "object" && !Array.isArray(body.message) && this._onMessage ? await this._onMessage(tab, extId, body.message as Record<string, unknown>) : null;
      case "reply": {
        const reqId = String(body.id ?? ""), resolve = this._pendingRequests.get(reqId);
        if (resolve) { this._pendingRequests.delete(reqId); resolve(body.response); }
        return null;
      }
      default: return null;
    }
  }

  private _handleSendMedia(tab: OtobanBrowserTab, payload: Record<string, unknown>): boolean {
    if (!this._onMediaReported || this._disposed) return false;
    const pageUri = isSafeWebUrl(typeof payload.pageUrl === "string" ? payload.pageUrl : tab.url);
    if (!pageUri || !Array.isArray(payload.items) || payload.items.length === 0) return false;
    const pageTitle = String(payload.pageTitle ?? tab.title).trim();
    const safeReferer = isSafeWebUrl(typeof payload.referer === "string" ? payload.referer : pageUri) ?? pageUri;
    const items: OtobanMediaItem[] = [];
    for (const entry of payload.items) {
      if (!entry || typeof entry !== "object") continue;
      const rec = entry as Record<string, unknown>;
      const uri = isSafeWebUrl(typeof rec.url === "string" ? rec.url : null);
      if (!uri) continue;
      items.push({
        uri,
        type: String(rec.type ?? "image").toLowerCase() === "video" ? "video" : "image",
        pageUri,
        pageTitle,
        referer: safeReferer,
        poster: isSafeWebUrl(typeof rec.poster === "string" ? rec.poster : null),
        mimeType: typeof rec.mimeType === "string" && rec.mimeType.trim() ? rec.mimeType.trim() : null,
        headers: stripCookieHeaders(rec.headers && typeof rec.headers === "object" ? (rec.headers as Record<string, string>) : undefined),
      });
    }
    if (items.length === 0) return false;
    this._onMediaReported({ pageUri, pageTitle, referer: safeReferer, items });
    return true;
  }

  async request(tab: OtobanBrowserTab, extensionId: string, message: Record<string, unknown>, timeoutMs = 3000): Promise<unknown> {
    if (this._disposed || !this._enabledIds.has(extensionId) || !tab.controller) return null;
    const reqId = `r${++this._requestSeq}`;
    const script = `window.__venireExtHost&&window.__venireExtHost.dispatch(${JSON.stringify(this.secret)},${JSON.stringify(extensionId)},${JSON.stringify(reqId)},${JSON.stringify(message)});`;
    return new Promise<unknown>((resolve) => {
      const timer = setTimeout(() => { if (this._pendingRequests.delete(reqId)) resolve(null); }, timeoutMs);
      this._pendingRequests.set(reqId, (resp) => { clearTimeout(timer); resolve(resp); });
      tab.controller?.evaluateJavascript(script).catch(() => { clearTimeout(timer); if (this._pendingRequests.delete(reqId)) resolve(null); });
    });
  }

  private _broadcastStorageChange(event: VenireExtensionStorageEvent): void {
    if (this._disposed || !this._enabledIds.has(event.extensionId)) return;
    const delta: Record<string, Record<string, unknown>> = {};
    for (const [k, v] of Object.entries(event.changes)) {
      delta[k] = { ...(v.oldValue !== undefined ? { oldValue: v.oldValue } : {}), ...(v.newValue !== undefined ? { newValue: v.newValue } : {}) };
    }
    if (Object.keys(delta).length === 0) return;
    const script = `window.__venireExtHost&&window.__venireExtHost.storageChanged(${JSON.stringify(this.secret)},${JSON.stringify(event.extensionId)},${JSON.stringify(delta)});`;
    for (const tab of this._tabs.values()) if (!tab.incognito && tab.controller) void tab.controller.evaluateJavascript(script).catch(() => null);
  }

  dispose(): void {
    if (this._disposed) return;
    this._disposed = true;
    this._unsubscribeStorage();
    if (this._ownsStorage) this._storage.dispose();
    this._tabs.clear();
    this._tabsMissingStartScript.clear();
    for (const resolve of this._pendingRequests.values()) resolve(null);
    this._pendingRequests.clear();
  }
}

export interface VenireBrowserExtensionsPageProps {
  readonly manager: VenireBrowserExtensionManager; readonly isZh?: boolean;
  readonly onChanged?: () => void; readonly onClose?: () => void;
}

/** 1:1 对齐 Flutter `VenireBrowserExtensionsPage`。 */
export function VenireBrowserExtensionsPage(props: VenireBrowserExtensionsPageProps) {
  const c = useVenireExpressiveTheme()().colors;
  const isZh = props.isZh ?? true;
  const tr = (zh: string, en: string) => (isZh ? zh : en);
  const searchQuery = signal(""), toast = signal(""), urlInput = signal("");
  const showUrlDialog = signal(false), showManualDialog = signal(false);
  const manualId = signal(""), manualName = signal(""), manualMatches = signal(""), manualUpdateUrl = signal(""), manualJs = signal("");
  const uninstallTarget = signal<VenireInstalledExtensionRecord | null>(null);
  const isBusy = computed(() => props.manager.busy());
  const updatesCount = computed(() => props.manager.updateAvailableCount());
  const filtered = computed(() => {
    const q = searchQuery().trim().toLowerCase(), list = props.manager.installed();
    return !q ? list : list.filter((r) => r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.matches.some((m) => m.toLowerCase().includes(q)));
  });
  const handleCheckOrUpdate = async (item: VenireInstalledExtensionRecord) => {
    const hasUpdate = Boolean(item.availableUpdateVersion && compareVersions(item.availableUpdateVersion, item.version) > 0);
    if (hasUpdate) {
      try { if (await props.manager.updateExtension(item.id)) { props.onChanged?.(); toast.set(tr(`已更新 ${item.name}`, `Updated ${item.name}`)); } }
      catch (e) { toast.set(tr(`更新失败: ${String(e)}`, `Update failed: ${String(e)}`)); }
      return;
    }
    const newer = await props.manager.checkForUpdate(item.id);
    toast.set(newer ? tr(`发现新版本 v${newer}`, `New version available: v${newer}`) : tr(`${item.name} 已是最新版本`, `${item.name} is up to date`));
  };
  const handleInstallUrl = async () => {
    const raw = urlInput().trim(); showUrlDialog.set(false); urlInput.set("");
    if (!isSafeWebUrl(raw)) { toast.set(tr("无效的链接格式", "Invalid URL format")); return; }
    try { const id = await props.manager.installFromManifestUrl(raw); props.onChanged?.(); toast.set(tr(`已安装扩展 ${id}`, `Installed ${id}`)); }
    catch (e) { toast.set(tr(`安装失败: ${String(e)}`, `Install failed: ${String(e)}`)); }
  };
  const handleManualSave = async () => {
    const matches = manualMatches().split(/[,\n]+/).map((s) => s.trim()).filter(Boolean);
    try {
      await props.manager.installManual({ id: manualId(), name: manualName(), matches, js: manualJs(), updateUrl: manualUpdateUrl().trim() || null });
      showManualDialog.set(false); props.onChanged?.(); toast.set(tr(`已保存本地扩展 ${manualId().trim()}`, `Saved ${manualId().trim()}`));
    } catch (e) { toast.set(tr(`保存失败: ${String(e)}`, `Save failed: ${String(e)}`)); }
  };
  const shorten = (v: string) => (v.length <= 40 ? v : `${v.slice(0, 39)}…`);
  return (
    <View class="flex-1 w-full" testID="venire_browser_extensions_page" style={{ backgroundColor: c.surface }}>
      <Toolbar variant="docked" color="standard" accessibilityLabel={tr("浏览器站点扩展", "Browser Extensions")}>
        <View class="flex-1 flex-row items-center justify-between px-3 gap-2">
          <Text class="text-lg font-semibold" role="header" style={{ color: c.onSurface }}>{tr("浏览器站点扩展", "Browser Extensions")}</Text>
          <View class="flex-row items-center gap-1">
            <Tooltip text={tr("刷新", "Refresh")} placement="bottom">
              <IconButton variant="text" size={36} disabled={isBusy()} accessibilityLabel={tr("刷新扩展列表", "Refresh extensions")} onPress={() => props.manager.refresh()}>
                <VenireGlyph name="refresh" size={18} color={() => c.onSurface} />
              </IconButton>
            </Tooltip>
            {props.onClose ? <Button variant="text" label={tr("关闭", "Close")} accessibilityLabel={tr("关闭扩展管理页", "Close extension manager")} onPress={props.onClose} /> : null}
          </View>
        </View>
      </Toolbar>
      <Scroll class="flex-1" contentClass="px-4 py-3 gap-3 max-w-[840px] w-full">
        <TextField variant="outlined" value={searchQuery()} label={tr("搜索扩展", "Search extensions")} placeholder={tr("搜索扩展名称、ID 或匹配域名", "Search by name, ID, or host")} onChange={(e) => searchQuery.set(e.value)} />
        <View class="flex-row flex-wrap gap-2">
          <Button variant="tonal" label={updatesCount() > 0 ? tr(`检查更新 (${updatesCount()} 可更新)`, `Check Updates (${updatesCount()})`) : tr("检查全部更新", "Check Updates")} accessibilityLabel={tr("检查全部扩展更新", "Check all extension updates")} disabled={isBusy()} loading={isBusy()} onPress={() => { void props.manager.checkAllUpdates().then((n) => toast.set(n > 0 ? tr(`发现 ${n} 个扩展可更新`, `Found ${n} update(s)`) : tr("全部扩展均为最新版本", "All extensions are up to date"))); }} />
          <Button variant="outlined" label={tr("从网络安装", "Install from URL")} accessibilityLabel={tr("从网络安装扩展", "Install extension from URL")} disabled={isBusy()} onPress={() => showUrlDialog.set(true)} />
          <Button variant="outlined" label={tr("新建本地脚本", "New Local Script")} accessibilityLabel={tr("新建本地站点脚本", "New local site script")} disabled={isBusy()} onPress={() => showManualDialog.set(true)} />
        </View>
        {toast() ? <Text class="text-xs px-1" style={{ color: c.primary }}>{toast()}</Text> : null}
        {props.manager.errorMessage() ? <Text class="text-xs px-1" role="alert" style={{ color: c.error }}>{props.manager.errorMessage()}</Text> : null}
        <View class="flex-row items-center justify-between pt-2">
          <View class="flex-row items-center gap-2"><VenireGlyph name="puzzle" size={18} color={() => c.onSurface} /><Text class="text-base font-semibold" style={{ color: c.onSurface }}>{tr(`已安装扩展 (${props.manager.installed().length})`, `Installed (${props.manager.installed().length})`)}</Text></View>
          <Text class="text-xs" style={{ color: c.onSurfaceVariant }}>Freya · plugins</Text>
        </View>
        {props.manager.installed().length === 0 ? (
          <Card variant="filled" containerColor="surfaceContainerLow" shape="large"><View class="p-6 items-center"><Text class="text-sm" style={{ color: c.onSurfaceVariant }}>{tr("暂无已安装的浏览器扩展", "No browser extensions installed")}</Text></View></Card>
        ) : filtered().length === 0 ? (
          <Card variant="filled" containerColor="surfaceContainerLow" shape="large"><View class="p-6 items-center"><Text class="text-sm" style={{ color: c.onSurfaceVariant }}>{tr("没有匹配的扩展", "No matching extensions")}</Text></View></Card>
        ) : filtered().map((item) => {
          const hasUpdate = Boolean(item.availableUpdateVersion && compareVersions(item.availableUpdateVersion, item.version) > 0);
          const hasUpdateUrl = Boolean(item.updateUrl && isSafeWebUrl(item.updateUrl));
          const cardBusy = isBusy() || props.manager.isBusyFor(item.id);
          return (
            <Card variant="filled" containerColor="surfaceContainerLow" shape="large">
              <View class="p-3 gap-2.5">
                <View class="flex-row items-start gap-3">
                  <View class="w-10 h-10 rounded-xl items-center justify-center" style={{ backgroundColor: item.enabled ? c.secondaryContainer : c.surfaceContainerHigh }}>
                    <Text class="text-base font-bold" style={{ color: item.enabled ? c.onSecondaryContainer : c.onSurfaceVariant }}>{item.name.trim().slice(0, 1).toUpperCase() || "?"}</Text>
                  </View>
                  <View class="flex-1 gap-0.5">
                    <View class="flex-row items-center gap-2">
                      <Text class="flex-1 text-sm font-semibold" style={{ color: c.onSurface }}>{item.name}</Text>
                      <Chip variant="assist" label={hasUpdate ? tr("有更新", "Update") : item.enabled ? tr("已启用", "Enabled") : tr("已停用", "Disabled")} />
                    </View>
                    <Text class="text-xs" style={{ color: c.onSurfaceVariant }}>{hasUpdate ? `${tr("本地", "Local")} v${item.version} · ${tr("可更新", "Update")} v${item.availableUpdateVersion}` : `${tr("版本", "Version")} v${item.version} · ${item.id}`}</Text>
                    {item.description ? <Text class="text-xs" style={{ color: c.onSurfaceVariant }}>{item.description}</Text> : null}
                  </View>
                  <Switch checked={item.enabled} disabled={cardBusy} accessibilityLabel={tr(`切换 ${item.name} 启用状态`, `Toggle ${item.name}`)} onChange={(e) => { void props.manager.setEnabled(item.id, e.checked).then((ok) => { if (ok) props.onChanged?.(); }); }} />
                </View>
                {item.matches.length > 0 ? <View class="flex-row flex-wrap gap-1.5">{item.matches.slice(0, 4).map((m) => <Chip variant="assist" label={shorten(m)} />)}{item.matches.length > 4 ? <Chip variant="assist" label={`+${item.matches.length - 4}`} /> : null}</View> : null}
                <View class="flex-row justify-end flex-wrap gap-2">
                  {hasUpdateUrl ? <Button variant={hasUpdate ? "tonal" : "outlined"} label={hasUpdate ? tr("立即更新", "Update Now") : tr("检查更新", "Check Update")} accessibilityLabel={tr(`${item.name} 检查更新`, `Check update for ${item.name}`)} disabled={cardBusy} onPress={() => { void handleCheckOrUpdate(item); }} /> : null}
                  <Button variant="text" label={tr("清存储", "Clear Data")} accessibilityLabel={tr(`清除 ${item.name} 存储`, `Clear storage for ${item.name}`)} disabled={cardBusy} onPress={() => { void props.manager.clearStorage(item.id).then(() => toast.set(tr(`已清除 ${item.name} 的本地存储`, `Cleared storage for ${item.name}`))); }} />
                  <Button variant="text" label={tr("卸载", "Uninstall")} accessibilityLabel={tr(`卸载 ${item.name}`, `Uninstall ${item.name}`)} disabled={cardBusy} onPress={() => uninstallTarget.set(item)} />
                </View>
              </View>
            </Card>
          );
        })}
      </Scroll>
      <Dialog open={showUrlDialog()} title={tr("从网络安装扩展", "Install Extension from URL")} accessibilityLabel={tr("从网络安装扩展对话框", "Install extension from URL dialog")} onDismiss={() => showUrlDialog.set(false)} actions={<View class="flex-row gap-2"><Button variant="text" label={tr("取消", "Cancel")} accessibilityLabel={tr("取消安装", "Cancel install")} onPress={() => showUrlDialog.set(false)} /><Button variant="filled" label={tr("开始安装", "Install")} accessibilityLabel={tr("确认开始安装", "Confirm install")} onPress={() => { void handleInstallUrl(); }} /></View>}>
        <TextField variant="outlined" value={urlInput()} label="manifest.json URL" placeholder={tr("输入 manifest.json 的 https 链接", "Enter https URL to manifest.json")} onChange={(e) => urlInput.set(e.value)} />
      </Dialog>
      <Dialog open={showManualDialog()} title={tr("新建本地站点脚本", "New Local Site Script")} accessibilityLabel={tr("新建本地脚本对话框", "New local script dialog")} onDismiss={() => showManualDialog.set(false)} actions={<View class="flex-row gap-2"><Button variant="text" label={tr("取消", "Cancel")} accessibilityLabel={tr("取消新建", "Cancel create")} onPress={() => showManualDialog.set(false)} /><Button variant="filled" label={tr("保存", "Save")} accessibilityLabel={tr("保存本地脚本", "Save local script")} onPress={() => { void handleManualSave(); }} /></View>}>
        <View class="gap-2">
          <TextField variant="outlined" value={manualId()} label={tr("扩展 ID", "Extension ID")} placeholder="site.example" onChange={(e) => manualId.set(e.value)} />
          <TextField variant="outlined" value={manualName()} label={tr("名称", "Name")} placeholder={tr("站点适配脚本", "Site Adapter")} onChange={(e) => manualName.set(e.value)} />
          <TextField variant="outlined" value={manualMatches()} label={tr("匹配规则（逗号分隔）", "Matches (comma separated)")} placeholder="*://*.example.com/*" onChange={(e) => manualMatches.set(e.value)} />
          <TextField variant="outlined" value={manualUpdateUrl()} label={tr("更新源 URL（可选）", "Update URL (optional)")} onChange={(e) => manualUpdateUrl.set(e.value)} />
          <TextField variant="outlined" value={manualJs()} label={tr("注入脚本 (JS)", "Content Script (JS)")} onChange={(e) => manualJs.set(e.value)} />
        </View>
      </Dialog>
      <Dialog open={uninstallTarget() !== null} title={tr("卸载扩展", "Uninstall Extension")} accessibilityLabel={tr("确认卸载扩展", "Confirm uninstall extension")} onDismiss={() => uninstallTarget.set(null)} actions={<View class="flex-row gap-2"><Button variant="text" label={tr("取消", "Cancel")} accessibilityLabel={tr("取消卸载", "Cancel uninstall")} onPress={() => uninstallTarget.set(null)} /><Button variant="filled" label={tr("确认卸载", "Uninstall")} accessibilityLabel={tr("确认卸载扩展", "Confirm uninstall")} onPress={() => { const t = uninstallTarget(); uninstallTarget.set(null); if (t) void props.manager.uninstall(t.id).then((ok) => { if (ok) { props.onChanged?.(); toast.set(tr(`已卸载 ${t.name}`, `Uninstalled ${t.name}`)); } }); }} /></View>}>
        <Text class="text-sm" style={{ color: c.onSurfaceVariant }}>{tr(`将删除「${uninstallTarget()?.name ?? ""}」的本地脚本目录及关联存储数据。`, `This will delete "${uninstallTarget()?.name ?? ""}" and its local extension storage.`)}</Text>
      </Dialog>
    </View>
  );
}

export interface VenireBrowserProps {
  readonly initialUrl?: string | null; readonly navigationId?: unknown;
  readonly onSendToReader: (collection: OtobanMediaCollection) => void; readonly onRequestExitBrowser?: () => void;
  readonly extensions?: readonly VenireBrowserExtension[]; readonly extensionStorage?: VenireBrowserExtensionStorage;
  readonly extensionManager?: VenireBrowserExtensionManager; readonly onExtensionMessage?: VenireExtensionMessageHandler;
  readonly cookieLookup?: (uri: string) => Promise<string | null>; readonly toolbarTrailing?: JSX.Element;
  readonly showExtensionsButton?: boolean; readonly isZh?: boolean;
}

/** 1:1 对齐 Flutter `VenireBrowser`。 */
export function VenireBrowser(props: VenireBrowserProps) {
  const c = useVenireExpressiveTheme()().colors;
  const isZh = props.isZh ?? true;
  const showExtensions = signal(false);
  const activeUrl = signal(isSafeWebUrl(props.initialUrl) ?? "about:blank");
  const deliver = async (selection: OtobanMediaCollection) => {
    if (selection.isReleased || selection.items.length === 0) { selection.release?.(); return; }
    const items: OtobanMediaItem[] = [];
    try {
      for (const item of selection.items) {
        if (!isSafeWebUrl(item.uri)) continue;
        const cookie = props.cookieLookup ? await props.cookieLookup(item.uri) : null;
        const headers = stripCookieHeaders(item.headers);
        if (cookie) headers.Cookie = cookie;
        items.push({ ...item, headers });
      }
      if (items.length > 0) props.onSendToReader({ pageUri: selection.pageUri, pageTitle: selection.pageTitle, downloadOnSend: selection.downloadOnSend, referer: selection.referer, items });
    } finally { selection.release?.(); }
  };
  const host = new VenireBrowserExtensionHostFeature({
    extensions: props.extensions ?? [],
    storage: props.extensionStorage,
    onMediaReported: (selection) => { void deliver(selection); },
    onMessage: props.onExtensionMessage,
  });
  if (showExtensions() && props.extensionManager) {
    return <VenireBrowserExtensionsPage manager={props.extensionManager} isZh={isZh} onChanged={() => host.reloadExtensions(props.extensions ?? [])} onClose={() => showExtensions.set(false)} />;
  }
  return (
    <View class="flex-1 w-full" testID="venire_browser" style={{ backgroundColor: c.surface }}>
      <Toolbar variant="docked" color="standard" accessibilityLabel={isZh ? "内置浏览器工具栏" : "Browser toolbar"}>
        <View class="flex-1 flex-row items-center justify-between gap-2 px-3">
          <Text class="flex-1 text-sm" style={{ color: c.onSurface }}>{activeUrl()}</Text>
          <View class="flex-row items-center gap-1">
            {(props.showExtensionsButton ?? true) ? <Tooltip text={isZh ? "站点扩展" : "Extensions"} placement="bottom"><IconButton testID="venire_browser_extensions_button" variant="text" size={36} accessibilityLabel={isZh ? "站点扩展" : "Extensions"} onPress={() => showExtensions.set(true)}><VenireGlyph name="puzzle" size={18} color={() => c.onSurface} /></IconButton></Tooltip> : null}
            {props.toolbarTrailing ?? null}
            {props.onRequestExitBrowser ? <IconButton variant="text" size={36} accessibilityLabel={isZh ? "退出浏览器" : "Exit browser"} onPress={props.onRequestExitBrowser}><VenireGlyph name="close" size={18} color={() => c.onSurfaceVariant} /></IconButton> : null}
          </View>
        </View>
      </Toolbar>
      <View class="flex-1 items-center justify-center p-4" style={{ backgroundColor: c.surfaceContainerLow }}>
        <Text class="text-xs" style={{ color: c.onSurfaceVariant }}>{host.available ? (isZh ? `已加载 ${host.extensions.length} 个站点扩展` : `${host.extensions.length} extension(s) active`) : (isZh ? "浏览器就绪" : "Browser ready")}</Text>
      </View>
    </View>
  );
}
