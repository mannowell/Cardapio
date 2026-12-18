#!/usr/bin/env python3
"""Gera os ícones PWA (PNG) por código, só com a biblioteca padrão.

Desenho: fundo verde arredondado com prato branco e centro laranja,
sem imagens de terceiros. Corre no build da Vercel (ver vercel.json)
e pode correr localmente: python3 scripts/generate-icons.py
Os PNG gerados não são commitados (ver .gitignore).
"""
import pathlib
import struct
import zlib

GREEN = (30, 125, 70, 255)
WHITE = (255, 255, 255, 255)
ORANGE = (240, 140, 40, 255)
TRANSPARENT = (0, 0, 0, 0)


def pixel(x, y, size, maskable):
    u, v = x / size, y / size
    if not maskable:
        r = 0.22
        cx = min(max(u, r), 1 - r)
        cy = min(max(v, r), 1 - r)
        if (u - cx) ** 2 + (v - cy) ** 2 > r ** 2:
            return TRANSPARENT
    du, dv = u - 0.5, v - 0.5
    dist = (du ** 2 + dv ** 2) ** 0.5
    plate = 0.30 if maskable else 0.34
    inner = plate * 0.62
    if dist <= inner:
        return ORANGE
    if dist <= plate:
        return WHITE
    return GREEN


def write_png(path, size, maskable=False):
    ss = 2
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            acc = [0, 0, 0, 0]
            for dy in range(ss):
                for dx in range(ss):
                    c = pixel(x + (dx + 0.5) / ss, y + (dy + 0.5) / ss, size, maskable)
                    for i in range(4):
                        acc[i] += c[i]
            raw.extend(v // (ss * ss) for v in acc)

    def chunk(tag, data):
        return (struct.pack(">I", len(data)) + tag + data
                + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF))

    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
           + chunk(b"IEND", b""))
    path.write_bytes(png)


def main():
    out = pathlib.Path(__file__).resolve().parent.parent / "public" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    write_png(out / "icon-192.png", 192)
    write_png(out / "icon-512.png", 512)
    write_png(out / "icon-maskable-512.png", 512, maskable=True)
    write_png(out / "apple-touch-icon.png", 180)
    print("ícones gerados em", out)


if __name__ == "__main__":
    main()
