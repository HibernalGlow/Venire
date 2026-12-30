/**
 * Search filter dialog built with locked `nsh-m3@0.3.3` primitives (`Dialog`, `Button`, `Chip`).
 */

import { Text, View } from "nsh";
import { Button, Chip, Dialog } from "nsh-m3";
import {
  countActiveSearchFilters,
  DEFAULT_SEARCH_FILTER_CRITERIA,
} from "../../packages/venire-ui/src/components/search_workspace/search_filter_helpers";
import type { SearchFilterState } from "./searchBackend";

const SORT_OPTIONS = ["最新", "最早", "按热度"] as const;
const USERS_OPTIONS = ["不限", "1000+", "5000+", "10000+", "50000+"] as const;
const BOOKMARK_OPTIONS = ["不限", "300+", "1000+", "5000+"] as const;

export interface SearchFilterDialogProps {
  open: boolean;
  filters: SearchFilterState;
  onChange: (next: SearchFilterState) => void;
  onClose: () => void;
  onApply: () => void;
  textPrimary: string;
  textSecondary: string;
}

export function SearchFilterDialog(props: SearchFilterDialogProps) {
  const f = () => props.filters;
  const activeCount = () =>
    countActiveSearchFilters({
      sortLabel:
        f().sortLabel === "最新" ? DEFAULT_SEARCH_FILTER_CRITERIA.sortLabel : f().sortLabel === DEFAULT_SEARCH_FILTER_CRITERIA.sortLabel ? "最新" : f().sortLabel,
      usersTier: f().usersTier,
      minBookmarks: f().minBookmarks === "不限" ? "" : f().minBookmarks,
      aiMode: f().aiMode,
      r18Mode: f().r18Mode,
    });

  return (
    <Dialog
      open={props.open}
      title="高级筛选与排序"
      onDismiss={props.onClose}
    >
      <View class="flex-col gap-[12px] py-[4px]">
        {activeCount() > 0 ? (
          <Text class="text-[11.5px]" style={{ color: props.textSecondary }}>
            当前已启用 {activeCount()} 项筛选条件
          </Text>
        ) : null}
        <View class="flex-col gap-[6px]">
          <Text class="text-[12px] font-bold" style={{ color: props.textSecondary }}>
            排序方式
          </Text>
          <View class="flex-row flex-wrap gap-[6px]">
            {SORT_OPTIONS.map((opt) => (
              <Chip
                variant="filter"
                label={opt}
                selected={f().sortLabel === opt}
                onPress={() => props.onChange({ ...f(), sortLabel: opt })}
              />
            ))}
          </View>
        </View>

        <View class="flex-col gap-[6px]">
          <Text class="text-[12px] font-bold" style={{ color: props.textSecondary }}>
            users入り 阈值（Pixiv）
          </Text>
          <View class="flex-row flex-wrap gap-[6px]">
            {USERS_OPTIONS.map((opt) => (
              <Chip
                variant="filter"
                label={opt}
                selected={f().usersTier === opt}
                onPress={() => props.onChange({ ...f(), usersTier: opt })}
              />
            ))}
          </View>
        </View>

        <View class="flex-col gap-[6px]">
          <Text class="text-[12px] font-bold" style={{ color: props.textSecondary }}>
            最低收藏 / 评分
          </Text>
          <View class="flex-row flex-wrap gap-[6px]">
            {BOOKMARK_OPTIONS.map((opt) => (
              <Chip
                variant="filter"
                label={opt}
                selected={f().minBookmarks === opt}
                onPress={() => props.onChange({ ...f(), minBookmarks: opt })}
              />
            ))}
          </View>
        </View>

        <View class="flex-col gap-[6px]">
          <Text class="text-[12px] font-bold" style={{ color: props.textSecondary }}>
            内容过滤
          </Text>
          <View class="flex-row flex-wrap gap-[6px]">
            <Chip
              variant="filter"
              label="隐藏 AI 作品"
              selected={f().aiMode === "hide"}
              onPress={() =>
                props.onChange({
                  ...f(),
                  aiMode: f().aiMode === "hide" ? "all" : "hide",
                })
              }
            />
            <Chip
              variant="filter"
              label="隐藏 R18 作品"
              selected={f().r18Mode === "hide"}
              onPress={() =>
                props.onChange({
                  ...f(),
                  r18Mode: f().r18Mode === "hide" ? "all" : "hide",
                })
              }
            />
          </View>
        </View>

        <View class="flex-row items-center justify-end gap-[8px] pt-[6px]">
          <Button
            variant="text"
            label="重置"
            onPress={() =>
              props.onChange({
                sortLabel: "最新",
                usersTier: "不限",
                minBookmarks: "不限",
                aiMode: "all",
                r18Mode: "all",
              })
            }
          />
          <Button
            variant="filled"
            label="应用筛选并搜索"
            onPress={props.onApply}
          />
        </View>
      </View>
    </Dialog>
  );
}
