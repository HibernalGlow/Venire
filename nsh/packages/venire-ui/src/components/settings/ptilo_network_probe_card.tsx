/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_network_probe_card.dart`.
 *
 * Network probe diagnostic card displaying endpoint latency, status, and run button.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloNetworkProbeItem {
  readonly id: string;
  readonly label: string;
  readonly status: string;
  readonly latencyMs?: number | null;
}

const PROBE_STATUS_LABELS: Readonly<Record<string, string>> = {
  ok: "正常",
  pass: "正常",
  passed: "正常",
  success: "正常",
  reachable: "可达",
  healthy: "正常",
  online: "在线",
  slow: "较慢",
  warn: "警告",
  warning: "警告",
  degraded: "不稳定",
  timeout: "超时",
  fail: "异常",
  failed: "异常",
  error: "错误",
  unreachable: "不可达",
  offline: "离线",
  pending: "待检测",
  running: "检测中…",
  probing: "检测中…",
  loading: "加载中…",
  idle: "未检测",
  unknown: "未知状态",
  none: "未检测",
  ready: "就绪",
  connecting: "连接中…",
  retrying: "重试中…",
  canceled: "已取消",
  cancelled: "已取消",
  skipped: "已跳过",
  blocked: "已被拦截",
  dns_error: "DNS 解析失败",
  tls_error: "TLS 握手失败",
  ssl_error: "TLS 握手失败",
};

function formatProbeStatus(rawStatus: string): string {
  const key = rawStatus.trim().toLowerCase();
  if (!key) return "未知状态";
  const mapped = PROBE_STATUS_LABELS[key];
  if (mapped) return mapped;
  return /^[a-z0-9_.\-\s]+$/i.test(rawStatus.trim()) ? "异常状态" : rawStatus.trim();
}

function resolveProbeStatusTone(
  item: PtiloNetworkProbeItem,
): "error" | "warn" | "ok" | "neutral" {
  const key = item.status.trim().toLowerCase();
  if (
    key === "fail" ||
    key === "failed" ||
    key === "error" ||
    key === "unreachable" ||
    key === "timeout" ||
    key === "offline" ||
    key === "blocked" ||
    key === "dns_error" ||
    key === "tls_error" ||
    key === "ssl_error"
  ) {
    return "error";
  }
  if (
    key === "slow" ||
    key === "warn" ||
    key === "warning" ||
    key === "degraded" ||
    key === "retrying"
  ) {
    return "warn";
  }
  if (
    (typeof item.latencyMs === "number" &&
      Number.isFinite(item.latencyMs) &&
      item.latencyMs >= 0) ||
    key === "ok" ||
    key === "pass" ||
    key === "passed" ||
    key === "success" ||
    key === "reachable" ||
    key === "healthy" ||
    key === "online" ||
    key === "ready"
  ) {
    return "ok";
  }
  return "neutral";
}

/** Network probe status card. */
export function Tree__PtiloNetworkProbeCardState_build(
  props: {
    readonly title?: string;
    readonly items?: readonly PtiloNetworkProbeItem[];
    readonly running?: boolean;
    readonly onRunProbe?: () => void;
    readonly testID?: string;
  } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const items = () => props.items ?? [];
  const running = () => Boolean(props.running);

  return (
    <View
      testID={props.testID ?? "ptilo_network_probe_card"}
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
        }}
      >
        <Text
          style={{
            flexShrink: 1,
            minWidth: 0,
            fontSize: 14,
            fontWeight: "700",
            color: theme().colors.onSurface,
          }}
        >
          {props.title ?? "网络连通性探针"}
        </Text>
        {props.onRunProbe ? (
          <Button
            variant="tonal"
            size="extraSmall"
            shape="round"
            disabled={running()}
            accessibilityLabel={running() ? "正在检测网络连通性" : "运行网络探针"}
            accessibilityState={{ disabled: running(), busy: running() }}
            onPress={() => props.onRunProbe?.()}
          >
            {running() ? "检测中…" : "检测"}
          </Button>
        ) : null}
      </View>

      {items().length === 0 ? (
        <Text style={{ flexShrink: 1, fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {running()
            ? "正在检测各端点连通性，请稍候…"
            : "暂无检测结果，点击“检测”开始测量各端点连通性"}
        </Text>
      ) : (
        <View style={{ rowGap: 6 }}>
          <Each items={items()} key={(item, idx) => `net_probe_${item.id}_${idx}`}>
            {(item) => {
              const tone = () => resolveProbeStatusTone(item);
              const valueColor = () => {
                const c = theme().colors;
                if (tone() === "error") return c.error;
                if (tone() === "warn") return c.tertiary;
                if (tone() === "ok") return c.primary;
                return c.onSurfaceVariant;
              };
              const valueText = () =>
                typeof item.latencyMs === "number" &&
                Number.isFinite(item.latencyMs) &&
                item.latencyMs >= 0
                  ? `${Math.round(item.latencyMs)} 毫秒`
                  : formatProbeStatus(item.status);
              return (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    columnGap: 8,
                  }}
                >
                  <Text
                    style={{
                      flexShrink: 1,
                      minWidth: 0,
                      fontSize: 13,
                      color: theme().colors.onSurface,
                    }}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={{
                      flexShrink: 0,
                      fontSize: 12,
                      fontWeight: "600",
                      color: valueColor(),
                    }}
                  >
                    {valueText()}
                  </Text>
                </View>
              );
            }}
          </Each>
        </View>
      )}
    </View>
  );
}
