/**
 * 8-source search entry & history visibility dialog (`search-visibility.png`).
 * Replicates Flutter's `图源搜索入口与历史可见性` modal using locked `nsh-m3@0.3.3`
 * `Dialog`/`Button` and dynamic M3E theme tokens.
 */

import { Scroll, Text, View } from "nsh";
import { Button, Dialog } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { SearchIcon } from "./SearchIcons";

export type SourceVisibilityMode = "auto" | "force_show" | "force_hide";

export const CANONICAL_VISIBILITY_SOURCES = [
  "pixiv",
  "all_prisma",
  "pawchive",
  "kemono",
  "coomer",
  "danbooru",
  "gelbooru",
  "e621",
] as const;

export type CanonicalVisibilitySourceId = (typeof CANONICAL_VISIBILITY_SOURCES)[number];

export type SourceVisibilityMap = Partial<Record<CanonicalVisibilitySourceId, SourceVisibilityMode>>;

const VISIBILITY_OPTIONS: readonly { mode: SourceVisibilityMode; label: string }[] = [
  { mode: "auto", label: "自动跟随工作空间" },
  { mode: "force_show", label: "强制显示" },
  { mode: "force_hide", label: "强制隐藏" },
];

export interface SearchSourceVisibilityDialogProps {
  open: boolean;
  values: SourceVisibilityMap;
  onChange: (sourceId: CanonicalVisibilitySourceId, mode: SourceVisibilityMode) => void;
  onClose: () => void;
}

export function SearchSourceVisibilityDialog(props: SearchSourceVisibilityDialogProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  return (
    <Dialog
      open={props.open}
      title=""
      onDismiss={props.onClose}
    >
      <View
        testID="search-source-visibility-dialog"
        class="flex-col gap-[8px]"
        style={{ width: 520, maxWidth: "100%" }}
      >
        <View class="flex-row items-center justify-between gap-[10px]">
          <Text
            class="text-[19px] font-extrabold"
            style={{ color: c().onSurface }}
          >
            图源搜索入口与历史可见性
          </Text>
          <View
            role="button"
            testID="search-visibility-close-icon"
            accessibilityLabel="关闭"
            onPress={props.onClose}
            class="w-[34px] h-[34px] rounded-full items-center justify-center"
            style={{ backgroundColor: c().secondaryContainer }}
          >
            <SearchIcon kind="close" size={15} color={c().onSecondaryContainer} />
          </View>
        </View>

        <Scroll style={{ maxHeight: 410 }}>
          <View class="flex-col gap-[6px] pr-[4px]">
            {CANONICAL_VISIBILITY_SOURCES.map((sourceId) => {
              const current: SourceVisibilityMode = props.values[sourceId] ?? "auto";
              return (
                <View class="flex-col gap-[3px]">
                  <Text
                    class="text-[12px] font-bold"
                    style={{ color: c().onSurface }}
                  >
                    {sourceId}
                  </Text>
                  <View
                    class="flex-row items-center rounded-full overflow-hidden gap-[2px]"
                    style={{ backgroundColor: c().surfaceContainerHigh }}
                  >
                    {VISIBILITY_OPTIONS.map((opt) => {
                      const active = current === opt.mode;
                      return (
                        <View
                          role="button"
                          testID={`visibility-${sourceId}-${opt.mode}`}
                          accessibilityLabel={`${sourceId} ${opt.label}`}
                          onPress={() => props.onChange(sourceId, opt.mode)}
                          class="flex-1 h-[27px] px-[8px] items-center justify-center rounded-full"
                          style={{
                            backgroundColor: active
                              ? c().secondaryContainer
                              : "transparent",
                          }}
                        >
                          <Text
                            class="text-[11px] truncate"
                            style={{
                              fontWeight: active ? "700" : "500",
                              color: active
                                ? c().onSecondaryContainer
                                : c().onSurfaceVariant,
                            }}
                          >
                            {opt.label}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        </Scroll>

        <View class="flex-row items-center justify-end pt-[4px]">
          <Button
            testID="search-visibility-close-btn"
            variant="filled"
            label="关闭"
            onPress={props.onClose}
          />
        </View>
      </View>
    </Dialog>
  );
}
