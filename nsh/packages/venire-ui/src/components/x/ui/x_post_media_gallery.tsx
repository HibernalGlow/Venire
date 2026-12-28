// vendor/ptilo/flutter/lib/features/x/ui/x_post_media_gallery.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-X-REST-R46]).

import { Each, If, Image, Pressable, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../../expressive/expressive_theme";

export interface XMediaItem {
  id: string;
  url: string;
  alt?: string;
  isVideo?: boolean;
}

export interface XPostMediaGalleryProps {
  items: readonly XMediaItem[];
  onOpenItem?: (index: number) => void;
}

export function Tree_XPostMediaGallery__buildTile(props: {
  item: XMediaItem;
  index: number;
  onOpen?: (index: number) => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Pressable
      accessibilityLabel={props.item.alt ?? `媒体项 ${props.index + 1}`}
      onPress={() => props.onOpen?.(props.index)}
      class="flex-1"
    >
      <View
        class="relative overflow-hidden rounded-[12px]"
        style={{ backgroundColor: theme().colors.surfaceContainerHigh, minHeight: 120 }}
      >
        <Image src={props.item.url} class="w-full h-[140px]" />
        <If when={() => Boolean(props.item.isVideo)}>
          <View
            class="absolute bottom-[6px] right-[6px] px-[6px] py-[2px] rounded-[6px]"
            style={{ backgroundColor: theme().colors.scrim }}
          >
            <Text class="text-[10px] font-medium" style={{ color: theme().colors.surface }}>
              VIDEO
            </Text>
          </View>
        </If>
      </View>
    </Pressable>
  );
}

export function Tree_XPostMediaGallery_build(props: XPostMediaGalleryProps) {
  return (
    <View class="flex-row flex-wrap gap-[6px]">
      <Each items={() => props.items} key={(item) => item.id}>
        {(item, idx) => (
          <Tree_XPostMediaGallery__buildTile
            item={item()}
            index={idx()}
            onOpen={props.onOpenItem}
          />
        )}
      </Each>
    </View>
  );
}

export function Tree_XPostMediaGallery_maybeBuild(props: XPostMediaGalleryProps) {
  if (!props.items || props.items.length === 0) {
    return null;
  }
  return <Tree_XPostMediaGallery_build {...props} />;
}
