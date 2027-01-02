import { mount, signal, View } from "nsh";
import { setVenireLocale } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { PtiloFollowingPage } from "../../../workbench/pages/PtiloFollowingPage";
import { createFreyaSharedStore } from "../../../workbench/src/freyaSharedStore";
import { SAMPLE_FOLLOWING_WORKS, SAMPLE_RECOMMENDED_ARTISTS } from "./sampleData";

setVenireLocale("zh-CN");
const sharedStore = createFreyaSharedStore();

export function Nsh49FollowingDesktopParity() {
  const isDark = signal(true);
  return (
    <View style={{ width: 1280, height: 806 }}>
      <PtiloFollowingPage
        sharedStore={sharedStore}
        viewportWidth={() => 1280}
        isDark={isDark}
        themePreset="ptiloSage"
        items={SAMPLE_FOLLOWING_WORKS}
        recommendedArtists={SAMPLE_RECOMMENDED_ARTISTS}
        nowIso="2026-12-30T12:00:00Z"
        authenticated={true}
      />
    </View>
  );
}

mount(Nsh49FollowingDesktopParity);
