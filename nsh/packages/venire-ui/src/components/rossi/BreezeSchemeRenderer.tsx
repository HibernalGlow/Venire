/**
 * Declarative TSX renderer for Breeze `FunctionPageContract` pages.
 * 1:1 port of the 5 node types from `vendor/rossi/lib/page/discover/view/discover_scheme_renderer.dart`:
 * `list`, `chip-list`, `action-grid`, `comic-section-list`, `comic-grid`.
 */

import { cleanup, effect, Image, Scroll, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface BreezeAction {
  readonly type: string;
  readonly payload?: Readonly<Record<string, unknown>>;
  readonly [key: string]: unknown;
}

export interface BreezeSchemeNode {
  readonly type?: string;
  readonly title?: string;
  readonly key?: string;
  readonly dataKey?: string;
  readonly sourceKey?: string;
  readonly items?: readonly Record<string, unknown>[];
  readonly children?: readonly BreezeSchemeNode[];
  readonly action?: BreezeAction;
}

export interface BreezeSchemeRendererProps {
  readonly scheme: Readonly<Record<string, unknown>>;
  readonly data: Readonly<Record<string, unknown>>;
  readonly resolveCover?: (item: Record<string, unknown>) => Promise<string>;
  readonly onAction: (action: BreezeAction) => void;
  readonly onLoadMore?: () => void;
  readonly loadingMore?: boolean;
  readonly errorText?: string | null;
  readonly onRetryLoadMore?: () => void;
}

function resolveItems(
  node: BreezeSchemeNode,
  data: Readonly<Record<string, unknown>>,
): readonly Record<string, unknown>[] {
  if (Array.isArray(node.items)) return node.items;
  const key = node.key || node.dataKey || node.sourceKey;
  if (key && Array.isArray(data[key])) {
    return data[key] as readonly Record<string, unknown>[];
  }
  return [];
}

function actionOf(raw: unknown): BreezeAction | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const type = String(obj.type ?? "").trim();
  if (!type || type === "none") return null;
  return obj as BreezeAction;
}

function coverUrlOf(item: Record<string, unknown>): string {
  const cover = item.cover;
  if (typeof cover === "string") return cover;
  if (cover && typeof cover === "object" && !Array.isArray(cover)) {
    const obj = cover as Record<string, unknown>;
    return String(obj.url ?? obj.path ?? "");
  }
  return String(item.coverUrl ?? item.thumbUrl ?? "");
}

function SchemeCover(props: {
  item: Record<string, unknown>;
  resolveCover: BreezeSchemeRendererProps["resolveCover"];
  width: number;
  height: number;
}) {
  const path = signal("");
  effect(() => {
    const item = props.item;
    let active = true;
    cleanup(() => { active = false; });
    if (props.resolveCover) {
      void props.resolveCover(item).then(src => { if (active) path.set(src); });
    }
  });
  return <View style={{width: props.width, height: props.height, borderRadius: 10, overflow: "hidden"}}>
    {path() || !props.resolveCover ? <Image src={path() || coverUrlOf(props.item)}
      style={{width: props.width, height: props.height, objectFit: "cover"}} /> : null}
  </View>;
}

export function BreezeSchemeRenderer(props: BreezeSchemeRendererProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const rootBody = () => (props.scheme.body ?? props.scheme) as BreezeSchemeNode;

  const renderNode = (node: BreezeSchemeNode, key: string) => {
    const kind = String(node.type ?? "");
    switch (kind) {
      case "list":
        return (
          <View class="flex-col" style={{ rowGap: 14 }}>
            {(node.children ?? []).map((child, idx) => renderNode(child, `${key}-${idx}`))}
          </View>
        );
      case "chip-list": {
        const items = resolveItems(node, props.data);
        if (items.length === 0) return null;
        return (
          <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
            {items.map((item, idx) => {
              const label = String(item.label ?? item.title ?? item.name ?? "");
              const act = actionOf(item.action);
              return (
                <Chip
                  label={label}
                  onPress={() => {
                    if (act) props.onAction(act);
                  }}
                />
              );
            })}
          </View>
        );
      }
      case "action-grid": {
        const items = resolveItems(node, props.data);
        if (items.length === 0) return null;
        return (
          <View class="flex-row flex-wrap" style={{ columnGap: 12, rowGap: 12 }}>
            {items.map((item, idx) => {
              const title = String(item.title ?? item.label ?? "");
              const cover = coverUrlOf(item);
              const act = actionOf(item.action);
              return (
                <View
                  role="button"
                  testID={`rossi-action-${key}-${idx}`}
                  accessibilityLabel={title}
                  onPress={() => {
                    if (act) props.onAction(act);
                  }}
                  class="flex-col items-center rounded-[14px] p-[8px]"
                  style={{
                    width: 112,
                    rowGap: 6,
                    backgroundColor: c().surfaceContainerLow,
                    borderWidth: 1,
                    borderColor: c().outlineVariant,
                  }}
                >
                  {cover ? (
                    <SchemeCover item={item} resolveCover={props.resolveCover} width={96} height={96} />
                  ) : (
                    <View
                      class="items-center justify-center rounded-[10px]"
                      style={{ width: 96, height: 96, backgroundColor: c().surfaceContainerHigh }}
                    >
                      <Text style={{ fontSize: 18, fontWeight: "700", color: c().onSurfaceVariant }}>
                        {title.slice(0, 1)}
                      </Text>
                    </View>
                  )}
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: c().onSurface,
                      textAlign: "center",
                      numberOfLines: 2,
                    }}
                  >
                    {title}
                  </Text>
                </View>
              );
            })}
          </View>
        );
      }
      case "comic-section-list": {
        const items = resolveItems(node, props.data);
        if (items.length === 0) return null;
        return (
          <View class="flex-col" style={{ rowGap: 12 }}>
            {items.map((section, idx) => {
              const secTitle = String(section.title ?? "");
              const secComics = Array.isArray(section.comics)
                ? (section.comics as readonly Record<string, unknown>[])
                : Array.isArray(section.items)
                  ? (section.items as readonly Record<string, unknown>[])
                  : [];
              const moreAct = actionOf(section.action);
              return (
                <View class="flex-col" style={{ rowGap: 8 }}>
                  <View class="flex-row items-center justify-between">
                    <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
                      {secTitle}
                    </Text>
                    {moreAct ? (
                      <Button
                        variant="text"
                        size="small"
                        label="更多"
                        onPress={() => props.onAction(moreAct)}
                      />
                    ) : null}
                  </View>
                  <Scroll horizontal>
                    <View class="flex-row" style={{ columnGap: 10 }}>
                      {secComics.map((comic, ci) => renderComicCard(comic, `${key}-sec-${idx}-c-${ci}`))}
                    </View>
                  </Scroll>
                </View>
              );
            })}
          </View>
        );
      }
      case "comic-grid": {
        const items = resolveItems(node, props.data);
        if (items.length === 0) return null;
        const headerAct = actionOf(node.action);
        return (
          <View class="flex-col" style={{ rowGap: 10 }}>
            {node.title ? (
              <View class="flex-row items-center justify-between">
                <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
                  {node.title}
                </Text>
                {headerAct ? (
                  <Button
                    variant="text"
                    size="small"
                    label="查看全部"
                    onPress={() => props.onAction(headerAct)}
                  />
                ) : null}
              </View>
            ) : null}
            <View class="flex-row flex-wrap" style={{ columnGap: 10, rowGap: 12 }}>
              {items.map((comic, idx) => renderComicCard(comic, `${key}-g-${idx}`))}
            </View>
          </View>
        );
      }
      default:
        return null;
    }
  };

  const renderComicCard = (comic: Record<string, unknown>, key: string) => {
    const title = String(comic.title ?? comic.name ?? "");
    const subtitle = String(comic.author ?? comic.subtitle ?? "");
    const cover = coverUrlOf(comic);
    const id = String(comic.id ?? comic.comicId ?? "");
    return (
      <View
        role="button"
        accessibilityLabel={title}
        onPress={() =>
          props.onAction({
            type: "openComicInfo",
            payload: { comicId: id, comic },
          })
        }
        class="flex-col rounded-[12px] overflow-hidden"
        style={{
          width: 146,
          backgroundColor: c().surfaceContainerLow,
          borderWidth: 1,
          borderColor: c().outlineVariant,
        }}
      >
        {cover ? (
          <SchemeCover item={comic} resolveCover={props.resolveCover} width={146} height={196} />
        ) : (
          <View
            class="items-center justify-center"
            style={{ width: 146, height: 196, backgroundColor: c().surfaceContainerHigh }}
          >
            <Text style={{ fontSize: 22, fontWeight: "700", color: c().onSurfaceVariant }}>
              {title.slice(0, 1) || "漫"}
            </Text>
          </View>
        )}
        <View class="flex-col p-[8px]" style={{ rowGap: 2 }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSurface, numberOfLines: 2 }}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant, numberOfLines: 1 }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <View testID="breeze-scheme-renderer" class="flex-col" style={{ rowGap: 16 }}>
      {renderNode(rootBody(), "root")}
      {props.errorText ? (
        <View class="flex-row items-center justify-center" style={{ columnGap: 10 }}>
          <Text style={{ fontSize: 12, color: c().error }}>{props.errorText}</Text>
          {props.onRetryLoadMore ? (
            <Button variant="outlined" size="small" label="重试" onPress={props.onRetryLoadMore} />
          ) : null}
        </View>
      ) : props.onLoadMore ? (
        <View class="items-center py-[8px]">
          <Button
            variant="tonal"
            size="small"
            label={props.loadingMore ? "加载中…" : "加载更多"}
            disabled={props.loadingMore}
            onPress={props.onLoadMore}
          />
        </View>
      ) : null}
    </View>
  );
}
