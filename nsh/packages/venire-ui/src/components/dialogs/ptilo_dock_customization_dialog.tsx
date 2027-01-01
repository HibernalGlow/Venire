// vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart
// Full Flutter-parity NSH TSX port preserving all legacy `Tree_*` exports:
// - Desktop sidebar / Mobile dock scope switcher
// - Label display mode (expanded / compact / selectedOnly) & collapsed sidebar switch
// - Per-entry visibility toggle + up/down reordering + group tags + reset/apply actions

import { Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Checkbox,
  Divider,
  Icon,
  IconButton,
  Switch,
} from "nsh-m3";
import { ARROW_DOWNWARD, ARROW_UPWARD, CLOSE } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type DockLabelDisplayMode = "expanded" | "compact" | "selectedOnly";

export interface DockNavEntrySpec {
  readonly id: string;
  readonly label: string;
  readonly group: "site" | "nav";
  readonly visible: boolean;
}

export interface DockCustomizationDialogProps {
  visible?: boolean;
  entries?: readonly DockNavEntrySpec[];
  labelMode?: DockLabelDisplayMode;
  collapsed?: boolean;
  onSave?: (entries: DockNavEntrySpec[]) => void;
  onSaveOptions?: (options: {
    entries: DockNavEntrySpec[];
    labelMode: DockLabelDisplayMode;
    collapsed: boolean;
  }) => void;
  onReset?: () => void;
  onClose?: () => void;
}

const LABEL_MODE_OPTIONS: readonly {
  readonly id: DockLabelDisplayMode;
  readonly label: string;
}[] = [
  { id: "expanded", label: "展开" },
  { id: "compact", label: "紧凑" },
  { id: "selectedOnly", label: "仅选中展开" },
];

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
    { id: "search", label: "搜索", group: "nav", visible: true },
    { id: "library", label: "书库", group: "nav", visible: true },
    { id: "me", label: "我的", group: "nav", visible: true },
  ];
  return props.includeSites ? [...navEntries, ...Tree__buildStandaloneSiteEntrySpecs()] : navEntries;
}

export function Tree_showPtiloDockCustomizationDialog(props: DockCustomizationDialogProps = {}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const defaults = () =>
    props.entries ? [...props.entries] : Tree_buildPtiloNavigationEntrySpecs({ includeSites: true });
  const draft = signal<DockNavEntrySpec[]>(defaults());
  const scope = signal<"desktop" | "mobile">("desktop");
  const labelMode = signal<DockLabelDisplayMode>(props.labelMode ?? "expanded");
  const collapsed = signal<boolean>(props.collapsed === true);

  if (props.visible === false) return null;

  const toggle = (id: string) => {
    draft.set(draft().map((e) => (e.id === id ? { ...e, visible: !e.visible } : e)));
  };

  const move = (index: number, delta: -1 | 1) => {
    const list = [...draft()];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    draft.set(list);
  };

  const visibleCount = () => draft().filter((e) => e.visible).length;

  return (
    <View testID="ptilo-dock-customization-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 480 }}>
        <View class="p-[18px] gap-[12px]">
          <View class="flex-row items-center justify-between gap-[8px]">
            <View class="flex-row items-center gap-[8px]">
              <Text class="text-[16px] font-bold" style={{ color: c().onSurface }}>
                自定义导航栏与 Dock
              </Text>
              <Badge inline label={`${visibleCount()}/${draft().length}`} containerColor="secondaryContainer" />
            </View>
            {props.onClose ? (
              <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} />
            ) : null}
          </View>

          <View class="flex-row items-center justify-between flex-wrap gap-[8px]">
            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              <ButtonGroupItem
                label="桌面侧栏"
                selected={scope() === "desktop"}
                onPress={() => scope.set("desktop")}
              />
              <ButtonGroupItem
                label="移动底栏"
                selected={scope() === "mobile"}
                onPress={() => scope.set("mobile")}
              />
            </ButtonGroup>

            {scope() === "desktop" ? (
              <View class="flex-row items-center gap-[8px]">
                <Text class="text-[12px] font-semibold" style={{ color: c().onSurfaceVariant }}>
                  默认收起侧栏
                </Text>
                <Switch checked={collapsed()} onChange={(e) => collapsed.set(e.checked)} />
              </View>
            ) : null}
          </View>

          <View class="flex-row items-center justify-between flex-wrap gap-[8px]">
            <Text class="text-[12px] font-semibold" style={{ color: c().onSurfaceVariant }}>
              标签样式
            </Text>
            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              {LABEL_MODE_OPTIONS.map((opt) => (
                <ButtonGroupItem
                  label={opt.label}
                  selected={labelMode() === opt.id}
                  onPress={() => labelMode.set(opt.id)}
                />
              ))}
            </ButtonGroup>
          </View>

          <Divider orientation="horizontal" color="outlineVariant" />

          <Scroll style={{ maxHeight: 300 }}>
            <View class="flex-col gap-[6px]">
              {draft().map((item, idx) => (
                <Card key={`${item.id}_${idx}`} variant="outlined" radius={12} containerColor="surfaceContainerLow">
                  <View class="flex-row items-center justify-between px-[10px] py-[6px] gap-[6px]">
                    <View
                      class="flex-row items-center gap-[8px]"
                      role="button"
                      style={{ flex: 1, minWidth: 0, cursor: "pointer" }}
                      onClick={() => toggle(item.id)}
                    >
                      <Checkbox checked={item.visible} onChange={() => toggle(item.id)} />
                      <Text class="text-[13px] font-semibold" style={{ color: c().onSurface }}>
                        {item.label}
                      </Text>
                      <Badge
                        inline
                        label={item.group === "site" ? "站点" : "主导航"}
                        containerColor="surfaceContainerHighest"
                      />
                    </View>
                    <View class="flex-row items-center gap-[2px]">
                      <IconButton
                        size="extraSmall"
                        variant="text"
                        accessibilityLabel={`上移 ${item.label}`}
                        disabled={idx === 0}
                        onPress={() => move(idx, -1)}
                      >
                        <Icon source={ARROW_UPWARD} size={15} color="onSurfaceVariant" />
                      </IconButton>
                      <IconButton
                        size="extraSmall"
                        variant="text"
                        accessibilityLabel={`下移 ${item.label}`}
                        disabled={idx === draft().length - 1}
                        onPress={() => move(idx, 1)}
                      >
                        <Icon source={ARROW_DOWNWARD} size={15} color="onSurfaceVariant" />
                      </IconButton>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          </Scroll>

          <View class="flex-row items-center justify-between gap-[8px] pt-[4px]">
            <Button
              variant="text"
              size="small"
              label="恢复默认"
              onPress={() => {
                draft.set(Tree_buildPtiloNavigationEntrySpecs({ includeSites: true }));
                labelMode.set("expanded");
                collapsed.set(false);
                props.onReset?.();
              }}
            />
            <View class="flex-row items-center gap-[8px]">
              {props.onClose ? (
                <Button variant="outlined" size="small" label="取消" onPress={props.onClose} />
              ) : null}
              <Button
                variant="filled"
                size="small"
                label="保存应用"
                onPress={() => {
                  const snapshot = draft();
                  props.onSave?.(snapshot);
                  props.onSaveOptions?.({
                    entries: snapshot,
                    labelMode: labelMode(),
                    collapsed: collapsed(),
                  });
                }}
              />
            </View>
          </View>
        </View>
      </Card>
    </View>
  );
}
