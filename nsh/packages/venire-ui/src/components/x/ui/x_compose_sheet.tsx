// Rewrite of vendor/ptilo/flutter/lib/features/x/ui/x_compose_sheet.dart
import { Each, Input, Scroll, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export type XConversationControl = "all" | "Community" | "ByInvitation";

export interface XComposePostRef {
  readonly id?: string;
  readonly authorHandle?: string;
  readonly text?: string;
}

export interface XComposeSheetProps {
  readonly text?: string;
  readonly maxLength?: number;
  readonly replyToPost?: XComposePostRef | null;
  readonly quotePost?: XComposePostRef | null;
  readonly pollEnabled?: boolean;
  readonly pollChoices?: readonly string[];
  readonly conversationControl?: XConversationControl;
  readonly submitting?: boolean;
  readonly errorCode?: string | null;
  readonly onTextChange?: (next: string) => void;
  readonly onTogglePoll?: (enabled: boolean) => void;
  readonly onPollChoiceChange?: (index: number, value: string) => void;
  readonly onAddPollChoice?: () => void;
  readonly onRemovePollChoice?: (index: number) => void;
  readonly onConversationControlChange?: (next: XConversationControl) => void;
  readonly onSubmit?: () => void;
  readonly onClose?: () => void;
}

const REPLY_CONTROL_OPTIONS: readonly {
  readonly value: XConversationControl;
  readonly label: string;
}[] = [
  { value: "all", label: "所有人可回复" },
  { value: "Community", label: "仅关注的人可回复" },
  { value: "ByInvitation", label: "仅提及的人可回复" },
];

/**
 * X Compose modal sheet matching `XComposeSheet` / `_XComposeSheetState.build`.
 */
export function Tree__XComposeSheetState_build(
  props: XComposeSheetProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  const localText = signal(props.text ?? "");
  const localPollEnabled = signal(props.pollEnabled ?? false);
  const localChoices = signal<readonly string[]>(props.pollChoices ?? ["", ""]);
  const localControl = signal<XConversationControl>(props.conversationControl ?? "all");

  const text = () => (props.text !== undefined ? props.text : localText());
  const pollEnabled = () =>
    props.pollEnabled !== undefined ? props.pollEnabled : localPollEnabled();
  const choices = () => (props.pollChoices !== undefined ? props.pollChoices : localChoices());
  const control = () =>
    props.conversationControl !== undefined ? props.conversationControl : localControl();

  const maxLength = props.maxLength ?? 280;
  const remaining = () => maxLength - text().length;
  const submitting = props.submitting ?? false;
  const canSubmit = () =>
    !submitting && text().trim().length > 0 && remaining() >= 0;

  const title = props.replyToPost
    ? "回复帖子"
    : props.quotePost
      ? "引用帖子"
      : "发布新帖";

  const handleTextChange = (next: string) => {
    localText.set(next);
    props.onTextChange?.(next);
  };

  const handleTogglePoll = () => {
    const next = !pollEnabled();
    localPollEnabled.set(next);
    props.onTogglePoll?.(next);
  };

  const handleChoiceChange = (idx: number, val: string) => {
    const next = choices().map((item, i) => (i === idx ? val : item));
    localChoices.set(next);
    props.onPollChoiceChange?.(idx, val);
  };

  const handleAddChoice = () => {
    if (choices().length >= 4) return;
    localChoices.set([...choices(), ""]);
    props.onAddPollChoice?.();
  };

  const handleRemoveChoice = (idx: number) => {
    if (choices().length <= 2) return;
    localChoices.set(choices().filter((_, i) => i !== idx));
    props.onRemovePollChoice?.(idx);
  };

  const handleControlChange = (next: XConversationControl) => {
    localControl.set(next);
    props.onConversationControlChange?.(next);
  };

  return (
    <Scroll style={{ width: "100%" }}>
      <View
        testID="x_compose_sheet"
        accessibilityLabel={title}
        style={{
          width: "100%",
          padding: 16,
          rowGap: 12,
          backgroundColor: scheme().surface,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            {props.onClose ? (
              <Button
                testID="x_compose_close_btn"
                variant="text"
                size="extraSmall"
                label="取消"
                accessibilityLabel="取消发帖"
                onPress={props.onClose}
              />
            ) : null}
            <Text style={{ fontSize: 16, fontWeight: "700", color: scheme().onSurface }}>
              {title}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
            <Badge
              inline
              label={String(remaining())}
              accessibilityLabel={`剩余 ${remaining()} 字`}
              containerColor={remaining() < 0 ? "errorContainer" : "secondaryContainer"}
              contentColor={remaining() < 0 ? "onErrorContainer" : "onSecondaryContainer"}
            />
            <Button
              testID="x_compose_submit_btn"
              variant="filled"
              size="small"
              label={submitting ? "发布中…" : "发布"}
              accessibilityLabel="发布帖子"
              disabled={!canSubmit()}
              onPress={() => props.onSubmit?.()}
            />
          </View>
        </View>

        {props.replyToPost ? (
          <Card
            variant="outlined"
            shape="large"
            containerColor="surfaceContainerLow"
            accessibilityLabel={`回复 @${(props.replyToPost.authorHandle ?? "").replace(/^@+/, "")}`}
            style={{ padding: 10 }}
          >
            <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
              {`回复 @${(props.replyToPost.authorHandle ?? "").replace(/^@+/, "")}：${(props.replyToPost.text ?? "").slice(0, 140)}`}
            </Text>
          </Card>
        ) : null}

        {props.quotePost ? (
          <Card
            variant="outlined"
            shape="large"
            containerColor="surfaceContainerLow"
            accessibilityLabel={`引用 @${(props.quotePost.authorHandle ?? "").replace(/^@+/, "")}`}
            style={{ padding: 10 }}
          >
            <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
              {`引用 @${(props.quotePost.authorHandle ?? "").replace(/^@+/, "")}：${(props.quotePost.text ?? "").slice(0, 140)}`}
            </Text>
          </Card>
        ) : null}

        <Input
          testID="x_compose_text_field"
          value={text()}
          placeholder="有什么新鲜事？"
          accessibilityLabel="输入帖子正文"
          onChange={handleTextChange}
          style={{
            minHeight: 112,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
            backgroundColor: scheme().surfaceContainerLow,
            color: scheme().onSurface,
          }}
        />

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: 8,
            rowGap: 6,
          }}
        >
          <Chip
            testID="x_compose_poll_toggle"
            variant="filter"
            label="添加投票"
            selected={pollEnabled()}
            accessibilityLabel={pollEnabled() ? "关闭投票" : "添加投票"}
            onPress={handleTogglePoll}
          />

          <Each items={REPLY_CONTROL_OPTIONS} key={(opt) => opt.value}>
            {(opt) => (
              <Chip
                testID={`x_compose_control_${opt.value}`}
                variant="filter"
                label={opt.label}
                selected={control() === opt.value}
                accessibilityLabel={`设置回复权限：${opt.label}`}
                onPress={() => handleControlChange(opt.value)}
              />
            )}
          </Each>
        </View>

        {pollEnabled() ? (
          <View style={{ rowGap: 8 }}>
            <Each items={choices()} key={(_, idx) => `poll-choice-${idx}`}>
              {(choice, idx) => (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 8,
                  }}
                >
                  <Input
                    testID={`x_compose_poll_choice_${idx}`}
                    value={choice}
                    placeholder={`选项 ${idx + 1}`}
                    accessibilityLabel={`投票选项 ${idx + 1}`}
                    onChange={(v) => handleChoiceChange(idx, v)}
                    style={{
                      flex: 1,
                      borderRadius: 10,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      backgroundColor: scheme().surfaceContainerLow,
                      color: scheme().onSurface,
                    }}
                  />
                  {choices().length > 2 ? (
                    <Button
                      testID={`x_compose_poll_remove_${idx}`}
                      variant="text"
                      size="extraSmall"
                      label="移除"
                      accessibilityLabel={`移除选项 ${idx + 1}`}
                      onPress={() => handleRemoveChoice(idx)}
                    />
                  ) : null}
                </View>
              )}
            </Each>

            {choices().length < 4 ? (
              <View style={{ alignItems: "flex-start" }}>
                <Button
                  testID="x_compose_poll_add_btn"
                  variant="tonal"
                  size="extraSmall"
                  label="添加选项"
                  accessibilityLabel="添加新的投票选项"
                  onPress={handleAddChoice}
                />
              </View>
            ) : null}
          </View>
        ) : null}

        {props.errorCode ? (
          <Card
            testID="x_compose_error_banner"
            variant="filled"
            shape="large"
            containerColor="errorContainer"
            accessibilityLabel={`发送失败：${props.errorCode}`}
            style={{ padding: 10 }}
          >
            <Text style={{ fontSize: 12.5, color: scheme().onErrorContainer }}>
              {`发送失败：${props.errorCode}`}
            </Text>
          </Card>
        ) : null}
      </View>
    </Scroll>
  );
}

/**
 * Presentation wrapper matching `XComposeSheet.show`.
 */
export function Tree_XComposeSheet_show(
  props: XComposeSheetProps = {},
): VNode {
  return <Tree__XComposeSheetState_build {...props} />;
}
