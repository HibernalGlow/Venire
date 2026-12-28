// vendor/ptilo/flutter/lib/features/dialogs/ptilo_tag_action_menu.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { If, Pressable, Text, View, signal } from "nsh";
import { Menu, MenuItem } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloTagMenuRegionProps {
  tag: string;
  zhLabel?: string;
  isStarred?: boolean;
  isBlocked?: boolean;
  isSelected?: boolean;
  disabled?: boolean;
  children?: unknown;
  onShowMeaning?: (tag: string) => void;
  onToggleStar?: (tag: string) => void;
  onToggleBlock?: (tag: string) => void;
  onSearchTag?: (tag: string) => void;
  onToggleSelect?: (tag: string) => void;
  onCopyTag?: (tag: string) => void;
  onCopyPixivLink?: (tag: string) => void;
}

export function Tree_PtiloTagMenuRegion_build(props: PtiloTagMenuRegionProps) {
  const theme = useVenireExpressiveTheme();
  const [menuOpen, setMenuOpen] = signal(false);

  const handleAction = (fn?: (tag: string) => void) => {
    setMenuOpen(false);
    fn?.(props.tag);
  };

  return (
    <View class="relative">
      <Pressable
        disabled={props.disabled}
        accessibilityLabel={`标签操作菜单：${props.zhLabel ?? props.tag}`}
        onPress={() => setMenuOpen(!menuOpen())}
      >
        <View>
          {props.children ?? (
            <Text class="text-[13px]" style={{ color: theme().colors.primary }}>
              #{props.zhLabel ?? props.tag}
            </Text>
          )}
        </View>
      </Pressable>
      <If when={() => menuOpen()}>
        <Menu open={menuOpen()} onDismiss={() => setMenuOpen(false)}>
          <If when={() => Boolean(props.onShowMeaning)}>
            <MenuItem
              label="查看中文含义 / 百科解释"
              onPress={() => handleAction(props.onShowMeaning)}
            />
          </If>
          <If when={() => Boolean(props.onToggleStar)}>
            <MenuItem
              label={props.isStarred ? "取消收藏标签" : "收藏此标签"}
              onPress={() => handleAction(props.onToggleStar)}
            />
          </If>
          <If when={() => Boolean(props.onToggleBlock)}>
            <MenuItem
              label={props.isBlocked ? "解除标签屏蔽" : "屏蔽此标签"}
              onPress={() => handleAction(props.onToggleBlock)}
            />
          </If>
          <If when={() => Boolean(props.onSearchTag)}>
            <MenuItem
              label="搜索此标签"
              onPress={() => handleAction(props.onSearchTag)}
            />
          </If>
          <If when={() => Boolean(props.onToggleSelect)}>
            <MenuItem
              label={props.isSelected ? "取消选中此标签" : "选中此标签"}
              onPress={() => handleAction(props.onToggleSelect)}
            />
          </If>
          <If when={() => Boolean(props.onCopyTag)}>
            <MenuItem
              label="复制标签原名"
              onPress={() => handleAction(props.onCopyTag)}
            />
          </If>
          <If when={() => Boolean(props.onCopyPixivLink)}>
            <MenuItem
              label="复制 Pixiv 标签链接"
              onPress={() => handleAction(props.onCopyPixivLink)}
            />
          </If>
        </Menu>
      </If>
    </View>
  );
}
