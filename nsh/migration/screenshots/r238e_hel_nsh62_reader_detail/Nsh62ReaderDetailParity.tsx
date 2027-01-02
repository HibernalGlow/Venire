import { mount, View, windowSize } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { RossiReaderWithDetail } from "../../../packages/reader-kit/src/rossi/RossiReaderWithDetail";
import type { PtiloDetailSidebarMode } from "../../../packages/venire-ui/src/components/detail/detail_sidebar_modes_contract";
import type { RossiReaderPageMeta } from "../../../packages/reader-kit/src/rossi/rossi_reader_contract";

const SAMPLE_PAGES: readonly RossiReaderPageMeta[] = [
  {
    id: "p-01",
    index: 0,
    title: "第一话 封面原画",
    fileName: "ch01_001.avif",
    width: 2400,
    height: 3600,
    fileSizeBytes: 2_621_440,
    format: "avif",
    artistName: "Sample Artist",
    tags: ["封面", "彩页", "原画"],
    sourceUrl: "works/42/p1",
    bookmarked: true,
  },
  {
    id: "p-02",
    index: 1,
    title: "第一话 第二页",
    fileName: "ch01_002.avif",
    width: 2400,
    height: 3600,
    fileSizeBytes: 1_945_600,
    format: "avif",
    artistName: "Sample Artist",
    tags: ["正篇", "线稿"],
    sourceUrl: "works/42/p2",
    bookmarked: false,
  },
  {
    id: "p-03",
    index: 2,
    title: "第一话 跨页",
    fileName: "ch01_003.avif",
    width: 4800,
    height: 3400,
    fileSizeBytes: 4_194_304,
    format: "avif",
    artistName: "Sample Artist",
    tags: ["跨页", "高清"],
    sourceUrl: "works/42/p3",
    bookmarked: false,
  },
];

export interface Nsh62ReaderDetailParityProps {
  readonly mode?: PtiloDetailSidebarMode;
  readonly isPhone?: boolean;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
  readonly initialDetailOpen?: boolean;
}

export function Nsh62ReaderDetailParity(props: Nsh62ReaderDetailParityProps = {}) {
  const effectiveWidth = () => props.viewportWidth ?? windowSize().width;
  const effectiveHeight = () => props.viewportHeight ?? windowSize().height;

  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark" containerColor="surface">
      <View testID="nsh62-parity-root" class="flex-1 w-full h-full">
        <RossiReaderWithDetail
          title="NSH-62 Reader 图片详情"
          subtitle="第一章 · 共 3 页"
          pages={SAMPLE_PAGES}
          initialPageIndex={0}
          initialDetailMode={props.mode ?? "dockedRight"}
          initialDetailOpen={props.initialDetailOpen ?? true}
          isPhone={props.isPhone}
          viewportWidth={effectiveWidth()}
          viewportHeight={effectiveHeight()}
          safeAreaTop={0}
          bookmarkedIds={["p-01"]}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

export default Nsh62ReaderDetailParity;

mount(Nsh62ReaderDetailParity);
