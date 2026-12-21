"""Fail when an incremental UI build drops a product, library or resource."""
from pathlib import Path
import argparse
import json
import plistlib
import zipfile

out = Path(__file__).resolve().parents[2] / 'build/nsh'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('platform', choices=['macos', 'android'])
parser.add_argument('variant', choices=['picker', 'e2e'], nargs='?', default='picker')
args = parser.parse_args()


def require(value, why):
    if not value:
        raise RuntimeError(why)


def inspect(name, baseline):
    folder = out/'baseline' if baseline else out
    if args.platform == 'android':
        product = folder/(name+'.apk')
        with zipfile.ZipFile(product) as apk:
            damaged = apk.testzip()
            require(damaged is None, f'CRC error in {product}: {damaged}')
            names = set(apk.namelist())
            require(len(names)==len(apk.namelist()),f'duplicate ZIP entries in {product}')
            required = {'lib/arm64-v8a/libwindcore.so','assets/flutter_assets/kernel_blob.bin'}
            if name != 'Rossi':
                required.add('lib/arm64-v8a/libptilo_uniffi.so')
            require(not any(p.startswith('lib/') and not p.startswith('lib/arm64-v8a/')
                            for p in names),f'wrong ABI in {product}')
            adapter = 'lib/arm64-v8a/libnsh.so'
            bundle = 'assets/nsh/'
            if not baseline:
                required.add(bundle+'bundle.nshc')
                capabilities = json.loads(apk.read(bundle+'capabilities.json'))
    else:
        product = folder/(name+'.app')
        contents = product/'Contents'
        info = plistlib.loads((contents/'Info.plist').read_bytes())
        executable = name if baseline else 'venire_unified'
        require(info['CFBundleExecutable']==executable, f'wrong executable in {product}')
        identifier = {'Rossi':'rossi','Ptilo':'ptilo'}.get(name,'venire')
        require(info['CFBundleIdentifier']=='com.hibernalglow.'+identifier,
                f'wrong bundle identifier in {product}')
        names = {str(f.relative_to(contents)) for f in contents.rglob('*') if f.is_file()}
        required = {'MacOS/'+executable,'Frameworks/windcore.framework/windcore'}
        if name != 'Rossi':
            required.add('Frameworks/libptilo_uniffi.dylib')
        adapter = 'Frameworks/libvenire_nsh_view.dylib'
        bundle = 'Resources/nsh/'
        if not baseline:
            capabilities = json.loads((contents/bundle/'capabilities.json').read_text())
    if baseline:
        require(adapter not in names and not any(p.startswith(bundle) for p in names),
                f'NSH present in {product}')
    else:
        required.update({adapter,bundle+'app.json',bundle+'bundle.js'})
        require(capabilities['host']==['panel.event'] and
                not any(capabilities['fs'].values()) and not any(capabilities['network'].values())
                and not any(capabilities['process'].values()) and
                not any(value for key,value in capabilities.items()
                        if key not in {'host','fs','network','process'}),
                f'unexpected permissions in {product}')
    require(required <= names, f'{product} missing {sorted(required-names)}')
    print(product.name, len(names), 'entries')
    return names


for standalone in ('Rossi','Ptilo'):
    inspect(standalone,True)
old = inspect('venire_unified',True)
new = inspect('Venire-'+args.variant,False)
# DEX partitioning can change during compilation. Compare packaged resources,
# native libraries and product entry points, not DEX numbering or signatures.
assets = {p for p in old if p.startswith(('lib/','assets/','res/','MacOS/','Frameworks/','Resources/'))}
require(assets <= new, f'missing legacy resources: {sorted(assets-new)}')
print(len(assets), 'legacy paths retained. Check behavior separately with tools/nsh/e2e.')
