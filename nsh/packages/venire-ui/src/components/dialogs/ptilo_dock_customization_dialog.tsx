// vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { Each, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Checkbox, Icon, IconButton } from "nsh-m3";
import { CLOSE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface DockNavEntrySpec {
  readonly id: string;
  readonly label: string;
  readonly group: "site" | "nav";
  readonly visible: boolean;
}

export interface DockCustomizationDialogProps {
  visible?: boolean;
  entries?: readonly DockNavEntrySpec[];
  onSave?: (entries: DockNavEntrySpec[]) => void;
  onClose?: () => void;
}

export function Tree__buildStandaloneSiteEntrySpecs(
  props: { sites?: readonly { id: string; label: string; visible?: boolean }[] } = {},
): DockNavEntrySpec[] {
  const sites = props.sites ?? [
    { id: "pixiv", label: "Pixiv", visible: true },
    { id: "konachan", label: "Konachan", visible: true },
    { id: "gelbooru", label: "Gelbooru", visible: true },
    { id: "kemono", label: "Kemono", visible: false },
  ];
  return sites.map((s) => ({
    id: s.id,
    label: s.label,
    group: "site",
    visible: s.visible !== false,
  }));
}

export function Tree_buildPtiloNavigationEntrySpecs(
  props: { includeSites?: boolean } = {},
): DockNavEntrySpec[] {
  const navEntries: DockNavEntrySpec[] = [
    { id: "discover", label: "发现", group: "nav", visible: true },
    { id: "following", label: "关注", group: "nav", visible: true },
    { id: "library", label: "书库", group: "nav", visible: true },
    { id: "me", label: "我的", group: "nav", visible: true },
  ];
  return props.includeSites ? [...navEntries, ...Tree__buildStandaloneSiteEntrySpecs()] : navEntries;
}

export function Tree_showPtiloDockCustomizationDialog(props: DockCustomizationDialogProps = {}) {
  const theme = useVenireExpressiveTheme();
  const draft = signal<DockNavEntrySpec[]>(
    props.entries ? [...props.entries] : Tree_buildPtiloNavigationEntrySpecs({ includeSites: true }),
  );

  if (props.visible === false) return null;

  const toggle = (id: string) => {
    draft.set(draft().map((e) => (e.id === id ? { ...e, visible: !e.visible } : e)));
  };

  return (
    <View testID="ptilo-dock-customization-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 420 }}>
        <View class="p-[18px] gap-[10px]">
          <View class="flex-row items-center justify-between gap-[8px]">
            <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
              自定义导航栏与 Dock
            </Text>
            {props.onClose ? (
              <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} />
            ) : null}
          </View>
          <Scroll style={{ maxHeight: 280 }}>
            <View class="flex-col gap-[6px]">
              <Each items={draft()} key={(item, idx) => `${item.id}_${idx}`}>
                {(item) => (
                  <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
                    <View
                      class="flex-row items-center justify-between px-[12px] py-[8px]"
                      role="button"
                      onPress={() => toggle(item().id)}
                    >
                      <View class="flex-row items-center gap-[8px]">
                        <Checkbox checked={item().visible} onChange={() => toggle(item().id)} />
                        <Text class="text-[13px] font-semibold" style={{ color: theme().colors.onSurface }}>
                          {item().label}
                        </Text>
                      </View>
                      <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
                        {item().group === "site" ? "站点" : "主导航"}
                      </Text>
                    </View>
                  </Card>
                )}
              </Each>
            </View>
          </Scroll>
          <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
            {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
            <Button
              testID="dock-customize-save-btn"
              variant="filled"
              size="small"
              label="保存布局"
              onPress={() => props.onSave?.(draft())}
            />
          </View>
        </View>
      </Card>
    </View>
  );
}
