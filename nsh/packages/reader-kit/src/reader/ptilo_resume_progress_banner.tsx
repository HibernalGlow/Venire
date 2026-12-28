// vendor/ptilo/flutter/lib/features/reader/ptilo_resume_progress_banner.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { signal, Text, View } from "nsh";
import { Button, Card, Icon, IconButton } from "nsh-m3";
import { CLOSE, SCHEDULE as HISTORY } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export interface PtiloResumeProgressBannerProps {
  /** Feed stream identifier used to key this checkpoint banner. */
  streamKey?: string;
  /** Saved work ID loaded from backend `feed_progress.get`. */
  savedWorkId?: string | null;
  /** Optional saved work title; falls back to `作品 #<id>`. */
  savedTitle?: string | null;
  /** Invoked when user taps「继续浏览」with the saved work ID. */
  onResumeWorkId?: (workId: string) => void;
  /** Invoked when user dismisses / clears the checkpoint anchor. */
  onClearCheckpoint?: () => void;
}

/**
 * Dismissible top banner prompting users to resume the last saved feed position.
 */
export function Tree__PtiloResumeProgressBannerState_build(
  props: PtiloResumeProgressBannerProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const dismissed = signal(false);

  const workId = () => props.savedWorkId?.trim() || "";
  const isVisible = () => !dismissed() && workId().length > 0;
  const labelText = () => {
    const t = props.savedTitle?.trim();
    return `上次浏览到：${t && t.length > 0 ? t : `作品 #${workId()}`}`;
  };

  if (!isVisible()) return null;

  return (
    <View
      testID={`ptilo_resume_progress_${props.streamKey ?? "default"}`}
      accessibilityLabel={`继续浏览进度横幅 ${labelText()}`}
      style={{ paddingTop: 8 }}
    >
      <Card
        variant="filled"
        radius={18}
        containerColor="secondaryContainer"
      >
        <View
          class="flex-row items-center gap-[8px]"
          style={{ paddingHorizontal: 12, paddingVertical: 8 }}
        >
          <Icon source={HISTORY} size={18} color="onSecondaryContainer" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              class="text-[13px] font-bold truncate"
              style={{ color: theme().colors.onSecondaryContainer }}
            >
              {labelText()}
            </Text>
          </View>
          <Button
            testID="ptilo-resume-progress-btn"
            variant="tonal"
            size="small"
            label="继续浏览"
            onPress={() => {
              const id = workId();
              dismissed.set(true);
              if (id) props.onResumeWorkId?.(id);
            }}
          />
          <IconButton
            testID="ptilo-resume-progress-dismiss-btn"
            size="small"
            tooltip="清除进度锚点"
            icon={<Icon source={CLOSE} size={17} color="onSecondaryContainer" />}
            onPress={() => {
              dismissed.set(true);
              props.onClearCheckpoint?.();
            }}
          />
        </View>
      </Card>
    </View>
  );
}

export const PtiloResumeProgressBanner = Tree__PtiloResumeProgressBannerState_build;
