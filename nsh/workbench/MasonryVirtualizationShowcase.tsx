import { mount, Scroll, signal, Text, View, type ScrollRef } from "nsh";
import { PtiloMasonryGrid } from "../packages/venire-ui/src/components/discover/PtiloMasonryGrid";

const works = Array.from({ length: 1024 }, (_, i) => ({
  id: String(i), width: 200, height: 200 + (i % 5) * 25,
}));

function MasonryVirtualizationShowcase() {
  let scroll: ScrollRef | undefined;
  const items = signal<typeof works>([]);
  const width = signal(1000);
  const selected = signal("");
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", gap: 24, height: 48 }}>
        <View testID="load" onPress={() => items.set(works.slice(0, 1000))}><Text>Load</Text></View>
        <View testID="append" onPress={() => items.set(works)}><Text>Append</Text></View>
        <View testID="replace" onPress={() => items.set(works.slice(-12))}><Text>Replace</Text></View>
        <View testID="narrow" onPress={() => width.set(780)}><Text>Narrow</Text></View>
        <View testID="top" onPress={() => scroll?.scrollTo({ y: 0, animated: false })}><Text>Top</Text></View>
        <View testID="end" onPress={() => scroll?.scrollTo({ y: 200000, animated: false })}><Text>End</Text></View>
        <Text>{`selected-${selected()}`}</Text>
      </View>
      <Scroll ref={(ref) => { scroll = ref; }} testID="feed" style={{ flex: 1 }}>
        <View testID="header" style={{ height: 100 }} />
        <PtiloMasonryGrid
          items={items()}
          viewportWidth={width()}
          itemKey={(work) => work.id}
          getItemSize={(work) => work}
          renderItem={(work, geometry) => (
            <View
              testID={`work-${work.id}`}
              style={{ width: geometry.width, height: Math.round(geometry.height) }}
              onPress={() => selected.set(work.id)}
            >
              <Text>{`item-${work.id}`}</Text>
            </View>
          )}
        />
        <View testID="footer" style={{ height: 64 }} />
      </Scroll>
    </View>
  );
}

mount(MasonryVirtualizationShowcase);
