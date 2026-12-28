// vendor/ptilo/flutter/lib/workspace/ptilo_workspace_surfaces.dart
import { Each, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export interface PtiloRetainedSurfaceItem {
  readonly id: string;
  readonly active?: boolean;
  readonly content?: JSX.Element;
}

export interface PtiloWorkspaceMainTabsProps {
  readonly tabs?: readonly PtiloRetainedSurfaceItem[];
  readonly testID?: string;
}

export function Tree__PtiloWorkspaceSurfaces__buildMainTabs(
  props: PtiloWorkspaceMainTabsProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const tabs = () => props.tabs ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo-workspace-main-tabs"}
      style={{ flex: 1, backgroundColor: c().surface }}
    >
      <Each of={tabs()} key={(tab) => `tab-${tab.id}`}>
        {(tab) =>
          tab().active !== false ? (
            <View
              testID={`ptilo-main-tab-${tab().id}`}
              style={{ flex: 1 }}
            >
              {tab().content ?? null}
            </View>
          ) : null
        }
      </Each>
    </View>
  );
}

export interface PtiloRecommendSurfaceProps {
  readonly surfaces?: readonly PtiloRetainedSurfaceItem[];
  readonly testID?: string;
}

export function Tree__PtiloWorkspaceSurfaces__buildRecommendSurface(
  props: PtiloRecommendSurfaceProps,
) {
  const surfaces = () => props.surfaces ?? [];
  return (
    <View
      testID={props.testID ?? "ptilo-recommend-surface"}
      style={{ flex: 1 }}
    >
      <Each of={surfaces()} key={(s) => `rec-${s.id}`}>
        {(s) =>
          s().active !== false ? (
            <View
              testID={`ptilo-rec-surface-${s().id}`}
              style={{ flex: 1 }}
            >
              {s().content ?? null}
            </View>
          ) : null
        }
      </Each>
    </View>
  );
}

export interface PtiloRetainedSurfacesProps {
  readonly surfaces?: readonly PtiloRetainedSurfaceItem[];
  readonly detailHost?: JSX.Element;
  readonly testID?: string;
}

export function Tree__PtiloWorkspaceSurfaces__buildRetainedSurfaces(
  props: PtiloRetainedSurfacesProps,
) {
  const surfaces = () => props.surfaces ?? [];
  return (
    <View
      testID={props.testID ?? "ptilo-retained-surfaces"}
      style={{ flex: 1, flexDirection: "row" }}
    >
      <View style={{ flex: 1 }}>
        <Each of={surfaces()} key={(s) => `retained-${s.id}`}>
          {(s) =>
            s().active !== false ? (
              <View
                testID={`ptilo-retained-${s().id}`}
                style={{ flex: 1 }}
              >
                {s().content ?? null}
              </View>
            ) : null
          }
        </Each>
      </View>
      {props.detailHost ? props.detailHost : null}
    </View>
  );
}

export interface PtiloTabDetailHostProps {
  readonly tabs?: readonly PtiloRetainedSurfaceItem[];
  readonly testID?: string;
}

export function Tree__PtiloWorkspaceSurfaces__buildRetainedSurfaces_buildTabDetailHost(
  props: PtiloTabDetailHostProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const tabs = () => props.tabs ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo-tab-detail-host"}
      style={{
        flex: 1,
        backgroundColor: c().surfaceContainerLow,
      }}
    >
      <Each of={tabs()} key={(t) => `detail-${t.id}`}>
        {(t) =>
          t().active !== false ? (
            <View
              testID={`ptilo-detail-tab-${t().id}`}
              style={{ flex: 1 }}
            >
              {t().content ?? null}
            </View>
          ) : null
        }
      </Each>
    </View>
  );
}

export interface PtiloFollowingSurfaceProps {
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export function Tree__PtiloWorkspaceSurfaces__buildFollowingSurface(
  props: PtiloFollowingSurfaceProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View
      testID={props.testID ?? "ptilo-following-surface"}
      style={{ flex: 1, backgroundColor: c().surface }}
    >
      {props.children}
    </View>
  );
}
