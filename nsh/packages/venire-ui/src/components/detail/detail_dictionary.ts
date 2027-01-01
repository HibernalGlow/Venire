export interface DictionaryInput {
  kind: "status" | "presets" | "check" | "sync" | "progress" | "import" | "rollback" | "link"
    | "lookup" | "overrides" | "aliases" | "observed" | "alias" | "override" | "removeAlias" | "removeOverride";
  site?:string; service?:string; tag?:string; value?:string; revision?:string;
  preset?:string; format?:string; path?:string;
}
export interface DictionarySite {
  siteNamespace:string; rowCount:number; activeRev:string;
  versions?: readonly {revision:string;rowCount:number}[];
}
export interface DictionaryPreset {
  title:string; id:string; site:string; approxSizeMb:number; inputFormat:string;
}
export interface DictionaryEntry {
  siteNamespace?:string; subScope?:string; rawTag?:string; alias?:string; displayName?:string; targetCanonical?:string;
  tag?:string; postCount?:number; creatorId?:string; service?:string;
}
export interface DictionaryQueries {
  status:{sites:DictionarySite[];siteCount:number};
  presets:{items:DictionaryPreset[]};
  check:{items:{presetId:string;status:string}[];updatesAvailable:number;failedCount:number};
  progress:{items:{phase:string;progress:number}[]};
  observed:{items:DictionaryEntry[]};
  overrides:{items:DictionaryEntry[]};
  aliases:{items:DictionaryEntry[]};
  lookup:{items:DictionaryEntry[]};
}
export type DictionaryReply<K> = K extends keyof DictionaryQueries ? DictionaryQueries[K] : unknown;
export type DictionaryDispatch = <K extends DictionaryInput["kind"]>(
  input:DictionaryInput & {kind:K}
)=>Promise<DictionaryReply<K>>;
