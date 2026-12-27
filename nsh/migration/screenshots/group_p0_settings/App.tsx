import { mount, signal, Text, View } from "nsh";
import { PtiloFoundationSettingsPanel } from "../../../packages/venire-ui/src/components/settings/PtiloFoundationSettingsPanel";
import { resolvePtiloWaterfallColumns } from "../../../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import { createMockPersistentStore, reactiveStoreRef } from "./MockPersistentStore";

export function App() {
  const ref = reactiveStoreRef(createMockPersistentStore());
  const version = signal(0);
  const writes = signal(0);
  const isDark = () => {
    void version();
    return ref.store().binding.getString("appearance.themeMode", "dark") === "dark";
  };

  const status = () => {
    void version();
    const b = ref.store().binding;
    return {
      minWidth: b.getNumber("cards.cardMinWidthDp", 210),
      spacing: b.getNumber("cards.cardGridSpacingDp", 12),
      aspect: b.getString("cards.cardAspectMode", "MASONRY"),
      layout: b.getString("cards.feedLayoutMode", "masonry"),
      theme: b.getString("appearance.themeMode", "dark"),
      cols: resolvePtiloWaterfallColumns({
        width: 585,
        layoutMode: b.getString("cards.feedLayoutMode", "masonry") === "stream" ? "stream" : "masonry",
        cardMinWidthDp: b.getNumber("cards.cardMinWidthDp", 210),
        spacing: b.getNumber("cards.cardGridSpacingDp", 12),
      }),
      writes: writes(),
    };
  };

  return (
    <View
      style={{
        flex: 1,
        padding: 24,
        backgroundColor: isDark() ? "#11140E" : "#F7F8FA",
        rowGap: 18,
      }}
    >
      <Text style={{ fontSize: 18, fontWeight: "700", color: isDark() ? "#E2E3D8" : "#191D16" }}>
        P0 设置组件与读写联动
      </Text>
      <PtiloFoundationSettingsPanel
        binding={ref.store().binding}
        isDark={isDark}
        onSaved={() => {
          writes.set(ref.store().writeCount());
          version.update((v) => v + 1);
        }}
        testID="foundation-settings"
      />
      <View
        testID="live-status"
        style={{
          padding: 14,
          borderRadius: 12,
          backgroundColor: isDark() ? "#20241C" : "#FFFFFF",
          rowGap: 6,
        }}
      >
        <Text style={{ fontSize: 13, fontWeight: "700", color: isDark() ? "#E2E3D8" : "#191D16" }}>
          {`实时生效 · 列宽 ${status().minWidth} dp · 间距 ${status().spacing} dp · 画幅 ${status().aspect} · 布局 ${status().layout} · 主题 ${status().theme}`}
        </Text>
        <Text style={{ fontSize: 12, color: isDark() ? "#9EA394" : "#5B6270" }}>
          {`585dp 视口列数 ${status().cols} · 持久化写入 ${status().writes} 次`}
        </Text>
      </View>
      <View
        role="button"
        testID="settings-restart"
        onPress={() => {
          ref.restart();
          writes.set(0);
          version.update((v) => v + 1);
        }}
        style={{
          width: 180,
          paddingVertical: 10,
          borderRadius: 10,
          backgroundColor: isDark() ? "#2A3026" : "#E7EAF0",
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 13, fontWeight: "600", color: isDark() ? "#E2E3D8" : "#191D16" }}>
          模拟重启恢复
        </Text>
      </View>
    </View>
  );
}

mount(App);
