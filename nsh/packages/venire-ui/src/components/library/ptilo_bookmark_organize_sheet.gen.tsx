/**
 * Real NSH TSX port of `ptilo_bookmark_organize_sheet.dart`.
 * Three-tab bookmark organization sheet: local private tags, agent dry-run plan & guard, and audit rollback log.
 */

import { Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip, Divider, SearchBar } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface OrganizeTagItem {
  readonly rawTag: string;
  readonly displayName?: string | null;
}

export interface OrganizePlanWarning {
  readonly input: string;
  readonly warning: string;
  readonly candidates?: readonly string[];
}

export interface OrganizePlanItem {
  readonly workId: string;
  readonly resolutionStatus: string;
  readonly resolvedAdd: readonly string[];
  readonly resolvedRemove: readonly string[];
}

export interface OrganizePlanSummary {
  readonly planId: string;
  readonly sourceId: string;
  readonly targetScope: string;
  readonly status: string;
}

export interface BookmarkOrganizeSheetProps {
  readonly activeTab: 0 | 1 | 2;
  readonly sourceId: string;
  readonly workIds: readonly string[];
  readonly workTitle?: string;
  readonly busy?: boolean;
  readonly statusMessage?: string | null;
  readonly statusIsError?: boolean;
  readonly remoteTags?: readonly OrganizeTagItem[];
  readonly localTags?: readonly string[];
  readonly localTagInput?: string;
  readonly targetScope?: string;
  readonly resolutionMode?: string;
  readonly agentAddInput?: string;
  readonly agentRemoveInput?: string;
  readonly planHash?: string | null;
  readonly planBlocked?: boolean;
  readonly planWarnings?: readonly OrganizePlanWarning[];
  readonly planItems?: readonly OrganizePlanItem[];
  readonly confirmed?: boolean;
  readonly auditPlans?: readonly OrganizePlanSummary[];
  readonly onSelectTab?: (tab: 0 | 1 | 2) => void;
  readonly onLocalTagInputChange?: (value: string) => void;
  readonly onAddLocalTag?: (tag: string) => void;
  readonly onRemoveLocalTag?: (tag: string) => void;
  readonly onSelectScope?: (scope: string) => void;
  readonly onSelectResolutionMode?: (mode: string) => void;
  readonly onAgentAddInputChange?: (value: string) => void;
  readonly onAgentRemoveInputChange?: (value: string) => void;
  readonly onPreviewPlan?: () => void;
  readonly onToggleConfirmed?: () => void;
  readonly onApplyPlan?: () => void;
  readonly onRefreshAudit?: () => void;
  readonly onRollbackPlan?: (planId: string) => void;
  readonly onClose?: () => void;
}

export function Tree__BookmarkOrganizeBodyState__buildLocalTab(
  props: BookmarkOrganizeSheetProps,
) {
  const theme = useVenireExpressiveTheme();
  const remoteTags = props.remoteTags ?? [];
  const localTags = props.localTags ?? [];
  const draft = (props.localTagInput ?? "").trim();

  return (
    <View style={{ rowGap: 10 }}>
      {props.workTitle ? (
        <Text style={{ fontSize: 13.5, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.workTitle}
        </Text>
      ) : null}

      <Text style={{ fontSize: 11.5, color: theme().colors.onSurfaceVariant }}>
        远端只读标签
      </Text>
      {remoteTags.length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>暂无标签</Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {remoteTags.map((t) => (
            <Chip
              key={t.rawTag}
              variant="assist"
              label={t.displayName ? `${t.rawTag} (${t.displayName})` : t.rawTag}
              accessibilityLabel={`远端标签 ${t.rawTag}`}
            />
          ))}
        </View>
      )}

      <Divider />

      <Text style={{ fontSize: 11.5, color: theme().colors.onSurfaceVariant }}>
        本地私有标签（仅本地存储，不提交远端 API）
      </Text>
      {localTags.length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>暂无本地标签</Text>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {localTags.map((lt) => (
            <Chip
              key={lt}
              variant="filter"
              selected={true}
              label={`${lt} ×`}
              accessibilityLabel={`移除本地标签 ${lt}`}
              onPress={() => props.onRemoveLocalTag?.(lt)}
            />
          ))}
        </View>
      )}

      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <SearchBar
            value={props.localTagInput ?? ""}
            size="compact"
            placeholder="输入要添加的本地标签..."
            clearable={true}
            onChange={(e) => props.onLocalTagInputChange?.(e.value)}
            onSubmit={(e) => {
              const v = e.value.trim();
              if (v) props.onAddLocalTag?.(v);
            }}
            onClear={() => props.onLocalTagInputChange?.("")}
          />
        </View>
        <Button
          testID="ptilo_org_add_local_btn"
          variant="tonal"
          size="small"
          label="添加"
          disabled={props.busy || draft.length === 0}
          accessibilityLabel="添加本地私有标签"
          onPress={() => {
            if (draft) props.onAddLocalTag?.(draft);
          }}
        />
      </View>
    </View>
  );
}

export function Tree__BookmarkOrganizeBodyState__buildAgentTab(
  props: BookmarkOrganizeSheetProps,
) {
  const theme = useVenireExpressiveTheme();
  const warnings = props.planWarnings ?? [];
  const items = props.planItems ?? [];

  return (
    <View style={{ rowGap: 10 }}>
      <Text style={{ fontSize: 11.5, color: theme().colors.onSurfaceVariant }}>
        目标作用域
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Chip
          variant="filter"
          selected={props.targetScope === "remote_bookmark_tags"}
          label="远端书签标签"
          accessibilityLabel="作用域：远端书签标签"
          onPress={() => props.onSelectScope?.("remote_bookmark_tags")}
        />
        <Chip
          variant="filter"
          selected={props.targetScope === "local_tags"}
          label="本地私有标签"
          accessibilityLabel="作用域：本地私有标签"
          onPress={() => props.onSelectScope?.("local_tags")}
        />
      </View>

      {props.targetScope === "remote_bookmark_tags" ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Chip
            variant="filter"
            selected={(props.resolutionMode ?? "strict_raw") === "strict_raw"}
            label="严格原名"
            accessibilityLabel="标签解析模式：严格原名"
            onPress={() => props.onSelectResolutionMode?.("strict_raw")}
          />
          <Chip
            variant="filter"
            selected={props.resolutionMode === "resolve_to_canonical"}
            label="自动规范化"
            accessibilityLabel="标签解析模式：自动规范化"
            onPress={() => props.onSelectResolutionMode?.("resolve_to_canonical")}
          />
        </View>
      ) : null}

      <SearchBar
        value={props.agentAddInput ?? ""}
        size="compact"
        placeholder="新增标签（逗号分隔）"
        clearable={true}
        onChange={(e) => props.onAgentAddInputChange?.(e.value)}
        onClear={() => props.onAgentAddInputChange?.("")}
      />
      <SearchBar
        value={props.agentRemoveInput ?? ""}
        size="compact"
        placeholder="移除标签（逗号分隔）"
        clearable={true}
        onChange={(e) => props.onAgentRemoveInputChange?.(e.value)}
        onClear={() => props.onAgentRemoveInputChange?.("")}
      />

      <Button
        testID="ptilo_org_preview_plan_btn"
        variant="tonal"
        label="生成 Dry-Run 预览"
        disabled={props.busy}
        accessibilityLabel="生成收藏整理预览计划"
        onPress={() => props.onPreviewPlan?.()}
      />

      {props.planBlocked ? (
        <Card
          testID="ptilo_org_guard_blocked_banner"
          variant="outlined"
          style={{
            padding: 12,
            borderRadius: 12,
            borderColor: theme().colors.error,
            backgroundColor: theme().colors.surfaceContainer,
            rowGap: 4,
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.error }}>
            安全守卫已拦截不安全标签提交
          </Text>
          {warnings.map((w) => (
            <Text key={`${w.input}-${w.warning}`} style={{ fontSize: 11.5, color: theme().colors.error }}>
              {w.input} → {w.warning}
            </Text>
          ))}
        </Card>
      ) : null}

      {props.planHash ? (
        <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
          计划指纹：{props.planHash.slice(0, 12)}
        </Text>
      ) : null}

      {items.map((item) => (
        <Card
          key={item.workId}
          variant="outlined"
          style={{
            padding: 10,
            borderRadius: 12,
            borderColor: theme().colors.outlineVariant,
            backgroundColor: theme().colors.surfaceContainerLow,
            rowGap: 2,
          }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme().colors.onSurface }}>
            #{item.workId} · {item.resolutionStatus}
          </Text>
          <Text style={{ fontSize: 11.5, color: theme().colors.onSurfaceVariant }}>
            +{item.resolvedAdd.join(", ") || "-"} / -{item.resolvedRemove.join(", ") || "-"}
          </Text>
        </Card>
      ))}

      {items.length > 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <Button
            testID="ptilo_org_confirm_checkbox"
            variant={props.confirmed ? "filled" : "tonal"}
            size="extraSmall"
            label={props.confirmed ? "已确认执行" : "确认无误"}
            disabled={props.busy || props.planBlocked}
            accessibilityLabel="确认执行收藏整理计划"
            onPress={() => props.onToggleConfirmed?.()}
          />
          <Button
            testID="ptilo_org_apply_btn"
            variant="filled"
            size="small"
            label="执行计划"
            disabled={props.busy || props.planBlocked || !props.confirmed}
            accessibilityLabel="应用收藏整理计划"
            onPress={() => props.onApplyPlan?.()}
          />
        </View>
      ) : null}
    </View>
  );
}

export function Tree__BookmarkOrganizeBodyState__buildAuditTab(
  props: BookmarkOrganizeSheetProps,
) {
  const theme = useVenireExpressiveTheme();
  const plans = props.auditPlans ?? [];

  return (
    <View style={{ rowGap: 8 }}>
      <View style={{ alignItems: "flex-end" }}>
        <Button
          testID="ptilo_org_refresh_audit_btn"
          variant="tonal"
          size="extraSmall"
          label="刷新记录"
          disabled={props.busy}
          accessibilityLabel="刷新操作审计记录"
          onPress={() => props.onRefreshAudit?.()}
        />
      </View>
      {plans.length === 0 ? (
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          暂无整理记录
        </Text>
      ) : (
        plans.map((p) => (
          <Card
            key={p.planId}
            variant="outlined"
            style={{
              padding: 10,
              borderRadius: 12,
              borderColor: theme().colors.outlineVariant,
              backgroundColor: theme().colors.surfaceContainerLow,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: 8,
            }}
          >
            <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme().colors.onSurface }}>
                {p.targetScope} · {p.status}
              </Text>
              <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                {p.planId} · {p.sourceId}
              </Text>
            </View>
            {p.status === "APPLIED" || p.status === "PARTIAL_FAILED" ? (
              <Button
                testID={`ptilo_org_rollback_${p.planId}`}
                variant="tonal"
                size="extraSmall"
                label="回滚"
                disabled={props.busy}
                accessibilityLabel={`回滚整理计划 ${p.planId}`}
                onPress={() => props.onRollbackPlan?.(p.planId)}
              />
            ) : null}
          </Card>
        ))
      )}
    </View>
  );
}

export function Tree__BookmarkOrganizeBodyState_build(
  props: BookmarkOrganizeSheetProps,
) {
  const theme = useVenireExpressiveTheme();

  return (
    <View style={{ padding: 16, rowGap: 12, backgroundColor: theme().colors.surface }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: "800", color: theme().colors.onSurface }}>
            收藏整理与 Agent 工作台
          </Text>
          <Text style={{ fontSize: 11.5, color: theme().colors.onSurfaceVariant }}>
            {props.sourceId} · {props.workIds.length} 件作品
          </Text>
        </View>
        {props.onClose ? (
          <Button
            variant="text"
            size="extraSmall"
            label="关闭"
            accessibilityLabel="关闭收藏整理窗口"
            onPress={props.onClose}
          />
        ) : null}
      </View>

      {props.statusMessage ? (
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: props.statusIsError ? theme().colors.error : theme().colors.primary,
          }}
        >
          {props.statusMessage}
        </Text>
      ) : null}

      <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="收藏整理分页">
        <ButtonGroupItem
          label="本地标签"
          selected={props.activeTab === 0}
          onPress={() => props.onSelectTab?.(0)}
        />
        <ButtonGroupItem
          label="Agent 计划"
          selected={props.activeTab === 1}
          onPress={() => props.onSelectTab?.(1)}
        />
        <ButtonGroupItem
          label="审计回滚"
          selected={props.activeTab === 2}
          onPress={() => props.onSelectTab?.(2)}
        />
      </ButtonGroup>

      {props.activeTab === 0 ? (
        <Tree__BookmarkOrganizeBodyState__buildLocalTab {...props} />
      ) : props.activeTab === 1 ? (
        <Tree__BookmarkOrganizeBodyState__buildAgentTab {...props} />
      ) : (
        <Tree__BookmarkOrganizeBodyState__buildAuditTab {...props} />
      )}
    </View>
  );
}

export function Tree_showPtiloBookmarkOrganizeSheet(
  props: BookmarkOrganizeSheetProps,
) {
  return <Tree__BookmarkOrganizeBodyState_build {...props} />;
}
