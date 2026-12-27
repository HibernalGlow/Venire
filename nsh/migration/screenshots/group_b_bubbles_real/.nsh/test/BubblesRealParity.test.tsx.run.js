// Made by `nsh test`: runs the tests of BubblesRealParity.test.tsx.
import "../../BubblesRealParity.test.tsx";
import { performanceNow, run } from "nsh/test/runner";
{
  const system = globalThis.performance;
  const now = () => performanceNow() ?? system.now();
  globalThis.performance = Object.create(system, { now: { value: now, enumerable: true } });
}
run();
