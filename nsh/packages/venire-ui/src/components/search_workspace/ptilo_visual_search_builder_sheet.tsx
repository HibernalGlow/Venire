/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_visual_search_builder_sheet.dart`.
 *
 * Visual search query builder panel with live generated site syntax preview,
 * tag input sections, single/multi-select pill groups, advanced preserved tokens,
 * and clear / copy / apply actions.
 */

import { Each, Text, TextInput, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface VisualPillOption {
  readonly id: string;
  readonly label: string;
}

export interface VisualTagInputSectionProps {
  readonly title: string;
  readonly inputValue: string;
  readonly placeholder?: string;
  readonly tags: readonly string[];
  readonly onChangeInput: (next: string) => void;
  readonly onAdd: () => void;
  readonly onRemoveTag: (tag: string) => void;
  readonly testID?: string;
}

/** Tag input row with removable tag chips matching `_VisualTagInputSection`. */
export function Tree__VisualTagInputSection_build(
  props: VisualTagInputSectionProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View testID={props.testID} style={{ rowGap: 6 }}>
      <Text
        style={{
          fontSize: 13,
          fontWeight: "600",
          color: theme().colors.onSurfaceVariant,
        }}
      >
        {props.title}
      </Text>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 8,
        }}
      >
        <TextInput
          value={props.inputValue}
          placeholder={props.placeholder ?? "输入标签后点击添加"}
          onChange={props.onChangeInput}
          onSubmit={props.onAdd}
          style={{
            flexGrow: 1,
            flexShrink: 1,
            height: 36,
            paddingHorizontal: 12,
            borderRadius: 12,
            backgroundColor: theme().colors.surfaceContainerHigh,
            color: theme().colors.onSurface,
            fontSize: 13,
          }}
        />
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          onPress={props.onAdd}
        >
          添加
        </Button>
      </View>

      {props.tags.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
          <Each
            items={props.tags}
            key={(tag, idx) => `vtag_${props.title}_${idx}_${tag}`}
          >
            {(tag) => (
              <Button
                variant="outlined"
                size="extraSmall"
                shape="round"
                onPress={() => props.onRemoveTag(tag)}
              >
                {`${tag} ×`}
              </Button>
            )}
          </Each>
        </View>
      ) : null}
    </View>
  );
}

export interface VisualSinglePillGroupProps {
  readonly title: string;
  readonly options: readonly VisualPillOption[];
  readonly selectedId: string;
  readonly onSelect: (id: string) => void;
  readonly testID?: string;
}

/** Single-select pill group matching `_VisualSinglePillGroup`. */
export function Tree__VisualSinglePillGroup_build(
  props: VisualSinglePillGroupProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View testID={props.testID} style={{ rowGap: 6 }}>
      <Text
        style={{
          fontSize: 13,
          fontWeight: "600",
          color: theme().colors.onSurfaceVariant,
        }}
      >
        {props.title}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        <Each
          items={props.options}
          key={(opt) => `vsingle_${props.title}_${opt.id}`}
        >
          {(opt) => (
            <Button
              variant={props.selectedId === opt.id ? "filled" : "tonal"}
              size="extraSmall"
              shape="round"
              onPress={() => props.onSelect(opt.id)}
            >
              {opt.label}
            </Button>
          )}
        </Each>
      </View>
    </View>
  );
}

export interface VisualMultiPillGroupProps {
  readonly title: string;
  readonly options: readonly VisualPillOption[];
  readonly selectedIds: readonly string[];
  readonly onToggle: (id: string) => void;
  readonly testID?: string;
}

/** Multi-select pill group matching `_VisualMultiPillGroup`. */
export function Tree__VisualMultiPillGroup_build(
  props: VisualMultiPillGroupProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View testID={props.testID} style={{ rowGap: 6 }}>
      <Text
        style={{
          fontSize: 13,
          fontWeight: "600",
          color: theme().colors.onSurfaceVariant,
        }}
      >
        {props.title}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
        <Each
          items={props.options}
          key={(opt) => `vmulti_${props.title}_${opt.id}`}
        >
          {(opt) => (
            <Button
              variant={props.selectedIds.includes(opt.id) ? "filled" : "outlined"}
              size="extraSmall"
              shape="round"
              onPress={() => props.onToggle(opt.id)}
            >
              {opt.label}
            </Button>
          )}
        </Each>
      </View>
    </View>
  );
}

export interface PtiloVisualSearchBuilderPanelProps {
  readonly sourceLabel: string;
  readonly generatedSyntax: string;
  readonly warningText?: string | null;
  readonly badgeText?: string | null;
  readonly sectionsSlot?: JSX.Element;
  readonly advancedTokens?: readonly string[];
  readonly copied?: boolean;
  readonly onClearAdvancedTokens?: () => void;
  readonly onClearAll?: () => void;
  readonly onCopy?: () => void;
  readonly onApply?: () => void;
  readonly testID?: string;
}

/** Visual search builder panel matching `_PtiloVisualSearchBuilderPanelState.build`. */
export function Tree__PtiloVisualSearchBuilderPanelState_build(
  props: PtiloVisualSearchBuilderPanelProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const advanced = () => props.advancedTokens ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_visual_search_builder_panel"}
      style={{ padding: 16, rowGap: 14 }}
    >
      <View
        style={{
          padding: 12,
          borderRadius: 16,
          backgroundColor: theme().colors.surfaceContainerHigh,
          rowGap: 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
          }}
        >
          <View
            style={{
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: theme().colors.primaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: theme().colors.onPrimaryContainer,
              }}
            >
              {props.sourceLabel}
            </Text>
          </View>
          <Text
            style={{
              flexGrow: 1,
              flexShrink: 1,
              fontSize: 13,
              fontWeight: "600",
              color: theme().colors.onSurface,
            }}
          >
            实时生成的站点语法
          </Text>
          {props.badgeText ? (
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: theme().colors.secondaryContainer,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: theme().colors.onSecondaryContainer,
                }}
              >
                {props.badgeText}
              </Text>
            </View>
          ) : null}
        </View>

        <Text
          style={{
            fontSize: 13,
            color: theme().colors.primary,
            fontWeight: "600",
          }}
        >
          {props.generatedSyntax.length > 0 ? props.generatedSyntax : "（尚未添加筛选条件）"}
        </Text>

        {props.warningText ? (
          <Text style={{ fontSize: 12, color: theme().colors.error }}>
            {props.warningText}
          </Text>
        ) : null}
      </View>

      {props.sectionsSlot ?? null}

      {advanced().length > 0 ? (
        <View style={{ rowGap: 6 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: theme().colors.onSurfaceVariant,
              }}
            >
              已保留的高级词元
            </Text>
            {props.onClearAdvancedTokens ? (
              <Button
                variant="text"
                size="extraSmall"
                onPress={() => props.onClearAdvancedTokens?.()}
              >
                清除
              </Button>
            ) : null}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            <Each
              items={advanced()}
              key={(tok, idx) => `vadv_${idx}_${tok}`}
            >
              {(tok) => (
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: theme().colors.secondaryContainer,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: theme().colors.onSecondaryContainer,
                    }}
                  >
                    {tok}
                  </Text>
                </View>
              )}
            </Each>
          </View>
        </View>
      ) : null}

      <Divider />

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 8,
        }}
      >
        {props.onClearAll ? (
          <Button
            variant="text"
            size="extraSmall"
            onPress={() => props.onClearAll?.()}
          >
            清空
          </Button>
        ) : null}
        {props.onCopy ? (
          <Button
            variant="text"
            size="extraSmall"
            onPress={() => props.onCopy?.()}
          >
            {props.copied ? "已复制" : "复制"}
          </Button>
        ) : null}
        <View style={{ flexGrow: 1 }} />
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          onPress={() => props.onApply?.()}
        >
          应用并搜索
        </Button>
      </View>
    </View>
  );
}

/** Sheet wrapper entry matching `showPtiloVisualSearchBuilderSheet`. */
export function Tree_showPtiloVisualSearchBuilderSheet(
  props: PtiloVisualSearchBuilderPanelProps,
): JSX.Element {
  return <Tree__PtiloVisualSearchBuilderPanelState_build {...props} />;
}
