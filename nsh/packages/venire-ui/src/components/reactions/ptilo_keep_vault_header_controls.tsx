/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_keep_vault_header_controls.dart`.
 *
 * Keep Vault quick filter bar, saved reaction views strip, save view name field/dialog,
 * and manage saved views dialog backed by real typed callbacks.
 */

import { Each, Scroll, Text, TextInput, View, signal, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type {
  PtiloReactionKeepScope,
  PtiloReactionRatingScope,
} from "./ptilo_reaction_models";

export interface PtiloSavedReactionViewItem {
  readonly viewId: string;
  readonly name: string;
  readonly sortOrder?: number;
}

export interface PtiloKeepVaultQuickFilterBarProps {
  readonly keepScope: PtiloReactionKeepScope;
  readonly ratingScope: PtiloReactionRatingScope;
  readonly activeFilterCount?: number;
  readonly onChangeKeepScope: (scope: PtiloReactionKeepScope) => void;
  readonly onChangeRatingScope: (scope: PtiloReactionRatingScope) => void;
  readonly onOpenAdvancedFilter: () => void;
  readonly onSaveCurrentView?: () => void;
  readonly testID?: string;
}

export interface PtiloSavedViewsStripProps {
  readonly views: readonly PtiloSavedReactionViewItem[];
  readonly activeViewId?: string | null;
  readonly onSelectView: (view: PtiloSavedReactionViewItem) => void;
  readonly onSaveView?: () => void;
  readonly onManageViews?: () => void;
  readonly testID?: string;
}

export interface PtiloSaveViewNameFieldProps {
  readonly value: string;
  readonly placeholder?: string;
  readonly onChangeValue: (next: string) => void;
  readonly onSubmit?: () => void;
  readonly testID?: string;
}

export interface PtiloSaveReactionViewDialogProps {
  readonly open: boolean;
  readonly suggestedName: string;
  readonly onSave: (name: string) => void;
  readonly onClose: () => void;
  readonly title?: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly testID?: string;
}

export interface PtiloManageSavedViewsDialogProps {
  readonly open: boolean;
  readonly views: readonly PtiloSavedReactionViewItem[];
  readonly onSelectView?: (view: PtiloSavedReactionViewItem) => void;
  readonly onDeleteView: (viewId: string) => void;
  readonly onRenameView?: (viewId: string, nextName: string) => void;
  readonly onClose: () => void;
  readonly title?: string;
  readonly testID?: string;
}

/** Quick filter bar inside Keep Vault header for Keep/Rating scopes and advanced filter trigger. */
export function Tree_PtiloKeepVaultQuickFilterBar_build(
  props: PtiloKeepVaultQuickFilterBarProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const extraCount = () => Math.max(0, props.activeFilterCount ?? 0);

  return (
    <Scroll
      horizontal
      testID={props.testID ?? "ptilo_keep_vault_quick_filter_bar"}
      style={{ width: "100%" }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingVertical: 4,
        }}
      >
        <Button
          variant={props.keepScope === "all" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="显示全部收藏"
          onPress={() => props.onChangeKeepScope("all")}
        >
          全部
        </Button>
        <Button
          variant={props.keepScope === "plain_keep_only" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="仅纯收藏"
          onPress={() => props.onChangeKeepScope("plain_keep_only")}
        >
          仅纯收藏
        </Button>
        <Button
          variant={props.keepScope === "reacted_only" ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="仅已表态"
          onPress={() => props.onChangeKeepScope("reacted_only")}
        >
          已表态
        </Button>
        <Button
          variant={props.ratingScope === "rated_only" ? "tonal" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="筛选已评分"
          onPress={() =>
            props.onChangeRatingScope(
              props.ratingScope === "rated_only" ? "all" : "rated_only",
            )
          }
        >
          ★ 已评分
        </Button>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="打开高级反应筛选"
          onPress={props.onOpenAdvancedFilter}
        >
          {extraCount() > 0 ? `筛选 (${extraCount()})` : "筛选"}
        </Button>
        {props.onSaveCurrentView ? (
          <Button
            variant="text"
            size="extraSmall"
            accessibilityLabel="保存当前筛选视图"
            onPress={() => props.onSaveCurrentView?.()}
          >
            保存视图
          </Button>
        ) : null}
        <View style={{ width: 2, height: 1, backgroundColor: theme().colors.surface }} />
      </View>
    </Scroll>
  );
}

/** Horizontal strip of saved reaction views with Save and Manage actions. */
export function Tree_PtiloSavedViewsStrip_build(
  props: PtiloSavedViewsStripProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={props.testID ?? "ptilo_saved_views_strip"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
      }}
    >
      <Scroll horizontal style={{ flexGrow: 1, flexShrink: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {props.views.length === 0 ? (
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              暂无已保存视图
            </Text>
          ) : (
            <Each
              items={props.views}
              key={(view, idx) => `${view.viewId}_${idx}`}
            >
              {(view) => {
                const selected = () => props.activeViewId === view.viewId;
                return (
                  <Button
                    variant={selected() ? "filled" : "outlined"}
                    size="extraSmall"
                    shape="round"
                    accessibilityLabel={`切换到视图 ${view.name}`}
                    onPress={() => props.onSelectView(view)}
                  >
                    {view.name}
                  </Button>
                );
              }}
            </Each>
          )}
        </View>
      </Scroll>

      {props.onSaveView ? (
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="保存当前视图"
          onPress={() => props.onSaveView?.()}
        >
          保存
        </Button>
      ) : null}
      {props.onManageViews ? (
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="管理已保存视图"
          onPress={() => props.onManageViews?.()}
        >
          管理
        </Button>
      ) : null}
    </View>
  );
}

/** Name input field for creating or renaming a saved reaction view. */
export function Tree__PtiloSaveViewNameFieldState_build(
  props: PtiloSaveViewNameFieldProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <TextInput
      testID={props.testID ?? "ptilo_save_view_name_input"}
      value={props.value}
      placeholder={props.placeholder ?? "输入视图名称"}
      accessibilityLabel="视图名称"
      onChange={props.onChangeValue}
      onSubmit={() => props.onSubmit?.()}
      style={{
        height: 40,
        paddingHorizontal: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: theme().colors.outline,
        backgroundColor: theme().colors.surfaceContainerLowest,
        color: theme().colors.onSurface,
        fontSize: 14,
      }}
    />
  );
}

/** Dialog for saving the current reaction filter criteria as a named view. */
export function Tree_showPtiloSaveReactionViewDialog(
  props: PtiloSaveReactionViewDialogProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  const [name, setName] = signal(props.suggestedName);
  if (!props.open) return null;

  const trimmed = () => name().trim();
  const canSave = () => trimmed().length > 0;

  return (
    <View
      testID={props.testID ?? "ptilo_save_reaction_view_dialog"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.title ?? "保存筛选视图"}
      </Text>

      <Tree__PtiloSaveViewNameFieldState_build
        value={name()}
        onChangeValue={setName}
        onSubmit={() => {
          if (!canSave()) return;
          props.onSave(trimmed());
          props.onClose();
        }}
      />

      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
        <Button
          variant="text"
          size="small"
          accessibilityLabel={props.cancelLabel ?? "取消"}
          onPress={props.onClose}
        >
          {props.cancelLabel ?? "取消"}
        </Button>
        <Button
          variant="filled"
          size="small"
          disabled={!canSave()}
          accessibilityLabel={props.confirmLabel ?? "保存"}
          onPress={() => {
            if (!canSave()) return;
            props.onSave(trimmed());
            props.onClose();
          }}
        >
          {props.confirmLabel ?? "保存"}
        </Button>
      </View>
    </View>
  );
}

/** Dialog for inspecting, renaming, and deleting saved reaction views. */
export function Tree_showPtiloManageSavedViewsDialog(
  props: PtiloManageSavedViewsDialogProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (!props.open) return null;

  return (
    <View
      testID={props.testID ?? "ptilo_manage_saved_views_dialog"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title ?? "管理已保存视图"}
        </Text>
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="关闭"
          onPress={props.onClose}
        >
          关闭
        </Button>
      </View>

      <Divider />

      {props.views.length === 0 ? (
        <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
          暂无可管理的视图
        </Text>
      ) : (
        <View style={{ rowGap: 8 }}>
          <Each
            items={props.views}
            key={(view, idx) => `manage_${view.viewId}_${idx}`}
          >
            {(view) => (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: theme().colors.surfaceContainerLow,
                  columnGap: 8,
                }}
              >
                <View
                  role={props.onSelectView ? "button" : undefined}
                  accessibilityLabel={view.name}
                  onPress={() => props.onSelectView?.(view)}
                  style={{ flexGrow: 1, flexShrink: 1 }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: theme().colors.onSurface,
                    }}
                  >
                    {view.name}
                  </Text>
                </View>

                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  {props.onRenameView ? (
                    <Button
                      variant="text"
                      size="extraSmall"
                      accessibilityLabel={`重命名 ${view.name}`}
                      onPress={() => props.onRenameView?.(view.viewId, view.name)}
                    >
                      重命名
                    </Button>
                  ) : null}
                  <Button
                    variant="text"
                    size="extraSmall"
                    accessibilityLabel={`删除 ${view.name}`}
                    onPress={() => props.onDeleteView(view.viewId)}
                  >
                    删除
                  </Button>
                </View>
              </View>
            )}
          </Each>
        </View>
      )}
    </View>
  );
}
