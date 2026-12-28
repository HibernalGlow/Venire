// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_site_home.dart
import { Scroll, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSiteHomeProps {
  readonly siteTitle?: string;
  readonly activeTabLabel?: string;
  readonly itemCount?: number;
  readonly loading?: boolean;
  readonly bodySlot?: VNode;
  readonly onRefresh?: () => void;
  readonly onOpenSettings?: () => void;
}

export function Tree_PtiloSiteHomeState__buildHome(
  props: PtiloSiteHomeProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  if (props.bodySlot) {
    return props.bodySlot;
  }

  return (
    <Card
      testID="ptilo_site_home_empty"
      variant="outlined"
      shape="large"
      containerColor="surfaceContainerLow"
      accessibilityLabel={`${props.siteTitle ?? "站点主页"}暂无内容`}
      style={{ padding: 20, alignItems: "center", rowGap: 8 }}
    >
      <Text style={{ fontSize: 13.5, fontWeight: "700", color: scheme().onSurface }}>
        {props.siteTitle ?? "站点主页"}
      </Text>
      <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
        {props.loading ? "正在加载站点内容…" : "当前标签暂无内容，点击刷新获取最新作品。"}
      </Text>
      {props.onRefresh ? (
        <Button
          variant="tonal"
          size="extraSmall"
          label="刷新"
          accessibilityLabel="刷新站点主页"
          disabled={props.loading}
          onPress={props.onRefresh}
        />
      ) : null}
    </Card>
  );
}

export function Tree_PtiloSiteHomeState_build(
  props: PtiloSiteHomeProps = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;

  return (
    <Scroll style={{ flex: 1, width: "100%", backgroundColor: scheme().surface }}>
      <View testID="ptilo_site_home" style={{ padding: 14, rowGap: 12, paddingBottom: 24 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
              {props.siteTitle ?? "站点主页"}
            </Text>
            {props.activeTabLabel ? (
              <Badge inline label={props.activeTabLabel} accessibilityLabel={`当前标签 ${props.activeTabLabel}`} containerColor="secondaryContainer" contentColor="onSecondaryContainer" />
            ) : null}
            {props.itemCount !== undefined ? (
              <Badge inline label={`${props.itemCount}`} accessibilityLabel={`共 ${props.itemCount} 项`} containerColor="surfaceContainerHigh" contentColor="onSurfaceVariant" />
            ) : null}
          </View>
          <View style={{ flexDirection: "row", columnGap: 6 }}>
            {props.onRefresh ? (
              <Button variant="tonal" size="extraSmall" label="刷新" accessibilityLabel="刷新站点主页" disabled={props.loading} onPress={props.onRefresh} />
            ) : null}
            {props.onOpenSettings ? (
              <Button variant="text" size="extraSmall" label="设置" accessibilityLabel="打开站点设置" onPress={props.onOpenSettings} />
            ) : null}
          </View>
        </View>
        <Tree_PtiloSiteHomeState__buildHome {...props} />
      </View>
    </Scroll>
  );
}
