// Exercise the client with Rust-produced JSON and synchronous signal spies, no UI host.
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
require.extensions[".ts"] = (mod, file) => {
  const result = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  mod._compile(result.outputText, file);
};
const { createStateClient } = require("../../nsh/workbench/src/venireStateClient.ts");
const { createVenireDomainAdapters } = require("../../nsh/workbench/src/venireStateDomainAdapters.ts");

module.exports = async function verify({ initial, active, input, delta, query, reply, failure }) {
  let lastRead;
  const signals = {
    signal(value) {
      const read = () => { lastRead = read; return value; };
      read.writes = 0;
      read.set = next => { value = next; read.writes++; };
      read.update = fn => read.set(fn(value));
      return read;
    },
    batch: fn => fn(),
  };
  let fullReads = 0;
  const queue = [
    ["", { kind: "snapshot", snapshot: initial, cursor: "0:0" }],
    ["0:0", delta],
    [delta.cursor, { kind: "unchanged", cursor: delta.cursor, revision: 1 }],
    [delta.cursor, { kind: "delta", cursor: "0:4", revision: 4, data: { last_host_error: "retry" } }],
    ["0:4", { kind: "delta", cursor: "0:5", revision: 5, data: { last_host_error: null } }],
    ["0:5", { kind: "delta", cursor: "0:6", revision: 6, data: { downloads: null } }],
    ["", { kind: "snapshot", snapshot: initial, cursor: "1:0" }],
  ];
  const facade = {
    subscribeDelta(cursor) {
      const [expected, next] = queue.shift();
      assert.equal(cursor, expected);
      return JSON.stringify(next);
    },
    getViewModel() { fullReads++; return JSON.stringify(active); },
    dispatch(raw) {
      assert.deepEqual(JSON.parse(raw), input);
      return JSON.stringify({ ok: true, changed: true, revision: 1 });
    },
    execute: async () => JSON.stringify({ ok: true, revision: 0, command: "reset_for_test" }),
  };
  const client = createStateClient(facade, signals);
  const ask = response => createStateClient({
    rossiQuery(raw) {
      assert.deepEqual(JSON.parse(raw), query);
      return JSON.stringify(response);
    },
  }, signals).rossiQuery(query);
  assert.deepEqual(ask(reply), { ordering: 1 });
  assert.equal(ask(failure), null);
  assert.equal(ask({ ...reply, op: "translate_tag" }), null);
  assert.deepEqual(ask(reply.data), reply.data);
  assert.equal(ask({ error: "legacy" }), null);
  const adapters = createVenireDomainAdapters(client);
  assert.deepEqual(client.hydrate(), initial);
  const downloads = client.downloads();
  const downloadSignal = lastRead;
  client.domain("artist_workspace");
  const artistSignal = lastRead;
  assert.equal(adapters.artistWorkspace.openArtist("pixiv", "1", "Example").ok, true);
  assert.deepEqual(client.snapshot(), active);
  assert.equal(adapters.artistWorkspace.view().active.active_tab, "illusts");
  assert.equal(client.downloads(), downloads);
  assert.equal(downloadSignal.writes, 0);
  assert.equal(artistSignal.writes, 1);
  assert.equal(client.sync().changed, false);
  assert.equal(client.updateCount(), 2);
  assert.equal(client.sync().view_model.data.last_host_error, "retry");
  assert.equal(client.sync().view_model.data.last_host_error, null);
  assert.equal(fullReads, 0);
  assert.deepEqual(client.sync().view_model, active);
  assert.equal(fullReads, 1);
  await client.resetForTest();
  assert.deepEqual(client.snapshot(), initial);
  assert.equal(queue.length, 0);

  const legacy = createStateClient({
    getViewModel: () => JSON.stringify(initial),
    subscribe: since => {
      assert.equal(since, 0);
      return JSON.stringify({ revision: 1, changed: true, view_model: active });
    },
  }, signals);
  assert.deepEqual(legacy.hydrate(), initial);
  assert.deepEqual(legacy.sync().view_model, active);
  console.log("Client verified: Rust patch, selectors, no-op, null, fallback, reset and legacy subscription");
};
