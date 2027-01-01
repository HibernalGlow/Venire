import { mount, signal, Text, View } from "nsh";
import { Toast } from "nsh/base";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { PtiloDetailMedia } from "../../../packages/venire-ui/src/components/detail/PtiloDetailMedia";
import { getDetailScheme } from "../../../packages/venire-ui/src/components/detail/detail_tokens";

function DetailAndBubbleBody() {
  const theme = useVenireExpressiveTheme();
  const scheme = () => getDetailScheme(true, "ptilo_sage");
  const zoom = signal(1);
  const active = signal(0);
  const toastMessage = signal<string | null>("已加入后台下载队列");

  return (
    <View
      testID="nsh70_detail_bubble_root"
      class="flex-1 flex-col p-[16px] gap-[14px]"
      style={{ backgroundColor: theme().colors.surface }}
    >
      <PtiloDetailMedia
        count={1}
        active={active}
        scheme={scheme}
        image={() => undefined}
        select={(idx) => active.set(idx)}
        open={() => {}}
        showGrid={() => {}}
        height={420}
        zoom={zoom}
        onDoubleTap={() => zoom.set(zoom() > 1.1 ? 1 : 2.5)}
      />
      {toastMessage() ? (
        <Toast
          testID="ptilo_browser_download_toast"
          role="status"
          accessibilityLabel={toastMessage() ?? ""}
          swipeDirection="right"
          onDismissRequest={() => toastMessage.set(null)}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 10,
            backgroundColor: theme().colors.secondaryContainer,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSecondaryContainer }}>
            {toastMessage() ?? ""}
          </Text>
        </Toast>
      ) : null}
    </View>
  );
}

export default function DetailAndBubbleHarness() {
  return (
    <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
      <DetailAndBubbleBody />
    </VenireExpressiveThemeProvider>
  );
}

mount(DetailAndBubbleHarness);
