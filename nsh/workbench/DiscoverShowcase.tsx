import { mount, signal, Text, View } from "nsh";
import { Button } from "nsh-m3";
import { BoardProfile } from "./src/widgetBoardBridge";
import { PtiloDiscoverPage } from "./pages/PtiloDiscoverPage";
import { mapIllustSummary } from "./src/ptiloBackendCodec";
import cover from "./FeedCardsShowcase_cover_main.png";

function DiscoverShowcase() {
  const state = signal("empty");
  const count = signal(0);
  const action = signal("");
  const works = [mapIllustSummary({id: 811, title: "Orchard"}, cover)];
  let document: unknown = {widgetBoards: {}};
  return <BoardProfile.Provider value={{
    read: async () => document, write: async next => { document = next; },
  }}>
    <View class="flex-1">
      <View class="flex-row items-center">
        {["empty", "loading", "error", "works"].map(mode =>
          <Button testID={"test-" + mode} label={mode} onPress={() => state.set(mode)} />)}
        <Text testID="test-refresh-count">{String(count())}</Text>
        <Text testID="test-action">{action()}</Text>
      </View>
      <PtiloDiscoverPage hotWorks={() => state() === "works" ? works : []}
        isLoading={() => state() === "loading"}
        errorMessage={() => state() === "error" ? "Offline" : null}
        onRefresh={() => count.update(n => n + 1)}
        onOpenMore={() => action.set("more")} onOpenSearch={() => action.set("search")} />
    </View>
  </BoardProfile.Provider>;
}
mount(DiscoverShowcase);
