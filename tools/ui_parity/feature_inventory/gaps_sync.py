#!/usr/bin/env python3
"""Validate gaps/registry/*.json and render GAPS.md (registry is the single source)."""
import argparse, collections, datetime, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
INV = ROOT / 'docs/parity/feature_inventory'
REG = INV / 'gaps/registry'
OUT = INV / 'GAPS.md'
VERDICTS = ['接错', '缺失', '部分', '待证', '已有', '不适用']
PRIORITIES = ['P0', 'P1', 'P2', 'P3']
PROGRESS = ['open', 'in_progress', 'fixed', 'verified', 'wontfix']
REQUIRED = ['id', 'domain', 'entry', 'cmp', 'venire', 'verdict', 'priority', 'fix', 'progress', 'updated']


def load():
    items, errors, seen = [], [], {}
    for f in sorted(REG.glob('*.json')):
        try:
            data = json.loads(f.read_text(encoding='utf-8'))
        except json.JSONDecodeError as e:
            errors.append(f'{f.name}: JSON 错误 {e}')
            continue
        for it in data.get('items', []):
            it['_file'] = f.name
            iid = it.get('id', '?')
            for k in REQUIRED:
                if k not in it:
                    errors.append(f'{iid}: 缺字段 {k}')
            if iid in seen:
                errors.append(f'{iid}: 与 {seen[iid]} 重复')
            seen[iid] = f.name
            if it.get('verdict') not in VERDICTS:
                errors.append(f'{iid}: verdict 非法 {it.get("verdict")}')
            if it.get('priority') not in PRIORITIES:
                errors.append(f'{iid}: priority 非法')
            if it.get('progress') not in PROGRESS:
                errors.append(f'{iid}: progress 非法')
            if it.get('verdict') not in ('已有', '不适用') and not it.get('fix', {}).get('approach'):
                errors.append(f'{iid}: 非「已有」必须写 fix.approach')
            if it.get('progress') == 'verified':
                t = it.get('fix', {}).get('tests', {})
                if not t.get('ui') or not (t.get('rust') or t.get('bridge')):
                    errors.append(f'{iid}: verified 需 ui 及 rust/bridge 锚点')
            items.append(it)
    return items, errors


def render(items):
    key = lambda i: (PRIORITIES.index(i['priority']), VERDICTS.index(i['verdict']), i['id'])
    items = sorted(items, key=key)
    vc = collections.Counter(i['verdict'] for i in items)
    pc = collections.Counter(i['progress'] for i in items)
    L = ['# Ptilo 漏项清单（自动生成，勿手改）', '',
         '由 `gaps/registry/*.json` 经 `python3 tools/ui_parity/feature_inventory/gaps_sync.py` 生成。改状态请改 JSON。',
         '本表不影响迁移账本；账本以 `task verify:migration` 为准。', '',
         f'**总计 {len(items)} 条**', '',
         '| 判定 | ' + ' | '.join(VERDICTS) + ' |', '|---|' + '---:|' * len(VERDICTS),
         '| 数量 | ' + ' | '.join(str(vc[v]) for v in VERDICTS) + ' |', '',
         '| 进度 | ' + ' | '.join(PROGRESS) + ' |', '|---|' + '---:|' * len(PROGRESS),
         '| 数量 | ' + ' | '.join(str(pc[p]) for p in PROGRESS) + ' |', '']
    by_domain = collections.defaultdict(list)
    for i in items:
        by_domain[i['domain']].append(i)
    L += ['## 按域', '', '| 域 | 条数 | 未关闭 |', '|---|---:|---:|']
    for d, xs in sorted(by_domain.items()):
        L.append(f'| {d} | {len(xs)} | {sum(x["progress"] in ("open", "in_progress") for x in xs)} |')
    L += ['', '## 清单（优先级 → 判定）', '',
          '| ID | 优先级 | 判定 | 进度 | 域 | 入口 / 输入 | 原版 | 当前 | 修复层 | 修复思路 |',
          '|---|---|---|---|---|---|---|---|---|---|']
    esc = lambda s: str(s or '').replace('|', '\\|').replace('\n', ' ')
    for i in items:
        fx = i.get('fix', {})
        L.append(f"| {i['id']} | {i['priority']} | {i['verdict']} | {i['progress']} | {esc(i['domain'])} | "
                 f"{esc(i['entry'])} / {esc(i.get('input'))} | {esc(i['cmp'])} | {esc(i['venire'])} | "
                 f"`{esc(fx.get('layer'))}` | {esc(fx.get('approach'))} |")
    L += ['', '## 证据与测试锚点', '']
    for i in items:
        ev, t = i.get('evidence', {}), i.get('fix', {}).get('tests', {})
        L.append(f"### {i['id']} {esc(i['entry'])}")
        L.append(f"- 原版：{', '.join(f'`{e}`' for e in ev.get('cmp', [])) or '—'}")
        L.append(f"- Venire：{', '.join(f'`{e}`' for e in ev.get('venire', [])) or '—'}")
        L.append(f"- 复用：{esc(i.get('fix', {}).get('reuse')) or '—'}")
        L.append(f"- 锚点：Rust {esc(t.get('rust')) or '—'} · 桥接 {esc(t.get('bridge')) or '—'} · UI {esc(t.get('ui')) or '—'}")
        if i.get('ledger_ids'):
            L.append(f"- 账本：{', '.join(i['ledger_ids'])}")
        L.append(f"- 更新：{i['updated']}（{i['_file']}）")
        L.append('')
    return '\n'.join(L) + '\n'


def set_field(iid, assigns):
    for f in sorted(REG.glob('*.json')):
        data = json.loads(f.read_text(encoding='utf-8'))
        for it in data.get('items', []):
            if it.get('id') == iid:
                for a in assigns:
                    k, v = a.split('=', 1)
                    it[k] = v
                it['updated'] = datetime.date.today().isoformat()
                f.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
                return True
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='只校验，GAPS.md 过期即失败')
    ap.add_argument('--set', nargs='+', metavar=('ID', 'K=V'), help='改一条的字段，如 --set GAP-TAG-001 progress=fixed')
    a = ap.parse_args()
    if a.set:
        if not set_field(a.set[0], a.set[1:]):
            sys.exit(f'找不到 {a.set[0]}')
    items, errors = load()
    for e in errors:
        print('ERROR', e)
    if errors:
        sys.exit(1)
    text = render(items)
    if a.check:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            sys.exit('GAPS.md 已过期，请运行 gaps_sync.py')
        print(f'OK {len(items)} 条，GAPS.md 最新')
        return
    OUT.write_text(text, encoding='utf-8')
    print(f'已生成 GAPS.md：{len(items)} 条')


if __name__ == '__main__':
    main()
