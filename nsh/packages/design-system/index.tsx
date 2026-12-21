import { host, Text, View, type ViewRef } from "nsh";
import { Button, Input, Toolbar } from "nsh/base";
import { protocolVersion, type Panel, type Theme } from "venire-contracts";

// The isolated integration build reports only named hit targets, never file
// names or paths. measure() includes scroll offsets and virtual list placement.
function hitTarget(name: () => string | undefined) {
  const panel = host.params as unknown as Panel;
  if (panel?.probe !== true) return {};
  let node: ViewRef | undefined;
  return {
    ref: (view: ViewRef) => { node = view; },
    onLayout: async () => {
      const target = name();
      if (!target) return;
      const frame = await node?.measure();
      if (!frame || target !== name()) return;
      const { width, height } = frame.bounds.size;
      if (width > 0 && height > 0) {
        host.post("panel.event", {
          ticket: panel.ticket, protocolVersion, control: "target", target,
          x: frame.pagePosition.x + width / 2, y: frame.pagePosition.y + height / 2,
        });
      }
    },
  };
}

export function Action(props: {
  theme: () => Theme;
  label: () => string;
  press: () => void;
  subtitle?: () => string | undefined;
  selected?: () => boolean;
  compact?: boolean;
  probe?: false | (() => string);
  testID?: string;
}) {
  const t = props.theme;
  return (
    <Button
      testID={props.testID}
      accessibilityLabel={props.label()}
      accessibilityState={props.selected ? { selected: props.selected() } : undefined}
      onPress={props.press}
      class="active:opacity-70 focus:border-2"
      style={{
        marginVertical: 3,
        paddingHorizontal: props.compact ? 12 : 16,
        paddingVertical: props.compact ? 8 : 10,
        minHeight: 48,
        justifyContent: "center",
        backgroundColor: t().container,
        borderRadius: t().radius,
        borderWidth: props.selected?.() ? 2 : 0,
        borderColor: t().accent,
      }}>
      <Text
        {...hitTarget(() => props.probe ? props.probe() : props.testID)}
        style={{
          color: t().ink,
          fontSize: 15 * t().scale,
          numberOfLines: 1,
          textAlign: t().rtl ? "right" : "left",
        }}>
        {props.label()}
      </Text>
      {() => {
        const sub = props.subtitle?.();
        if (!sub) return null;
        return (
          <Text
            style={{
              color: t().accent,
              fontSize: 12 * t().scale,
              marginTop: 2,
              numberOfLines: 1,
              textAlign: t().rtl ? "right" : "left",
            }}>
            {sub}
          </Text>
        );
      }}
    </Button>
  );
}

export function Chip(props: {
  theme: () => Theme;
  label: () => string;
  selected: () => boolean;
  press: () => void;
  testID?: string;
}) {
  const t = props.theme;
  return (
    <Button
      testID={props.testID}
      accessibilityLabel={props.label()}
      accessibilityState={{ selected: props.selected() }}
      onPress={props.press}
      class="active:opacity-70 focus:border-2"
      style={{
        minWidth: 48,
        minHeight: 48,
        paddingHorizontal: 12,
        paddingVertical: 6,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: props.selected() ? t().accent : t().container,
        borderRadius: t().radius,
        borderWidth: 1,
        borderColor: props.selected() ? t().accent : t().container,
      }}>
      <Text
        {...hitTarget(() => props.testID)}
        style={{
          color: props.selected() ? t().surface : t().ink,
          fontSize: 13 * t().scale,
          numberOfLines: 1,
        }}>
        {props.label()}
      </Text>
    </Button>
  );
}

export function SearchField(props: {
  theme: () => Theme;
  value: () => string;
  placeholder: string;
  onChange: (value: string) => void;
  onClear: () => void;
  testID?: string;
  clearTestID?: string;
}) {
  const t = props.theme;
  return (
    <View
      style={{
        flexDirection: t().rtl ? "row-reverse" : "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: t().container,
        borderRadius: t().radius,
        paddingHorizontal: 12,
        minHeight: 48,
      }}>
      <Input
        testID={props.testID}
        {...hitTarget(() => props.testID)}
        accessibilityLabel={props.placeholder}
        value={props.value()}
        placeholder={props.placeholder}
        returnKeyType="search"
        onChange={(e) => props.onChange(e.value)}
        style={{
          flex: 1,
          minHeight: 48,
          color: t().ink,
          fontSize: 14 * t().scale,
          textAlign: t().rtl ? "right" : "left",
        }}
      />
      {() =>
        props.value().length > 0 ? (
          <Button
            testID={props.clearTestID ?? "search-clear"}
            accessibilityLabel="Clear filter"
            onPress={props.onClear}
            style={{
              minWidth: 48,
              minHeight: 48,
              paddingHorizontal: 8,
              justifyContent: "center",
              borderRadius: t().radius,
            }}>
            <Text style={{ color: t().accent, fontSize: 13 * t().scale }}>Clear</Text>
          </Button>
        ) : null
      }
    </View>
  );
}

export function EmptyState(props: {
  theme: () => Theme;
  message: () => string;
  actionLabel?: () => string;
  onAction?: () => void;
  actionTestID?: string;
}) {
  const t = props.theme;
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 }}>
      <Text style={{ color: t().ink, fontSize: 15 * t().scale, textAlign: "center" }}>
        {props.message()}
      </Text>
      {() =>
        props.actionLabel && props.onAction ? (
          <Action
            theme={t}
            label={props.actionLabel}
            press={props.onAction}
            testID={props.actionTestID}
            compact
          />
        ) : null
      }
    </View>
  );
}

export function NoticeBanner(props: {
  theme: () => Theme;
  title: () => string;
  detail: () => string;
  actionLabel: () => string;
  onAction: () => void;
  actionTestID?: string;
}) {
  const t = props.theme;
  return (
    <View
      role="alert"
      style={{
        backgroundColor: t().container,
        borderRadius: t().radius,
        borderWidth: 2,
        borderColor: t().accent,
        padding: 14,
        gap: 8,
      }}>
      <Text style={{ color: t().accent, fontSize: 15 * t().scale }}>{props.title()}</Text>
      <Text style={{ color: t().ink, fontSize: 13 * t().scale }}>{props.detail()}</Text>
      <Action
        theme={t}
        label={props.actionLabel}
        press={props.onAction}
        testID={props.actionTestID}
        compact
      />
    </View>
  );
}

export function PanelBar(props: { theme: () => Theme; close: () => void }) {
  const t = props.theme;
  return (
    <Toolbar accessibilityLabel={t().title}
      style={{ flexDirection: t().rtl ? "row-reverse" : "row", alignItems: "center", gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t().accent, fontSize: 18 * t().scale }}>{t().title}</Text>
      </View>
      <Action theme={t} label={() => t().cancel} press={props.close} />
    </Toolbar>
  );
}
