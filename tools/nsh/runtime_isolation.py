"""Exercise the packaged runtimes. Only replace Dart probe code in a private clone."""
import hashlib
import os
from pathlib import Path
import re
import shutil
import subprocess as sp
import tempfile
import time
import zipfile


def require(value, message):
    if not value:
        raise RuntimeError(message)


def sha(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def symbols(out, run, record, android, apk):
    if android:
        sdk = os.getenv('ANDROID_HOME') or os.getenv('ANDROID_SDK_ROOT')
        if not sdk:
            sdk = re.search(r'^sdk.dir=(.+)$', Path('flutter/apps/unified/android/local.properties')
                            .read_text(), re.M)[1]
        nm = Path(sdk)/'ndk/29.0.14206865/toolchains/llvm/prebuilt/darwin-x86_64/bin/llvm-nm'
        record('apk',str(apk))
        record('apk sha256', sha(apk))
        with zipfile.ZipFile(apk) as archive:
            paths = [Path(archive.extract('lib/arm64-v8a/lib'+name+'.so', run))
                     for name in ('nsh', 'windcore')]
        cmd = [nm, '-D', '--defined-only']
        panel = ['Java_com_longbridge_nsh_Native_'+name for name in ('create','load','destroy')]
    else:
        base = out/'Venire-e2e.app/Contents/Frameworks'
        paths = [base/'libvenire_nsh_view.dylib', base/'windcore.framework/windcore']
        cmd = ['nm', '-gU']
        panel = ['venire_panel_'+name for name in ('create','theme','drop')]
    frb = ['frb_pde_ffi_dispatcher_primary','frb_pde_ffi_dispatcher_sync','frb_dart_fn_deliver_output']
    for path, wanted, forbidden in zip(paths, [panel,frb], [frb,panel]):
        record(path.name+' sha256', sha(path))
        record('symbols command', list(map(str, [*cmd, path])))
        raw = sp.check_output([*cmd, path], text=True, timeout=60)
        (run/(path.name+'.nm')).write_text(raw)
        names = {line.split()[-1].lstrip('_') for line in raw.splitlines() if line.strip()}
        require(set(wanted) <= names and names.isdisjoint(forbidden), 'entrypoint mismatch')
        require(not any(n.startswith(('JS_', 'JSB_', 'js_std_', 'js_init_module_')) for n in names),
                'public JS runtime symbols')
        record('no public JS exports, public entries', wanted)
        if not android:
            local = sp.check_output(['nm', path], text=True, timeout=60)
            private = re.findall(r'^([0-9a-f]+) t _JS_(NewContext|FreeRuntime)$',local,re.M)
            require({n for _, n in private} == {'NewContext','FreeRuntime'}, 'missing local JS symbols')
            record('local symbols '+path.name, private)


def prepare(out, run, app, record):
    source = out/'Venire-e2e.app'
    sp.run(['cp','-cR',source,app],check=True,timeout=60)
    sdk = Path(shutil.which('flutter')).resolve().parents[1]/'bin/cache'
    dart = sdk/'dart-sdk/bin'
    framework = app/'Contents/Frameworks/App.framework'
    kernel = framework/'Resources/flutter_assets/kernel_blob.bin'
    registrant = Path('flutter/apps/unified/.dart_tool/flutter_build/dart_plugin_registrant.dart').resolve().as_uri()
    cmd = [dart/'dartaotruntime', dart/'snapshots/frontend_server_aot.dart.snapshot',
           '--sdk-root', str(sdk/'artifacts/engine/common/flutter_patched_sdk')+'/',
           '--target=flutter','--no-print-incremental-dependencies','--enable-asserts',
           '--source', registrant, '--source', 'package:flutter/src/dart_plugin_registrant.dart',
           '-Dflutter.dart_plugin_registrant='+registrant,
           '--packages',Path('.dart_tool/package_config.json').resolve(),
           '-DVENIRE_NSH_PICKER=true','-DVENIRE_NSH_E2E=true','-DVENIRE_ENTRY=rossi',
           '--output-dill',kernel, Path('tools/nsh/runtime_isolation.dart').resolve()]
    record('compile', list(map(str,cmd)))
    with (run/'compile.log').open('w') as log:
        sp.run(cmd, stdout=log,stderr=sp.STDOUT,check=True,timeout=180)
    sp.run(['codesign','--force','--sign','-',framework],check=True)
    sp.run(['codesign','--force','--sign','-','--entitlements',
            'flutter/apps/unified/macos/Runner/DebugProfile.entitlements',app],check=True)
    for item in ('Frameworks/libvenire_nsh_view.dylib','Frameworks/windcore.framework/windcore',
                 'Resources/nsh/bundle.js','MacOS/venire_unified.debug.dylib'):
        require(sha(app/'Contents'/item) == sha(source/'Contents'/item), 'changed native product')
    record('debug kernel', sha(kernel))


def drive(order, log, click, wait_for, record, android=False):
    if not android:
        wait_for(r'ISO window=(\d+)', 35)
    panel = r'NSH probe panel=([.\d,]+)'
    left, top, width, _ = map(float, wait_for(panel).split(','))
    time.sleep(.4)
    click(left+width/2, top+12+54+8+27)
    wait_for('ISO plugin ready scope=([^ ]+)', 25)
    x,y,_ = map(float,wait_for(r'NSH probe card=([.\d,]+)',85).split(','))
    time.sleep(.5)
    for n in range(2,22):
        wait_for(rf'ISO pending={n}\b',10)
        click(x,y)
        left,top,width,_ = map(float,wait_for(panel,8,n).split(','))
        time.sleep(.22)
        # Press the actual TSX toolbar button, not an escape event from Flutter.
        click(left+width-52,top+39)
        wait_for(rf'ISO ack={n} scope=(\S+) idle',10)
        time.sleep(.15)
    wait_for(f'ISO complete order={order} callbacks=21 disposed',10)
    time.sleep(.5)
    raw = log.read_text(errors='replace')
    expected = list(range(1,22))
    for pattern in ('NSH panel ready generation=', 'NSH panel released generation=',
                    'ISO detached=', 'ISO ack='):
        require([int(n) for n in re.findall(pattern+r'(\d+)',raw)] == expected, pattern)
    panels = raw.split('NSH opening panel')
    require(len(panels)==22, 'unexpected panel count')
    for n in expected:
        section = panels[n].split('NSH panel released generation=')[0]
        require(section.count('NSH callback event') == 2 and 'NSH callback cancel' not in section,
                f'expected frame + TSX reply for generation {n}')
    views = re.findall(r'NSH view attached id=(\d+)', raw)
    require(len(views) == len(set(views)) == 21, 'expected 21 distinct native views')
    require(len(set(re.findall(r'ISO ack=\d+ scope=(\S+) idle',raw))) == 1,'runtime changed')
    require(not re.search('EXCEPTION CAUGHT|Unhandled Exception|ISO failed|NSH .* failed',raw),
            'runtime exception')
    if android:
        first = ('1', '0') if order == 'plugin-first' else ('0', '1')
        images = re.findall(r'ISO images=(\w+) plugin=(\d+) ui=(\d+)',raw)
        record('process mappings',images)
        require(images == [('initial','0','0'), ('first',*first), ('both','1','1'),
                           ('final','1','1')], 'wrong image order')
    else:
        check_dyld(raw, order, record)
    record(order, '21 mounts, 20 rebuilds, 42 UI events, 21 FRB acknowledgments, disposed')


def check_dyld(raw, order, record):
    loaded = re.findall(r'^dyld\[\d+\].*?/(windcore|libvenire_nsh_view.dylib)$',raw,re.M)
    names = ['windcore','libvenire_nsh_view.dylib']
    record('dyld order', loaded)
    require(loaded == (names if order=='plugin-first' else names[::-1]), 'wrong image order')


def execute(out, run, record, launch, stop, click, wait_for):
    platform = os.getenv('NSH_TARGET', 'android' if os.getenv('DEVICE') else 'macos')
    require(platform in ('macos','android'), 'unsupported runtime target '+platform)
    record('target',platform)
    probe = out/'Venire-isolation.apk'
    apk = probe if probe.is_file() else out/'Venire-e2e.apk'
    symbols(out, run, record, platform=='android', apk)
    if platform=='android':
        device=os.getenv('DEVICE')
        require(device, 'physical DEVICE required')
        adb = ['adb', '-s', device]
        def query(*args):
            return sp.check_output([*adb, *args], text=True, timeout=30).strip()
        require(query('get-state') == 'device', 'device offline')
        require(not device.startswith('emulator-') and
                query('shell','getprop','ro.kernel.qemu') != '1', 'physical device required')
        record('device', [device, query('shell','getprop','ro.product.model'),
                          query('shell','getprop','ro.build.version.release')])
        package = 'com.hibernalglow.venire'
        paths = query('shell','pm','path',package).splitlines()
        require(len(paths)==1 and paths[0].startswith('package:'), 'expected single installed APK')
        installed = paths[0].removeprefix('package:')
        digest = query('shell','sha256sum',installed).split()[0]
        record('installed sha256',digest)
        details = query('shell','dumpsys','package',package)
        record('installed version and flags', re.findall(r'^\s*((?:versionName|versionCode|pkgFlags)=.*)$',details,re.M))
        listing = query('shell','unzip','-l',installed)
        assets = re.findall(r'(\S*(?:libnsh.so|libwindcore.so|kernel_blob.bin|nsh/bundle.js))$',listing,re.M)
        record('installed runtime assets',assets)
        require(digest==sha(apk), 'different installed build, no app launched')
        require('DEBUGGABLE' in details, 'installed build not debuggable')
        require(apk == probe, 'existing debug APK has no cold-start isolation probe, symbols only')
        with zipfile.ZipFile(probe) as archive:
            kernel = archive.read('assets/flutter_assets/kernel_blob.bin')
            require(b'breeze.venire.isolation' in kernel, 'missing debug probe kernel')
        return android_orders(adb, package, query, run, record)
    app=run/'Probe.app'
    prepare(out,run,app,record)
    failures = []
    for order in ('plugin-first','ui-first'):
        try:
            log = run/(order+'.log')
            launch(app,order,log)
            drive(order,log,click,wait_for,record)
        except Exception as error:
            failures.append(f'{order}: {error}')
            record('order failure', failures[-1])
        finally:
            stop()
    require(not failures, ', '.join(failures))


def android_orders(adb, package, query, run, record):
    # MainActivity passes [], RossiActivity passes ["rossi"]. Both use the
    # unified engine group. The debug-only Dart entrypoint exits after cleanup.
    pids = set()
    for order, activity in [('plugin-first', 'MainActivity'), ('ui-first', 'RossiActivity')]:
        require(sp.run([*adb, 'shell', 'pidof', package], timeout=10).returncode == 1,
                'close existing app before probing')
        log = run/(order+'.log')
        record('start', query('shell', 'am', 'start', '-W', '-n', package+'/.'+activity))
        pid = query('shell','pidof',package)
        require(pid.isdigit() and pid not in pids, 'expected a fresh host process')
        pids.add(pid)
        record(order+' pid',pid)

        def read():
            output = query('logcat','-d','--pid='+pid,'-v','raw','flutter:I','*:S')
            log.write_text(output)
            require('ISO failed' not in output, 'probe failed, see '+str(log))
            return output

        def wait_for(pattern, timeout=30, occurrence=1):
            deadline = time.monotonic()+timeout
            while time.monotonic() < deadline:
                events = re.findall(pattern,read())
                if len(events) >= occurrence:
                    record(pattern, events[occurrence-1])
                    return events[occurrence-1]
                require(query('shell','pidof',package)==pid, 'host changed')
                time.sleep(.2)
            raise RuntimeError('missing event '+pattern)

        dpr = float(wait_for(r'ISO dpr=([.\d]+)',35))

        def click(x,y):
            top = query('shell','dumpsys','window')
            require(any('mCurrentFocus' in line and package+'/' in line for line in top.splitlines())
                    and query('shell','pidof',package)==pid, 'probe not foreground')
            record('tap (logical)',[x,y])
            query('shell','input','tap',str(round(x*dpr)),str(round(y*dpr)))

        drive(order,log,click,wait_for,record,android=True)
        for _ in range(30):
            if sp.run([*adb,'shell','pidof',package],timeout=10).returncode == 1:
                break
            time.sleep(.2)
        else:
            raise RuntimeError('probe did not exit after disposal')
