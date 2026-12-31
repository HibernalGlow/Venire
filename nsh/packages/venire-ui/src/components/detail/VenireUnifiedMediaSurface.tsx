import { NativePlaybackSurface } from "./NativePlaybackSurface";
import type { VenireDetailScheme } from "./detail_tokens";
import type { MediaPlaybackOwner, VenireMediaDescriptor } from "./media_playback_session";
import type { UgoiraResolvedGif } from "./ptilo_detail_ugoira_player_parts";

export interface VenireUnifiedMediaSurfaceProps {
  readonly media: VenireMediaDescriptor;
  readonly surfaceRole: Exclude<MediaPlaybackOwner, "none">;
  readonly scheme?: VenireDetailScheme;
  readonly resolveUgoira?: (illustId: number) => Promise<UgoiraResolvedGif | null>;
  readonly onOpenReader?: () => void;
  readonly height?: number;
  readonly fillContainer?: boolean;
  readonly compact?: boolean;
}

export function formatPlaybackClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

// Only the native lease owner can issue commands. Never create a second
// transport when a host lacks the native component.
export const VenireUnifiedMediaSurface = NativePlaybackSurface;
