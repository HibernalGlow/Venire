"""Create the 30,000-page, ~1 GiB CPU-only first_visible_page_latency fixture.

Pass a new .cbz filename. With READER_OPEN_FIXTURE=1 each decoded page's
color identifies its source index. Physical order differs from reading order.
"""
import struct
import sys
import zipfile
import zlib


def number(value):
    return struct.pack(">I", value)


def chunk(kind, body):
    return number(len(body)) + kind + body + number(zlib.crc32(kind + body))


def build(path):
    header = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", number(8) + number(6) + bytes([8, 2, 0, 0, 0]))
    padding = chunk(b"tEXt", b"Note\0" + b"a" * 36_000)
    with zipfile.ZipFile(path, "x", compression=zipfile.ZIP_STORED) as book:
        for slot in range(30_000):
            page = slot * 10_007 % 30_000
            pixels = (b"\0" + number(page)[1:] * 8) * 6
            image = header + padding + chunk(b"IDAT", zlib.compress(pixels)) + chunk(b"IEND", b"")
            book.writestr(f"chapter/{page}.png", image)


if __name__ == "__main__":
    build(sys.argv[1])
