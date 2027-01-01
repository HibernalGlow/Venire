import { signal, View } from "nsh";
import { ThemeProvider } from "nsh-m3";
import {
  VenireExpressiveThemeProvider,
  useVenireExpressiveTheme,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { RossiReaderTopBar } from "../../../packages/reader-kit/src/rossi/RossiReaderTopBar";
import { RossiReaderBottomBar } from "../../../packages/reader-kit/src/rossi/RossiReaderBottomBar";
import type { RossiReaderPanelId } from "../../../packages/reader-kit/src/rossi/rossi_reader_contract";

const SAMPLE_PAGES = Array.from({ length: 12 }, (_, i) => ({
  id: `nsh61-${i}`,
  index: i,
  title: `第 ${i + 1} 页`,
  fileName: `page_${String(i + 1).padStart(3, "0")}.webp`,
}));

export interface RossiBarsParityProps {
  readonly width?: number;
  readonly height?: number;
  readonly appearance?: "dark" | "light";
  readonly activePanel?: RossiReaderPanelId | null;
  readonly showThumbnailStrip?: boolean;
  readonly rtl?: boolean;
}

function RossiBarsParityInner(props: RossiBarsParityProps) {
  const width = props.width ?? 1920;
  const height = props.height ?? 1209;
  const theme = useVenireExpressiveTheme();
  const panel = signal<RossiReaderPanelId | null>(props.activePanel ?? null);
  const page = signal(2);
  const thumbs = signal(props.showThumbnailStrip ?? true);
  const rtl = signal(props.rtl ?? true);
  const doublePage = signal(false);
  const layoutMode = signal<"paged" | "vertical">("paged");

  return (
    <View
      testID="r241c-rossi-bars-root"
      class="flex-col justify-between"
      style={{
        width,
        height,
        paddingTop: 12,
        paddingBottom: 12,
        backgroundColor: theme().colors.surfaceContainerLowest,
      }}
    >
      <RossiReaderTopBar
        title="Roselle / Rossi Reader NSH-61"
        subtitle="第 3 / 12 页 · 顶栏底栏实测"
        currentPage={page()}
        totalPages={SAMPLE_PAGES.length}
        availableWidth={width}
        layoutMode={layoutMode()}
        doublePage={doublePage()}
        rtl={rtl()}
        activePanel={panel()}
        externalActions={[{ id: "source", label: "Pixiv", active: true }]}
        onTogglePanel={(next) => panel.set(next)}
        onLayoutModeChange={(m) => layoutMode.set(m)}
        onToggleDoublePage={() => doublePage.update((v) => !v)}
        onToggleRtl={() => rtl.update((v) => !v)}
        onRotateStep={() => {}}
        onResetRotation={() => {}}
        onFitModeChange={() => {}}
        onDownload={() => {}}
        onTogglePinTop={() => {}}
      />

      <RossiReaderBottomBar
        pages={SAMPLE_PAGES}
        currentPage={page()}
        viewportWidth={width}
        rtl={rtl()}
        showThumbnailStrip={thumbs()}
        safeAreaBottom={width < 600 ? 20 : 0}
        onPageChange={(idx) => page.set(idx)}
        onToggleThumbnailStrip={() => thumbs.update((v) => !v)}
        onTogglePinBottom={() => {}}
        onToggleBookmark={() => {}}
        onOpenOverview={() => {}}
        onOpenSettings={() => {}}
      />
    </View>
  );
}

export function RossiBarsParity(props: RossiBarsParityProps = {}) {
  const appearance = props.appearance ?? "dark";
  return (
    <ThemeProvider appearance={appearance}>
      <VenireExpressiveThemeProvider mode={appearance} seed="ptiloSage">
        <RossiBarsParityInner {...props} />
      </VenireExpressiveThemeProvider>
    </ThemeProvider>
  );
}

export default RossiBarsParity;
