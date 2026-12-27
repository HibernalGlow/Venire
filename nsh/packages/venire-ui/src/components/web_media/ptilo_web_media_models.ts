/**
 * Pure models, URL validation, transient header release, and rejection assessment for `web_media/`:
 * - `vendor/ptilo/flutter/lib/features/web_media/ptilo_web_media_models.dart`
 * - `vendor/ptilo/flutter/lib/features/web_media/ptilo_browser_bubble.dart`
 * - `vendor/ptilo/flutter/lib/features/web_media/ptilo_browser_tab_view.dart`
 */

export type PtiloWebMediaKind = "image" | "animatedImage" | "video";

export type WebMediaTransferRejection =
  | "empty"
  | "blobUrl"
  | "mediaStreamUrl"
  | "dataUrl"
  | "drmProtected"
  | "mseOnly"
  | "unsupportedScheme";

export interface PtiloWebMediaItemInput {
  readonly url: string;
  readonly kind: PtiloWebMediaKind;
  readonly pageUrl: string;
  readonly pageTitle: string;
  readonly referer?: string | null;
  readonly posterUrl?: string | null;
  readonly mimeType?: string | null;
  readonly headers?: Record<string, string>;
  readonly drmProtected?: boolean;
  readonly mseOnly?: boolean;
  readonly rejection?: WebMediaTransferRejection | null;
  readonly rejectionDetail?: string | null;
}

/** 1:1 port of Dart `PtiloWebMediaItem` with transient header release semantics. */
export class PtiloWebMediaItemModel {
  readonly url: string;
  readonly kind: PtiloWebMediaKind;
  readonly pageUrl: string;
  readonly pageTitle: string;
  readonly referer: string | null;
  readonly posterUrl: string | null;
  readonly mimeType: string | null;
  readonly drmProtected: boolean;
  readonly mseOnly: boolean;
  readonly rejection: WebMediaTransferRejection | null;
  readonly rejectionDetail: string | null;

  private _headers: Record<string, string> | null;
  private _headersReleased = false;

  constructor(input: PtiloWebMediaItemInput) {
    this.url = input.url;
    this.kind = input.kind;
    this.pageUrl = input.pageUrl;
    this.pageTitle = input.pageTitle;
    this.referer = input.referer ?? null;
    this.posterUrl = input.posterUrl ?? null;
    this.mimeType = input.mimeType ?? null;
    this.drmProtected = Boolean(input.drmProtected);
    this.mseOnly = Boolean(input.mseOnly);
    this.rejection = input.rejection ?? null;
    this.rejectionDetail = input.rejectionDetail ?? null;
    this._headers =
      input.headers && Object.keys(input.headers).length > 0
        ? { ...input.headers }
        : null;
  }

  get headers(): Readonly<Record<string, string>> {
    if (this._headersReleased || !this._headers) return Object.freeze({});
    return Object.freeze({ ...this._headers });
  }

  get headersReleased(): boolean {
    return this._headersReleased;
  }

  releaseTransientHeaders(): void {
    this._headersReleased = true;
    this._headers = null;
  }

  get effectiveRejection(): WebMediaTransferRejection | null {
    if (this.rejection) return this.rejection;
    if (this.drmProtected) return "drmProtected";
    if (this.mseOnly) return "mseOnly";
    const trimmed = this.url.trim();
    if (trimmed.length === 0) return "empty";
    const lower = trimmed.toLowerCase();
    if (lower.startsWith("blob:")) return "blobUrl";
    if (lower.startsWith("mediastream:")) return "mediaStreamUrl";
    if (lower.startsWith("data:")) return "dataUrl";
    if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
      return "unsupportedScheme";
    }
    return null;
  }

  get transferable(): boolean {
    return this.effectiveRejection === null;
  }

  localizedRejectionReason(): string {
    const reason = this.effectiveRejection;
    if (!reason) {
      const detail = this.rejectionDetail?.trim() ?? "";
      return detail.length > 0 ? detail : "当前媒体暂不可转交";
    }
    switch (reason) {
      case "empty":
        return "媒体链接为空";
      case "blobUrl":
        return "浏览器内存 Blob 地址不支持跨容器转交";
      case "mediaStreamUrl":
        return "实时 MediaStream 流不支持转交";
      case "dataUrl":
        return "内联 Data URL 暂不支持直接转交";
      case "drmProtected":
        return "受 DRM 版权保护的媒体无法转交";
      case "mseOnly":
        return "仅限 MSE 分片流，暂不支持直接下载或阅读";
      case "unsupportedScheme":
        return "仅支持 HTTP / HTTPS 媒体链接";
    }
  }
}

export class PtiloWebMediaScanResultModel {
  readonly items: readonly PtiloWebMediaItemModel[];
  readonly pageUrl: string | null;
  readonly pageTitle: string;
  readonly downloadOnSend: boolean;
  private readonly onReleaseTransientHeaders?: () => void;

  constructor(opts: {
    items: readonly PtiloWebMediaItemModel[];
    pageUrl?: string | null;
    pageTitle?: string;
    downloadOnSend?: boolean;
    releaseTransientHeaders?: () => void;
  }) {
    this.items = opts.items;
    this.pageUrl = opts.pageUrl ?? null;
    this.pageTitle = opts.pageTitle ?? "";
    this.downloadOnSend = Boolean(opts.downloadOnSend);
    this.onReleaseTransientHeaders = opts.releaseTransientHeaders;
  }

  releaseSourceHeaders(): void {
    for (const item of this.items) {
      item.releaseTransientHeaders();
    }
    this.onReleaseTransientHeaders?.();
  }

  get transferableItems(): PtiloWebMediaItemModel[] {
    return this.items.filter((i) => i.transferable);
  }

  get rejectedItems(): PtiloWebMediaItemModel[] {
    return this.items.filter((i) => !i.transferable);
  }
}

/** 1:1 port of `openPtiloBrowserBubble` URL guard (`ptilo_browser_bubble.dart` L30-35). */
export function isValidPtiloBrowserInitialUrl(rawUrl: string | null | undefined): boolean {
  if (rawUrl == null) return true;
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0) return false;
  const match = /^(https?):\/\/([^/?#]+)/i.exec(trimmed);
  if (!match) return false;
  const authority = match[2];
  // Reject embedded credentials (`userInfo`) and empty host.
  if (authority.includes("@") || authority.trim().length === 0) return false;
  return true;
}
