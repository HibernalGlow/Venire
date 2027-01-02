// Run with npm --prefix tools/state-contracts run generate (or check).
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { compile } = require("json-schema-to-typescript");
const Ajv = require("ajv");
const ts = require("typescript");

const root = path.resolve(__dirname, "../..");
const output = path.join(root, "nsh/workbench/src/stateContracts");
const check = process.argv.includes("--check");
const banner = "// Generated from Rust by tools/state-contracts. Edit the Rust contract and regenerate.\n";
const files = new Map();

// Preserve tuples, tagged unions, nested arrays and index signatures. The JSON
// Schema compiler's default output would allow mutation of shared projections.
function readonlyTypes(source) {
  const file = ts.createSourceFile("wire.ts", source, ts.ScriptTarget.Latest, true);
  if (file.parseDiagnostics.length) throw new Error("Invalid generated TypeScript");
  const transformed = ts.transform(file, [context => {
    const f = context.factory;
    const readonly = () => f.createModifier(ts.SyntaxKind.ReadonlyKeyword);
    function visit(node) {
      const n = ts.visitEachChild(node, visit, context);
      if (ts.isPropertySignature(n)) {
        return f.updatePropertySignature(n, [readonly()], n.name, n.questionToken, n.type);
      }
      if (ts.isIndexSignatureDeclaration(n)) {
        return f.updateIndexSignature(n, [readonly()], n.parameters, n.type);
      }
      if (ts.isArrayTypeNode(n) || ts.isTupleTypeNode(n)) {
        return f.createTypeOperatorNode(ts.SyntaxKind.ReadonlyKeyword, n);
      }
      if (ts.isTypeLiteralNode(n)) ts.setEmitFlags(n, ts.EmitFlags.SingleLine);
      return n;
    }
    return node => ts.visitNode(node, visit);
  }]);
  const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });
  const result = printer.printFile(transformed.transformed[0]);
  transformed.dispose();
  return result.replaceAll("} | {", "}\n    | {");
}

async function generate() {
  const data = JSON.parse(execFileSync("cargo", [
    "run", "--locked", "--quiet", "--manifest-path", "nsh/workbench/ext/venire-state-nshm/Cargo.toml",
    "--features", "schema", "--example", "state_contracts",
  ], { cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 }));
  // Serde skips the outer Option::None. A present patch key has the exact
  // snapshot field type (including null only for genuinely nullable fields).
  const { ViewDelta, VenireViewModel } = data.outputs.definitions;
  const keys = schema => Object.keys(schema.properties).sort().join(",");
  if (keys(ViewDelta) !== keys(VenireViewModel)) throw new Error("Projection and delta keys differ");
  ViewDelta.properties = structuredClone(VenireViewModel.properties);
  const ajv = new Ajv({ strict: false, validateFormats: false });
  // The TS compiler drops sibling properties of oneOf. Keep the flattened
  // Serde success flag and reference the tagged result instead of inlining it.
  const [success, failure] = data.results.definitions.RossiResponse.anyOf;
  if (JSON.stringify(success.oneOf) !== JSON.stringify(data.results.definitions.RossiResult.oneOf)
      || data.reply.ok !== true || data.failure.ok !== false) throw Error("Unexpected Rossi envelope");
  delete success.oneOf;
  success.properties.ok.const = true;
  failure.properties.ok.const = false;
  data.results.definitions.RossiResponse.anyOf[0] = {
    allOf: [success, { $ref: "#/definitions/RossiResult" }],
  };
  const validateQuery = ajv.compile(data.queries);
  if (!validateQuery(data.query)) throw new Error(ajv.errorsText(validateQuery.errors));
  const operations = schema => schema.oneOf.map(branch => branch.properties.op.const).sort().join(",");
  if (operations(data.queries) !== operations(data.results.definitions.RossiResult)) {
    throw new Error("Rossi query and result operations differ");
  }
  for (const [key, schema, samples] of [
    ["inputs", data.inputs, { event: [data.input] }],
    ["outputs", data.outputs, { snapshot: [data.initial, data.active], delta: [data.delta] }],
    ["rossiQueries", data.queries, {}],
    ["rossiResults", data.results, { response: [data.reply, data.failure] }],
  ]) {
    for (const [field, values] of Object.entries(samples)) {
      const validate = ajv.compile({ definitions: schema.definitions, ...schema.properties[field] });
      for (const value of values) {
        if (!validate(value)) throw new Error(ajv.errorsText(validate.errors));
      }
    }
    const source = await compile(schema, schema.title, {
      additionalProperties: false, unknownAny: true, format: false, bannerComment: "",
    });
    files.set(key + ".d.ts", readonlyTypes(source));
  }
  files.set("initial.ts", 'import type { Revisioned } from "./outputs";\n\n' +
    "export const EMPTY_VENIRE_VIEW_MODEL: Revisioned = " + JSON.stringify(data.initial, null, 2) + ";\n");
  fs.mkdirSync(output, { recursive: true });
  for (const [name, source] of files) {
    const target = path.join(output, name);
    const content = banner + source;
    if (content.split("\n").length > 1001) throw new Error(name + " exceeds 1000 lines");
    if (check) {
      if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== content) {
        throw new Error(name + " is stale. Run npm --prefix tools/state-contracts run generate");
      }
    } else {
      fs.writeFileSync(target, content);
    }
  }
  if (check) await require("./test.cjs")(data);
  console.log("Validated Rust event, snapshots, patch and Rossi queries. " + files.size + " generated files " + (check ? "verified" : "updated"));
}

generate().catch(error => { console.error(error); process.exitCode = 1; });
