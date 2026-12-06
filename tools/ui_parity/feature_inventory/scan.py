#!/usr/bin/env python3
"""Read-only Ptilo feature discovery; writes only to --out. Python stdlib, no SDK/network."""
from pathlib import Path
from collections import defaultdict, Counter
from bisect import bisect_right
import argparse, csv, hashlib, io, json, re, subprocess, zipfile
import xml.etree.ElementTree as ET
from browse import render

ROOT = Path(__file__).resolve().parents[3]
UP = ROOT/'vendor/ptilo'
OUT = ROOT/'docs/parity/feature_inventory'

def git(base, *args):
    return subprocess.check_output(['git','-C',str(base),*args]).decode('utf-8')

def files(base, *paths):
    return [p for p in sorted(set(git(base,'ls-files','-co','--exclude-standard','-z','--',*paths).split('\0'))- {''}) if (base/p).is_file() and not (base/p).is_symlink()]

DOMAINS = [
 ('历史模板与演示','pomodoro/(?:service|widget)|/timer|tomato|motionshowcase|ui/demo'),
 ('网络与诊断','network|transport|oauth|login|auth|directtest|directconnect|proxy|secure.dns'),
 ('同步与备份','webdav|sync|backup|restore|migration'), ('设置','setting|preference|customiz|appearance|palette|theme'),
 ('工作区与气泡','workspace|bubble|retention|keepalive|pulsehub'), ('导航与输入','sidebar|navigation|topbar|dock|backgesture|structuralback|shortcut|inputbinding|gesture'),
 ('详情与媒体','inspector|detail|danmaku|comment|ugoira|carousel|viewer|thumbnail|spatial'), ('标签与屏蔽','tag|mute'),
 ('阅读与小说','reader|novel|comic|epub'), ('搜索与榜单','search|ranking|preset|autocomplete'),
 ('发现推荐与关注','discover|recommend|following|artist|feed|masonry|illust|artwork'), ('回顾','review|recall'),
 ('我的与个人库','bookmark|library|watchlater|keep|history|collection|profile|widget|stats|statistics|me(page|host|board)'),
 ('下载与存储','download|storage|cache|database|repository'), ('扩展与外部能力','plugin|booru|multisource|mediaai|/cli/|/mcp/'),
]

def domain(path):
    text=path.lower().replace('_',''); stem=Path(text).stem
    for probe in (stem,text):
        for name,pattern in DOMAINS:
            if re.search(pattern,probe): return name
    return '其他与跨域'

def srcset(p):
    return next((s for s in Path(p).parts if s.endswith(('Main','Test')) or s in ('test','main','androidTest','integration_test')), '—')

def mask(text,pattern):
    return pattern.sub(lambda m: re.sub(r'[^\n]', ' ', m[0]), text)

# Mask ordinary literals/comments before scanning executable tokens; raw text is used only for labels/selectors.
LEX = re.compile(r'"""[\s\S]*?"""|\x27\x27\x27[\s\S]*?\x27\x27\x27|"(?:\\.|[^"\\\n])*"|\x27(?:\\.|[^\x27\\\n])*\x27|/\*[\s\S]*?\*/|//[^\n]*')
STR = re.compile(r'''["']([^\r\n"']{1,220})["']''')
KT_FUN = re.compile(r'\bfun\s+(?:<[^>\n]+>\s*)?(?:[\w.<>?]+\.)?(`[^`\n]+`|\w+)\s*\(')
KT_TYPE = re.compile(r'\b(?:enum\s+class|sealed\s+class|class|interface|object)\s+(\w+)')
DART_TYPE = re.compile(r'\b(?:class|enum|mixin|extension)\s+(\w+)')
HOOK = re.compile(r'\b(on[A-Z]\w*|(?:detect|await)[A-Z]\w*(?:Gestures?|Event|Down|Slop|Cancellation)|combinedClickable|clickable|draggable|scrollable|nestedScroll|transformable|pointerInput|pointerHoverIcon|onPreviewKeyEvent|focusable|semantics|customActions|BackHandler|PredictiveBackHandler|TooltipBox|DropdownMenuItem|rememberLauncherForActivityResult|LaunchedEffect|DisposableEffect|snapshotFlow|collectAsState\w*|ShortcutActivator|SingleActivator|CustomSemanticsAction)\b(?=\s*(?:[:=(.{]|$))')
BRANCH = re.compile(r'\b(if|when|switch|case|else|catch|try|require|check|coerceIn|coerceAtLeast|coerceAtMost|clamp|takeIf|enabled|visible|selected|checked|disabled|isLoading|isEmpty|error|distinctUntilChanged|debounce|rememberSaveable)\b')
TEST_KT = re.compile(r'@(?:[\w.]+\.)?(?:Test|ParameterizedTest)\b(?:(?!\bfun\b)[\s\S]){0,420}?\bfun\s+(`[^`]+`|\w+)\s*\(')
TEST_D = re.compile(r'''\b(?:testWidgets|test|group)\s*\(\s*['"]([^'"\n]+)''')
TAG = re.compile(r'''(?:\.testTag\s*\(|\btestTag\s*=|\b(?:ValueKey|Key)(?:<String>)?\s*\()\s*["']([^"'\n]+)''')
LABEL = re.compile(r'''(?:\b(?:text|label|title|subtitle|contentDescription|id|key|actionId|toolName|name)\s*=\s*|\b(?:Text|stringResource|option|argument)\(\s*)["']([^"'\n]{1,240})''')
ROWSETS = {
 '源码范围':['来源','路径','层','源集','扩展','读取策略','SHA256'], '声明':['来源','域','路径','行','类别','名称'],
 '交互接线':['来源','域','路径','行','附近声明_非调用图','信号','原行'], '条件分支':['来源','域','路径','行','附近声明','原行'],
 '原文入口':['域','CMP路径','行','原文或菜单ID'], '测试场景':['来源','域','路径','行','测试名或分组'],
 '测试标识':['来源','域','路径','行','标识','对侧同字面标识位置_不代表等价'], '资源':['CMP路径','种类','资源键','文案'],
 '账本索引':['ID','类别','名称','原账本状态','CMP文件','Flutter映射','测试文件'],
 '设置字段':['账本ID','字段','CMP文件','schema键','默认值','精确键_非schema设置UI','精确键_模块其他生产文件','精确键_测试','字段名单词命中_目标非schema_不等于真实消费'],
 '历史':['仓库','提交','日期','主题'], '截图槽位':['切片','场景','CMP文件','Flutter文件','同名配对_非视觉核验']}

def run(out):
    out.mkdir(parents=True,exist_ok=True); data={k:[] for k in ROWSETS}; tags=defaultdict(list); target_text={}; tests=defaultdict(list)
    target_paths=files(ROOT,'flutter/modules/module_ptilo','flutter/modules/module_prisma','flutter/modules/module_rossi','flutter/modules/module_fushi','flutter/packages','flutter/apps/ptilo_standalone','flutter/apps/unified','bridges','core_jvm/ptilo_bridge','cli')
    cp=files(UP); fname={}; kfiles=defaultdict(list)
    for side,base,paths in [('CMP',UP,cp),('Venire',ROOT,target_paths)]:
        for rel in paths:
            p=base/rel; ext=p.suffix.lower(); parts=Path(rel).parts; layer=parts[0]; loc=('vendor/ptilo/'+rel if side=='CMP' else rel); domain_name=domain(rel); role=srcset(rel)
            prod=ext in ('.kt','.java','.rs','.dart','.kts','.swift','.cc','.cpp','.h','.c','.m','.mm')
            scan=prod and not ('upstream' in parts or 'third_party' in parts or 'ref' in parts or p.name.endswith(('.g.dart','.freezed.dart')) or p.name in ('frb_generated.rs','frb_generated.dart'))
            resource=side=='CMP' and ext=='.xml' and ('composeResources' in parts or 'res' in parts or p.name=='AndroidManifest.xml')
            buf=p.read_bytes() if scan or resource else b''
            data['源码范围'].append((side,loc,layer,role,ext,'代码索引' if scan else ('资源解析' if resource else '路径清单（未解析）'),hashlib.sha256(buf).hexdigest() if scan or resource else ''))
            if resource:
                tree=ET.fromstring(buf)
                for e in tree:
                    if e.tag in ('string','plurals','string-array','array') and 'name' in e.attrib:
                        data['资源'].append((loc,e.tag,e.attrib['name'],' '.join(''.join(e.itertext()).split())))
            if not scan: continue
            text=buf.decode('utf-8',errors='replace'); lines=text.splitlines(); clean=mask(text,LEX); clean_lines=clean.splitlines(); starts=[0]+[i+1 for i,c in enumerate(text) if c=='\n']; line=lambda pos:bisect_right(starts,pos)
            if side=='Venire' and ext=='.dart': target_text[loc]=text
            if side=='CMP' and ext=='.kt': kfiles[p.name].append(loc)
            decl=[]
            if ext in ('.kt','.kts','.dart','.rs','.java','.swift'):
                pats=[('类型',DART_TYPE if ext=='.dart' else KT_TYPE)]
                if ext in ('.kt','.kts'): pats.append(('函数',KT_FUN))
                if ext=='.rs': pats.append(('Rust函数',re.compile(r'\bfn\s+(\w+)')))
                for typ,pat in pats:
                    for m in pat.finditer(clean):
                        n=line(m.start()); name=m[1].strip('`'); decl.append((n,name)); data['声明'].append((side,domain_name,loc,n,typ,name))
            decl.sort(); j=0; near=''
            for n,raw in enumerate(lines,1):
                s=clean_lines[n-1] if n<=len(clean_lines) else ''
                while j<len(decl) and decl[j][0]<=n: near=decl[j][1]; j+=1
                if s.lstrip().startswith(('import ','package ')): continue
                for hook in dict.fromkeys(HOOK.findall(s)): data['交互接线'].append((side,domain_name,loc,n,near,hook,raw.strip()))
                if BRANCH.search(s): data['条件分支'].append((side,domain_name,loc,n,near,raw.strip()))
            for pat,table in [(TEST_KT if ext=='.kt' else TEST_D if ext=='.dart' else None,'测试场景'),(TAG,'测试标识'),(LABEL if side=='CMP' and ext in ('.kt','.kts') else None,'原文入口')]:
                if not pat: continue
                for m in pat.finditer(text):
                    at=m.start(); n=line(at); v=m[1].strip('`');
                    if not clean[at:at+min(5,len(m[0]))].strip(): continue
                    if table=='测试标识': tags[side,v].append((domain_name,loc,n))
                    elif table=='测试场景':
                        if role.lower().endswith('test') or '/test/' in loc or '_test.dart' in loc:
                            data[table].append((side,domain_name,loc,n,v)); tests[domain_name].append((side,loc,n,v))
                    else: data[table].append((domain_name,loc,n,v))
    for (s,v),refs in sorted(tags.items()):
        other=tags.get(('CMP' if s=='Venire' else 'Venire',v),[]); opp=';'.join(f'{p}:{n}' for _,p,n in other)
        for d,p,n in refs: data['测试标识'].append((s,d,p,n,v,opp))
    ledger=json.loads((ROOT/'docs/PTILO_MIGRATION_LEDGER.json').read_text())['items']; schemas={}
    for path,text in target_text.items():
        if 'ptilo_settings_schema_part_' not in path: continue
        for m in re.finditer(r'PtiloSettingFieldSpec\((.*?)\n  \),',text,re.S):
            block=m[1]; get=lambda k: (re.search(fr"\b{k}: '([^']*)'",block) or [None,''])[1]; schemas[get('fieldName'),get('key').partition('.')[0]]=(get('key'),get('defaultValue'))
    # Build inverted indexes once; exact key outside schema is still only a lead, not a verified call.
    fields={i['id'].rsplit('.',1)[1] for i in ledger if i['kind']=='settings_field'}
    word_index=defaultdict(set); lit_index=defaultdict(set)
    for path,text in target_text.items():
        if 'ptilo_settings_schema' in path or '/i18n/' in path: continue
        for word in set(re.findall(r'\b[A-Za-z_]\w*\b',text)) & fields: word_index[word].add(path)
        for m in re.finditer(r'''['"]([a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)+)['"]''',text): lit_index[m[1]].add(path)
    for i in ledger:
        src=i.get('kotlin_sources',[]); d=i.get('dart_files',[]); t=i.get('test_files',[]); data['账本索引'].append((i['id'],i['kind'],i['title'],i['status'],';'.join(src),';'.join(d),';'.join(t)))
        if i['kind']!='settings_field': continue
        field=i['id'].rsplit('.',1)[1]; group=re.sub(r'Settings$','',Path(src[0]).stem); group=group[:1].lower()+group[1:]; candidates=[v for (f,_),v in schemas.items() if f==field]; key,default=schemas.get((field,group),candidates[0] if len(candidates)==1 else ('',''))
        hits=sorted(lit_index[key]); setting_ui=[p for p in hits if '/lib/' in p and 'setting' in Path(p).stem]; production=[p for p in hits if '/lib/' in p and p not in setting_ui]; test=[p for p in hits if '/test/' in p]; data['设置字段'].append((i['id'],field,';'.join(src),key,default,';'.join(setting_ui),';'.join(production),';'.join(test),';'.join(sorted(word_index[field]))))
    for side,base in [('CMP',UP),('Venire',ROOT)]:
        for row in git(base,'log','--format=%H%x09%as%x09%s','HEAD').splitlines():
            h,date,subject=row.split('\t',2); data['历史'].append((side,h,date,subject))
    screenshots=ROOT/'docs/parity/screenshots'
    for d in sorted(screenshots.iterdir()):
        if not d.is_dir(): continue
        a={p.name[9:]:p for p in d.glob('baseline_*') if p.is_file()}; b={p.name[7:]:p for p in d.glob('venire_*') if p.is_file()}
        for key in sorted(a.keys()|b.keys()): data['截图槽位'].append((d.name,key,a[key].relative_to(ROOT) if key in a else '',b[key].relative_to(ROOT) if key in b else '', '同名' if key in a and key in b else '需人工配对'))
    # Deterministic archive for this snapshot. No network, no image mutations.
    with zipfile.ZipFile(out/'evidence.zip','w') as z:
        for name,cols in ROWSETS.items():
            buf=io.StringIO(newline=''); w=csv.writer(buf,lineterminator='\n'); w.writerow(cols); w.writerows(data[name]); info=zipfile.ZipInfo(name+'.csv'); info.compress_type=zipfile.ZIP_DEFLATED; z.writestr(info,buf.getvalue().encode('utf-8-sig'))
    stat=['# 证据索引与统计','',f"- Venire HEAD `{git(ROOT,'rev-parse','HEAD').strip()}`；Ptilo HEAD `{git(UP,'rev-parse','HEAD').strip()}`。含未忽略的工作区文件，按文件散列固定读取内容；不是只看提交。",'- [下载证据 CSV 压缩包](evidence.zip)。来源和行号从仓库根目录起算。行数是证据条数，不是功能数。','', '| 表 | 数据行 |','|---|---:|']+[f'| {k} | {len(v)} |' for k,v in data.items()]; stat+=['','| 来源 | 源文件清单 | 实际索引代码文件 | 有名字的测试/分组 |','|---|---:|---:|---:|'];
    for side in ('CMP','Venire'):
        manifest=[r for r in data['源码范围'] if r[0]==side]; stat.append(f"| {side} | {len(manifest)} | {sum(r[5]=='代码索引' for r in manifest)} | {sum(r[0]==side for r in data['测试场景'])} |")
    stat+=['','## 按域翻查原版测试场景','', '下表按文件名和路径粗分域。每条是源代码中的具名测试，并非本次跑过或对应 Flutter 已通过。点击文件定位，再从压缩包查对应实现和目标侧入口。','']; docs=out/'scenarios'; docs.mkdir(exist_ok=True)
    for dom,rows in sorted(tests.items()):
        refs=[r for r in rows if r[0]=='CMP']; key=str(len(stat)); fn=f'{dom}.md'; content=[f'# {dom}：原版测试场景','','以下为原版具名用例；不自动认定是当前产品要求或已通过。','']; last=None
        for _,p,n,v in refs:
            if p!=last: content+=['',f'## [{Path(p).name}](../../../../{p})','']; last=p
            content.append(f'- L{n} `{v}`')
        if refs:
            for ii,pos in enumerate(range(0,len(content),850)):
                name=fn if ii==0 else f'{dom}-{ii+1}.md'; (docs/name).write_text('\n'.join(content[pos:pos+850])+'\n'); stat.append(f'- [{name}](scenarios/{name})')
    render(out,data,git,ROOT,TAG)
    (out/'INDEX.md').write_text('\n'.join(stat)+'\n'); print('\n'.join(stat[:23]));

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__); ap.add_argument('--out',type=Path,default=OUT); run(ap.parse_args().out)
