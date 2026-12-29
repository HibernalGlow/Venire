import { mount, signal, Text, View } from "nsh";
import { setLocale } from "nsh/i18n";
import { RossiReaderTopBar } from "../src/rossi/RossiReaderTopBar";
import { RossiReaderBottomBar } from "../src/rossi/RossiReaderBottomBar";
import type { ReaderSettings } from "../src/rossi/rossi_native_session";
import type { RossiReaderPanelId } from "../src/rossi/rossi_reader_contract";

// Headless component fixture. Supply the same low-frequency snapshot shape as
// the native renderer without opening a book or requiring a GPU surface.
function Chrome() {
  setLocale("en");
  const panel = signal<RossiReaderPanelId | null>(null);
  const settings = signal<ReaderSettings>({
    session: 1, mode: "paged", direction: "ltr", fit: "original", zoom: 1,
    sort: "original", rotation: 0, intervalMs: 0, paused: false,
  });
  const action = signal("");
  const fixture = (patch: Partial<ReaderSettings>) => settings.update(s => ({ ...s, ...patch }));
  return (
    <View class="flex-1">
      <RossiReaderTopBar title="Local" currentPage={0} totalPages={3} availableWidth={720}
        activePanel={panel()} nativeSettings={settings()} onTogglePanel={panel.set}
        layoutMode="paged" doublePage={false} rtl={false} fitMode={settings().fit}
        onLayoutModeChange={mode => fixture({ mode })}
        onToggleDoublePage={() => fixture({ mode: "double" })}
        onToggleRtl={() => fixture({ direction: "rtl" })}
        onRotateStep={() => fixture({ rotation: 90 })}
        onResetRotation={() => fixture({ rotation: 0 })}
        onFitModeChange={fit => fixture({ fit })}
        onSetSort={sort => fixture({ sort })}
        onSetSlideshow={intervalMs => fixture({ intervalMs, paused: false })}
        onPauseSlideshow={paused => fixture({ paused })} />
      <Text>{`${settings().sort} ${settings().intervalMs} ${settings().paused}`}</Text>
      <Text>{action()}</Text>
      <RossiReaderBottomBar pages={[]} nativePageCount={3} order={[2, 1, 0]}
        currentPage={0} viewportWidth={720} rtl={false} showThumbnailStrip
        onPageChange={index => action.set("display " + index)} />
    </View>
  );
}

mount(Chrome);
