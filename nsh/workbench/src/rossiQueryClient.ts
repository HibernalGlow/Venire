import type { RossiQuery } from "./stateContracts/rossiQueries";
import type { RossiResponse, RossiResult } from "./stateContracts/rossiResults";
import type { StateFacadePort } from "./venireStateClient";

export type { RossiQuery };
type ByOp = { [Result in RossiResult as Result["op"]]: Result["data"] };

/** Only this boundary accepts pre-NSH-125 unwrapped responses. */
export function queryRossi<Q extends RossiQuery>(
  facade: Pick<StateFacadePort, "rossiQuery"> | null,
  request: Q,
): ByOp[Q["op"]] | null {
  if (!facade?.rossiQuery) return null;
  try {
    const result = JSON.parse(facade.rossiQuery(JSON.stringify(request))) as RossiResponse | null;
    if (result == null) return null;
    if (typeof result === "object" && "ok" in result) {
      if (result.ok !== true || result.op !== request.op || result.data === undefined) return null;
      return result.data as ByOp[Q["op"]];
    }
    if (typeof result === "object" && Object.hasOwn(result, "error")) return null;
    return result as ByOp[Q["op"]];
  } catch {
    return null;
  }
}
