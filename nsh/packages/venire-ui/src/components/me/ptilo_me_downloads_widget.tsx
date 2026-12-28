// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_me_downloads_widget.dart
import { Text, View } from "nsh";
import { Button, Divider, Icon } from "nsh-m3";
import { DOWNLOAD, FOLDER } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface MeDownloadsWidgetProps {
  readonly title?: () => string;
  readonly activeCount?: () => number;
  readonly completedCount?: () => number;
  readonly favoriteCount?: () => number;
  readonly directoryLabel?: () => string;
  readonly onOpenDownloads?: () => void;
  readonly onOpenFavorites?: () => void;
  readonly onOpenDirectory?: () => void;
  readonly testID?: string;
}

export function Tree__MeDownloadsWidgetState_build(props: MeDownloadsWidgetProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const active = () => (props.activeCount ? props.activeCount() : 0);
  const completed = () => (props.completedCount ? props.completedCount() : 0);
  const favorites = () => (props.favoriteCount ? props.favoriteCount() : 0);
  const titleText = () => (props.title ? props.title() : "下载与本地收藏");

  return (
    <View
      testID={props.testID ?? "me-downloads-widget"}
      accessibilityLabel={titleText()}
      class="w-full rounded-[20px] p-[16px]"
      style={{
        backgroundColor: colors().surfaceContainer,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <View class="flex-row items-center justify-between gap-[8px]">
        <View class="flex-row items-center gap-[8px] flex-1 min-w-0">
          <Icon source={DOWNLOAD} size={18} color={colors().primary} />
          <Text
            class="text-[15px] font-bold truncate"
            style={{ color: colors().onSurface }}
          >
            {titleText()}
          </Text>
        </View>
        {active() > 0 ? (
          <View
            class="px-[8px] py-[2px] rounded-full shrink-0"
            style={{ backgroundColor: colors().primaryContainer }}
          >
            <Text
              class="text-[11px] font-semibold"
              style={{ color: colors().onPrimaryContainer }}
            >
              {`进行中 ${active()}`}
            </Text>
          </View>
        ) : null}
      </View>

      <View class="flex-row items-center gap-[10px] mt-[12px]">
        <View
          class="flex-1 rounded-[14px] p-[10px]"
          style={{ backgroundColor: colors().surfaceContainerHigh }}
        >
          <Text class="text-[11px]" style={{ color: colors().onSurfaceVariant }}>
            已完成
          </Text>
          <Text class="text-[18px] font-bold mt-[2px]" style={{ color: colors().onSurface }}>
            {`${completed()}`}
          </Text>
        </View>
        <View
          class="flex-1 rounded-[14px] p-[10px]"
          style={{ backgroundColor: colors().surfaceContainerHigh }}
        >
          <Text class="text-[11px]" style={{ color: colors().onSurfaceVariant }}>
            收藏
          </Text>
          <Text class="text-[18px] font-bold mt-[2px]" style={{ color: colors().onSurface }}>
            {`${favorites()}`}
          </Text>
        </View>
      </View>

      <View class="my-[12px]">
        <Divider orientation="horizontal" thickness={1} />
      </View>

      <View class="flex-row items-center gap-[8px]">
        <Button variant="tonal" size="sm" label="下载队列" onPress={props.onOpenDownloads} />
        <Button variant="outlined" size="sm" label="收藏" onPress={props.onOpenFavorites} />
        <Button
          variant="text"
          size="sm"
          label={props.directoryLabel ? props.directoryLabel() : "目录"}
          leadingIcon={<Icon source={FOLDER} size={14} color={colors().onSurfaceVariant} />}
          onPress={props.onOpenDirectory}
        />
      </View>
    </View>
  );
}
