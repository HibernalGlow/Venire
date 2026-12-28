/**
 * Isolated Ptilo Local Ranking Controls 1:1 parity & motion harness (`600×180`):
 * - Wrapped with `VenireExpressiveThemeProvider` (which provides `nsh-m3` `ThemeProvider`)
 * - Supports Dark / Light / Energy / Expressive (`ptiloSage`) theme switching
 * - Supports Active / Empty / Error state switching with `nsh-m3` recovery cards
 * - Top: `PtiloLocalRankingRunControls` (preset strip, site pill, Pause/Refresh, status, linear progress)
 * - Bottom: `PtiloLocalRankingToolbar` (keyword field, sort, period, filter badge, reset)
 */

import { mount, signal, Text, View } from "nsh";
import { Button, Card, Shape } from "nsh-m3";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  evalRankingProgress,
  PtiloLocalRankingRunControls,
  PtiloLocalRankingToolbar,
} from "../packages/venire-ui/src/components/local_ranking";

const KEYFRAME_MS = [0, 40, 80, 120, 160, 200, 240] as const;
const SORT_LABELS = ["收藏数 +1", "最新收录", "综合热度"] as const;
const PERIOD_LABELS = ["本周", "今日", "本月", "全部"] as const;
type ShowcaseViewState = "active" | "empty" | "error";

function LocalRankingStage(props: {
  readonly isDark: () => boolean;
  readonly preset: () => "energy" | "ptiloSage";
  readonly onToggleTheme: () => void;
  readonly onTogglePreset: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const busy = signal(true);
  const motionStep = signal(-1);
  const filterCount = signal(2);
  const sortIdx = signal(0);
  const periodIdx = signal(0);
  const viewState = signal<ShowcaseViewState>("active");

  const progress = () => {
    const idx = motionStep();
    if (idx >= 0) return evalRankingProgress(KEYFRAME_MS[idx]);
    return 0.62;
  };

  const cycleState = () => {
    viewState.update((s) =>
      s === "active" ? "empty" : s === "empty" ? "error" : "active",
    );
  };

  const stateLabel = () => `state:${viewState()}`;
  const presetLabel = () =>
    props.preset() === "energy" ? "preset:energy" : "preset:expressive";

  return (
    <View
      testID="local-ranking-root"
      style={{
        width: 600,
        height: 180,
        padding: 16,
        backgroundColor: theme().colors.surface,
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
          accessibilityLabel={props.isDark() ? "theme:dark" : "theme:light"}
          onPress={props.onToggleTheme}
        >
          <Text>{props.isDark() ? "theme:dark" : "theme:light"}</Text>
        </View>
        <View
          role="button"
          testID="toggle-preset"
          accessibilityLabel={presetLabel()}
          onPress={props.onTogglePreset}
        >
          <Text>{presetLabel()}</Text>
        </View>
        <View
          role="button"
          testID="cycle-state"
          accessibilityLabel={stateLabel()}
          onPress={cycleState}
        >
          <Text>{stateLabel()}</Text>
        </View>
        <View
          role="button"
          testID="step-motion"
          accessibilityLabel="步进动画关键帧"
          onPress={() =>
            motionStep.update((idx) =>
              idx + 1 >= KEYFRAME_MS.length ? -1 : idx + 1,
            )
          }
        >
          <Text>step-motion</Text>
        </View>
      </View>

      {() => {
        const s = viewState();
        if (s === "empty") {
          return (
            <Card
              testID="local-ranking-empty-card"
              variant="filled"
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 20,
                paddingVertical: 16,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 14 }}>
                <Shape
                  shape="cookie12Sided"
                  size={44}
                  containerColor="secondaryContainer"
                />
                <View style={{ flexDirection: "column", rowGap: 4 }}>
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "600",
                      color: theme().colors.onSurface,
                    }}
                  >
                    暂无榜单数据
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: theme().colors.onSurfaceVariant,
                    }}
                  >
                    当前预设尚未采集到本地排行榜条目
                  </Text>
                </View>
              </View>
              <Button
                testID="local-ranking-empty-start-btn"
                variant="filled"
                accessibilityLabel="开始采集榜单数据"
                onPress={() => viewState.set("active")}
              >
                开始采集
              </Button>
            </Card>
          );
        }

        if (s === "error") {
          return (
            <Card
              testID="local-ranking-error-card"
              variant="filled"
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 20,
                paddingVertical: 16,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 14 }}>
                <Shape
                  shape="burst"
                  size={44}
                  containerColor="errorContainer"
                />
                <View style={{ flexDirection: "column", rowGap: 4 }}>
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "600",
                      color: theme().colors.error,
                    }}
                  >
                    榜单加载失败
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: theme().colors.onSurfaceVariant,
                    }}
                  >
                    网络连接超时或站点限流，请稍后重试
                  </Text>
                </View>
              </View>
              <Button
                testID="local-ranking-error-retry-btn"
                variant="tonal"
                accessibilityLabel="重试加载榜单"
                onPress={() => viewState.set("active")}
              >
                重试
              </Button>
            </Card>
          );
        }

        return (
          <View style={{ flexDirection: "column", rowGap: 16 }}>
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
              isDark={props.isDark}
            />

            <PtiloLocalRankingToolbar
              sortLabel={() => SORT_LABELS[sortIdx()]}
              periodLabel={() => PERIOD_LABELS[periodIdx()]}
              filterCount={filterCount()}
              showReset={() => true}
              onPressSort={() => sortIdx.update((i) => (i + 1) % SORT_LABELS.length)}
              onPressPeriod={() => periodIdx.update((i) => (i + 1) % PERIOD_LABELS.length)}
              onPressFilter={() => filterCount.update((c) => (c > 0 ? 0 : 2))}
              onPressReset={() => filterCount.set(0)}
              isDark={props.isDark}
            />
          </View>
        );
      }}
    </View>
  );
}

function LocalRankingShowcase() {
  const isDark = signal(true);
  const preset = signal<"energy" | "ptiloSage">("energy");

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <LocalRankingStage
        isDark={isDark}
        preset={preset}
        onToggleTheme={() => isDark.update((v) => !v)}
        onTogglePreset={() =>
          preset.update((p) => (p === "energy" ? "ptiloSage" : "energy"))
        }
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(LocalRankingShowcase);
