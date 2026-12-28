// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_tag_meaning_sheet.dart

import { Each, Show, signal, Text, View } from "nsh";
import { Button, Card, Chip, Divider, Switch, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { PtiloTagCategoryChips } from "./ptilo_tag_category_badges";

export interface TagTranslationEntry {
  readonly displayName: string;
  readonly priorityRank: number;
  readonly source: string;
  readonly isLocked: boolean;
}

export interface TagCrossSiteLinkItem {
  readonly targetSite: string;
  readonly targetCanonical: string;
  readonly confidence: number;
  readonly matchedVia: string;
  readonly categories?: readonly string[];
  readonly postCount?: number | null;
  readonly preferredDisplay?: string;
  readonly otherNames?: readonly string[];
}

export interface PtiloTagMeaningSheetProps {
  readonly title?: string;
  readonly siteNamespace?: string;
  readonly service?: string;
  readonly rawTag?: string;
  readonly canonicalTag?: string;
  readonly categories?: readonly string[];
  readonly postCount?: number | null;
  readonly aliases?: readonly string[];
  readonly translations?: readonly TagTranslationEntry[];
  readonly description?: string;
  readonly crossSiteLinks?: readonly TagCrossSiteLinkItem[];
  readonly initialDisplayName?: string;
  readonly initialNote?: string;
  readonly initialLocked?: boolean;
  readonly hasUserOverride?: boolean;
  readonly onlineOptIn?: boolean;
  readonly loading?: boolean;
  readonly error?: string | null;
  readonly onOnlineLookup?: () => void;
  readonly onSaveOverride?: (payload: {
    displayName: string;
    note: string;
    isLocked: boolean;
  }) => void;
  readonly onDeleteOverride?: () => void;
  readonly onClose?: () => void;
}

export function ConceptRow(props: { readonly label?: string; readonly value?: string }) {
  const theme = useVenireExpressiveTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
      <Text
        style={() => ({
          width: 120,
          fontSize: 12,
          color: theme().scheme.onSurfaceVariant,
        })}
      >
        {props.label ?? ""}
      </Text>
      <Text
        style={() => ({
          flex: 1,
          fontSize: 13,
          fontWeight: "700",
          color: theme().scheme.onSurface,
        })}
      >
        {props.value ?? ""}
      </Text>
    </View>
  );
}

function viaLabel(matchedVia: string): string {
  if (matchedVia.endsWith("_other_name")) return "通过 Other names 匹配";
  if (matchedVia.endsWith("_alias")) return "通过别名匹配";
  return "通过词条名称匹配";
}

export function CrossSiteLinks(props: { readonly links?: readonly TagCrossSiteLinkItem[] }) {
  const theme = useVenireExpressiveTheme();
  const links = props.links ?? [];
  const maxShown = 4;
  const shown = links.slice(0, maxShown);

  return (
    <View style={{ flexDirection: "column", gap: 6 }}>
      <Text
        style={() => ({
          fontSize: 12,
          color: theme().scheme.onSurfaceVariant,
        })}
      >
        跨站对应词条
      </Text>
      <Each of={shown} key={(link, idx) => `${link.targetSite}_${link.targetCanonical}_${idx}`}>
        {(link) => (
          <Card
            variant="filled"
            radius={14}
            containerColor={theme().scheme.surfaceContainerHigh}
          >
            <View style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text
                  style={() => ({
                    flex: 1,
                    fontSize: 13,
                    fontWeight: "700",
                    color: theme().scheme.onSurface,
                  })}
                >
                  {`${link.targetSite} · ${link.targetCanonical}`}
                </Text>
                <Text
                  style={() => ({
                    fontSize: 11,
                    color: theme().scheme.onSurfaceVariant,
                  })}
                >
                  {`${Math.round(link.confidence * 100)}%`}
                </Text>
              </View>
              <Text
                style={() => ({
                  fontSize: 11,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                {viaLabel(link.matchedVia)}
              </Text>
              <Show when={() => (link.categories?.length ?? 0) > 0 || link.postCount != null}>
                <PtiloTagCategoryChips
                  tokens={link.categories}
                  postCount={link.postCount}
                  keyPrefix="ptilo_cross_site_"
                />
              </Show>
              <Show when={() => Boolean(link.preferredDisplay)}>
                <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurface })}>
                  {link.preferredDisplay ?? ""}
                </Text>
              </Show>
              <Show when={() => (link.otherNames?.length ?? 0) > 0}>
                <Text
                  style={() => ({
                    fontSize: 11,
                    color: theme().scheme.onSurfaceVariant,
                  })}
                >
                  {`其他名称: ${(link.otherNames ?? []).slice(0, 6).join(" · ")}`}
                </Text>
              </Show>
            </View>
          </Card>
        )}
      </Each>
      <Show when={() => links.length > shown.length}>
        <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
          {`还有 ${links.length - shown.length} 条对应词条`}
        </Text>
      </Show>
    </View>
  );
}

export function PtiloTagMeaningBody(props: PtiloTagMeaningSheetProps) {
  const theme = useVenireExpressiveTheme();
  const displayName = signal(props.initialDisplayName ?? "");
  const note = signal(props.initialNote ?? "");
  const isLocked = signal(props.initialLocked ?? true);
  const rawTag = props.rawTag ?? "";
  const canonicalTag = props.canonicalTag ?? rawTag;
  const aliases = props.aliases ?? [];
  const translations = props.translations ?? [];
  const crossLinks = props.crossSiteLinks ?? [];
  const subtitle = `${props.siteNamespace ?? ""}${props.service ? ` · ${props.service}` : ""} · ${rawTag}`;

  return (
    <Card
      variant="filled"
      radius={24}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 16, flexDirection: "column", gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <DetailGlyph name="openBook" size={18} color={() => theme().scheme.primary} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={() => ({ fontSize: 16, fontWeight: "800", color: theme().scheme.onSurface })}>
              {props.title ?? "标签百科"}
            </Text>
            <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
              {subtitle}
            </Text>
          </View>
        </View>

        <Show when={() => Boolean(props.loading)}>
          <View
            style={() => ({
              height: 3,
              borderRadius: 999,
              backgroundColor: theme().scheme.primary,
            })}
          />
        </Show>
        <Show when={() => Boolean(props.error)}>
          <Text style={() => ({ fontSize: 12, color: theme().scheme.error })}>
            {props.error ?? ""}
          </Text>
        </Show>

        <Card variant="outlined" radius={16}>
          <View style={{ padding: 12, gap: 6 }}>
            <ConceptRow label="原始标签" value={rawTag} />
            <ConceptRow label="规范标签" value={canonicalTag} />
            <Show when={() => (props.categories?.length ?? 0) > 0 || props.postCount != null}>
              <PtiloTagCategoryChips
                tokens={props.categories}
                postCount={props.postCount}
              />
            </Show>
          </View>
        </Card>

        <Show when={() => crossLinks.length > 0}>
          <CrossSiteLinks links={crossLinks} />
        </Show>

        <Show when={() => aliases.length > 0}>
          <View style={{ gap: 4 }}>
            <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
              别名
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <Each of={aliases} key={(a, idx) => `alias_${a}_${idx}`}>
                {(alias) => <Chip variant="assist" label={alias} />}
              </Each>
            </View>
          </View>
        </Show>

        <View style={{ gap: 4 }}>
          <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
            释义与翻译
          </Text>
          <Show
            when={() => translations.length > 0}
            fallback={
              <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
                暂无译文记录
              </Text>
            }
          >
            <Each of={translations} key={(tr, idx) => `${tr.source}_${tr.displayName}_${idx}`}>
              {(tr) => (
                <Card
                  variant="filled"
                  radius={14}
                  containerColor={theme().scheme.surfaceContainerHigh}
                >
                  <View
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
                        {tr.displayName}
                      </Text>
                      <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
                        {`P${tr.priorityRank} · ${tr.source}`}
                      </Text>
                    </View>
                    <Chip variant="assist" label={tr.isLocked ? "已锁定" : "未锁定"} />
                  </View>
                </Card>
              )}
            </Each>
          </Show>
        </View>

        <Show when={() => Boolean(props.description)}>
          <View style={{ gap: 4 }}>
            <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
              词条说明
            </Text>
            <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurface })}>
              {props.description ?? ""}
            </Text>
          </View>
        </Show>

        <Divider />

        <Show when={() => !props.onlineOptIn}>
          <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
            在线补充查询需用户显式触发，不会后台自动联网。
          </Text>
        </Show>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button
            variant="outlined"
            disabled={Boolean(props.loading)}
            onPress={() => props.onOnlineLookup?.()}
          >
            立即在线补充查询
          </Button>
        </View>

        <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
          用户手工覆写
        </Text>
        <TextField
          label="显示名称"
          value={displayName()}
          disabled={Boolean(props.loading)}
          onChange={(e) => displayName.set(e.value)}
        />
        <TextField
          label="备注"
          value={note()}
          disabled={Boolean(props.loading)}
          onChange={(e) => note.set(e.value)}
        />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={() => ({ fontSize: 13, fontWeight: "600", color: theme().scheme.onSurface })}>
              锁定覆写
            </Text>
            <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
              锁定后不会被自动词典更新覆盖
            </Text>
          </View>
          <Switch
            checked={isLocked()}
            disabled={Boolean(props.loading)}
            onChange={(event) => isLocked.set(event.checked)}
          />
        </View>

        <View style={{ flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: 8 }}>
          <Show when={() => Boolean(props.hasUserOverride)}>
            <Button
              variant="text"
              disabled={Boolean(props.loading)}
              onPress={() => props.onDeleteOverride?.()}
            >
              移除覆写
            </Button>
          </Show>
          <Button
            variant="filled"
            disabled={Boolean(props.loading)}
            onPress={() =>
              props.onSaveOverride?.({
                displayName: displayName().trim(),
                note: note().trim(),
                isLocked: isLocked(),
              })
            }
          >
            保存
          </Button>
          <Button variant="tonal" onPress={() => props.onClose?.()}>
            关闭
          </Button>
        </View>
      </View>
    </Card>
  );
}

export function Tree_showPtiloTagMeaningSheet(props: PtiloTagMeaningSheetProps) {
  return <PtiloTagMeaningBody {...props} />;
}

export function Tree__PtiloTagMeaningBodyState_build(props: PtiloTagMeaningSheetProps) {
  return <PtiloTagMeaningBody {...props} />;
}

export function Tree__ConceptRow_build(props: { readonly label?: string; readonly value?: string }) {
  return <ConceptRow {...props} />;
}

export function Tree__CrossSiteLinks_build(props: { readonly links?: readonly TagCrossSiteLinkItem[] }) {
  return <CrossSiteLinks {...props} />;
}
