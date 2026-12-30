// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_download_active_strip.dart
import { Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { CHEVRON_RIGHT, DOWNLOAD } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloDownloadStripLabels {
  readonly activeCount: (count: number) => string;
  readonly speedLabel?: (bytesPerSec: number) => string;
  readonly viewQueue?: string;
}

export interface PtiloDownloadActiveStripProps {
  readonly activeCount?: () => number;
  readonly progress?: () => number;
  readonly speedText?: () => string;
  readonly labels?: PtiloDownloadStripLabels;
  readonly onPress?: () => void;
  readonly testID?: string;
}

export function Tree_PtiloDownloadActiveStrip(props: PtiloDownloadActiveStripProps) {
  return Tree_PtiloDownloadActiveStrip_build(props);
}

export function Tree_PtiloDownloadActiveStrip_build(props: PtiloDownloadActiveStripProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const count = () => Math.max(0, props.activeCount ? props.activeCount() : 0);
  const pct = () => Math.max(0, Math.min(1, props.progress ? props.progress() : 0));
  const titleText = () =>
    props.labels ? props.labels.activeCount(count()) : `正在下载 (${count()})`;

  if (count() === 0) return null;

  return (
    <View
      testID={props.testID ?? "ptilo-download-active-strip"}
      role="button"
      accessibilityLabel={titleText()}
      accessibilityState={{ disabled: !props.onPress }}
      onPress={props.onPress}
      class="w-full rounded-[16px] px-[14px] py-[10px] overflow-hidden"
      style={{
        backgroundColor: colors().secondaryContainer,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <View class="flex-row items-center gap-[10px]">
        <View
          class="w-[32px] h-[32px] rounded-full items-center justify-center shrink-0"
          style={{ backgroundColor: colors().primaryContainer }}
        >
          <Icon source={DOWNLOAD} size={18} color={colors().onPrimaryContainer} />
        </View>
        <View class="flex-1 min-w-0">
          <View class="flex-row items-center justify-between gap-[8px]">
            <Text
              class="flex-1 min-w-0 text-[13px] font-semibold truncate"
              style={{ color: colors().onSecondaryContainer }}
            >
              {titleText()}
            </Text>
            {props.speedText ? (
              <Text
                class="text-[11px] font-medium shrink-0"
                style={{ color: colors().onSurfaceVariant }}
              >
                {props.speedText()}
              </Text>
            ) : null}
          </View>
          <View
            class="w-full h-[4px] rounded-full mt-[6px] overflow-hidden"
            style={{ backgroundColor: colors().surfaceContainerHighest }}
          >
            <View
              class="h-full rounded-full"
              style={{
                width: `${Math.round(pct() * 100)}%`,
                backgroundColor: colors().primary,
              }}
            />
          </View>
        </View>
        <View style={{ flexShrink: 0 }}>
          <Icon source={CHEVRON_RIGHT} size={18} color={colors().onSurfaceVariant} />
        </View>
      </View>
    </View>
  );
}
