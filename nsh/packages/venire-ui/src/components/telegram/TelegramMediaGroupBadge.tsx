// Standalone adapter for `_wrapGroupBadge` (`telegram_thread.dart:431-457`).
import { Text, View } from "nsh";
import { formatTelegramMediaGroupBadge } from "./telegram_formatters";

export function TelegramMediaGroupBadge(props: { readonly count: number }) {
  return (
    <View
      testID="telegram-media-group-badge"
      style={{
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: "rgba(0,0,0,0.68)",
      }}
    >
      <Text style={{ color: "#FFFFFF", fontSize: 11, fontWeight: "700" }}>
        {formatTelegramMediaGroupBadge(props.count)}
      </Text>
    </View>
  );
}
