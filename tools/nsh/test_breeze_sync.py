"""Local-only round trip through the built Breeze FFI and two clean v5 databases."""
import ctypes
import json
import os
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import parse_qs, unquote, urlsplit
from xml.sax.saxutils import escape

LIB = Path(__file__).resolve().parents[2] / "nsh/workbench/target/debug/libvenire_breeze_ffi.dylib"


class Remote(BaseHTTPRequestHandler):
    files = {}

    def log_message(self, *args):
        pass

    def respond(self, status=200, body=b""):
        self.send_response(status)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Content-Type", "application/xml")
        self.end_headers()
        self.wfile.write(body)

    @property
    def key(self):
        return unquote(urlsplit(self.path).path)

    def do_PUT(self):
        self.files[self.key] = self.rfile.read(int(self.headers["Content-Length"]))
        self.respond(200)

    def do_GET(self):
        query = parse_qs(urlsplit(self.path).query)
        if "list-type" in query:
            prefix = query.get("prefix", [""])[0]
            keys = [k.removeprefix("/bucket/") for k in self.files if k.startswith("/bucket/" + prefix)]
            body = "".join(f"<Contents><Key>{escape(k)}</Key></Contents>" for k in keys)
            self.respond(200, f"<ListBucketResult>{body}<IsTruncated>false</IsTruncated></ListBucketResult>".encode())
        elif self.key in self.files:
            self.respond(200, self.files[self.key])
        else:
            self.respond(404)

    def do_PROPFIND(self):
        directory = self.key.rstrip("/") + "/"
        entries = [directory] + [k for k in self.files if k.startswith(directory)]
        xml = '<D:multistatus xmlns:D="DAV:">'
        for path in entries:
            kind = "<D:collection/>" if path == directory else ""
            xml += (f"<D:response><D:href>{escape(path)}</D:href><D:propstat><D:prop>"
                    f"<D:resourcetype>{kind}</D:resourcetype><D:getcontentlength>{len(self.files.get(path,b''))}</D:getcontentlength>"
                    "</D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>")
        self.respond(207, (xml + "</D:multistatus>").encode())

    def do_DELETE(self):
        self.files.pop(self.key, None)
        self.respond(204)

    def do_MKCOL(self):
        self.respond(201)

    def do_HEAD(self):
        self.respond(200)


def main():
    os.environ["NO_PROXY"] = os.environ["no_proxy"] = "127.0.0.1,localhost"
    lib = ctypes.CDLL(str(LIB))
    lib.venire_breeze_dispatch_json.restype = ctypes.c_void_p
    lib.venire_breeze_free_string.argtypes = [ctypes.c_void_p]

    def call(method, **kwargs):
        ptr = lib.venire_breeze_dispatch_json(method.encode(), json.dumps(kwargs).encode())
        try:
            reply = json.loads(ctypes.string_at(ptr))
        finally:
            lib.venire_breeze_free_string(ptr)
        assert reply["ok"], (method, reply.get("error"))
        return reply["data"]

    with ThreadingHTTPServer(("127.0.0.1", 0), Remote) as server, TemporaryDirectory() as tmp:
        port = server.server_port
        Thread(target=server.serve_forever, daemon=True).start()
        for service in ("webdav", "s3"):
            Remote.files.clear()
            settings = dict(syncSetting=dict(syncServiceType=service, autoSync=False,
                syncSettings=False, syncPlugins=False, encryptionKey="local-fixture",
                webdavSetting=dict(host=f"http://127.0.0.1:{port}", username="fixture", password="fixture"),
                s3Setting=dict(endpoint="127.0.0.1", port=port, pathStyle=True, useSSL=False,
                    bucket="bucket", accessKey="fixture", secretKey="fixture", region="us-east-1")))
            call("init_storage", baseDir=f"{tmp}/{service}-writer")
            assert call("test_cloud_sync", **settings)["connected"]
            call("bookshelf_mutate", op="favorites.save", payload=dict(
                uniqueKey="fixture:42", comicId="42", source="fixture", title="Test Book"))
            result = call("run_cloud_sync", mode="upload", setting=settings)
            assert result["comicUploaded"] and Remote.files, result
            call("init_storage", baseDir=f"{tmp}/{service}-reader")
            assert not call("bookshelf_query", op="favorites.list")
            call("run_cloud_sync", mode="download", setting=settings)
            rows = call("bookshelf_query", op="favorites.list")
            assert len(rows) == 1 and rows[0]["uniqueKey"] == "fixture:42", list(Remote.files)
            print(service, "connection, upload and clean database download passed")
        server.shutdown()


if __name__ == "__main__":
    main()
