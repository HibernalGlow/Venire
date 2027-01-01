import {expect, test} from "bun:test";
import {identityActionMetrics} from "./detail_action_metrics.ts";

test("Flutter button heights and icon overflow reserve the final slot", () => {
  expect(identityActionMetrics(259, 6)).toEqual({height:36,visible:4,overflow:true});
  expect(identityActionMetrics(260, 6)).toEqual({height:38,visible:4,overflow:true});
  expect(identityActionMetrics(274, 6)).toEqual({height:38,visible:6,overflow:false});
  expect(identityActionMetrics(320, 7)).toEqual({height:42,visible:5,overflow:true});
  expect(identityActionMetrics(348, 7)).toEqual({height:42,visible:7,overflow:false});
});
test("all actionable widths retain a primary action and space for overflow", () => {
  for (let w=88; w<=600; w++) {
    for (let n=1; n<=7; n++) {
      const {height,visible,overflow} = identityActionMetrics(w,n);
      const slots = visible + Number(overflow);
      if (visible < 1 || visible > n || slots * (height+8) - 2 > w || overflow !== (n > visible))
        throw new Error(JSON.stringify({w,n,height,visible,overflow}));
    }
  }
});
