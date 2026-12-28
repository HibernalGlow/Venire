// vendor/ptilo/flutter/lib/features/reader/ptilo_feed_navigation_controls.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { signal, Text, View } from "nsh";
import { Button, Card, Icon, IconButton, TextField } from "nsh-m3";
import {
  CLOSE,
  SCHEDULE as HISTORY,
  SKIP_NEXT,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export interface PtiloFeedResumeBannerProps {
  /** Label describing the saved feed checkpoint. */
  label?: string;
  /** Whether the banner is visible. */
  visible?: boolean;
  /** Callback when user chooses to resume from the checkpoint. */
  onResume?: () => void;
  /** Callback when user dismisses the banner. */
  onDismiss?: () => void;
}

export interface PtiloFeedJumpDialogProps {
  /** Current 1-based page number. */
  currentPage?: number;
  /** Optional maximum known page number. */
  totalPages?: number;
  /** Whether dialog is visible. */
  visible?: boolean;
  /** Callback fired with parsed 1-based target page. */
  onJump?: (page: number) => void;
  /** Callback fired when dialog is cancelled/closed. */
  onClose?: () => void;
}

export interface PtiloFeedActionSpec {
  readonly id: string;
  readonly label: string;
  readonly tooltip: string;
  readonly enabled: boolean;
}

export function Tree_buildPtiloFeedResumeActionSpec(
  props: { enabled?: boolean; label?: string } = {},
): PtiloFeedActionSpec {
  return {
    id: "feed_resume",
    label: props.label ?? "续看上次位置",
    tooltip: "跳转回上次保存的浏览锚点",
    enabled: props.enabled ?? true,
  };
}

export function Tree_buildPtiloFeedJumpActionSpec(
  props: { enabled?: boolean; label?: string } = {},
): PtiloFeedActionSpec {
  return {
    id: "feed_jump",
    label: props.label ?? "跳页",
    tooltip: "输入页码快速跳转",
    enabled: props.enabled ?? true,
  };
}

export function Tree__ResumeHeaderGlyphState_build(
  props: { size?: number } = {},
) {
  return <Icon source={HISTORY} size={props.size ?? 18} color="onSecondaryContainer" />;
}

export function Tree_PtiloFeedResumeTopBanner__buildCard(
  props: PtiloFeedResumeBannerProps = {},
) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card
      testID="ptilo-feed-resume-banner-card"
      variant="filled"
      radius={18}
      containerColor="secondaryContainer"
    >
      <View
        class="flex-row items-center gap-[8px]"
        style={{ paddingHorizontal: 12, paddingVertical: 8 }}
      >
        <Tree__ResumeHeaderGlyphState_build size={18} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            class="text-[13px] font-semibold truncate"
            style={{ color: theme().colors.onSecondaryContainer }}
          >
            {props.label ?? "发现上次浏览进度"}
          </Text>
        </View>
        {props.onResume ? (
          <Button
            testID="feed-resume-banner-go-btn"
            variant="tonal"
            size="small"
            label="继续浏览"
            onPress={props.onResume}
          />
        ) : null}
        {props.onDismiss ? (
          <IconButton
            testID="feed-resume-banner-dismiss-btn"
            size="small"
            tooltip="关闭提示"
            icon={<Icon source={CLOSE} size={17} color="onSecondaryContainer" />}
            onPress={props.onDismiss}
          />
        ) : null}
      </View>
    </Card>
  );
}

export function Tree_PtiloFeedResumeTopBanner_build(
  props: PtiloFeedResumeBannerProps = {},
) {
  const dismissed = signal(false);
  if (dismissed() || props.visible === false) return null;
  return (
    <View style={{ paddingHorizontal: 12, paddingTop: 8 }}>
      <Tree_PtiloFeedResumeTopBanner__buildCard
        {...props}
        onDismiss={() => {
          dismissed.set(true);
          props.onDismiss?.();
        }}
      />
    </View>
  );
}

export function Tree_PtiloFeedNavigationCoordinator_buildTopPromptBanner(
  props: PtiloFeedResumeBannerProps = {},
) {
  return <Tree_PtiloFeedResumeTopBanner_build {...props} />;
}

export function Tree_PtiloFeedNavigationCoordinator_wrapWithPagerScope(props: {
  children?: unknown;
  topBanner?: PtiloFeedResumeBannerProps;
}) {
  return (
    <View class="w-full h-full flex-col">
      {props.topBanner ? (
        <Tree_PtiloFeedNavigationCoordinator_buildTopPromptBanner {...props.topBanner} />
      ) : null}
      <View style={{ flex: 1, minHeight: 0 }}>{props.children as any}</View>
    </View>
  );
}

export function Tree__PtiloFeedJumpDialogState_build(
  props: PtiloFeedJumpDialogProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const pageText = signal(String(props.currentPage ?? 1));
  const errorText = signal("");

  if (props.visible === false) return null;

  const submit = () => {
    const parsed = Number.parseInt(pageText().trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      errorText.set("请输入大于等于 1 的有效页码");
      return;
    }
    if (props.totalPages && parsed > props.totalPages) {
      errorText.set(`页码不能超过 ${props.totalPages}`);
      return;
    }
    errorText.set("");
    props.onJump?.(parsed);
  };

  return (
    <View
      testID="ptilo-feed-jump-dialog"
      accessibilityLabel="信息流快速跳页弹窗"
      class="w-full items-center justify-center p-[16px]"
    >
      <Card
        variant="elevated"
        radius={22}
        containerColor="surfaceContainerHigh"
        style={{ width: "100%", maxWidth: 360 }}
      >
        <View class="p-[18px] gap-[12px]">
          <View class="flex-row items-center gap-[8px]">
            <Icon source={SKIP_NEXT} size={20} color="primary" />
            <Text
              class="text-[16px] font-bold"
              style={{ color: theme().colors.onSurface }}
            >
              跳转到指定页
            </Text>
          </View>
          <TextField
            value={pageText()}
            placeholder={
              props.totalPages
                ? `输入页码 (1 - ${props.totalPages})`
                : "输入目标页码"
            }
            onChange={(e) => {
              pageText.set(e.value);
              if (errorText()) errorText.set("");
            }}
          />
          {errorText().length > 0 ? (
            <Text class="text-[12px]" style={{ color: theme().colors.error }}>
              {errorText()}
            </Text>
          ) : null}
          <View class="flex-row items-center justify-end gap-[8px]">
            {props.onClose ? (
              <Button variant="text" size="small" label="取消" onPress={props.onClose} />
            ) : null}
            <Button
              testID="feed-jump-confirm-btn"
              variant="filled"
              size="small"
              label="跳转"
              onPress={submit}
            />
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree_showPtiloFeedJumpDialog(props: PtiloFeedJumpDialogProps = {}) {
  return <Tree__PtiloFeedJumpDialogState_build {...props} />;
}
