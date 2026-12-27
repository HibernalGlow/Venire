/**
 * Isolated Ptilo Local Ranking Controls 1:1 parity & motion harness (`600×180`):
 * - Top: `PtiloLocalRankingRunControls` (preset strip, site pill, Pause/Refresh, status, linear progress)
 * - Bottom: `PtiloLocalRankingToolbar` (keyword field, sort, period, filter badge, reset)
 */

import { mount, signal, Text, View } from "nsh";
import {
  evalRankingProgress,
  PtiloLocalRankingRunControls,
  PtiloLocalRankingToolbar,
} from "../packages/venire-ui/src/components/local_ranking";

const KEYFRAME_MS = [0, 40, 80, 120, 160, 200, 240] as const;

function LocalRankingShowcase() {
  const isDark = signal(true);
  const busy = signal(true);
  const motionStep = signal(-1);

  const progress = () => {
    const idx = motionStep();
    if (idx >= 0) return evalRankingProgress(KEYFRAME_MS[idx]);
    return 0.62;
  };

  return (
    <View
      testID="local-ranking-root"
      style={{
        width: 600,
        height: 180,
        padding: 16,
        backgroundColor: isDark() ? "#111317" : "#FFFFFF",
        flexDirection: "column",
        rowGap: 16,
      }}
    >
      {/* Invisible test-driver strip */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          flexDirection: "row",
          opacity: 0.001,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          onPress={() => isDark.update((v) => !v)}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="step-motion"
          onPress={() =>
            motionStep.update((idx) =>
              idx + 1 >= KEYFRAME_MS.length ? -1 : idx + 1,
            )
          }
        >
          <Text>step-motion</Text>
        </View>
      </View>

      <PtiloLocalRankingRunControls
        presetName="星海幻想"
        totalCount={1284}
        siteLabel="Pixiv"
        busy={busy}
        statusText={() =>
          busy()
            ? "正在扫描 · 已扫描 4 页 · 新增 128 件 · 更新 16 件"
            : "已就绪 · 上次更新于今天"
        }
        progress={progress}
        onToggleRun={() => busy.update((v) => !v)}
        isDark={isDark}
      />

      <PtiloLocalRankingToolbar
        sortLabel={() => "收藏数 +1"}
        periodLabel={() => "本周"}
        filterCount={2}
        showReset={() => true}
        isDark={isDark}
      />
    </View>
  );
}

mount(LocalRankingShowcase);
