import { mount, signal, Text, View } from "nsh";
import { PtiloBackend, PtiloSearchFacade, PtiloSystemFacade } from "venire-ptilo-native";
import { getDetailScheme, PtiloSearchMiniDockPill } from "../../../packages/venire-ui/src";

const SEARCH_PARSE_METHOD = "search.parse_smart_route";

function App() {
  const result = signal("等待解析");
  const scheme = getDetailScheme(false, "calm_m3e");
  async function resolve(input: string) {
    try {
      const raw = await PtiloSearchFacade.parseSmartRoute(input);
      const parsed = JSON.parse(raw) as {
        ok?: boolean;
        data?: { matched?: boolean; kind?: string; id?: string };
      };
      const route = parsed?.ok && parsed.data?.matched && parsed.data.kind && parsed.data.id
        ? { kind: parsed.data.kind, id: parsed.data.id }
        : null;
      result.set(route ? route.kind + " " + route.id : "无匹配");
    } catch (error) {
      result.set(String(error));
    }
  }
  return (
    <View class="flex-1 gap-3 p-4" style={{ backgroundColor: scheme.surface }}>
      <PtiloSearchMiniDockPill testID="artwork" label={() => "解析作品链接"}
        bg={() => scheme.primaryContainer} fg={() => scheme.onPrimaryContainer}
        onTap={() => void resolve("https://www.pixiv.net/artworks/42")} />
      <PtiloSearchMiniDockPill testID="text" label={() => "解析关键词"}
        bg={() => scheme.primaryContainer} fg={() => scheme.onPrimaryContainer}
        onTap={() => void resolve("sunset sky")} />
      <PtiloSearchMiniDockPill testID="invalid" label={() => "测试错误回包"}
        bg={() => scheme.errorContainer} fg={() => scheme.onErrorContainer}
        onTap={async () => {
          const raw = await PtiloBackend.dispatchJson(SEARCH_PARSE_METHOD, "{");
          const reply = JSON.parse(raw);
          result.set(reply.ok === false && reply.error?.code === "INVALID_JSON" ? "收到错误回包" : raw);
        }} />
      <PtiloSearchMiniDockPill testID="rust-capabilities" label={() => "检查 Rust 功能目录"}
        bg={() => scheme.secondaryContainer} fg={() => scheme.onSecondaryContainer}
        onTap={async () => {
          const raw = await PtiloSystemFacade.systemCapabilities();
          const reply = JSON.parse(raw);
          const methods = reply.data?.supportedMethods ?? reply.supportedMethods ?? [];
          result.set((reply.data ?? reply).backendEngine === "venire-single-rust" &&
            methods.includes("system.ping") && methods.includes("system.capabilities") ? "Rust capabilities OK" : JSON.stringify(reply));
        }} />
      <PtiloSearchMiniDockPill testID="rust-ping" label={() => "检查 Rust ping"}
        bg={() => scheme.secondaryContainer} fg={() => scheme.onSecondaryContainer}
        onTap={async () => {
          const reply = JSON.parse(await PtiloBackend.dispatchJson("system.ping", "{}"));
          const data = reply.data ?? reply;
          result.set(data.engine === "venire-single-rust" && data.pong === "true" ? "Rust ping OK" : JSON.stringify(reply));
        }} />
      <PtiloSearchMiniDockPill testID="dictionary" label={() => "读取词典预设"}
        bg={() => scheme.secondaryContainer} fg={() => scheme.onSecondaryContainer}
        onTap={async () => {
          const reply = JSON.parse(await PtiloSystemFacade.dictionaryPresets());
          const data = reply.data ?? reply;
          const valid = Array.isArray(data.items) && data.items.length > 0 &&
            data.count === data.items.length && data.items.every((item: {id?: string, title?: string}) =>
              typeof item.id === "string" && item.id.length && typeof item.title === "string" && item.title.length);
          result.set(valid ? "词典预设已读取" : JSON.stringify(reply));
        }} />
      <Text style={{ color: scheme.onSurface }}>{result()}</Text>
    </View>
  );
}

mount(App);
