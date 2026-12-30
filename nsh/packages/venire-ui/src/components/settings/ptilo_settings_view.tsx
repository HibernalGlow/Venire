/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_view.dart`.
 *
 * Main Ptilo settings shell with collapsed rail, category pane, detail pane, and sidebar customization.
 */

import { Each, Text, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSettingsViewProps {
  readonly categories?: readonly string[];
  readonly selectedCategory?: string;
  readonly detailTitle?: string;
  readonly collapsed?: boolean;
  readonly children?: JSX.Element;
  readonly onSelectCategory?: (category: string) => void;
  readonly onCustomizeSidebar?: () => void;
  readonly testID?: string;
}

const DEFAULT_CATEGORIES = ["外观", "主题", "导航", "阅读器", "搜索", "网络", "同步与备份", "关于"];

export function Tree__PtiloSettingsViewState__buildCollapsedRail(
  props: PtiloSettingsViewProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const categories = props.categories ?? DEFAULT_CATEGORIES;

  return (
    <View
      testID="ptilo_settings_collapsed_rail"
      style={{
        width: 64,
        flexShrink: 0,
        padding: 8,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 6,
      }}
    >
      {categories.length === 0 ? (
        <Text
          style={{
            fontSize: 11,
            color: theme().colors.onSurfaceVariant,
            textAlign: "center",
          }}
        >
          暂无
        </Text>
      ) : (
        <Each items={categories}>
          {(cat) => (
            <Button
              variant={props.selectedCategory === cat ? "filled" : "text"}
              size="extraSmall"
              shape="round"
              accessibilityLabel={cat}
              accessibilityState={{ selected: props.selectedCategory === cat }}
              onPress={() => props.onSelectCategory?.(cat)}
            >
              {cat.slice(0, 1)}
            </Button>
          )}
        </Each>
      )}
    </View>
  );
}

export function Tree__PtiloSettingsViewState__customizeSidebar(
  props: { readonly onCustomizeSidebar?: () => void } = {},
): JSX.Element {
  return (
    <Button
      variant="outlined"
      size="extraSmall"
      shape="round"
      accessibilityLabel="自定义侧栏"
      onPress={() => props.onCustomizeSidebar?.()}
    >
      自定义侧栏
    </Button>
  );
}

export function Tree__PtiloSettingsViewState__buildCategoryPane(
  props: PtiloSettingsViewProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const categories = props.categories ?? DEFAULT_CATEGORIES;

  return (
    <View
      testID="ptilo_settings_category_pane"
      style={{
        width: 210,
        flexShrink: 0,
        padding: 12,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 6,
      }}
    >
      <Text
        style={{
          fontSize: 15,
          fontWeight: "700",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        设置
      </Text>
      <Divider />
      {categories.length === 0 ? (
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          暂无设置分类
        </Text>
      ) : (
        <Each items={categories}>
          {(cat) => (
            <Button
              variant={props.selectedCategory === cat ? "tonal" : "text"}
              size="extraSmall"
              shape="round"
              accessibilityLabel={cat}
              accessibilityState={{ selected: props.selectedCategory === cat }}
              onPress={() => props.onSelectCategory?.(cat)}
            >
              {cat}
            </Button>
          )}
        </Each>
      )}
      <Tree__PtiloSettingsViewState__customizeSidebar
        onCustomizeSidebar={props.onCustomizeSidebar}
      />
    </View>
  );
}

export function Tree__PtiloSettingsViewState__buildDetailPane(
  props: PtiloSettingsViewProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID="ptilo_settings_detail_pane"
      style={{
        flex: 1,
        flexShrink: 1,
        minWidth: 0,
        padding: 16,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLowest,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <Text
        style={{
          fontSize: 17,
          fontWeight: "700",
          color: theme().colors.onSurface,
          flexShrink: 1,
        }}
      >
        {props.detailTitle ?? props.selectedCategory ?? "外观"}
      </Text>
      <Divider />
      {props.children ?? (
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          请选择左侧设置分类以调整对应偏好
        </Text>
      )}
    </View>
  );
}

export function Tree__PtiloSettingsViewState_build(
  props: PtiloSettingsViewProps = {},
): JSX.Element {
  const selected = signal(props.selectedCategory ?? DEFAULT_CATEGORIES[0]);

  return (
    <View
      testID={props.testID ?? "ptilo_settings_view"}
      style={{ flexDirection: "row", gap: 12, flex: 1, minWidth: 0 }}
    >
      {props.collapsed ? (
        <Tree__PtiloSettingsViewState__buildCollapsedRail
          {...props}
          selectedCategory={selected()}
          onSelectCategory={(cat) => {
            selected.set(cat);
            props.onSelectCategory?.(cat);
          }}
        />
      ) : (
        <Tree__PtiloSettingsViewState__buildCategoryPane
          {...props}
          selectedCategory={selected()}
          onSelectCategory={(cat) => {
            selected.set(cat);
            props.onSelectCategory?.(cat);
          }}
        />
      )}
      <Tree__PtiloSettingsViewState__buildDetailPane
        {...props}
        selectedCategory={selected()}
      />
    </View>
  );
}
