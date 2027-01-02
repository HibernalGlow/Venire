import { computed, Text, View, windowSize, type JSX } from "nsh";
import { BottomSheet, Icon, IconButton, SideSheet } from "nsh-m3";
import { CLOSE } from "nsh-m3/icons/rounded";
import { tr } from "../../i18n/nsh_i18n";

interface DetailInspectorSheetProps {
  readonly open: boolean;
  readonly title: string;
  readonly width: number;
  readonly onDismiss: () => void;
  readonly renderContent: (wide: boolean) => JSX.Element;
}

// VenireAdaptiveSheet measures the window, even when the trigger lives in a
// narrow dock or bubble. Both M3 sheets own their modal layer and body scroll.
export function PtiloDetailInspectorSheet(props: DetailInspectorSheetProps) {
  const wide = computed(() => windowSize().width >= 640);
  return <>{wide() ? (
    <SideSheet testID="detail-desktop-inspector-drawer" modal={true} open={props.open}
      width={props.width} title={props.title} accessibilityLabel={props.title}
      onDismiss={props.onDismiss}>
      {props.open ? props.renderContent(true) : null}
    </SideSheet>
  ) : (
    <BottomSheet testID="detail-mobile-inspector-sheet" modal={true} open={props.open}
      showHandle={true} detents={[{fraction: 0.68}, {fraction: 0.94}]} initialDetent={0}
      accessibilityLabel={props.title} onDismiss={props.onDismiss}>
      {props.open ? <>
        <View class="flex-row items-center gap-[8px] mb-[12px]">
          <Text class="flex-1 text-[17px] font-bold" style={{minWidth: 0}}>{props.title}</Text>
          <IconButton testID="detail-customizer-close-btn" variant="tonal" size="small"
            accessibilityLabel={tr("detail.close_panel")} onPress={props.onDismiss}>
            <Icon source={CLOSE} size={18} color="onSurfaceVariant"/>
          </IconButton>
        </View>
        {props.renderContent(false)}
      </> : null}
    </BottomSheet>
  )}</>;
}
