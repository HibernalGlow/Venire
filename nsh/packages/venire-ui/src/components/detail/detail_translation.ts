import type { PtiloArtworkDetailData } from "./detail_tokens";

export type TranslationDisplay = "translatedOnly" | "translatedAbove" | "translatedBelow" | "originalOnly";
export type TranslationField = "title" | "author" | "tag" | "body";
export type TranslationSource = "engine" | "official" | "dictionary";
export type TranslationModel = "Index-Translate-2B" | "Index-Translate-9B" | "Index-Translate-35B-A3B";

export interface DetailTranslationPreferences {
  automatic?: boolean;
  enableThinking?: boolean;
  display?: TranslationDisplay;
  engine?: string;
  model?: TranslationModel;
  localUrl?: string;
  localModel?: string;
  concurrency?: number;
  segmentChars?: number;
  parallel?: readonly string[];
  fallbacks?: readonly string[];
  routes?: Partial<Record<TranslationField, readonly TranslationSource[]>>;
  preferredEngines?: Partial<Record<TranslationField, string>>;
}

export interface DetailEngineChoice {
  engine: string;
  model?: TranslationModel;
}

export interface DetailTranslationOrigin {
  readonly source: TranslationSource;
  readonly provider?: string | null;
}

export type TranslationCloudProvider = "baidu" | "microsoft";
export interface DetailTranslationCapabilities {
  apple: boolean;
  cloud: boolean;
  baidu: boolean;
  microsoft: boolean;
}

export interface DetailTranslation {
  capabilities?: () => DetailTranslationCapabilities | undefined;
  configure?: (provider: TranslationCloudProvider, account: string, key: string, activate: boolean) => Promise<boolean>;
  displayed: () => PtiloArtworkDetailData | undefined;
  busy: () => boolean;
  failed: () => boolean;
  active: () => boolean;
  automatic: () => boolean;
  mode: () => TranslationDisplay;
  toggle: () => void;
  retry: () => void;
  update: (patch: DetailTranslationPreferences) => void;
  engine: () => string;
  choose?: (choice: DetailEngineChoice) => void;
  choice?: () => DetailEngineChoice | undefined;
  preferences?: () => DetailTranslationPreferences;
  original?: () => void;
  dictionary?: import("./detail_dictionary").DictionaryDispatch;
  dictionaryStatus?: () => Promise<{siteCount: number; sites: readonly {rowCount: number}[]}>;
  tagsTranslated?: () => boolean;
  toggleTags?: () => void;
  tagOrigin?: (index: number) => DetailTranslationOrigin | undefined;
}
