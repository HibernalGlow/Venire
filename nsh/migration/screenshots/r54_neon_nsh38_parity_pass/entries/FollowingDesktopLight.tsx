import { mount } from "nsh";
import { PtiloFollowingPage } from "../../../../workbench/pages/PtiloFollowingPage";
import { RECOMMENDED_ARTISTS, WORKS } from "../fixtures";

export default function Entry() {
  return (
    <PtiloFollowingPage
      viewportWidth={() => 1920}
      isDark={() => false}
      themePreset="ptiloSage"
      items={WORKS}
      dataSource="preset"
      recommendedArtists={RECOMMENDED_ARTISTS}
      bookmarkedIds={() => [WORKS[0].id]}
      nowIso="2026-12-27"
      safeAreaBottom={0}
    />
  );
}

mount(Entry);
