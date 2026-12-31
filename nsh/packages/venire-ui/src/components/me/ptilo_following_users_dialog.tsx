// Rewritten from vendor/ptilo/flutter/lib/features/me/ptilo_following_users_dialog.dart
import { Input, signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Chip, Divider, Icon, IconButton } from "nsh-m3";
import { CLOSE, PERSON, SEARCH } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface FollowingArtistItem {
  readonly id: string;
  readonly name: string;
  readonly handle?: string;
  readonly tags?: readonly string[];
  readonly latestWorkAt?: string;
}

export interface PtiloFollowingUsersDialogProps {
  readonly open?: () => boolean;
  readonly artists?: () => readonly FollowingArtistItem[];
  readonly mode?: () => "mirror" | "online";
  readonly syncing?: () => boolean;
  readonly onModeChange?: (mode: "mirror" | "online") => void;
  readonly onSelectArtist?: (artistId: string) => void;
  readonly onClose?: () => void;
  readonly testID?: string;
}

export function Tree_showPtiloFollowingUsersDialog(props: PtiloFollowingUsersDialogProps) {
  if (props.open && !props.open()) return null;
  return Tree__PtiloFollowingUsersDialogState_build(props);
}

export function Tree__PtiloFollowingUsersDialogState__buildHeader(
  props: PtiloFollowingUsersDialogProps & { readonly syncedCount: () => number },
) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const syncing = () => (props.syncing ? props.syncing() : false);
  const mode = () => (props.mode ? props.mode() : "mirror");

  return (
    <View class="flex-row items-center justify-between gap-[8px]">
      <View class="flex-1 min-w-0" style={{ flexShrink: 1, minWidth: 0 }}>
        <Text class="text-[18px] font-bold truncate" style={{ color: colors().onSurface }}>
          关注的创作者
        </Text>
        <Text class="text-[12px] mt-[2px] truncate" style={{ color: colors().onSurfaceVariant }}>
          {syncing()
            ? `正在后台补齐 · 已同步 ${props.syncedCount()} 位`
            : mode() === "online"
              ? "在线列表 · 实时筛选关注画师与作品标签"
              : "本地镜像 · 支持按昵称、账号和作品标签全量筛选"}
        </Text>
      </View>
      <IconButton accessibilityLabel="关闭关注列表弹窗" variant="standard" size={36} onPress={props.onClose}>
        <Icon source={CLOSE} size={18} color={colors().onSurfaceVariant} />
      </IconButton>
    </View>
  );
}

export function Tree__PtiloFollowingUsersDialogState__buildFilterBar(props: {
  readonly mode: () => "mirror" | "online";
  readonly query: () => string;
  readonly sortOrder: () => "recent" | "oldest";
  readonly onModeChange: (mode: "mirror" | "online") => void;
  readonly onQueryChange: (q: string) => void;
  readonly onSortChange: (order: "recent" | "oldest") => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View class="flex-col gap-[8px]">
      <View class="flex-row flex-wrap items-center gap-[8px]">
        <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="关注列表数据源">
          <ButtonGroupItem
            label="本地镜像"
            selected={props.mode() === "mirror"}
            onPress={() => props.onModeChange("mirror")}
          />
          <ButtonGroupItem
            label="在线列表"
            selected={props.mode() === "online"}
            onPress={() => props.onModeChange("online")}
          />
        </ButtonGroup>
        <View class="flex-1" style={{ minWidth: 8 }} />
        <Chip
          label={props.sortOrder() === "recent" ? "最近关注" : "最早关注"}
          selected={false}
          onPress={() =>
            props.onSortChange(props.sortOrder() === "recent" ? "oldest" : "recent")
          }
        />
      </View>
      <View
        class="flex-row items-center gap-[8px] rounded-full px-[12px] py-[6px] min-w-0"
        style={{
          backgroundColor: colors().surfaceContainer,
          borderWidth: 1,
          borderColor: colors().outlineVariant,
          flexShrink: 1,
          minWidth: 0,
        }}
      >
        <Icon source={SEARCH} size={16} color={colors().onSurfaceVariant} />
        <Input
          class="flex-1 min-w-0 text-[13px]"
          style={{ color: colors().onSurface, flexShrink: 1, minWidth: 0 }}
          placeholder={
            props.mode() === "mirror"
              ? "搜索画师昵称、@账号、UID 或近期作品标签..."
              : "搜索画师昵称、UID 或标签..."
          }
          value={props.query()}
          onChangeText={props.onQueryChange}
        />
      </View>
    </View>
  );
}

export function Tree__PtiloFollowingUsersDialogState__buildArtistCard(props: {
  readonly artist: FollowingArtistItem;
  readonly onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const artist = props.artist;

  return (
    <View
      role="button"
      accessibilityLabel={`点击进入画师主页浏览作品 ${artist.name}`}
      accessibilityState={{ disabled: !props.onPress }}
      onPress={props.onPress}
      class="rounded-[16px] px-[12px] py-[10px] flex-row items-center gap-[10px]"
      style={{
        backgroundColor: colors().surfaceContainer,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <View
        class="w-[38px] h-[38px] rounded-full items-center justify-center shrink-0"
        style={{ backgroundColor: colors().primaryContainer }}
      >
        <Icon source={PERSON} size={20} color={colors().onPrimaryContainer} />
      </View>
      <View class="flex-1 min-w-0" style={{ flexShrink: 1, minWidth: 0 }}>
        <Text class="text-[14px] font-semibold truncate" style={{ color: colors().onSurface }}>
          {artist.name}
        </Text>
        <Text class="text-[12px] truncate" style={{ color: colors().onSurfaceVariant }}>
          {artist.handle ?? (artist.tags && artist.tags.length > 0 ? artist.tags.join(" · ") : "点击进入画师主页浏览作品")}
        </Text>
      </View>
    </View>
  );
}

export function Tree__PtiloFollowingUsersDialogState_build(
  props: PtiloFollowingUsersDialogProps,
) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const localMode = signal<"mirror" | "online">("mirror");
  const query = signal("");
  const sortOrder = signal<"recent" | "oldest">("recent");
  const currentMode = () => (props.mode ? props.mode() : localMode());
  const allArtists = () => (props.artists ? props.artists() : []);
  const syncing = () => (props.syncing ? props.syncing() : false);

  const filteredArtists = () => {
    const q = query().trim().toLowerCase();
    const list = q
      ? allArtists().filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            (a.handle ?? "").toLowerCase().includes(q) ||
            a.id.toLowerCase().includes(q) ||
            (a.tags ?? []).some((t) => t.toLowerCase().includes(q)),
        )
      : [...allArtists()];
    return sortOrder() === "oldest" ? list.reverse() : list;
  };

  const emptyTitle = () => {
    if (query().trim().length > 0) return "未找到匹配的画师";
    if (syncing()) return "正在同步关注的画师";
    return currentMode() === "online" ? "在线列表暂无关注画师" : "本地镜像尚无关注画师";
  };

  const emptyDescription = () => {
    if (query().trim().length > 0) return "请尝试其他昵称、账号、UID 或标签关键词。";
    if (syncing()) return "正在后台静默同步你的关注列表，稍候自动显示。";
    return currentMode() === "online"
      ? "当前暂无可显示的在线关注画师，可稍后重试。"
      : "关注列表暂未同步到本地镜像，稍候自动显示。";
  };

  return (
    <View
      testID={props.testID ?? "ptilo-following-users-dialog"}
      accessibilityLabel="关注的创作者"
      class="w-full max-w-[560px] rounded-[24px] p-[20px]"
      style={{
        backgroundColor: colors().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: colors().outlineVariant,
      }}
    >
      <Tree__PtiloFollowingUsersDialogState__buildHeader
        {...props}
        mode={currentMode}
        syncedCount={() => allArtists().length}
      />

      <View class="my-[12px]">
        <Divider orientation="horizontal" thickness={1} />
      </View>

      <Tree__PtiloFollowingUsersDialogState__buildFilterBar
        mode={currentMode}
        query={query}
        sortOrder={sortOrder}
        onModeChange={(m) => {
          localMode.set(m);
          props.onModeChange?.(m);
        }}
        onQueryChange={(q) => query.set(q)}
        onSortChange={(order) => sortOrder.set(order)}
      />

      <View class="mt-[12px] flex-col gap-[8px]">
        {filteredArtists().length === 0 ? (
          <View
            class="rounded-[16px] p-[18px] items-center"
            style={{ backgroundColor: colors().surfaceContainer }}
          >
            <Text
              class="text-[14px] font-semibold text-center"
              style={{ color: colors().onSurface, flexShrink: 1 }}
            >
              {emptyTitle()}
            </Text>
            <Text
              class="text-[12px] mt-[4px] text-center"
              style={{ color: colors().onSurfaceVariant, flexShrink: 1 }}
            >
              {emptyDescription()}
            </Text>
          </View>
        ) : (
          filteredArtists().map((item) => (
            <Tree__PtiloFollowingUsersDialogState__buildArtistCard
              artist={item}
              onPress={() => props.onSelectArtist?.(item.id)}
            />
          ))
        )}
      </View>

      <View class="flex-row justify-end mt-[16px]">
        <Button variant="outlined" size="sm" label="关闭" onPress={props.onClose} />
      </View>
    </View>
  );
}
