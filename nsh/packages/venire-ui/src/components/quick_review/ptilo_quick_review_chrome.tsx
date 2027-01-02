// Rewrite of vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_chrome.dart
import { Scroll, Text, View, type JSX } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface QuickReviewHeaderActionSpec {
  readonly id: string;
  readonly label: string;
  readonly enabled?: boolean;
  readonly onPress?: () => void;
}

export interface QuickReviewExpressiveHeaderProps {
  readonly title?: string;
  readonly reviewedCount?: number;
  readonly totalCount?: number;
  readonly batchIndex?: number;
  readonly batchHistoryCount?: number;
  readonly hasActiveBatch?: boolean;
  readonly busy?: boolean;
  readonly hasAccount?: boolean;
  readonly isPhone?: boolean;
  readonly mediaLabel?: string;
  readonly sourceLabel?: string | null;
  readonly showBackButton?: boolean;
  readonly onBack?: () => void;
  readonly actions?: readonly QuickReviewHeaderActionSpec[];
  readonly actionsSlot?: () => JSX.Element;
  readonly onOpenCustomize?: () => void;
}

export interface QuickReviewStartCardProps {
  readonly sourceLabel?: string | null;
  readonly mediaLabel?: string;
  readonly batchSize?: number;
  readonly filterRead?: boolean;
  readonly includePartialImages?: boolean;
  readonly hasAccount?: boolean;
  readonly compact?: boolean;
  readonly enabled?: boolean;
  readonly canGoPreviousBatch?: boolean;
  readonly error?: string | null;
  readonly onStart?: () => void;
  readonly onPreviousBatch?: () => void;
  readonly onSettings?: () => void;
}

export interface StartMetricPillProps {
  readonly label?: string;
  readonly value?: string;
  readonly onPress?: () => void;
}

/**
 * Reusable metric pill rendered inside the Quick Review start card.
 */
export function Tree__StartMetricPill_build(
  props: StartMetricPillProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const label = props.label ?? "类型";
  const value = props.value ?? "插画";

  return (
    <View
      role="button"
      testID={`quick-review-metric-${label}`}
      accessibilityLabel={`${label}：${value}`}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 16,
        borderCurve: "continuous",
        backgroundColor: scheme().surfaceContainer,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "600",
          color: scheme().onSurfaceVariant,
        }}
      >
        {`${label} · `}
      </Text>
      <Text
        style={{
          fontSize: 12,
          fontWeight: "700",
          color: scheme().onSurface,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

/**
 * Expressive Quick Review header with progress counter badge, linear progress track,
 * optional back button, and customizable action strip.
 */
export function Tree__QuickReviewExpressiveHeader_build(
  props: QuickReviewExpressiveHeaderProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  const reviewedCount = props.reviewedCount ?? 0;
  const totalCount = props.totalCount ?? 0;
  const hasActiveBatch = props.hasActiveBatch ?? totalCount > 0;
  const progress =
    totalCount > 0 ? Math.max(0, Math.min(1, reviewedCount / totalCount)) : 0;
  const batchTag =
    hasActiveBatch && (props.batchHistoryCount ?? 0) > 1 && (props.batchIndex ?? 0) > 0
      ? `批次 ${props.batchIndex}/${props.batchHistoryCount}`
      : null;
  const subtitle =
    props.sourceLabel ??
    (hasActiveBatch
      ? [batchTag, props.mediaLabel].filter(Boolean).join(" · ")
      : `${props.mediaLabel ?? "插画"} · ${props.hasAccount === false ? "本地历史" : "推荐"}`);
  const actions = props.actions ?? [];

  const renderActionButtons = () => {
    if (props.actionsSlot) return props.actionsSlot();
    return (
    <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="快速回顾操作">
      {actions.map((action) => (
        <ButtonGroupItem
          testID={`quick-review-action-${action.id}`}
          label={action.label}
          disabled={action.enabled === false}
          accessibilityLabel={action.label}
          onPress={() => action.onPress?.()}
        />
      ))}
      {props.onOpenCustomize ? (
        <ButtonGroupItem
          testID="quick-review-customize"
          label="定制"
          accessibilityLabel="定制快速回顾顶栏"
          onPress={props.onOpenCustomize}
        />
      ) : null}
    </ButtonGroup>
    );
  };

  const renderIdentity = () => (
    <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flex: 1, minWidth: 0 }}>
      {props.showBackButton && props.onBack ? (
        <IconButton
          testID="ptilo_top_bar_back_button"
          variant="tonal"
          size="small"
          accessibilityLabel="返回"
          onPress={props.onBack}
        >
          <Text style={{ fontSize: 13, fontWeight: "700", color: scheme().onSecondaryContainer }}>
            ←
          </Text>
        </IconButton>
      ) : (
        <View
          accessibilityLabel="快速回顾徽标"
          style={{
            width: props.isPhone ? 34 : 38,
            height: props.isPhone ? 34 : 38,
            borderRadius: 12,
            borderCurve: "continuous",
            backgroundColor: scheme().primaryContainer,
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Text style={{ fontSize: 15, fontWeight: "800", color: scheme().onPrimaryContainer }}>
            Q
          </Text>
        </View>
      )}

      <View style={{ flex: 1, minWidth: 0, rowGap: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
          <Text
            style={{
              fontSize: props.isPhone ? 16 : 20,
              fontWeight: "900",
              color: scheme().onSurface,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            {props.title ?? "快速回顾"}
          </Text>
          {hasActiveBatch ? (
            <Badge
              inline
              accessibilityLabel={`已回顾 ${reviewedCount} / ${totalCount}`}
              label={`${reviewedCount}/${totalCount}`}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          ) : null}
          {props.busy ? (
            <Badge
              inline
              accessibilityLabel="加载中"
              label="同步中"
              containerColor="tertiaryContainer"
              contentColor="onTertiaryContainer"
            />
          ) : null}
        </View>
        <Text
          style={{
            fontSize: 11.5,
            fontWeight: "600",
            color: scheme().onSurfaceVariant,
          }}
        >
          {subtitle || "等待开始批次"}
        </Text>
      </View>
    </View>
  );

  return (
    <View
      testID="quick_review_header"
      accessibilityLabel="快速回顾顶栏"
      style={{
        paddingTop: 4,
        paddingBottom: 6,
        rowGap: props.isPhone ? 8 : 6,
        width: "100%",
      }}
    >
      {props.isPhone ? (
        <>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 8,
              width: "100%",
            }}
          >
            {renderIdentity()}
          </View>
          {actions.length > 0 || props.onOpenCustomize || props.actionsSlot ? (
            <Scroll
              horizontal={true}
              style={{ width: "100%" }}
              contentStyle={{ flexDirection: "row", alignItems: "center", columnGap: 6, paddingRight: 4 }}
            >
              {renderActionButtons()}
            </Scroll>
          ) : null}
        </>
      ) : (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 10,
          }}
        >
          {renderIdentity()}
          {actions.length > 0 || props.onOpenCustomize || props.actionsSlot ? renderActionButtons() : null}
        </View>
      )}

      {hasActiveBatch ? (
        <View
          accessibilityLabel={`批次进度 ${Math.round(progress * 100)}%`}
          style={{
            height: props.isPhone ? 3 : 4,
            width: "100%",
            borderRadius: 999,
            backgroundColor: scheme().surfaceContainerHighest,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              height: "100%",
              width: `${Math.round(progress * 100)}%`,
              borderRadius: 999,
              backgroundColor: scheme().primary,
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

/**
 * Empty / start card shown before a Quick Review batch is active.
 */
export function Tree__QuickReviewStartCard_build(
  props: QuickReviewStartCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const enabled = props.enabled ?? true;
  const batchSize = props.batchSize ?? 20;
  const limitLabel = batchSize > 0 ? `最多 ${batchSize} 篇` : "不限";
  const filterLabel = props.filterRead
    ? props.includePartialImages
      ? "过滤已读 · 保留未看完图组"
      : "过滤已读"
    : "包含已读";

  return (
    <Card
      testID="quick-review-start-card"
      variant="filled"
      shape="extraLarge"
      containerColor="surfaceContainerLow"
      accessibilityLabel="开始快速回顾卡片"
      style={{
        width: "100%",
        maxWidth: 680,
        padding: props.compact ? 20 : 28,
        rowGap: 14,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 12 }}>
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 16,
            borderCurve: "continuous",
            backgroundColor: scheme().primaryContainer,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: "800", color: scheme().onPrimaryContainer }}>
            QR
          </Text>
        </View>
        <View style={{ flex: 1, minWidth: 0, rowGap: 4 }}>
          <Badge
            inline
            accessibilityLabel={`来源 ${props.sourceLabel ?? (props.hasAccount === false ? "历史" : "推荐")}`}
            label={props.sourceLabel ?? (props.hasAccount === false ? "本地历史" : "推荐流")}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
          <Text
            style={{
              fontSize: props.compact ? 20 : 24,
              fontWeight: "900",
              color: scheme().onSurface,
            }}
          >
            开始一组快速回顾
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
        <Tree__StartMetricPill_build
          label="类型"
          value={props.mediaLabel ?? "插画"}
          onPress={enabled ? props.onSettings : undefined}
        />
        <Tree__StartMetricPill_build
          label="批次"
          value={limitLabel}
          onPress={enabled ? props.onSettings : undefined}
        />
        <Tree__StartMetricPill_build
          label="已读"
          value={filterLabel}
          onPress={enabled ? props.onSettings : undefined}
        />
      </View>

      <Text
        style={{
          fontSize: 13,
          color: scheme().onSurfaceVariant,
        }}
      >
        {props.sourceLabel
          ? "当前回顾将跟随浏览来源，可在回顾设置中调整批次大小与已读过滤。"
          : "点击「回顾设置」可调整内容类型、来源与每批作品数量。"}
      </Text>

      {props.error ? (
        <Card
          testID="quick-review-start-error"
          variant="filled"
          shape="medium"
          containerColor="errorContainer"
          accessibilityLabel={`错误提示 ${props.error}`}
          style={{ paddingHorizontal: 14, paddingVertical: 10 }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: "600", color: scheme().error }}>
            {props.error}
          </Text>
        </Card>
      ) : null}

      {enabled ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 10, rowGap: 10 }}>
          <Button
            testID="quick-review-start-btn"
            variant="filled"
            size="medium"
            label={props.error ? "重试" : "开始回顾"}
            accessibilityLabel={props.error ? "重试开始回顾" : "开始快速回顾"}
            onPress={() => props.onStart?.()}
          />
          <Button
            testID="quick-review-settings-btn"
            variant="tonal"
            size="medium"
            label="回顾设置"
            accessibilityLabel="打开回顾设置"
            onPress={() => props.onSettings?.()}
          />
          {props.canGoPreviousBatch ? (
            <Button
              testID="quick-review-prev-batch-btn"
              variant="outlined"
              size="medium"
              label="返回上一批"
              accessibilityLabel="返回上一批回顾"
              onPress={() => props.onPreviousBatch?.()}
            />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
