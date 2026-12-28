// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_creator_host.dart

import { View, type Child } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";

export interface HostedCreatorPageProps {
  readonly locale?: string;
  readonly children?: Child;
}

export function HostedCreatorPage(props: HostedCreatorPageProps) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={() => ({
        flex: 1,
        backgroundColor: theme().scheme.surface,
      })}
    >
      {props.children}
    </View>
  );
}

export function Tree__wrapHostedCreatorPage(props: HostedCreatorPageProps) {
  return <HostedCreatorPage {...props} />;
}
