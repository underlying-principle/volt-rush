"""Build public/audio from CC0 recordings (see public/audio/credits.txt for every source).

    python tools/build_audio.py <sources> public/audio

<sources>/fx/<freesound id>/a.mp3 and <sources>/mus/<name>/a.ogg. Needs ffmpeg, numpy, scipy.
Nothing is synthesised: clips are cut, filtered, layered, loop-matched and levelled.
Loops carry PAD seconds of wrapped audio on both sides, so the mixer can loop inside the
file and stay seamless whatever delay an MP3 decoder adds. Loop lengths go to loops.json.
"""
import sys, site
sys.path.append(site.getusersitepackages())
import json, os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly

SR, PAD = 44100, .12
SRC, OUT = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(14)

def load(kind, name, ch=1, start=0, dur=None):
    folder = f'{SRC}/{kind}/{name}'
    path = f'{folder}/' + next(f for f in sorted(os.listdir(folder)) if f.startswith('a.'))
    cmd = ['ffmpeg', '-v', 'error', '-i', path, '-ss', str(start)] + (['-t', str(dur)] if dur else [])
    raw = subprocess.run(cmd + ['-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    return x.reshape(-1, ch) if ch > 1 else x

def fx(i, start=0, dur=None): return load('fx', str(i), 1, start, dur)
def flt(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x, axis=0)
def norm(x, peak=1.): return x * (peak / (abs(x).max() + 1e-9))
def rms(x, db): return x * (10 ** (db / 20) / (np.sqrt((x ** 2).mean()) + 1e-9))
def pitch(x, r):
    return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
def onset(x, thr=.12, pre=.004):
    i = np.argmax(abs(x) > thr * abs(x).max()); return x[max(0, i - int(pre * SR)):]
def env(x, a=.002, r=.08, dur=None):
    x = x[:int(dur * SR)].copy() if dur else x.copy()
    a, r = min(len(x), int(a * SR)), min(len(x), int(r * SR))
    if a: x[:a] *= np.linspace(0, 1, a)
    if r: x[-r:] *= np.linspace(1, 0, r) ** 2
    return x
def decay(x, t): return x * np.exp(-np.arange(len(x)) / SR / t)
def mix(*parts):
    n = max(int(at * SR) + len(x) for x, _, at in parts); y = np.zeros(n)
    for x, g, at in parts:
        i = int(at * SR); y[i:i + len(x)] += norm(x) * g
    return y
def soft(x, drive=1.): return np.tanh(norm(x) * drive) / np.tanh(drive)

def encode(name, x, kbps):
    x = np.atleast_2d(x.T).T
    p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-',
        '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', f'{OUT}/{name}.mp3'], input=x.astype(np.float32).tobytes())
    assert p.returncode == 0, name

loops = {}
def loop(name, x, kbps):
    n = int(PAD * SR); loops[name] = round(len(x) / SR, 6)
    encode(name, np.concatenate([x[-n:], x, x[:n]]), kbps)

def shot(name, x, peak=.89, kbps=112):
    encode(name, norm(env(x, .001, .02), peak), kbps); print(f'{name:12s} {len(x)/SR:5.2f}s')

def bar_loop(name, src, start, length, db):
    """Bar-aligned cut with a one-beat equal-power join, so the groove never skips."""
    f = int(.35 * SR); a = int(start * SR); n = int(length * SR)
    x = load('mus', src, 2)[a - f:a + n]
    y = x[f:].copy(); t = np.linspace(0, np.pi / 2, f)[:, None]
    y[-f:] = y[-f:] * np.cos(t) + x[:f] * np.sin(t)
    y = rms(y, db); y = np.tanh(y * 1.05) / 1.05 if abs(y).max() > .95 else y
    loop(name, np.clip(y, -.97, .97), 128); print(f'{name:12s} {length:.2f}s loop')

def grains(x, f0, out=2.6, hop=.11):
    """Long constant-pitch loop from a short steady-RPM window, using phase-matched grains."""
    g, h = int(2 * hop * SR), int(hop * SR); win = np.hanning(g + 1)[:g]
    period = int(SR / f0); n = max(12, int(out / hop)); total = n * h; y = np.zeros(total + g)
    for k in range(n):
        at = k * h
        i = int(rng.integers(0, len(x) - g - 2 * period))
        want = y[at:at + h]
        if k:
            c = fftconvolve(x[i:i + h + 2 * period] , (want * win[h:])[::-1], 'valid'); i += int(c.argmax())
        if k == n - 1:  # last grain must also flow into the first one
            head = y[:h]; c = fftconvolve(x[i + h - 0:i + 2 * h + period - 0], (head * win[:h])[::-1], 'valid')
            i += int(c.argmax()) if len(c) else 0
            i = min(i, len(x) - g)
        y[at:at + g] += x[i:i + g] * win
    y[:g] += y[total:total + g]; y = y[:total]
    e = np.sqrt(np.convolve(np.tile(y ** 2, 3), np.ones(h) / h, 'same')[total:2 * total])
    return y / (e / e.mean() + .05)

def engine(name, i, start, dur, f0, db=-15, lo=45, hi=9000):
    x = fx(i, start, dur); x = flt(flt(x, 'high', lo), 'low', hi)
    y = grains(x, f0); loop(name, np.clip(rms(y, db), -.97, .97), 96); print(f'{name:12s} {f0} Hz engine loop')

def texture(name, x, seconds, db, kbps=80):
    f = int(.5 * SR); n = int(seconds * SR); x = x[:n + f]; t = np.linspace(0, np.pi / 2, f)
    y = x[f:].copy(); y[-f:] = y[-f:] * np.cos(t) + x[:f] * np.sin(t)
    slow = np.sqrt(np.convolve(np.tile(y ** 2, 3), np.ones(SR // 2) / (SR // 2), 'same')[len(y):2 * len(y)])
    loop(name, np.clip(rms(y / (slow / slow.mean() + .1), db), -.97, .97), kbps); print(f'{name:12s} texture loop')

# ---- music: one menu groove, three race tracks
bar_loop('menu', 'cyborg', 19.636, 69.8182, -17)
bar_loop('race-1', 'aifight', 136.000, 64.0, -15.5)
bar_loop('race-2', 'overload', 73.247, 74.8043, -15.5)
bar_loop('race-3', 'estream', 9.333, 42.6667, -15.5)

# ---- engines: two families, three steady RPM bands each
engine('gt-low', 496171, 15.9, 1.9, 88)
engine('gt-mid', 496171, 11.2, 1.0, 161)
engine('gt-high', 496171, 19.8, 1.0, 208)
engine('v8-low', 472610, 32.5, 1.3, 65)
engine('v8-mid', 339703, 7.4, 1.0, 198)
engine('v8-high', 339703, 12.3, 1.1, 248)

# ---- continuous textures
texture('skid', flt(fx(850041, 4, 8), 'high', 220), 6, -17)
texture('wind', flt(fx(411882, 3, 9), 'high', 90), 7, -18)
burn = rms(flt(fx(774245, 3, 7), 'high', 38), -16) + rms(flt(flt(fx(829068, 2, 3), 'high', 300), 'low', 6500)[:2 * SR].repeat(1), -19).repeat(1)[np.arange(7 * SR) % (2 * SR)] * np.interp(np.arange(7 * SR) % (2 * SR), [0, 4000, 2 * SR - 4000, 2 * SR], [.3, 1, 1, .3])
texture('burn', burn, 6, -16)

# ---- interface
tap = env(onset(fx(528561)), dur=.12, r=.06); blip = env(onset(fx(575543)), dur=.09, r=.05); scan = onset(fx(702805))
thud = onset(fx(536766)); wsh = onset(fx(719637), .05); wsh2 = onset(fx(719636), .05)
shot('click', mix((tap, 1, 0), (pitch(blip, .8), .35, 0)))
shot('back', mix((pitch(tap, .68), 1, 0), (pitch(blip, .5), .3, 0)))
shot('switch', mix((pitch(tap, 1.25), .8, 0), (blip, .5, .012)))
shot('panel', mix((env(scan, dur=.42, r=.25), .7, 0), (tap, .6, 0), (env(wsh, dur=.3), .25, 0)))
shot('dial', env(pitch(tap, 1.7), dur=.04, r=.02))

# ---- race events
cd = fx(881249)
shot('lights', mix((env(cd, dur=.55, r=.3), 1, 0), (decay(onset(fx(812709)), .12), .45, 0)))
go = env(cd[int(2.75 * SR):], dur=1.4, r=.6)
shot('go', mix((onset(go), .8, 0), (env(onset(fx(755054)), dur=1.3, r=.6), .9, 0), (env(fx(505321, 1.7, 1.5), .02, .6), .7, .02)))
crowd = flt(fx(397435, 1, 6.5), 'high', 180)
shot('win', mix((fx(878611), .9, .05), (onset(fx(749465)), .7, 0), (env(crowd, .5, 3), .55, .2)), kbps=128)
shot('fail', mix((env(onset(fx(754422)), dur=2.6, r=1.4), 1, 0), (env(pitch(fx(712073, 4.3, 3), .8), .01, 1.6), .5, .02)))
shot('lap', mix((env(onset(fx(442943)), dur=.8, r=.45), .9, 0), (env(wsh2, dur=.4), .4, 0)))
shot('final', mix((env(onset(fx(511876, .5)), dur=1.6, r=.9), .9, 0), (env(fx(706753), .005, .5, 1.5), .7, .03)))
shot('warning', env(fx(859155), .001, .12, .34))
shot('reward', mix((env(onset(fx(843330, .9)), .01, .5, 1.2), .45, 0), (env(onset(fx(442943)), r=.5), .9, 0)))
shot('unlock', mix((env(fx(706753), .002, 1.2, 2.6), .9, .04), (env(onset(fx(822677)), dur=2, r=1), .8, 0)))
shot('coin', env(onset(fx(622080)), dur=.34, r=.18))
shot('cell', mix((env(pitch(onset(fx(622080)), .72), dur=.5, r=.3), .6, 0), (env(onset(fx(853286, .9)), dur=.35, r=.2), .5, 0), (env(wsh, dur=.4), .6, 0)))

# ---- driving and combat
door = onset(fx(340539), .3)
shot('shift', mix((flt(env(door, dur=.13, r=.08), 'high', 160), 1, 0), (env(flt(onset(fx(88532, .8)), 'high', 900), .004, .12, .16), .4, .02)))
jet = onset(fx(829068, .6), .2)
shot('nitro', mix((env(onset(fx(404333)), dur=1.3, r=.8), 1, 0), (env(jet, .02, .9, 1.5), .6, .03)))
shot('perfect', mix((env(onset(fx(840511)), dur=1.7, r=.8), .6, 0), (env(onset(fx(822677)), dur=1.8, r=.9), .9, 0), (env(onset(fx(404333)), r=1), .8, .02), (env(fx(323377, 1.4, 1.6), .01, .9), .4, 0)))
shot('shock', mix((env(onset(fx(749465)), dur=2.4, r=1.3), 1, 0), (env(jet, .01, 1.2, 2.2), .7, .05), (env(onset(fx(840511)), r=1.2), .6, .02)))
shot('pad', mix((env(wsh2, r=.1), 1, 0), (env(fx(323377, 1.4, .7), .005, .4), .5, 0), (env(jet, .01, .4, .6), .4, .04)))
shot('pass', env(flt(onset(fx(88532, .35), .05), 'low', 5200), .1, .35, .95))
shot('near', mix((env(wsh, r=.1), 1, 0), (env(flt(fx(88532, .55, .6), 'low', 6000), .06, .25), .6, 0)))
shot('land', mix((thud, .8, 0), (env(onset(fx(726486)), dur=.55, r=.4), .7, .005), (env(fx(850041, 6, .3), .01, .2), .22, .04)))
glass = onset(fx(805170), .1); hit = onset(fx(332056)); pile = onset(fx(807437)); metal = onset(fx(697758, .7), .2)
shot('bump', mix((env(hit, r=.1), .8, 0), (env(door, dur=.25, r=.15), .7, 0)))
shot('scrape', env(flt(onset(fx(877948, 2.4)), 'high', 200), .01, .25, .55))
shot('crash', mix((env(pile, r=.3), 1, 0), (glass, .4, .06), (env(onset(fx(755054)), dur=.9, r=.5), .55, 0), (env(metal, dur=1, r=.5), .4, .1)))
shot('smash', mix((env(hit, r=.1), .8, 0), (env(onset(fx(321482, .1)), dur=.9, r=.5), .8, 0), (env(glass, dur=.7, r=.3), .3, .03)))
shot('takedown', mix((env(onset(fx(237375, .3)), dur=1.7, r=.9), 1, 0), (env(onset(fx(749465)), dur=1.8, r=1), .8, .01), (glass, .35, .1)))
shot('zap', mix((env(onset(fx(853286, .15)), dur=.8, r=.4), .7, 0), (env(fx(323377, 1.4, 1), .005, .6), .7, 0)))
shot('fall', mix((env(pitch(fx(264777, 2.2, 3), .9), .3, .8), .9, 0), (env(fx(88532, .2, 1.2), .3, .5), .4, .3)))

json.dump({'pad': PAD, 'loops': loops}, open(f'{OUT}/loops.json', 'w'), indent=1)
