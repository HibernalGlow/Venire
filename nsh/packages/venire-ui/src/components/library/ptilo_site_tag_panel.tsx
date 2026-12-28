// vendor/ptilo/flutter/lib/features/library/ptilo_site_tag_panel.dart
import { Each, Text, TextInput, View, signal } from "nsh";
import { Badge, Button, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import {
  type PtiloAllowTagRuleItem,
  type SiteOptionItem,
  Tree__AllowlistRuleChipWrap_build,
  Tree__MuteSubListSegmentedToggle_build,
  Tree__TagModeSegmentedToggle_build,
  Tree__siteMenu,
} from "./ptilo_site_tag_panel_parts.gen";

export type SiteTagToolAction = "sync_history" | "export_json" | "import_json";

export interface PtiloSiteTagPanelProps {
  readonly sites?: readonly SiteOptionItem[];
  readonly currentSite?: string;
  readonly tags?: readonly string[];
  readonly allowRules?: readonly PtiloAllowTagRuleItem[];
  readonly initialMuted?: boolean;
  readonly muted?: boolean;
  readonly showMode?: boolean;
  readonly allowSubTab?: boolean;
  readonly allowRegexMode?: boolean;
  readonly saving?: boolean;
  readonly query?: string;
  readonly onSiteChange?: (siteId: string) => void;
  readonly onMutedChange?: (muted: boolean) => void;
  readonly onAllowSubTabChange?: (allow: boolean) => void;
  readonly onAllowRegexModeChange?: (regex: boolean) => void;
  readonly onQueryChange?: (query: string) => void;
  readonly onChangeTag?: (source: string, tag: string, enabled: boolean) => void;
  readonly onToggleAllowRule?: (rule: PtiloAllowTagRuleItem) => void;
  readonly onRemoveAllowRule?: (rule: PtiloAllowTagRuleItem) => void;
  readonly onLoadCover?: (tag: string) => void;
  readonly onOpenSyncDialog?: () => void;
  readonly onToolAction?: (source: string, action: SiteTagToolAction) => void;
  readonly onSearch?: (tag: string) => void;
}

export function Tree__PanelState__loadCover(props: {
  readonly tag: string;
  readonly loading?: boolean;
  readonly onLoadCover?: (tag: string) => void;
}) {
  return (
    <Button
      testID={`tag_preview_${props.tag}`}
      variant="tonal"
      size="small"
      disabled={props.loading}
      label={props.loading ? "加载中..." : "加载封面"}
      onPress={() => props.onLoadCover?.(props.tag)}
    />
  );
}

export function Tree__PanelState__handleToolAction(props: {
  readonly source: string;
  readonly saving?: boolean;
  readonly hasTags?: boolean;
  readonly onToolAction?: (source: string, action: SiteTagToolAction) => void;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      <Button
        variant="text"
        size="small"
        disabled={props.saving || !props.hasTags}
        label="同步常用站"
        onPress={() => props.onToolAction?.(props.source, "sync_history")}
      />
      <Button
        variant="text"
        size="small"
        disabled={props.saving}
        label="导出 JSON"
        onPress={() => props.onToolAction?.(props.source, "export_json")}
      />
      <Button
        variant="text"
        size="small"
        disabled={props.saving}
        label="导入 JSON"
        onPress={() => props.onToolAction?.(props.source, "import_json")}
      />
    </View>
  );
}

export function Tree__PanelState_change(props: {
  readonly source: string;
  readonly tag: string;
  readonly enabled: boolean;
  readonly label?: string;
  readonly disabled?: boolean;
  readonly onChangeTag?: (source: string, tag: string, enabled: boolean) => void;
}) {
  return (
    <Button
      variant={props.enabled ? "filled" : "text"}
      size="small"
      disabled={props.disabled}
      label={props.label ?? (props.enabled ? "添加" : "移除")}
      onPress={() => props.onChangeTag?.(props.source, props.tag, props.enabled)}
    />
  );
}

export function Tree__PanelState__toggleAllowRule(props: {
  readonly rule: PtiloAllowTagRuleItem;
  readonly disabled?: boolean;
  readonly onToggleAllowRule?: (rule: PtiloAllowTagRuleItem) => void;
}) {
  return (
    <Button
      variant="text"
      size="small"
      disabled={props.disabled}
      label={props.rule.enabled ? "停用规则" : "启用规则"}
      onPress={() => props.onToggleAllowRule?.(props.rule)}
    />
  );
}

export function Tree__PanelState__removeAllowRule(props: {
  readonly rule: PtiloAllowTagRuleItem;
  readonly disabled?: boolean;
  readonly onRemoveAllowRule?: (rule: PtiloAllowTagRuleItem) => void;
}) {
  return (
    <Button
      variant="text"
      size="small"
      disabled={props.disabled}
      label="删除规则"
      onPress={() => props.onRemoveAllowRule?.(props.rule)}
    />
  );
}

export function Tree__PanelState__buildToolbarActions(props: {
  readonly source: string;
  readonly tagsCount: number;
  readonly sitesCount: number;
  readonly saving?: boolean;
  readonly onOpenSyncDialog?: () => void;
  readonly onToolAction?: (source: string, action: SiteTagToolAction) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const canSync = props.tagsCount > 0 && !props.saving && props.sitesCount >= 2;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
      <IconButton
        testID="site_tag_sync"
        accessibilityLabel="跨站标签同步"
        variant="filledTonal"
        disabled={!canSync}
        onPress={props.onOpenSyncDialog}
      >
        <VenireGlyph name="sync" size={18} color={c().onSecondaryContainer} />
      </IconButton>
      <Tree__PanelState__handleToolAction
        source={props.source}
        saving={props.saving}
        hasTags={props.tagsCount > 0}
        onToolAction={props.onToolAction}
      />
    </View>
  );
}

export function Tree__PanelState__buildSearchField(props: {
  readonly source: string;
  readonly query: string;
  readonly muted?: boolean;
  readonly inAllowlistMode?: boolean;
  readonly allowRegexMode?: boolean;
  readonly saving?: boolean;
  readonly onQueryChange?: (value: string) => void;
  readonly onToggleRegex?: () => void;
  readonly onSubmit?: (tag: string) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const trimmed = props.query.trim();
  const canAdd = trimmed.length > 0 && !props.saving;
  const placeholder = props.inAllowlistMode
    ? props.allowRegexMode
      ? "输入正则白名单规则后添加..."
      : "输入白名单标签后放行..."
    : props.muted
    ? "输入标签名后添加屏蔽..."
    : "输入标签名后添加收藏...";

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 14,
        backgroundColor: c().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: c().outlineVariant,
      }}
    >
      <VenireGlyph name="search" size={16} color={c().onSurfaceVariant} />
      <TextInput
        testID={
          props.inAllowlistMode
            ? "ptilo_allow_tag_input"
            : props.muted
            ? "ptilo_mute_tag_input"
            : "ptilo_favorite_tag_input"
        }
        value={props.query}
        placeholder={placeholder}
        editable={!props.saving}
        onChangeText={(value: string) => props.onQueryChange?.(value)}
        style={{ flex: 1, fontSize: 13, color: c().onSurface }}
      />
      {props.query.length > 0 ? (
        <IconButton
          accessibilityLabel="清空输入"
          variant="standard"
          disabled={props.saving}
          onPress={() => props.onQueryChange?.("")}
        >
          <VenireGlyph name="close" size={15} color={c().onSurfaceVariant} />
        </IconButton>
      ) : null}
      {props.inAllowlistMode ? (
        <Button
          testID="ptilo_allow_tag_regex_toggle"
          variant={props.allowRegexMode ? "tonal" : "outlined"}
          size="small"
          disabled={props.saving}
          label=".*"
          onPress={props.onToggleRegex}
        />
      ) : null}
      <Button
        testID={
          props.inAllowlistMode
            ? "ptilo_allow_tag_add_btn"
            : props.muted
            ? "ptilo_mute_tag_add_btn"
            : "ptilo_favorite_tag_add_btn"
        }
        variant={canAdd ? "filled" : "text"}
        size="small"
        disabled={!canAdd}
        label="添加"
        onPress={() => {
          if (canAdd) props.onSubmit?.(trimmed);
        }}
      />
    </View>
  );
}

export function Tree__PanelState__buildEmptyState(props: {
  readonly query: string;
  readonly muted?: boolean;
  readonly inAllowlistMode?: boolean;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const trimmed = props.query.trim();
  const hint = trimmed.length > 0
    ? `点击右侧「添加」即可直接录入「${trimmed}」`
    : props.inAllowlistMode
    ? "白名单规则优先于标签黑名单放行（作品/作者屏蔽仍生效）"
    : props.muted
    ? "在上方输入标签名即可添加屏蔽"
    : "在上方输入标签名即可添加收藏";

  return (
    <Card variant="outlined" radius={14} containerColor="surfaceContainerHigh">
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 12,
          paddingHorizontal: 16,
          paddingVertical: 18,
        }}
      >
        <VenireGlyph
          name={trimmed.length > 0 ? "search" : props.muted ? "block" : "tag"}
          size={18}
          color={c().onSurfaceVariant}
        />
        <View style={{ flex: 1, rowGap: 2 }}>
          <Text style={{ fontSize: 13.5, fontWeight: "600", color: c().onSurface }}>
            暂无标签记录
          </Text>
          <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
            {hint}
          </Text>
        </View>
      </View>
    </Card>
  );
}

export function Tree__PanelState_build(props: PtiloSiteTagPanelProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const localSite = signal<string>(props.currentSite ?? "pixiv");
  const localMuted = signal<boolean>(props.muted ?? props.initialMuted ?? false);
  const localAllowSub = signal<boolean>(props.allowSubTab ?? false);
  const localRegex = signal<boolean>(props.allowRegexMode ?? false);
  const localQuery = signal<string>(props.query ?? "");

  const sites = () =>
    props.sites && props.sites.length > 0
      ? props.sites
      : [{ id: "pixiv", label: "Pixiv" }];
  const source = () => props.currentSite ?? localSite();
  const muted = () => props.muted ?? localMuted();
  const allowSub = () => props.allowSubTab ?? localAllowSub();
  const allowRegex = () => props.allowRegexMode ?? localRegex();
  const query = () => props.query ?? localQuery();
  const inAllow = () => muted() && allowSub();

  const tags = () => props.tags ?? [];
  const allowRules = () => props.allowRules ?? [];
  const needle = () => query().trim().toLowerCase();
  const visibleTags = () =>
    tags().filter((tag) => tag.toLowerCase().includes(needle()));
  const visibleAllow = () =>
    allowRules().filter((rule) =>
      rule.tagName.toLowerCase().includes(needle()),
    );
  const activeCount = () => (inAllow() ? allowRules().length : tags().length);
  const visibleCount = () =>
    inAllow() ? visibleAllow().length : visibleTags().length;

  return (
    <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
      <View testID="ptilo-site-tag-panel" style={{ padding: 14, rowGap: 10 }}>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <Tree__siteMenu
            sites={sites()}
            current={source()}
            disabled={props.saving}
            onChange={(next) => {
              localSite.set(next);
              localQuery.set("");
              props.onSiteChange?.(next);
            }}
          />
          {props.showMode ? (
            <Tree__TagModeSegmentedToggle_build
              muted={muted()}
              enabled={!props.saving}
              onChanged={(next) => {
                localMuted.set(next);
                localQuery.set("");
                props.onMutedChange?.(next);
              }}
            />
          ) : null}
          {activeCount() > 0 ? (
            <Badge
              inline
              label={
                needle().length === 0
                  ? `${activeCount()}`
                  : `${visibleCount()}/${activeCount()}`
              }
              containerColor="surfaceContainerHigh"
              contentColor="onSurfaceVariant"
            />
          ) : null}
          <Tree__PanelState__buildToolbarActions
            source={source()}
            tagsCount={tags().length}
            sitesCount={sites().length}
            saving={props.saving}
            onOpenSyncDialog={props.onOpenSyncDialog}
            onToolAction={props.onToolAction}
          />
        </View>

        {muted() ? (
          <Tree__MuteSubListSegmentedToggle_build
            allowSelected={allowSub()}
            blockCount={tags().length}
            allowCount={allowRules().length}
            enabled={!props.saving}
            onChanged={(next) => {
              localAllowSub.set(next);
              localQuery.set("");
              props.onAllowSubTabChange?.(next);
            }}
          />
        ) : null}

        <Tree__PanelState__buildSearchField
          source={source()}
          query={query()}
          muted={muted()}
          inAllowlistMode={inAllow()}
          allowRegexMode={allowRegex()}
          saving={props.saving}
          onQueryChange={(val) => {
            localQuery.set(val);
            props.onQueryChange?.(val);
          }}
          onToggleRegex={() => {
            const next = !allowRegex();
            localRegex.set(next);
            props.onAllowRegexModeChange?.(next);
          }}
          onSubmit={(tag) => {
            props.onChangeTag?.(source(), tag, true);
            localQuery.set("");
          }}
        />

        {inAllow() ? (
          visibleAllow().length === 0 ? (
            <Tree__PanelState__buildEmptyState
              query={query()}
              muted={muted()}
              inAllowlistMode
            />
          ) : (
            <Tree__AllowlistRuleChipWrap_build
              rules={visibleAllow()}
              saving={props.saving}
              onToggle={props.onToggleAllowRule}
              onRemove={props.onRemoveAllowRule}
            />
          )
        ) : visibleTags().length === 0 ? (
          <Tree__PanelState__buildEmptyState query={query()} muted={muted()} />
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Each of={visibleTags()} key={(tag) => `site-tag-${source()}-${tag}`}>
              {(tag) => (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 10,
                    backgroundColor: c().surfaceContainerHigh,
                    borderWidth: 1,
                    borderColor: c().outlineVariant,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: "500",
                      color: c().onSurface,
                    }}
                  >
                    {tag()}
                  </Text>
                  {!muted() && props.onSearch ? (
                    <IconButton
                      accessibilityLabel={`搜索标签 ${tag()}`}
                      variant="standard"
                      onPress={() => props.onSearch?.(tag())}
                    >
                      <VenireGlyph
                        name="search"
                        size={13}
                        color={c().onSurfaceVariant}
                      />
                    </IconButton>
                  ) : null}
                  <IconButton
                    accessibilityLabel={`移除标签 ${tag()}`}
                    variant="standard"
                    disabled={props.saving}
                    onPress={() => props.onChangeTag?.(source(), tag(), false)}
                  >
                    <VenireGlyph
                      name="close"
                      size={13}
                      color={c().onSurfaceVariant}
                    />
                  </IconButton>
                </View>
              )}
            </Each>
          </View>
        )}
      </View>
    </Card>
  );
}
