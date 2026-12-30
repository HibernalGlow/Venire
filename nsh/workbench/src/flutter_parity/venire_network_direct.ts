/**
 * 1:1 TypeScript port of:
 * - `flutter/packages/venire_network_direct/lib/src/direct_transport_policy.dart`
 * - `flutter/packages/venire_network_direct/lib/src/pixez_direct_adapter.dart`
 */

export enum DirectTransportMode {
  rhttpEch = 'rhttpEch',
  rhttpSniBypass = 'rhttpSniBypass',
  systemDirect = 'systemDirect',
  jvmConscryptFallback = 'jvmConscryptFallback',
}

export const DirectTransportModeLabels: Readonly<Record<DirectTransportMode, string>> = {
  [DirectTransportMode.rhttpEch]: 'Rust rhttp · ECH 直连',
  [DirectTransportMode.rhttpSniBypass]: 'Rust rhttp · SNI 绕过直连',
  [DirectTransportMode.systemDirect]: '系统直连 / 代理',
  [DirectTransportMode.jvmConscryptFallback]: '原版 Ptilo JVM 回退',
};
export const directTransportModeLabel = (m: DirectTransportMode): string => DirectTransportModeLabels[m];
export const directTransportModeRequiresJvm = (m: DirectTransportMode): boolean => m === DirectTransportMode.jvmConscryptFallback;
export const directTransportModeUsesRustRhttp = (m: DirectTransportMode): boolean => m === DirectTransportMode.rhttpEch || m === DirectTransportMode.rhttpSniBypass;

export enum DohProviderPreset {
  cloudflare = 'cloudflare',
  aliDns = 'aliDns',
  dnsPod = 'dnsPod',
  custom = 'custom',
}

export const DohProviderPresetLabels: Readonly<Record<DohProviderPreset, string>> = {
  [DohProviderPreset.cloudflare]: 'Cloudflare DoH',
  [DohProviderPreset.aliDns]: 'AliDNS DoH',
  [DohProviderPreset.dnsPod]: 'DNSPod DoH',
  [DohProviderPreset.custom]: '自定义 DoH',
};
export const DohProviderDefaultEndpoints: Readonly<Record<DohProviderPreset, string>> = {
  [DohProviderPreset.cloudflare]: 'https://1.1.1.1/dns-query',
  [DohProviderPreset.aliDns]: 'https://223.5.5.5/dns-query',
  [DohProviderPreset.dnsPod]: 'https://1.12.12.12/dns-query',
  [DohProviderPreset.custom]: '',
};
export const dohProviderPresetLabel = (p: DohProviderPreset): string => DohProviderPresetLabels[p];
export const dohProviderDefaultEndpoint = (p: DohProviderPreset): string => DohProviderDefaultEndpoints[p];

export interface DohAnswerRecordInit { ip: string; ttl: number; }
export class DohAnswerRecord {
  public readonly ip: string;
  public readonly ttl: number;
  constructor(init: DohAnswerRecordInit) {
    this.ip = init.ip;
    this.ttl = init.ttl;
  }
  public get isValidIpv4(): boolean {
    const parts = this.ip.split('.');
    if (parts.length !== 4) return false;
    return parts.every((seg) => /^\d+$/.test(seg) && Number.parseInt(seg, 10) >= 0 && Number.parseInt(seg, 10) <= 255);
  }
}

export interface DirectTransportConfigInit {
  mode?: DirectTransportMode;
  dohPreset?: DohProviderPreset;
  customDohUrl?: string | null;
  customHostOverrides?: Readonly<Record<string, readonly string[]>>;
  autoFallbackEchToSniBypass?: boolean;
  proxyUrl?: string | null;
}

export class DirectTransportConfig {
  public readonly mode: DirectTransportMode;
  public readonly dohPreset: DohProviderPreset;
  public readonly customDohUrl: string | null;
  public readonly customHostOverrides: Readonly<Record<string, readonly string[]>>;
  public readonly autoFallbackEchToSniBypass: boolean;
  public readonly proxyUrl: string | null;
  constructor(init: DirectTransportConfigInit = {}) {
    this.mode = init.mode ?? DirectTransportMode.rhttpSniBypass;
    this.dohPreset = init.dohPreset ?? DohProviderPreset.cloudflare;
    this.customDohUrl = init.customDohUrl ?? null;
    this.customHostOverrides = init.customHostOverrides ?? {};
    this.autoFallbackEchToSniBypass = init.autoFallbackEchToSniBypass ?? true;
    this.proxyUrl = init.proxyUrl ?? null;
  }
  public get effectiveDohEndpoint(): string {
    const trimmed = this.customDohUrl?.trim() ?? '';
    return this.dohPreset === DohProviderPreset.custom && trimmed.length > 0 ? trimmed : DohProviderDefaultEndpoints[this.dohPreset];
  }
}

export interface DirectRoutePlanInit {
  host: string;
  effectiveMode: DirectTransportMode;
  sendSni: boolean;
  useEch: boolean;
  resolvedIps: readonly string[];
  dohEndpoint: string;
  fallbackReason?: string | null;
}

export class DirectRoutePlan {
  public readonly host: string;
  public readonly effectiveMode: DirectTransportMode;
  public readonly sendSni: boolean;
  public readonly useEch: boolean;
  public readonly resolvedIps: readonly string[];
  public readonly dohEndpoint: string;
  public readonly fallbackReason: string | null;
  constructor(init: DirectRoutePlanInit) {
    this.host = init.host;
    this.effectiveMode = init.effectiveMode;
    this.sendSni = init.sendSni;
    this.useEch = init.useEch;
    this.resolvedIps = init.resolvedIps;
    this.dohEndpoint = init.dohEndpoint;
    this.fallbackReason = init.fallbackReason ?? null;
  }
}

export interface DirectRouteResolveOptions {
  host: string;
  config: DirectTransportConfig;
  dohAnswers?: readonly DohAnswerRecord[];
  echBlockedDetected?: boolean;
}

export class DirectRouteResolver {
  public static readonly defaultPixivFallbackPool: Readonly<Record<string, readonly string[]>> = {
    'app-api.pixiv.net': ['104.18.42.239', '172.64.145.17'],
    'oauth.secure.pixiv.net': ['104.18.42.239', '172.64.145.17'],
    'www.pixiv.net': ['104.18.42.239', '172.64.145.17'],
    'i.pximg.net': ['210.140.139.134', '210.140.139.133', '210.140.139.131'],
    's.pximg.net': ['210.140.139.134', '210.140.139.133'],
  };
  public readonly staticFallbackPool: Readonly<Record<string, readonly string[]>>;
  constructor(staticFallbackPool: Readonly<Record<string, readonly string[]>> = DirectRouteResolver.defaultPixivFallbackPool) {
    this.staticFallbackPool = staticFallbackPool;
  }
  public selectBestDohIps(answers: readonly DohAnswerRecord[]): string[] {
    const valid = answers.filter((a) => a.isValidIpv4).sort((a, b) => b.ttl - a.ttl);
    const seen = new Set<string>();
    const result: string[] = [];
    for (const rec of valid) {
      if (!seen.has(rec.ip)) { seen.add(rec.ip); result.push(rec.ip); }
    }
    return result;
  }
  public resolve(options: DirectRouteResolveOptions): DirectRoutePlan {
    const normalizedHost = options.host.trim().toLowerCase();
    const { config } = options;
    let mode = config.mode;
    let fallbackReason: string | null = null;
    if (mode === DirectTransportMode.rhttpEch && (options.echBlockedDetected ?? false) && config.autoFallbackEchToSniBypass) {
      mode = DirectTransportMode.rhttpSniBypass;
      fallbackReason = '检测到 ECH 握手受阻，自动切换至 Rust rhttp SNI 绕过兼容模式';
    }
    if (mode === DirectTransportMode.systemDirect || mode === DirectTransportMode.jvmConscryptFallback) {
      return new DirectRoutePlan({ host: normalizedHost, effectiveMode: mode, sendSni: true, useEch: false, resolvedIps: [], dohEndpoint: config.effectiveDohEndpoint, fallbackReason });
    }
    const customIps = config.customHostOverrides[normalizedHost];
    const dohIps = this.selectBestDohIps(options.dohAnswers ?? []);
    const poolIps = this.staticFallbackPool[normalizedHost] ?? [];
    const ips = customIps && customIps.length > 0 ? customIps : dohIps.length > 0 ? dohIps : poolIps;
    return new DirectRoutePlan({ host: normalizedHost, effectiveMode: mode, sendSni: mode === DirectTransportMode.rhttpEch, useEch: mode === DirectTransportMode.rhttpEch, resolvedIps: ips, dohEndpoint: config.effectiveDohEndpoint, fallbackReason });
  }
}

export enum PixivTransportTarget {
  appApi = 'appApi',
  oauth = 'oauth',
  web = 'web',
  image = 'image',
}
export const PixivTransportTargetSettingsFields: Readonly<Record<PixivTransportTarget, string>> = {
  [PixivTransportTarget.appApi]: 'appApiMode',
  [PixivTransportTarget.oauth]: 'oauthMode',
  [PixivTransportTarget.web]: 'webMode',
  [PixivTransportTarget.image]: 'imageMode',
};
const ALL_TARGETS: readonly PixivTransportTarget[] = [PixivTransportTarget.appApi, PixivTransportTarget.oauth, PixivTransportTarget.web, PixivTransportTarget.image];
const ALL_MODES: readonly DirectTransportMode[] = [DirectTransportMode.rhttpEch, DirectTransportMode.rhttpSniBypass, DirectTransportMode.systemDirect, DirectTransportMode.jvmConscryptFallback];
const ALL_DOH_PRESETS: readonly DohProviderPreset[] = [DohProviderPreset.cloudflare, DohProviderPreset.aliDns, DohProviderPreset.dnsPod, DohProviderPreset.custom];

export class PerTargetDirectTransportPolicy {
  private readonly _configs = new Map<PixivTransportTarget, DirectTransportConfig>();
  constructor(configs?: Partial<Record<PixivTransportTarget, DirectTransportConfig>>) {
    for (const t of ALL_TARGETS) this._configs.set(t, configs?.[t] ?? new DirectTransportConfig());
  }
  public configFor(target: PixivTransportTarget): DirectTransportConfig {
    return this._configs.get(target) ?? new DirectTransportConfig();
  }
  public withTargetConfig(target: PixivTransportTarget, config: DirectTransportConfig): PerTargetDirectTransportPolicy {
    const next: Partial<Record<PixivTransportTarget, DirectTransportConfig>> = {};
    for (const [k, v] of this._configs.entries()) next[k] = v;
    next[target] = config;
    return new PerTargetDirectTransportPolicy(next);
  }
  public toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [t, cfg] of this._configs.entries()) {
      const entry: Record<string, unknown> = { mode: cfg.mode, dohPreset: cfg.dohPreset };
      if (cfg.customDohUrl !== null) entry.customDohUrl = cfg.customDohUrl;
      if (cfg.proxyUrl !== null) entry.proxyUrl = cfg.proxyUrl;
      out[PixivTransportTargetSettingsFields[t]] = entry;
    }
    return out;
  }
  public static fromJson(json: Record<string, unknown>): PerTargetDirectTransportPolicy {
    const map: Partial<Record<PixivTransportTarget, DirectTransportConfig>> = {};
    for (const t of ALL_TARGETS) {
      const raw = json[PixivTransportTargetSettingsFields[t]];
      if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
        const rec = raw as Record<string, unknown>;
        map[t] = new DirectTransportConfig({
          mode: ALL_MODES.find((m) => m === rec.mode) ?? DirectTransportMode.rhttpSniBypass,
          dohPreset: ALL_DOH_PRESETS.find((d) => d === rec.dohPreset) ?? DohProviderPreset.cloudflare,
          customDohUrl: rec.customDohUrl != null ? String(rec.customDohUrl) : null,
          proxyUrl: rec.proxyUrl != null ? String(rec.proxyUrl) : null,
        });
      }
    }
    return new PerTargetDirectTransportPolicy(map);
  }
}

export abstract class PixezNetworkConstants {
  public static readonly appApiHost = 'app-api.pixiv.net';
  public static readonly oauthHost = 'oauth.secure.pixiv.net';
  public static readonly accountHost = 'accounts.pixiv.net';
  public static readonly imageHost = 'i.pximg.net';
  public static readonly imageStaticHost = 's.pximg.net';
  public static readonly defaultEchLookupUrl = 'https://223.5.5.5/resolve';
  public static readonly defaultDohHost = '1dot1dot1dot1.cloudflare-dns.com';
  public static readonly defaultDohIps: readonly string[] = ['104.16.248.249', '104.16.249.249'];
  public static readonly echEdgeIps: readonly string[] = ['104.18.10.118', '104.18.11.118'];
  public static readonly defaultCompatHostMap: Readonly<Record<string, string>> = {
    [PixezNetworkConstants.appApiHost]: '104.18.42.239',
    [PixezNetworkConstants.oauthHost]: '104.18.42.239',
    [PixezNetworkConstants.imageHost]: '210.140.139.134',
    [PixezNetworkConstants.imageStaticHost]: '210.140.139.134',
  };
  public static readonly queryHosts: readonly string[] = [
    PixezNetworkConstants.imageHost, PixezNetworkConstants.imageStaticHost,
    PixezNetworkConstants.appApiHost, PixezNetworkConstants.oauthHost,
  ];
}

const VALID_PROXY_SCHEMES = new Set(['http', 'https', 'socks5', 'socks5h']);
const parseUrlPort = (url: URL, scheme: string): number =>
  url.port.length > 0 ? Number.parseInt(url.port, 10) : scheme === 'http' ? 80 : scheme === 'https' ? 443 : 0;

export abstract class PixezUrlValidators {
  public static isValidProxyUrl(value: string): boolean {
    if (/\s/.test(value) || value.includes('?') || value.includes('#')) return false;
    const m = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//.exec(value);
    if (!m) return false;
    const scheme = m[1].toLowerCase();
    if (!VALID_PROXY_SCHEMES.has(scheme)) return false;
    try {
      const normalized = scheme === 'http' || scheme === 'https' ? value : `http://${value.slice(m[0].length)}`;
      const url = new URL(normalized);
      const port = parseUrlPort(url, scheme);
      return url.hostname.length > 0 && port > 0 && port <= 65535;
    } catch { return false; }
  }
  public static isValidEchLookupUrl(value: string): boolean {
    if (/\s/.test(value) || value.includes('#')) return false;
    try {
      const url = new URL(value);
      const port = parseUrlPort(url, 'https');
      return url.protocol === 'https:' && url.hostname.length > 0 && port > 0 && port <= 65535 && url.username === '' && url.password === '';
    } catch { return false; }
  }
}

export class PixezHoster {
  private readonly _dynamicMap = new Map<string, string>();
  constructor(initialOverrides?: Readonly<Record<string, string>>) {
    if (initialOverrides) { for (const [k, v] of Object.entries(initialOverrides)) this._dynamicMap.set(k, v); }
  }
  public api(): string { return this._dynamicMap.get(PixezNetworkConstants.appApiHost) ?? PixezNetworkConstants.defaultCompatHostMap[PixezNetworkConstants.appApiHost]; }
  public oauth(): string { return this._dynamicMap.get(PixezNetworkConstants.oauthHost) ?? PixezNetworkConstants.defaultCompatHostMap[PixezNetworkConstants.oauthHost]; }
  public iPximgNet(): string { return this._dynamicMap.get(PixezNetworkConstants.imageHost) ?? PixezNetworkConstants.defaultCompatHostMap[PixezNetworkConstants.imageHost]; }
  public sPximgNet(): string { return this._dynamicMap.get(PixezNetworkConstants.imageStaticHost) ?? PixezNetworkConstants.defaultCompatHostMap[PixezNetworkConstants.imageStaticHost]; }
  public compatibleIpFor(host: string): string | null {
    const n = host.trim().toLowerCase();
    if (n === PixezNetworkConstants.appApiHost) return this.api();
    if (n === PixezNetworkConstants.oauthHost) return this.oauth();
    if (n === PixezNetworkConstants.imageHost) return this.iPximgNet();
    if (n === PixezNetworkConstants.imageStaticHost) return this.sPximgNet();
    return this._dynamicMap.get(n) ?? null;
  }
  public updateFromDohAnswers(host: string, answers: readonly DohAnswerRecord[]): string | null {
    const best = new DirectRouteResolver().selectBestDohIps(answers);
    if (best.length === 0) return null;
    this._dynamicMap.set(host.trim().toLowerCase(), best[0]);
    return best[0];
  }
  public static parseDohJson(rawJson: string): DohAnswerRecord[] {
    const decoded: unknown = JSON.parse(rawJson);
    if (decoded === null || typeof decoded !== 'object' || Array.isArray(decoded)) return [];
    const rawAnswers = (decoded as Record<string, unknown>).Answer;
    if (!Array.isArray(rawAnswers)) return [];
    const records: DohAnswerRecord[] = [];
    for (const item of rawAnswers) {
      if (item === null || typeof item !== 'object' || Array.isArray(item)) continue;
      const entry = item as Record<string, unknown>;
      const ttl = entry.TTL ?? entry.ttl;
      if (typeof entry.data === 'string' && typeof ttl === 'number' && Number.isFinite(ttl)) {
        records.push(new DohAnswerRecord({ ip: entry.data.trim(), ttl: Math.trunc(ttl) }));
      }
    }
    return records;
  }
  public exportOverrides(): Readonly<Record<string, string>> {
    const out: Record<string, string> = {};
    for (const [k, v] of this._dynamicMap.entries()) out[k] = v;
    return Object.freeze(out);
  }
}

export interface PixezRhttpClientSpecInit {
  enableEch: boolean;
  requireEch: boolean;
  echLookupUrl?: string | null;
  proxyUrl?: string | null;
  verifyCertificates: boolean;
  sendSni: boolean;
  staticDnsOverrides?: Readonly<Record<string, readonly string[]>>;
  useDynamicCompatResolver?: boolean;
}
export class PixezRhttpClientSpec {
  public readonly enableEch: boolean;
  public readonly requireEch: boolean;
  public readonly echLookupUrl: string | null;
  public readonly proxyUrl: string | null;
  public readonly verifyCertificates: boolean;
  public readonly sendSni: boolean;
  public readonly staticDnsOverrides: Readonly<Record<string, readonly string[]>>;
  public readonly useDynamicCompatResolver: boolean;
  constructor(init: PixezRhttpClientSpecInit) {
    this.enableEch = init.enableEch;
    this.requireEch = init.requireEch;
    this.echLookupUrl = init.echLookupUrl ?? null;
    this.proxyUrl = init.proxyUrl ?? null;
    this.verifyCertificates = init.verifyCertificates;
    this.sendSni = init.sendSni;
    this.staticDnsOverrides = init.staticDnsOverrides ?? {};
    this.useDynamicCompatResolver = init.useDynamicCompatResolver ?? false;
  }
}

export abstract class PixezDirectSettingsBuilder {
  public static forHost(_host: string, mode: DirectTransportMode, options: { echLookupUrl?: string | null; proxyUrl?: string | null } = {}): PixezRhttpClientSpec | null {
    const validProxy = options.proxyUrl != null && PixezUrlValidators.isValidProxyUrl(options.proxyUrl) ? options.proxyUrl : null;
    if (mode === DirectTransportMode.systemDirect || mode === DirectTransportMode.jvmConscryptFallback) {
      return validProxy === null ? null : new PixezRhttpClientSpec({ enableEch: false, requireEch: false, proxyUrl: validProxy, verifyCertificates: true, sendSni: true });
    }
    if (mode === DirectTransportMode.rhttpEch) {
      const validEch = options.echLookupUrl != null && PixezUrlValidators.isValidEchLookupUrl(options.echLookupUrl)
        ? options.echLookupUrl : PixezNetworkConstants.defaultEchLookupUrl;
      return new PixezRhttpClientSpec({
        enableEch: true, requireEch: true, echLookupUrl: validEch, proxyUrl: validProxy, verifyCertificates: true, sendSni: true,
        staticDnsOverrides: {
          [PixezNetworkConstants.appApiHost]: PixezNetworkConstants.echEdgeIps,
          [PixezNetworkConstants.oauthHost]: PixezNetworkConstants.echEdgeIps,
          [PixezNetworkConstants.accountHost]: PixezNetworkConstants.echEdgeIps,
        },
      });
    }
    return PixezDirectSettingsBuilder.compatible({ proxyUrl: validProxy });
  }
  public static forImages(host: string | null | undefined, mode: DirectTransportMode, options: { proxyUrl?: string | null } = {}): PixezRhttpClientSpec | null {
    const validProxy = options.proxyUrl != null && PixezUrlValidators.isValidProxyUrl(options.proxyUrl) ? options.proxyUrl : null;
    if (mode === DirectTransportMode.systemDirect || mode === DirectTransportMode.jvmConscryptFallback || host !== PixezNetworkConstants.imageHost) {
      return validProxy === null ? null : new PixezRhttpClientSpec({ enableEch: false, requireEch: false, proxyUrl: validProxy, verifyCertificates: true, sendSni: true });
    }
    return PixezDirectSettingsBuilder.compatible({ proxyUrl: validProxy });
  }
  public static compatible(options: { proxyUrl?: string | null } = {}): PixezRhttpClientSpec {
    return new PixezRhttpClientSpec({ enableEch: false, requireEch: false, proxyUrl: options.proxyUrl ?? null, verifyCertificates: false, sendSni: false, useDynamicCompatResolver: true });
  }
}

export interface DirectProbeResultInit {
  host: string;
  ok: boolean;
  resolvedIps: readonly string[];
  latencyMs: number;
  message: string;
}
export class DirectProbeResult {
  public readonly host: string;
  public readonly ok: boolean;
  public readonly resolvedIps: readonly string[];
  public readonly latencyMs: number;
  public readonly message: string;
  constructor(init: DirectProbeResultInit) {
    this.host = init.host;
    this.ok = init.ok;
    this.resolvedIps = init.resolvedIps;
    this.latencyMs = init.latencyMs;
    this.message = init.message;
  }
}

export class PixezDohClient {
  public readonly endpoint: string;
  constructor(endpoint: string = PixezNetworkConstants.defaultEchLookupUrl) {
    this.endpoint = endpoint;
  }
  public async queryHost(host: string, options: { timeoutMs?: number; fetchImpl?: typeof fetch } = {}): Promise<DirectProbeResult> {
    const startedAt = Date.now();
    const timeoutMs = options.timeoutMs ?? 6000;
    const fetchFn = options.fetchImpl ?? globalThis.fetch;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const uri = new URL(this.endpoint);
      uri.searchParams.set('name', host);
      uri.searchParams.set('type', 'A');
      const resp = await fetchFn(uri.toString(), { method: 'GET', headers: { accept: 'application/dns-json' }, signal: controller.signal });
      const body = await resp.text();
      const latencyMs = Date.now() - startedAt;
      if (resp.status !== 200) {
        return new DirectProbeResult({ host, ok: false, resolvedIps: [], latencyMs, message: `DoH HTTP ${resp.status}` });
      }
      const ips = new DirectRouteResolver().selectBestDohIps(PixezHoster.parseDohJson(body));
      return new DirectProbeResult({
        host, ok: ips.length > 0, resolvedIps: ips, latencyMs,
        message: ips.length > 0 ? `DoH 解析成功 (${latencyMs}ms): ${ips.join(', ')}` : 'DoH 返回无有效 IPv4 记录',
      });
    } catch (error) {
      return new DirectProbeResult({ host, ok: false, resolvedIps: [], latencyMs: Date.now() - startedAt, message: `DoH 查询失败: ${String(error)}` });
    } finally {
      clearTimeout(timer);
    }
  }
}
