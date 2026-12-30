/**
 * 1:1 Flutter -> NSH parity port (part 2) for `flutter/modules/module_prisma/lib/src/creator_ui/`:
 * - `creator_work_detail_page.dart`
 * - `pawchive_accounts_sheet.dart`
 */
import { Image, Scroll, Text, View, cleanup, signal, type JSX, type ViewStyle } from "nsh";
import { Button, Card, Chip, Divider, IconButton, Switch, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import { OpenMediaRequest, ReaderSessionDelegate, type ReaderPlaybackSurface } from "../venire_contracts";
import { CreatorPostAttachment, MediaWork } from "../venire_source_contracts/source_models";
import { PawchiveAccount } from "./prisma_models";

// ---------------------------------------------------------------------------
// 1. creator_work_detail_page.dart
// ---------------------------------------------------------------------------

const VIDEO_EXTS = [".mp4", ".webm", ".mov", ".m4v", ".mkv", ".avi", ".m3u8"] as const;

function isVideoUrl(url: string): boolean {
  let path = url.toLowerCase();
  try { path = new URL(url).pathname.toLowerCase(); } catch { /* fallback to raw lowercased url */ }
  return VIDEO_EXTS.some((ext) => path.endsWith(ext));
}

export function buildCreatorWorkReaderRequest(
  work: MediaWork,
  options: { readonly playbackSurface?: ReaderPlaybackSurface | null } = {},
): OpenMediaRequest {
  const pageUrls: string[] = [];
  const seenUrls = new Set<string>();
  const addUrl = (url: string) => {
    if (url.length > 0 && !seenUrls.has(url)) {
      seenUrls.add(url);
      pageUrls.push(url);
    }
  };
  for (const url of work.resolvedPageUrls) addUrl(url);
  for (const attachment of work.attachments) {
    if (attachment.kind === "video" || attachment.kind === "photo" || attachment.kind === "gif" || isVideoUrl(attachment.url)) {
      addUrl(attachment.url);
    }
  }
  const videoUrls = new Set<string>();
  for (const url of pageUrls) {
    if (isVideoUrl(url) || work.attachments.some((a) => a.url === url && a.kind === "video")) {
      videoUrls.add(url);
    }
  }
  const ps = options.playbackSurface;
  const activeSurface = ps && ps.isAvailable && videoUrls.has(ps.mediaIdentity) ? ps : null;
  const activeIndex = activeSurface ? pageUrls.indexOf(activeSurface.mediaIdentity) : 0;
  return new OpenMediaRequest({
    sourceId: work.sourceId,
    uri: work.originalUrl.length > 0 ? work.originalUrl : `venire://${work.sourceId}/work/${work.id}`,
    title: work.title,
    pageUrls,
    videoUrls,
    initialPage: activeIndex < 0 ? 0 : activeIndex,
    headers: work.mediaHeaders,
    artistName: work.artistName,
    coverUrl: work.previewUrl,
    tags: work.tags,
    playbackSurface: activeSurface ?? undefined,
    sessionDelegate: activeSurface
      ? new ReaderSessionDelegate({ onReaderClosed: () => activeSurface.releaseFromReader() })
      : undefined,
  });
}

export interface CreatorWorkImageGalleryPageProps {
  readonly urls: readonly string[];
  readonly initialIndex: number;
  readonly headers?: Readonly<Record<string, string>>;
  readonly title?: string;
  readonly onBack?: () => void;
}

export function CreatorWorkImageGalleryPage(props: CreatorWorkImageGalleryPageProps): JSX.Element {
  const colors = useVenireExpressiveTheme()().colors;
  const index = signal<number>(Math.max(0, Math.min(props.initialIndex, Math.max(0, props.urls.length - 1))));
  const total = props.urls.length;
  const currentUrl = () => props.urls[index()] ?? "";

  return (
    <View testID="creator_work_image_gallery_page" class="flex-1 w-full" style={{ backgroundColor: "#000000" }}>
      <View class="flex-row items-center justify-between px-3 py-2">
        <View class="flex-row items-center gap-2">
          {props.onBack ? (
            <IconButton accessibilityLabel="返回作品详情" variant="tonal" size={36} onPress={props.onBack}>
              <VenireGlyph name="arrowBack" size={18} color={() => colors.onSurface} />
            </IconButton>
          ) : null}
          <Text class="text-sm font-bold" style={{ color: "#FFFFFF" }}>{`${index() + 1} / ${total}`}</Text>
        </View>
        {total > 1 ? (
          <View class="flex-row items-center gap-1.5">
            <IconButton accessibilityLabel="上一张" variant="text" size={34} disabled={index() <= 0} onPress={() => index.update((i) => Math.max(0, i - 1))}>
              <VenireGlyph name="chevronBack" size={18} color={() => "#FFFFFF"} />
            </IconButton>
            <IconButton accessibilityLabel="下一张" variant="text" size={34} disabled={index() >= total - 1} onPress={() => index.update((i) => Math.min(total - 1, i + 1))}>
              <VenireGlyph name="chevronForward" size={18} color={() => "#FFFFFF"} />
            </IconButton>
          </View>
        ) : null}
      </View>
      <View class="flex-1 items-center justify-center p-3">
        {currentUrl() ? <Image src={currentUrl()} style={{ width: "100%", height: "100%" }} /> : null}
      </View>
    </View>
  );
}

export interface CreatorWorkDetailPageProps {
  readonly work: MediaWork;
  readonly onOpenLink?: (url: string) => void;
  readonly onOpenInReader?: (work: MediaWork) => void;
  readonly onOpenInReaderWithSurface?: (work: MediaWork, options?: { readonly playbackSurface?: ReaderPlaybackSurface | null }) => void;
  readonly onBack?: () => void;
}

function CreatorWorkDetailPageImpl(props: CreatorWorkDetailPageProps): JSX.Element {
  const colors = useVenireExpressiveTheme()().colors;
  const w = props.work;
  const videoSet = new Set<string>();
  const imageSet = new Set<string>();
  const files: CreatorPostAttachment[] = [];
  for (const u of w.resolvedPageUrls) (isVideoUrl(u) ? videoSet : imageSet).add(u);
  for (const a of w.attachments) {
    if (a.kind === "video" || isVideoUrl(a.url)) videoSet.add(a.url);
    else if (a.kind === "photo" || a.kind === "gif") imageSet.add(a.url);
    else files.push(a);
  }
  if (imageSet.size === 0 && videoSet.size === 0 && w.previewUrl.length > 0) imageSet.add(w.previewUrl);
  const videos = Array.from(videoSet).filter((u) => u.length > 0);
  const images = Array.from(imageSet).filter((u) => u.length > 0);
  const videoIndex = signal<number>(0);
  const galleryIndex = signal<number | null>(null);
  const origin = w.sourceUrl;

  const openReader = () => {
    if (props.onOpenInReaderWithSurface) props.onOpenInReaderWithSurface(w, { playbackSurface: null });
    else props.onOpenInReader?.(w);
  };

  if (galleryIndex() !== null) {
    return (
      <CreatorWorkImageGalleryPage
        urls={images}
        initialIndex={galleryIndex()!}
        headers={w.mediaHeaders}
        title={w.title}
        onBack={() => galleryIndex.set(null)}
      />
    );
  }

  const videoBoxStyle: ViewStyle = { width: "100%", height: 220, borderRadius: 20, backgroundColor: "#000000", alignItems: "center", justifyContent: "center", gap: 8 };

  return (
    <Scroll testID="creator_work_detail_page" class="flex-1 w-full" contentClass="px-3 pt-3 pb-16 gap-3">
      <View class="flex-row items-center justify-between gap-2">
        <View class="flex-1 flex-row items-center gap-2">
          {props.onBack ? (
            <IconButton accessibilityLabel="返回" variant="tonal" size={36} onPress={props.onBack}>
              <VenireGlyph name="arrowBack" size={18} color={() => colors.onSurface} />
            </IconButton>
          ) : null}
          <Text class="text-lg font-extrabold" style={{ color: colors.onSurface }}>{w.title || w.artistName}</Text>
        </View>
        <View class="flex-row items-center gap-1.5">
          {(props.onOpenInReader || props.onOpenInReaderWithSurface) && (images.length > 0 || videos.length > 0) ? (
            <IconButton testID="creator_work_open_reader_btn" accessibilityLabel="在阅读器中打开" variant="tonal" size={36} onPress={openReader}>
              <VenireGlyph name="openBook" size={18} color={() => colors.onPrimaryContainer} />
            </IconButton>
          ) : null}
          {props.onOpenLink && origin.length > 0 ? (
            <IconButton testID="creator_work_open_origin_btn" accessibilityLabel="原站" variant="text" size={36} onPress={() => props.onOpenLink?.(origin)}>
              <VenireGlyph name="openExternal" size={18} color={() => colors.onSurface} />
            </IconButton>
          ) : null}
        </View>
      </View>

      {videos.length > 0 ? (
        <View class="gap-2">
          <View style={videoBoxStyle}>
            <VenireGlyph name="playCircle" size={36} color={() => "#FFFFFF"} />
            <Text class="text-xs" style={{ color: "#FFFFFF" }}>{videos[videoIndex()] ?? ""}</Text>
          </View>
          {videos.length > 1 ? (
            <View class="flex-row flex-wrap gap-1.5">
              {videos.map((_, i) => <Chip variant="filter" label={`视频 ${i + 1}`} selected={videoIndex() === i} onPress={() => videoIndex.set(i)} />)}
            </View>
          ) : null}
        </View>
      ) : null}

      <View class="px-1 gap-1.5">
        <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{`${w.artistName} · ${w.sourceDisplayName}`}</Text>
        {w.description.trim().length > 0 ? <Text class="text-sm" style={{ color: colors.onSurface }}>{w.description}</Text> : null}
        {w.tags.length > 0 ? (
          <View class="flex-row flex-wrap gap-1.5">
            {w.tags.map((t) => <Chip variant="assist" label={`#${t}`} />)}
          </View>
        ) : null}
      </View>

      {images.length > 0 ? (
        <View class="gap-2">
          {images.map((url, i) => (
            <View role="button" accessibilityLabel={`查看大图 ${i + 1}`} onPress={() => galleryIndex.set(i)}>
              <Image src={url} style={{ width: "100%", height: 260, borderRadius: 16 }} />
            </View>
          ))}
        </View>
      ) : null}

      {files.length > 0 ? (
        <View class="gap-1.5 pt-2">
          <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{`附件 (${files.length})`}</Text>
          {files.map((a) => (
            <Card variant="filled" containerColor="surfaceContainerLow" shape="medium">
              <View role="button" accessibilityLabel={`下载附件 ${a.name}`} onPress={() => { if (props.onOpenLink && a.url) props.onOpenLink(a.url); }} class="flex-row items-center justify-between gap-2 p-3">
                <View class="flex-row items-center gap-2.5 flex-1">
                  <VenireGlyph name="attach" size={18} color={() => colors.onSurfaceVariant} />
                  <View class="flex-1 gap-0.5">
                    <Text class="text-sm font-semibold" style={{ color: colors.onSurface }}>{a.name}</Text>
                    <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{a.sizeBytes > 0 ? `${(a.sizeBytes / (1024 * 1024)).toFixed(1)} MB · ${a.kind}` : a.kind}</Text>
                  </View>
                </View>
                {props.onOpenLink ? <VenireGlyph name="download" size={18} color={() => colors.primary} /> : null}
              </View>
            </Card>
          ))}
        </View>
      ) : null}
    </Scroll>
  );
}

export const CreatorWorkDetailPage = Object.assign(CreatorWorkDetailPageImpl, { isVideoUrl });

// ---------------------------------------------------------------------------
// 2. pawchive_accounts_sheet.dart
// ---------------------------------------------------------------------------

export type PawchiveAppSettings = Readonly<Record<string, unknown>>;

export interface PawchiveSyncResult {
  readonly isSuccess: boolean;
  readonly errorMessage?: string | null;
  readonly updatedSettings: PawchiveAppSettings;
  readonly newlyAddedToLocal: number;
  readonly pushedToRemoteCount: number;
  readonly totalSyncedCount: number;
}

export interface PawchiveAccountsStoreLike {
  load(settings: PawchiveAppSettings): Promise<readonly PawchiveAccount[]>;
  persist(settings: PawchiveAppSettings, next: readonly PawchiveAccount[]): Promise<PawchiveAppSettings>;
}

export interface PawchiveSyncServiceLike {
  loginWithSession(params: { readonly sessionCookie: string; readonly username: string }): Promise<PawchiveAccount>;
  syncAllAccounts(params: { readonly settings: PawchiveAppSettings; readonly pushLocalArtists: boolean }): Promise<PawchiveSyncResult>;
  syncAccountFavorites(params: { readonly account: PawchiveAccount; readonly settings: PawchiveAppSettings; readonly pushLocalPawchiveArtists: boolean }): Promise<PawchiveSyncResult>;
}

export interface PawchiveAccountsSheetProps {
  readonly loadSettings: () => Promise<PawchiveAppSettings>;
  readonly saveSettings: (settings: PawchiveAppSettings) => Promise<void>;
  readonly accountsStore: PawchiveAccountsStoreLike;
  readonly syncService: PawchiveSyncServiceLike;
  readonly onSynced?: () => void;
  readonly onClose?: () => void;
}

export type PawchiveAccountsSheetOptions = PawchiveAccountsSheetProps;
type AccountsSheetPresenter = (options: PawchiveAccountsSheetOptions) => Promise<void> | void;
let activeAccountsSheetPresenter: AccountsSheetPresenter | null = null;
export function registerPawchiveAccountsSheetPresenter(presenter: AccountsSheetPresenter | null): void {
  activeAccountsSheetPresenter = presenter;
}
export async function showPawchiveAccountsSheet(options: PawchiveAccountsSheetOptions): Promise<PawchiveAccountsSheetOptions> {
  if (activeAccountsSheetPresenter) await activeAccountsSheetPresenter(options);
  return options;
}

function formatSyncTime(d?: Date): string {
  if (!d) return "从未同步";
  const two = (v: number) => String(v).padStart(2, "0");
  return `上次同步 ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}
function safeError(e: unknown): string {
  return e instanceof Error ? e.name || "Error" : typeof e;
}

export function PawchiveAccountsSheet(props: PawchiveAccountsSheetProps): JSX.Element {
  const colors = useVenireExpressiveTheme()().colors;
  const userText = signal<string>("");
  const cookieText = signal<string>("");
  const settings = signal<PawchiveAppSettings | null>(null);
  const accounts = signal<readonly PawchiveAccount[]>([]);
  const busy = signal<boolean>(false);
  const addOpen = signal<boolean>(false);
  const pushLocal = signal<boolean>(true);
  const message = signal<string | null>(null);
  const messageIsError = signal<boolean>(false);
  const pendingRemove = signal<PawchiveAccount | null>(null);
  let disposed = false;

  const say = (text: string, error = false) => {
    if (disposed) return;
    message.set(text);
    messageIsError.set(error);
  };
  const reload = async () => {
    const s = await props.loadSettings();
    const list = await props.accountsStore.load(s);
    if (disposed) return;
    settings.set(s);
    accounts.set(list);
  };
  const persist = async (next: readonly PawchiveAccount[]) => {
    const s = settings();
    if (!s) return;
    const updated = await props.accountsStore.persist(s, next);
    await props.saveSettings(updated);
    await reload();
  };
  const addAccount = async () => {
    const cookie = cookieText().trim();
    if (!cookie) { say("请粘贴 session cookie", true); return; }
    busy.set(true);
    try {
      const account = await props.syncService.loginWithSession({ sessionCookie: cookie, username: userText() });
      await persist([...accounts().filter((a) => a.id !== account.id), account]);
      userText.set(""); cookieText.set(""); addOpen.set(false);
      say(`已添加账号 ${account.username}`);
    } catch (e) { say(`登录失败：${safeError(e)}`, true); }
    finally { if (!disposed) busy.set(false); }
  };
  const confirmRemove = async () => {
    const account = pendingRemove();
    if (!account) return;
    pendingRemove.set(null);
    await persist(accounts().filter((a) => a.id !== account.id));
    say(`已移除 ${account.username}`);
  };
  const runSync = async (only?: PawchiveAccount) => {
    const s = settings();
    if (!s) return;
    busy.set(true);
    try {
      const result = only
        ? await props.syncService.syncAccountFavorites({ account: only, settings: s, pushLocalPawchiveArtists: pushLocal() })
        : await props.syncService.syncAllAccounts({ settings: s, pushLocalArtists: pushLocal() });
      if (!result.isSuccess) { say(`同步失败：${result.errorMessage ?? "未知错误"}`, true); return; }
      await props.saveSettings(result.updatedSettings);
      await reload();
      props.onSynced?.();
      say(`同步完成：拉取新增 ${result.newlyAddedToLocal}，推送 ${result.pushedToRemoteCount}，共 ${result.totalSyncedCount} 位画师`);
    } catch (e) { say(`同步失败：${safeError(e)}`, true); }
    finally { if (!disposed) busy.set(false); }
  };

  cleanup(() => { disposed = true; });
  void reload();

  const avatarStyle: ViewStyle = { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryContainer, alignItems: "center", justifyContent: "center" };

  return (
    <Scroll testID="pawchive_accounts_sheet" class="w-full" contentClass="px-4 pt-3 pb-6 gap-3">
      <View class="flex-row items-center justify-between gap-2">
        <Text class="text-base font-extrabold" style={{ color: colors.onSurface }}>Pawchive 账号与同步</Text>
        {props.onClose ? (
          <IconButton accessibilityLabel="关闭账号面板" variant="tonal" size={32} onPress={props.onClose}>
            <VenireGlyph name="close" size={16} color={() => colors.onSurface} />
          </IconButton>
        ) : null}
      </View>

      {message() ? (
        <View style={{ padding: 10, borderRadius: 12, backgroundColor: messageIsError() ? colors.error : colors.primaryContainer }} class="flex-row items-center justify-between gap-2">
          <Text class="flex-1 text-xs font-semibold" style={{ color: messageIsError() ? colors.onError : colors.onPrimaryContainer }}>{message()}</Text>
          <IconButton accessibilityLabel="关闭提示" variant="text" size={28} onPress={() => message.set(null)}>
            <VenireGlyph name="close" size={14} color={() => (messageIsError() ? colors.onError : colors.onPrimaryContainer)} />
          </IconButton>
        </View>
      ) : null}

      {settings() === null ? (
        <View class="py-4 items-center"><Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>加载中...</Text></View>
      ) : accounts().length === 0 && !addOpen() ? (
        <View style={{ padding: 14, borderRadius: 14, backgroundColor: colors.surfaceContainerHigh, gap: 4 }}>
          <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>还没有绑定账号</Text>
          <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>添加账号后可双向同步收藏的画师</Text>
        </View>
      ) : null}

      {accounts().map((a) => (
        <Card variant="filled" containerColor="surfaceContainerLow" shape="medium">
          <View class="flex-row items-center gap-2.5 px-3 py-2.5">
            <View style={avatarStyle}><Text class="text-sm font-bold" style={{ color: colors.onPrimaryContainer }}>{a.username.slice(0, 1).toUpperCase()}</Text></View>
            <View class="flex-1 gap-0.5">
              <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>{a.username}</Text>
              <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`${formatSyncTime(a.lastSyncedAt)} · ${a.syncedArtistsCount} 位画师`}</Text>
            </View>
            <IconButton accessibilityLabel={`同步账号 ${a.username}`} variant="text" size={34} disabled={busy()} onPress={() => { void runSync(a); }}>
              <VenireGlyph name="sync" size={18} color={() => colors.onSurface} />
            </IconButton>
            <IconButton accessibilityLabel={`移除账号 ${a.username}`} variant="text" size={34} disabled={busy()} onPress={() => pendingRemove.set(a)}>
              <VenireGlyph name="delete" size={18} color={() => colors.error} />
            </IconButton>
          </View>
        </Card>
      ))}

      {pendingRemove() ? (
        <Card variant="outlined" shape="medium">
          <View class="p-3 gap-2">
            <Text class="text-sm font-bold" style={{ color: colors.onSurface }}>移除账号？</Text>
            <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>{`将删除 ${pendingRemove()!.username} 的本地会话，不影响站点上的收藏。`}</Text>
            <View class="flex-row justify-end gap-2">
              <Button variant="text" label="取消" accessibilityLabel="取消移除" onPress={() => pendingRemove.set(null)} />
              <Button variant="filled" label="移除" accessibilityLabel="确认移除账号" onPress={() => { void confirmRemove(); }} />
            </View>
          </View>
        </Card>
      ) : null}

      {addOpen() ? (
        <Card variant="outlined" shape="medium">
          <View class="p-3 gap-2.5">
            <Text class="text-xs font-semibold" style={{ color: colors.onSurfaceVariant }}>显示名（可选）</Text>
            <TextField variant="outlined" value={userText()} placeholder="输入显示名" onChange={(e) => userText.set(e.value)} />
            <Text class="text-xs font-semibold" style={{ color: colors.onSurfaceVariant }}>session cookie</Text>
            <TextField testID="pawchive_cookie_field" variant="outlined" value={cookieText()} placeholder="粘贴 session cookie" masked onChange={(e) => cookieText.set(e.value)} />
            <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>只保存在系统钥匙串，不写入设置或备份</Text>
            <View class="flex-row justify-end gap-2">
              <Button variant="text" label="取消" accessibilityLabel="取消添加账号" disabled={busy()} onPress={() => addOpen.set(false)} />
              <Button variant="filled" label="登录" accessibilityLabel="使用会话登录" disabled={busy()} onPress={() => { void addAccount(); }} />
            </View>
          </View>
        </Card>
      ) : null}

      {accounts().length > 0 ? (
        <View class="flex-row items-center justify-between gap-2 py-1">
          <View class="flex-1 gap-0.5">
            <Text class="text-sm font-semibold" style={{ color: colors.onSurface }}>同步时推送本地收藏</Text>
            <Text class="text-xs" style={{ color: colors.onSurfaceVariant }}>把本地收藏的画师也加到站点账号</Text>
          </View>
          <Switch checked={pushLocal()} disabled={busy()} onChange={(e) => pushLocal.set(e.checked)} />
        </View>
      ) : null}

      <Divider />
      <View class="flex-row justify-end gap-2">
        {!addOpen() ? <Button testID="pawchive_add_account_btn" variant="tonal" label="添加账号" accessibilityLabel="添加 Pawchive 账号" disabled={busy()} onPress={() => addOpen.set(true)} /> : null}
        {accounts().length > 0 ? <Button testID="pawchive_sync_all_btn" variant="filled" label="全部同步" accessibilityLabel="同步全部账号" disabled={busy()} onPress={() => { void runSync(); }} /> : null}
      </View>
    </Scroll>
  );
}
