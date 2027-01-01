import { Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import {
  createRpcCacheCruxController,
  formatCacheBytes,
  formatHitRatePercent,
  type RpcCacheCruxController,
} from "../src/rpcCacheCruxBridge";

const CLEAR_SCOPES: readonly { readonly id: string; readonly label: string }[] = [
  { id: "ranking", label: "发现排行" },
  { id: "following", label: "动态关注" },
  { id: "illust", label: "详情评论" },
];

function formatTimestamp(ms: number | null): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) return "";
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function SettingsRpcCacheCard(props: { readonly controller?: RpcCacheCruxController }) {
  const ctrl = props.controller ?? createRpcCacheCruxController();
  if (!props.controller) {
    ctrl.refreshStats();
  }
  const v = ctrl.view;
  const busy = () => v().status === "refreshing" || v().status === "clearing";
  const badgeText = () =>
    ctrl.cruxActive() ? `Crux r${ctrl.lastRevision()}` : "本地回退";
  const lastClearText = () => {
    const cur = v();
    if (cur.last_cleared_at_ms == null) return "";
    const scopeLabel = cur.last_cleared_scope ? `（${cur.last_cleared_scope}）` : "（全部）";
    const count = cur.last_cleared_count ?? 0;
    return `上次清理 ${formatTimestamp(cur.last_cleared_at_ms)}${scopeLabel}：移除 ${count} 条`;
  };

  return (
    <Card variant="outlined" class="mt-[12px] p-[16px] gap-[12px]" testID="settings-rpc-cache-card">
      <View class="flex-row items-center justify-between gap-[8px]">
        <View class="flex-1 min-w-0 gap-[2px]">
          <Text class="text-[15px] font-semibold">RPC 持久化缓存</Text>
          <Text class="text-[12px] opacity-70">
            物理隔离 L1/L2 缓存（不写入 ptilo_settings_kv 同步库）
          </Text>
        </View>
        <Chip testID="rpc-cache-crux-badge" label={badgeText()} selected={ctrl.cruxActive()} />
      </View>

      <View class="flex-row flex-wrap gap-[12px]">
        <View class="min-w-[110px] gap-[2px]">
          <Text class="text-[11px] opacity-65">L1 内存条目</Text>
          <Text class="text-[15px] font-semibold" testID="rpc-cache-l1-count">
            {`${v().l1_entries} 条`}
          </Text>
        </View>
        <View class="min-w-[140px] gap-[2px]">
          <Text class="text-[11px] opacity-65">L2 磁盘占用</Text>
          <Text class="text-[15px] font-semibold" testID="rpc-cache-l2-usage">
            {`${v().l2_entries} 条 · ${formatCacheBytes(v().l2_bytes)}`}
          </Text>
        </View>
        <View class="min-w-[90px] gap-[2px]">
          <Text class="text-[11px] opacity-65">缓存命中率</Text>
          <Text class="text-[15px] font-semibold" testID="rpc-cache-hit-rate">
            {formatHitRatePercent(v().hit_rate_bps)}
          </Text>
        </View>
        <View class="min-w-[180px] gap-[2px]">
          <Text class="text-[11px] opacity-65">命中明细</Text>
          <Text class="text-[12px] opacity-85" testID="rpc-cache-breakdown">
            {`L1 ${v().hits_l1} · L2 ${v().hits_l2} · SWR ${v().stale_hits} · 未中 ${v().misses}`}
          </Text>
        </View>
      </View>

      {v().cache_dir ? (
        <Text class="text-[11px] opacity-55" testID="rpc-cache-dir">
          {v().cache_dir}
        </Text>
      ) : null}

      {lastClearText() ? (
        <Text class="text-[12px] opacity-80" testID="rpc-cache-last-clear">
          {lastClearText()}
        </Text>
      ) : null}

      {v().last_error ? (
        <Text class="text-[12px] text-[#d94343]" testID="rpc-cache-error">
          {`缓存操作失败：${v().last_error}`}
        </Text>
      ) : null}

      <View class="flex-row flex-wrap items-center gap-[8px]">
        <Button
          testID="rpc-cache-refresh"
          variant="outlined"
          label={v().status === "refreshing" ? "刷新中…" : "刷新统计"}
          disabled={busy()}
          onPress={() => ctrl.refreshStats()}
        />
        <Button
          testID="rpc-cache-clear-all"
          variant="tonal"
          label={v().status === "clearing" ? "清理中…" : "一键清理全部 RPC 缓存"}
          disabled={busy()}
          onPress={() => ctrl.clearCache(null)}
        />
      </View>

      <View class="flex-row flex-wrap items-center gap-[8px]">
        <Text class="text-[11px] opacity-65">按范围清理：</Text>
        {CLEAR_SCOPES.map((item) => (
          <Chip
            key={item.id}
            testID={`rpc-cache-clear-${item.id}`}
            label={item.label}
            onPress={() => {
              if (!busy()) ctrl.clearCache(item.id);
            }}
          />
        ))}
      </View>
    </Card>
  );
}
