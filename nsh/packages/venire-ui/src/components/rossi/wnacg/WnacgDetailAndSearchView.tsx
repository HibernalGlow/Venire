/**
 * Independent WNACG (绅士漫画) Detail + Comments + Single-Source Search view.
 * Built strictly with `nsh` + `nsh-m3` (`0.3.3`) primitives and expressive theme tokens.
 */

import { Scroll, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";
import { WnacgCommentSection } from "./WnacgCommentSection";
import {
  buildWnacgAggregateSearchRequest,
  buildWnacgTagSearchRequest,
  type WnacgChapterRef,
  type WnacgCommentState,
  type WnacgDetailViewModel,
  type WnacgSearchRequest,
  type WnacgSearchState,
} from "./wnacg_contract";

export interface WnacgDetailAndSearchViewProps {
  readonly detail: () => WnacgDetailViewModel;
  readonly comments: () => WnacgCommentState;
  readonly search: () => WnacgSearchState;
  readonly compact?: boolean;
  readonly onOpenReader?: (chapter: WnacgChapterRef) => void;
  readonly onSearch?: (request: WnacgSearchRequest) => void;
  readonly onRetryComments?: () => void;
  readonly onLoadMoreComments?: () => void;
  readonly onRetrySearch?: () => void;
  readonly testID?: string;
}

export function WnacgDetailAndSearchView(props: WnacgDetailAndSearchViewProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const d = () => props.detail();
  const s = () => props.search();
  const compact = () => props.compact === true;

  const firstChapter = () => d().chapters[0];

  const DetailColumn = () => (
    <View class="flex-col" style={{ rowGap: 14, flex: 1, minWidth: 0 }}>
      <Card
        variant="outlined"
        class="flex-col rounded-[20px] p-[16px]"
        style={{
          rowGap: 12,
          backgroundColor: c().surfaceContainerLow,
          borderColor: c().outlineVariant,
        }}
      >
        <View
          class={compact() ? "flex-col" : "flex-row items-start"}
          style={{ columnGap: 14, rowGap: 12 }}
        >
          <View
            class="items-center justify-center rounded-[14px]"
            style={{
              width: compact() ? 120 : 136,
              height: compact() ? 168 : 192,
              backgroundColor: c().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: c().outlineVariant,
              flexShrink: 0,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurfaceVariant }}>
              封面 {d().pageCount}P
            </Text>
            <Text style={{ fontSize: 10, color: c().onSurfaceVariant }}>
              {d().pluginId}
            </Text>
          </View>

          <View class="flex-col flex-1" style={{ rowGap: 8, minWidth: 0 }}>
            <View class="flex-row items-center flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
              <Chip label="绅士漫画 · 单源" />
              {d().previewEnabled ? <Chip label="支持预览" /> : null}
              {d().allowComments ? <Chip label="评论已开启" /> : <Chip label="无评论能力" />}
            </View>

            <Text
              testID="wnacg-detail-title"
              style={{ fontSize: compact() ? 17 : 20, fontWeight: "700", color: c().onSurface }}
            >
              {d().title}
            </Text>

            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              {d().authors.length > 0 ? `作者：${d().authors.join(" / ")}` : "作者：未标注"}
              {d().circles.length > 0 ? ` · 社团：${d().circles.join(" / ")}` : ""}
            </Text>

            <Text style={{ fontSize: 12, lineHeight: 18, color: c().onSurfaceVariant }}>
              {d().description}
            </Text>

            <View class="flex-row flex-wrap items-center pt-[4px]" style={{ columnGap: 8, rowGap: 8 }}>
              {firstChapter() && props.onOpenReader ? (
                <Button
                  testID="wnacg-open-reader"
                  variant="filled"
                  size="small"
                  label="开始阅读"
                  onPress={() => props.onOpenReader?.(firstChapter()!)}
                />
              ) : null}
              {props.onSearch ? (
                <Button
                  testID="wnacg-aggregate-search"
                  variant="tonal"
                  size="small"
                  label="Rossi 聚合搜索"
                  onPress={() =>
                    props.onSearch?.(
                      buildWnacgAggregateSearchRequest(s().keyword || d().title),
                    )
                  }
                />
              ) : null}
            </View>
          </View>
        </View>

        {d().tags.length > 0 ? (
          <View class="flex-col" style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>
              标签（点击仅搜索当前站）
            </Text>
            <View testID="wnacg-detail-tags" class="flex-row flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
              {d().tags.map((tag) => (
                <Chip
                  label={tag.isFavorite ? `★ ${tag.label}` : tag.label}
                  selected={Boolean(tag.isFavorite)}
                  onPress={() =>
                    props.onSearch?.(buildWnacgTagSearchRequest(d().pluginId, tag))
                  }
                />
              ))}
            </View>
          </View>
        ) : null}

        <View class="flex-col" style={{ rowGap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>
            章节（{d().chapters.length}）
          </Text>
          <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
            {d().chapters.map((ch) => (
              <Button
                variant={ch.read ? "outlined" : "tonal"}
                size="small"
                label={`${ch.title}${ch.downloaded ? " · 已下载" : ""}`}
                onPress={() => props.onOpenReader?.(ch)}
              />
            ))}
          </View>
        </View>
      </Card>

      <WnacgCommentSection
        state={props.comments}
        onRetry={props.onRetryComments}
        onLoadMore={props.onLoadMoreComments}
      />
    </View>
  );

  const SearchColumn = () => (
    <Card
      testID="wnacg-search-panel"
      variant="outlined"
      class="flex-col rounded-[20px] p-[16px]"
      style={{
        rowGap: 10,
        width: compact() ? "100%" : 360,
        flexShrink: 0,
        backgroundColor: c().surfaceContainerLow,
        borderColor: c().outlineVariant,
      }}
    >
      <View class="flex-row items-center justify-between" style={{ columnGap: 8 }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
          站内搜索 · {s().scope === "single-source" ? "当前源" : "聚合"}
        </Text>
        <Chip label={s().keyword || "未输入"} />
      </View>

      <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
        作用域：{s().scope === "single-source" ? s().pluginId : "rossi:aggregate"}
      </Text>

      {s().status === "loading" ? (
        <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>正在搜索…</Text>
      ) : null}

      {s().status === "empty" ? (
        <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>当前关键词无匹配作品。</Text>
      ) : null}

      {s().status === "error" ? (
        <View
          class="flex-row items-center justify-between rounded-[12px] p-[10px]"
          style={{ backgroundColor: c().errorContainer, columnGap: 8 }}
        >
          <Text role="alert" style={{ fontSize: 12, color: c().onErrorContainer, flex: 1 }}>
            {s().errorMessage ?? "搜索失败"}
          </Text>
          {props.onRetrySearch ? (
            <Button variant="outlined" size="small" label="重试" onPress={props.onRetrySearch} />
          ) : null}
        </View>
      ) : null}

      {s().items.length > 0 ? (
        <View class="flex-col" style={{ rowGap: 8 }}>
          {s().items.map((item) => (
            <View
              testID={`wnacg-search-item-${item.comicId}`}
              class="flex-col rounded-[12px] p-[10px]"
              style={{
                rowGap: 4,
                backgroundColor: c().surfaceContainer,
                borderWidth: 1,
                borderColor: c().outlineVariant,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface }}>
                {item.title}
              </Text>
              <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                {item.author} · {item.pageCount}P
              </Text>
              <View class="flex-row flex-wrap" style={{ columnGap: 4, rowGap: 4 }}>
                {item.tags.map((tag) => (
                  <Chip label={tag} />
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );

  return (
    <View
      testID={props.testID ?? "wnacg-detail-search-view"}
      class="flex-1 flex-col"
      style={{ backgroundColor: c().surface }}
    >
      <Scroll style={{ flex: 1 }}>
        <View
          class={compact() ? "flex-col p-[14px]" : "flex-row items-start p-[20px]"}
          style={{ columnGap: 16, rowGap: 16 }}
        >
          <DetailColumn />
          <SearchColumn />
        </View>
      </Scroll>
    </View>
  );
}
