// vendor/ptilo/flutter/lib/features/dialogs/ptilo_mirror_filter_dialog.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { signal, Text, View } from "nsh";
import { Button, Card, Chip, Switch, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloMirrorFilterSheetProps {
  visible?: boolean;
  initialQuery?: string;
  initialIncludePrivate?: boolean;
  initialOnlyCached?: boolean;
  onApply?: (filter: {
    query: string;
    includePrivate: boolean;
    onlyCached: boolean;
  }) => void;
  onReset?: () => void;
  onClose?: () => void;
}

export function Tree_showPtiloMirrorFilterSheet(props: PtiloMirrorFilterSheetProps = {}) {
  const theme = useVenireExpressiveTheme();
  const query = signal(props.initialQuery ?? "");
  const includePrivate = signal(Boolean(props.initialIncludePrivate));
  const onlyCached = signal(Boolean(props.initialOnlyCached));

  if (props.visible === false) return null;

  return (
    <View testID="ptilo-mirror-filter-sheet" class="w-full p-[16px]" style={{ backgroundColor: theme().colors.surface }}>
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh">
        <View class="p-[18px] gap-[12px]">
          <View class="flex-row items-center justify-between">
            <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
              本地镜像筛选
            </Text>
            <Chip
              variant="assist"
              label="重置"
              onPress={() => {
                query.set("");
                includePrivate.set(false);
                onlyCached.set(false);
                props.onReset?.();
              }}
            />
          </View>
          <TextField
            value={query()}
            placeholder="筛选标题、画师或标签…"
            onChange={(e) => query.set(e.value)}
          />
          <View class="flex-row items-center justify-between">
            <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>包含私密收藏</Text>
            <Switch checked={includePrivate()} onChange={() => includePrivate.update((v) => !v)} />
          </View>
          <View class="flex-row items-center justify-between">
            <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>仅显示已缓存本地文件</Text>
            <Switch checked={onlyCached()} onChange={() => onlyCached.update((v) => !v)} />
          </View>
          <View class="flex-row items-center justify-end gap-[8px]">
            {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
            <Button
              testID="mirror-filter-apply-btn"
              variant="filled"
              size="small"
              label="应用筛选"
              onPress={() =>
                props.onApply?.({
                  query: query().trim(),
                  includePrivate: includePrivate(),
                  onlyCached: onlyCached(),
                })
              }
            />
          </View>
        </View>
      </Card>
    </View>
  );
}
