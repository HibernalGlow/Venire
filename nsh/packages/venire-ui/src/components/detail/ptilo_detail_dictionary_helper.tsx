// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_dictionary_helper.dart

import { View } from "nsh";

export interface PtiloDetailDictionaryScopeProps {
  readonly onInspectTag?: (rawTag: string) => void;
  readonly children?: unknown;
}

export function PtiloDetailDictionaryScope(
  props: PtiloDetailDictionaryScopeProps,
) {
  return <View style={{ flex: 1 }}>{props.children as any}</View>;
}

export function ptiloResolveDictionaryScope(sourceId: string): {
  readonly siteNamespace: string;
  readonly service: string | null;
} {
  const raw = sourceId.trim().toLowerCase();
  if (raw.includes(":")) {
    const [head, ...rest] = raw.split(":");
    const tail = rest.join(":").trim();
    return {
      siteNamespace: head.trim() || "pixiv",
      service: tail.length > 0 ? tail : null,
    };
  }
  return {
    siteNamespace: raw.length > 0 ? raw : "pixiv",
    service: null,
  };
}

export function Tree_PtiloDetailDictionaryScope_maybeOf(
  props: PtiloDetailDictionaryScopeProps,
) {
  return <PtiloDetailDictionaryScope {...props} />;
}
