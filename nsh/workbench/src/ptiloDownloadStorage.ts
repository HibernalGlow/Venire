/**
 * Thin `nshm` RPC client for Freya download storage roots, `.nomedia`, and migration (`NSH-48`).
 *
 * Delegates all path resolution, persistence, and validation directly to Rust
 * (`freya_core` / `freya_download_core` via `PtiloDownloadFacade`). Zero TSX path
 * concatenation, zero direct filesystem I/O, and zero parallel TS state machine.
 */

import { PtiloDownloadFacade } from "venire-ptilo-native";
import type { FreyaDownloadRootsSnapshot } from "../../packages/venire-ui/src/components/downloads/ptilo_download_storage_panel";
import type { FreyaNomediaEntry } from "../../packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles";
import {
  normalizeDownloadRootsSnapshot,
  normalizeNomediaEntries,
  unwrapStorageEnvelope,
  type StorageRpcRequest,
} from "./downloadStorageAdapter";

export interface DownloadStorageFacadeTransport {
  readonly downloadRootsGet?: () => Promise<string>;
  readonly downloadRootsSetDeliveryMode?: (mode: string) => Promise<string>;
  readonly downloadRootsSetAndroidUnified?: (unified: boolean) => Promise<string>;
  readonly downloadRootsSetActive?: (rootId: string) => Promise<string>;
  readonly downloadRootsRegister?: (
    rootId: string,
    location: string,
    kind: string,
    permissionOk: boolean,
    setActive: boolean,
  ) => Promise<string>;
  readonly downloadRootsUpdateHealth?: (
    rootId: string,
    permissionOk: boolean,
  ) => Promise<string>;
  readonly downloadNomediaList?: () => Promise<string>;
  readonly downloadNomediaSet?: (
    path: string,
    hidden: boolean,
    force: boolean,
  ) => Promise<string>;
  readonly downloadMigrationPlan?: (
    targetRootId: string,
    deleteSourceAfterVerify: boolean,
    resumeFromCheckpoint: boolean,
  ) => Promise<string>;
  readonly downloadMigrationExecute?: (
    targetRootId: string,
    deleteSourceAfterVerify: boolean,
    resumeFromCheckpoint: boolean,
  ) => Promise<string>;
}

export interface LiveDownloadStorageBundle {
  readonly snapshot: FreyaDownloadRootsSnapshot | null;
  readonly nomediaEntries: readonly FreyaNomediaEntry[];
}

function getDefaultTransport(): DownloadStorageFacadeTransport {
  return PtiloDownloadFacade as unknown as DownloadStorageFacadeTransport;
}

function formatStorageError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message.trim();
  }
  if (typeof err === "string" && err.trim().length > 0) {
    return err.trim();
  }
  return fallback;
}

export function isDownloadStorageFacadeReady(
  transport: DownloadStorageFacadeTransport = getDefaultTransport(),
): boolean {
  return (
    typeof transport?.downloadRootsGet === "function" &&
    typeof transport?.downloadNomediaList === "function"
  );
}

/**
 * Fetches authoritative Freya download roots and `.nomedia` visibility entries from Rust.
 */
export async function fetchLiveDownloadStorage(
  transport: DownloadStorageFacadeTransport = getDefaultTransport(),
): Promise<LiveDownloadStorageBundle> {
  if (!isDownloadStorageFacadeReady(transport)) {
    throw new Error("当前原生绑定不支持下载存储配置查询");
  }
  const [rootsRaw, nomediaRaw] = await Promise.all([
    transport.downloadRootsGet!(),
    transport.downloadNomediaList!(),
  ]);
  return {
    snapshot: normalizeDownloadRootsSnapshot(rootsRaw),
    nomediaEntries: normalizeNomediaEntries(nomediaRaw),
  };
}

/**
 * Dispatches a single typed `StorageRpcRequest` to `PtiloDownloadFacade` and verifies
 * the canonical `{ ok: true, data } / { ok: false, error }` envelope.
 */
export async function executeStorageRpcRequest(
  request: StorageRpcRequest,
  transport: DownloadStorageFacadeTransport = getDefaultTransport(),
): Promise<unknown> {
  let raw: string;
  switch (request.method) {
    case "download.roots.get":
      if (typeof transport.downloadRootsGet !== "function") {
        throw new Error("当前原生绑定不支持 download.roots.get");
      }
      raw = await transport.downloadRootsGet();
      break;
    case "download.nomedia.list":
      if (typeof transport.downloadNomediaList !== "function") {
        throw new Error("当前原生绑定不支持 download.nomedia.list");
      }
      raw = await transport.downloadNomediaList();
      break;
    case "download.roots.set_delivery_mode":
      if (typeof transport.downloadRootsSetDeliveryMode !== "function") {
        throw new Error("当前原生绑定不支持切换下载交付模式");
      }
      raw = await transport.downloadRootsSetDeliveryMode(request.params.mode);
      break;
    case "download.roots.set_android_unified":
      if (typeof transport.downloadRootsSetAndroidUnified !== "function") {
        throw new Error("当前原生绑定不支持切换 Android 统一落盘");
      }
      raw = await transport.downloadRootsSetAndroidUnified(request.params.unified);
      break;
    case "download.roots.set_active":
      if (typeof transport.downloadRootsSetActive !== "function") {
        throw new Error("当前原生绑定不支持切换活跃下载根目录");
      }
      raw = await transport.downloadRootsSetActive(request.params.rootId);
      break;
    case "download.roots.update_health":
      if (typeof transport.downloadRootsUpdateHealth !== "function") {
        throw new Error("当前原生绑定不支持更新目录权限健康状态");
      }
      raw = await transport.downloadRootsUpdateHealth(
        request.params.rootId,
        request.params.permissionOk,
      );
      break;
    case "download.roots.register":
      if (typeof transport.downloadRootsRegister !== "function") {
        throw new Error("当前原生绑定不支持注册下载根目录");
      }
      raw = await transport.downloadRootsRegister(
        request.params.rootId,
        request.params.location,
        request.params.kind,
        request.params.permissionOk,
        request.params.setActive,
      );
      break;
    case "download.nomedia.set":
      if (typeof transport.downloadNomediaSet !== "function") {
        throw new Error("当前原生绑定不支持切换 .nomedia 相册可见性");
      }
      raw = await transport.downloadNomediaSet(
        request.params.path,
        request.params.hidden,
        request.params.force,
      );
      break;
  }
  return unwrapStorageEnvelope(raw);
}

/**
 * Executes one or more `StorageRpcRequest` mutations via `PtiloDownloadFacade` and then
 * re-fetches authoritative state from Rust (`freya_download_core`).
 */
export async function executeStorageRpcBatchAndRefresh(
  requests: readonly StorageRpcRequest[],
  transport: DownloadStorageFacadeTransport = getDefaultTransport(),
): Promise<LiveDownloadStorageBundle> {
  try {
    const isPureRefresh =
      requests.length > 0 &&
      requests.every(
        (r) => r.method === "download.roots.get" || r.method === "download.nomedia.list",
      );
    if (!isPureRefresh) {
      for (const req of requests) {
        await executeStorageRpcRequest(req, transport);
      }
    }
    return await fetchLiveDownloadStorage(transport);
  } catch (err) {
    throw new Error(formatStorageError(err, "执行下载存储操作失败，请稍后重试"));
  }
}
