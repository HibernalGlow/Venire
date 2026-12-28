/**
 * NSH-39 Global Shape Customization Showcase (`nsh-m3@0.3.3` `<Shape>` + `expressive/`).
 *
 * Reuses `VenireShapeScope`, `VenireMotionScope`, `VenireExpressiveThemeProvider`,
 * and all 35 official M3E shapes (`VENIRE_EXPRESSIVE_SHAPES`), mirroring the
 * `createVenireShapeConfigFromKeyValues` persistence contract:
 * - `appearance.shapeMorphEnabled`
 * - `appearance.shapeRandomTrigger` (`ON_LAUNCH` | `PERIODIC` | `FIXED`)
 * - `appearance.shapeRandomIntervalSeconds` (`5..300`)
 * - `appearance.shapeFixedHeroPreset`
 * - `appearance.shapeApply{Avatars,Hero,EmptyStates,Badges,MediaAccents}`
 */

import { mount, Scroll, signal, Text, View } from "nsh";
import { VENIRE_EXPRESSIVE_SURFACES } from "../packages/venire-ui/src/tokens/venire_theme";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  Divider,
  Shape,
  type MaterialShape,
} from "nsh-m3";
import {
  DEFAULT_VENIRE_SHAPE_CONFIG,
  VENIRE_EXPRESSIVE_SHAPES,
  VENIRE_SHAPE_PRESETS,
  VenireExpressiveThemeProvider,
  VenireMotionScope,
  VenireShapeScope,
  createVenireShapeConfigFromKeyValues,
  labelForExpressiveShape,
  resolveSurfaceShapeKind,
  type VenirePalettePreset,
  type VenireShapeConfig,
  type VenireShapePresetId,
  type VenireShapeRandomTrigger,
  type VenireShapeSurface,
} from "../packages/venire-ui/src/components/expressive";

export const K_SHAPE_MORPH_ENABLED_KEY = "appearance.shapeMorphEnabled";
export const K_SHAPE_RANDOM_TRIGGER_KEY = "appearance.shapeRandomTrigger";
export const K_SHAPE_RANDOM_INTERVAL_KEY = "appearance.shapeRandomIntervalSeconds";
export const K_SHAPE_FIXED_HERO_PRESET_KEY = "appearance.shapeFixedHeroPreset";
export const K_SHAPE_APPLY_AVATARS_KEY = "appearance.shapeApplyAvatars";
export const K_SHAPE_APPLY_HERO_KEY = "appearance.shapeApplyHero";
export const K_SHAPE_APPLY_EMPTY_STATES_KEY = "appearance.shapeApplyEmptyStates";
export const K_SHAPE_APPLY_BADGES_KEY = "appearance.shapeApplyBadges";
export const K_SHAPE_APPLY_MEDIA_ACCENTS_KEY = "appearance.shapeApplyMediaAccents";

export const SHAPE_TRIGGER_MODES: readonly {
  readonly id: VenireShapeRandomTrigger;
  readonly label: string;
}[] = [
  { id: "ON_LAUNCH", label: "启动随机" },
  { id: "PERIODIC", label: "周期轮换" },
  { id: "FIXED", label: "固定预设" },
];

export const SHAPE_INTERVAL_OPTIONS: readonly number[] = [5, 15, 30, 60];

export const SHAPE_SURFACES: readonly {
  readonly id: VenireShapeSurface;
  readonly label: string;
  readonly key: keyof Pick<
    VenireShapeConfig,
    "applyAvatars" | "applyHero" | "applyEmptyStates" | "applyBadges" | "applyMediaAccents"
  >;
  readonly salt: number;
}[] = [
  { id: "avatar", label: "头像", key: "applyAvatars", salt: 0 },
  { id: "hero", label: "主视觉", key: "applyHero", salt: 1 },
  { id: "emptyState", label: "空状态", key: "applyEmptyStates", salt: 2 },
  { id: "badge", label: "徽标", key: "applyBadges", salt: 3 },
  { id: "mediaAccent", label: "媒体角标", key: "applyMediaAccents", salt: 4 },
];

export interface ShapeSharedStoreLike {
  boolValue?(key: string, fallback: boolean): boolean;
  stringValue?(key: string, fallback: string): string;
  intValue?(key: string, fallback: number): number;
  setSettingValue(key: string, value: unknown): Promise<void>;
}

export function readShapeConfigFromStore(
  store: ShapeSharedStoreLike,
  options: { readonly launchSeed?: number; readonly periodicTick?: number } = {},
): VenireShapeConfig {
  return createVenireShapeConfigFromKeyValues({
    readBool: (k, fb) => {
      if (store.boolValue) return store.boolValue(k, fb);
      const raw = store.stringValue?.(k, fb ? "true" : "false");
      if (raw === "true") return true;
      if (raw === "false") return false;
      return fb;
    },
    readString: (k, fb) => store.stringValue?.(k, fb) ?? fb,
    readInt: (k, fb) => {
      if (store.intValue) return store.intValue(k, fb);
      const raw = store.stringValue?.(k, String(fb)) ?? String(fb);
      const parsed = Number.parseInt(raw, 10);
      return Number.isFinite(parsed) ? parsed : fb;
    },
    launchSeed: options.launchSeed,
    periodicTick: options.periodicTick,
  });
}

export async function saveShapeConfigToStore(
  store: ShapeSharedStoreLike,
  config: VenireShapeConfig,
): Promise<void> {
  const clampedInterval = Math.min(300, Math.max(5, Math.round(config.randomIntervalSeconds)));
  await store.setSettingValue(K_SHAPE_MORPH_ENABLED_KEY, config.morphEnabled);
  await store.setSettingValue(K_SHAPE_RANDOM_TRIGGER_KEY, config.randomTrigger);
  await store.setSettingValue(K_SHAPE_RANDOM_INTERVAL_KEY, clampedInterval);
  await store.setSettingValue(K_SHAPE_FIXED_HERO_PRESET_KEY, config.fixedHeroPreset);
  await store.setSettingValue(K_SHAPE_APPLY_AVATARS_KEY, config.applyAvatars);
  await store.setSettingValue(K_SHAPE_APPLY_HERO_KEY, config.applyHero);
  await store.setSettingValue(K_SHAPE_APPLY_EMPTY_STATES_KEY, config.applyEmptyStates);
  await store.setSettingValue(K_SHAPE_APPLY_BADGES_KEY, config.applyBadges);
  await store.setSettingValue(K_SHAPE_APPLY_MEDIA_ACCENTS_KEY, config.applyMediaAccents);
}

function createInMemoryShapeStore(): ShapeSharedStoreLike & {
  writeCount: () => number;
} {
  const data: Record<string, unknown> = {};
  let writes = 0;
  return {
    writeCount: () => writes,
    boolValue: (key, fallback) => {
      const val = data[key];
      return typeof val === "boolean" ? val : fallback;
    },
    stringValue: (key, fallback) => {
      const val = data[key];
      if (val === undefined || val === null) return fallback;
      return typeof val === "string" ? val : String(val);
    },
    intValue: (key, fallback) => {
      const val = data[key];
      if (typeof val === "number" && Number.isFinite(val)) return Math.round(val);
      return fallback;
    },
    async setSettingValue(key, value) {
      writes += 1;
      data[key] = value;
    },
  };
}

export default function ShapeCustomizerShowcase() {
  const preset = signal<VenirePalettePreset>("ptiloSage");
  const isDark = signal(true);
  const draft = signal<VenireShapeConfig>(DEFAULT_VENIRE_SHAPE_CONFIG);
  const selectedShape = signal<MaterialShape>("cookie12Sided");
  const status = signal("未修改（默认 morph:true · ON_LAUNCH · 30s · 35 形状）");
  const store = createInMemoryShapeStore();

  const toggleSurface = (
    key: keyof Pick<
      VenireShapeConfig,
      "applyAvatars" | "applyHero" | "applyEmptyStates" | "applyBadges" | "applyMediaAccents"
    >,
  ) => {
    const cur = draft();
    draft.set({ ...cur, [key]: !cur[key] });
  };

  const handleSave = async () => {
    await saveShapeConfigToStore(store, draft());
    const readBack = readShapeConfigFromStore(store);
    status.set(
      `已保存(${store.writeCount()}次写回) · morph:${String(readBack.morphEnabled)} · trigger:${readBack.randomTrigger} · interval:${readBack.randomIntervalSeconds}s · preset:${readBack.fixedHeroPreset} · 形状:${selectedShape()}`,
    );
  };

  const handleReset = () => {
    draft.set(DEFAULT_VENIRE_SHAPE_CONFIG);
    selectedShape.set("cookie12Sided");
    status.set("已重置为默认草稿（点击保存应用写回）");
  };

  const setPreset = (id: VenireShapePresetId, shape: MaterialShape) => {
    draft.set({ ...draft(), fixedHeroPreset: id });
    selectedShape.set(shape);
  };

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <VenireMotionScope>
        <VenireShapeScope config={draft()}>
          <Scroll class="flex-1">
            <View
              class="w-full px-[16px] py-[14px]"
              style={{
                gap: 14,
                backgroundColor: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.canvas : VENIRE_EXPRESSIVE_SURFACES.light.canvas,
              }}
            >
              {/* Header */}
              <View class="w-full flex-row items-center justify-between">
                <View style={{ gap: 2 }}>
                  <Text
                    class="text-[18px] font-bold"
                    style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurface : VENIRE_EXPRESSIVE_SURFACES.light.onSurface }}
                  >
                    全局形状定制（NSH-39 R13）
                  </Text>
                  <Text
                    testID="shape-customizer-status"
                    class="text-[12px]"
                    style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant : VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant }}
                  >
                    {status()}
                  </Text>
                </View>
                <View class="flex-row items-center" style={{ gap: 8 }}>
                  <Button
                    accessibilityLabel="切换主题预设"
                testID="shape-toggle-preset"
                    variant="tonal"
                    size="small"
                    label={preset() === "ptiloSage" ? "切 Energy" : "切 Sage"}
                    onPress={() => preset.set(preset() === "ptiloSage" ? "energy" : "ptiloSage")}
                  />
                  <Button
                    accessibilityLabel="切换深浅色"
                testID="shape-toggle-theme"
                    variant="outlined"
                    size="small"
                    label={isDark() ? "切浅色" : "切深色"}
                    onPress={() => isDark.set(!isDark())}
                  />
                </View>
              </View>

              {/* Scope Controls Card */}
              <Card variant="outlined" radius={22} containerColor="surfaceContainerLow" class="w-full">
                <View class="w-full px-[16px] py-[14px]" style={{ gap: 12 }}>
                  <View class="w-full flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
                    <View class="flex-row items-center" style={{ gap: 8 }}>
                      <Badge
                        inline={true}
                        label="VenireShapeScope"
                        containerColor="secondaryContainer"
                        contentColor="onSecondaryContainer"
                      />
                      <Chip
                        testID="shape-toggle-morph"
                        variant="filter"
                        label={draft().morphEnabled ? "全局形状开" : "全局形状关"}
                        selected={draft().morphEnabled}
                        onPress={() => draft.set({ ...draft(), morphEnabled: !draft().morphEnabled })}
                      />
                    </View>

                    <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                      {SHAPE_TRIGGER_MODES.map((mode) => (
                        <ButtonGroupItem
                          testID={`shape-trigger-${mode.id}`}
                          label={mode.label}
                          selected={draft().randomTrigger === mode.id}
                          onPress={() => draft.set({ ...draft(), randomTrigger: mode.id })}
                        />
                      ))}
                    </ButtonGroup>
                  </View>

                  {/* Interval selector (shown when PERIODIC, disabled-safe otherwise) */}
                  <View class="w-full flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
                    <Text class="text-[12px]" style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant : VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant }}>
                      轮换间隔（仅 PERIODIC 生效）：
                    </Text>
                    <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                      {SHAPE_INTERVAL_OPTIONS.map((sec) => (
                        <ButtonGroupItem
                          testID={`shape-interval-${sec}`}
                          label={`${sec}秒`}
                          selected={draft().randomIntervalSeconds === sec}
                          onPress={() => draft.set({ ...draft(), randomIntervalSeconds: sec })}
                        />
                      ))}
                    </ButtonGroup>
                  </View>

                  {/* 6 Hero Presets */}
                  <View style={{ gap: 6 }}>
                    <Text class="text-[12px]" style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant : VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant }}>
                      固定主视觉预设（6 款）
                    </Text>
                    <View class="flex-row flex-wrap items-center" style={{ gap: 8 }}>
                      {VENIRE_SHAPE_PRESETS.map((p) => (
                        <Chip
                          testID={`shape-preset-${p.id}`}
                          variant="filter"
                          label={`预设·${p.zhLabel}`}
                          selected={draft().fixedHeroPreset === p.id}
                          onPress={() => setPreset(p.id, p.shape)}
                        />
                      ))}
                    </View>
                  </View>

                  <Divider orientation="horizontal" inset="fullWidth" />

                  {/* 5 Per-surface switches + live Shape previews */}
                  <View style={{ gap: 8 }}>
                    <Text class="text-[12px]" style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant : VENIRE_EXPRESSIVE_SURFACES.light.onSurfaceVariant }}>
                      作用域开关与实时预览（morph 关闭时自动回退 circle）
                    </Text>
                    <View class="flex-row flex-wrap" style={{ gap: 10 }}>
                      {SHAPE_SURFACES.map((surface) => {
                        const resolved = () =>
                          resolveSurfaceShapeKind(draft(), surface.id, {
                            salt: surface.salt,
                            overrideKind: surface.id === "hero" ? selectedShape() : null,
                          }) ?? "circle";
                        const active = () => draft().morphEnabled && draft()[surface.key];
                        return (
                          <Card
                            variant="outlined"
                            radius={16}
                            containerColor="surfaceContainer"
                          >
                            <View
                              class="items-center px-[12px] py-[10px]"
                              style={{ gap: 6, minWidth: 96 }}
                            >
                              <Shape
                                testID={`shape-preview-${surface.id}`}
                                shape={resolved()}
                                size={42}
                                containerColor={active() ? "primaryContainer" : "surfaceVariant"}
                                contentColor={active() ? "onPrimaryContainer" : "onSurfaceVariant"}
                              >
                                <Text class="text-[10px] font-bold">
                                  {active() ? "ON" : "OFF"}
                                </Text>
                              </Shape>
                              <Chip
                                testID={`shape-surface-${surface.id}`}
                                variant="filter"
                                label={surface.label}
                                selected={draft()[surface.key]}
                                onPress={() => toggleSurface(surface.key)}
                              />
                            </View>
                          </Card>
                        );
                      })}
                    </View>
                  </View>
                </View>
              </Card>

              {/* All 35 Official M3E Shapes Selector */}
              <Card variant="outlined" radius={22} containerColor="surfaceContainerLow" class="w-full">
                <View class="w-full px-[16px] py-[14px]" style={{ gap: 10 }}>
                  <View class="w-full flex-row items-center justify-between">
                    <Text
                      class="text-[15px] font-bold"
                      style={{ color: isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurface : VENIRE_EXPRESSIVE_SURFACES.light.onSurface }}
                    >
                      官方 35 形状选择器（当前：{labelForExpressiveShape(selectedShape())}）
                    </Text>
                    <Badge
                      inline={true}
                      label={`${VENIRE_EXPRESSIVE_SHAPES.length} 形状`}
                      containerColor="primaryContainer"
                      contentColor="onPrimaryContainer"
                    />
                  </View>

                  <View class="flex-row flex-wrap" style={{ gap: 8 }}>
                    {VENIRE_EXPRESSIVE_SHAPES.map((entry) => {
                      const isSelected = () => selectedShape() === entry.shape;
                      return (
                        <Card
                          variant={isSelected() ? "filled" : "outlined"}
                          radius={14}
                          containerColor={isSelected() ? "secondaryContainer" : "surfaceContainer"}
                        >
                          <View
                            class="items-center px-[8px] py-[8px]"
                            style={{ gap: 4, minWidth: 88 }}
                          >
                            <Shape
                              testID={`shape-tile-${entry.shape}`}
                              shape={entry.shape}
                              size={36}
                              containerColor={isSelected() ? "primary" : "surfaceVariant"}
                              contentColor={isSelected() ? "onPrimary" : "onSurfaceVariant"}
                            />
                            <Chip
                              testID={`shape-select-${entry.shape}`}
                              variant="filter"
                              label={entry.label}
                              selected={isSelected()}
                              onPress={() => selectedShape.set(entry.shape)}
                            />
                          </View>
                        </Card>
                      );
                    })}
                  </View>

                  <Divider orientation="horizontal" inset="fullWidth" />

                  {/* Footer Actions */}
                  <View class="w-full flex-row items-center justify-between pt-[2px]">
                    <Button
                      accessibilityLabel="重置形状默认配置"
                  testID="shape-reset"
                      variant="text"
                      size="small"
                      label="重置默认"
                      onPress={handleReset}
                    />
                    <Button
                      accessibilityLabel="保存形状配置"
                  testID="shape-save"
                      variant="filled"
                      size="small"
                      label="保存应用"
                      onPress={() => {
                        void handleSave();
                      }}
                    />
                  </View>
                </View>
              </Card>
            </View>
          </Scroll>
        </VenireShapeScope>
      </VenireMotionScope>
    </VenireExpressiveThemeProvider>
  );
}

mount(ShapeCustomizerShowcase);
