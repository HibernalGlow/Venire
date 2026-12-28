// vendor/ptilo/flutter/lib/ptilo_app.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { Text, View } from "nsh";
import { Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";

export type PtiloTitleBarStyle = "native" | "custom" | "hidden";

export interface PtiloModuleDescriptor {
  readonly id: "ptilo";
  readonly displayName: "Ptilo";
  readonly summary: string;
  readonly capabilities: readonly ("illustDiscovery" | "localTagPool")[];
}

export const PTILO_MODULE_DESCRIPTOR: PtiloModuleDescriptor = {
  id: "ptilo",
  displayName: "Ptilo",
  summary: "Pixiv 与 Booru 多源浏览、本地标签池与 Bento 详情工作台",
  capabilities: ["illustDiscovery", "localTagPool"],
};

export interface PtiloWindowChromeScopeProps {
  style?: PtiloTitleBarStyle;
  topInset?: number;
  embedded?: boolean;
  children?: unknown;
}

export interface PtiloWorkspaceHostProps {
  /** Optional site-specific window key for multi-window mode. */
  siteWindowKey?: string;
  /** Whether rendered inside an embedded panel host. */
  embedded?: boolean;
  /** Optional top inset reserved for native title bar / traffic lights. */
  topInset?: number;
  /** Title bar presentation style. */
  titleBarStyle?: PtiloTitleBarStyle;
  /** Connection status label passed from backend transport layer. */
  connectionLabel?: string;
  /** Optional workspace content slot rendered inside the shell. */
  renderWorkspace?: (opts: {
    siteWindowKey?: string;
    embedded: boolean;
  }) => unknown;
  children?: unknown;
}

function PtiloWorkspaceHost(props: PtiloWorkspaceHostProps) {
  const theme = useVenireExpressiveTheme();
  const embedded = Boolean(props.embedded);
  const topInset = props.topInset ?? (embedded ? 0 : 0);

  return (
    <View
      testID={
        props.siteWindowKey
          ? `ptilo-window-workspace-${props.siteWindowKey}`
          : embedded
            ? "ptilo-embedded-workspace"
            : "ptilo-workspace"
      }
      class="w-full h-full flex-col"
      style={{
        backgroundColor: theme().colors.surface,
        paddingTop: topInset,
      }}
    >
      {props.renderWorkspace ? (
        (props.renderWorkspace({
          siteWindowKey: props.siteWindowKey,
          embedded,
        }) as any)
      ) : props.children ? (
        (props.children as any)
      ) : (
        <View class="w-full h-full items-center justify-center p-[20px]">
          <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
            <View class="p-[18px] gap-[8px]" style={{ maxWidth: 420 }}>
              <View class="flex-row items-center justify-between gap-[8px]">
                <Text
                  class="text-[16px] font-bold"
                  style={{ color: theme().colors.onSurface }}
                >
                  {PTILO_MODULE_DESCRIPTOR.displayName}
                </Text>
                <Chip
                  variant="assist"
                  label={props.connectionLabel ?? (embedded ? "嵌入面板" : "等待挂载工作台")}
                />
              </View>
              <Text
                class="text-[13px]"
                style={{ color: theme().colors.onSurfaceVariant }}
              >
                {PTILO_MODULE_DESCRIPTOR.summary}
              </Text>
            </View>
          </Card>
        </View>
      )}
    </View>
  );
}

/**
 * Primary module workspace mount (`PtiloModule.buildWorkspace`).
 */
export function Tree_PtiloModule_buildWorkspace(props: PtiloWorkspaceHostProps = {}) {
  return <PtiloWorkspaceHost {...props} embedded={false} />;
}

/**
 * Dedicated multi-window workspace mount (`PtiloModule.buildWindowWorkspace`).
 */
export function Tree_PtiloModule_buildWindowWorkspace(
  props: PtiloWorkspaceHostProps & { siteWindowKey?: string } = {},
) {
  return (
    <PtiloWorkspaceHost
      {...props}
      embedded={false}
      siteWindowKey={props.siteWindowKey ?? "default"}
    />
  );
}

/**
 * Embedded panel mount wrapped with window chrome inset scope (`PtiloModule.buildEmbeddedPanel`).
 */
export function Tree_PtiloModule_buildEmbeddedPanel(
  props: PtiloWorkspaceHostProps & PtiloWindowChromeScopeProps = {},
) {
  return (
    <PtiloWorkspaceHost
      {...props}
      embedded={true}
      titleBarStyle={props.style ?? props.titleBarStyle ?? "native"}
      topInset={props.topInset ?? 0}
    />
  );
}
