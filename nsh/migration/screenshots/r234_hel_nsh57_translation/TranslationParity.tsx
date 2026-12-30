import { View, mount, signal } from "nsh";
import { Button } from "nsh-m3";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive";
import { PtiloTranslationSettingsDialog } from "../../../packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_settings";
import { PtiloCloudCredentialsDialog } from "../../../packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_credentials";
import { IndexTranslationModel } from "../../../packages/venire-ui/src/components/detail/translation/venire_translation_parity";

const AVAILABLE_ENGINES = [
  { id: "index_translate", label: "Index Translate", description: "在线，无需密钥" },
  { id: "google", label: "Google 翻译", description: "在线通用" },
  { id: "baidu", label: "百度翻译", description: "需安全凭据" },
  { id: "microsoft", label: "Microsoft 翻译", description: "需安全凭据" },
  { id: "local_model", label: "本地模型", description: "回环 OpenAI 兼容端点" },
];

export default function TranslationParity() {
  const autoTranslate = signal(true);
  const showOriginBadge = signal(true);
  const routeOrder = signal<string[]>(["index_translate", "google"]);
  const selectedModel = signal<IndexTranslationModel>(
    IndexTranslationModel.twoB,
  );
  const mode = signal<"settings" | "credentials">("settings");

  const toggleEngine = (id: string) => {
    const cur = routeOrder();
    if (cur.includes(id)) {
      routeOrder.set(cur.filter((e) => e !== id));
    } else {
      routeOrder.set([...cur, id]);
    }
  };

  const moveEngine = (from: number, to: number) => {
    const next = [...routeOrder()];
    if (to < 0 || to >= next.length) return;
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    routeOrder.set(next);
  };

  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" brightness="dark">
      <View
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          backgroundColor: "#141812",
          padding: 16,
          alignItems: "center",
          justifyContent: "flex-start",
          gap: 10,
        }}
      >
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button
            testID="mode-settings"
            variant={mode() === "settings" ? "filled" : "text"}
            onPress={() => mode.set("settings")}
          >
            路由与翻译设置
          </Button>
          <Button
            testID="mode-credentials"
            variant={mode() === "credentials" ? "filled" : "text"}
            onPress={() => mode.set("credentials")}
          >
            凭据安全配置
          </Button>
        </View>

        {mode() === "settings" ? (
          <PtiloTranslationSettingsDialog
            title="翻译与 AI · 详情页翻译设置"
            autoTranslate={autoTranslate()}
            showOriginBadge={showOriginBadge()}
            displayModeLabel="仅译文"
            targetLanguageLabel="简体中文"
            selectedModel={selectedModel()}
            availableEngines={AVAILABLE_ENGINES}
            routeOrder={routeOrder()}
            dictionaries={[
              { id: "eh-tag-zh", name: "EhTagTranslation 中文词典", entryCount: 42800, enabled: true },
            ]}
            onToggleAutoTranslate={(v) => autoTranslate.set(v)}
            onToggleOriginBadge={(v) => showOriginBadge.set(v)}
            onSelectModel={(m) => selectedModel.set(m)}
            onToggleEngine={toggleEngine}
            onMoveEngine={moveEngine}
            onRemoveEngine={(id) => routeOrder.set(routeOrder().filter((e) => e !== id))}
            onResetRoute={() => routeOrder.set(["index_translate", "google"])}
          />
        ) : (
          <PtiloCloudCredentialsDialog
            engine="baidu"
            hintText="凭据仅在提交时传递给安全存储通道，本组件不会明文落盘或写入日志。"
          />
        )}
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(TranslationParity);
