// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/i18n/strings_zh_CN.g.dart
import { type JSX } from "nsh";
import {
  TranslationProvider,
  type PtiloTranslations,
} from "./strings.g.gen";

export const ZH_CN_TRANSLATIONS: PtiloTranslations = {
  locale: "zh-CN",
  common: {
    ok: "确定",
    cancel: "取消",
    retry: "重试",
    refresh: "刷新",
    search: "搜索",
    settings: "设置",
    back: "返回",
    close: "关闭",
    loading: "加载中…",
    empty: "暂无内容",
  },
  telegram: {
    title: "Telegram",
    chats: "会话",
    messages: "消息",
    account: "账号",
    logout: "退出登录",
    spoilerReveal: "剧透遮罩，点击查看",
    retryMedia: "媒体加载失败",
    videoPreview: "视频预览",
    openInReader: "在阅读器打开",
  },
};

export interface TreeZhCnTranslationsProps {
  readonly overrides?: Partial<PtiloTranslations>;
  readonly children?: JSX.Element;
}

export function Tree_Translations_of(props: TreeZhCnTranslationsProps = {}) {
  const merged: PtiloTranslations = {
    locale: props.overrides?.locale ?? ZH_CN_TRANSLATIONS.locale,
    common: { ...ZH_CN_TRANSLATIONS.common, ...props.overrides?.common },
    telegram: { ...ZH_CN_TRANSLATIONS.telegram, ...props.overrides?.telegram },
  };
  return <TranslationProvider value={merged}>{props.children}</TranslationProvider>;
}
