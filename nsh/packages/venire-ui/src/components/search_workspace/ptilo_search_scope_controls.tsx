/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart`.
 *
 * Horizontal search source scope strip (expand tools sheet button, source
 * selector pill, optional MD5 dedupe toggle, media type pills) and warnings banner.
 */

import { Each, Scroll, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { PTILO_MEDIA_LENSES, type PtiloMediaLensId } from "./search_tokens";

export interface PtiloSearchSourceScopeStripProps {
  readonly activeSourceId: string;
  readonly activeSourceLabel: string;
  readonly hasExternal?: boolean;
  readonly showMediaFilter?: boolean;
  readonly selectedMedia?: PtiloMediaLensId;
  readonly md5Dedupe?: boolean;
  readonly onOpenScopeSheet?: () => void;
  readonly onOpenSourceMenu?: () => void;
  readonly onToggleMd5Dedupe?: () => void;
  readonly onSelectMedia?: (lens: PtiloMediaLensId) => void;
  readonly testID?: string;
}

/** Source scope strip matching `PtiloSearchSourceScopeStrip`. */
export function Tree_PtiloSearchSourceScopeStrip_build(
  props: PtiloSearchSourceScopeStripProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const isSourceActive = () =>
    props.activeSourceId !== "pixiv" || (props.selectedMedia ?? "all") !== "all";
  const showMd5 = () => Boolean(props.hasExternal) && props.activeSourceId === "all_prisma";

  return (
    <View testID={props.testID ?? "ptilo_search_source_scope_strip"}>
      <Scroll horizontal={true}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <Button
            testID="ptilo_source_scope_expand_btn"
            variant={isSourceActive() ? "filled" : "tonal"}
            size="extraSmall"
            shape="round"
            accessibilityLabel="展开图源、媒体类型与搜索工具"
            onPress={() => props.onOpenScopeSheet?.()}
          >
            图源
          </Button>

          <View
            testID="ptilo_source_selector_dropdown"
            role="button"
            accessibilityLabel="切换搜索图源"
            onPress={() => props.onOpenSourceMenu?.()}
            style={{
              height: 36,
              paddingHorizontal: 14,
              borderRadius: 999,
              backgroundColor: theme().colors.secondaryContainer,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 4,
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: theme().colors.onSecondaryContainer,
              }}
            >
              {props.activeSourceLabel}
            </Text>
            <Text style={{ fontSize: 11, color: theme().colors.onSecondaryContainer }}>
              ▾
            </Text>
          </View>

          {showMd5() ? (
            <Button
              testID="ptilo_search_md5_dedupe_chip"
              variant={props.md5Dedupe ? "filled" : "outlined"}
              size="extraSmall"
              shape="round"
              onPress={() => props.onToggleMd5Dedupe?.()}
            >
              MD5 去重
            </Button>
          ) : null}

          {props.showMediaFilter !== false ? (
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
              <Each
                items={PTILO_MEDIA_LENSES}
                key={(lens) => `scope_media_${lens.id}`}
              >
                {(lens) => (
                  <Button
                    testID={`ptilo_search_media_${lens.id}`}
                    variant={(props.selectedMedia ?? "all") === lens.id ? "filled" : "tonal"}
                    size="extraSmall"
                    shape="round"
                    onPress={() => props.onSelectMedia?.(lens.id)}
                  >
                    {lens.label}
                  </Button>
                )}
              </Each>
            </View>
          ) : null}
        </View>
      </Scroll>
    </View>
  );
}

export interface PtiloSearchWarningsBannerProps {
  readonly warnings: readonly string[];
  readonly testID?: string;
}

/** Compact banner displaying up to 3 cross-source search warnings. */
export function Tree_PtiloSearchWarningsBanner_build(
  props: PtiloSearchWarningsBannerProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (props.warnings.length === 0) return null;

  return (
    <View
      testID={props.testID ?? "ptilo_search_warnings_banner"}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: theme().colors.secondaryContainer,
        rowGap: 2,
      }}
    >
      <Each
        items={props.warnings.slice(0, 3)}
        key={(msg, idx) => `search_warn_${idx}_${msg}`}
      >
        {(msg) => (
          <Text
            style={{
              fontSize: 12,
              color: theme().colors.onSecondaryContainer,
            }}
          >
            {msg}
          </Text>
        )}
      </Each>
    </View>
  );
}
