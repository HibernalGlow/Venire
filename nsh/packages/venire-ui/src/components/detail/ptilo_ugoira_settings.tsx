// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_ugoira_settings.dart

import { Each, Pressable, signal, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export const ptiloUgoiraOverlayKey = "ptiloExtensions.detail.ugoiraProgressOverlay";

export interface PtiloUgoiraSettingsProps {
  readonly title?: string;
  readonly overlay?: boolean;
  readonly onChanged?: (inside: boolean) => void;
  readonly belowLabel?: string;
  readonly insideLabel?: string;
}

const UGOIRA_OVERLAY_OPTIONS = [
  { value: false, key: "below", defaultLabel: "置于下方", glyph: "layers" as const },
  { value: true, key: "inside", defaultLabel: "叠于画内", glyph: "maximize" as const },
] as const;

export function PtiloUgoiraSettings(props: PtiloUgoiraSettingsProps) {
  const theme = useVenireExpressiveTheme();
  const selected = signal<boolean>(props.overlay ?? false);

  const handleSelect = (inside: boolean) => {
    selected.set(inside);
    props.onChanged?.(inside);
  };

  return (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 14, flexDirection: "column", gap: 10, minWidth: 0 }}>
        <Text
          style={() => ({
            fontSize: 13,
            fontWeight: "700",
            color: theme().scheme.onSurface,
            flexShrink: 1,
          })}
        >
          {props.title ?? "动图进度条位置"}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, minWidth: 0 }}>
          <Each of={UGOIRA_OVERLAY_OPTIONS} key={(opt) => opt.key}>
            {(opt) => {
              const label = opt.value
                ? (props.insideLabel ?? opt.defaultLabel)
                : (props.belowLabel ?? opt.defaultLabel);
              const isSelected = () => selected() === opt.value;
              return (
                <Pressable
                  role="button"
                  accessibilityLabel={`${props.title ?? "动图进度条位置"}：${label}`}
                  accessibilityState={{ selected: isSelected() }}
                  onPress={() => handleSelect(opt.value)}
                  style={() => ({
                    flex: 1,
                    flexShrink: 1,
                    minWidth: 96,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: isSelected()
                      ? theme().scheme.primary
                      : theme().scheme.outlineVariant,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    backgroundColor: isSelected()
                      ? theme().scheme.primaryContainer
                      : theme().scheme.surfaceContainerHigh,
                  })}
                >
                  <DetailGlyph
                    name={opt.glyph}
                    size={15}
                    color={() =>
                      isSelected()
                        ? theme().scheme.onPrimaryContainer
                        : theme().scheme.onSurfaceVariant
                    }
                  />
                  <Text
                    style={() => ({
                      fontSize: 12,
                      fontWeight: isSelected() ? "700" : "500",
                      color: isSelected()
                        ? theme().scheme.onPrimaryContainer
                        : theme().scheme.onSurfaceVariant,
                      flexShrink: 1,
                    })}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            }}
          </Each>
        </View>
      </View>
    </Card>
  );
}

export function Tree_PtiloUgoiraSettings_build(props: PtiloUgoiraSettingsProps) {
  return <PtiloUgoiraSettings {...props} />;
}
