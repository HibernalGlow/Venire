import { mount } from "nsh";
import { PtiloRecommendPage } from "../../../../workbench/pages/PtiloRecommendPage";
import { TRENDING_TAGS, WORKS } from "../fixtures";

export default function Entry() {
  return (
    <PtiloRecommendPage
      viewportWidth={1920}
      isDark={() => false}
      themePreset="ptiloSage"
      rankingItems={WORKS}
      initialWorks={WORKS}
      initialTrendingTags={TRENDING_TAGS}
      liveBookmarkedIds={() => [WORKS[0].id, WORKS[1].id]}
      safeAreaBottom={0}
    />
  );
}

mount(Entry);
