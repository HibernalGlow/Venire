import { colorScheme, keymap, mount, setColorScheme, signal, Text, View } from "nsh";
import { getDetailScheme } from "../../../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  PtiloNovelExternalOpenButton,
  type PtiloExternalFileLaunchArgs,
  type PtiloExternalOpenNotice,
} from "../../../../packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter";

function App() {
  setColorScheme("light");
  const scheme = () => getDetailScheme(colorScheme() === "dark", "energy");
  const desktopMode = signal(true);
  const disabled = signal(false);
  const savedProgram = signal("");
  const launchCount = signal(0);
  const lastLaunch = signal("");
  const webCount = signal(0);
  const lastWeb = signal("");
  const noticeText = signal("");
  const pickerResult = signal<string | null>("/Applications/TextEdit.app");
  const pendingLaunch = signal<((ok: boolean) => void) | null>(null);
  const holdLaunch = signal(false);

  keymap.bind({
    t: () => setColorScheme(colorScheme() === "dark" ? "light" : "dark"),
  });

  const fileLauncher = async (args: PtiloExternalFileLaunchArgs) => {
    launchCount.set(launchCount() + 1);
    lastLaunch.set(
      `${args.fileName}|${args.mimeType}|${args.programPath ?? "DEFAULT"}|${args.useChooser ? "CHOOSER" : "DIRECT"}`,
    );
    if (holdLaunch()) {
      const ok = await new Promise<boolean>((resolve) => {
        pendingLaunch.set(resolve);
      });
      return ok ? { ok: true } : { ok: false, reason: "测试打开失败" };
    }
    return { ok: true };
  };

  const handleNotice = (n: PtiloExternalOpenNotice) => {
    noticeText.set(`${n.tone}:${n.title}:${n.message ?? ""}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: scheme().surface, padding: 16, rowGap: 12 }}>
      <View style={{ flexDirection: "row", columnGap: 8 }}>
        <View
          role="button"
          testID="toggle_platform"
          onPress={() => desktopMode.set(!desktopMode())}
        >
          <Text style={{ color: scheme().onSurface }}>
            {desktopMode() ? "mode:desktop" : "mode:mobile"}
          </Text>
        </View>
        <View
          role="button"
          testID="toggle_disabled"
          onPress={() => disabled.set(!disabled())}
        >
          <Text style={{ color: scheme().onSurface }}>
            {disabled() ? "disabled:true" : "disabled:false"}
          </Text>
        </View>
        <View
          role="button"
          testID="set_picker_cancel"
          onPress={() => pickerResult.set(null)}
        >
          <Text style={{ color: scheme().onSurface }}>picker:cancel</Text>
        </View>
        <View
          role="button"
          testID="toggle_hold_launch"
          onPress={() => holdLaunch.set(!holdLaunch())}
        >
          <Text style={{ color: scheme().onSurface }}>
            {holdLaunch() ? "hold:on" : "hold:off"}
          </Text>
        </View>
        <View
          role="button"
          testID="resolve_launch"
          onPress={() => {
            const done = pendingLaunch();
            pendingLaunch.set(null);
            done?.(true);
          }}
        >
          <Text style={{ color: scheme().onSurface }}>resolve</Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 12 }}>
        <PtiloNovelExternalOpenButton
          scheme={scheme}
          novel={() => ({
            id: "novel:8801",
            title: "防波堤夜话",
            artistName: "灯塔作者",
            seriesTitle: "防波堤物语",
          })}
          supportsCustomProgram={desktopMode}
          savedProgramPath={savedProgram}
          preloadedText={() => "海风吹过旧堤岸，灯火在远方闪烁。"}
          disabled={disabled}
          programPicker={async () => pickerResult()}
          onSaveProgramPath={(p) => savedProgram.set(p)}
          fileLauncher={fileLauncher}
          webLauncher={async ({ novel, programPath }) => {
            webCount.set(webCount() + 1);
            lastWeb.set(`${novel.id}|${programPath ?? "DEFAULT"}`);
            return true;
          }}
          onNotify={handleNotice}
        />
      </View>
      <View style={{ rowGap: 4 }}>
        <Text testID="ext_launch_count" style={{ color: scheme().onSurface }}>
          {String(launchCount())}
        </Text>
        <Text testID="ext_last_launch" style={{ color: scheme().onSurfaceVariant }}>
          {lastLaunch()}
        </Text>
        <Text testID="ext_web_count" style={{ color: scheme().onSurface }}>
          {String(webCount())}
        </Text>
        <Text testID="ext_last_web" style={{ color: scheme().onSurfaceVariant }}>
          {lastWeb()}
        </Text>
        <Text testID="ext_saved" style={{ color: scheme().onSurfaceVariant }}>
          {savedProgram()}
        </Text>
        <Text testID="ext_notice" style={{ color: scheme().onSurfaceVariant }}>
          {noticeText()}
        </Text>
      </View>
    </View>
  );
}

mount(App);
