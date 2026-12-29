import { View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { RossiReaderWithDetail } from "../../../packages/reader-kit/src/rossi/RossiReaderWithDetail";
import type { RossiReaderPageMeta } from "../../../packages/reader-kit/src/rossi/rossi_reader_contract";

export const R65_SAMPLE_PAGES: readonly RossiReaderPageMeta[] = Array.from(
  { length: 12 },
  (_, i) => ({
    id: `r65-sample-${i}`,
    index: i,
    title: `第 ${i + 1} 页 · Roselle 采样`,
    fileName: `page_${String(i + 1).padStart(3, "0")}.webp`,
    width: 1440,
    height: 2048,
    fileSizeBytes: 1_240_000 + i * 18_500,
    format: "webp",
    artistName: "Venire Sample Artist",
    tags: ["rossi", "roselle", "nsh61"],
  }),
);

export interface RossiReaderParityHarnessProps {
  readonly width?: number;
  readonly height?: number;
  readonly appearance?: "dark" | "light";
  readonly isPhone?: boolean;
  readonly initialDetailOpen?: boolean;
}

export function RossiReaderParityHarness(props: RossiReaderParityHarnessProps = {}) {
  const width = props.width ?? 1280;
  const height = props.height ?? 800;
  const appearance = props.appearance ?? "dark";
  const isPhone = props.isPhone ?? width < 520;

  return (
    <VenireExpressiveThemeProvider appearanceOverride={appearance}>
      <View
        testID="r65-rossi-reader-harness-root"
        style={{ width, height }}
      >
        <RossiReaderWithDetail
          title="Roselle / Rossi NSH Reader R65"
          subtitle="预加载窗口 · 隔离缩放 · 顶底栏 · 进详情闭环"
          pages={R65_SAMPLE_PAGES}
          epoch={1}
          initialPageIndex={2}
          viewportWidth={width}
          viewportHeight={height}
          isPhone={isPhone}
          safeAreaBottom={isPhone ? 20 : 0}
          initialDetailOpen={props.initialDetailOpen ?? false}
          externalActions={[
            { id: "source", label: "Pixiv", active: true },
          ]}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

export default RossiReaderParityHarness;
