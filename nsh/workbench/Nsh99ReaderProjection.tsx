import { mount, signal, Text, View } from "nsh";
import { imageEnhancement } from "../packages/reader-kit/src/rossi/rossi_image_enhancement";
import { DEFAULT_READER_UPSCALE_STATE, type UpscalePhase } from "../packages/reader-kit/src/rossi/rossi_native_session";

// Exercise retained NSH bindings with deliberately late Image callbacks.
function Projection() {
  const session = signal(1);
  const phase = signal<UpscalePhase>("queued");
  const ack = signal("");
  let delivered = false;
  const projection = imageEnhancement({
    imageEnhancement(id) {
      if (!delivered) {
        delivered = true;
        return JSON.stringify({ pending: true });
      }
      return JSON.stringify({
        tracks: [{ index: 0, src: "enhanced-" + id, loaded: ack() === "enhanced-" + id }],
        upscale: { ...DEFAULT_READER_UPSCALE_STATE, phase: ack() ? "applied" : "processing" },
      });
    },
    imagePresented(_, _index, uri) { ack.set(uri); },
  }, () => session() ? { session: session(), width: 640, height: 480 } : undefined,
  state => phase.set(state.phase));
  return <View>
    <Text>{projection.src(0) ?? "original"}</Text>
    <Text>{phase()}</Text>
    <Text>{projection.presented(0) ? "show-enhanced" : "show-original"}</Text>
    <View testID="turn" onPress={() => session.set(2)}><Text>Turn</Text></View>
    <View testID="late" onPress={() => projection.loaded(0, "enhanced-1", true)}><Text>Late</Text></View>
    <View testID="load" onPress={() => projection.loaded(0, "enhanced-2", true)}><Text>Load</Text></View>
    <View testID="close" onPress={() => session.set(0)}><Text>Close</Text></View>
  </View>;
}
mount(Projection);
