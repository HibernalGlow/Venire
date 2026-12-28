// vendor/ptilo/flutter/lib/features/dialogs/ptilo_web_challenge_dialog.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Each, If, Text, View } from "nsh";
import { BottomSheet, Button, Card, Chip, LinearProgressIndicator } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type ChallengeStatus = "active" | "expired" | "none";

export interface PtiloWebChallengePanelProps {
  title?: string;
  baseUrl?: string;
  status?: ChallengeStatus;
  loading?: boolean;
  errorMessage?: string;
  statusMessage?: string;
  tips?: readonly string[];
  onStartWebView?: () => void;
  onRefreshStatus?: () => void;
  onCopyUrl?: () => void;
  onClearSession?: () => void;
  onClose?: () => void;
}

export function Tree__PtiloWebChallengePanelState_build(props: PtiloWebChallengePanelProps) {
  const theme = useVenireExpressiveTheme();
  const statusLabel =
    props.status === "active"
      ? "已过盾活跃"
      : props.status === "expired"
        ? "会话已过期"
        : "未过盾";

  return (
    <View class="p-[16px] gap-[12px]">
      <View class="flex-row items-center justify-between gap-[8px]">
        <View class="flex-1 gap-[2px]">
          <Text class="text-[16px] font-semibold" style={{ color: theme().colors.onSurface }}>
            {`网页过盾与会话同步 · ${props.title ?? "站点"}`}
          </Text>
          <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
            Cloudflare / WAF 凭据将持久化于 Rust 内核并自动注入请求头
          </Text>
        </View>
        <Chip label={statusLabel} selected={props.status === "active"} />
      </View>

      <If when={() => Boolean(props.loading)}>
        <LinearProgressIndicator />
      </If>

      <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
        <View class="p-[12px] gap-[6px]">
          <Text class="text-[12px] font-medium" style={{ color: theme().colors.onSurface }}>
            {props.baseUrl || "未配置站点基础地址"}
          </Text>
          <If when={() => Boolean(props.statusMessage)}>
            <Text class="text-[12px]" style={{ color: theme().colors.primary }}>
              {props.statusMessage}
            </Text>
          </If>
          <If when={() => Boolean(props.errorMessage)}>
            <Text class="text-[12px]" style={{ color: theme().colors.error }}>
              {props.errorMessage}
            </Text>
          </If>
        </View>
      </Card>

      <If when={() => Boolean(props.tips && props.tips.length > 0)}>
        <View class="gap-[4px]">
          <Each items={() => props.tips ?? []} key={(tip, idx) => `${idx}-${tip}`}>
            {(tip) => (
              <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                {`• ${tip()}`}
              </Text>
            )}
          </Each>
        </View>
      </If>

      <View class="flex-row flex-wrap items-center justify-between gap-[8px] pt-[4px]">
        <View class="flex-row gap-[8px]">
          <Button variant="outlined" label="复制过盾链接" onPress={() => props.onCopyUrl?.()} />
          <Button variant="text" label="清除会话" onPress={() => props.onClearSession?.()} />
        </View>
        <View class="flex-row gap-[8px]">
          <Button variant="tonal" label="刷新状态" onPress={() => props.onRefreshStatus?.()} />
          <Button variant="filled" label="打开过盾验证" onPress={() => props.onStartWebView?.()} />
        </View>
      </View>
    </View>
  );
}

export function Tree_showPtiloWebChallengeSheet(
  props: PtiloWebChallengePanelProps & { open: boolean; onDismiss?: () => void },
) {
  return (
    <BottomSheet open={props.open} onDismiss={() => props.onDismiss?.()}>
      <Tree__PtiloWebChallengePanelState_build
        {...props}
        onClose={() => props.onDismiss?.()}
      />
    </BottomSheet>
  );
}
