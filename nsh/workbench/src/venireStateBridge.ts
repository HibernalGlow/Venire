/**
 * Thin NSH subscription bridge over `venire-state-nshm` (`NSH-44`, ADR-0028).
 *
 * Architectural boundaries:
 * - Single source of truth: ALL domain state transitions, validation, account
 *   isolation, and monotonic `revision` live in `core/venire_state_core` (Crux 0.20).
 * - Zero parallel business state in TS: this module holds only the latest
 *   lightweight `Revisioned<VenireViewModel>` projection and updates its signal
 *   in batches from Rust domain patches, with legacy full-snapshot fallback.
 * - UI transients (hover, popover, scroll, animation progress, draft input)
 *   must NEVER be passed through this bridge.
 */

import { signal, batch } from "nsh";
import { createStateClient, type StateFacadePort } from "./venireStateClient";
import { StateFacade } from "venire-state-nshm";
import { registerRossiStateFacade } from "./rossiCruxBridge";
import { registerFeedDensityStateFacade } from "./feedDensityCruxBridge";
import {
  registerRpcCacheSessionClearer,
  registerRpcCacheStateFacade,
} from "./rpcCacheCruxBridge";
import { clearDiscoverWidgetSessionCache } from "./discoverWidgetSources";

registerRossiStateFacade(StateFacade);
registerFeedDensityStateFacade(StateFacade);
registerRpcCacheStateFacade(StateFacade);
registerRpcCacheSessionClearer(clearDiscoverWidgetSessionCache);

export * from "./venireStateClient";

export function createVenireStateBridge(facade: StateFacadePort = StateFacade) {
  return createStateClient(facade, { signal, batch });
}
