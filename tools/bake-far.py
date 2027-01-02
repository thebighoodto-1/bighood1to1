#!/usr/bin/env python3
"""Makes public/data/terrain-far-1.mht.gz: the real land from the edge of the 10 m grid out to 205 km, in three rings (80, 160 and 320 m).

  python3 tools/bake-far.py CACHE_DIR        (numpy, pillow, tifffile, imagecodecs; about 30 MB of downloads, kept in CACHE_DIR)

Heights: Terrain Tiles on AWS (USGS 3DEP and others). Forest: ESA WorldCover 2021, CC BY 4.0. Same file format as /bake/ makes, with a second
kind of tile for how much of each cell is forest (0 to 15). Lengthwise it shares the 10 m grid's flat projection near the mountain and turns
into true bearing and distance from the lodge further out, so the peaks stand in the right place on the horizon. The earth's curve is in it."""
import gzip, io, json, math, os, sys, threading, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, tifffile
from PIL import Image
LAT, LON, ELEV, R, N = 45.3318, -121.665, 1640, 6371008.8, 1281
RINGS = [(80, 11), (160, 10), (320, 9)]  # cell, zoom of the tiles it is read from
CACHE, ROOT, RAD = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'), math.pi / 180

def get(url, name, span=None):
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        q = urllib.request.Request(url, headers={'Range': 'bytes=%d-%d' % span} if span else {})
        for left in (2, 1, 0):
            try: data = urllib.request.urlopen(q, timeout=30).read(); break
            except OSError:
                if not left: raise
        with open(path + '.part%d' % threading.get_ident(), 'wb') as f: f.write(data)
        os.replace(f.name, path)
    return open(path, 'rb').read()

def smooth(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
def places(cell):
    """latitude and longitude of every point of a ring, and its distances"""
    a = (np.arange(N) - N // 2) * float(cell); x, z = np.meshgrid(a, a); d = np.hypot(x, z); c = d / R; s = np.sinc(c / math.pi)
    lat = np.arcsin(np.clip(np.cos(c) * math.sin(LAT * RAD) - z / R * s * math.cos(LAT * RAD), -1, 1))
    lon = LON * RAD + np.arctan2(x / R * s, math.cos(LAT * RAD) * np.cos(c) + z / R * s * math.sin(LAT * RAD))
    edge = np.maximum(abs(x), abs(z)); k = smooth((edge - 15360) / 15000)
    return (LAT - z / R / RAD) * (1 - k) + lat / RAD * k, (LON + x / R / RAD / math.cos(LAT * RAD)) * (1 - k) + lon / RAD * k, d, edge, k

def heights(lat, lon, zoom):
    n = 256 * 2 ** zoom; px = (lon + 180) / 360 * n - 0.5; py = (1 - np.arcsinh(np.tan(lat * RAD)) / math.pi) / 2 * n - 0.5
    x0, x1, y0, y1 = [int(v) // 256 for v in (px.min(), px.max() + 1, py.min(), py.max() + 1)]; big = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    def one(t):
        tx, ty = t; a = np.asarray(Image.open(io.BytesIO(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{tx}/{ty}.png', f'h{zoom}-{tx}-{ty}.png'))).convert('RGB'), np.float32)
        big[(ty - y0) * 256:(ty - y0 + 1) * 256, (tx - x0) * 256:(tx - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    jobs = [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
    with ThreadPoolExecutor(12) as pool: list(pool.map(one, jobs))
    fx, fy = px - x0 * 256, py - y0 * 256; c, r = fx.astype(int), fy.astype(int); u, v = fx - c, fy - r
    return np.maximum(0, (big[r, c] * (1 - u) + big[r, c + 1] * u) * (1 - v) + (big[r + 1, c] * (1 - u) + big[r + 1, c + 1] * u) * v)

class Far(io.RawIOBase):
    """a file on the web, read in blocks"""
    B = 1 << 18
    def __init__(s, url, name): s.url, s.name, s.at = url, name, 0; s.size = int(urllib.request.urlopen(urllib.request.Request(url, method='HEAD'), timeout=30).headers['Content-Length'])
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.at
    def seek(s, o, w=0): s.at = o + (0, s.at, s.size)[w]; return s.at
    def read(s, n=-1):
        n = s.size - s.at if n < 0 else min(n, s.size - s.at); a, b = s.at // s.B, (s.at + max(n, 1) - 1) // s.B
        out = b''.join(get(s.url, f'{s.name}-{i}', (i * s.B, min(s.size, (i + 1) * s.B) - 1)) for i in range(a, b + 1)); k = s.at - a * s.B; s.at += n; return out[k:k + n]
def forest():
    """share of trees per 80 m, over 42..48 N, 126..117 W"""
    tiles = [(la, lo) for la in (42, 45) for lo in (126, 123, 120)]
    def one(t):
        la, lo = t; name = f'N{la}W{lo}'; f = Far(f'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{name}_Map.tif', name)
        a = tifffile.TiffFile(f).series[0].levels[2].asarray(); assert a.shape == (9000, 9000), a.shape
        return (a == 10).reshape(4500, 2, 4500, 2).mean((1, 3), dtype=np.float32)
    with ThreadPoolExecutor(6) as pool: got = list(pool.map(one, tiles))
    return np.vstack([np.hstack(got[3:]), np.hstack(got[:3])])

woods = forest(); tiles, blobs = [], []
for i, (cell, zoom) in enumerate(RINGS):
    lat, lon, d, edge, k = places(cell); h = heights(lat, lon, zoom); raw = h.copy()
    h -= d * d / (2 * R * 1.16) * k  # the curve of the earth, less the little that air bends light back
    b = max(1, cell // 80); w = woods if b == 1 else woods[:9000 // b * b, :13500 // b * b].reshape(9000 // b, b, 13500 // b, b).mean((1, 3))
    w = w[np.clip(((48 - lat) * 1500 / b).astype(int), 0, w.shape[0] - 1), np.clip(((lon + 126) * 1500 / b).astype(int), 0, w.shape[1] - 1)]
    inner = 13000 if i == 0 else RINGS[i - 1][0] * (N // 2) - cell * 12  # finer ground covers the middle: leave it empty
    if i == 0: np.save(os.path.join(CACHE, 'check.npy'), raw)
    for kind, a in (('height', h), ('wood', w * 15)):
        base = math.floor(a.min()); q = np.where(edge < inner, 0, np.round(a - base)).astype(np.int64)
        p = np.pad(q, ((1, 0), (1, 0))); e = p[1:, 1:] - p[1:, :-1] - p[:-1, 1:] + p[:-1, :-1]; e = ((e + 32768) % 65536) - 32768; zz = ((e << 1) ^ (e >> 63)) & 0xffff
        tiles.append({'layer': cell, 'kind': kind, 'x0': -(N // 2) * cell, 'z0': -(N // 2) * cell, 'cell': cell, 'n': N, 'base': base + (ELEV if kind == 'wood' else 0), 'scale': 1}); blobs += [(zz & 255).astype(np.uint8).tobytes(), (zz >> 8).astype(np.uint8).tobytes()]
    print(cell, 'm: height', round(float(raw.min())), 'to', round(float(raw.max())), 'forest', round(float(w.mean()), 2))
head = json.dumps({'origin': {'lat': LAT, 'lon': LON}, 'scale': 1, 'source': 'Terrain Tiles on AWS (USGS 3DEP and others); ESA WorldCover 2021', 'tiles': tiles}).encode()
out = os.path.join(ROOT, 'public/data/terrain-far-1.mht.gz')
with open(out, 'wb') as f: f.write(gzip.compress(b'MHT1' + len(head).to_bytes(4, 'little') + head + b''.join(blobs), 9, mtime=0))
print('wrote', os.path.getsize(out) // 1024, 'KB')
