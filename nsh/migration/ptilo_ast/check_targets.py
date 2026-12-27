"""Validate TSX coverage against the NSH compiler's actual file list."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import re
import subprocess

root = Path(__file__).resolve().parents[3]
here = Path(__file__).resolve().parent
out = here / "out"
lookup = defaultdict(dict)
groups = {
    "A": {"settings"}, "M-detail": {"detail"}, "C": {"discover"}, "D": {"search_workspace"},
    "E": {"library", "me"}, "F": {"dialogs", "reactions"},
    "G": {"downloads", "quick_review", "web_media", "gesture"}, "H": {"x", "telegram"},
    "M": {"reader", "shell", "workspace", "core", "i18n", "app"},
}


def group(path):
    parts = Path(path).parts
    domain = parts[5] if "components" in parts else parts[parts.index("src") + 1]
    owner, = [key for key, values in groups.items() if domain in values]
    return owner


def record(path, line, entry):
    if not path.endswith(".gen.tsx") or line in lookup[path]:
        raise ValueError((path, line))
    lookup[path][line] = {key: entry[key] for key in ("file", "sourceLine", "id", "key", "status")}


inventory = {}
for raw in (out / "bulk-coverage.jsonl").read_text().splitlines():
    r = json.loads(raw)
    path = r["target"]
    record(path, r["line"], r)
    impl = r["implementation"]
    if impl:
        record(impl["target"], impl["line"], r)
    item = inventory.setdefault(path, dict(group=group(path), source=r["file"], target=path,
                                           status=Counter(), implementations=set()))
    item["status"][r["status"]] += 1
    if impl:
        item["implementations"].add(impl["target"])

for item in inventory.values():
    item["implementations"] = sorted(item["implementations"])
(out / "agent-files.json").write_text(json.dumps(list(inventory.values()), indent=2)+"\n")
for key in groups:
    print(key, sum(x["group"] == key for x in inventory.values()), "Dart files")

result = subprocess.run(["nsh", "check", "--offline", "--", "--listFiles"], cwd=here / "mirror",
                        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
(out / "nsh-files.log").write_text(result.stdout)
compiled, diagnostics = set(), []
for line in result.stdout.splitlines():
    if line.endswith(".gen.tsx"):
        compiled.add((here / "mirror" / line).resolve())
    if "error TS" not in line:
        continue
    error = {"message": line}
    if match := re.match(r"(.+?)\((\d+),(\d+)\): error TS", line):
        p = (here / "mirror" / match[1]).resolve()
        if p.is_relative_to(root):
            path = str(p.relative_to(root))
            n = int(match[2])
            error.update(target=path, line=n, column=int(match[3]))
            candidates = [i for i in lookup.get(path, {}) if i <= n]
            if candidates:
                i = max(candidates)
                error.update(match="exact" if i == n else "preceding", source=lookup[path][i])
    diagnostics.append(error)
missing = sorted(p for p in lookup if root / p not in compiled)
(out / "compiler-errors.json").write_text(json.dumps(dict(missing=missing, diagnostics=diagnostics), indent=2)+"\n")
if result.returncode or missing or diagnostics:
    print(result.stdout[:2000])
    raise SystemExit(f"See out/compiler-errors.json ({len(missing)} missing, {len(diagnostics)} errors)")
for path, entries in lookup.items():
    lines = (root / path).read_text().splitlines()
    if len(lines) > 1000:
        raise ValueError(path)
    for number, entry in entries.items():
        line = lines[number-1]
        if not line.strip() or (path in inventory and ("/* %s L%d " % (entry["key"],entry["sourceLine"])) not in line):
            raise ValueError((path, number, entry))
print(f"PASS {len(lookup)} generated files compiled, all source line mappings checked")
