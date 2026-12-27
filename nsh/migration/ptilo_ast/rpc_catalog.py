"""Resolve transport.invoke and forwarding methods by library-qualified Dart symbol."""
from collections import defaultdict
import json
from pathlib import Path
import re
import sys

invoke = "package:ptilo_bridge/src/ptilo_core_transport.dart#PtiloCoreTransport#invoke"
scans = list(map(json.loads, Path("out/scan.jsonl").read_text().splitlines()))
definitions = {(unit["file"], d["owner"]): d for unit in scans for d in unit["definitions"]}
calls = defaultdict(list)
for unit in scans:
    for c in unit["calls"]:
        if c["symbol"]:
            calls[c["symbol"]].append(dict(c, file=unit["file"]))

methods = defaultdict(set)
sites, gaps = [], []


def signature(arg):
    if arg is None:
        return "Record<string, never>"
    fields = arg.get("map")
    if fields is None:
        return "RpcObject"
    props, extra = {}, False
    for item in fields:
        if not item or not item.get("key"):
            extra = True
            continue
        dtype = item["type"] or ""
        target = {"String": "string", "int": "number", "double": "number",
                  "num": "number", "bool": "boolean"}.get(dtype.rstrip("?"), "RpcValue")
        optional = "?" if item.get("omitNull") else ""
        if dtype.endswith("?") and not optional:
            target += " | null"
        key = json.dumps(item["key"])
        props[key] = f'{key}{optional}: {target}'
    if not props:
        return "RpcObject" if extra else "Record<string, never>"
    return "{ " + ", ".join(props.values()) + " }" + (" & RpcObject" if extra else "")


def trace(c, prefix="", chain=(), fixed=None, param_key=None):
    origin = {k: c[k] for k in ("file", "owner", "line", "symbol")}
    args = c.get("args", [])
    first = (next((a for a in args if a["key"] == param_key), {}) if param_key
             else args[0] if args else {})
    payload = next((a for a in args if a["key"] == "params"), None)
    if fixed is not None:
        if "map" in fixed:
            # Inline only the resolved forwarding slot, preserving override order.
            fields = []
            for field in fixed["map"]:
                if field and field.get("spread") == "params":
                    fields.extend(payload.get("map", [None]) if payload else [])
                else:
                    fields.append(field)
            payload = {"map": fields}
        else:
            payload = fixed
    route = [*chain, origin]
    names = first.get("alternatives", [first.get("literal")])
    if names and all(isinstance(n, str) and re.fullmatch(r"[a-zA-Z0-9_.-]+", n) for n in names):
        for name in names:
            method = prefix + name
            contract = signature(payload)
            methods[method].add(contract)
            sites.append(dict(method=method, contract=contract, chain=route))
        return
    expr = first.get("expr", "")
    forwarded = re.fullmatch(r"""['"]([a-z_]+\.)\$operation['"]""", expr)
    decl = definitions.get((c["file"], c["owner"]), {})
    sym = decl.get("symbol")
    param = "operation" if forwarded else expr
    if ((expr in ("method", "operation") or forwarded) and sym and calls.get(sym)
            and re.search(r"\bString\s+" + param + r"\b", decl.get("params", ""))
            and all(link["symbol"] != sym for link in route)):
        for caller in calls[sym]:
            trace(caller, prefix + (forwarded[1] if forwarded else ""), route,
                  None if payload and payload.get("expr") == "params" else payload, param)
        return
    gaps.append(dict(chain=route, expression=expr, prefix=prefix))


for call in calls[invoke]:
    trace(call)
if not sites or "dictionary.presets" not in methods or "search.parse_smart_route" not in methods:
    raise ValueError("Lost known RPC paths. Check scanner symbols and bridge definitions.")
lines = ['// Generated from resolved transport calls by rpc_catalog.py.',
         'import { PtiloBackend } from "venire-ptilo-native";', '',
         'type RpcValue = string | number | boolean | null | readonly RpcValue[] | RpcObject;',
         'interface RpcObject { readonly [key: string]: RpcValue }',
         'export interface RpcParams {']
for method, shapes in sorted(methods.items()):
    lines.append(f'  {json.dumps(method)}: {" | ".join(sorted(shapes))};')
lines += ['}', '', 'export type RpcMethod = keyof RpcParams;',
          '// Preserve the raw envelope. Decoding and error policies vary per Dart client.',
          'export function dispatch<K extends RpcMethod>(method: K, params: RpcParams[NoInfer<K>]): Promise<string> {',
          '  return PtiloBackend.dispatchJson(method, JSON.stringify(params));', '}', '']
text = "\n".join(lines)
target = Path("../../workbench/src/ptilo/catalog.gen.ts")
if len(lines) > 1000:
    raise ValueError("Split RPC catalog by domain")
if "--check" in sys.argv:
    if target.read_text() != text:
        raise SystemExit("Stale RPC catalog")
else:
    if target.exists() and not target.read_text().startswith(lines[0] + "\n"):
        raise SystemExit(f"Review divergent target: {target}")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text)
summary = dict(direct=len({c["rpc"] for c in calls[invoke] if c.get("rpc")}),
               unique=len(methods), paths=len(sites), dynamic=len(gaps),
               openPayloads=sum(any("RpcObject" in sig for sig in shapes) for shapes in methods.values()))
Path("out/rpc-catalog.json").write_text(json.dumps(dict(summary=summary, sites=sites, gaps=gaps), indent=2)+"\n")
print(summary)
