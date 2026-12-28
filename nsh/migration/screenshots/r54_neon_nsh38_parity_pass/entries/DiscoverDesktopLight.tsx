import { mount } from "nsh";
import { PtiloDiscoverPage } from "../../../../workbench/pages/PtiloDiscoverPage";
import { SHAFT_ARTISTS, SPOTLIGHT_ARTICLES, TRENDING_TAGS, WORKS } from "../fixtures";

export default function Entry() {
  return (
    <PtiloDiscoverPage
      viewportWidth={() => 1920}
      isDark={() => false}
      themePreset="ptiloSage"
      hotWorks={() => WORKS}
      monthlyWorks={() => WORKS}
      latestWorks={() => WORKS}
      trendingTags={() => TRENDING_TAGS}
      spotlightArticles={() => SPOTLIGHT_ARTICLES}
      shaftArtists={() => SHAFT_ARTISTS}
      bookmarkedIds={() => [WORKS[0].id]}
      safeAreaBottom={0}
    />
  );
}

mount(Entry);
