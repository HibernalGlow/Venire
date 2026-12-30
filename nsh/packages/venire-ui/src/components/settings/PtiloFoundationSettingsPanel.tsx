/**
 * P0 foundation settings panel — 1:1 port of Flutter's card density controls
 * (`vendor/ptilo/flutter/lib/features/dialogs/ptilo_feed_density_popover.dart`).
 *
 * Writes through the caller's single-source-of-truth binding (in workbench:
 * `freyaSharedStore.setSettingValue` -> `settings.set` -> `~/.freya/`), never
 * maintaining a second independent config store (NSH-32 invariant).
 *
 * Independent adapter: does not modify shared barrels or generated files.
 */

import { signal, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  PTILO_WATERFALL_SPACING_MAX,
  PTILO_WATERFALL_SPACING_MIN,
  type PtiloCardAspectMode,
  type PtiloFeedLayoutMode,
} from "../discover/PtiloMasonryGrid";

export interface PtiloFoundationSettingsBinding {
  readonly getString: (key: string, fallback: string) => string;
  readonly getNumber: (key: string, fallback: number) => number;
  readonly getBool: (key: string, fallback: boolean) => boolean;
  readonly setValues: (entries: readonly (readonly [string, unknown])[]) => Promise<void>;
}

export interface PtiloFoundationSettingsDraft {
  readonly feedLayoutMode: PtiloFeedLayoutMode;
  readonly cardMinWidthDp: number;
  readonly cardGridSpacingDp: number;
  readonly cardAspectMode: PtiloCardAspectMode;
  readonly themeMode: "dark" | "light";
}

export const PTILO_FOUNDATION_SETTING_KEYS = {
  feedLayoutMode: "cards.feedLayoutMode",
  cardMinWidthDp: "cards.cardMinWidthDp",
  cardGridSpacingDp: "cards.cardGridSpacingDp",
  cardAspectMode: "cards.cardAspectMode",
  themeMode: "appearance.themeMode",
} as const;

function parseAspectMode(raw: string): PtiloCardAspectMode {
  const lower = raw.toLowerCase();
  if (lower === "square" || lower === "portrait" || lower === "landscape") return lower;
  return "masonry";
}

function parseLayoutMode(raw: string): PtiloFeedLayoutMode {
  const lower = raw.toLowerCase();
  if (lower === "stream" || lower === "grid") return lower;
  return "masonry";
}

export function readFoundationSettingsDraft(
  binding: PtiloFoundationSettingsBinding,
): PtiloFoundationSettingsDraft {
  return {
    feedLayoutMode: parseLayoutMode(
      binding.getString(PTILO_FOUNDATION_SETTING_KEYS.feedLayoutMode, "masonry"),
    ),
    cardMinWidthDp: Math.round(
      binding.getNumber(PTILO_FOUNDATION_SETTING_KEYS.cardMinWidthDp, 210),
    ),
    cardGridSpacingDp: Math.round(
      binding.getNumber(PTILO_FOUNDATION_SETTING_KEYS.cardGridSpacingDp, 12),
    ),
    cardAspectMode: parseAspectMode(
      binding.getString(PTILO_FOUNDATION_SETTING_KEYS.cardAspectMode, "MASONRY"),
    ),
    themeMode: binding.getString(PTILO_FOUNDATION_SETTING_KEYS.themeMode, "dark") === "light"
      ? "light"
      : "dark",
  };
}

export function foundationSettingsEntries(
  draft: PtiloFoundationSettingsDraft,
): readonly (readonly [string, unknown])[] {
  return [
    [PTILO_FOUNDATION_SETTING_KEYS.feedLayoutMode, draft.feedLayoutMode],
    [PTILO_FOUNDATION_SETTING_KEYS.cardMinWidthDp, draft.cardMinWidthDp],
    [PTILO_FOUNDATION_SETTING_KEYS.cardGridSpacingDp, draft.cardGridSpacingDp],
    [PTILO_FOUNDATION_SETTING_KEYS.cardAspectMode, draft.cardAspectMode.toUpperCase()],
    [PTILO_FOUNDATION_SETTING_KEYS.themeMode, draft.themeMode],
  ];
}

function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

const ASPECT_OPTIONS: readonly { readonly mode: PtiloCardAspectMode; readonly label: string }[] = [
  { mode: "masonry", label: "原比例" },
  { mode: "square", label: "1:1" },
  { mode: "portrait", label: "3:4" },
  { mode: "landscape", label: "4:3" },
];

export interface PtiloFoundationSettingsPanelProps {
  readonly binding: PtiloFoundationSettingsBinding;
  readonly isDark: () => boolean;
  readonly onSaved?: (draft: PtiloFoundationSettingsDraft) => void;
  readonly testID?: string;
}

export function PtiloFoundationSettingsPanel(props: PtiloFoundationSettingsPanelProps) {
  const initial = readFoundationSettingsDraft(props.binding);
  const draft = signal<PtiloFoundationSettingsDraft>(initial);
  const saving = signal(false);
  const saveError = signal<string | null>(null);
  const savedTick = signal(0);

  const patch = (next: Partial<PtiloFoundationSettingsDraft>) => {
    saveError.set(null);
    draft.update((prev) => ({ ...prev, ...next }));
  };

  const persisted = () => readFoundationSettingsDraft(props.binding);
  const dirty = () => {
    const cur = draft();
    const saved = persisted();
    return foundationSettingsEntries(cur).some(
      ([key, value]) => String(value).toLowerCase() !== String(
        foundationSettingsEntries(saved).find(([k]) => k === key)?.[1] ?? "",
      ).toLowerCase(),
    );
  };

  const save = async () => {
    if (saving()) return;
    saving.set(true);
    saveError.set(null);
    try {
      const next = draft();
      await props.binding.setValues(foundationSettingsEntries(next));
      draft.set(readFoundationSettingsDraft(props.binding));
      savedTick.update((v) => v + 1);
      props.onSaved?.(next);
    } catch {
      saveError.set("保存设置失败，请重试");
    } finally {
      saving.set(false);
    }
  };

  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const bg = () => c().surfaceContainerLow;
  const card = () => c().surfaceContainerHigh;
  const text = () => c().onSurface;
  const muted = () => c().onSurfaceVariant;
  const accent = () => c().primary;
  const onAccent = () => c().onPrimary;
  const border = () => c().outlineVariant;
  const errorColor = () => c().error;

  const chip = (label: string, selected: boolean, onPress: () => void, id: string) => (
    <View
      role="button"
      testID={id}
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 10,
        backgroundColor: selected ? accent() : card(),
        borderWidth: 1,
        borderColor: selected ? accent() : border(),
        flexShrink: 1,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: selected ? "700" : "500",
          color: selected ? onAccent() : text(),
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
    </View>
  );

  const stepper = (
    label: string,
    value: number,
    min: number,
    max: number,
    step: number,
    id: string,
    onChange: (v: number) => void,
  ) => {
    const atMin = value <= min;
    const atMax = value >= max;
    return (
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
        <Text style={{ flex: 1, flexShrink: 1, fontSize: 12.5, fontWeight: "600", color: text() }}>
          {label}
        </Text>
        <View
          role="button"
          testID={`${id}-dec`}
          accessibilityLabel={`减少${label}`}
          accessibilityState={{ disabled: atMin }}
          onPress={() => {
            if (atMin) return;
            onChange(clampInt(value - step, min, max));
          }}
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: card(),
            borderWidth: 1,
            borderColor: border(),
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            opacity: atMin ? 0.45 : 1,
          }}
        >
          <Text style={{ fontSize: 16, color: text() }}>−</Text>
        </View>
        <Text testID={`${id}-value`} style={{ fontSize: 12.5, fontWeight: "700", color: text(), minWidth: 52, textAlign: "center", flexShrink: 0 }}>
          {`${value} dp`}
        </Text>
        <View
          role="button"
          testID={`${id}-inc`}
          accessibilityLabel={`增加${label}`}
          accessibilityState={{ disabled: atMax }}
          onPress={() => {
            if (atMax) return;
            onChange(clampInt(value + step, min, max));
          }}
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: card(),
            borderWidth: 1,
            borderColor: border(),
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            opacity: atMax ? 0.45 : 1,
          }}
        >
          <Text style={{ fontSize: 16, color: text() }}>+</Text>
        </View>
      </View>
    );
  };

  return (
    <View
      testID={props.testID ?? "foundation-settings-panel"}
      style={{
        width: "100%",
        maxWidth: 320,
        padding: 16,
        borderRadius: 16,
        backgroundColor: bg(),
        borderWidth: 1,
        borderColor: border(),
        rowGap: 12,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: text(), flexShrink: 1 }}>
        瀑布流样式与密度
      </Text>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 11.5, color: muted() }}>布局模式</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
          {chip("瀑布流", draft().feedLayoutMode === "masonry", () => patch({ feedLayoutMode: "masonry" }), "settings-layout-masonry")}
          {chip("信息流", draft().feedLayoutMode === "stream", () => patch({ feedLayoutMode: "stream" }), "settings-layout-stream")}
        </View>
      </View>

      {stepper("卡片列宽", draft().cardMinWidthDp, PTILO_WATERFALL_MIN_WIDTH_MIN, PTILO_WATERFALL_MIN_WIDTH_MAX, 10, "settings-min-width", (v) =>
        patch({ cardMinWidthDp: v }),
      )}
      {stepper("网格间距", draft().cardGridSpacingDp, PTILO_WATERFALL_SPACING_MIN, PTILO_WATERFALL_SPACING_MAX, 2, "settings-spacing", (v) =>
        patch({ cardGridSpacingDp: v }),
      )}

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 11.5, color: muted() }}>画幅宽高比</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          {ASPECT_OPTIONS.map((opt) =>
            chip(opt.label, draft().cardAspectMode === opt.mode, () => patch({ cardAspectMode: opt.mode }), `settings-aspect-${opt.mode}`),
          )}
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 11.5, color: muted() }}>外观主题</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
          {chip("深色", draft().themeMode === "dark", () => patch({ themeMode: "dark" }), "settings-theme-dark")}
          {chip("浅色", draft().themeMode === "light", () => patch({ themeMode: "light" }), "settings-theme-light")}
        </View>
      </View>

      <View
        role="button"
        testID="settings-save"
        accessibilityLabel={saving() ? "正在保存设置" : dirty() ? "保存设置" : "设置已保存"}
        accessibilityState={{ disabled: saving() || !dirty(), busy: saving() }}
        onPress={() => {
          if (saving()) return;
          void save();
        }}
        style={{
          paddingVertical: 10,
          borderRadius: 10,
          backgroundColor: dirty() ? accent() : card(),
          borderWidth: 1,
          borderColor: accent(),
          alignItems: "center",
          opacity: saving() ? 0.65 : 1,
        }}
      >
        <Text style={{ fontSize: 13, fontWeight: "700", color: dirty() ? onAccent() : muted() }}>
          {saving() ? "保存中…" : dirty() ? "保存设置" : "已保存"}
        </Text>
      </View>
      {saveError() != null && (
        <Text testID="settings-save-error" style={{ fontSize: 11.5, color: errorColor(), flexShrink: 1 }}>
          {saveError()}
        </Text>
      )}
      <Text testID="settings-saved-tick" style={{ fontSize: 10, color: muted() }}>
        {`持久化写入次数 ${savedTick()}`}
      </Text>
    </View>
  );
}
