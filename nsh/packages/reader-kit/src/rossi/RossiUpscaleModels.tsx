import { Scroll, Text, View } from "nsh";
import { ButtonGroup, ButtonGroupItem } from "nsh-m3";
import { platform } from "os";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

const coreML = [
  { id: "coreml_waifu2x", label: "waifu2x 2×" },
  { id: "coreml_realcugan", label: "Real-CUGAN 2×" },
  { id: "coreml_realesrgan", label: "Real-ESRGAN 4×" },
];
const onnx = [
  { id: "realcugan_4x", label: "Real-CUGAN 4×" },
  { id: "realesrgan_anime6b", label: "Anime6B 4×" },
  { id: "realesr_general_v3", label: "General 4×" },
  { id: "realesrgan_x4plus", label: "Real-ESRGAN 4×" },
  { id: "mangajanai_4x", label: "MangaJaNai 4×" },
  { id: "mangajanai_2x", label: "MangaJaNai 2×" },
  { id: "nmkd_siax_4x", label: "NMKD Siax 4×" },
];

export function RossiUpscaleModels(props: {
  readonly selected: string;
  readonly onSelect?: (modelId: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const group = (models: typeof onnx) => (
    <ButtonGroup variant="connected" size="extraSmall">
      {models.map(m => (
        <ButtonGroupItem
          label={m.label}
          selected={props.selected === m.id}
          onPress={() => props.onSelect?.(m.id)}
        />
      ))}
    </ButtonGroup>
  );
  return (
    <View class="flex-col gap-[6px]">
      {platform() === "macos" ? (
        <View class="flex-col gap-[4px]">
          <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurfaceVariant }}>
            Core ML
          </Text>
          <Scroll horizontal>{group(coreML)}</Scroll>
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: theme().colors.onSurfaceVariant,
              marginTop: 2,
            }}
          >
            ONNX
          </Text>
        </View>
      ) : null}
      <Scroll horizontal>{group(onnx)}</Scroll>
    </View>
  );
}
