// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_me_profile_dialogs.dart
import { signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Divider, Icon, IconButton } from "nsh-m3";
import { CLOSE, PERSON } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface ProfileStatPillProps {
  readonly label: () => string;
  readonly value: () => string;
  readonly active?: () => boolean;
  readonly onPress?: () => void;
}

export function Tree__ProfileStatPill_build(props: ProfileStatPillProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const isActive = () => (props.active ? props.active() : false);

  return (
    <View
      role="button"
      accessibilityLabel={`${props.label()} ${props.value()}`}
      accessibilityState={{ selected: isActive(), disabled: !props.onPress }}
      onPress={props.onPress}
      class="flex-1 min-w-0 rounded-[16px] px-[12px] py-[10px] items-center"
      style={{
        backgroundColor: isActive()
          ? colors().primaryContainer
          : colors().surfaceContainer,
        borderWidth: 1,
        borderColor: isActive() ? colors().primary : colors().outlineVariant,
        flexShrink: 1,
        minWidth: 0,
      }}
    >
      <Text
        class="text-[18px] font-bold"
        style={{
          color: isActive() ? colors().onPrimaryContainer : colors().onSurface,
        }}
      >
        {props.value()}
      </Text>
      <Text
        class="text-[11px] mt-[2px] truncate"
        style={{
          color: isActive() ? colors().onPrimaryContainer : colors().onSurfaceVariant,
        }}
      >
        {props.label()}
      </Text>
    </View>
  );
}

export interface PtiloPersonalProfileDialogProps {
  readonly open?: () => boolean;
  readonly displayName?: () => string;
  readonly subtitle?: () => string;
  readonly bookmarksCount?: () => number;
  readonly historyCount?: () => number;
  readonly followingCount?: () => number;
  readonly activeTab?: () => "bookmarks" | "history" | "following";
  readonly onTabChange?: (tab: "bookmarks" | "history" | "following") => void;
  readonly onOpenLibrary?: () => void;
  readonly onOpenFollowing?: () => void;
  readonly onClose?: () => void;
  readonly testID?: string;
}

export function Tree_showPtiloPersonalProfileDialog(props: PtiloPersonalProfileDialogProps) {
  if (props.open && !props.open()) return null;
  return Tree__PtiloPersonalProfileDialogState_build(props);
}

export function Tree__PtiloPersonalProfileDialogState_build(
  props: PtiloPersonalProfileDialogProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const localTab = signal<"bookmarks" | "history" | "following">("bookmarks");
  const currentTab = () => (props.activeTab ? props.activeTab() : localTab());
  const setTab = (tab: "bookmarks" | "history" | "following") => {
    localTab.set(tab);
    props.onTabChange?.(tab);
  };
  const activeTabHint = () =>
    currentTab() === "bookmarks"
      ? "当前筛选：收藏作品"
      : currentTab() === "history"
        ? "当前筛选：浏览历史"
        : "当前筛选：关注画师";

  return (
    <View
      testID={props.testID ?? "ptilo-personal-profile-dialog"}
      accessibilityLabel="个人主页"
      class="w-full max-w-[520px] rounded-[24px] p-[20px]"
      style={{
        backgroundColor: colors().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <View class="flex-row items-center justify-between gap-[10px]">
        <View
          class="flex-row items-center gap-[12px] flex-1 min-w-0"
          style={{ flexShrink: 1, minWidth: 0 }}
        >
          <View
            class="w-[44px] h-[44px] rounded-full items-center justify-center shrink-0"
            style={{ backgroundColor: colors().primaryContainer }}
          >
            <Icon source={PERSON} size={22} color={colors().onPrimaryContainer} />
          </View>
          <View class="flex-1 min-w-0" style={{ flexShrink: 1, minWidth: 0 }}>
            <Text
              class="text-[17px] font-bold truncate"
              style={{ color: colors().onSurface }}
            >
              {props.displayName ? props.displayName() : "个人收藏与历史筛选"}
            </Text>
            <Text
              class="text-[12px] truncate"
              style={{ color: colors().onSurfaceVariant }}
            >
              {props.subtitle
                ? props.subtitle()
                : "共享搜索筛选全部能力，在当前列表内即时过滤"}
            </Text>
          </View>
        </View>
        <IconButton accessibilityLabel="关闭个人主页弹窗" variant="standard" size={36} onPress={props.onClose}>
          <Icon source={CLOSE} size={18} color={colors().onSurfaceVariant} />
        </IconButton>
      </View>

      <View class="flex-row items-center gap-[8px] mt-[14px]">
        <Tree__ProfileStatPill_build
          label={() => "收藏"}
          value={() => `${props.bookmarksCount ? props.bookmarksCount() : 0}`}
          active={() => currentTab() === "bookmarks"}
          onPress={() => setTab("bookmarks")}
        />
        <Tree__ProfileStatPill_build
          label={() => "历史"}
          value={() => `${props.historyCount ? props.historyCount() : 0}`}
          active={() => currentTab() === "history"}
          onPress={() => setTab("history")}
        />
        <Tree__ProfileStatPill_build
          label={() => "关注"}
          value={() => `${props.followingCount ? props.followingCount() : 0}`}
          active={() => currentTab() === "following"}
          onPress={() => setTab("following")}
        />
      </View>

      <View class="my-[14px]">
        <Divider orientation="horizontal" thickness={1} />
      </View>

      <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="个人主页标签切换">
        <ButtonGroupItem
          label="收藏"
          selected={currentTab() === "bookmarks"}
          onPress={() => setTab("bookmarks")}
        />
        <ButtonGroupItem
          label="历史"
          selected={currentTab() === "history"}
          onPress={() => setTab("history")}
        />
        <ButtonGroupItem
          label="关注"
          selected={currentTab() === "following"}
          onPress={() => setTab("following")}
        />
      </ButtonGroup>

      <Text
        class="text-[12px] mt-[10px]"
        style={{ color: colors().onSurfaceVariant, flexShrink: 1 }}
      >
        {activeTabHint()}
      </Text>

      <View class="flex-row items-center justify-end gap-[8px] mt-[16px]">
        {props.onOpenLibrary ? (
          <Button
            testID="ptilo-profile-open-library"
            variant="tonal"
            size="sm"
            label="前往收藏"
            onPress={() => {
              props.onClose?.();
              props.onOpenLibrary?.();
            }}
          />
        ) : null}
        {props.onOpenFollowing ? (
          <Button
            testID="ptilo-profile-open-following"
            variant="tonal"
            size="sm"
            label="前往关注"
            onPress={() => {
              props.onClose?.();
              props.onOpenFollowing?.();
            }}
          />
        ) : null}
        <Button variant="outlined" size="sm" label="关闭" onPress={props.onClose} />
      </View>
    </View>
  );
}
