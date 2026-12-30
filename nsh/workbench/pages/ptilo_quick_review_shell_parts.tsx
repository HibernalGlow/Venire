/**
 * Sub-blocks and persistence-error helpers extracted from `PtiloQuickReviewShellPage.tsx`.
 */
import { Text, View, type JSX } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { QuickReviewPresentationMode } from "../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_models";

export const PRESENTATION_LABELS: Readonly<Record<QuickReviewPresentationMode, string>> = {
  stack: tr("quick_review.mode_stack"),
  social: tr("quick_review.mode_social"),
  grid: tr("quick_review.mode_grid"),
  masonry: tr("quick_review.mode_masonry"),
};

export const PERSIST_OPERATION_LABELS: Readonly<Record<string, string>> = {
  controlConfig: tr("quick_review.op_control_config"),
  presentation: tr("quick_review.op_presentation"),
  autoAdvance: tr("quick_review.op_auto_advance"),
  autoEnterReview: tr("quick_review.op_auto_enter"),
};

export interface QuickReviewPersistError {
  readonly key: string;
  readonly operation: string;
  readonly message: string;
  readonly timestamp: string;
}

export function formatQuickReviewPersistError(
  key: string,
  operation: string,
  err: unknown,
): QuickReviewPersistError {
  const message =
    err instanceof Error && err.message.trim().length > 0
      ? err.message
      : typeof err === "string" && err.trim().length > 0
        ? err
        : tr("quick_review.unknown_write_error");
  return {
    key,
    operation,
    message,
    timestamp: new Date().toISOString(),
  };
}

export interface QuickReviewShellStatusBarProps {
  readonly isCompact: boolean;
  readonly modeLabel: string;
  readonly batchNumber: number;
  readonly reviewedCount: number;
  readonly artworkCount: number;
  readonly isEmpty: boolean;
  readonly activeBatch: boolean;
  readonly autoAdvance: boolean;
  readonly canPrevBatch: boolean;
  readonly canUndo: boolean;
  readonly bubbleCount: number;
  readonly optionsOpen?: boolean;
  readonly onPreviousBatch: () => void;
  readonly onUndo: () => void;
  readonly onToggleBatch: () => void;
  readonly onToggleOptions?: () => void;
  readonly onOpenBubbles?: () => void;
}

export function QuickReviewShellStatusBar(
  props: QuickReviewShellStatusBarProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <View
      testID="qr-shell-status-bar"
      accessibilityLabel={tr("quick_review.status_bar_a11y", { mode: props.modeLabel, batch: props.batchNumber, reviewed: props.reviewedCount, countPart: props.isEmpty ? tr("quick_review.status_empty_part") : tr("quick_review.status_total_part", { count: props.artworkCount }) })}
      accessibilityState={{ busy: false, selected: props.activeBatch }}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: props.isCompact ? 10 : 14,
        paddingVertical: 6,
        marginHorizontal: props.isCompact ? 12 : 20,
        marginTop: 6,
        borderRadius: 18,
        borderCurve: "continuous",
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
        backgroundColor: scheme().surfaceContainerLow,
        columnGap: 8,
        rowGap: 4,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          flexShrink: 1,
          minWidth: 0,
          columnGap: 6,
          rowGap: 4,
        }}
      >
        <View
          style={{
            borderRadius: 999,
            borderCurve: "continuous",
            borderWidth: 1,
            borderColor: scheme().outlineVariant,
          }}
        >
          <Badge
            inline
            accessibilityLabel={tr("quick_review.current_mode_a11y", { mode: props.modeLabel })}
            label={props.modeLabel}
            containerColor={scheme().surfaceContainerHighest}
            contentColor={scheme().onSurface}
          />
        </View>
        <Badge
          inline
          accessibilityLabel={tr("quick_review.batch_progress_a11y", { batch: props.batchNumber, reviewed: props.reviewedCount })}
          label={tr("quick_review.batch_progress_label", { batch: props.batchNumber, reviewed: props.reviewedCount })}
          containerColor={scheme().primaryContainer}
          contentColor={scheme().onPrimaryContainer}
        />
        {props.autoAdvance ? (
          <Badge
            inline
            accessibilityLabel={tr("quick_review.auto_advance_a11y")}
            label={tr("quick_review.auto_advance_label")}
            containerColor={scheme().tertiaryContainer}
            contentColor={scheme().onTertiaryContainer}
          />
        ) : null}
        <Text
          style={{
            fontSize: 11.5,
            fontWeight: "600",
            color: scheme().onSurfaceVariant,
          }}
        >
          {props.isEmpty ? tr("quick_review.waiting_items") : tr("quick_review.items_count", { count: props.artworkCount })}
        </Text>
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          flexShrink: 0,
          columnGap: 4,
          rowGap: 4,
        }}
      >
        <View
          style={{ flexShrink: 0 }}
          accessibilityLabel={tr(props.canPrevBatch ? "quick_review.prev_batch_a11y" : "quick_review.prev_batch_disabled_a11y")}
          accessibilityState={{ disabled: !props.canPrevBatch }}
        >
          <Button
            testID="qr-shell-prev-batch-btn"
            variant="text"
            size="extraSmall"
            label={tr("quick_review.prev_batch")}
            disabled={!props.canPrevBatch}
            accessibilityLabel={tr(props.canPrevBatch ? "quick_review.prev_batch_a11y" : "quick_review.prev_batch_disabled_a11y")}
            onPress={props.onPreviousBatch}
          />
        </View>
        <View
          style={{ flexShrink: 0 }}
          accessibilityLabel={tr(props.canUndo ? "quick_review.undo_a11y" : "quick_review.undo_disabled_a11y")}
          accessibilityState={{ disabled: !props.canUndo }}
        >
          <Button
            testID="qr-shell-undo-btn"
            variant="text"
            size="extraSmall"
            label={tr("quick_review.undo")}
            disabled={!props.canUndo}
            accessibilityLabel={tr(props.canUndo ? "quick_review.undo_a11y" : "quick_review.undo_disabled_a11y")}
            onPress={props.onUndo}
          />
        </View>
        <View
          style={{ flexShrink: 0 }}
          accessibilityLabel={
            props.isEmpty
              ? tr("quick_review.batch_empty_a11y")
              : props.activeBatch
                ? tr("quick_review.batch_pause_a11y")
                : tr("quick_review.batch_start_a11y")
          }
          accessibilityState={{ selected: props.activeBatch, disabled: props.isEmpty }}
        >
          <Button
            testID="qr-shell-toggle-batch-btn"
            variant={props.activeBatch ? "tonal" : "filled"}
            size="extraSmall"
            label={tr(props.activeBatch ? "quick_review.batch_pause" : "quick_review.batch_start")}
            disabled={props.isEmpty}
            accessibilityLabel={
              props.isEmpty
                ? tr("quick_review.batch_empty_a11y")
                : props.activeBatch
                  ? tr("quick_review.batch_pause_a11y")
                  : tr("quick_review.batch_start_a11y")
            }
            onPress={props.onToggleBatch}
          />
        </View>
        {props.onToggleOptions ? (
          <View
            style={{ flexShrink: 0 }}
            accessibilityLabel={tr(props.optionsOpen ? "quick_review.options_collapse_a11y" : "quick_review.options_expand_a11y")}
            accessibilityState={{ selected: Boolean(props.optionsOpen), disabled: false }}
          >
            <Button
              testID="qr-shell-options-btn"
              variant={props.optionsOpen ? "filled" : "tonal"}
              size="extraSmall"
              label={tr(props.optionsOpen ? "quick_review.options_collapse" : "quick_review.options_expand")}
              accessibilityLabel={tr(props.optionsOpen ? "quick_review.options_collapse_a11y" : "quick_review.options_expand_a11y")}
              onPress={props.onToggleOptions}
            />
          </View>
        ) : null}
        {props.onOpenBubbles ? (
          <View
            style={{ flexShrink: 0 }}
            accessibilityLabel={tr("quick_review.bubbles_open_a11y", { count: props.bubbleCount })}
            accessibilityState={{ disabled: false }}
          >
            <Button
              testID="qr-shell-bubbles-btn"
              variant="outlined"
              size="extraSmall"
              label={props.bubbleCount > 0 ? tr("quick_review.bubbles_count", { count: props.bubbleCount }) : tr("quick_review.bubbles")}
              accessibilityLabel={tr("quick_review.bubbles_open_a11y", { count: props.bubbleCount })}
              onPress={props.onOpenBubbles}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

export interface QuickReviewPersistErrorBannerProps {
  readonly isCompact: boolean;
  readonly errorText: string;
  readonly onDismiss: () => void;
}

export function QuickReviewPersistErrorBanner(
  props: QuickReviewPersistErrorBannerProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <View
      accessibilityLabel={tr("quick_review.persist_error_a11y", { error: props.errorText })}
      accessibilityState={{ expanded: true }}
      style={{
        marginHorizontal: props.isCompact ? 12 : 20,
      }}
    >
      <Card
        testID="qr-shell-persist-error"
        variant="outlined"
        shape="medium"
        containerColor="surfaceContainerHigh"
        accessibilityLabel={tr("quick_review.persist_error_a11y", { error: props.errorText })}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderColor: scheme().error,
          columnGap: 10,
        }}
      >
        <Text
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: 12.5,
            fontWeight: "600",
            color: scheme().error,
          }}
        >
          {props.errorText}
        </Text>
        <View
          style={{ flexShrink: 0 }}
          accessibilityLabel={tr("quick_review.dismiss_error_a11y")}
          accessibilityState={{ disabled: false }}
        >
          <Button
            testID="qr-shell-dismiss-error-btn"
            variant="text"
            size="extraSmall"
            label={tr("quick_review.got_it")}
            accessibilityLabel={tr("quick_review.dismiss_error_a11y")}
            onPress={props.onDismiss}
          />
        </View>
      </Card>
    </View>
  );
}

export interface QuickReviewShellEmptyStateProps {
  readonly isCompact: boolean;
  readonly bubbleCount: number;
  readonly onResetConfig: () => void;
  readonly onOpenBubbles?: () => void;
}

export function QuickReviewShellEmptyState(
  props: QuickReviewShellEmptyStateProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <View
      testID="qr-shell-empty-state"
      accessibilityLabel={tr("quick_review.empty_state_a11y")}
      accessibilityState={{ busy: false }}
      style={{
        flex: 1,
        width: "100%",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: props.isCompact ? 16 : 24,
        paddingBottom: 24,
      }}
    >
      <Card
        variant="filled"
        shape="extraLarge"
        containerColor="surfaceContainerLow"
        accessibilityLabel={tr("quick_review.empty_card_a11y")}
        style={{
          width: "100%",
          maxWidth: 460,
          padding: props.isCompact ? 20 : 28,
          rowGap: 12,
          borderWidth: 1,
          borderColor: scheme().outlineVariant,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
          <View
            accessibilityLabel={tr("quick_review.empty_badge_a11y")}
            style={{
              width: 40,
              height: 40,
              flexShrink: 0,
              borderRadius: 14,
              borderCurve: "continuous",
              backgroundColor: scheme().primaryContainer,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "800",
                color: scheme().onPrimaryContainer,
              }}
            >
              {tr("quick_review.empty_badge")}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "800",
                color: scheme().onSurface,
              }}
            >
              {tr("quick_review.empty_title")}
            </Text>
            <Text
              style={{
                fontSize: 12.5,
                color: scheme().onSurfaceVariant,
              }}
            >
              {tr("quick_review.empty_desc")}
            </Text>
          </View>
        </View>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            columnGap: 8,
            rowGap: 8,
            paddingTop: 4,
          }}
        >
          <View
            accessibilityLabel={tr("quick_review.reset_config_a11y")}
            accessibilityState={{ disabled: false }}
          >
            <Button
              testID="qr-shell-empty-reset-btn"
              variant="tonal"
              size="small"
              label={tr("quick_review.reset_config")}
              accessibilityLabel={tr("quick_review.reset_config_a11y")}
              onPress={props.onResetConfig}
            />
          </View>
          {props.onOpenBubbles ? (
            <View
              accessibilityLabel={tr("quick_review.bubbles_open_a11y", { count: props.bubbleCount })}
              accessibilityState={{ disabled: false }}
            >
              <Button
                testID="qr-shell-empty-bubbles-btn"
                variant="outlined"
                size="small"
                label={props.bubbleCount > 0 ? tr("quick_review.view_bubbles_count", { count: props.bubbleCount }) : tr("quick_review.view_bubbles")}
                accessibilityLabel={tr("quick_review.bubbles_open_a11y", { count: props.bubbleCount })}
                onPress={props.onOpenBubbles}
              />
            </View>
          ) : null}
        </View>
      </Card>
    </View>
  );
}
