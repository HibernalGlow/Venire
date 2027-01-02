/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_external_menus.dart`.
 *
 * Sort, rating, uploaders, and overflow tool menus for external search controls.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Divider, Icon } from "nsh-m3";
import { CHECK } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSearchMenuOption {
  readonly id: string;
  readonly label: string;
  readonly checked?: boolean;
  readonly disabled?: boolean;
}

export interface PtiloSearchSortMenuProps {
  readonly options: readonly PtiloSearchMenuOption[];
  readonly selectedSort: string;
  readonly onSelectSort: (sortId: string) => void;
  readonly onPickPopularDate?: () => void;
  readonly onOpenAdvancedSort?: () => void;
  readonly testID?: string;
}

export interface PtiloSearchRatingMenuProps {
  readonly options: readonly PtiloSearchMenuOption[];
  readonly selectedRating: string;
  readonly onSelectRating: (ratingId: string) => void;
  readonly testID?: string;
}

export interface PtiloSearchUploadersActionProps {
  readonly label?: string;
  readonly disabled?: boolean;
  readonly onOpenUploaders: () => void;
  readonly testID?: string;
}

export interface PtiloSearchMoreMenuProps {
  readonly onOpenAccount?: () => void;
  readonly onOpenSyntaxGuide?: () => void;
  readonly onOpenVisualBuilder?: () => void;
  readonly onOpenWebCheck?: () => void;
  readonly onSavePreset?: () => void;
  readonly onRefresh?: () => void;
  readonly testID?: string;
}

/** Sort menu panel for external search sites with optional date picker and advanced sort. */
export function Tree__SearchMenus__sortMenu(
  props: PtiloSearchSortMenuProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_search_sort_menu"}
      style={{
        padding: 10,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 4,
      }}
    >
      {props.options.map((opt) => {
          const checked = () => opt.checked ?? props.selectedSort === opt.id;
          return (
            <Button
              variant={checked() ? "tonal" : "text"}
              size="extraSmall"
              shape="round"
              disabled={Boolean(opt.disabled)}
              accessibilityLabel={opt.label}
              leadingIcon={checked() ? <Icon source={CHECK} size={14} color={theme().colors.onSecondaryContainer} /> : undefined}
              onPress={() => props.onSelectSort(opt.id)}
            >
              {opt.label}
            </Button>
          );
        })}

      {props.onPickPopularDate || props.onOpenAdvancedSort ? (
        <View style={{ rowGap: 4 }}>
          <Divider />
          {props.onPickPopularDate ? (
            <Button
              variant="text"
              size="extraSmall"
              accessibilityLabel="按日期查看热门"
              onPress={() => props.onPickPopularDate?.()}
            >
              选择热门日期…
            </Button>
          ) : null}
          {props.onOpenAdvancedSort ? (
            <Button
              variant="text"
              size="extraSmall"
              accessibilityLabel="多条件优先级排序"
              onPress={() => props.onOpenAdvancedSort?.()}
            >
              多条件排序…
            </Button>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Content rating filter menu for external search sites. */
export function Tree__SearchMenus__ratingMenu(
  props: PtiloSearchRatingMenuProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_search_rating_menu"}
      style={{
        padding: 10,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 4,
      }}
    >
      {props.options.map((opt) => {
          const checked = () => opt.checked ?? props.selectedRating === opt.id;
          return (
            <Button
              variant={checked() ? "tonal" : "text"}
              size="extraSmall"
              shape="round"
              disabled={Boolean(opt.disabled)}
              accessibilityLabel={opt.label}
              leadingIcon={checked() ? <Icon source={CHECK} size={14} color={theme().colors.onSecondaryContainer} /> : undefined}
              onPress={() => props.onSelectRating(opt.id)}
            >
              {opt.label}
            </Button>
          );
        })}
    </View>
  );
}

/** Action button that opens the uploaders/creators directory. */
export function Tree__SearchMenus__openUploaders(
  props: PtiloSearchUploadersActionProps,
): JSX.Element {
  return (
    <Button
      testID={props.testID ?? "ptilo_search_open_uploaders_btn"}
      variant="tonal"
      size="extraSmall"
      shape="round"
      disabled={Boolean(props.disabled)}
      accessibilityLabel={props.label ?? "上传者列表"}
      onPress={props.onOpenUploaders}
    >
      {props.label ?? "上传者"}
    </Button>
  );
}

/** Overflow menu containing account, syntax guide, visual builder, web check, and preset actions. */
export function Tree__SearchMenus__moreMenu(
  props: PtiloSearchMoreMenuProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_search_more_menu"}
      style={{
        padding: 10,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 4,
        minWidth: 176,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
        搜索工具
      </Text>
      {props.onOpenVisualBuilder ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="可视化构造搜索条件"
          onPress={() => props.onOpenVisualBuilder?.()}
        >
          可视化构造器
        </Button>
      ) : null}
      {props.onOpenSyntaxGuide ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="搜索语法指南"
          onPress={() => props.onOpenSyntaxGuide?.()}
        >
          语法指南
        </Button>
      ) : null}
      {props.onSavePreset ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="保存当前预设"
          onPress={() => props.onSavePreset?.()}
        >
          保存为预设
        </Button>
      ) : null}
      {props.onRefresh ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="刷新当前结果"
          onPress={() => props.onRefresh?.()}
        >
          刷新结果
        </Button>
      ) : null}
      {(props.onOpenAccount || props.onOpenWebCheck) ? <Divider /> : null}
      {props.onOpenAccount ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="站点账号登录"
          onPress={() => props.onOpenAccount?.()}
        >
          站点账号
        </Button>
      ) : null}
      {props.onOpenWebCheck ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="网页连通性检查"
          onPress={() => props.onOpenWebCheck?.()}
        >
          网页检查
        </Button>
      ) : null}
    </View>
  );
}
