import { mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Window } from "nsh/desktop";

const PLACEHOLDER_PAGES = ["pages/001.png (stub)", "pages/002.png (stub)"] as const;

function App() {
  const page = signal(1);
  const pageCount = PLACEHOLDER_PAGES.length;
  const step = (delta: number) => {
    page.set(Math.min(pageCount, Math.max(1, page() + delta)));
  };

  return (
    <View class="flex-1 bg-background p-5 gap-4">
      <View class="flex-row items-center justify-between">
        <View class="gap-1">
          <Text class="text-foreground text-lg font-semibold">CBZ reader GPU spike</Text>
          <Text class="text-muted-foreground">TSX chrome · reader-gpu-spike-native temporarily detached</Text>
        </View>
        <Text class="text-muted-foreground">prebuilt runtime</Text>
      </View>

      <View class="flex-1 min-h-0 rounded-xl overflow-hidden border border-border items-center justify-center p-6 gap-2">
        <Text class="text-foreground font-medium">Page {page()} / {pageCount}</Text>
        <Text class="text-muted-foreground text-sm">
          Native Rust GPU renderer (ext/reader-gpu-spike-native) is currently disabled.
        </Text>
      </View>

      <View class="flex-row items-center justify-between">
        <Text class="text-foreground font-medium">
          Page {page()} / {pageCount} · {PLACEHOLDER_PAGES[page() - 1]}
        </Text>
        <View class="flex-row gap-2">
          <Button onPress={() => step(-1)} disabled={page() <= 1}>Previous page</Button>
          <Button onPress={() => step(1)} disabled={page() >= pageCount}>Next page</Button>
        </View>
      </View>
      <Text class="text-muted-foreground text-sm">
        Restore the reader-gpu-spike-native dependency in nsh.json to re-enable Rust Wulfperl/wgpu decoding.
      </Text>
    </View>
  );
}

mount(() => <Window id="reader-gpu-spike">{App}</Window>);
