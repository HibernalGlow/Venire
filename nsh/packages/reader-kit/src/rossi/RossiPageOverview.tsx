import { cleanup, effect, List, Overlay, reduceMotion, signal, Text, View, type ListRef } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip, Icon, IconButton, TextField } from "nsh-m3";
import { CHECK_CIRCLE, CLOSE, DASHBOARD, SEARCH, VIEW_AGENDA, VIEW_LIST } from "nsh-m3/icons/rounded";
import { ReaderPreview } from "venire-reader";
import { useVenireMotionRole } from "../../../venire-ui/src/components/expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../../../venire-ui/src/components/expressive/VenireSuperellipseButtons";
import { detailHexAlpha } from "../../../venire-ui/src/components/detail/detail_tokens";
import { readerLabel } from "./rossi_reader_i18n";
import { RossiPageBadge, RossiPageThumbnail } from "./RossiPageThumbnail";
import type { PreviewRequests } from "./rossi_preview_requests";

type Mode = "previewGrid" | "previewDetails" | "previewList";
const modes = [
  ["previewGrid", DASHBOARD], ["previewDetails", VIEW_AGENDA], ["previewList", VIEW_LIST],
] as const;

export interface OverviewChapters {
  current: string;
  title: string;
  items: readonly {chapterId: string; title: string}[];
  select: (index: number) => void;
}

interface OverviewProps {
  session: number;
  request: PreviewRequests;
  width: number;
  height: number;
  mobile: boolean;
  bottom: number;
  page: number;
  total: number;
  order: readonly number[];
  chapters?: OverviewChapters;
  close: () => void;
  select: (position: number) => void;
}

// Rossi reader_page_overview_sheet.dart + PageListCard. Keep the query result
// native and project only the rows requested by the virtual list.
export function RossiPageOverview(props: OverviewProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const mode = signal<Mode>("previewGrid");
  const chapters = signal(false);
  const query = signal("");
  const jump = signal("");
  const matches = signal<readonly number[] | null>(null);
  const list = signal<ListRef | null>(null);
  const chapterList = signal<ListRef | null>(null);
  let scrollY = 0;
  let maxScrollY = -1;
  let chapterScrollY = 0;
  let chapterMaxScrollY = -1;
  const compact = () => props.width < 600;
  const motion = useVenireMotionRole(props.mobile ? "overlaySheet" : "overlayDialog");
  const entered = signal(false);
  const transition = () => !entered() && !reduceMotion() && motion().enableSpatialTransform;
  const width = () => Math.min(780, props.width);
  const height = () => props.height * (compact() ? 0.84 : 0.82);
  const columns = () => mode() === "previewGrid"
    ? Math.max(3, Math.min(6, Math.floor((width() - 32) / 112))) : 1;
  const tileHeight = () => Math.round(((width() - 32 - (columns() - 1) * 8) / columns()) / 0.68);
  const rowHeight = () => mode() === "previewGrid" ? tileHeight() : mode() === "previewDetails" ? 60 : 40;
  const filtering = () => Boolean(query().trim());
  const valid = () => /^\d+$/.test(jump().trim()) && Number(jump()) > 0 && Number(jump()) <= props.total;
  const submit = () => { if (valid()) props.select(Number(jump()) - 1); };
  const close = () => chapters() ? chapters.set(false) : props.close();
  const wheelStepY = (e: { delta?: { y?: number }; deltaMode?: string }) => {
    const raw = e.delta?.y ?? 0;
    if (Math.abs(raw) < 0.01) return 0;
    if (e.deltaMode === "lines") return raw * 40;
    if (e.deltaMode === "pages") return raw * Math.max(120, height() * 0.85);
    return raw;
  };
  const handleListWheel = (e: { delta?: { y?: number }; deltaMode?: string }) => {
    const step = wheelStepY(e);
    if (!step) return;
    const estRows = Math.ceil(rows().length / Math.max(1, columns()));
    const estMax = Math.max(0, estRows * (rowHeight() + (columns() > 1 ? 8 : 4)) + 16 - Math.max(120, height() - 180));
    const limit = maxScrollY >= 0 ? maxScrollY : estMax;
    const next = Math.max(0, Math.min(limit, scrollY + step));
    if (next === scrollY) return;
    scrollY = next;
    list()?.scrollToOffset({ offset: next, animated: false });
  };
  const handleChapterWheel = (e: { delta?: { y?: number }; deltaMode?: string }) => {
    const step = wheelStepY(e);
    if (!step) return;
    const estMax = Math.max(0, (props.chapters?.items.length ?? 0) * 44 - Math.max(120, height() - 120));
    const limit = chapterMaxScrollY >= 0 ? chapterMaxScrollY : estMax;
    const next = Math.max(0, Math.min(limit, chapterScrollY + step));
    if (next === chapterScrollY) return;
    chapterScrollY = next;
    chapterList()?.scrollToOffset({ offset: next, animated: false });
  };

  effect(() => {
    const text = query().trim();
    const id = props.session;
    void props.order;
    matches.set(null);
    if (!text) return;
    let live = true;
    const timer = setTimeout(() => {
      void ReaderPreview.filterPages(id, text).then(
        value => { if (live) matches.set(value); },
        () => { if (live) matches.set([]); },
      );
    }, 120);
    cleanup(() => { live = false; clearTimeout(timer); });
  });

  const rows = () => {
    const result = matches();
    const id = props.session;
    const order = props.order;
    const filtered = filtering();
    return {
      length: filtered ? result?.[1] ?? 0 : props.total,
      at(index: number) {
        const position = filtered ? ReaderPreview.matchPosition(id, result![0], index) : index;
        return { position, source: order[position] ?? position };
      },
    };
  };
  effect(() => {
    columns();
    mode();
    if (filtering() && !matches()?.[1]) return;
    maxScrollY = -1;
    list()?.scrollToIndex({index: filtering() ? 0 : props.page, viewPosition: 0.5, animated: false});
  });

  const pageList = () => (
    <List ref={ref => list.set(ref)} testID="rossi-overview-pages" class="flex-1"
      each={rows()} keyExtractor={row => String(row.source)}
      initialScrollIndex={filtering() ? 0 : props.page}
      numColumns={columns()} estimatedItemSize={rowHeight() + (columns() > 1 ? 8 : 4)}
      onScroll={e => {
        scrollY = e.offset.y ?? 0;
        if (e.contentSize && e.size) maxScrollY = Math.max(0, e.contentSize.height - e.size.height);
      }}
      onWheel={handleListWheel}
      contentClass={columns() > 1 ? "p-[8px] gap-[8px]" : "p-[6px] gap-[4px]"}>
      {row => {
        const pos = () => row().position;
        const active = () => pos() === props.page;
        const grid = () => mode() === "previewGrid";
        const details = () => mode() === "previewDetails";
        const name = () => ReaderPreview.pageName(props.session, row().source)
          || readerLabel("previewPage", {page: pos() + 1});
        return (
          <View testID={`rossi-overview-page-${pos()}`} role="button" focusable
            accessibilityLabel={readerLabel("progress", {page: pos() + 1, total: props.total})}
            accessibilityState={{selected: active()}}
            onPress={() => { if (pos() >= 0) props.select(pos()); }}
            class="relative flex-row items-center overflow-hidden"
            focusVisibleStyle={{borderColor: colors().primary, borderWidth: 2}}
            style={{
              height: rowHeight(), borderRadius: grid() ? active() ? 14 : 10 : details() ? 6 : 8,
              paddingHorizontal: grid() ? 0 : details() ? 6 : 8, columnGap: grid() ? 0 : 8,
              borderColor: active() ? details() ? detailHexAlpha(colors().primary, 0.5) : colors().primary
                : detailHexAlpha(colors().outlineVariant, 0.35),
              borderWidth: grid() ? active() ? 2.2 : 1 : details() && active() ? 1 : 0,
              backgroundColor: grid() ? colors().surfaceContainer : active()
                ? details() ? detailHexAlpha(colors().primaryContainer, 0.25) : colors().secondaryContainer
                : colors().surfaceContainerLowest,
            }}>
            {mode() !== "previewList" ?
              <View class="items-center justify-center"
                style={{width: grid() ? "100%" : 42, height: grid() ? "100%" : 56}}>
                <RossiPageThumbnail session={props.session} request={props.request}
                  sourcePage={row().source} contain={!grid()} />
              </View> : null}
            {grid() ? (
              <RossiPageBadge active={active()} number={pos() + 1} overview />
            ) : (
              <>
                <Text class="flex-1 truncate" style={{
                  fontSize: details() ? 12 : 11, fontWeight: active() && details() ? "700" : "400",
                  color: active() ? details() ? colors().primary : colors().onSecondaryContainer : colors().onSurface,
                }}>
                  {`#${pos() + 1}  ${name()}`}
                </Text>
                {active() ? details() ?
                  <Text class="text-[9px] font-bold px-[5px] py-[2px] rounded-[4px]"
                    style={{backgroundColor: colors().primary, color: colors().onPrimary}}>
                    {readerLabel("previewCurrent")}
                  </Text> : <Icon source={CHECK_CIRCLE} size={14} color="onSecondaryContainer" /> : null}
              </>
            )}
          </View>
        );
      }}
    </List>
  );

  return (
    <Overlay onCancel={close} style={{left:0, right:0, top:0, bottom:0}}>
      <View class="flex-1 items-center" style={{justifyContent: compact() ? "flex-end" : "center"}}>
        <View class="absolute inset-0" style={{backgroundColor: detailHexAlpha(colors().scrim,0.36)}}
          onPress={close} accessibilityLabel={readerLabel("closePanel")} />
        <Card testID="reader-page-overview-sheet" variant="filled" radius={28}
          containerColor="surfaceContainerLow" onLayout={() => entered.set(true)}
          style={{
            width: width(), height: height(), overflow: "hidden",
            borderBottomLeftRadius: compact() ? 0 : 28, borderBottomRightRadius: compact() ? 0 : 28,
            transitionProperty: "transform", transitionTimingFunction: "ease-out",
            transitionDuration: reduceMotion() ? 0 : motion().durationMs,
            transform: [{translateY: transition() ? compact() ? height() : motion().slideDistance : 0},
              {scale: transition() && !compact() ? motion().enterScale : 1}],
          }}>
          <View class="flex-1 flex-col px-[16px]" style={{paddingBottom: 8 + props.bottom, paddingTop: compact() ? 10 : 14}}>
            {compact() ? <View class="self-center w-[36px] h-[4px] rounded-full mb-[6px]"
              style={{backgroundColor:colors().outlineVariant}} /> : null}
            <View class="flex-row items-center gap-[8px] mb-[8px]">
              <Text class="font-bold truncate" style={{fontSize: width() < 400 ? 17 : 22, color:colors().onSurface, flexShrink:1}}>
                {readerLabel(chapters() ? "previewChapters" : "previewTitle")}
              </Text>
              <View class="rounded-full px-[10px] py-[4px]" style={{backgroundColor: colors().secondaryContainer}}>
                <Text class="text-[12px] font-semibold" style={{color: colors().onSecondaryContainer}}>
                  {`${props.page + 1} / ${props.total}`}
                </Text>
              </View>
              <View class="flex-1" />
              {props.chapters ? width() >= 550 ?
                <Chip label={props.chapters.title || readerLabel("previewChapters")} style={{maxWidth:160}}
                  leadingIcon={<Icon source={VIEW_LIST} size={15} />} onPress={() => chapters.update(v => !v)} /> :
                <IconButton size={32} selected={chapters()} onPress={() => chapters.update(v => !v)}
                  accessibilityLabel={readerLabel("previewChapters")}><Icon source={VIEW_LIST} size={18} /></IconButton> : null}
              {!chapters() ? <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
                {modes.map(([key, icon], idx) => (
                  <VenireSuperellipseConnectedItem
                    index={idx}
                    count={modes.length}
                    size={36}
                    outerRadius={18}
                    testID={`rossi-overview-${key}`}
                    label=""
                    selected={mode() === key}
                    style={{ width: width() < 360 ? 30 : 36, paddingHorizontal: 0 }}
                    accessibilityLabel={readerLabel(key)}
                    onPress={() => mode.set(key)}
                    leadingIcon={<Icon source={icon} size={17} />}
                  />
                ))}
              </VenireSuperellipseConnectedGroup> : null}
              <IconButton testID="reader-page-overview-close" size={40} variant="tonal" style={{backgroundColor: colors().primaryContainer}}
                onPress={props.close} accessibilityLabel={readerLabel("closePanel")}><Icon source={CLOSE} color="onPrimaryContainer" size={19} /></IconButton>
            </View>
            {chapters() && props.chapters ? (
              <List ref={ref => chapterList.set(ref)} class="flex-1" each={props.chapters.items} keyExtractor={ch => ch.chapterId} estimatedItemSize={44}
                onScroll={e => {
                  chapterScrollY = e.offset.y ?? 0;
                  if (e.contentSize && e.size) chapterMaxScrollY = Math.max(0, e.contentSize.height - e.size.height);
                }}
                onWheel={handleChapterWheel}>
                {(ch, i) => <Button variant={ch().chapterId === props.chapters?.current ? "tonal" : "text"}
                  label={ch().title} onPress={() => { props.close(); props.chapters?.select(i()); }} />}
              </List>
            ) : (
              <>
                <View class="flex-row items-center gap-[8px]">
                  <TextField testID="rossi-overview-filter" size={38} containerColor="surfaceContainerHigh" style={{flex:1, minWidth:0}}
                    leadingIcon={<Icon source={SEARCH} size={17} />}
                    trailingIcon={query() ? <IconButton size={30} variant="text" accessibilityLabel={readerLabel("previewClear")}
                      onPress={() => query.set("")}><Icon source={CLOSE} size={16} /></IconButton> : null}
                    placeholder={readerLabel("previewFilter")} value={query()} onChange={e => query.set(e.value)} />
                  <TextField testID="rossi-overview-jump" size={38} containerColor="surfaceContainerHigh" style={{width:68}}
                    keyboardType="number-pad" placeholder={readerLabel("previewNumber")} value={jump()} onChange={e => jump.set(e.value)} onSubmit={submit} />
                  <Button label={readerLabel("confirm")} size={38} variant="tonal" onPress={submit} disabled={!valid()} />
                </View>
                {props.total >= 8 && height() > 300 ? (
                  <ButtonGroup variant="connected" spacing={2} size={32} class="w-full mt-[8px]">
                    {[0,25,50,75,100].map(pct =>
                      <ButtonGroupItem class="flex-1" label={pct === 0 ? readerLabel("previewFirst")
                        : pct === 100 ? readerLabel("previewLast") : pct + "%"}
                        selected={(pct === 0 || pct === 100) && props.page === ReaderPreview.anchor(props.total, pct)}
                        onPress={() => props.select(ReaderPreview.anchor(props.total, pct))} />)}
                  </ButtonGroup>
                ) : null}
                <Card variant="filled" containerColor="surfaceContainerLowest" radius={12}
                  class="flex-1 mt-[10px] overflow-hidden" style={{marginHorizontal:-8}}>
                  {filtering() && !matches()?.[1] ?
                    <Text class="p-[16px] text-[12px]" style={{color:colors().onSurfaceVariant}}>
                      {readerLabel(!matches() ? "loading" : matches()?.length ? "previewEmpty" : "failed")}
                    </Text> : pageList()}
                </Card>
              </>
            )}
          </View>
        </Card>
      </View>
    </Overlay>
  );
}
