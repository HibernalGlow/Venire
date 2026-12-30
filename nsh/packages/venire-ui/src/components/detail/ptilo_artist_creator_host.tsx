// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_creator_host.dart

import { Show, Text, View, type Child } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";

export interface HostedCreatorPageProps {
  readonly locale?: string;
  readonly children?: Child;
}

export function HostedCreatorPage(props: HostedCreatorPageProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      accessibilityLabel="创作者页面容器"
      style={() => ({
        flex: 1,
        minWidth: 0,
        flexShrink: 1,
        backgroundColor: theme().scheme.surface,
      })}
    >
      <Show
        when={() => props.children !== undefined && props.children !== null}
        fallback={
          <View
            style={() => ({
              flex: 1,
              minWidth: 0,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 16,
              paddingVertical: 24,
              backgroundColor: theme().scheme.surface,
            })}
          >
            <Text
              style={() => ({
                fontSize: 13,
                color: theme().scheme.onSurfaceVariant,
                flexShrink: 1,
              })}
            >
              暂无创作者页面内容
            </Text>
          </View>
        }
      >
        {props.children}
      </Show>
    </View>
  );
}

export function Tree__wrapHostedCreatorPage(props: HostedCreatorPageProps) {
  return <HostedCreatorPage {...props} />;
}
