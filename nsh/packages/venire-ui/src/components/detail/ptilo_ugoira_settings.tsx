// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_ugoira_settings.dart

import { signal, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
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
  { value: false, key: "below", labelKey: "detail.ugoira_below", glyph: "layers" as const },
  { value: true, key: "inside", labelKey: "detail.ugoira_inside", glyph: "maximize" as const },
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
          {props.title ?? tr("detail.ugoira_progress_position")}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, minWidth: 0 }}>
          {UGOIRA_OVERLAY_OPTIONS.map((opt) => {
              const label = opt.value
                ? (props.insideLabel ?? tr(opt.labelKey))
                : (props.belowLabel ?? tr(opt.labelKey));
              const isSelected = () => selected() === opt.value;
              return (
                <View
                  role="button"
                  accessibilityLabel={`${props.title ?? tr("detail.ugoira_progress_position")}：${label}`}
                  accessibilityState={{ selected: isSelected() }}
                  onClick={() => handleSelect(opt.value)}
                  style={() => ({
            cursor: "pointer",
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
                </View>
              );
            })}
        </View>
      </View>
    </Card>
  );
}

export function Tree_PtiloUgoiraSettings_build(props: PtiloUgoiraSettingsProps) {
  return <PtiloUgoiraSettings {...props} />;
}
