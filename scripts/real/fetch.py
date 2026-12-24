"""Download a sample of real signers from PopSign ASL v1.0 (Georgia Tech and DPAN, CC BY 4.0).

    python scripts/real/fetch.py OUT_DIR

Takes a few single clips per word out of the big archives and keeps them as 15 fps JPEG frames.
The recordings show people's faces: keep them out of this repository. Needs ffmpeg.
"""
import os, re, subprocess, sys, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = 'https://signdata.cc.gatech.edu/data/popsign_v1_0/game'
# Our sign id -> their word, where the two differ.
ALIAS = dict(father='dad', mother='mom', thank_you='thankyou', grandmother='grandma', grandfather='grandpa',
             ice_cream='icecream', angry='mad', goodbye='bye', my='minemy', phone='callonphone', shoes='shoe')
TAKE = {'val': 3, 'train': 2, 'test': 2}  # different signers in each; "test" is never used for tuning


def part(url, a, b):
    req = urllib.request.Request(url, headers={'Range': f'bytes={a}-{b}'})
    return urllib.request.urlopen(req, timeout=60).read()


def clips(url, n):
    """Walk the tar headers until n different signers turn up."""
    at, found = 0, {}
    for _ in range(30):
        head = part(url, at, at + 511)
        name = head[:100].split(b'\0')[0].decode('latin1')
        if not name or len(found) == n:
            break
        size = int(head[124:136].split(b'\0')[0].strip() or b'0', 8)
        who = name.split('/')[-1].split('-')[0].split('.')[-1]
        if head[156:157] == b'0' and who not in found and size < 14e6:
            found[who] = (at + 512, size)
        at += 512 + (size + 511) // 512 * 512
    return found


def word(sign, out):
    for split, n in TAKE.items():
        url = f'{BASE}/{split}/{ALIAS.get(sign, sign)}.tar'
        try:
            for who, (at, size) in clips(url, n).items():
                f = os.path.join(out, f'{sign}__{split}__{who}.mjpeg')
                if os.path.exists(f):
                    continue
                with open(f + '.mp4', 'wb') as o:
                    o.write(part(url, at, at + size - 1))
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.mp4', '-an', '-t', '5', '-vf', 'fps=15,scale=480:-2',
                                '-c:v', 'mjpeg', '-q:v', '4', '-f', 'mjpeg', f], check=True)
                os.remove(f + '.mp4')
        except urllib.error.HTTPError as e:
            if e.code != 404:  # 404: PopSign does not have this word
                raise


if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    source = open(os.path.join(os.path.dirname(__file__), '../../src/data/signs.ts'), encoding='utf8').read()
    signs = sorted(set(re.findall(r"^(?:sign|twist)\('(\w+)'", source, re.M)))
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(lambda s: word(s, sys.argv[1]), signs))
