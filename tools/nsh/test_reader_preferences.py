"""Open the compiled Breeze module in three independent processes on a disposable DB."""

import ctypes
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile


LIB = Path(__file__).resolve().parents[2] / "nsh/workbench/target/debug/libvenire_breeze_ffi.dylib"


def run_phase(phase, root):
    lib = ctypes.CDLL(str(LIB))
    lib.venire_breeze_dispatch_json.restype = ctypes.c_void_p
    lib.venire_breeze_free_string.argtypes = [ctypes.c_void_p]

    def call(method, **payload):
        ptr = lib.venire_breeze_dispatch_json(method.encode(), json.dumps(payload).encode())
        try:
            result = json.loads(ctypes.string_at(ptr))
        finally:
            lib.venire_breeze_free_string(ptr)
        assert result["ok"], result
        return result["data"]

    call("init_storage", baseDir=root + "/db")

    def read(key=""):
        return call("bookshelf_query", op="rossi.preferences", params={"uniqueKey": key})

    def save(key, **patch):
        assert call("bookshelf_mutate", op="rossi.readerSettings", payload={"uniqueKey": key, "patch": patch})

    expected = dict(
        readerFitMode="contain", readMode=2, doublePageMode=True, showThumbnailStrip=False,
        topBarPinned=True, bottomBarPinned=True, hoverRevealEnabled=False, pageInfoShowPage=False,
        showBottomProgressBar=False, magnifierEnabled=True, slideshowIntervalMs=5000,
        readerPageOrderMode="name_desc",
    )
    if phase == "initial":
        assert "readerFitMode" not in read()
        for key, value in expected.items():
            save("", **{key: value})
    else:
        if phase == "reset":
            expected.update(readerFitMode="original", readMode=1, doublePageMode=False)
        for key in ("", "sample:book"):
            prefs = read(key)
            assert expected.items() <= prefs.items(), prefs
        if phase == "reopen":
            save("sample:book", readerFitMode="original", readMode=1, doublePageMode=False)
    print("PASS", phase, os.getpid())


if __name__ == "__main__":
    if len(sys.argv) == 1:
        with tempfile.TemporaryDirectory() as tmp:
            for phase in ("initial", "reopen", "reset"):
                subprocess.run(
                    [sys.executable, __file__, phase, tmp], check=True,
                    env={**os.environ, "HOME": tmp, "FREYA_HOME": tmp + "/.freya"},
                )
    else:
        run_phase(*sys.argv[1:])
