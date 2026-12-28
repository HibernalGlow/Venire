// vendor/ptilo/flutter/lib/features/library/ptilo_offline_and_cache_panel.dart
import { Text, View } from "nsh";
import { Badge, Button, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";

export interface PtiloOfflineAndCachePanelProps {
  readonly pendingQueueCount?: number;
  readonly cacheEntryCount?: number;
  readonly cacheSizeLabel?: string;
  readonly refreshing?: boolean;
  readonly flushing?: boolean;
  readonly clearingCache?: boolean;
  readonly statusMessage?: string | null;
  readonly onRefresh?: () => void;
  readonly onFlushQueue?: () => void;
  readonly onClearCache?: () => void;
}

export function Tree__PtiloOfflineAndCachePanelState_build(
  props: PtiloOfflineAndCachePanelProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  return (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View
        testID="ptilo-offline-cache-panel"
        style={{ padding: 14, rowGap: 10 }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
          }}
        >
          <VenireGlyph name="cloudSync" size={18} color={() => c().primary} />
          <Text
            style={{
              flex: 1,
              fontSize: 13.5,
              fontWeight: "800",
              color: c().onSurface,
            }}
          >
            离线补发队列 & Rust 缓存管线
          </Text>
          <IconButton
            testID="offline-cache-refresh-btn"
            variant="tonal"
            size="extraSmall"
            shape="round"
            accessibilityLabel="刷新离线队列与缓存统计"
            onPress={props.onRefresh}
          >
            <VenireGlyph
              name="refresh"
              size={15}
              color={() => c().onSurface}
            />
          </IconButton>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Badge
            inline
            label={`待补发 ${props.pendingQueueCount ?? 0}`}
            containerColor="primaryContainer"
            contentColor="onPrimaryContainer"
          />
          <Badge
            inline
            label={`缓存条目 ${props.cacheEntryCount ?? 0}`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
          {props.cacheSizeLabel ? (
            <Badge
              inline
              label={props.cacheSizeLabel}
              containerColor="tertiaryContainer"
              contentColor="onTertiaryContainer"
            />
          ) : null}
        </View>

        {props.statusMessage ? (
          <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
            {props.statusMessage}
          </Text>
        ) : null}

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Button
            testID="offline-flush-queue-btn"
            variant="tonal"
            size="extraSmall"
            shape="round"
            label={props.flushing ? "补发中…" : "立即补发队列"}
            disabled={Boolean(props.flushing)}
            onPress={props.onFlushQueue}
          />
          <Button
            testID="offline-clear-cache-btn"
            variant="outlined"
            size="extraSmall"
            shape="round"
            label={props.clearingCache ? "清理中…" : "清理缓存"}
            disabled={Boolean(props.clearingCache)}
            onPress={props.onClearCache}
          />
        </View>
      </View>
    </Card>
  );
}

export interface PtiloReadingSyncCardProps {
  readonly title?: string;
  readonly summary?: string;
  readonly syncing?: boolean;
  readonly lastSyncedLabel?: string | null;
  readonly onSyncNow?: () => void;
}

export function Tree__PtiloReadingSyncCardState_build(
  props: PtiloReadingSyncCardProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  return (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View
        testID="ptilo-reading-sync-card"
        style={{ padding: 14, rowGap: 8 }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={{
              fontSize: 13.5,
              fontWeight: "800",
              color: c().onSurface,
            }}
          >
            {props.title ?? "阅读进度跨端同步"}
          </Text>
          {props.lastSyncedLabel ? (
            <Badge
              inline
              label={props.lastSyncedLabel}
              containerColor="surfaceContainerHigh"
              contentColor="onSurfaceVariant"
            />
          ) : null}
        </View>
        {props.summary ? (
          <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
            {props.summary}
          </Text>
        ) : null}
        <View style={{ alignSelf: "flex-start" }}>
          <Button
            testID="reading-sync-now-btn"
            variant="tonal"
            size="extraSmall"
            shape="round"
            label={props.syncing ? "同步中…" : "立即同步"}
            disabled={Boolean(props.syncing)}
            onPress={props.onSyncNow}
          />
        </View>
      </View>
    </Card>
  );
}
