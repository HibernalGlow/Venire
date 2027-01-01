import {platform} from "nsh";
import {PtiloBackend} from "venire-ptilo-native";
import type {LivePtiloArtwork} from "./ptiloBackendCodec";

// The list DTO can contain a sample instead of the original. Only the native
// export plan decides whether this drag may offer a file in addition to a URL.
export function beginArtworkDrag(art:LivePtiloArtwork, cached:()=>unknown) {
  if (platform.name !== "macos" || art.sourceLabel !== "Pixiv" || art.novelId || !(art.illustId > 0)) return;
  return () => {
    const preview = typeof art.cover === "string" && art.cover.startsWith("file://") ? art.cover : cached();
    PtiloBackend.dispatchJsonSync("detail.drag", JSON.stringify({
      id:art.illustId, source:art.sourceLabel, novel:!!art.novelId,
      preview:typeof preview === "string" && preview.startsWith("file://") ? preview : undefined,
      original:art.originalFileUrls?.[0] ?? art.pageUrls?.[0],
    }));
  };
}
