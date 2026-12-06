"""Build reader-facing drill-downs from evidence rows (not additional parity claims)."""
from collections import defaultdict
from pathlib import Path
import re


def render(out, data, git, root, tag_re):
    outlines=defaultdict(list); labels=defaultdict(dict); hooks=defaultdict(dict); mapped=defaultdict(set); symbol_target=defaultdict(set)
    for _,_,_,_,src,dest,_ in data['账本索引']:
        for p in src.split(';'): mapped[p].update(s for s in dest.split(';') if s)
    for _,path,_,label in data['原文入口']:
        if re.search(r'[\u3400-\u9fff]|^[a-z]+_\w+$',label): labels[path][label]=None
    for s,_,path,_,_,hook,_ in data['交互接线']:
        if s=='CMP': hooks[path][hook]=None
    for s,_,p,_,_,sym in data['声明']:
        if s=='Venire' and '/lib/' in p and len(sym)>=9: symbol_target[sym].add(p)
    for s,_,p,_,_,sym in data['声明']:
        if s=='CMP': outlines[p].append(sym)
    def safe(x): return str(x).replace('|','／').replace('\n',' ')
    def link(p): return f'[{Path(p).name}](../../../../{p})'
    prod=defaultdict(list)
    for s,p,layer,role,ext,method,_ in data['源码范围']:
        if s!='CMP' or method!='代码索引' or role.lower().endswith('test') or '/tests/' in p: continue
        prod[layer].append(p)
    folder=out/'surfaces';folder.mkdir(exist_ok=True); index=['# 不依赖测试命名的原版源码入口','','每个已扫描的原版非测试源文件一行；包括没有测试、没有可识别回调、没有账本映射的文件。原文和信号只在此缩略，完整命中在 CSV。账本映射和同名类型均非接线证明。','']
    for domain,paths in sorted(prod.items()):
        for start in range(0,len(paths),180):
            name=f'{domain}-{1+start//180}.md'; sub=paths[start:start+180]; index.append(f'- [{name}]({name})：{len(sub)} 个文件'); lines=[f'# {domain} 原版文件入口','','| 原版文件 | 功能名、动作文案或声明（节选） | 交互信号（节选） | Flutter 线索来源 |','|---|---|---|---|']
            for p in sub:
                keys=list(labels[p]); names=list(dict.fromkeys(outlines[p])); summary=', '.join(keys[:9]) or ', '.join(names[:6]) or '见文件'; callbacks=', '.join(hooks[p].keys()) if len(hooks[p])<=6 else ', '.join(list(hooks[p])[:6])+' …'; targets=sorted(mapped[p]); common=sorted({f for n in names for f in symbol_target[n]}); dest=('账本：'+'、'.join(map(link,targets[:3]))) if targets else (('同名：'+'、'.join(map(link,common[:3]))) if common else '未建立映射'); lines.append('| '+' | '.join((link(p),safe(summary[:240]),safe(callbacks) or '—',dest))+' |')
            (folder/name).write_text('\n'.join(lines)+'\n')
    (folder/'README.md').write_text('\n'.join(index)+'\n')
    lines=['# 从历史回查产品行为','','按 Git 原始提交顺序列出，便于找回今天页面上不明显的入口或已经修正过的回归。提交说明只证明曾有相应变更，不能替代当前调用链；含非功能性提交。','']
    for s,h,dt,subj in data['历史']:
        lines.append(f'- {s} `{h[:10]}` {dt} · {subj}')
    (out/'HISTORY.md').write_text('\n'.join(lines)+'\n')
    # Exact selector deletion leads from all commits reachable from HEAD; do not treat renames as regressions.
    old={}; current={r[4] for r in data['测试标识'] if r[0]=='Venire' and '/lib/' in r[2]}; rev=''; path=''
    patch=git(root,'log','--format=REV %H','--no-ext-diff','--no-color','-p','-U0','--','flutter/modules/module_ptilo/lib','flutter/packages/venire_workspace_bubbles/lib','flutter/packages/venire_bento_detail/lib','flutter/packages/venire_quick_review/lib')
    for line in patch.splitlines():
        if line.startswith('REV '): rev=line[4:]
        elif line.startswith('--- a/'): path=line[6:]
        elif line.startswith('-') and not line.startswith('---'):
            for m in tag_re.finditer(line[1:]):
                key=m[1];
                if key not in current: old.setdefault(key,(rev,path))
    lines=['# 旧 Flutter 路径回查','','以下仅是“历史删除行出现过、现有目标生产源码未再匹配同字面 selector”的回归排查线索；改名、移到其他仓、动态键或废弃测试标识都可能触发。不是已丢失功能清单。可用 `git show <提交> -- <路径>` 看移除前后。','', '| 旧标识 | 含删除行的提交 | 当时文件 |','|---|---|---|'];
    for k,(rev,path) in sorted(old.items()): lines.append(f'| `{safe(k)}` | `{rev[:10]}` | `{path}` |')
    (out/'OLD_FLUTTER_KEYS.md').write_text('\n'.join(lines)+'\n')
