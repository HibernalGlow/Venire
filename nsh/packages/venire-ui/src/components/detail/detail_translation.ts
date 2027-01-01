import type { PtiloArtworkDetailData } from "./detail_tokens";
export type TranslationDisplay = "translatedOnly"|"translatedAbove"|"translatedBelow"|"originalOnly";
export interface DetailTranslation {
  displayed: () => PtiloArtworkDetailData | undefined;
  busy: () => boolean;
  failed: () => boolean;
  active: () => boolean;
  automatic: () => boolean;
  mode: () => TranslationDisplay;
  toggle: () => void;
  retry: () => void;
  update: (patch: {automatic?:boolean; display?:TranslationDisplay; engine?:string}) => void;
  engine: () => string;
}
