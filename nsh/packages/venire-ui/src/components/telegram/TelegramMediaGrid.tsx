// Responsive album media grid for Telegram messages (`telegram_thread.dart` grouped media).
// Reuses `TelegramMessageImagePlaceholder`, `TelegramVideoPreviewPlaceholder`, and `TelegramMediaGroupBadge`.
import { Text, View } from "nsh";
import { Badge } from "nsh-m3";
import { computeTelegramMediaGridLayout } from "./telegram_formatters";
import { TelegramMediaGroupBadge } from "./TelegramMediaGroupBadge";
import {
  TelegramMessageImagePlaceholder,
  type TelegramMediaState,
} from "./TelegramMessageImagePlaceholder";
import { TelegramVideoPreviewPlaceholder } from "./TelegramVideoPreviewPlaceholder";
import type { TelegramUiScheme } from "./telegram_tokens";

export interface TelegramMediaGridItem {
  readonly id: string;
  readonly kind: "photo" | "video";
  readonly width?: number;
  readonly height?: number;
  readonly durationMs?: number | null;
  readonly label?: string;
  readonly spoiler?: boolean;
  readonly state?: TelegramMediaState;
}

export interface TelegramMediaGridProps {
  readonly testID?: string;
  readonly items: readonly TelegramMediaGridItem[];
  readonly maxWidth?: number;
  readonly maxVisible?: number;
  readonly scheme: () => TelegramUiScheme;
  readonly onOpenItem?: (item: TelegramMediaGridItem) => void;
  readonly onRetryItem?: (item: TelegramMediaGridItem) => void;
}

export function TelegramMediaGrid(props: TelegramMediaGridProps) {
  const layout = () => computeTelegramMediaGridLayout(props.items.length, props.maxVisible ?? 4);
  const visibleItems = () => props.items.slice(0, layout().visibleCount);
  const cellWidth = () => {
    const totalW = props.maxWidth ?? 360;
    return layout().columns === 1 ? totalW : Math.floor((totalW - 6) / 2);
  };
  const cellHeight = () => (layout().columns === 1 ? 180 : 112);

  return (
    <If when={props.items.length > 0}>
      <View
        testID={props.testID ?? "telegram-media-grid"}
        accessibilityLabel={`媒体网格，共 ${props.items.length} 项`}
        style={{ flexDirection: "column", rowGap: 6, width: "100%" }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text style={{ fontSize: 11, color: props.scheme().onSurfaceVariant }}>
            {layout().columns === 1 ? "单图/视频预览" : "相册网格预览"}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
            <If when={props.items.length > 1}>
              <TelegramMediaGroupBadge count={props.items.length} />
            </If>
            <If when={layout().overflowCount > 0}>
              <Badge
                testID="telegram-media-grid-overflow"
                inline
                label={`+${layout().overflowCount}`}
                containerColor="secondaryContainer"
                contentColor="onSecondaryContainer"
                accessibilityLabel={`还有 ${layout().overflowCount} 项媒体`}
              />
            </If>
          </View>
        </View>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            columnGap: 6,
            rowGap: 6,
            width: props.maxWidth ?? 360,
          }}
        >
          <Each of={visibleItems()} key={(item) => item.id}>
            {(media) => {
              const m = () => media();
              return m().kind === "video" ? (
                <TelegramVideoPreviewPlaceholder
                  testID={`tg_grid_video_${m().id}`}
                  width={m().width}
                  height={m().height}
                  maxDisplayWidth={cellWidth()}
                  maxDisplayHeight={cellHeight()}
                  durationMs={m().durationMs}
                  spoiler={m().spoiler}
                  scheme={props.scheme}
                  onOpen={() => props.onOpenItem?.(m())}
                />
              ) : (
                <TelegramMessageImagePlaceholder
                  testID={`tg_grid_image_${m().id}`}
                  state={() => (m().spoiler ? "spoiler" : (m().state ?? "ready"))}
                  width={m().width}
                  height={m().height}
                  maxDisplayWidth={cellWidth()}
                  maxDisplayHeight={cellHeight()}
                  label={m().label ?? "图片"}
                  scheme={props.scheme}
                  onOpen={() => props.onOpenItem?.(m())}
                  onRetry={() => props.onRetryItem?.(m())}
                />
              );
            }}
          </Each>
        </View>
      </View>
    </If>
  );
}
