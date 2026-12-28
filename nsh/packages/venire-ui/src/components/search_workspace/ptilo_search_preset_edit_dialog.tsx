/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_preset_edit_dialog.dart`.
 *
 * Dialog shell for creating or updating search presets with mode switch (new vs replace),
 * name/tag/sites fields, min-bookmarks numeric filter, date range picker trigger,
 * Hide AI / Hide R-18 toggles, and monitor switch.
 */

import { Each, Text, TextInput, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree_PresetNameField_build,
  Tree_PresetSitesField_build,
  Tree_PresetTagField_build,
} from "./ptilo_search_preset_fields";

export interface PtiloSearchPresetSummary {
  readonly id: string;
  readonly name: string;
  readonly query: string;
}

export interface PtiloSearchPresetEditorProps {
  readonly editing?: boolean;
  readonly updating?: boolean;
  readonly title?: string;
  readonly subtitle?: string;
  readonly name: string;
  readonly query: string;
  readonly primarySite: string;
  readonly availableSites?: readonly string[];
  readonly extraSites?: readonly string[];
  readonly quickTags?: readonly string[];
  readonly minBookmarks?: string;
  readonly dateLabel?: string;
  readonly hideAi?: boolean;
  readonly hideR18?: boolean;
  readonly monitor?: boolean;
  readonly saving?: boolean;
  readonly failed?: boolean;
  readonly errorText?: string;
  readonly existingPresets?: readonly PtiloSearchPresetSummary[];
  readonly selectedPresetId?: string | null;
  readonly onChangeUpdating?: (next: boolean) => void;
  readonly onSelectExisting?: (preset: PtiloSearchPresetSummary) => void;
  readonly onChangeName?: (next: string) => void;
  readonly onChangeQuery?: (next: string) => void;
  readonly onChangePrimarySite?: (site: string) => void;
  readonly onChangeExtraSites?: (sites: string[]) => void;
  readonly onChangeMinBookmarks?: (next: string) => void;
  readonly onOpenDates?: () => void;
  readonly onToggleHideAi?: () => void;
  readonly onToggleHideR18?: () => void;
  readonly onToggleMonitor?: () => void;
  readonly onCancel?: () => void;
  readonly onSave?: () => void;
  readonly testID?: string;
}

/** Main preset editor dialog body matching `_PresetEditorState.build`. */
export function Tree__PresetEditorState_build(
  props: PtiloSearchPresetEditorProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const existing = () => props.existingPresets ?? [];
  const heading = () =>
    props.title ??
    (props.editing ? "编辑预设" : props.updating ? "更新预设" : "保存预设");
  const dateText = () => props.dateLabel ?? "不限";

  return (
    <View
      testID={props.testID ?? "ptilo_search_preset_editor"}
      style={{
        maxWidth: 500,
        padding: 18,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainer,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ rowGap: 2 }}>
        <Text
          style={{
            fontSize: 18,
            fontWeight: "700",
            color: theme().colors.onSurface,
          }}
        >
          {heading()}
        </Text>
        {props.subtitle ? (
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>

      {!props.editing && existing().length > 0 ? (
        <View style={{ rowGap: 8 }}>
          <View style={{ flexDirection: "row", columnGap: 6 }}>
            <Button
              variant={!props.updating ? "filled" : "tonal"}
              size="extraSmall"
              shape="round"
              onPress={() => props.onChangeUpdating?.(false)}
            >
              新建预设
            </Button>
            <Button
              variant={props.updating ? "filled" : "tonal"}
              size="extraSmall"
              shape="round"
              onPress={() => props.onChangeUpdating?.(true)}
            >
              替换现有
            </Button>
          </View>
          {props.updating && existing().length > 1 ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
              <Each
                items={existing()}
                key={(item, idx) => `preset_existing_${item.id}_${idx}`}
              >
                {(item) => (
                  <Button
                    variant={item.id === props.selectedPresetId ? "filled" : "outlined"}
                    size="extraSmall"
                    shape="round"
                    onPress={() => props.onSelectExisting?.(item)}
                  >
                    {item.name}
                  </Button>
                )}
              </Each>
            </View>
          ) : null}
        </View>
      ) : null}

      <Tree_PresetNameField_build
        value={props.name}
        onChange={(next) => props.onChangeName?.(next)}
      />

      <Tree_PresetTagField_build
        value={props.query}
        quickTags={props.quickTags}
        onChange={(next) => props.onChangeQuery?.(next)}
      />

      <Tree_PresetSitesField_build
        primary={props.primarySite}
        availableSites={props.availableSites}
        extra={props.extraSites}
        editing={props.editing}
        onPrimary={(site) => props.onChangePrimarySite?.(site)}
        onExtra={(sites) => props.onChangeExtraSites?.(sites)}
      />

      <View
        style={{
          padding: 14,
          borderRadius: 18,
          backgroundColor: theme().colors.surfaceContainerHigh,
          rowGap: 10,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: theme().colors.onSurfaceVariant,
          }}
        >
          筛选与订阅
        </Text>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 10,
          }}
        >
          <Text style={{ fontSize: 14, color: theme().colors.onSurface }}>
            最低收藏数
          </Text>
          <TextInput
            testID="preset_edit_min_bookmarks"
            value={props.minBookmarks ?? ""}
            placeholder="不限"
            onChange={(next) => props.onChangeMinBookmarks?.(next.replace(/[^\d]/g, ""))}
            style={{
              width: 104,
              height: 34,
              paddingHorizontal: 12,
              borderRadius: 999,
              backgroundColor: theme().colors.surfaceContainerLow,
              color: theme().colors.onSurface,
              fontSize: 13,
              textAlign: "right",
            }}
          />
        </View>

        <View
          testID="preset_edit_dates"
          role="button"
          onPress={() => props.onOpenDates?.()}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingVertical: 4,
          }}
        >
          <View style={{ rowGap: 2 }}>
            <Text style={{ fontSize: 14, color: theme().colors.onSurface }}>
              日期范围
            </Text>
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {dateText()}
            </Text>
          </View>
          <Text style={{ fontSize: 16, color: theme().colors.onSurfaceVariant }}>›</Text>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 6 }}>
          <Button
            testID="preset_edit_hide_ai"
            variant={props.hideAi ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            onPress={() => props.onToggleHideAi?.()}
          >
            {props.hideAi ? "已隐藏 AI" : "隐藏 AI"}
          </Button>
          <Button
            testID="preset_edit_hide_r18"
            variant={props.hideR18 ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            onPress={() => props.onToggleHideR18?.()}
          >
            {props.hideR18 ? "已隐藏 R-18" : "隐藏 R-18"}
          </Button>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ fontSize: 14, color: theme().colors.onSurface }}>
            自动检查更新
          </Text>
          <Button
            variant={props.monitor ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            onPress={() => props.onToggleMonitor?.()}
          >
            {props.monitor ? "已开启" : "已关闭"}
          </Button>
        </View>
      </View>

      {props.failed ? (
        <Text style={{ fontSize: 12, color: theme().colors.error }}>
          {props.errorText ?? "保存预设失败，请重试"}
        </Text>
      ) : null}

      <View
        style={{
          flexDirection: "row",
          justifyContent: "flex-end",
          columnGap: 8,
        }}
      >
        <Button
          variant="text"
          size="extraSmall"
          disabled={Boolean(props.saving)}
          onPress={() => props.onCancel?.()}
        >
          取消
        </Button>
        <Button
          testID="preset_edit_save"
          variant="filled"
          size="extraSmall"
          shape="round"
          disabled={Boolean(props.saving) || props.query.trim().length === 0}
          onPress={() => props.onSave?.()}
        >
          保存更改
        </Button>
      </View>
    </View>
  );
}

/** Edit existing preset dialog entry matching `showPtiloSearchPresetEditDialog`. */
export function Tree_showPtiloSearchPresetEditDialog(
  props: PtiloSearchPresetEditorProps,
): JSX.Element {
  return <Tree__PresetEditorState_build {...props} editing={true} />;
}

/** Create or replace preset composer dialog matching `showPtiloPresetComposer`. */
export function Tree_showPtiloPresetComposer(
  props: PtiloSearchPresetEditorProps,
): JSX.Element {
  return <Tree__PresetEditorState_build {...props} editing={false} />;
}
