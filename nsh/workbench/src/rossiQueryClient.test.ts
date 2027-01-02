import { describe, expect, test } from "bun:test";
import { queryRossi } from "./rossiQueryClient";
import { createStateClient, EMPTY_VENIRE_VIEW_MODEL } from "./venireStateClient";

function makeSignals() {
  return {
    signal<T>(value: T) {
      let current = value;
      const read = (() => current) as {
        (): T;
        set(next: T): void;
        update(fn: (prev: T) => T): void;
      };
      read.set = (next: T) => {
        current = next;
      };
      read.update = (fn: (prev: T) => T) => {
        current = fn(current);
      };
      return read;
    },
    batch: <T>(fn: () => T) => fn(),
  };
}

describe("rossiQueryClient & legacy subscription regression (NSH-125)", () => {
  test("unwraps generated { ok: true, op, data } envelope", () => {
    const out = queryRossi(
      {
        rossiQuery: () => JSON.stringify({ ok: true, op: "compare_version", data: { ordering: 1 } }),
      },
      { op: "compare_version", left: "2.0", right: "1.0" },
    );
    expect(out).toEqual({ ordering: 1 });
  });

  test("rejects failure envelope, mismatched op, missing data, and malformed JSON", () => {
    const req = { op: "compare_version", left: "2", right: "1" } as const;
    expect(queryRossi(null, req)).toBeNull();
    expect(queryRossi({}, req)).toBeNull();
    expect(
      queryRossi({ rossiQuery: () => JSON.stringify({ ok: false, error: "bad_request" }) }, req),
    ).toBeNull();
    expect(
      queryRossi(
        { rossiQuery: () => JSON.stringify({ ok: true, op: "translate_tag", data: { translations: [] } }) },
        req,
      ),
    ).toBeNull();
    expect(
      queryRossi({ rossiQuery: () => JSON.stringify({ ok: true, op: "compare_version" }) }, req),
    ).toBeNull();
    expect(queryRossi({ rossiQuery: () => "{not-json" }, req)).toBeNull();
  });

  test("keeps compatibility for pre-NSH-125 unwrapped responses while rejecting legacy errors", () => {
    const req = { op: "compare_version", left: "2", right: "1" } as const;
    expect(
      queryRossi({ rossiQuery: () => JSON.stringify({ ordering: -1 }) }, req),
    ).toEqual({ ordering: -1 });
    expect(
      queryRossi({ rossiQuery: () => JSON.stringify({ error: "legacy_error" }) }, req),
    ).toBeNull();
  });

  test("createStateClient supports subscribeDelta and falls back cleanly to legacy subscribe", () => {
    const updated = {
      ...EMPTY_VENIRE_VIEW_MODEL,
      revision: 2,
      data: {
        ...EMPTY_VENIRE_VIEW_MODEL.data,
        last_host_error: "offline",
      },
    };
    const cleared = {
      ...updated,
      revision: 3,
      data: {
        ...updated.data,
        last_host_error: null,
      },
    };

    const deltaResponses = [
      { kind: "snapshot", cursor: "0:0", snapshot: EMPTY_VENIRE_VIEW_MODEL },
      { kind: "delta", cursor: "0:2", revision: 2, data: { last_host_error: "offline" } },
      { kind: "unchanged", cursor: "0:2", revision: 2 },
      { kind: "delta", cursor: "0:3", revision: 3, data: { last_host_error: null } },
    ];
    const deltaClient = createStateClient(
      {
        dispatch: () => JSON.stringify({ ok: true, changed: false, revision: 0 }),
        subscribe: () => JSON.stringify({ revision: 0, changed: false }),
        subscribeDelta: () => JSON.stringify(deltaResponses.shift()),
        getViewModel: () => JSON.stringify(cleared),
        execute: async () => JSON.stringify({ ok: true, command: "ping", revision: 0 }),
      },
      makeSignals(),
    );

    expect(deltaClient.hydrate().revision).toBe(0);
    expect(deltaClient.sync().view_model?.data.last_host_error).toBe("offline");
    expect(deltaClient.sync().changed).toBe(false);
    expect(deltaClient.sync().view_model?.data.last_host_error).toBeNull();

    const legacyClient = createStateClient(
      {
        dispatch: () => JSON.stringify({ ok: true, changed: true, revision: 2 }),
        subscribe: (since) =>
          JSON.stringify({
            revision: 2,
            changed: since < 2,
            view_model: since < 2 ? updated : undefined,
          }),
        getViewModel: () => JSON.stringify(EMPTY_VENIRE_VIEW_MODEL),
        execute: async () => JSON.stringify({ ok: true, command: "ping", revision: 2 }),
      },
      makeSignals(),
    );

    expect(legacyClient.hydrate().revision).toBe(0);
    expect(legacyClient.sync().view_model?.data.last_host_error).toBe("offline");
    expect(legacyClient.sync().changed).toBe(false);
  });
});
