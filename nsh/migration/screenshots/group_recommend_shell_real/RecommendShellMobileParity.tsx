import { mount, signal, Text, View } from "nsh";
import { PtiloRecommendPage } from "../../../workbench/pages/PtiloRecommendPage";
import { createFreyaSharedStore } from "../../../workbench/src/freyaSharedStore";
import {
  BATCHES_SAMPLE,
  MOBILE_WORKS_SAMPLE,
  RANKING_SAMPLE,
  TRENDING_TAGS_SAMPLE,
} from "./sampleData";

const sharedStore = createFreyaSharedStore();

export function RecommendShellMobileParity() {
  const isDark = signal(true);

  return (
    <View style={{ width: 585, height: 960, position: "relative" }}>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          opacity: 0.001,
          zIndex: 99,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel="toggle-theme"
          onPress={() => isDark.update((v) => !v)}
        >
          <Text>toggle-theme</Text>
        </View>
      </View>

      <PtiloRecommendPage
        store={sharedStore}
        viewportWidth={585}
        safeAreaBottom={34}
        isDark={isDark}
        themePreset="ptiloSage"
        rankingItems={RANKING_SAMPLE.slice(0, 4)}
        initialWorks={MOBILE_WORKS_SAMPLE}
        initialTrendingTags={TRENDING_TAGS_SAMPLE}
        initialBatches={BATCHES_SAMPLE}
      />
    </View>
  );
}

mount(RecommendShellMobileParity);
