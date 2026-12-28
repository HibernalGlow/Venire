// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_config_sheet.dart
// Aligned 1:1 with Rust `collection_runs.rs` (13 exact `rawJson.collectionConfig` keys,
// defaults, min/max clamping, and step sizes).
import { Each, Input, Scroll, signal, Text, View, type VNode } from "nsh";
import { Button, Card, Divider, IconButton, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  DEFAULT_LOCAL_RANKING_CONFIG,
  LOCAL_RANKING_NUMBER_FIELDS,
  LOCAL_RANKING_TOGGLE_FIELDS,
  clampLocalRankingNumber,
  normalizeLocalRankingConfig,
  stepLocalRankingNumber,
  type PtiloLocalRankingConfig,
  type PtiloLocalRankingNumberFieldMeta,
  type PtiloLocalRankingNumberKey,
  type PtiloLocalRankingToggleFieldMeta,
  type PtiloLocalRankingToggleKey,
} from "../local_ranking/PtiloLocalRankingSettingsModel";

export interface PtiloLocalRankingConfigSheetProps {
  readonly presetName?: string;
  /** Canonical config object matching Rust `rawJson.collectionConfig`. */
  readonly config?: Partial<PtiloLocalRankingConfig>;
  /** Called with a single-field patch ready for `local_ranking.config.set`. */
  readonly onPatchConfig?: (patch: Partial<PtiloLocalRankingConfig>) => void;
  /** Optional legacy callback for individual toggle changes. */
  readonly onToggle?: (key: PtiloLocalRankingToggleKey, next: boolean) => void;
  /** Optional legacy callback for individual numeric field changes (clamped). */
  readonly onNumberChange?: (key: PtiloLocalRankingNumberKey, value: number) => void;
  readonly onSave?: (config: PtiloLocalRankingConfig) => void;
  readonly onClose?: () => void;
  /** Legacy compatibility aliases (prefer `config`). */
  readonly autoCollect?: boolean;
  readonly collectOnOpen?: boolean;
  readonly collectOnStartup?: boolean;
  readonly collectOnNetworkRestore?: boolean;
  readonly recordSnapshots?: boolean;
  readonly unlimitedTimeRange?: boolean;
  readonly incrementalIntervalMinutes?: number;
  readonly fullRefreshIntervalMinutes?: number;
  readonly maxPagesPerRun?: number;
  readonly maxDetailUpdatesPerRun?: number;
  readonly recentWindowMinutes?: number;
}

function resolveInitialConfig(
  props: PtiloLocalRankingConfigSheetProps,
): PtiloLocalRankingConfig {
  return normalizeLocalRankingConfig({
    ...DEFAULT_LOCAL_RANKING_CONFIG,
    ...(props.autoCollect !== undefined ? { automatic: props.autoCollect } : null),
    ...(props.collectOnOpen !== undefined ? { onOpen: props.collectOnOpen } : null),
    ...(props.collectOnStartup !== undefined ? { onStartup: props.collectOnStartup } : null),
    ...(props.collectOnNetworkRestore !== undefined
      ? { onNetworkRestored: props.collectOnNetworkRestore }
      : null),
    ...(props.recordSnapshots !== undefined
      ? { captureSnapshots: props.recordSnapshots }
      : null),
    ...(props.unlimitedTimeRange !== undefined
      ? { unrestrictedTimeRange: props.unlimitedTimeRange }
      : null),
    ...(props.incrementalIntervalMinutes !== undefined
      ? { incrementalMinutes: props.incrementalIntervalMinutes }
      : null),
    ...(props.fullRefreshIntervalMinutes !== undefined
      ? { refreshMinutes: props.fullRefreshIntervalMinutes }
      : null),
    ...(props.maxPagesPerRun !== undefined ? { maxPages: props.maxPagesPerRun } : null),
    ...(props.maxDetailUpdatesPerRun !== undefined
      ? { maxDetailsPerRun: props.maxDetailUpdatesPerRun }
      : null),
    ...(props.recentWindowMinutes !== undefined
      ? { newestMinutes: props.recentWindowMinutes }
      : null),
    ...props.config,
  });
}

function renderToggleGroup(
  items: readonly PtiloLocalRankingToggleFieldMeta[],
  draft: () => PtiloLocalRankingConfig,
  onChange: (key: PtiloLocalRankingToggleKey, next: boolean) => void,
  scheme: () => ReturnType<ReturnType<typeof useVenireExpressiveTheme>>["colors"],
): VNode {
  return (
    <View style={{ rowGap: 8 }}>
      <Each items={items} key={(t) => t.key}>
        {(opt) => (
          <Card
            testID={`local_ranking_cfg_toggle_${opt.key}`}
            variant="outlined"
            shape="large"
            containerColor="surfaceContainerLow"
            accessibilityLabel={opt.title}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 10,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 10,
            }}
          >
            <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
              <Text style={{ fontSize: 13.5, fontWeight: "700", color: scheme().onSurface }}>
                {opt.title}
              </Text>
              <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
                {opt.subtitle}
              </Text>
            </View>
            <Switch
              checked={draft()[opt.key]}
              accessibilityLabel={`切换${opt.title}`}
              onChange={(next) => onChange(opt.key, next)}
            />
          </Card>
        )}
      </Each>
    </View>
  );
}

/**
 * Toggle switch group matching `_ConfigBody.build._buildToggles`.
 */
export function Tree__ConfigBody_build_buildToggles(
  props: PtiloLocalRankingConfigSheetProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const draft = signal<PtiloLocalRankingConfig>(resolveInitialConfig(props));

  const handleToggle = (key: PtiloLocalRankingToggleKey, next: boolean) => {
    draft.set({ ...draft(), [key]: next });
    props.onToggle?.(key, next);
    props.onPatchConfig?.({ [key]: next });
  };

  return renderToggleGroup(LOCAL_RANKING_TOGGLE_FIELDS, draft, handleToggle, scheme);
}

/**
 * Config sheet body matching `_ConfigBody.build` with all 13 Rust-backed fields,
 * section grouping, range hints, and min/max/step clamping controls.
 */
export function Tree__ConfigBody_build(
  props: PtiloLocalRankingConfigSheetProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const presetName = props.presetName ?? "默认预设";
  const draft = signal<PtiloLocalRankingConfig>(resolveInitialConfig(props));

  const triggerToggles = LOCAL_RANKING_TOGGLE_FIELDS.filter((t) => t.group === "trigger");
  const scopeToggles = LOCAL_RANKING_TOGGLE_FIELDS.filter((t) => t.group === "scope");

  const handleToggle = (key: PtiloLocalRankingToggleKey, next: boolean) => {
    draft.set({ ...draft(), [key]: next });
    props.onToggle?.(key, next);
    props.onPatchConfig?.({ [key]: next });
  };

  const handleNumberCommit = (key: PtiloLocalRankingNumberKey, raw: number) => {
    if (!Number.isFinite(raw)) return;
    const clamped = clampLocalRankingNumber(key, raw);
    draft.set({ ...draft(), [key]: clamped });
    props.onNumberChange?.(key, clamped);
    props.onPatchConfig?.({ [key]: clamped });
  };

  const handleStep = (field: PtiloLocalRankingNumberFieldMeta, direction: -1 | 1) => {
    const next = stepLocalRankingNumber(field.key, draft()[field.key], direction);
    handleNumberCommit(field.key, next);
  };

  return (
    <Scroll style={{ width: "100%", backgroundColor: scheme().surface }}>
      <View
        testID="ptilo_local_ranking_config_sheet"
        accessibilityLabel={`采集设置 · ${presetName}`}
        style={{ padding: 16, rowGap: 14, paddingBottom: 24 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <Text style={{ flex: 1, fontSize: 16, fontWeight: "800", color: scheme().onSurface }}>
            {`采集设置 · ${presetName}`}
          </Text>
          {props.onClose ? (
            <Button
              variant="text"
              size="extraSmall"
              label="取消"
              accessibilityLabel="关闭采集设置"
              onPress={props.onClose}
            />
          ) : null}
        </View>

        <Card
          variant="outlined"
          shape="medium"
          containerColor="surfaceContainer"
          style={{ paddingHorizontal: 12, paddingVertical: 9 }}
        >
          <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
            仅作用于当前预设；设备条件沿用全局「采集条件」，改动即时生效
          </Text>
        </Card>

        <View style={{ rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().primary }}>
            自动采集与触发
          </Text>
          {renderToggleGroup(triggerToggles, draft, handleToggle, scheme)}
        </View>

        <View style={{ rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().primary }}>
            范围与热度快照
          </Text>
          {renderToggleGroup(scopeToggles, draft, handleToggle, scheme)}
        </View>

        <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />

        <View style={{ rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme().primary }}>
            频率与上限参数
          </Text>
          <Each items={LOCAL_RANKING_NUMBER_FIELDS} key={(f) => f.key}>
            {(field) => {
              const current = () => draft()[field.key];
              return (
                <Card
                  testID={`local_ranking_cfg_row_${field.key}`}
                  variant="outlined"
                  shape="large"
                  containerColor="surfaceContainerLow"
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    columnGap: 10,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: "700", color: scheme().onSurface }}>
                      {field.label}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
                      {`范围 ${field.hint}`}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
                    <IconButton
                      testID={`local_ranking_cfg_dec_${field.key}`}
                      variant="tonal"
                      size="extraSmall"
                      accessibilityLabel={`减少${field.label}`}
                      disabled={current() <= field.min}
                      onPress={() => handleStep(field, -1)}
                    >
                      <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
                        −
                      </Text>
                    </IconButton>
                    <Input
                      testID={`local_ranking_cfg_input_${field.key}`}
                      value={String(current())}
                      placeholder={String(DEFAULT_LOCAL_RANKING_CONFIG[field.key])}
                      accessibilityLabel={field.label}
                      onChange={(v) => {
                        const parsed = Number.parseInt(v.trim(), 10);
                        if (Number.isFinite(parsed)) {
                          handleNumberCommit(field.key, parsed);
                        }
                      }}
                      style={{
                        width: 64,
                        textAlign: "center",
                        borderRadius: 999,
                        paddingHorizontal: 6,
                        paddingVertical: 6,
                        backgroundColor: scheme().surfaceContainerHigh,
                        color: scheme().onSurface,
                        fontSize: 12.5,
                        fontWeight: "700",
                      }}
                    />
                    <IconButton
                      testID={`local_ranking_cfg_inc_${field.key}`}
                      variant="tonal"
                      size="extraSmall"
                      accessibilityLabel={`增加${field.label}`}
                      disabled={current() >= field.max}
                      onPress={() => handleStep(field, 1)}
                    >
                      <Text style={{ fontSize: 15, fontWeight: "700", color: scheme().onSurface }}>
                        +
                      </Text>
                    </IconButton>
                  </View>
                </Card>
              );
            }}
          </Each>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
          {props.onClose ? (
            <Button
              variant="outlined"
              size="small"
              label="取消"
              accessibilityLabel="取消修改采集设置"
              onPress={props.onClose}
            />
          ) : null}
          <Button
            testID="local_ranking_cfg_save_btn"
            variant="filled"
            size="small"
            label="保存设置"
            accessibilityLabel="保存本地榜单采集设置"
            onPress={() => props.onSave?.(draft())}
          />
        </View>
      </View>
    </Scroll>
  );
}

/**
 * Presentation wrapper matching `showPtiloLocalRankingConfigSheet`.
 */
export function Tree_showPtiloLocalRankingConfigSheet(
  props: PtiloLocalRankingConfigSheetProps = {},
): VNode {
  return <Tree__ConfigBody_build {...props} />;
}
