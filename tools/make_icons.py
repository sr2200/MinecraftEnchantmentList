"""PWA用アイコン（エンチャント本のドット絵）を app/icons/ に書き出す。

標準ライブラリだけで動く。使い方: python tools/make_icons.py
絵はマスカブルアイコンのセーフゾーン（中心から半径40%の円）に収まるように配置している。
"""

import struct
import zlib
from pathlib import Path

GRID = 20  # キャンバスを 20x20 マスに分ける
OFFSET = 4  # 絵（12x12）を置く位置

ART = [
    "..........S.",
    ".BBBBBBBBSSS",
    ".BCCCCCCCBS.",
    ".BCLLLLLCB..",
    ".BCLCCCLCB.S",
    ".BCLLLLLCB..",
    ".BCCCCCCCB..",
    ".BCCCCCCCB..",
    ".BCCCCCCCB..",
    ".BPPPPPPPB..",
    ".BBBBBBBBB..",
    "............",
]

SAFE_RADIUS = 0.4  # マスカブルアイコンのセーフゾーン（キャンバスに対する半径の割合）

COLORS = {
    ".": (0x11, 0x18, 0x27),  # 背景（アプリの背景色と同じ）
    "B": (0x3B, 0x07, 0x64),  # 縁
    "C": (0x7C, 0x3A, 0xED),  # 表紙
    "L": (0xC4, 0xB5, 0xFD),  # 表紙の模様
    "P": (0xF5, 0xF5, 0xF4),  # ページ
    "S": (0xFD, 0xE0, 0x47),  # きらめき
}


def cell_color(gx: int, gy: int) -> tuple[int, int, int]:
    ax, ay = gx - OFFSET, gy - OFFSET
    if 0 <= ay < len(ART) and 0 <= ax < len(ART[ay]):
        return COLORS[ART[ay][ax]]
    return COLORS["."]


def make_png(size: int) -> bytes:
    rows = []
    for y in range(size):
        gy = y * GRID // size
        row = bytearray([0])  # フィルタ種別: なし
        for x in range(size):
            row.extend(cell_color(x * GRID // size, gy))
        rows.append(bytes(row))

    def chunk(kind: bytes, data: bytes) -> bytes:
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body))

    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)  # 8bit RGB
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(b"".join(rows), 9))
        + chunk(b"IEND", b"")
    )


def check_safe_zone() -> None:
    """背景以外のマスの四隅がすべてセーフゾーン内にあることを確かめる。"""
    center = GRID / 2
    limit = SAFE_RADIUS * GRID
    for ay, row in enumerate(ART):
        for ax, ch in enumerate(row):
            if ch == ".":
                continue
            gx, gy = ax + OFFSET, ay + OFFSET
            for cx, cy in ((gx, gy), (gx + 1, gy), (gx, gy + 1), (gx + 1, gy + 1)):
                dist = ((cx - center) ** 2 + (cy - center) ** 2) ** 0.5
                if dist > limit:
                    raise SystemExit(
                        f"art ({ax}, {ay}) '{ch}' is outside the safe zone: "
                        f"{dist / GRID:.3f} > {SAFE_RADIUS}"
                    )


def main() -> None:
    check_safe_zone()
    out = Path(__file__).resolve().parent.parent / "app" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    for size in (180, 192, 512):
        path = out / f"icon-{size}.png"
        path.write_bytes(make_png(size))
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
