/**
 * Helper sub-views extracted from `PtiloDiscoverPage.tsx` to keep the main page <= 430 lines.
 * Covers header bar, edit-mode banner, error retry banner, Bento skeleton, and empty state.
 */

import { Text, View, type JSX } from "nsh";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { Button, Card, Chip } from "nsh-m3";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "../../packages/venire-ui/src/components/expressive";
import {
  DiscoverActionCluster,
  DiscoverIcon,
  DiscoverShapeBadge,
  useDiscoverSemanticPalette,
} from "./ptilo_discover_page_shared";
import type { PtiloTopBarZoneConfig } from "../../packages/site-shell/src/shell/ptilo_top_bar_config";
import {
  TopBarConfiguredActions,
  type TopBarConfiguredActionSpec,
} from "../src/topBarZoneAdapter";
import {
  SiteChrome,
  SiteTitleWorkspaceAnchor,
  createSiteTopBarSyncActionSpec,
} from "../src/MobileSiteChrome";

export interface DiscoverHeaderBarProps {
  readonly compact: boolean;
  readonly zoneConfig?: () => PtiloTopBarZoneConfig | null | undefined;
  readonly topBarBubble?: () => JSX.Element | null;
  readonly isEditing: () => boolean;
  readonly isRefreshing: () => boolean;
  readonly moreMenuOpen: () => boolean;
  readonly onMoreOpenChange: (open: boolean) => void;
  readonly onOpenMore?: () => void;
  readonly onToggleEdit: () => void;
  readonly onOpenRanking: () => void;
  readonly onOpenLatest: () => void;
  readonly onOpenShaft: () => void;
  readonly onOpenSearch?: () => void;
  readonly onRefresh: () => void;
  readonly onOpenSettings?: () => void;
  readonly onOpenTopBarCustomizer?: () => void;
}

export function DiscoverHeaderBar(props: DiscoverHeaderBarProps) {
  const p = useDiscoverSemanticPalette();
  const chrome = SiteChrome();

  const renderCompactBrandTopBarActions = () => {
    const actions: TopBarConfiguredActionSpec[] = [];
    if (props.topBarBubble) {
      actions.push({
        id: "bubble",
        label: "工作区气泡",
        defaultPlacement: "visible",
        renderIcon: () => null,
        renderSlot: () => props.topBarBubble?.() ?? null,
      });
    }
    const syncAct = chrome?.syncAction();
    if (syncAct) {
      actions.push(createSiteTopBarSyncActionSpec(syncAct, { iconSize: 16 }));
    }
    actions.push({
      id: "settings",
      testID: "discover-top-settings-btn",
      label: tr("discover.open_settings_a11y"),
      defaultPlacement: "visible",
      onPress: props.onOpenSettings,
      renderIcon: () => <DiscoverIcon name="settings" size={16} />,
    });
    if (props.onOpenSearch) {
      actions.push({
        id: "search",
        label: tr("common.search"),
        defaultPlacement: "hidden",
        onPress: props.onOpenSearch,
        renderIcon: () => <DiscoverIcon name="search" size={16} />,
      });
    }
    actions.push({
      id: "refresh",
      label: tr("discover.refresh_content_a11y"),
      loading: props.isRefreshing(),
      defaultPlacement: "hidden",
      onPress: props.onRefresh,
      renderIcon: () => <DiscoverIcon name="refresh" size={16} />,
    });
    return (
      <TopBarConfiguredActions
        testID="discover-compact-action-group"
        zoneConfig={props.zoneConfig}
        ruleSource="topBarActions"
        size={() => 32}
        spacing={2}
        showCustomizeInOverflow={false}
        actions={actions}
      />
    );
  };

  if (props.compact) {
    return (
      <View
        class="flex-col"
        style={{ gap: 10 }}
        accessibilityLabel={tr("discover.header_label")}
      >
        <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
          <SiteTitleWorkspaceAnchor
            class="flex-row items-center"
            style={{ gap: 10, flex: 1, minWidth: 0 }}
          >
            <View
              class="flex-row items-center"
              style={{ gap: 10, flex: 1, minWidth: 0 }}
              accessibilityLabel={tr("discover.home_label")}
            >
              <View style={{ flexShrink: 0 }}>
                <DiscoverShapeBadge
                  size={32}
                  shape="cookie4Sided"
                  containerColor="tertiary"
                  contentColor="onTertiary"
                  glyph="apps"
                />
              </View>
              <View class="flex-col" style={{ minWidth: 0, flexShrink: 1 }}>
                <Text style={{ fontSize: 23, fontWeight: "900", color: p().onSurface }}>
                  {tr("ptilo.tab_discover")}
                </Text>

              </View>
            </View>
          </SiteTitleWorkspaceAnchor>
          <View class="flex-row items-center" style={{ gap: 6, flexShrink: 0 }}>
            {renderCompactBrandTopBarActions()}
          </View>
        </View>
        <View class="flex-row justify-end">
          <DiscoverActionCluster
            compact={true}
            isEditing={props.isEditing}
            isRefreshing={props.isRefreshing}
            moreOpen={props.moreMenuOpen}
            onMoreOpenChange={props.onMoreOpenChange}
            onOpenMore={props.onOpenMore}
            onToggleEdit={props.onToggleEdit}
            onOpenRanking={props.onOpenRanking}
            onOpenLatest={props.onOpenLatest}
            onOpenShaft={props.onOpenShaft}
            onSearch={props.onOpenSearch}
            onRefresh={props.onRefresh}
            onSettings={props.onOpenSettings}
            onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
          />
        </View>
      </View>
    );
  }

  return (
    <View
      class="flex-row items-center justify-between"
      style={{ gap: 12 }}
      accessibilityLabel={tr("discover.header_label")}
    >
      <View
        class="flex-row items-center"
        style={{ gap: 10, minWidth: 0, flexShrink: 1 }}
        accessibilityLabel={tr("discover.home_label")}
      >
        <View style={{ flexShrink: 0 }}>
          <DiscoverShapeBadge
            size={32}
            shape="cookie4Sided"
            containerColor="tertiary"
            contentColor="onTertiary"
            glyph="apps"
          />
        </View>
        <View class="flex-col" style={{ minWidth: 0, flexShrink: 1 }}>
          <Text style={{ fontSize: 24, fontWeight: "900", color: p().onSurface }}>
            {tr("ptilo.tab_discover")}
          </Text>

        </View>
      </View>
      <View style={{ flexShrink: 0 }}>
        <DiscoverActionCluster
          compact={false}
          isEditing={props.isEditing}
          isRefreshing={props.isRefreshing}
          moreOpen={props.moreMenuOpen}
          onMoreOpenChange={props.onMoreOpenChange}
          onOpenMore={props.onOpenMore}
          onToggleEdit={props.onToggleEdit}
          onOpenRanking={props.onOpenRanking}
          onOpenLatest={props.onOpenLatest}
          onOpenShaft={props.onOpenShaft}
          onSearch={props.onOpenSearch}
          onRefresh={props.onRefresh}
          onSettings={props.onOpenSettings}
          onOpenTopBarCustomizer={props.onOpenTopBarCustomizer}
        />
      </View>
    </View>
  );
}

export function DiscoverEditBanner(props: { readonly onDone: () => void }) {
  const p = useDiscoverSemanticPalette();
  return (
    <View
      testID="discover-edit-banner"
      accessibilityLabel={tr("discover.edit_banner_a11y")}
      accessibilityState={{ selected: true }}
    >
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.large}
        fillColor={p().secondaryContainer}
        borderColor={p().outlineHairline}
        borderWidth={1}
        class="flex-row items-center justify-between"
        style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 10 }}
      >
        <Text
          class="flex-1"
          style={{ fontSize: 12, fontWeight: "700", color: p().onSecondaryContainer, minWidth: 0 }}
        >
          {tr("discover.edit_banner_text")}
        </Text>
        <View style={{ flexShrink: 0 }}>
          <Chip
            variant="assist"
            accessibilityLabel={tr("discover.edit_done_a11y")}
            accessibilityState={{ selected: true }}
            label={tr("common.done")}
            onPress={props.onDone}
          />
        </View>
      </VenireSuperellipseSurface>
    </View>
  );
}

export function DiscoverErrorBanner(props: {
  readonly message: string;
  readonly isLoading: boolean;
  readonly canRefresh: boolean;
  readonly onRefresh: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  return (
    <View
      testID="discover-error-banner"
      accessibilityLabel={tr("discover.error_banner_a11y", { message: props.message })}
      accessibilityState={{ busy: props.isLoading }}
    >
      <Card
        variant="outlined"
        shape="large"
        containerColor="surfaceContainer"
      >
        <View
          class="flex-row items-center justify-between"
          style={{
            paddingHorizontal: 14,
            paddingVertical: 10,
            gap: 10,
            borderColor: p().error,
            borderWidth: 1,
            borderRadius: VENIRE_SHAPE_TOKENS.large,
          }}
        >
          <View class="flex-1 flex-col" style={{ gap: 2, minWidth: 0 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "800", color: p().error }}>
              {tr("discover.error_title")}
            </Text>
            <Text style={{ fontSize: 12, fontWeight: "600", color: p().onSurface }}>
              {`${props.message}`}
            </Text>
          </View>
          {props.canRefresh ? (
            <Button
              variant="tonal"
              size="extraSmall"
              disabled={props.isLoading}
              accessibilityLabel={
                props.isLoading ? tr("discover.retrying_a11y") : tr("discover.retry_a11y")
              }
              accessibilityState={{
                busy: props.isLoading,
                disabled: props.isLoading,
              }}
              testID="discover-retry" label={props.isLoading ? tr("discover.retrying") : tr("common.retry")}
              onPress={props.onRefresh}
            />
          ) : null}
        </View>
      </Card>
    </View>
  );
}

export function DiscoverBentoSkeleton(props: { readonly compact: boolean }) {
  const p = useDiscoverSemanticPalette();
  return (
    <View
      testID="discover-bento-skeleton"
      class="flex-col"
      style={{ gap: 12 }}
      accessibilityLabel={tr("discover.loading_a11y")}
      accessibilityState={{ busy: true }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: "600",
          color: p().onSurfaceVariant,
        }}
      >
        {tr("discover.loading_hint")}
      </Text>
      <View class="flex-row" style={{ gap: 12 }}>
        <VenireSuperellipseSurface
          radius={VENIRE_SHAPE_TOKENS.extraLarge}
          fillColor={p().surfaceHigh}
          borderColor={p().outlineHairline}
          borderWidth={1}
          style={{ flex: 6, height: props.compact ? 180 : 280 }}
        />
        <VenireSuperellipseSurface
          radius={VENIRE_SHAPE_TOKENS.extraLarge}
          fillColor={p().surfaceContainer}
          borderColor={p().outlineHairline}
          borderWidth={1}
          style={{ flex: 4, height: props.compact ? 180 : 280 }}
        />
      </View>
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.large}
        fillColor={p().surfaceContainer}
        borderColor={p().outlineHairline}
        borderWidth={1}
        style={{ height: props.compact ? 110 : 140 }}
      />
    </View>
  );
}

export function DiscoverEmptyState(props: {
  readonly isLoading: boolean;
  readonly canRefresh: boolean;
  readonly onRefresh: () => void;
  readonly onOpenSearch?: () => void;
}) {
  const p = useDiscoverSemanticPalette();
  return (
    <View
      testID="discover-empty-state"
      accessibilityLabel={tr("discover.empty_a11y")}
    >
      <Card
        variant="filled"
        shape="extraLarge"
        containerColor="surfaceContainer"
      >
        <View
          class="flex-col items-center justify-center"
          style={{
            paddingVertical: 40,
            paddingHorizontal: 24,
            gap: 12,
            borderColor: p().outlineHairline,
            borderWidth: 1,
            borderRadius: VENIRE_SHAPE_TOKENS.extraLarge,
          }}
        >
          <DiscoverShapeBadge
            size={40}
            shape="cookie6Sided"
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
            glyph="compass"
          />
          <Text style={{ fontSize: 15, fontWeight: "800", color: p().onSurface }}>
            {tr("discover.empty_title")}
          </Text>
          <Text style={{ fontSize: 12, color: p().onSurfaceVariant }}>
            {props.canRefresh
              ? tr("discover.empty_body_refresh")
              : tr("discover.empty_body_static")}
          </Text>
          <View class="flex-row items-center" style={{ gap: 8 }}>
            {props.canRefresh ? (
              <Button
                variant="tonal"
                size="small"
                disabled={props.isLoading}
                accessibilityLabel={tr("discover.refresh_content_a11y")}
                accessibilityState={{
                  busy: props.isLoading,
                  disabled: props.isLoading,
                }}
                testID="discover-empty-refresh" label={tr("discover.refresh_discover")}
                onPress={props.onRefresh}
              />
            ) : null}
            {props.onOpenSearch ? (
              <Button
                variant="outlined"
                size="small"
                accessibilityLabel={tr("discover.go_search_a11y")}
                accessibilityState={{ disabled: !props.onOpenSearch }}
                testID="discover-empty-search" label={tr("recommend.go_search")}
                onPress={() => props.onOpenSearch?.()}
              />
            ) : null}
          </View>
        </View>
      </Card>
    </View>
  );
}
