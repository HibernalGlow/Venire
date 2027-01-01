import {signal} from "nsh";
import {dispatchRpc} from "./ptiloBackend";
import type {PtiloDetailViewHostProps} from "./DesktopDetailSidebarHost";

export function detailTagActions(props:PtiloDetailViewHostProps) {
  const localFavoriteTags = signal<readonly string[]>([]);
  const localMutedTags = signal<readonly string[]>([]);
  const tagMeaningBanner = signal<string | null>(null);
  const cleanTag = (raw: string) => raw.trim().replace(/^#+/, "").trim();
  const effectiveFavoriteTags = () => props.favoriteTags ? props.favoriteTags() : localFavoriteTags();
  const effectiveMutedTags = () => props.mutedTags ? props.mutedTags() : localMutedTags();
  const handleFavoriteTag = (tag: string) => {
    if (props.onToggleFavoriteTag) return props.onToggleFavoriteTag(tag);
    const name = cleanTag(tag);
    if (!name) return;
    const prev = localFavoriteTags();
    localFavoriteTags.set(prev.includes(name) ? prev.filter(t => t !== name) : [...prev, name]);
    void dispatchRpc<{ tags?: unknown }>("tags.favorites.toggle", { tag: name })
      .then(res => {
        if (Array.isArray(res?.tags)) {
          localFavoriteTags.set(res.tags.filter((t): t is string => typeof t === "string" && t.trim().length > 0));
        }
      })
      .catch(() => localFavoriteTags.set(prev));
  };
  const handleMuteTag = (tag: string) => {
    if (props.onToggleMuteTag) return props.onToggleMuteTag(tag);
    const name = cleanTag(tag);
    if (!name) return;
    const prev = localMutedTags();
    const wasMuted = prev.includes(name);
    localMutedTags.set(wasMuted ? prev.filter(t => t !== name) : [...prev, name]);
    void dispatchRpc(wasMuted ? "mute.tag.remove" : "mute.tag.add", { tag: name })
      .catch(() => localMutedTags.set(prev));
  };
  const handleInspectTag = (tag: string) => {
    if (props.onInspectTagMeaning) return props.onInspectTagMeaning(tag);
    const name = cleanTag(tag);
    if (!name) return;
    const site = (props.artwork()?.sourceLabel || "pixiv").toLowerCase();
    void dispatchRpc<Record<string, unknown>>("tags.lookup", { site, tag: name, locale: "zh-CN" })
      .then(res => {
        const meaning =
          (typeof res?.description === "string" && res.description.trim()) ||
          (typeof res?.meaning === "string" && res.meaning.trim()) ||
          (typeof res?.translation === "string" && res.translation.trim()) ||
          (typeof res?.translated === "string" && res.translated.trim()) ||
          (typeof res?.label === "string" && res.label.trim()) ||
          "暂无更多释义";
        tagMeaningBanner.set(`${name}：${meaning}`);
      })
      .catch(() => tagMeaningBanner.set(`${name}：查询释义失败`));
  };
  const handleBatchFavorite = (tags: string[]) => {
    if (props.onBatchFavoriteTags) return props.onBatchFavoriteTags(tags);
    const cleaned = Array.from(new Set(tags.map(cleanTag).filter(Boolean)));
    if (!cleaned.length) return;
    void dispatchRpc("tags.plan_batch_actions", {
      selectedTags: cleaned,
      favoriteTags: [...effectiveFavoriteTags()],
      mutedTags: [...effectiveMutedTags()],
    }).finally(() => {
      for (const name of cleaned) {
        if (!effectiveFavoriteTags().includes(name)) handleFavoriteTag(name);
      }
    });
  };
  const handleBatchMute = (tags: string[]) => {
    if (props.onBatchMuteTags) return props.onBatchMuteTags(tags);
    const cleaned = Array.from(new Set(tags.map(cleanTag).filter(Boolean)));
    if (!cleaned.length) return;
    void dispatchRpc("tags.plan_batch_actions", {
      selectedTags: cleaned,
      favoriteTags: [...effectiveFavoriteTags()],
      mutedTags: [...effectiveMutedTags()],
    }).finally(() => {
      for (const name of cleaned) {
        if (!effectiveMutedTags().includes(name)) handleMuteTag(name);
      }
    });
  };
  return {effectiveFavoriteTags,effectiveMutedTags,tagMeaningBanner,handleFavoriteTag,
    handleMuteTag,handleInspectTag,handleBatchFavorite,handleBatchMute};
}
