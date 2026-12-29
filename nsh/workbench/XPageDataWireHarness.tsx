import { signal, Text, View, type JSX } from "nsh";
import { Button, Card } from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
} from "../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  Tree__PtiloXPageState_build,
  type PtiloXSectionId,
} from "../packages/venire-ui/src/components/x/ptilo_x_page";

export type XPageHarnessMode = "unwired" | "empty" | "loading" | "error" | "body";

function ThemeProbe(): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  return (
    <Text testID="xpage-theme-probe" style={{ fontSize: 10.5, color: colors().onSurfaceVariant }}>
      {`surface:${colors().surface}|primary:${colors().primary}|error:${colors().error}`}
    </Text>
  );
}

export default function XPageDataWireHarness(): JSX.Element {
  const mode = signal<XPageHarnessMode>("unwired");
  const section = signal<PtiloXSectionId>("home");
  const isDark = signal(true);
  const isEnergy = signal(false);
  const retryCount = signal(0);
  const refreshCount = signal(0);
  const lastEvent = signal("none");

  const handleRetry = () => {
    retryCount.update((n) => n + 1);
    lastEvent.set("retry");
    if (mode() === "error") {
      mode.set("body");
    }
  };

  const handleRefresh = () => {
    refreshCount.update((n) => n + 1);
    lastEvent.set("refresh");
  };

  return (
    <VenireExpressiveThemeProvider
      preset={isEnergy() ? "energy" : "ptiloSage"}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View style={{ flex: 1, padding: 12, rowGap: 10 }}>
        <Card
          variant="outlined"
          shape="large"
          containerColor="surfaceContainer"
          style={{ padding: 10, rowGap: 8 }}
        >
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            <Button
              testID="xpage-mode-unwired"
              variant={mode() === "unwired" ? "filled" : "tonal"}
              size="extraSmall"
              label="未接入"
              onPress={() => mode.set("unwired")}
            />
            <Button
              testID="xpage-mode-empty"
              variant={mode() === "empty" ? "filled" : "tonal"}
              size="extraSmall"
              label="空态"
              onPress={() => mode.set("empty")}
            />
            <Button
              testID="xpage-mode-loading"
              variant={mode() === "loading" ? "filled" : "tonal"}
              size="extraSmall"
              label="加载中"
              onPress={() => mode.set("loading")}
            />
            <Button
              testID="xpage-mode-error"
              variant={mode() === "error" ? "filled" : "tonal"}
              size="extraSmall"
              label="错误态"
              onPress={() => mode.set("error")}
            />
            <Button
              testID="xpage-mode-body"
              variant={mode() === "body" ? "filled" : "tonal"}
              size="extraSmall"
              label="已接入"
              onPress={() => mode.set("body")}
            />
            <Button
              testID="xpage-toggle-theme"
              variant="outlined"
              size="extraSmall"
              label={isDark() ? "暗" : "亮"}
              onPress={() => isDark.set(!isDark())}
            />
            <Button
              testID="xpage-toggle-energy"
              variant="outlined"
              size="extraSmall"
              label={isEnergy() ? "Energy" : "常规"}
              onPress={() => isEnergy.set(!isEnergy())}
            />
          </View>
          <Text testID="xpage-last-event" style={{ fontSize: 11.5 }}>
            {`mode:${mode()}|section:${section()}|event:${lastEvent()}|retry:${retryCount()}|refresh:${refreshCount()}`}
          </Text>
          <ThemeProbe />
        </Card>

        <View style={{ flex: 1, minHeight: 0 }}>
          <Tree__PtiloXPageState_build
            activeSection={section()}
            accountHandle="venire_lab"
            available={mode() !== "error"}
            loading={mode() === "loading"}
            busy={mode() === "loading"}
            dataSourceReady={mode() === "empty" || mode() === "body"}
            errorCode={mode() === "error" ? "X_TIMELINE_TIMEOUT" : null}
            errorMessage={mode() === "error" ? "请求 X 时间线超时，请检查网络后重试。" : null}
            onSelectSection={(next) => {
              section.set(next);
              lastEvent.set(`section:${next}`);
            }}
            onRefresh={handleRefresh}
            onRetry={handleRetry}
            bodySlot={
              mode() === "body" ? (
                <View
                  testID="xpage-loaded-body"
                  style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "700" }}>
                    已接入真实时间线视图
                  </Text>
                </View>
              ) : undefined
            }
          />
        </View>
      </View>
    </VenireExpressiveThemeProvider>
  );
}
