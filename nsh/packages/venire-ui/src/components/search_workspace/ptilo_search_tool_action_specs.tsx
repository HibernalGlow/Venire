/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_tool_action_specs.dart`.
 *
 * Customizable top-bar tool action specs for the search page (web browser,
 * creators directory, local pools, source visibility, tag workspace, subscriptions).
 */

import { Each, View, type JSX } from "nsh";
import { Button } from "nsh-m3";

export interface PtiloSearchToolActionSpec {
  readonly id:
    | "webMediaBrowser"
    | "artists"
    | "localPools"
    | "sourceVisibility"
    | "tagWorkspace"
    | "subscriptions";
  readonly testID: string;
  readonly label: string;
  readonly defaultPlacement: "visible" | "overflow";
  readonly onPressed: () => void;
}

export interface PtiloSearchToolActionSpecsProps {
  readonly activeSourceId?: string;
  readonly canOpenPawchiveCatalog?: boolean;
  readonly browserLabel?: string;
  readonly creatorsLabel?: string;
  readonly onOpenBrowser?: () => void;
  readonly onOpenCreators?: () => void;
  readonly onOpenLocalPools?: () => void;
  readonly onOpenVisibilitySettings?: () => void;
  readonly onOpenTagWorkspace?: () => void;
  readonly onOpenSubscriptions?: () => void;
}

/** Builds the list of customizable search tool action specifications. */
export function buildPtiloSearchToolActionSpecs(
  props: PtiloSearchToolActionSpecsProps,
): PtiloSearchToolActionSpec[] {
  const specs: PtiloSearchToolActionSpec[] = [];
  if (props.onOpenBrowser) {
    specs.push({
      id: "webMediaBrowser",
      testID: "ptilo_search_browser_btn",
      label: props.browserLabel ?? "浏览器",
      defaultPlacement: "overflow",
      onPressed: props.onOpenBrowser,
    });
  }
  if (props.canOpenPawchiveCatalog && props.onOpenCreators) {
    specs.push({
      id: "artists",
      testID: "ptilo_search_artists_btn",
      label: props.creatorsLabel ?? "创作者",
      defaultPlacement: props.activeSourceId === "pixiv" ? "overflow" : "visible",
      onPressed: props.onOpenCreators,
    });
  }
  if (props.onOpenLocalPools) {
    specs.push({
      id: "localPools",
      testID: "ptilo_search_pools_sheet_btn",
      label: "本地采集池",
      defaultPlacement: "overflow",
      onPressed: props.onOpenLocalPools,
    });
  }
  if (props.onOpenVisibilitySettings) {
    specs.push({
      id: "sourceVisibility",
      testID: "ptilo_search_provider_visibility_btn",
      label: "图源显隐",
      defaultPlacement: "overflow",
      onPressed: props.onOpenVisibilitySettings,
    });
  }
  if (props.onOpenTagWorkspace) {
    specs.push({
      id: "tagWorkspace",
      testID: "ptilo_search_tag_workspace_btn",
      label: "标签工作台",
      defaultPlacement: "overflow",
      onPressed: props.onOpenTagWorkspace,
    });
  }
  if (props.onOpenSubscriptions) {
    specs.push({
      id: "subscriptions",
      testID: "ptilo_search_subscriptions_btn",
      label: "关注与订阅",
      defaultPlacement: "overflow",
      onPressed: props.onOpenSubscriptions,
    });
  }
  return specs;
}

/** Renders the search tool action buttons matching `buildPtiloSearchToolActionSpecs`. */
export function Tree_buildPtiloSearchToolActionSpecs(
  props: PtiloSearchToolActionSpecsProps,
): JSX.Element {
  const specs = () => buildPtiloSearchToolActionSpecs(props);

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
      <Each
        items={specs()}
        key={(spec) => spec.id}
      >
        {(spec) => (
          <Button
            testID={spec.testID}
            variant="tonal"
            size="extraSmall"
            shape="round"
            onPress={() => spec.onPressed()}
          >
            {spec.label}
          </Button>
        )}
      </Each>
    </View>
  );
}
