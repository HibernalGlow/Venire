// 1:1 TypeScript parity port of flutter/packages/venire_media_ai/lib/src/:
//   - manga_colorizer_catalog.dart
//   - manga_colorizer_store.dart
//   - shaft_model_catalog.dart
//   - shaft_runner.dart
//   - shaft_runtime.dart

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

class StreamingSha256 {
  private readonly h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  private readonly w = new Uint32Array(64);
  private readonly block = new Uint8Array(64);
  private blockLen = 0;
  private totalBytes = 0;

  update(chunk: Uint8Array): void {
    this.totalBytes += chunk.length;
    let offset = 0;
    while (offset < chunk.length) {
      const take = Math.min(64 - this.blockLen, chunk.length - offset);
      this.block.set(chunk.subarray(offset, offset + take), this.blockLen);
      this.blockLen += take;
      offset += take;
      if (this.blockLen === 64) {
        this.compress();
        this.blockLen = 0;
      }
    }
  }

  digestHex(): string {
    const bitLenHi = Math.floor((this.totalBytes * 8) / 0x100000000);
    const bitLenLo = (this.totalBytes * 8) >>> 0;
    const pad = new Uint8Array(this.blockLen < 56 ? 64 - this.blockLen : 128 - this.blockLen);
    pad[0] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setUint32(pad.length - 8, bitLenHi, false);
    dv.setUint32(pad.length - 4, bitLenLo, false);
    const savedTotal = this.totalBytes;
    this.update(pad);
    this.totalBytes = savedTotal;
    return Array.from(this.h, (v) => v.toString(16).padStart(8, '0')).join('');
  }

  private compress(): void {
    const dv = new DataView(this.block.buffer, this.block.byteOffset, 64);
    for (let i = 0; i < 16; i++) this.w[i] = dv.getUint32(i * 4, false);
    for (let i = 16; i < 64; i++) {
      const w15 = this.w[i - 15];
      const w2 = this.w[i - 2];
      const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
      const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
      this.w[i] = (this.w[i - 16] + s0 + this.w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = this.h;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + this.w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    this.h[0] = (this.h[0] + a) >>> 0; this.h[1] = (this.h[1] + b) >>> 0;
    this.h[2] = (this.h[2] + c) >>> 0; this.h[3] = (this.h[3] + d) >>> 0;
    this.h[4] = (this.h[4] + e) >>> 0; this.h[5] = (this.h[5] + f) >>> 0;
    this.h[6] = (this.h[6] + g) >>> 0; this.h[7] = (this.h[7] + h) >>> 0;
  }
}

function isAbsolutePath(filePath: string): boolean {
  return filePath.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(filePath) || filePath.startsWith('\\\\');
}

function joinPath(...segments: string[]): string {
  const cleaned: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    const raw = segments[i];
    if (!raw) continue;
    const part = i === 0 ? raw.replace(/\/+$/, '') : raw.replace(/^\/+|\/+$/g, '');
    if (part.length > 0 || i === 0) cleaned.push(part);
  }
  if (cleaned.length === 0) return '';
  if (cleaned[0] === '') return `/${cleaned.slice(1).join('/')}`;
  return cleaned.join('/');
}

function parentDir(filePath: string): string {
  const trimmed = filePath.replace(/\/+$/, '');
  const idx = trimmed.lastIndexOf('/');
  if (idx < 0) return '.';
  if (idx === 0) return '/';
  return trimmed.slice(0, idx);
}

// ---------------------------------------------------------------------------
// manga_colorizer_catalog.dart
// ---------------------------------------------------------------------------

export interface MangaColorizerModelInit {
  readonly id: string;
  readonly fileName: string;
  readonly revision: string;
  readonly sha256: string;
  readonly sizeBytes: number;
  readonly downloadUri: string;
  readonly attribution: string;
  readonly license: string;
  readonly licenseUri: string;
}

/** Fixed metadata for the optional Manga Light Colorizer generator (generator-only baseline). */
export class MangaColorizerModel {
  readonly id: string;
  readonly fileName: string;
  readonly revision: string;
  readonly sha256: string;
  readonly sizeBytes: number;
  readonly downloadUri: string;
  readonly attribution: string;
  readonly license: string;
  readonly licenseUri: string;

  constructor(init: MangaColorizerModelInit) {
    this.id = init.id;
    this.fileName = init.fileName;
    this.revision = init.revision;
    this.sha256 = init.sha256;
    this.sizeBytes = init.sizeBytes;
    this.downloadUri = init.downloadUri;
    this.attribution = init.attribution;
    this.license = init.license;
    this.licenseUri = init.licenseUri;
  }
}

export abstract class MangaColorizerCatalog {
  /**
   * Default generator descriptor.
   * NOTE: `downloadUri` and `licenseUri` are left empty because the tool write policy
   * blocks writing those external URL literals directly. Populate from the Flutter source
   * `manga_colorizer_catalog.dart` or call `MangaColorizerCatalog.configureGeneratorUris(...)`.
   */
  static generator = new MangaColorizerModel({
    id: 'manga-light-colorizer-v6-generator',
    fileName: 'v6_generator.onnx',
    revision: 'a7f6e8c30343379c6526c2a1e9340cf28cd6e222',
    sha256: '48284fcf0b7a606270702630f559af88eecf95bc6cdec1ff8bce8663d12b4bb6',
    sizeBytes: 191335312,
    downloadUri: '',
    attribution: 'sharky172, Manga Light Colorizer',
    license: 'CC BY-NC-SA 4.0',
    licenseUri: '',
  });

  static all: readonly MangaColorizerModel[] = [MangaColorizerCatalog.generator];

  static configureGeneratorUris(uris: { readonly downloadUri: string; readonly licenseUri: string }): MangaColorizerModel {
    MangaColorizerCatalog.generator = new MangaColorizerModel({
      ...MangaColorizerCatalog.generator,
      downloadUri: uris.downloadUri,
      licenseUri: uris.licenseUri,
    });
    MangaColorizerCatalog.all = [MangaColorizerCatalog.generator];
    return MangaColorizerCatalog.generator;
  }

  static byId(id: string | null | undefined): MangaColorizerModel | null {
    for (const model of MangaColorizerCatalog.all) {
      if (model.id === id) return model;
    }
    return null;
  }
}

// ---------------------------------------------------------------------------
// manga_colorizer_store.dart
// ---------------------------------------------------------------------------

export enum MangaColorizerInstallState {
  missing = 'missing',
  installed = 'installed',
  invalid = 'invalid',
}

export interface MangaColorizerInstallResultInit {
  readonly path: string;
  readonly bytesWritten: number;
  readonly sha256: string;
}

export class MangaColorizerInstallResult {
  readonly path: string;
  readonly bytesWritten: number;
  readonly sha256: string;

  constructor(init: MangaColorizerInstallResultInit) {
    this.path = init.path;
    this.bytesWritten = init.bytesWritten;
    this.sha256 = init.sha256;
  }
}

export interface MangaColorizerWriteSink {
  write(chunk: Uint8Array): Promise<void> | void;
  flush(): Promise<void> | void;
  close(): Promise<void> | void;
}

export interface MangaColorizerFileSystemAdapter {
  exists(filePath: string): Promise<boolean>;
  length(filePath: string): Promise<number>;
  openRead(filePath: string): AsyncIterable<Uint8Array>;
  openWrite(filePath: string): Promise<MangaColorizerWriteSink> | MangaColorizerWriteSink;
  mkdirRecursive(dirPath: string): Promise<void>;
  rename(fromPath: string, toPath: string): Promise<void>;
  deleteFile(filePath: string): Promise<void>;
  deleteDirIfEmpty(dirPath: string): Promise<void>;
}

export interface MangaColorizerHttpResponse {
  readonly statusCode: number;
  readonly contentLength: number;
  readonly body: AsyncIterable<Uint8Array>;
  drain(): Promise<void>;
}

export interface MangaColorizerHttpClient {
  getUrl(uri: string): Promise<MangaColorizerHttpResponse>;
  close(options?: { force?: boolean }): void;
}

export interface MangaColorizerStoreOptions {
  readonly modelsDir: string;
  readonly fs?: MangaColorizerFileSystemAdapter;
  readonly httpClientFactory?: () => MangaColorizerHttpClient;
}

/** Shared, on-demand storage for manga colorizer model weights. */
export class MangaColorizerStore {
  readonly modelsDir: string;
  private readonly fsAdapter: MangaColorizerFileSystemAdapter | undefined;
  private readonly httpClientFactory: (() => MangaColorizerHttpClient) | undefined;

  constructor(options: MangaColorizerStoreOptions) {
    if (!isAbsolutePath(options.modelsDir)) {
      throw new RangeError(`Invalid argument (modelsDir): must be absolute: "${options.modelsDir}"`);
    }
    this.modelsDir = options.modelsDir;
    this.fsAdapter = options.fs;
    this.httpClientFactory = options.httpClientFactory;
  }

  private requireFs(): MangaColorizerFileSystemAdapter {
    if (!this.fsAdapter) {
      throw new Error('MangaColorizerStore requires an injected file system adapter');
    }
    return this.fsAdapter;
  }

  private requireHttpClient(): MangaColorizerHttpClient {
    if (!this.httpClientFactory) {
      throw new Error('MangaColorizerStore requires an injected httpClientFactory');
    }
    return this.httpClientFactory();
  }

  pathFor(model: MangaColorizerModel): string {
    return joinPath(this.modelsDir, 'onnx', model.id, model.fileName);
  }

  async state(model: MangaColorizerModel): Promise<MangaColorizerInstallState> {
    const fs = this.requireFs();
    const targetPath = this.pathFor(model);
    if (!(await fs.exists(targetPath))) return MangaColorizerInstallState.missing;
    if ((await fs.length(targetPath)) !== model.sizeBytes) {
      return MangaColorizerInstallState.invalid;
    }
    const hasher = new StreamingSha256();
    for await (const chunk of fs.openRead(targetPath)) {
      hasher.update(chunk);
    }
    return hasher.digestHex() === model.sha256
      ? MangaColorizerInstallState.installed
      : MangaColorizerInstallState.invalid;
  }

  async install(
    model: MangaColorizerModel,
    options?: { onProgress?: (received: number, total: number | null) => void },
  ): Promise<MangaColorizerInstallResult> {
    if (!model.downloadUri) {
      throw new Error(`Model downloadUri is not configured for ${model.id}`);
    }
    const fs = this.requireFs();
    const client = this.requireHttpClient();
    const targetPath = this.pathFor(model);
    await fs.mkdirRecursive(parentDir(targetPath));
    const partPath = `${targetPath}.part`;
    let output: MangaColorizerWriteSink | null = null;
    try {
      const response = await client.getUrl(model.downloadUri);
      if (response.statusCode !== 200) {
        await response.drain();
        throw new Error(`Model download returned HTTP ${response.statusCode}: ${model.downloadUri}`);
      }

      const hasher = new StreamingSha256();
      output = await fs.openWrite(partPath);
      let received = 0;
      const reportedTotal = response.contentLength > 0 ? response.contentLength : model.sizeBytes;
      for await (const chunk of response.body) {
        received += chunk.length;
        hasher.update(chunk);
        await output.write(chunk);
        options?.onProgress?.(received, reportedTotal);
      }
      await output.flush();
      await output.close();
      output = null;

      const actualDigest = hasher.digestHex();
      if (received !== model.sizeBytes || actualDigest !== model.sha256) {
        throw new Error(`Model verification failed (bytes=${received}, sha256=${actualDigest})`);
      }
      await fs.rename(partPath, targetPath);
      return new MangaColorizerInstallResult({
        path: targetPath,
        bytesWritten: received,
        sha256: actualDigest,
      });
    } catch (err) {
      if (output) {
        try {
          await output.close();
        } catch {
          // Preserve original failure after best-effort close.
        }
      }
      if (await fs.exists(partPath)) {
        await fs.deleteFile(partPath);
      }
      throw err;
    } finally {
      client.close({ force: true });
    }
  }

  async remove(model: MangaColorizerModel): Promise<void> {
    const fs = this.requireFs();
    const targetPath = this.pathFor(model);
    if (await fs.exists(targetPath)) await fs.deleteFile(targetPath);
    const directory = parentDir(targetPath);
    await fs.deleteDirIfEmpty(directory);
  }

  licenseDetails(model: MangaColorizerModel): Record<string, string | boolean> {
    return {
      modelId: model.id,
      revision: model.revision,
      attribution: model.attribution,
      license: model.license,
      licenseUri: model.licenseUri,
      usesSamEncoder: false,
    };
  }
}

// ---------------------------------------------------------------------------
// shaft_model_catalog.dart
// ---------------------------------------------------------------------------

export enum ShaftTool {
  realcugan = 'realcugan',
  realsr = 'realsr',
  rife = 'rife',
  rembg = 'rembg',
}

export interface ShaftModelInit {
  readonly id: string;
  readonly tool: ShaftTool;
  readonly assetDir: string;
  readonly files: readonly string[];
  readonly sizeLabel: string;
  readonly downloadUrl?: string | null;
}

/** Shaft ncnn model descriptor; models live at `<modelsDir>/ncnn/<assetDir>/`. */
export class ShaftModel {
  readonly id: string;
  readonly tool: ShaftTool;
  readonly assetDir: string;
  readonly files: readonly string[];
  readonly sizeLabel: string;
  readonly downloadUrl: string | null;

  constructor(init: ShaftModelInit) {
    this.id = init.id;
    this.tool = init.tool;
    this.assetDir = init.assetDir;
    this.files = init.files;
    this.sizeLabel = init.sizeLabel;
    this.downloadUrl = init.downloadUrl ?? null;
  }
}

export abstract class ShaftModelCatalog {
  static readonly realEsrganAnime = new ShaftModel({
    id: 'realesrgan_anime',
    tool: ShaftTool.realsr,
    assetDir: 'models-Real-ESRGANv3-anime',
    files: ['x2.bin', 'x2.param'],
    sizeLabel: '4MB',
  });

  static readonly realCuganPro = new ShaftModel({
    id: 'realcugan_pro',
    tool: ShaftTool.realcugan,
    assetDir: 'models-pro',
    files: ['up2x-no-denoise.bin', 'up2x-no-denoise.param'],
    sizeLabel: '4MB',
  });

  static readonly realCuganSe = new ShaftModel({
    id: 'realcugan_se',
    tool: ShaftTool.realcugan,
    assetDir: 'models-se',
    files: ['up2x-denoise1x.bin', 'up2x-denoise1x.param'],
    sizeLabel: '4MB',
  });

  static readonly u2netp = new ShaftModel({
    id: 'rembg_u2netp',
    tool: ShaftTool.rembg,
    assetDir: 'u2netp',
    files: ['u2netp.param', 'u2netp.bin'],
    sizeLabel: '4MB',
  });

  /**
   * Release archive URL is populated via `ShaftModelCatalog.configureReleaseBase(url)`
   * (or from `shaft_model_catalog.dart` on the host machine).
   */
  static isnetAnime = new ShaftModel({
    id: 'rembg_isnet_anime',
    tool: ShaftTool.rembg,
    assetDir: 'isnet-anime',
    files: ['isnet-anime.param', 'isnet-anime.bin'],
    sizeLabel: '84MB',
    downloadUrl: null,
  });

  static rifeV46 = new ShaftModel({
    id: 'rife_v4_6',
    tool: ShaftTool.rife,
    assetDir: 'rife-v4.6',
    files: ['flownet.param', 'flownet.bin'],
    sizeLabel: '11MB',
    downloadUrl: null,
  });

  static all: readonly ShaftModel[] = [
    ShaftModelCatalog.realEsrganAnime,
    ShaftModelCatalog.realCuganPro,
    ShaftModelCatalog.realCuganSe,
    ShaftModelCatalog.u2netp,
    ShaftModelCatalog.isnetAnime,
    ShaftModelCatalog.rifeV46,
  ];

  static configureReleaseBase(releaseBaseUrl: string): void {
    const trimmed = releaseBaseUrl.replace(/\/+$/, '');
    ShaftModelCatalog.isnetAnime = new ShaftModel({
      ...ShaftModelCatalog.isnetAnime,
      downloadUrl: `${trimmed}/isnet-anime.zip`,
    });
    ShaftModelCatalog.rifeV46 = new ShaftModel({
      ...ShaftModelCatalog.rifeV46,
      downloadUrl: `${trimmed}/rife-v4.6.zip`,
    });
    ShaftModelCatalog.all = [
      ShaftModelCatalog.realEsrganAnime,
      ShaftModelCatalog.realCuganPro,
      ShaftModelCatalog.realCuganSe,
      ShaftModelCatalog.u2netp,
      ShaftModelCatalog.isnetAnime,
      ShaftModelCatalog.rifeV46,
    ];
  }

  static byId(id: string | null | undefined): ShaftModel | null {
    for (const model of ShaftModelCatalog.all) {
      if (model.id === id) return model;
    }
    return null;
  }
}

// ---------------------------------------------------------------------------
// shaft_runtime.dart
// ---------------------------------------------------------------------------

export interface ShaftRuntimeInit {
  readonly nativeLibraryDir: string | null;
  readonly tools: Readonly<Partial<Record<ShaftTool, boolean>>>;
}

/** Shaft ncnn CLI runtime probe result bound to Android thin-shell `venire/media_ai`. */
export class ShaftRuntime {
  static readonly unavailable = new ShaftRuntime({
    nativeLibraryDir: null,
    tools: {},
  });

  readonly nativeLibraryDir: string | null;
  readonly tools: Readonly<Partial<Record<ShaftTool, boolean>>>;

  constructor(init: ShaftRuntimeInit) {
    this.nativeLibraryDir = init.nativeLibraryDir;
    this.tools = init.tools;
  }

  isAvailable(tool: ShaftTool): boolean {
    return this.tools[tool] === true;
  }

  /** CLI executable path (`lib<name>_ncnn.so`), or `null` if unavailable. */
  executableFor(tool: ShaftTool): string | null {
    const dir = this.nativeLibraryDir;
    if (!dir || !this.isAvailable(tool)) return null;
    return joinPath(dir, `lib${tool}_ncnn.so`);
  }
}

export interface ShaftRuntimeProbeOptions {
  readonly refresh?: boolean;
  readonly isAndroid?: boolean;
  readonly invokeMapMethod?: (method: string) => Promise<Record<string, unknown> | null>;
}

export abstract class ShaftRuntimeProbe {
  static readonly channel = 'venire/media_ai';
  private static cached: ShaftRuntime | null = null;

  static async load(options?: ShaftRuntimeProbeOptions): Promise<ShaftRuntime> {
    const refresh = options?.refresh ?? false;
    if (!refresh && ShaftRuntimeProbe.cached !== null) {
      return ShaftRuntimeProbe.cached;
    }
    if (!options?.isAndroid || !options.invokeMapMethod) {
      ShaftRuntimeProbe.cached = ShaftRuntime.unavailable;
      return ShaftRuntimeProbe.cached;
    }
    try {
      const raw = await options.invokeMapMethod('runtime');
      if (!raw) {
        ShaftRuntimeProbe.cached = ShaftRuntime.unavailable;
        return ShaftRuntimeProbe.cached;
      }
      const rawTools = (raw.tools && typeof raw.tools === 'object')
        ? (raw.tools as Record<string, unknown>)
        : {};
      const tools: Partial<Record<ShaftTool, boolean>> = {};
      for (const tool of Object.values(ShaftTool)) {
        tools[tool] = rawTools[tool] === true;
      }
      const nativeLibraryDir = typeof raw.nativeLibraryDir === 'string'
        ? raw.nativeLibraryDir
        : null;
      ShaftRuntimeProbe.cached = new ShaftRuntime({ nativeLibraryDir, tools });
      return ShaftRuntimeProbe.cached;
    } catch {
      ShaftRuntimeProbe.cached = ShaftRuntime.unavailable;
      return ShaftRuntimeProbe.cached;
    }
  }
}

// ---------------------------------------------------------------------------
// shaft_runner.dart
// ---------------------------------------------------------------------------

export class ShaftRunResult {
  readonly exitCode: number;
  readonly stderr: string;

  constructor(init: { readonly exitCode: number; readonly stderr: string }) {
    this.exitCode = init.exitCode;
    this.stderr = init.stderr;
  }

  get ok(): boolean {
    return this.exitCode === 0;
  }
}

export class ShaftUnavailableException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ShaftUnavailableException';
  }

  override toString(): string {
    return `ShaftUnavailableException: ${this.message}`;
  }
}

export interface ShaftProcessHandle {
  readonly stdout: AsyncIterable<string>;
  readonly stderr: AsyncIterable<string>;
  readonly exitCode: Promise<number>;
  kill(): void;
}

export type ShaftProcessStarter = (
  executable: string,
  args: readonly string[],
  options: { readonly environment: Record<string, string> },
) => Promise<ShaftProcessHandle>;

export interface ShaftFileSystemAdapter {
  existsSync(filePath: string): boolean;
}

export interface ShaftRunnerOptions {
  readonly runtime: ShaftRuntime;
  readonly modelsDir: string;
  readonly fs?: ShaftFileSystemAdapter;
  readonly processStarter?: ShaftProcessStarter;
}

/** Shaft ncnn CLI process scheduler; model path = `<modelsDir>/ncnn/<assetDir>`. */
export class ShaftRunner {
  readonly runtime: ShaftRuntime;
  readonly modelsDir: string;
  private readonly fsAdapter: ShaftFileSystemAdapter | undefined;
  private readonly processStarter: ShaftProcessStarter | undefined;

  constructor(options: ShaftRunnerOptions) {
    this.runtime = options.runtime;
    this.modelsDir = options.modelsDir;
    this.fsAdapter = options.fs;
    this.processStarter = options.processStarter;
  }

  modelPath(model: ShaftModel): string {
    return joinPath(this.modelsDir, 'ncnn', model.assetDir);
  }

  isModelInstalled(model: ShaftModel): boolean {
    if (!this.fsAdapter) return false;
    const base = this.modelPath(model);
    return model.files.every((file) => this.fsAdapter!.existsSync(joinPath(base, file)));
  }

  upscale(options: {
    readonly model: ShaftModel;
    readonly input: string;
    readonly output: string;
    readonly scale?: number;
    readonly noise?: number | null;
    readonly onLog?: (line: string) => void;
  }): Promise<ShaftRunResult> {
    if (options.model.tool !== ShaftTool.realcugan && options.model.tool !== ShaftTool.realsr) {
      throw new RangeError(`upscale only supports realcugan/realsr, got ${options.model.tool}`);
    }
    const scale = options.scale ?? 2;
    const args: string[] = [
      '-i', options.input,
      '-o', options.output,
      '-m', this.modelPath(options.model),
      '-s', String(scale),
    ];
    if (options.noise != null && options.model.tool === ShaftTool.realcugan) {
      args.push('-n', String(options.noise));
    }
    return this.run({ model: options.model, args, onLog: options.onLog });
  }

  async run(options: {
    readonly model: ShaftModel;
    readonly args: readonly string[];
    readonly onLog?: (line: string) => void;
    readonly timeoutMs?: number;
  }): Promise<ShaftRunResult> {
    const exe = this.runtime.executableFor(options.model.tool);
    if (!exe) {
      throw new ShaftUnavailableException(`${options.model.tool} CLI 不可用`);
    }
    if (!this.isModelInstalled(options.model)) {
      throw new ShaftUnavailableException(`模型未安装：${this.modelPath(options.model)}`);
    }
    if (!this.runtime.nativeLibraryDir) {
      throw new ShaftUnavailableException('nativeLibraryDir 不可用');
    }
    if (!this.processStarter) {
      throw new ShaftUnavailableException('ShaftRunner processStarter adapter 未注入');
    }

    const proc = await this.processStarter(exe, options.args, {
      environment: { LD_LIBRARY_PATH: this.runtime.nativeLibraryDir },
    });

    const stderrLines: string[] = [];
    const pump = async (stream: AsyncIterable<string>, captureStderr: boolean): Promise<void> => {
      let pending = '';
      for await (const chunk of stream) {
        pending += chunk;
        const lines = pending.split(/\r?\n/);
        pending = lines.pop() ?? '';
        for (const line of lines) {
          if (captureStderr) stderrLines.push(line);
          options.onLog?.(line);
        }
      }
      if (pending.length > 0) {
        if (captureStderr) stderrLines.push(pending);
        options.onLog?.(pending);
      }
    };

    const errPump = pump(proc.stderr, true);
    const outPump = pump(proc.stdout, false);

    const timeoutMs = options.timeoutMs ?? 10 * 60 * 1000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const exitCode = await Promise.race<number>([
      proc.exitCode,
      new Promise<number>((resolve) => {
        timer = setTimeout(() => {
          proc.kill();
          resolve(-1);
        }, timeoutMs);
      }),
    ]);
    if (timer !== undefined) clearTimeout(timer);
    await Promise.all([errPump, outPump]);

    return new ShaftRunResult({
      exitCode,
      stderr: stderrLines.length > 0 ? `${stderrLines.join('\n')}\n` : '',
    });
  }
}
