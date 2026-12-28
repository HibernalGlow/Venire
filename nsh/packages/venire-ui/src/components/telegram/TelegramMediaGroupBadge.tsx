// Adapter for `_wrapGroupBadge` (`telegram_thread.dart:431-457`) reusing `nsh-m3@0.3.3` `Badge`.
import { Badge } from "nsh-m3";
import { formatTelegramMediaGroupBadge } from "./telegram_formatters";

export function TelegramMediaGroupBadge(props: {
  readonly count: number;
  readonly testID?: string;
}) {
  const safeCount = Number.isFinite(props.count) && props.count > 0 ? Math.trunc(props.count) : 0;
  const label = formatTelegramMediaGroupBadge(safeCount);
  return (
    <Badge
      testID={props.testID ?? "telegram-media-group-badge"}
      inline
      label={label}
      containerColor="inverseSurface"
      contentColor="inverseOnSurface"
      accessibilityLabel={`相册 ${safeCount} 项媒体`}
    />
  );
}
