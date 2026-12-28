// vendor/ptilo/flutter/lib/features/dialogs/ptilo_extra_dialogs.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { Each, signal, Text, View } from "nsh";
import { Button, Card, Checkbox, Chip, Icon, IconButton, Switch, TextField } from "nsh-m3";
import { CLOSE, NOTIFICATIONS, SEARCH } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloCardCustomizeProps {
  visible?: boolean;
  showTitle?: boolean;
  showArtist?: boolean;
  showBookmarkCount?: boolean;
  compactMode?: boolean;
  onSave?: (opts: {
    showTitle: boolean;
    showArtist: boolean;
    showBookmarkCount: boolean;
    compactMode: boolean;
  }) => void;
  onClose?: () => void;
}

export interface PtiloDockCustomizeProps {
  visible?: boolean;
  showLabels?: boolean;
  floating?: boolean;
  onSave?: (opts: { showLabels: boolean; floating: boolean }) => void;
  onClose?: () => void;
}

export interface SearchProviderItem {
  readonly id: string;
  readonly label: string;
  readonly visible: boolean;
}

export interface SearchProviderVisibilityProps {
  visible?: boolean;
  providers?: readonly SearchProviderItem[];
  onSave?: (providers: SearchProviderItem[]) => void;
  onClose?: () => void;
}

export interface DanmakuControlSheetProps {
  visible?: boolean;
  enabled?: boolean;
  opacity?: number;
  speed?: number;
  onApply?: (opts: { enabled: boolean; opacity: number; speed: number }) => void;
  onClose?: () => void;
}

export interface PtiloTopNotificationProps {
  visible?: boolean;
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
}

export interface PtiloGlobalHubOverlayProps {
  visible?: boolean;
  query?: string;
  items?: readonly { id: string; label: string; subtitle?: string }[];
  onQueryChange?: (q: string) => void;
  onSelectItem?: (id: string) => void;
  onClose?: () => void;
}

export function Tree_showPtiloCardCustomizeDialog(props: PtiloCardCustomizeProps = {}) {
  const theme = useVenireExpressiveTheme();
  const showTitle = signal(props.showTitle ?? true);
  const showArtist = signal(props.showArtist ?? true);
  const showBookmarkCount = signal(props.showBookmarkCount ?? true);
  const compactMode = signal(props.compactMode ?? false);

  if (props.visible === false) return null;

  return (
    <View testID="ptilo-card-customize-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 400 }}>
        <View class="p-[18px] gap-[10px]">
          <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
            自定义作品卡片
          </Text>
          <View class="flex-row items-center justify-between">
            <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>显示标题</Text>
            <Switch checked={showTitle()} onChange={() => showTitle.update((v) => !v)} />
          </View>
          <View class="flex-row items-center justify-between">
            <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>显示画师</Text>
            <Switch checked={showArtist()} onChange={() => showArtist.update((v) => !v)} />
          </View>
          <View class="flex-row items-center justify-between">
            <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>显示收藏数</Text>
            <Switch checked={showBookmarkCount()} onChange={() => showBookmarkCount.update((v) => !v)} />
          </View>
          <View class="flex-row items-center justify-between">
            <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>紧凑模式</Text>
            <Switch checked={compactMode()} onChange={() => compactMode.update((v) => !v)} />
          </View>
          <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
            {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
            <Button
              variant="filled"
              size="small"
              label="应用"
              onPress={() =>
                props.onSave?.({
                  showTitle: showTitle(),
                  showArtist: showArtist(),
                  showBookmarkCount: showBookmarkCount(),
                  compactMode: compactMode(),
                })
              }
            />
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree_showPtiloDockCustomizeDialog(props: PtiloDockCustomizeProps = {}) {
  const theme = useVenireExpressiveTheme();
  const showLabels = signal(props.showLabels ?? true);
  const floating = signal(props.floating ?? true);

  if (props.visible === false) return null;

  return (
    <View testID="ptilo-dock-customize-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 380 }}>
        <View class="p-[18px] gap-[10px]">
          <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
            Dock 外观设置
          </Text>
          <View class="flex-row items-center justify-between">
            <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>显示图标文字</Text>
            <Switch checked={showLabels()} onChange={() => showLabels.update((v) => !v)} />
          </View>
          <View class="flex-row items-center justify-between">
            <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>悬浮样式</Text>
            <Switch checked={floating()} onChange={() => floating.update((v) => !v)} />
          </View>
          <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
            {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
            <Button
              variant="filled"
              size="small"
              label="保存"
              onPress={() => props.onSave?.({ showLabels: showLabels(), floating: floating() })}
            />
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree_showSearchProviderVisibilityDialog(props: SearchProviderVisibilityProps = {}) {
  const theme = useVenireExpressiveTheme();
  const list = signal<SearchProviderItem[]>(
    props.providers ? [...props.providers] : [
      { id: "pixiv", label: "Pixiv", visible: true },
      { id: "konachan", label: "Konachan", visible: true },
      { id: "gelbooru", label: "Gelbooru", visible: true },
      { id: "kemono", label: "Kemono", visible: false },
    ],
  );

  if (props.visible === false) return null;

  const toggle = (id: string) => {
    list.set(list().map((p) => (p.id === id ? { ...p, visible: !p.visible } : p)));
  };

  return (
    <View testID="search-provider-visibility-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 400 }}>
        <View class="p-[18px] gap-[10px]">
          <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
            搜索源显示设置
          </Text>
          <View class="flex-col gap-[6px]">
            <Each items={list()} key={(item, idx) => `${item.id}_${idx}`}>
              {(item) => (
                <View class="flex-row items-center gap-[8px]" role="button" onPress={() => toggle(item().id)}>
                  <Checkbox checked={item().visible} onChange={() => toggle(item().id)} />
                  <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
                    {item().label}
                  </Text>
                </View>
              )}
            </Each>
          </View>
          <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
            {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
            <Button variant="filled" size="small" label="保存" onPress={() => props.onSave?.(list())} />
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree_showPtiloDanmakuControlSheet(props: DanmakuControlSheetProps = {}) {
  const theme = useVenireExpressiveTheme();
  const enabled = signal(props.enabled ?? true);
  const opacity = signal(props.opacity ?? 0.8);
  const speed = signal(props.speed ?? 1.0);

  if (props.visible === false) return null;

  return (
    <View testID="ptilo-danmaku-control-sheet" class="w-full p-[16px]" style={{ backgroundColor: theme().colors.surface }}>
      <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
        <View class="p-[16px] gap-[10px]">
          <View class="flex-row items-center justify-between">
            <Text class="text-[15px] font-bold" style={{ color: theme().colors.onSurface }}>弹幕控制</Text>
            <Switch checked={enabled()} onChange={() => enabled.update((v) => !v)} />
          </View>
          <View class="flex-row items-center justify-between gap-[8px]">
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>透明度</Text>
            <View class="flex-row gap-[6px]">
              <Chip variant="filter" selected={opacity() === 0.5} label="50%" onPress={() => opacity.set(0.5)} />
              <Chip variant="filter" selected={opacity() === 0.8} label="80%" onPress={() => opacity.set(0.8)} />
              <Chip variant="filter" selected={opacity() === 1.0} label="100%" onPress={() => opacity.set(1.0)} />
            </View>
          </View>
          <View class="flex-row items-center justify-between gap-[8px]">
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>速度</Text>
            <View class="flex-row gap-[6px]">
              <Chip variant="filter" selected={speed() === 0.75} label="慢速" onPress={() => speed.set(0.75)} />
              <Chip variant="filter" selected={speed() === 1.0} label="标准" onPress={() => speed.set(1.0)} />
              <Chip variant="filter" selected={speed() === 1.5} label="快速" onPress={() => speed.set(1.5)} />
            </View>
          </View>
          <View class="flex-row justify-end gap-[8px]">
            {props.onClose ? <Button variant="text" size="small" label="关闭" onPress={props.onClose} /> : null}
            <Button
              variant="filled"
              size="small"
              label="应用"
              onPress={() => props.onApply?.({ enabled: enabled(), opacity: opacity(), speed: speed() })}
            />
          </View>
        </View>
      </Card>
    </View>
  );
}

export function Tree_PtiloTopNotificationOverlay_build(props: PtiloTopNotificationProps = {}) {
  const theme = useVenireExpressiveTheme();
  if (props.visible === false || (!props.title && !props.message)) return null;

  return (
    <View testID="ptilo-top-notification-overlay" class="w-full px-[12px] pt-[8px]">
      <Card variant="elevated" radius={16} containerColor="secondaryContainer">
        <View class="flex-row items-center gap-[10px] px-[12px] py-[10px]">
          <Icon source={NOTIFICATIONS} size={18} color="onSecondaryContainer" />
          <View style={{ flex: 1, minWidth: 0 }}>
            {props.title ? (
              <Text class="text-[13px] font-bold truncate" style={{ color: theme().colors.onSecondaryContainer }}>
                {props.title}
              </Text>
            ) : null}
            {props.message ? (
              <Text class="text-[12px] truncate" style={{ color: theme().colors.onSecondaryContainer }}>
                {props.message}
              </Text>
            ) : null}
          </View>
          {props.actionLabel && props.onAction ? (
            <Button variant="tonal" size="small" label={props.actionLabel} onPress={props.onAction} />
          ) : null}
          {props.onDismiss ? (
            <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={16} color="onSecondaryContainer" />} onPress={props.onDismiss} />
          ) : null}
        </View>
      </Card>
    </View>
  );
}

export function Tree_PtiloGlobalHubOverlay_build(props: PtiloGlobalHubOverlayProps = {}) {
  const theme = useVenireExpressiveTheme();
  const q = signal(props.query ?? "");
  const items = () => props.items ?? [];

  if (props.visible === false) return null;

  return (
    <View testID="ptilo-global-hub-overlay" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 480 }}>
        <View class="p-[16px] gap-[10px]">
          <View class="flex-row items-center gap-[8px]">
            <Icon source={SEARCH} size={18} color="primary" />
            <View style={{ flex: 1, minWidth: 0 }}>
              <TextField
                value={q()}
                placeholder="全局跳转或搜索命令…"
                onChange={(e) => {
                  q.set(e.value);
                  props.onQueryChange?.(e.value);
                }}
              />
            </View>
            {props.onClose ? (
              <IconButton size="small" tooltip="关闭" icon={<Icon source={CLOSE} size={18} color="onSurfaceVariant" />} onPress={props.onClose} />
            ) : null}
          </View>
          <View class="flex-col gap-[6px]">
            {items().length === 0 ? (
              <Text class="text-[12px] py-[8px]" style={{ color: theme().colors.onSurfaceVariant }}>
                暂无匹配命令
              </Text>
            ) : (
              <Each items={items()} key={(item, idx) => `${item.id}_${idx}`}>
                {(item) => (
                  <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
                    <View
                      class="px-[12px] py-[8px]"
                      role="button"
                      onPress={() => props.onSelectItem?.(item().id)}
                    >
                      <Text class="text-[13px] font-semibold truncate" style={{ color: theme().colors.onSurface }}>
                        {item().label}
                      </Text>
                      {item().subtitle ? (
                        <Text class="text-[11px] truncate" style={{ color: theme().colors.onSurfaceVariant }}>
                          {item().subtitle}
                        </Text>
                      ) : null}
                    </View>
                  </Card>
                )}
              </Each>
            )}
          </View>
        </View>
      </Card>
    </View>
  );
}
