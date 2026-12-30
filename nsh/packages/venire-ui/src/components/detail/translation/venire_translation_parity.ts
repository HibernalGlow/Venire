/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_translation/lib/src/`:
 * - `text_translation.dart`
 * - `rust_text_translator.dart`
 * - `apple_system_translator.dart`
 * - `android_mlkit_translator.dart`
 */

export class TranslationRequest {
  readonly texts: readonly string[];
  readonly source?: string;
  readonly target: string;

  constructor(params: {
    texts: Iterable<string>;
    source?: string | null;
    target: string;
  }) {
    this.texts = Object.freeze(Array.from(params.texts));
    this.source = params.source ?? undefined;
    this.target = params.target;
  }

  toJson(): Record<string, unknown> {
    const json: Record<string, unknown> = {
      texts: this.texts,
      target: this.target,
    };
    if (this.source !== undefined) {
      json.source = this.source;
    }
    return json;
  }
}

export type TranslationBackend = (
  request: TranslationRequest,
) => Promise<string[]>;

export enum TranslationFailure {
  unavailable = 'unavailable',
  needsLanguagePack = 'needsLanguagePack',
  unsupported = 'unsupported',
  invalidResponse = 'invalidResponse',
}

export class TranslationException extends Error {
  readonly reason: TranslationFailure;

  constructor(reason: TranslationFailure, message?: string) {
    super(message ?? `TranslationException(${reason})`);
    this.name = 'TranslationException';
    this.reason = reason;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * One ordered translation per source position, irrespective of backend.
 * Neither this contract nor its Apple adapter falls back to another provider.
 */
export async function translateTextBatch(
  backend: TranslationBackend,
  request: TranslationRequest,
): Promise<readonly string[]> {
  if (request.texts.length === 0) {
    return Object.freeze([]);
  }
  const translations = await backend(request);
  if (
    translations.length !== request.texts.length ||
    translations.some(
      (translated, index) =>
        request.texts[index].trim().length > 0 &&
        translated.trim().length === 0,
    )
  ) {
    throw new TranslationException(TranslationFailure.invalidResponse);
  }
  return Object.freeze([...translations]);
}

/**
 * Supported wire IDs from the shared Rust provider (Parfait protocol reference).
 */
export enum IndexTranslationModel {
  twoB = 'Index-Translate-2B',
  nineB = 'Index-Translate-9B',
  thirtyFiveBA3B = 'Index-Translate-35B-A3B',
}

export const TRANSLATION_FAILURE_LABELS: Readonly<
  Record<TranslationFailure, string>
> = Object.freeze({
  [TranslationFailure.unavailable]: '当前翻译服务不可用',
  [TranslationFailure.needsLanguagePack]: '缺少对应的离线语言包，请先下载后重试',
  [TranslationFailure.unsupported]: '当前语言组合暂不支持翻译',
  [TranslationFailure.invalidResponse]: '翻译结果异常，请稍后重试',
});

export const INDEX_TRANSLATION_MODEL_LABELS: Readonly<
  Record<IndexTranslationModel, string>
> = Object.freeze({
  [IndexTranslationModel.twoB]: 'Index-Translate 2B（轻量）',
  [IndexTranslationModel.nineB]: 'Index-Translate 9B（均衡）',
  [IndexTranslationModel.thirtyFiveBA3B]: 'Index-Translate 35B-A3B（高精度）',
});

export interface IndexTranslationModelOption {
  readonly id: IndexTranslationModel;
  readonly label: string;
}

export const INDEX_TRANSLATION_MODEL_OPTIONS: readonly IndexTranslationModelOption[] =
  Object.freeze([
    {
      id: IndexTranslationModel.twoB,
      label: INDEX_TRANSLATION_MODEL_LABELS[IndexTranslationModel.twoB],
    },
    {
      id: IndexTranslationModel.nineB,
      label: INDEX_TRANSLATION_MODEL_LABELS[IndexTranslationModel.nineB],
    },
    {
      id: IndexTranslationModel.thirtyFiveBA3B,
      label: INDEX_TRANSLATION_MODEL_LABELS[IndexTranslationModel.thirtyFiveBA3B],
    },
  ]);

export function formatIndexTranslationModelLabel(
  model: IndexTranslationModel | string | null | undefined,
): string {
  if (!model) {
    return '未选择模型';
  }
  const exact = INDEX_TRANSLATION_MODEL_LABELS[model as IndexTranslationModel];
  if (exact) {
    return exact;
  }
  return '自定义模型';
}

export function formatTranslationError(error: unknown): string {
  if (error instanceof TranslationException) {
    return TRANSLATION_FAILURE_LABELS[error.reason];
  }
  if (typeof error === 'object' && error !== null) {
    const reason = (error as { reason?: unknown }).reason;
    if (
      typeof reason === 'string' &&
      reason in TRANSLATION_FAILURE_LABELS
    ) {
      return TRANSLATION_FAILURE_LABELS[reason as TranslationFailure];
    }
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim().length > 0) {
      return formatTranslationError(message);
    }
  }
  if (typeof error === 'string') {
    const trimmed = error.trim();
    if (trimmed in TRANSLATION_FAILURE_LABELS) {
      return TRANSLATION_FAILURE_LABELS[trimmed as TranslationFailure];
    }
    if (trimmed.includes('needsLanguagePack') || trimmed.includes('notInstalled')) {
      return TRANSLATION_FAILURE_LABELS[TranslationFailure.needsLanguagePack];
    }
    if (trimmed.includes('invalidResponse')) {
      return TRANSLATION_FAILURE_LABELS[TranslationFailure.invalidResponse];
    }
    if (trimmed.includes('unsupported')) {
      return TRANSLATION_FAILURE_LABELS[TranslationFailure.unsupported];
    }
    if (
      trimmed.includes('unavailable') ||
      trimmed.includes('MissingPluginException') ||
      trimmed.includes('missingPlugin') ||
      trimmed.includes('TranslationException')
    ) {
      return TRANSLATION_FAILURE_LABELS[TranslationFailure.unavailable];
    }
  }
  return '翻译失败，请稍后重试';
}

export type TranslationRpc = (
  payload: Record<string, unknown>,
) => Promise<string[]>;

/**
 * Adapts an app's generated Rust transport to the shared contract.
 * Hosts supply only the RPC invoker, not their own provider implementation.
 */
export class RustTextTranslator {
  private readonly _invoke: TranslationRpc;

  constructor(invoke: TranslationRpc) {
    this._invoke = invoke;
  }

  google(request: TranslationRequest): Promise<string[]> {
    return this._invoke({ ...request.toJson(), provider: 'google' });
  }

  baidu(params: { appId: string; secret: string }): TranslationBackend {
    const { appId, secret } = params;
    return (request) =>
      this._invoke({
        ...request.toJson(),
        provider: 'baidu',
        appId,
        secret,
      });
  }

  indexTranslate(params?: {
    model?: string | null;
    enableThinking?: boolean;
  }): TranslationBackend {
    const model = params?.model;
    const enableThinking = params?.enableThinking ?? false;
    return (request) => {
      const payload: Record<string, unknown> = {
        ...request.toJson(),
        provider: 'index_translate',
        enableThinking,
      };
      if (model != null) {
        payload.model = model;
      }
      return this._invoke(payload);
    };
  }

  microsoft(params: { key: string; region?: string | null }): TranslationBackend {
    const { key, region } = params;
    return (request) => {
      const payload: Record<string, unknown> = {
        ...request.toJson(),
        provider: 'microsoft',
        key,
      };
      if (region != null && region.length > 0) {
        payload.region = region;
      }
      return this._invoke(payload);
    };
  }

  localModel(params: { baseUrl: string; model: string }): TranslationBackend {
    const { baseUrl, model } = params;
    return (request) =>
      this._invoke({
        ...request.toJson(),
        provider: 'local_model',
        baseUrl,
        model,
      });
  }

  /**
   * In-process GGUF model from `.freya/shared/models`. `modelsDir` must be the
   * host-resolved shared models dir (freya_core), never derived here.
   */
  gguf(params: { modelsDir: string; modelId: string }): TranslationBackend {
    const { modelsDir, modelId } = params;
    return (request) =>
      this._invoke({
        ...request.toJson(),
        provider: 'gguf',
        modelsDir,
        modelId,
      });
  }
}

export interface TranslationMethodChannel {
  invokeMapMethod(
    method: string,
    args: Record<string, unknown>,
  ): Promise<Record<string, unknown> | null | undefined>;
  invokeMethod<T = unknown>(
    method: string,
    args: Record<string, unknown>,
  ): Promise<T>;
}

export interface NativeTranslatorOptions {
  channel?: TranslationMethodChannel;
  isHostSupported?: boolean;
  delay?: (ms: number) => Promise<void>;
}

function defaultDelay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function readErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) {
    return undefined;
  }
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : undefined;
}

function isMissingPluginError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const name = (error as { name?: unknown }).name;
  const code = readErrorCode(error);
  return (
    name === 'MissingPluginException' ||
    code === 'MissingPluginException' ||
    code === 'missingPlugin'
  );
}

function isPlatformError(error: unknown): error is { code: string } {
  return readErrorCode(error) !== undefined && !isMissingPluginError(error);
}

function extractTranslatedTexts(
  response: Record<string, unknown> | null | undefined,
): string[] {
  const texts = response?.texts;
  if (!Array.isArray(texts) || texts.some((text) => typeof text !== 'string')) {
    throw new TranslationException(TranslationFailure.invalidResponse);
  }
  return [...texts];
}

function systemLanguageTag(raw: string): string {
  const tag = raw.trim().replace(/_/g, '-');
  switch (tag.toLowerCase()) {
    case 'zh-cn':
    case 'zh-sg':
    case 'zh-hans-cn':
    case 'zh-hans-sg':
      return 'zh-Hans';
    case 'zh-tw':
    case 'zh-hk':
    case 'zh-mo':
    case 'zh-hant-tw':
    case 'zh-hant-hk':
    case 'zh-hant-mo':
      return 'zh-Hant';
    default:
      return tag;
  }
}

/**
 * Reuses the native channel installed by Rossi, Ptilo and the unified macOS shell.
 */
export class AppleSystemTranslator {
  static readonly channel = 'rossi/apple_translation';

  private readonly _channel?: TranslationMethodChannel;
  private readonly _isHostSupported?: boolean;
  private readonly _delay: (ms: number) => Promise<void>;

  constructor(options?: NativeTranslatorOptions) {
    this._channel = options?.channel;
    this._isHostSupported = options?.isHostSupported;
    this._delay = options?.delay ?? defaultDelay;
  }

  static get isHostSupported(): boolean {
    const g = globalThis as {
      __VENIRE_PLATFORM__?: string;
      process?: { platform?: string };
    };
    if (typeof g.__VENIRE_PLATFORM__ === 'string') {
      return g.__VENIRE_PLATFORM__ === 'darwin' || g.__VENIRE_PLATFORM__ === 'macos';
    }
    return g.process?.platform === 'darwin';
  }

  private get _supported(): boolean {
    return this._isHostSupported ?? AppleSystemTranslator.isHostSupported;
  }

  async call(request: TranslationRequest): Promise<string[]> {
    if (!this._supported) {
      throw new TranslationException(TranslationFailure.unavailable);
    }
    const source = request.source;
    if (source == null || source.length === 0) {
      throw new TranslationException(TranslationFailure.unsupported);
    }
    const sourceTag = systemLanguageTag(source);
    const target = systemLanguageTag(request.target);
    if (sourceTag.toLowerCase() === target.toLowerCase()) {
      return [...request.texts];
    }
    if (!this._channel) {
      throw new TranslationException(TranslationFailure.unavailable);
    }
    const argumentsPayload: Record<string, unknown> = {
      source: sourceTag,
      target,
      texts: [...request.texts],
    };
    try {
      // The availability snapshot can lag behind the installed resources.
      // Only an actual installed-source session can tell us whether it works.
      const response = await this._translate(this._channel, argumentsPayload);
      return extractTranslatedTexts(response);
    } catch (error) {
      if (isMissingPluginError(error)) {
        throw new TranslationException(TranslationFailure.unavailable);
      }
      if (isPlatformError(error)) {
        let reason: TranslationFailure | null = null;
        switch (error.code) {
          case 'unavailable':
            reason = TranslationFailure.unavailable;
            break;
          case 'notInstalled':
            reason = TranslationFailure.needsLanguagePack;
            break;
          case 'unsupported':
            reason = TranslationFailure.unsupported;
            break;
          default:
            reason = null;
            break;
        }
        if (reason !== null) {
          throw new TranslationException(reason);
        }
      }
      throw error;
    }
  }

  private async _translate(
    channel: TranslationMethodChannel,
    argumentsPayload: Record<string, unknown>,
  ): Promise<Record<string, unknown> | null | undefined> {
    try {
      return await channel.invokeMapMethod('translate', argumentsPayload);
    } catch (error) {
      if (!isPlatformError(error) || error.code !== 'notInstalled') {
        throw error;
      }
      // Give newly installed resources one chance to become visible to a new
      // native session. This never downloads a model or switches providers.
      await this._delay(300);
      return channel.invokeMapMethod('translate', argumentsPayload);
    }
  }
}

/**
 * Google ML Kit offline translation installed by the unified Android host
 * (`MlKitTranslationHost`). Same contract as `AppleSystemTranslator`; unlike
 * Apple, language packs (~30 MB each) can be downloaded in-app via `download`.
 */
export class AndroidMlKitTranslator {
  static readonly channel = 'venire/mlkit_translation';

  private readonly _channel?: TranslationMethodChannel;
  private readonly _isHostSupported?: boolean;

  constructor(options?: Omit<NativeTranslatorOptions, 'delay'>) {
    this._channel = options?.channel;
    this._isHostSupported = options?.isHostSupported;
  }

  static get isHostSupported(): boolean {
    const g = globalThis as {
      __VENIRE_PLATFORM__?: string;
      process?: { platform?: string };
    };
    if (typeof g.__VENIRE_PLATFORM__ === 'string') {
      return g.__VENIRE_PLATFORM__ === 'android';
    }
    return g.process?.platform === 'android';
  }

  private get _supported(): boolean {
    return this._isHostSupported ?? AndroidMlKitTranslator.isHostSupported;
  }

  private _languages(request: TranslationRequest): {
    source: string;
    target: string;
  } {
    const source = request.source;
    if (source == null || source.length === 0) {
      throw new TranslationException(TranslationFailure.unsupported);
    }
    return { source, target: request.target };
  }

  /**
   * `installed` / `supported` (pack missing) / `unsupported` / `unavailable`.
   */
  async status(request: TranslationRequest): Promise<string> {
    if (!this._supported || !this._channel) {
      return 'unavailable';
    }
    try {
      const state = await this._channel.invokeMapMethod(
        'status',
        this._languages(request),
      );
      return typeof state?.status === 'string' ? state.status : 'unavailable';
    } catch (error) {
      if (isMissingPluginError(error)) {
        return 'unavailable';
      }
      throw error;
    }
  }

  async download(request: TranslationRequest): Promise<void> {
    if (!this._supported || !this._channel) {
      throw new TranslationException(TranslationFailure.unavailable);
    }
    try {
      await this._channel.invokeMethod<boolean>(
        'download',
        this._languages(request),
      );
    } catch (error) {
      if (isMissingPluginError(error) || isPlatformError(error)) {
        throw new TranslationException(TranslationFailure.unavailable);
      }
      throw error;
    }
  }

  async call(request: TranslationRequest): Promise<string[]> {
    if (!this._supported || !this._channel) {
      throw new TranslationException(TranslationFailure.unavailable);
    }
    const languages = this._languages(request);
    try {
      const response = await this._channel.invokeMapMethod('translate', {
        ...languages,
        texts: [...request.texts],
      });
      return extractTranslatedTexts(response);
    } catch (error) {
      if (isMissingPluginError(error)) {
        throw new TranslationException(TranslationFailure.unavailable);
      }
      if (isPlatformError(error)) {
        switch (error.code) {
          case 'needsLanguagePack':
            throw new TranslationException(
              TranslationFailure.needsLanguagePack,
            );
          case 'unsupported':
            throw new TranslationException(TranslationFailure.unsupported);
          default:
            throw new TranslationException(TranslationFailure.unavailable);
        }
      }
      throw error;
    }
  }
}
