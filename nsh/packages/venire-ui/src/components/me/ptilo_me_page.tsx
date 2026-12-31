// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_me_page.dart
import { Text, View } from "nsh";
import { Button, Icon } from "nsh-m3";
import { ADD, CHEVRON_RIGHT, PERSON } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree__MeCompactAccountHeader_build } from "./ptilo_me_account_header";
import { Tree_MeFollowingArtistsWidget_build } from "./ptilo_me_content_widgets";
import {
  Tree_MeAppearanceWidget_build,
  Tree_MeCardStyleWidget_build,
  Tree_MeDockNavWidget_build,
} from "./ptilo_me_control_widgets";
import { Tree__MeDownloadsWidgetState_build } from "./ptilo_me_downloads_widget";
import { Tree_PtiloDownloadActiveStrip_build } from "./ptilo_download_active_strip";

export interface MeDirectEntryItem {
  readonly id: string;
  readonly label: string;
  readonly onPress?: () => void;
}

export interface PtiloMePageProps {
  readonly activeSiteName?: () => string;
  readonly displayName?: () => string;
  readonly authenticated?: () => boolean;
  readonly accountSubtitle?: () => string;
  readonly activeDownloadCount?: () => number;
  readonly slots?: () => readonly string[];
  readonly onAddWidget?: () => void;
  readonly onOpenInbox?: () => void;
  readonly onOpenHistory?: () => void;
  readonly onOpenDownloads?: () => void;
  readonly onOpenProfile?: () => void;
  readonly onOpenOriginSite?: () => void;
  readonly onManageAuth?: () => void;
  readonly onOpenSlot?: (slot: string) => void;
  readonly testID?: string;
}

export function Tree__MeQuickActionBentoTile_build(props: {
  readonly label: () => string;
  readonly caption?: () => string;
  readonly onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      role="button"
      accessibilityLabel={
        props.caption ? `${props.label()}，${props.caption()}` : props.label()
      }
      accessibilityState={{ disabled: !props.onPress }}
      onPress={props.onPress}
      class="flex-1 rounded-[18px] p-[14px]"
      style={{
        minWidth: 0,
        backgroundColor: colors().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <Text class="text-[14px] font-bold truncate" style={{ color: colors().onSurface }}>
        {props.label()}
      </Text>
      {props.caption ? (
        <Text class="text-[11px] mt-[2px] truncate" style={{ color: colors().onSurfaceVariant }}>
          {props.caption()}
        </Text>
      ) : null}
    </View>
  );
}

export function Tree__MeDirectEntriesStrip_build_buildEntry(props: {
  readonly entry: MeDirectEntryItem;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      role="button"
      accessibilityLabel={props.entry.label}
      accessibilityState={{ disabled: !props.entry.onPress }}
      onPress={props.entry.onPress}
      class="flex-1 rounded-[14px] px-[12px] py-[10px] flex-row items-center justify-between gap-[6px]"
      style={{
        minWidth: 0,
        backgroundColor: colors().surfaceContainer,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <Text
        class="flex-1 min-w-0 text-[13px] font-semibold truncate"
        style={{ color: colors().onSurface }}
      >
        {props.entry.label}
      </Text>
      <View style={{ flexShrink: 0 }}>
        <Icon source={CHEVRON_RIGHT} size={16} color={colors().onSurfaceVariant} />
      </View>
    </View>
  );
}

export function Tree__MeDirectEntriesStrip_build(props: {
  readonly entries: readonly MeDirectEntryItem[];
}) {
  return (
    <View accessibilityLabel="快捷入口" class="flex-row gap-[8px]">
      {props.entries.map((item) => (
        <Tree__MeDirectEntriesStrip_build_buildEntry entry={item} />
      ))}
    </View>
  );
}

function resolveMeSlotLabel(slot: string): string {
  switch (slot) {
    case "downloads":
      return "下载队列";
    case "following":
      return "关注画师";
    case "appearance":
      return "外观主题";
    case "card_style":
      return "卡片与布局";
    case "dock_nav":
      return "侧栏导航";
    default:
      return "自定义小组件";
  }
}

export function Tree__PtiloMePageState__buildWidgetForSlot(
  slot: string,
  props: PtiloMePageProps,
) {
  switch (slot) {
    case "downloads":
      return (
        <Tree__MeDownloadsWidgetState_build
          activeCount={props.activeDownloadCount}
          onOpenDownloads={props.onOpenDownloads ?? props.onOpenHistory}
        />
      );
    case "following":
      return <Tree_MeFollowingArtistsWidget_build siteName={props.activeSiteName} />;
    case "appearance":
      return <Tree_MeAppearanceWidget_build />;
    case "card_style":
      return <Tree_MeCardStyleWidget_build />;
    case "dock_nav":
      return <Tree_MeDockNavWidget_build />;
    default:
      return (
        <Tree__MeQuickActionBentoTile_build
          label={() => resolveMeSlotLabel(slot)}
          caption={() => "工作台小组件"}
          onPress={props.onOpenSlot ? () => props.onOpenSlot?.(slot) : undefined}
        />
      );
  }
}

export function Tree__PtiloMePageState_build(props: PtiloMePageProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const activeSite = () => (props.activeSiteName ? props.activeSiteName() : "Ptilo");
  const slots = () =>
    props.slots ? props.slots() : ["downloads", "following", "appearance", "card_style", "dock_nav"];
  const directEntries: MeDirectEntryItem[] = [
    { id: "inbox", label: "收件", onPress: props.onOpenInbox },
    { id: "history", label: "历史", onPress: props.onOpenHistory },
    { id: "origin", label: `打开 ${activeSite()}`, onPress: props.onOpenOriginSite },
  ];

  return (
    <View
      testID={props.testID ?? "ptilo-me-page"}
      accessibilityLabel="我的工作台"
      class="w-full flex-col gap-[12px] p-[16px]"
      style={{ backgroundColor: colors().surface }}
    >
      <View class="flex-row items-center justify-between gap-[8px]">
        <View class="flex-row items-center gap-[8px] flex-1 min-w-0">
          <View style={{ flexShrink: 0 }}>
            <Icon source={PERSON} size={20} color={colors().primary} />
          </View>
          <Text class="text-[20px] font-bold truncate" style={{ color: colors().onSurface }}>
            我的工作台
          </Text>
        </View>
        <View style={{ flexShrink: 0 }}>
          <Button
            variant="tonal"
            size="sm"
            label="添加设置小组件"
            leadingIcon={<Icon source={ADD} size={15} color={colors().onSecondaryContainer} />}
            onPress={props.onAddWidget}
          />
        </View>
      </View>

      <Tree__MeCompactAccountHeader_build
        displayName={props.displayName}
        authenticated={props.authenticated}
        subtitle={props.accountSubtitle}
        siteName={activeSite}
        onOpenProfile={props.onOpenProfile}
        onOpenOriginSite={props.onOpenOriginSite}
        onManageAuth={props.onManageAuth}
      />

      <Tree_PtiloDownloadActiveStrip_build activeCount={props.activeDownloadCount} />

      <Tree__MeDirectEntriesStrip_build entries={directEntries} />

      <View accessibilityLabel="常用工作台入口" class="flex-row gap-[8px]">
        <Tree__MeQuickActionBentoTile_build
          label={() => "下载中心"}
          caption={() => "队列与目录"}
          onPress={props.onOpenDownloads ?? props.onOpenHistory}
        />
        <Tree__MeQuickActionBentoTile_build
          label={() => "个人主页"}
          caption={() => "收藏与历史筛选"}
          onPress={props.onOpenProfile}
        />
      </View>

      {slots().length > 0 ? (
        <View accessibilityLabel="工作台小组件" class="flex-col gap-[10px]">
          {slots().map((slot) => Tree__PtiloMePageState__buildWidgetForSlot(slot, props))}
        </View>
      ) : (
        <View
          accessibilityLabel="暂无工作台小组件"
          class="w-full rounded-[18px] p-[16px] flex-col items-center gap-[8px]"
          style={{
            backgroundColor: colors().surfaceContainerLow,
            borderWidth: 1,
            borderColor: colors().outlineVariant,
          }}
        >
          <Text class="text-[13px] font-semibold" style={{ color: colors().onSurface }}>
            暂无已添加的工作台小组件
          </Text>
          <Button
            variant="tonal"
            size="sm"
            label="添加设置小组件"
            onPress={props.onAddWidget}
          />
        </View>
      )}
    </View>
  );
}
