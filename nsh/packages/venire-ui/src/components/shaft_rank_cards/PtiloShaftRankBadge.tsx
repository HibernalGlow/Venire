// Preserve the original card API. The AST rule owns rank colors and layout.
import { getDetailScheme, type VenireDetailScheme } from "../detail/detail_tokens";
import { PtiloShaftRankBadge as GeneratedBadge } from "./PtiloShaftRankBadgeReactive";

export interface PtiloShaftRankBadgeProps {
  readonly rank: number;
  readonly isDark: () => boolean;
  readonly scheme?: () => VenireDetailScheme;
}

export function PtiloShaftRankBadge(props: PtiloShaftRankBadgeProps) {
  return <GeneratedBadge rank={() => props.rank}
    scheme={() => props.scheme?.() ?? getDetailScheme(props.isDark(), "calm_m3e")} />;
}
