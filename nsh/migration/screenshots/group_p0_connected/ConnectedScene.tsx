import { signal, Text, View } from "nsh";
import {
  ConnectedButtonGroup,
  type ConnectedButtonItem,
} from "../../../packages/venire-ui/src/components/chrome/ConnectedButtonGroup";
import { ConnectedSettingsToolbar } from "../../../packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../../packages/venire-ui/src/tokens/venire_theme";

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

export function ConnectedScene(props: {
  readonly compact?: boolean;
  readonly availableWidth?: number;
  readonly initialSelected?: string;
}) {
  const selected = signal(props.initialSelected ?? "home");
  const isDark = signal(true);
  const compact = !!props.compact;
  const items = () =>
    horizontalItems.map((item) => ({ ...item, selected: item.id === selected() }));
  const palette = () =>
    isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  const fg = () => palette().onSurface;

  return (
    <View
      style={{
        flex: 1,
        padding: 20,
        backgroundColor: palette().canvas,
        rowGap: 14,
      }}
    >
      <Text style={{ fontSize: 16, lineHeight: 23, fontWeight: "700", color: fg() }}>
        Connected Button Group · Tonal
      </Text>
      <ConnectedButtonGroup
        items={items()}
        maxVisibleItems={3}
        availableWidth={props.availableWidth}
        isDark={isDark}
        testID="connected-tonal"
        onSelect={(id) => selected.set(id)}
      />

      <Text style={{ fontSize: 16, lineHeight: 23, fontWeight: "700", color: fg() }}>
        Connected Button Group · Filled / Outlined
      </Text>
      <ConnectedButtonGroup
        items={items()}
        style="filled"
        maxVisibleItems={3}
        availableWidth={props.availableWidth}
        isDark={isDark}
        testID="connected-filled"
      />
      <ConnectedButtonGroup
        items={items()}
        style="outlined"
        maxVisibleItems={3}
        availableWidth={props.availableWidth}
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
        compact={compact}
        testID="connected-settings-toolbar"
      />
    </View>
  );
}
