import { gpuView, mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Window } from "nsh/desktop";
import { ReaderSession } from "reader-gpu-spike-native";

const ReaderPage = gpuView<{ page: number }>("reader-gpu-spike/page", {
  props: ["page"],
});

function App() {
  const page = signal(1);
  const pageCount = ReaderSession.pageCount();
  const step = (delta: number) => {
    page.set(ReaderSession.clampPage(page() + delta));
  };

  return (
    <View class="flex-1 bg-background p-5 gap-4">
      <View class="flex-row items-center justify-between">
        <View class="gap-1">
          <Text class="text-foreground text-lg font-semibold">CBZ reader GPU spike</Text>
          <Text class="text-muted-foreground">TSX chrome · Wulfperl decode · Rust GPU texture</Text>
        </View>
        <Text class="text-muted-foreground">macOS host</Text>
      </View>

      <View class="flex-1 min-h-0 rounded-xl overflow-hidden border border-border">
        <ReaderPage
          page={page()}
          class="flex-1"
          accessibilityLabel={`CBZ reader page ${page()} of ${pageCount}`}
        />
      </View>

      <View class="flex-row items-center justify-between">
        <Text class="text-foreground font-medium">Page {page()} / {pageCount} · {ReaderSession.pageName(page())}</Text>
        <View class="flex-row gap-2">
          <Button onPress={() => step(-1)} disabled={page() <= 1}>Previous page</Button>
          <Button onPress={() => step(1)} disabled={page() >= pageCount}>Next page</Button>
        </View>
      </View>
      <Text class="text-muted-foreground text-sm">
        Pages are read from fixtures/demo.cbz, decoded in Rust, then uploaded to this NSH GPU view.
      </Text>
    </View>
  );
}

mount(() => <Window id="reader-gpu-spike">{App}</Window>);
