// vendor/ptilo/flutter/lib/features/library/ptilo_similarity_page.dart
import { Each, Image, ScrollView, Text, View, signal } from "nsh";
import { Badge, Button, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";

export type SimilarityMode = "pending" | "library" | "resolved";
export type SimilarityDecision =
  | "group"
  | "both"
  | "left"
  | "right"
  | "unrelated"
  | "pending";

export interface SimilarityImageItem {
  readonly id: string;
  readonly source: string;
  readonly work: string | number;
  readonly page: number;
  readonly title?: string;
  readonly imageUri?: string;
  readonly members?: readonly string[];
}

export interface SimilarityPairItem {
  readonly a: string;
  readonly b: string;
  readonly distance?: number;
  readonly decision?: SimilarityDecision;
  readonly left: SimilarityImageItem;
  readonly right: SimilarityImageItem;
}

export interface PtiloSimilarityPageProps {
  readonly visible?: boolean;
  readonly mode?: SimilarityMode;
  readonly wide?: boolean;
  readonly busy?: boolean;
  readonly scanning?: boolean;
  readonly error?: boolean;
  readonly saveFailed?: boolean;
  readonly incomplete?: boolean;
  readonly scanned?: number;
  readonly indexedCount?: number;
  readonly pendingCount?: number;
  readonly offset?: number;
  readonly cursor?: number;
  readonly hasNext?: boolean;
  readonly members?: readonly string[];
  readonly rows?: readonly (SimilarityPairItem | SimilarityImageItem)[];
  readonly zoomedItem?: SimilarityImageItem | null;
  readonly onBack?: () => void;
  readonly onReturnToLibrary?: () => void;
  readonly onSelectMode?: (mode: SimilarityMode) => void;
  readonly onSync?: () => void;
  readonly onRetry?: () => void;
  readonly onMove?: (step: -1 | 1) => void;
  readonly onDecide?: (pair: SimilarityPairItem, decision: SimilarityDecision) => void;
  readonly onOpenMembers?: (ids: readonly string[]) => void;
  readonly onZoom?: (item: SimilarityImageItem) => void;
  readonly onCloseZoom?: () => void;
}

const DECISION_LABELS: Readonly<Record<SimilarityDecision, string>> = {
  group: "合并为分组",
  both: "保留两张",
  left: "保留左侧",
  right: "保留右侧",
  unrelated: "不相关",
  pending: "撤销判定",
};

export function Tree_showBookmarkSimilarity(props: PtiloSimilarityPageProps) {
  if (props.visible === false) {
    return null;
  }
  return <Tree__SimilarityState_build {...props} />;
}

export function Tree__SimilarityState__tabs(props: {
  readonly mode: SimilarityMode;
  readonly wide?: boolean;
  readonly locked?: boolean;
  readonly onSelect?: (mode: SimilarityMode) => void;
}) {
  const options: readonly { value: SimilarityMode; label: string }[] = [
    { value: "pending", label: "待审阅" },
    { value: "library", label: "图库" },
    { value: "resolved", label: "已处理" },
  ];
  return (
    <View
      testID="similar-tabs"
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minWidth: props.wide ? 320 : undefined,
      }}
    >
      <Each of={options} key={(opt) => `sim-tab-${opt.value}`}>
        {(opt) => (
          <View style={{ flex: 1 }}>
            <Button
              testID={`similar-tab-${opt().value}`}
              variant={props.mode === opt().value ? "filled" : "tonal"}
              size={props.wide ? "medium" : "small"}
              disabled={props.locked}
              label={opt().label}
              onPress={() => props.onSelect?.(opt().value)}
            />
          </View>
        )}
      </Each>
    </View>
  );
}

export function Tree__SimilarityState__header(props: {
  readonly wide?: boolean;
  readonly mode: SimilarityMode;
  readonly locked?: boolean;
  readonly hasMembers?: boolean;
  readonly memberCount?: number;
  readonly indexedCount?: number;
  readonly pendingCount?: number;
  readonly onBack?: () => void;
  readonly onReturnToLibrary?: () => void;
  readonly onSelectMode?: (mode: SimilarityMode) => void;
  readonly onSync?: () => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const title = props.hasMembers
    ? `分组成员 (${props.memberCount ?? 0})`
    : "相似收藏整理";
  const subtitle =
    props.hasMembers || props.indexedCount === undefined
      ? undefined
      : `已索引 ${props.indexedCount} · 待审阅 ${props.pendingCount ?? 0}`;

  return (
    <View style={{ rowGap: 8, paddingVertical: 8 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 12,
        }}
      >
        {(props.hasMembers || props.onBack) ? (
          <IconButton
            testID="similarity-back"
            accessibilityLabel="返回"
            variant="standard"
            onPress={props.hasMembers ? props.onReturnToLibrary : props.onBack}
          >
            <VenireGlyph name="back" size={18} color={c().onSurface} />
          </IconButton>
        ) : null}
        <View style={{ flex: 1, rowGap: 2 }}>
          <Text
            style={{
              fontSize: 18,
              fontWeight: "800",
              color: c().onSurface,
            }}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {props.wide && !props.hasMembers ? (
          <Tree__SimilarityState__tabs
            mode={props.mode}
            wide
            locked={props.locked}
            onSelect={props.onSelectMode}
          />
        ) : null}
        {!props.hasMembers ? (
          <IconButton
            testID="similarity-sync"
            accessibilityLabel="同步相似索引"
            variant="filledTonal"
            disabled={props.locked}
            onPress={props.onSync}
          >
            <VenireGlyph
              name="refresh"
              size={18}
              color={c().onSecondaryContainer}
            />
          </IconButton>
        ) : null}
      </View>
      {!props.wide && !props.hasMembers ? (
        <Tree__SimilarityState__tabs
          mode={props.mode}
          locked={props.locked}
          onSelect={props.onSelectMode}
        />
      ) : null}
      <View
        style={{
          height: 3,
          borderRadius: 999,
          backgroundColor: props.locked ? c().primary : "transparent",
          opacity: props.locked ? 0.72 : 0,
        }}
      />
    </View>
  );
}

export function Tree__SimilarityState__pager(props: {
  readonly mode: SimilarityMode;
  readonly offset: number;
  readonly cursor: number;
  readonly pendingCount?: number;
  readonly pair?: SimilarityPairItem;
  readonly canPrev?: boolean;
  readonly canNext?: boolean;
  readonly onMove?: (step: -1 | 1) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const position = !props.pair
    ? `${Math.floor(props.offset / 12) + 1}`
    : props.mode === "pending"
    ? `${props.offset + props.cursor + 1} / ${props.pendingCount ?? 0}`
    : `${props.offset + props.cursor + 1}`;
  const status = !props.pair
    ? ""
    : props.mode === "resolved"
    ? (DECISION_LABELS[props.pair.decision ?? "pending"] ?? "")
    : props.pair.distance === 0
    ? "完全相同哈希"
    : "相近哈希候选";

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: props.pair ? "space-between" : "center",
        columnGap: 8,
        paddingVertical: 4,
      }}
    >
      {props.pair ? (
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <VenireGlyph
            name={props.mode === "resolved" ? "check" : "compare"}
            size={18}
            color={c().primary}
          />
          <Text
            style={{
              flex: 1,
              fontSize: 13,
              fontWeight: "600",
              color: c().primary,
            }}
          >
            {status}
          </Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
        <IconButton
          testID="similar-prev"
          accessibilityLabel="上一项"
          variant="standard"
          disabled={!props.canPrev}
          onPress={() => props.onMove?.(-1)}
        >
          <VenireGlyph name="chevron_left" size={18} color={c().onSurface} />
        </IconButton>
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: "700",
            color: c().onSurface,
          }}
        >
          {position}
        </Text>
        <IconButton
          testID="similar-next"
          accessibilityLabel="下一项"
          variant="standard"
          disabled={!props.canNext}
          onPress={() => props.onMove?.(1)}
        >
          <VenireGlyph name="chevron_right" size={18} color={c().onSurface} />
        </IconButton>
      </View>
    </View>
  );
}

export function Tree__SimilarityState__status(props: {
  readonly scanning?: boolean;
  readonly incomplete?: boolean;
  readonly scanned?: number;
  readonly locked?: boolean;
  readonly onRetry?: () => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const scanned = props.scanned ?? 0;
  if (!props.scanning && !props.incomplete && scanned === 0) {
    return null;
  }
  const message = props.scanning
    ? `正在扫描本地收藏（已处理 ${scanned} 项）...`
    : props.incomplete
    ? "部分作品索引失败，可重试补全。"
    : `扫描完成，共处理 ${scanned} 项。`;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 10,
        paddingVertical: 6,
      }}
    >
      <Text style={{ flex: 1, fontSize: 12.5, color: c().onSurfaceVariant }}>
        {message}
      </Text>
      {props.incomplete && !props.scanning ? (
        <Button
          variant="text"
          size="small"
          disabled={props.locked}
          label="重试"
          onPress={props.onRetry}
        />
      ) : null}
    </View>
  );
}

export function Tree__SimilarityState__empty(props: {
  readonly mode: SimilarityMode;
  readonly error?: boolean;
  readonly saveFailed?: boolean;
  readonly start?: boolean;
  readonly scanning?: boolean;
  readonly incomplete?: boolean;
  readonly locked?: boolean;
  readonly onRetry?: () => void;
  readonly onSync?: () => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const title = props.error
    ? props.saveFailed
      ? "保存判定失败，请重试"
      : "加载相似记录失败"
    : props.start
    ? "尚未建立相似索引"
    : props.mode === "library"
    ? "暂无合并分组"
    : props.mode === "resolved"
    ? "暂无历史判定记录"
    : "没有待审阅的相似收藏";

  const showAction =
    props.error || (props.start && !props.scanning && !props.incomplete);

  return (
    <Card variant="filled" radius={20} containerColor="surfaceContainerLow">
      <View
        style={{
          alignItems: "center",
          rowGap: 12,
          paddingHorizontal: 24,
          paddingVertical: 32,
        }}
      >
        <VenireGlyph
          name={props.error ? "error" : props.start ? "image" : "check"}
          size={28}
          color={props.error ? c().error : c().onSurfaceVariant}
        />
        <Text
          style={{
            fontSize: 14,
            fontWeight: "600",
            color: c().onSurface,
            textAlign: "center",
          }}
        >
          {title}
        </Text>
        {showAction ? (
          <Button
            variant="filled"
            size="small"
            disabled={props.locked}
            label={props.error ? "重试" : "开始扫描"}
            onPress={props.error ? props.onRetry : props.onSync}
          />
        ) : null}
      </View>
    </Card>
  );
}

export function Tree__SimilarityState__picture(props: {
  readonly item: SimilarityImageItem;
  readonly height?: number;
  readonly onZoom?: (item: SimilarityImageItem) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const title = (props.item.title ?? "").trim();
  const source = `${props.item.source} #${props.item.work}`;
  const page = `第 ${props.item.page + 1} 页`;
  const label = `${source} · ${page}`;

  return (
    <View style={{ rowGap: 8 }}>
      <Card
        variant="filled"
        radius={16}
        containerColor="surfaceContainerHigh"
        onPress={() => props.onZoom?.(props.item)}
      >
        <View
          style={{
            height: props.height ?? 220,
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          {props.item.imageUri ? (
            <Image
              source={{ uri: props.item.imageUri }}
              style={{ width: "100%", height: "100%" }}
              resizeMode="contain"
            />
          ) : (
            <VenireGlyph name="image" size={28} color={c().onSurfaceVariant} />
          )}
        </View>
      </Card>
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
        <Text
          style={{
            flex: 1,
            fontSize: 13,
            fontWeight: "600",
            color: c().onSurface,
          }}
          numberOfLines={1}
        >
          {title.length === 0 ? source : title}
        </Text>
        <IconButton
          testID={`similar-zoom-${props.item.id}`}
          accessibilityLabel={`放大查看 ${label}`}
          variant="standard"
          onPress={() => props.onZoom?.(props.item)}
        >
          <VenireGlyph name="zoom_in" size={16} color={c().onSurfaceVariant} />
        </IconButton>
      </View>
      <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }} numberOfLines={2}>
        {title.length === 0 ? page : label}
      </Text>
    </View>
  );
}

export function Tree__SimilarityState__picture_zoom(props: {
  readonly item: SimilarityImageItem | null;
  readonly onClose?: () => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  if (!props.item) {
    return null;
  }
  const label = `${props.item.source} #${props.item.work} · 第 ${props.item.page + 1} 页`;
  return (
    <Card variant="elevated" radius={24} containerColor="surfaceContainerHigh">
      <View
        testID="similar-zoom-dialog"
        style={{ padding: 16, rowGap: 12, maxWidth: 920 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
          <Text
            style={{
              flex: 1,
              fontSize: 14,
              fontWeight: "700",
              color: c().onSurface,
            }}
            numberOfLines={1}
          >
            {label}
          </Text>
          <IconButton
            accessibilityLabel="关闭预览"
            variant="standard"
            onPress={props.onClose}
          >
            <VenireGlyph name="close" size={18} color={c().onSurface} />
          </IconButton>
        </View>
        <View
          style={{
            minHeight: 280,
            maxHeight: 560,
            borderRadius: 16,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c().surfaceContainer,
          }}
        >
          {props.item.imageUri ? (
            <Image
              source={{ uri: props.item.imageUri }}
              style={{ width: "100%", height: "100%" }}
              resizeMode="contain"
            />
          ) : (
            <VenireGlyph name="image" size={32} color={c().onSurfaceVariant} />
          )}
        </View>
      </View>
    </Card>
  );
}

export function Tree__SimilarityState__gallery(props: {
  readonly rows: readonly SimilarityImageItem[];
  readonly offset: number;
  readonly cursor: number;
  readonly hasNext?: boolean;
  readonly locked?: boolean;
  readonly onOpenMembers?: (ids: readonly string[]) => void;
  readonly onZoom?: (item: SimilarityImageItem) => void;
  readonly onMove?: (step: -1 | 1) => void;
}) {
  return (
    <View style={{ rowGap: 16, paddingTop: 8 }}>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <Each of={props.rows} key={(row) => `sim-gal-${row.id}`}>
          {(row) => (
            <View style={{ width: 204, rowGap: 8 }}>
              <Tree__SimilarityState__picture
                item={row()}
                height={180}
                onZoom={props.onZoom}
              />
              {row().members && row().members!.length > 0 ? (
                <Button
                  variant="tonal"
                  size="small"
                  disabled={props.locked}
                  label={`查看成员 (${row().members!.length})`}
                  onPress={() => props.onOpenMembers?.(row().members!)}
                />
              ) : null}
            </View>
          )}
        </Each>
      </View>
      {(props.offset > 0 || props.hasNext) ? (
        <Tree__SimilarityState__pager
          mode="library"
          offset={props.offset}
          cursor={props.cursor}
          canPrev={!props.locked && props.offset > 0}
          canNext={!props.locked && Boolean(props.hasNext)}
          onMove={props.onMove}
        />
      ) : null}
    </View>
  );
}

export function Tree__SimilarityState__compare(props: {
  readonly mode: SimilarityMode;
  readonly pair: SimilarityPairItem;
  readonly offset: number;
  readonly cursor: number;
  readonly pendingCount?: number;
  readonly canPrev?: boolean;
  readonly canNext?: boolean;
  readonly locked?: boolean;
  readonly onMove?: (step: -1 | 1) => void;
  readonly onDecide?: (pair: SimilarityPairItem, decision: SimilarityDecision) => void;
  readonly onZoom?: (item: SimilarityImageItem) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const pending = props.mode === "pending";
  const act = (decision: SimilarityDecision) => () => {
    if (!props.locked) props.onDecide?.(props.pair, decision);
  };

  return (
    <View style={{ rowGap: 12 }}>
      <Tree__SimilarityState__pager
        mode={props.mode}
        pair={props.pair}
        offset={props.offset}
        cursor={props.cursor}
        pendingCount={props.pendingCount}
        canPrev={props.canPrev}
        canNext={props.canNext}
        onMove={props.onMove}
      />
      <View style={{ flexDirection: "row", alignItems: "flex-start", columnGap: 16 }}>
        <View style={{ flex: 1 }}>
          <Tree__SimilarityState__picture
            item={props.pair.left}
            height={280}
            onZoom={props.onZoom}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Tree__SimilarityState__picture
            item={props.pair.right}
            height={280}
            onZoom={props.onZoom}
          />
        </View>
      </View>
      {pending ? (
        <View style={{ rowGap: 12 }}>
          <View style={{ flexDirection: "row", columnGap: 16 }}>
            <View style={{ flex: 1, alignItems: "center" }}>
              <Button
                testID={`similar-left-${props.pair.a}-${props.pair.b}`}
                variant="outlined"
                size="small"
                disabled={props.locked}
                label={DECISION_LABELS.left}
                onPress={act("left")}
              />
            </View>
            <View style={{ flex: 1, alignItems: "center" }}>
              <Button
                testID={`similar-right-${props.pair.a}-${props.pair.b}`}
                variant="outlined"
                size="small"
                disabled={props.locked}
                label={DECISION_LABELS.right}
                onPress={act("right")}
              />
            </View>
          </View>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <Button
              testID={`similar-group-${props.pair.a}-${props.pair.b}`}
              variant="filled"
              size="small"
              disabled={props.locked}
              label={DECISION_LABELS.group}
              onPress={act("group")}
            />
            <Button
              testID={`similar-both-${props.pair.a}-${props.pair.b}`}
              variant="tonal"
              size="small"
              disabled={props.locked}
              label={DECISION_LABELS.both}
              onPress={act("both")}
            />
            <Button
              testID={`similar-unrelated-${props.pair.a}-${props.pair.b}`}
              variant="text"
              size="small"
              disabled={props.locked}
              label={DECISION_LABELS.unrelated}
              onPress={act("unrelated")}
            />
          </View>
        </View>
      ) : (
        <View style={{ alignItems: "center" }}>
          <Button
            testID={`similar-pending-${props.pair.a}-${props.pair.b}`}
            variant="tonal"
            size="small"
            disabled={props.locked}
            label={DECISION_LABELS.pending}
            onPress={act("pending")}
          />
        </View>
      )}
      <Text
        style={{
          fontSize: 11.5,
          color: c().onSurfaceVariant,
          textAlign: "center",
        }}
      >
        所有相似计算均在本地完成，不上传图片。
      </Text>
    </View>
  );
}

export function Tree__SimilarityState_build(props: PtiloSimilarityPageProps) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const localMode = signal<SimilarityMode>(props.mode ?? "pending");
  const mode = () => props.mode ?? localMode();
  const locked = () => Boolean(props.busy || props.scanning);
  const rows = () => props.rows ?? [];
  const offset = () => props.offset ?? 0;
  const cursor = () => props.cursor ?? 0;
  const isGallery = () => mode() === "library";
  const hasMembers = () => (props.members?.length ?? 0) > 0;
  const activePair = () => {
    const list = rows();
    if (isGallery() || list.length === 0) return undefined;
    const idx = Math.max(0, Math.min(cursor(), list.length - 1));
    return list[idx] as SimilarityPairItem;
  };
  const canPrev = () =>
    !locked() &&
    !props.error &&
    rows().length > 0 &&
    (offset() > 0 || (!isGallery() && cursor() > 0));
  const canNext = () =>
    !locked() &&
    !props.error &&
    rows().length > 0 &&
    (Boolean(props.hasNext) || (!isGallery() && cursor() + 1 < rows().length));

  const handleSelectMode = (next: SimilarityMode) => {
    if (locked() || hasMembers()) return;
    localMode.set(next);
    props.onSelectMode?.(next);
  };

  return (
    <View
      testID="ptilo-similarity-page"
      style={{
        flex: 1,
        backgroundColor: c().surface,
        paddingHorizontal: props.wide ? 24 : 12,
        paddingBottom: 20,
      }}
    >
      <View style={{ width: "100%", maxWidth: 1184, alignSelf: "center", flex: 1 }}>
        <Tree__SimilarityState__header
          wide={props.wide}
          mode={mode()}
          locked={locked()}
          hasMembers={hasMembers()}
          memberCount={props.members?.length}
          indexedCount={props.indexedCount}
          pendingCount={props.pendingCount}
          onBack={props.onBack}
          onReturnToLibrary={props.onReturnToLibrary}
          onSelectMode={handleSelectMode}
          onSync={props.onSync}
        />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ rowGap: 10, paddingBottom: 24 }}>
          <Tree__SimilarityState__status
            scanning={props.scanning}
            incomplete={props.incomplete}
            scanned={props.scanned}
            locked={locked()}
            onRetry={props.onRetry}
          />
          {!props.busy ? (
            props.error || rows().length === 0 ? (
              <View style={{ paddingTop: 32 }}>
                <Tree__SimilarityState__empty
                  mode={mode()}
                  error={props.error}
                  saveFailed={props.saveFailed}
                  start={props.indexedCount === 0 && !hasMembers()}
                  scanning={props.scanning}
                  incomplete={props.incomplete}
                  locked={locked()}
                  onRetry={props.onRetry}
                  onSync={props.onSync}
                />
              </View>
            ) : isGallery() ? (
              <Tree__SimilarityState__gallery
                rows={rows() as readonly SimilarityImageItem[]}
                offset={offset()}
                cursor={cursor()}
                hasNext={props.hasNext}
                locked={locked()}
                onOpenMembers={props.onOpenMembers}
                onZoom={props.onZoom}
                onMove={props.onMove}
              />
            ) : activePair() ? (
              <Tree__SimilarityState__compare
                mode={mode()}
                pair={activePair()!}
                offset={offset()}
                cursor={cursor()}
                pendingCount={props.pendingCount}
                canPrev={canPrev()}
                canNext={canNext()}
                locked={locked()}
                onMove={props.onMove}
                onDecide={props.onDecide}
                onZoom={props.onZoom}
              />
            ) : null
          ) : null}
          {props.zoomedItem ? (
            <Tree__SimilarityState__picture_zoom
              item={props.zoomedItem}
              onClose={props.onCloseZoom}
            />
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
}
