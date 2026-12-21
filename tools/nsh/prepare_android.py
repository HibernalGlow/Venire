"""Reuse the unified app's pinned rustls-platform-verifier JNI implementation.

NSH 0.10.1 embeds the same verifyCertificateChain JNI descriptor, result fields
(code: int, message: String) and status codes 0..6 as the host's 0.2.0. Only
remove the duplicate class definitions in the disposable debug AAR. Recheck
both ABIs on any dependency change. No modifications to either native library.
"""
import hashlib
import io
from pathlib import Path
import zipfile

folder = Path('build/nsh/nsh-embed-android')
source = folder/'nsh.aar'
if hashlib.sha256(source.read_bytes()).hexdigest() != 'f1a69c0d214d829f7fd82abb95005749d04d8aa16dd5064d316915dba4555e95':
    raise SystemExit('Unexpected NSH AAR. Check rustls JNI compatibility')
host = Path('flutter/apps/unified/android/app/build.gradle.kts').read_text()
if not all(line in host for line in (
    'val ptiloVerifierVersion = "0.2.0"',
    'val ptiloVerifierSha = "aa021794230fbc2f0be355999e2cf67398dd563de066a2e17001ffbd0b69101b"',
    'implementation(files(ptiloVerifierAar).builtBy(preparePtiloVerifier))',
)):
    raise SystemExit('Host TLS dependency changed. Check rustls JNI compatibility')

duplicates = {'org/rustls/platformverifier/'+name+'.class'
              for name in ('VerificationResult', 'CertificateVerifier')}
with zipfile.ZipFile(source) as aar:
    new_jar = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(aar.read('classes.jar'))) as jar, \
         zipfile.ZipFile(new_jar, 'w') as dest:
        if {x for x in jar.namelist() if x.startswith('org/rustls/') and x.endswith('.class')} != duplicates:
            raise SystemExit('Unexpected verifier contents')
        for info in jar.infolist():
            if info.filename not in duplicates:
                dest.writestr(info, jar.read(info))
    with zipfile.ZipFile(folder/'venire-nsh.aar', 'w') as dest:
        for info in aar.infolist():
            dest.writestr(info, new_jar.getvalue() if info.filename == 'classes.jar' else aar.read(info))
