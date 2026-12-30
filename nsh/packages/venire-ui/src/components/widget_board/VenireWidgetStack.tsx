/**
 * Stacked widget container with capsule navigation switcher bar.
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_widget_grid/lib/src/venire_widget_stack.dart`
 */

import { computed, Scroll, signal, Text, View, type JSX } from "nsh";
import { Button as BaseButton } from "nsh/base";
import { Icon } from "nsh-m3";
import {
  ARROW_BACK as CHEVRON_LEFT,
  CHEVRON_RIGHT,
} from "nsh-m3/icons/rounded";
import {
  configureVenireLayoutSpring,
  useVenireExpressiveTheme,
  useVenireMotion,
} from "../expressive";

export interface VenireWidgetStackEntry {
  readonly id: string;
  readonly title: string;
  readonly child: JSX.Element | (() => JSX.Element);
}

export interface VenireWidgetStackProps {
  readonly stackId: string;
  readonly entries: readonly VenireWidgetStackEntry[];
  readonly activeIndex?: number;
  readonly isEditing?: boolean;
  readonly expandContent?: boolean;
  readonly onActiveIndexChanged?: (index: number) => void;
}

function renderEntry(entry: VenireWidgetStackEntry): JSX.Element {
  return typeof entry.child === "function" ? entry.child() : entry.child;
}

function hexWithAlpha(color: string, alpha: number): string {
  const trimmed = color.trim();
  if (!trimmed.startsWith("#") || trimmed.length !== 7) return trimmed;
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${trimmed}${a}`;
}

export function VenireWidgetStack(props: VenireWidgetStackProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const internalIndex = signal(0);

  const safeIndex = computed(() => {
    const len = props.entries.length;
    if (len === 0) return 0;
    const raw = props.activeIndex !== undefined ? props.activeIndex : internalIndex();
    return Math.min(len - 1, Math.max(0, raw));
  });

  const selectIndex = (nextRaw: number) => {
    const len = props.entries.length;
    if (len <= 1) return;
    const target = Math.min(len - 1, Math.max(0, nextRaw));
    if (target === safeIndex()) return;
    configureVenireLayoutSpring("navTab", motion().tier, motion().systemReducedMotion);
    if (props.activeIndex === undefined) {
      internalIndex.set(target);
    }
    props.onActiveIndexChanged?.(target);
  };

  const step = (delta: number) => {
    const len = props.entries.length;
    if (len <= 1) return;
    selectIndex((safeIndex() + delta + len) % len);
  };

  const renderNavBar = () => {
    const c = theme().colors;
    const idx = safeIndex();
    const len = props.entries.length;
    return (
      <View
        testID={`venire_widget_stack_nav_${props.stackId}`}
        style={{
          height: 30,
          marginTop: 6,
          paddingHorizontal: 4,
          paddingVertical: 2,
          borderRadius: 999,
          backgroundColor: hexWithAlpha(c.surfaceContainerHigh, 0.85),
          flexDirection: "row",
          alignItems: "center",
          gap: 2,
        }}
      >
        <BaseButton
          testID={`venire_widget_stack_prev_${props.stackId}`}
          accessibilityLabel="上一个堆叠组件"
          onPress={() => step(-1)}
          style={{
            width: 24,
            height: 24,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "transparent",
          }}
        >
          <Icon source={CHEVRON_LEFT} size={16} color={c.onSurfaceVariant} />
        </BaseButton>

        <Scroll
          horizontal={true}
          style={{ flex: 1, minWidth: 0 }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            {props.entries.map((entry, i) => {
              const selected = i === idx;
              return (
                <BaseButton
                  testID={`venire_widget_stack_tab_${props.stackId}_${entry.id}`}
                  onPress={() => selectIndex(i)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 5,
                    paddingHorizontal: selected ? 10 : 8,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: selected ? c.primaryContainer : "transparent",
                  }}
                >
                  <View
                    style={{
                      width: selected ? 12 : 5,
                      height: 5,
                      borderRadius: 999,
                      backgroundColor: selected
                        ? c.primary
                        : hexWithAlpha(c.onSurfaceVariant, 0.42),
                    }}
                  />
                  <Text
                    style={{
                      maxWidth: 108,
                      fontSize: 11,
                      fontWeight: selected ? "800" : "600",
                      color: selected ? c.onPrimaryContainer : c.onSurfaceVariant,
                    }}
                  >
                    {entry.title}
                  </Text>
                </BaseButton>
              );
            })}
          </View>
        </Scroll>

        <Text
          testID={`venire_widget_stack_counter_${props.stackId}`}
          style={{
            paddingHorizontal: 4,
            fontSize: 10,
            fontWeight: "700",
            color: c.onSurfaceVariant,
          }}
        >
          {`${idx + 1}/${len}`}
        </Text>

        <BaseButton
          testID={`venire_widget_stack_next_${props.stackId}`}
          accessibilityLabel="下一个堆叠组件"
          onPress={() => step(1)}
          style={{
            width: 24,
            height: 24,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "transparent",
          }}
        >
          <Icon source={CHEVRON_RIGHT} size={16} color={c.onSurfaceVariant} />
        </BaseButton>
      </View>
    );
  };

  return (
    <View
      testID={`venire_widget_stack_${props.stackId}`}
      style={{
        flex: props.expandContent !== false ? 1 : undefined,
        width: "100%",
        height: props.expandContent !== false ? "100%" : undefined,
        flexDirection: "column",
      }}
    >
      {(() => {
        if (props.entries.length === 0) return null;
        if (props.entries.length === 1) return renderEntry(props.entries[0]);
        const activeEntry = props.entries[safeIndex()];
        return (
          <View
            style={{
              flex: props.expandContent !== false ? 1 : undefined,
              flexDirection: "column",
            }}
          >
            <View
              testID={`stack_page_${activeEntry.id}`}
              style={{
                flex: props.expandContent !== false ? 1 : undefined,
                minHeight: 0,
              }}
            >
              {renderEntry(activeEntry)}
            </View>
            {renderNavBar()}
          </View>
        );
      })()}
    </View>
  );
}
