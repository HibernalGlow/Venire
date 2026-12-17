"""Generate notes from the build commit and publish only complete drafts."""
import argparse
import json
import re
import subprocess
from pathlib import Path

PRODUCTS = {
    "venire": ("flutter/apps/unified", ["rossi", "ptilo", "Night-Reader"]),
    "rossi": ("releases/rossi", ["rossi"]),
    "ptilo": ("releases/ptilo", ["ptilo"]),
}
ROOT = "https://github.com/HibernalGlow/Venire"


def git(*args, cwd="."):
    return subprocess.check_output(["git", *args], cwd=cwd, text=True).strip()


def previous(product, head):
    tags = git("tag", "--merged", head + "^", "--list", product + "-v*",
               "--sort=-version:refname").splitlines()
    return next((t for t in tags if re.fullmatch(product + r"-v\d+\.\d+\.\d+", t)), None)


def section(name, url, base, end, cwd=".", paths=()):
    span = f"{base}..{end}" if base else end
    link = f"{url}/compare/{base}...{end}" if base else f"{url}/commits/{end}"
    rows = git("log", "--no-merges", "--format=%H %s", span, "--", *paths,
               cwd=cwd).splitlines()
    lines = [f"### {name}", "", f"[完整提交记录]({link})", ""]
    for row in rows:
        sha, _, title = row.partition(" ")
        if title.startswith(("chore(main): release ", "chore(vendor):")):
            continue
        title = title[:150].replace("@", "@\u200b").replace("<", "&lt;")
        lines.append(f"- {title} ([{sha[:8]}]({url}/commit/{sha}))")
        if len(lines) == 16:
            break
    return "\n".join(lines).rstrip()


def notes(product, head, vendor=Path("vendor")):
    base = previous(product, head)
    paths = () if product == "venire" else (
        "flutter/packages", "core", "bridges", f"vendor/{product}", f"releases/{product}")
    sections = [section("Venire" if not paths else "宿主与共享组件",
                        ROOT, base, head, paths=paths)]
    for name in PRODUCTS[product][1]:
        label = name.title()
        path = "vendor/" + name
        end = git("rev-parse", head + ":" + path)
        repo = vendor / name
        if git("rev-parse", "--show-toplevel", cwd=repo) != str(repo.resolve()):
            raise ValueError(f"Missing checkout: {repo}")
        url = git("config", "-f", ".gitmodules", "--get", f"submodule.{path}.url")
        old = git("ls-tree", base, path).split() if base else []
        start = old[2] if old else None
        if start == end:
            continue
        # Restrict first releases and rewritten histories to integrated pins.
        chain = set(git("rev-list", "--first-parent", end, cwd=repo).splitlines())
        if start not in chain:
            pins = git("log", "--first-parent", "--raw", "--no-abbrev", "--format=",
                       f"{base}..{head}" if base else head, "--", path)
            start = next((line.split()[3] for line in reversed(pins.splitlines())
                          if line.startswith(":") and line.split()[3] in chain), end)
        url = url.removesuffix(".git")
        if start == end:
            sections.append(f"### {label}\n\n[接入版本 {end[:8]}]({url}/tree/{end})")
        else:
            sections.append(section(label, url, start, end, repo))
    return "\n\n".join(sections) + "\n"


def check_draft(release, product, version, head):
    tag = f"{product}-v{version}"
    if not release["isDraft"] or release["tagName"] != tag or release["targetCommitish"] != head:
        raise ValueError("Expected a draft for this exact tag and build commit")
    required = {f"{product.title()}-{version}-arm64.apk"}
    if product == "venire":
        required.add(f"Venire-{version}-macOS.zip")
    missing = required - {a["name"] for a in release["assets"]
                          if a["state"].lower() == "uploaded" and a["size"] > 0}
    if missing:
        raise ValueError(f"Missing artifacts: {sorted(missing)}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("product", choices=PRODUCTS)
    parser.add_argument("tag")
    parser.add_argument("--publish", action="store_true")
    args = parser.parse_args()
    head = git("rev-parse", "HEAD")
    package = PRODUCTS[args.product][0]
    version = json.loads(Path(".release-please-manifest.json").read_text())[package]
    if args.tag != f"{args.product}-v{version}":
        parser.error("Tag and product version disagree")
    body = notes(args.product, head)
    if not args.publish:
        print(body, end="")
        return
    release = json.loads(subprocess.check_output([
        "gh", "release", "view", args.tag, "--json", "isDraft,tagName,targetCommitish,assets"]))
    check_draft(release, args.product, version, head)
    subprocess.run(["gh", "release", "edit", args.tag, "--notes-file", "-", "--draft=false"],
                   input=body, text=True, check=True)


if __name__ == "__main__":
    main()
