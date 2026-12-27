// Run from any directory. Same-name pairs are review candidates, never parity evidence.
const ts = require("typescript");
const fs = require("node:fs");
const path = require("node:path");
const out = path.resolve(__dirname, "../out");
const repo = path.resolve(__dirname, "../../../..");
const scans = fs.readFileSync(path.join(out, "scan.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
const sources = new Map();
const library = d => d.symbol?.split("#")[0];
const events = names => names.filter(n => /^on[A-Z]/.test(n));
const difference = (a, b) => a.filter(n => !b.includes(n));
const states = new Map();
for (const row of scans) for (const d of row.definitions) {
  const state = /^State<([\w$]+)>$/.exec(d.base);
  if (!state || !library(d)) continue;
  const key = library(d) + "#" + state[1];
  if (!states.has(key)) states.set(key, []);
  states.get(key).push({ row, d });
}
let dartWidgetDefinitions = 0;
for (const row of scans) for (const d of row.definitions) {
  if (!["StatelessWidget", "StatefulWidget"].includes(d.base)) continue;
  const owners = [{row,d}, ...(states.get(d.symbol) ?? [])];
  const nodes = owners.flatMap(({row,d}) => row.nodes
    .filter(n => n.owner.startsWith(d.name + "."))
    .map(n => ({file:row.file, line:n.line, id:n.id, parent:n.parent, slot:n.slot, kind:n.kind})));
  const fields = row.state.filter(f => f.owner === d.name && !f.name.startsWith("_")).map(f => f.name);
  if (!sources.has(d.name)) sources.set(d.name, []);
  sources.get(d.name).push({source:row.file, dartLine:d.line, fields, nodes,
    stateOwners:owners.slice(1).map(s => s.d.name)});
  dartWidgetDefinitions++;
}
const skip = new Set([".nsh", "target", "node_modules", "dist", "build", "generated"]);
function walk(dir) {
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return skip.has(e.name) ? [] : walk(p);
    return e.isFile() && e.name.endsWith(".tsx") && !/\.(gen|generated|test)\.tsx$/.test(e.name) ? [p] : [];
  });
}
const files = ["packages/venire-ui/src","packages/site-shell/src","packages/reader-kit/src","workbench"]
  .flatMap(dir => walk(path.join(repo, "nsh", dir))).sort();
const program = ts.createProgram(files, {noEmit:true, noLib:true, noResolve:true, jsx:ts.JsxEmit.Preserve, target:ts.ScriptTarget.Latest});
const checker = program.getTypeChecker();
const matches = [];
let components = 0;
for (const file of files) {
  const sf = program.getSourceFile(file);
  if (sf.parseDiagnostics.length) throw new Error(file + ": TSX parse diagnostics");
  const position = n => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  function inspect(name, fn) {
    if (!name || !fn?.body) return;
    const jsx = [];
    function visit(n, parent) {
      if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n) || ts.isJsxFragment(n)) {
        const opening = ts.isJsxElement(n) ? n.openingElement : n;
        const attrs = opening.attributes?.properties.filter(ts.isJsxAttribute).map(a => a.name.getText(sf)) ?? [];
        const id = jsx.length;
        jsx.push({id, parent, line:position(n), tag:opening.tagName?.getText(sf) ?? "<>", events:events(attrs)});
        parent = id;
      }
      ts.forEachChild(n, child => visit(child, parent));
    }
    visit(fn.body, null);
    if (!jsx.length) return;
    components++;
    const param = fn.parameters[0];
    const type = param && checker.getTypeAtLocation(param);
    const props = type?.getProperties().map(p => p.name) ?? [];
    const known = !type || !(type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown));
    for (const d of sources.get(name) ?? []) {
      const review = known ? difference(d.fields, props) : null;
      matches.push({component:name, source:d.source, dartLine:d.dartLine, stateOwners:d.stateOwners,
        target:path.relative(repo,file), tsxLine:position(fn), dartNodes:d.nodes.length, jsxNodes:jsx.length,
        dartFields:d.fields, props, reviewFields:review, reviewCallbacks:review && events(review),
        extraProps:known ? difference(props,d.fields) : null, dartTree:d.nodes, jsxTree:jsx});
    }
  }
  for (const n of sf.statements) {
    if (!n.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    if (ts.isFunctionDeclaration(n)) inspect(n.name?.text,n);
    if (ts.isVariableStatement(n)) for (const d of n.declarationList.declarations) {
      const fn = d.initializer;
      if (fn && (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn))) inspect(d.name.getText(sf),fn);
    }
  }
}
const stats = {parsedTsx:files.length, components, dartWidgetDefinitions, exactNameMatches:matches.length,
  reviewCallbackPairs:matches.filter(m => m.reviewCallbacks?.length).length};
fs.writeFileSync(path.join(out,"manual-ast-audit.json"), JSON.stringify({
  schema:"ptilo-manual-ast-audit.v2", ...stats, matches
}, null, 2)+"\n");
console.log(JSON.stringify(stats));
