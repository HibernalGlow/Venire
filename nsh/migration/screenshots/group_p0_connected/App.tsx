import { mount, signal, Text, View } from "nsh";
import {
  ConnectedButtonGroup,
  type ConnectedButtonItem,
} from "../../../packages/venire-ui/src/components/chrome/ConnectedButtonGroup";
import { ConnectedSettingsToolbar } from "../../../packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar";

const horizontalItems: readonly ConnectedButtonItem[] = [
  { id: "home", label: "首页", icon: "⌂", selected: true },
  { id: "discover", label: "发现", icon: "◇" },
  { id: "search", label: "搜索", icon: "⌕" },
  { id: "me", label: "我的", icon: "☺" },
  { id: "settings", label: "设置", icon: "⚙", enabled: false },
];

const verticalItems: readonly ConnectedButtonItem[] = [
  { id: "v1", label: "最新", selected: true },
  { id: "v2", label: "最高分" },
  { id: "v3", label: "随机" },
];

export function App() {
  const selected = signal("home");
  const isDark = signal(true);
  const items = () =>
    horizontalItems.map((item) => ({ ...item, selected: item.id === selected() }));
  const fg = () => (isDark() ? "#E2E3D8" : "#191D16");

  return (
    <View
      style={{
        flex: 1,
        padding: 20,
        backgroundColor: isDark() ? "#11140E" : "#F9FAEF",
        rowGap: 16,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: fg() }}>
        Connected Button Group · Tonal
      </Text>
      <ConnectedButtonGroup
        items={items()}
        maxVisibleItems={3}
        isDark={isDark}
        testID="connected-tonal"
        onSelect={(id) => selected.set(id)}
      />

      <Text style={{ fontSize: 16, fontWeight: "700", color: fg() }}>
        Connected Button Group · Filled / Outlined
      </Text>
      <ConnectedButtonGroup
        items={items()}
        style="filled"
        maxVisibleItems={3}
        isDark={isDark}
        testID="connected-filled"
      />
      <ConnectedButtonGroup
        items={items()}
        style="outlined"
        maxVisibleItems={3}
        isDark={isDark}
        testID="connected-outlined"
      />

      <View style={{ width: 160 }}>
        <ConnectedButtonGroup
          items={verticalItems}
          direction="vertical"
          showSelectedCheckmark
          isDark={isDark}
          testID="connected-vertical"
        />
      </View>

      <ConnectedButtonGroup
        items={[{ id: "single", label: "单项连接按钮", selected: true }]}
        isDark={isDark}
        testID="connected-single"
      />

      <ConnectedSettingsToolbar
        isDark={isDark}
        testID="connected-settings-toolbar"
      />
    </View>
  );
}

mount(App);
