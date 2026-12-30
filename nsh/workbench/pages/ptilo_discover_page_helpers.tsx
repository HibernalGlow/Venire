/**
 * Helper sub-views extracted from `PtiloDiscoverPage.tsx` to keep the main page <= 430 lines.
 * Covers header bar, edit-mode banner, error retry banner, Bento skeleton, and empty state.
 */

import { Text, View } from "nsh";
import { Button, Card, Chip, IconButton } from "nsh-m3";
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

export interface DiscoverHeaderBarProps {
  readonly compact: boolean;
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
}

export function DiscoverHeaderBar(props: DiscoverHeaderBarProps) {
  const p = useDiscoverSemanticPalette();

  if (props.compact) {
    return (
      <View
        class="flex-col"
        style={{ gap: 10 }}
        accessibilityLabel="发现页顶部栏"
      >
        <View class="flex-row items-center justify-between" style={{ gap: 8 }}>
          <View
            class="flex-row items-center"
            style={{ gap: 10, flex: 1, minWidth: 0 }}
            accessibilityLabel="Ptilo 发现主页"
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
                发现
              </Text>
              <Text style={{ fontSize: 11, fontWeight: "600", color: p().onSurfaceVariant }}>
                热榜、新作与精选特辑
              </Text>
            </View>
          </View>
          <View class="flex-row items-center" style={{ gap: 8, flexShrink: 0 }}>
            <View
              class="rounded-full items-center justify-center"
              accessibilityLabel="当前 Ptilo 账户标识"
              style={{
                width: 34,
                height: 34,
                flexShrink: 0,
                backgroundColor: p().primaryContainer,
                borderColor: p().outlineHairline,
                borderWidth: 1,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "900", color: p().onPrimaryContainer }}>
                P
              </Text>
            </View>
            <IconButton
              accessibilityLabel="打开发现设置"
              accessibilityState={{ disabled: !props.onOpenSettings }}
              variant="tonal"
              size="extraSmall"
              onPress={props.onOpenSettings}
            >
              <DiscoverIcon name="settings" size={16} />
            </IconButton>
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
          />
        </View>
      </View>
    );
  }

  return (
    <View
      class="flex-row items-center justify-between"
      style={{ gap: 12 }}
      accessibilityLabel="发现页顶部栏"
    >
      <View
        class="flex-row items-center"
        style={{ gap: 10, minWidth: 0, flexShrink: 1 }}
        accessibilityLabel="Ptilo 发现主页"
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
            发现
          </Text>
          <Text style={{ fontSize: 11.5, fontWeight: "600", color: p().onSurfaceVariant }}>
            推荐作品、实时热榜与精选专题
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
      accessibilityLabel="编辑模式已开启，可自定义小组件顺序、跨度与异形容器"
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
          编辑模式已开启：可自定义小组件顺序、跨度与异形容器
        </Text>
        <View style={{ flexShrink: 0 }}>
          <Chip
            variant="assist"
            accessibilityLabel="完成小组件布局编辑"
            accessibilityState={{ selected: true }}
            label="完成"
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
      accessibilityLabel={`发现内容加载失败：${props.message}`}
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
              发现内容加载失败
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
                props.isLoading ? "正在重试加载发现内容" : "重试加载发现内容"
              }
              accessibilityState={{
                busy: props.isLoading,
                disabled: props.isLoading,
              }}
              label={props.isLoading ? "重试中…" : "重试"}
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
      accessibilityLabel="正在加载发现内容，请稍候"
      accessibilityState={{ busy: true }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: "600",
          color: p().onSurfaceVariant,
        }}
      >
        正在加载推荐、热榜与精选特辑…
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
      accessibilityLabel="暂无发现内容，可刷新重新获取或前往搜索探索"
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
            暂无发现内容
          </Text>
          <Text style={{ fontSize: 12, color: p().onSurfaceVariant }}>
            {props.canRefresh
              ? "点击刷新重新获取推荐、热榜与特辑，或前往搜索探索"
              : "当前暂无可展示的推荐、热榜与特辑，请稍后再试"}
          </Text>
          <View class="flex-row items-center" style={{ gap: 8 }}>
            {props.canRefresh ? (
              <Button
                variant="tonal"
                size="small"
                disabled={props.isLoading}
                accessibilityLabel="刷新发现内容"
                accessibilityState={{
                  busy: props.isLoading,
                  disabled: props.isLoading,
                }}
                label="刷新发现"
                onPress={props.onRefresh}
              />
            ) : null}
            {props.onOpenSearch ? (
              <Button
                variant="outlined"
                size="small"
                accessibilityLabel="前往搜索探索内容"
                accessibilityState={{ disabled: !props.onOpenSearch }}
                label="前往搜索"
                onPress={() => props.onOpenSearch?.()}
              />
            ) : null}
          </View>
        </View>
      </Card>
    </View>
  );
}
