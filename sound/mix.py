#!/usr/bin/env python3
"""Mix the Higgsfield soundtrack for Noroi to picture.

Inputs: the generated media folder $NOROI_MEDIA (music, voice/trim, voice/lines, sfx, lib under its gen dir; all from
Higgsfield, not in this repo), data/*.json and script.py beside this file, score.py one folder up. ffmpeg: $FFMPEG or PATH.
Outputs: build/mix.wav, build/stems/{music,dialogue,efforts,effects,ambience}.wav,
build/subs_en.srt, build/subs_ja.srt, data/placed.json.
"""
import sys, os, json, shutil, numpy as np, soundfile as sf, librosa, subprocess, tempfile
from scipy import signal as ss
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d

ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
sys.path.insert(0, ROOT)
from script import L, REF

SR = 48000
DUR = 120.0
N = int(DUR * SR)
FF = os.environ.get('FFMPEG') or shutil.which('ffmpeg') or 'ffmpeg'
FILM = os.path.dirname(ROOT)
G = os.path.join(os.environ.get('NOROI_MEDIA', ROOT), 'gen')
os.makedirs('build/stems', exist_ok=True)
os.makedirs('cache', exist_ok=True)
rng = np.random.default_rng(7)


def db(x):
    return 10 ** (x / 20)


# ---------- io ----------
_C = {}


def load(p):
    if p in _C:
        return _C[p]
    c = 'cache/' + os.path.relpath(p, os.path.dirname(G)).replace('/', '_') + '.npy'
    if os.path.exists(c) and os.path.getmtime(c) > os.path.getmtime(p):
        y = np.load(c)
    else:
        y, _ = librosa.load(p, sr=SR, mono=False)
        if y.ndim == 1:
            y = np.stack([y, y])
        y = y.astype(np.float32)
        np.save(c, y)
    _C[p] = y
    return y


def seg(p, s0, s1=None):
    y = load(p)
    a = max(0, int(round(s0 * SR)))
    b = y.shape[1] if s1 is None else min(y.shape[1], int(round(s1 * SR)))
    return y[:, a:b].copy()


def fade(y, fi, fo):
    k = min(int(fi * SR), y.shape[1])
    if k > 0:
        y[:, :k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2
    k = min(int(fo * SR), y.shape[1])
    if k > 0:
        y[:, -k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return y


def put(bus, y, at, gain=0., pan=None, fi=.003, fo=.03):
    y = np.asarray(y, np.float32)
    if y.ndim == 1:
        y = np.stack([y, y])
    y = y.copy()
    fade(y, fi, fo)
    if pan:
        y *= np.array([[min(1, 1 - pan)], [min(1, 1 + pan)]], np.float32)
    y *= db(gain)
    a = int(round(at * SR))
    if a < 0:
        y = y[:, -a:]
        a = 0
    n = min(y.shape[1], N - a)
    if n > 0:
        bus[:, a:a + n] += y[:, :n]


# ---------- dsp ----------
def butter(y, f, kind, o=2):
    b, a = ss.butter(o, np.array(f) / (SR / 2), kind)
    return ss.lfilter(b, a, y, axis=-1).astype(np.float32)


def kweight(y):
    y = ss.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285],
                   [1, -1.69065929318241, 0.73248077421585], y, axis=-1)
    return ss.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=-1)


def lufs(y):
    y = np.atleast_2d(y)
    z = kweight(y) ** 2
    s = z.sum(0)
    blk, hop = int(.4 * SR), int(.1 * SR)
    if len(s) < blk:
        return -0.691 + 10 * np.log10(s.mean() + 1e-12)
    c = np.concatenate([[0], np.cumsum(s)])
    i = np.arange(0, len(s) - blk + 1, hop)
    p = (c[i + blk] - c[i]) / blk
    l = -0.691 + 10 * np.log10(p + 1e-12)
    p = p[l > -70]
    if not len(p):
        return -70.
    r = -0.691 + 10 * np.log10(p.mean()) - 10
    p = p[-0.691 + 10 * np.log10(p) > r]
    return float(-0.691 + 10 * np.log10(p.mean() + 1e-12))


def peak_norm(y, to=-1.):
    m = np.abs(y).max()
    return y * (db(to) / m) if m > 0 else y


def onset(y, frac=.5):
    """Sample index of the main transient: first point reaching frac of the envelope peak."""
    m = np.abs(np.atleast_2d(y)).max(0)
    e = maximum_filter1d(m, int(.002 * SR))
    k = int(np.argmax(e))
    pre = np.where(e[:k + 1] >= frac * e[k])[0]
    return int(pre[0]) if len(pre) else k


_IR = {}


def ir(t60, pre=.012, bright=6500):
    k = (t60, pre, bright)
    if k not in _IR:
        n = int(t60 * 1.1 * SR)
        t = np.arange(n) / SR
        z = rng.standard_normal((2, n)) * np.exp(-6.91 * t / t60)
        z = butter(z, bright, 'low', 1)
        z[:, :int(pre * SR)] = 0
        z /= np.sqrt((z ** 2).sum(1, keepdims=True))
        _IR[k] = z.astype(np.float32)
    return _IR[k]


def verb(y, t60, wet, pre=.012, bright=6500, dry=1.):
    y = np.atleast_2d(y)
    if y.shape[0] == 1:
        y = np.concatenate([y, y])
    i = ir(t60, pre, bright)
    m = y.mean(0)
    w = np.stack([ss.fftconvolve(m, i[0]), ss.fftconvolve(m, i[1])]).astype(np.float32)
    out = np.zeros((2, w.shape[1]), np.float32)
    out[:, :y.shape[1]] += y * dry
    out += w * wet
    return out


def atempo(y, f):
    """Speed speech up by f with ffmpeg atempo (pitch kept)."""
    with tempfile.TemporaryDirectory() as d:
        sf.write(f'{d}/a.wav', np.atleast_2d(y).T, SR)
        subprocess.run([FF, '-v', 'error', '-y', '-i', f'{d}/a.wav', '-filter:a', f'atempo={f:.4f}', f'{d}/b.wav'], check=True)
        z, _ = sf.read(f'{d}/b.wav', always_2d=True)
    return z.T.astype(np.float32)


def pitch(y, st):
    return np.stack([librosa.effects.pitch_shift(c, sr=SR, n_steps=st) for c in np.atleast_2d(y)]).astype(np.float32)


def chunks(y, gap=.22, minlen=.1, thr=-40):
    """Split a reel of separate sounds on silences."""
    m = np.abs(np.atleast_2d(y)).max(0)
    h = int(.01 * SR)
    n = len(m) // h
    e = 20 * np.log10(m[:n * h].reshape(n, h).max(1) + 1e-9)
    on = e > max(e.max() + thr, -60)
    out, i = [], 0
    while i < n:
        if on[i]:
            j = i
            last = i
            while j < n and (on[j] or j - last < gap * 100):
                if on[j]:
                    last = j
                j += 1
            if (last - i) / 100 >= minlen:
                out.append((max(0, i * h - int(.015 * SR)), min(len(m), last * h + int(.09 * SR))))
            i = j
        else:
            i += 1
    return [y[:, a:b] for a, b in out]


MUS = np.zeros((2, N), np.float32)
DLG = np.zeros((2, N), np.float32)
EFF = np.zeros((2, N), np.float32)
SFX = np.zeros((2, N), np.float32)
AMB = np.zeros((2, N), np.float32)
PLACED = dict(music=[], lines=[], sfx=[], amb=[])

# ---------- music ----------
LAT = {'m1': .19}  # take 1 plays an eighth late against the 160 BPM grid
M = [  # film in, film out, take, take time at film in, LUFS, fade in, fade out
    (0.0, 6.0, 'm4', 0.0, -21, .0, .04),
    (6.0, 16.45, 'm4', 6.0, -19, .04, .5),
    (18.0, 21.0, 'm16', 0.0, -22, .05, .06),
    (21.0, 24.0, 'm4', 21.0, -19.5, .06, .03),
    (24.0, 30.0, 'm1', 30.0, -19, .02, .04),
    (30.0, 33.0, 'm4', 30.0, -18, .04, .02),
    (33.0, 51.0, 'm4', 33.0, -20.5, .02, .03),
    (51.0, 54.0, 'm1', 78.0, -24, .03, .02),
    (54.0, 57.0, 'm14', 0.0, -19, .02, .3),
    (57.0, 66.0, 'm1', 57.0, -21, .05, .04),
    (66.0, 72.0, 'm1', 66.0, -20, .04, .02),
    (72.0, 78.0, 'm11', 0.0, -19, .02, .03),
    (78.0, 87.0, 'm1', 78.0, -19.5, .03, .03),
    (87.0, 90.0, 'm1', 105.0, -19, .03, .03),
    (90.0, 98.27, 'm5', 0.0, -17, .02, .03),
    (100.5, 106.5, 'm3', 102.0, -24, .08, .06),
    (106.5, 112.25, 'm4', 105.0, -24, .06, .5),
    (112.5, 120.0, 'm18', 7.3, -25, .5, 1.2),
]
for t0, t1, take, s0, target, fi, fo in M:
    p = f'{G}/music/{take}.mp3'
    s0 += LAT.get(take, 0)
    y = seg(p, s0 - fi, s0 + (t1 - t0) + fo)
    g = target - lufs(y[:, int(fi * SR):y.shape[1] - int(fo * SR)])
    put(MUS, y, t0 - fi, g, fi=fi, fo=fo)
    PLACED['music'].append(dict(film=[t0, t1], take=take, at=round(s0, 3), gain=round(g, 1)))

# the song is cut by the clash at 98.25: leave only its echo ringing into the snow
tail = verb(seg(f'{G}/music/m5.mp3', 7.95, 8.27), 2.8, 1.0, pre=.03, bright=5000, dry=0.)
tail = butter(tail, 180, 'high')
put(MUS, tail, 97.95, -6 + (-17 - lufs(seg(f'{G}/music/m5.mp3', 0, 8.27))), fi=.01, fo=1.2)

# Gojo lifts the blindfold: close the filter and let the school song drain away
a, b = int(15.6 * SR), int(17.0 * SR)
lpv = butter(MUS[:, a:b], 300, 'low', 2)
w = np.clip((np.arange(b - a) / SR + 15.6 - 15.6) / .7, 0, 1)
MUS[:, a:b] = MUS[:, a:b] * (1 - w) + lpv * w

# Gojo takes over: the battle cue sinks and darkens into the void cut
a, b = int(49.5 * SR), int(51.05 * SR)
lpv = butter(MUS[:, a:b], 700, 'low', 2)
w = np.clip((np.arange(b - a) / SR) / 1.0, 0, 1)
MUS[:, a:b] = (MUS[:, a:b] * (1 - w) + lpv * w) * db(-12 * w)

# tension: close the filter under Yuji's threat, throw it open on the launch
a, b = int(44.95 * SR), int(47.3 * SR)
lpv = butter(MUS[:, a:b], 420, 'low', 2)
t = np.arange(b - a) / SR + 44.95
w = np.clip((t - 44.95) / .55, 0, 1) * np.clip((47.25 - t) / .06, 0, 1)
MUS[:, a:b] = MUS[:, a:b] * (1 - w) + lpv * w * 1.25

# ---------- dialogue ----------
HEADS = json.load(open('data/heads.json'))
PICK = json.load(open('data/line_picks.json')) if os.path.exists('data/line_picks.json') else {}
TRIM = json.load(open('data/trim.json'))
ROOM = {'street': (.5, .07), 'open': (.6, .06), 'far': (1.1, .4), 'cheek': (.45, .1), 'rain': (.7, .1),
        'phone': (.3, .02), 'inner': (1.7, .2), 'ruin': (1.1, .13), 'ruinbig': (1.9, .2), 'rainbig': (1.5, .16),
        'close': (.3, .03), 'shrine': (2.6, .24), 'shrinebig': (3.2, .3), 'snow': (.5, .05)}
GAIN = {'s01': -3, 'y01': -1, 'a02': -1, 's03': -4, 'a03': -5, 'a04': -4, 'u01': -5, 'g08': -4, 'y19': -6,
        'y17': -4, 'm03': -2, 'm02': -1, 'g04': -4, 'g05': -1, 'y06': 2, 'y08': 3, 'y11': 3, 's07': 2, 'y14': 2,
        'y16': 3, 's09': 2, 'y15': 2, 'n02': 2, 'n03': 2, 'n01': 1, 's05': -1, 's04': -2, 's10': -3, 'y10': -3,
        'y09': -2, 'y07': -1, 'g02': -2, 'g06': -1, 'n04': -2, 'y18': -2}
MAXD = {'y15': 1.15, 'y03': .85, 'n02': .62, 'n03': .55, 'y13': .6, 'm01': .9}
CUT = {'s02': 13.30}
TARGET = -20.0
T_OVR = {'s03': 28.9, 'n01': 13.5, 'y03': 14.28, 's02': 11.95, 'y01': 6.45, 'g02': 23.0, 'a01': 19.6, 'g05': 54.4,
         'g06': 55.1, 'g03': 48.15, 'g04': 50.0, 'n02': 30.75, 'y10': 69.1, 'y11': 70.3, 'a04': 63.05, 's07': 78.15,
         's05': 74.0, 'y13': 89.3, 'y16': 97.9, 's10': 99.35, 'g08': 111.75, 'y15': 95.8, 's09': 97.0, 'm03': 104.4,
         'y18': 105.1, 'y04': 21.1}
PICK_OVR = {'y03': 3}
SKIP = {'g02'}
SUB = {'y03': ('わりぃ！', 'My bad!'), 'g02': ('また明日。', 'See you tomorrow.')}
CUT.update({'y03': 15.0, 'g05': 55.05, 'y11': 71.97, 'y16': 98.97})
MAXD.update({'s02': 1.75, 'g06': 1.85, 'y18': 1.4, 'n02': .55})
GAIN.update({'s01': 0, 'y01': -3.5, 'g04': 3, 's08': 4, 'y13': -2.5, 'y18': -7})
T_OVR.update({'y05': 27.5, 's03': 28.7, 'g01': 15.95, 'y02': 10.2, 's02': 12.05, 'a01': 19.45, 'n02': 30.55, 'g06': 55.0,
              's05': 73.85, 'y15': 96.0, 'm03': 104.6, 'y18': 105.3, 'y08': 46.6})
MAXD.update({'s03': 1.25, 'y15': .95, 'y18': 1.15})
CUT.update({'y06': 40.1, 'y18': 106.5, 's02': 13.312})
DROP = {'y13'}
ROOM_OVR = {'y13': 'inner'}
MUFFLE = {}  # Gojo's last words are swallowed as the prison seals


def after_pause(y, gap=.1):
    m = np.abs(y).max(0)
    h = int(.01 * SR)
    n = len(m) // h
    e = 20 * np.log10(m[:n * h].reshape(n, h).max(1) + 1e-9)
    on = e > e.max() - 30
    j = int(np.argmax(on))
    while j < n:
        if not on[j]:
            s0 = j
            while j < n and not on[j]:
                j += 1
            if (j - s0) / 100 >= gap:
                return max(0, j * h - int(.02 * SR))
        j += 1
    return 0


def pick(lid, win):
    p = PICK.get(lid)
    if p and p.get('pick') in (1, 2, 3):
        return p['pick']
    d = {n: TRIM[f'{lid}_{n}']['dur'] for n in (1, 2, 3) if f'{lid}_{n}' in TRIM}
    return min(d, key=lambda n: abs(d[n] - win) + (1 if d[n] < .7 * win else 0))


def head(who, t):
    r = HEADS[min(len(HEADS) - 1, int(t * 60) + 3)].get(who)
    if r and r.get('z') and 0 <= r['x'] <= 1:
        return (r['x'] - .5) * .5
    return None


for lid, who, t, end, txt, ja, en, dr, fx in L:
    if lid in DROP:
        continue
    t = T_OVR.get(lid, t)
    ja, en = SUB.get(lid, (ja, en))
    n = PICK_OVR.get(lid) or pick(lid, end - t)
    y = load(f'{G}/voice/trim/{lid}_{n}.wav').mean(0, keepdims=True)
    if lid in SKIP:
        y = y[:, after_pause(y):]
    o = onset(y, .2) / SR
    if lid in MAXD and y.shape[1] / SR > MAXD[lid]:
        f = min(1.18, y.shape[1] / SR / MAXD[lid])
        y = atempo(y, f)
    y = butter(y, 85, 'high')
    if fx == 'phone':
        y = np.tanh(2.2 * butter(y, [330, 3300], 'band', 2) / (np.abs(y).max() + 1e-9)) * .5
    if fx == 'far':
        y = butter(y, 5200, 'low')
    g = TARGET + GAIN.get(lid, 0) - lufs(y)
    fx = ROOM_OVR.get(lid, fx)
    t60, wet = ROOM[fx]
    z = verb(y, t60, wet, bright=5500 if fx in ('far', 'inner') else 7000)
    if lid in MUFFLE:
        k = int((MUFFLE[lid] - (t - o)) * SR)
        if 0 < k < z.shape[1]:
            r = np.clip((np.arange(z.shape[1]) - k) / (.06 * SR), 0, 1)
            z = z * (1 - r) + butter(z, 450, 'low', 2) * r * db(-5)
    if lid in CUT:
        z = z[:, :int((CUT[lid] - (t - o)) * SR)]
        fade(z, 0, .025)
    pan = head(who, t + .1) if fx not in ('inner', 'phone') else None
    put(DLG, z, t - o, g, pan, fi=.004, fo=.05)
    dur = min(y.shape[1] / SR - o, CUT.get(lid, 1e9) - t)
    PLACED['lines'].append(dict(id=lid, who=who, take=n, start=round(t, 3), end=round(t + dur, 3), ja=ja, en=en,
                                pan=None if pan is None else round(pan, 2), gain=round(g, 1)))

# ---------- fight efforts ----------
REEL = {}
for who in ('yuji', 'sukuna'):
    cl = []
    for k in (1, 2, 3):
        p = f'{G}/voice/lines/eff_{who}_{k}.wav'
        if os.path.exists(p):
            c = chunks(load(p).mean(0, keepdims=True))
            if len(c) >= 8:
                cl.append(c)
    REEL[who] = cl[0] if cl else []
    print('effort clips', who, len(REEL[who]))

SPEAK = [(l['start'] - .25, l['end'] + .15, l['who']) for l in PLACED['lines']]


def busy(who, t):
    return any(a <= t <= b and w == who for a, b, w in SPEAK)


def effort(who, t, kind, i, gain=-5.):
    c = REEL.get(who) or []
    if not c or busy(who, t):
        return
    pool = c[:6] if kind == 'att' else c[6:10] or c[:6]
    y = butter(pool[i % len(pool)], 90, 'high')
    o = onset(y, .3) / SR
    g = TARGET + gain - lufs(y)
    put(EFF, verb(y, 1.0, .1), t - o, g, -.15 if who == 'yuji' else .15, fi=.004, fo=.04)


A = ((40.5, 1, 'jab', 'block'), (41.25, -1, 'hook', 'slip'), (42, 1, 'spin', 'hit'), (42.75, -1, 'kick', 'block'),
     (43.5, 1, 'cross', 'hit'), (44.25, -1, 'rise', 'block'), (47.25, 1, 'jab', 'launch'))
B = ((91.5, 1, 'spin', 'block'), (91.875, -1, 'cross', 'slip'), (92.25, -1, 'hook', 'block'), (92.625, 1, 'kick', 'hit'),
     (93, 1, 'cross', 'hit'), (93.375, 1, 'jab', 'hit'), (93.75, 1, 'rise', 'hit'), (94.125, 1, 'hook', 'launch'),
     (98.25, 1, 'clash', 'clash'))

# ---------- effects ----------
PK = json.load(open('data/sfx_picks.json'))


def gen(name):
    p = PK[name]
    y = load(f"{G}/sfx/{name}_{p['pick']}.mp3")
    b0, b1 = p.get('best_part') or (0, y.shape[1] / SR)
    h = b0 + onset(y[:, int(b0 * SR):int(b1 * SR)], .5) / SR
    return peak_norm(y), h


def fx(name, at, gain, pan=None, hit=True, fi=.003, fo=.08, s0=0., s1=None, pitch_st=0, lp=None):
    y, h = gen(name)
    y = y[:, int(s0 * SR):None if s1 is None else int(s1 * SR)]
    if pitch_st:
        y = pitch(y, pitch_st)
    if lp:
        y = butter(y, lp, 'low')
    start = at - (h - s0 if hit else 0)
    put(SFX, y, start, gain, pan, fi, fo)
    PLACED['sfx'].append(dict(name=name, at=round(at, 3), gain=gain))


LIB = {
    'block': ('block', [(5.2, 5.55), (6.0, 6.35), (4.5, 4.85), (6.75, 7.1), (3.85, 4.15), (3.25, 3.55)]),
    'hitL': ('punchAn4', [(2.55, 2.95), (2.1, 2.45), (1.6, 1.95), (1.1, 1.45)]),
    'hitH': ('punchAn6', [(1.75, 2.15), (0.85, 1.25), (1.3, 1.65), (0.05, 0.4)]),
    'fin': ('punchAn6', [(2.65, 3.35), (2.2, 2.6)]),
    'punch': ('punchA', [(3.6, 3.95), (0.15, 0.5), (1.85, 2.2), (4.55, 4.9)]),
    'punchB': ('punchB', [(1.95, 2.35), (0.15, 0.5), (2.85, 3.25)]),
    'whoosh': ('whoosh', [(2.05, 2.55), (0.15, 0.6), (1.1, 1.55), (3.05, 3.6)]),
    'whooshA': ('whooshAnime', [(6.05, 7.3), (4.05, 5.2), (2.05, 3.15), (0.05, 1.15)]),
    'whooshH': ('whooshHeavy', [(0.15, 2.7)]),
    'puddle': ('puddle', [(0.15, .65), (11.5, 12.1), (3.6, 4.1), (6.8, 7.35), (0.95, 1.45), (2.15, 2.65), (5.1, 5.65), (8.9, 9.45)]),
    'snow': ('snow', [(4.05, 4.65), (8.85, 9.45), (11.75, 12.35), (0.4, 0.95), (2.15, 2.7), (6.1, 6.65), (14.65, 15.25), (17.5, 18.1)]),
    'body': ('bodyfall', [(9.8, 10.5), (8.3, 8.95), (6.9, 7.55), (0.15, 0.55), (1.55, 2.05), (5.55, 6.05), (2.95, 3.6), (4.4, 4.95)]),
    'brush': ('brush', [(5.65, 6.15), (3.85, 4.35), (2.2, 2.7), (4.7, 5.25), (0.1, .5), (0.65, 1.15), (6.5, 7.1), (7.35, 7.95)]),
    'camera': ('camera', [(0.15, 0.55), (1.1, 1.5), (2.0, 2.45)]),
    'slap': ('slap', [(0.6, 0.85), (0.1, 0.35), (1.1, 1.4)]),
    'kiss': ('kiss', [(1.35, 1.55), (0.55, 0.75), (0.15, 0.35)]),
    'snarl': ('dogSnarl', [(2.4, 3.75), (3.9, 5.65), (31.15, 33.05), (35.85, 39.5), (28.0, 30.95), (0.95, 2.25), (20.2, 21.75)]),
    'bark': ('dogBark', [(11.2, 12.85), (8.65, 9.9), (5.15, 6.45), (14.15, 15.4), (3.3, 4.95)]),
    'punchHeavy': ('punchHeavy', [(0.1, 0.95)]),
}
for name, src in (('sneaker', 'sneakers'), ('dress', 'dress'), ('cloth', 'clothFast'), ('sleeve', 'clothSleeve'), ('tick', 'watch')):
    c = chunks(load(f'{G}/lib/{src}.mp3')[:, :int(30 * SR)], gap=.08, minlen=.03, thr=-30)
    LIB[name] = (src, c)
    print('lib chunks', name, len(c))


def lib(name, at, gain, i=0, pan=None, hit=True, pad=(.02, .1), fi=.002, fo=.06, pitch_st=0, lp=None, maxlen=None, hp=None):
    src, sl = LIB[name]
    s = sl[i % len(sl)]
    if isinstance(s, tuple):
        y = seg(f'{G}/lib/{src}.mp3', s[0] - pad[0], s[1] + pad[1])
    else:
        y = s.copy()
    if maxlen:
        y = y[:, :int(maxlen * SR)]
    if pitch_st:
        y = pitch(y, pitch_st)
    if lp:
        y = butter(y, lp, 'low')
    if hp:
        y = butter(y, hp, 'high')
    y = peak_norm(y)
    o = onset(y, .5) / SR if hit else 0
    put(SFX, y, at - o, gain, pan, fi, fo)
    PLACED['sfx'].append(dict(name=f'{name}#{i}', at=round(at, 3), gain=gain))


# opening
fx('wheel', 0.0, -8, hit=False, s1=3.05, fo=.15)
fx('red_energy', 3.0, -10)
fx('title_hit', 4.5, -7)
lib('brush', 4.56, -11, 1, lp=6500)
lib('brush', 5.02, -10, 3, lp=6500)
# meadow, street
fx('butterfly', 6.2, -17, hit=False, fi=.2, fo=.5)
for k, t in enumerate(sorted(x for x in __import__('itertools').chain(
        [9 + (.5 * s - ph) / r for r, ph in ((1.025, -.026), (1.083, .341), (1.165, .723)) for s in range(10)]) if 9 <= x < 12)):
    lib('sneaker', t, -15 - (k % 3), k, pan=[-.25, 0, .25][k % 3])
fx('cheek_split', 12.45, -11, s0=.1)
lib('sleeve', 13.131, -20, 2)
lib('whoosh', 13.27, -15, 2)
lib('slap', 13.308, -5, 0)
lib('punchB', 13.31, -15, 2)
lib('cloth', 15.15, -14, 1)
lib('sleeve', 16.05, -14, 3)
fx('glass_crack', 16.75, -13)
fx('shatter', 17.048, -3, lp=7500)
lib('punchHeavy', 17.05, -4, lp=160)
fx('void', 17.1, -8)
fx('shards_float', 17.2, -12, hit=False, fi=.05, fo=.5)
fx('infinity', 17.0, -11, hit=False, fi=.05, fo=.6)
fx('shards_float', 17.45, -17, hit=False, fi=.1, fo=.5)
# Nanami's watch
lib('sleeve', 18.212, -21, 4)
ticks = LIB['tick'][1]
for k, t in enumerate((18.56, 18.94, 19.125, 19.31, 19.69, 20.06, 20.44)):
    lib('tick', t, -2 if t == 19.125 else -7, k + 2, pan=.1, maxlen=.1, hp=1800)
fx('glass_crack', 19.13, -22, s1=.25)
# Shibuya
fx('lights_out', 24.05, -13, hit=False, fi=.01, fo=.4)
fx('veil', 25.8, -10)
fx('eyes_hover', 27.4, -13, hit=False, fi=.2, fo=.4)
lib('whoosh', 28.5, -21, 1)
fx('heartbeat', 29.45, -8)
lib('cloth', 31.13, -22, 2)
lib('cloth', 32.5, -15, 4)
fx('shards_float', 31.95, -16, hit=False, fi=.1, fo=.4)
fx('shadow_summon', 33.03, -8)
# divine dog
lib('snarl', 33.45, -9, 0)
lib('snarl', 34.5, -11, 1, maxlen=1.2)
lib('snarl', 34.85, -8, 0)
lib('whooshA', 35.6, -10, 1)
lib('bark', 35.3, -10, 2)
lib('snarl', 36.6, -12, 5, maxlen=.9)
DOG = [34.391] + [t for t, s, r in []]
lib('whooshA', 37.1, -8, 2)
lib('snarl', 37.45, -7, 2, maxlen=1.0)
lib('block', 37.535, -6, 0)
lib('punchB', 37.54, -12, 1)
fx('nail_shot', 38.118, -6)
lib('whooshA', 38.4, -9, 3, pan=.3)
fx('nail_hit', 38.633, -8, s0=.85)
lib('body', 38.922, -9, 3)
# fight one
from math import sqrt


def wet_prints():
    lead, cut, launch = 33.981, 36., 37.17
    span, speed = 255 * 8.31, 3375.
    accel = speed / (cut - lead)
    p0 = .23
    p1 = p0 + .5 * speed * (cut - lead) / span
    yield 34.391, -1, False
    for side in (-1, 1):
        for rear in (False, True):
            for step in range(1, 5):
                ph = step - (.52 if rear else .031) - .068 * side
                t = (lead + sqrt(2 * (ph - p0) * span / accel) if ph < p1 else cut + (ph - p1) * span / speed)
                if t < launch:
                    yield t, side, rear


for k, (t, side, rear) in enumerate(sorted(wet_prints())):
    lib('puddle', t, -11 if rear else -8, k, pan=.25 * side, maxlen=.35)

STANCE = [l for l in open(f'{FILM}/score.py').read().split('STANCE=(')[1].split('\n)')[0].strip().split('\n')]
STANCE = [eval(s.strip().rstrip(',')) for s in STANCE if s.strip().startswith('(')]
for k, (t, strength, drift, boot, lift, pan) in enumerate(STANCE):
    base = 'puddle' if t < 60 else ('puddle' if k % 2 else 'sneaker')
    lib(base, t, -19 + 14 * strength, k, pan=pan * .8, maxlen=.3)
for start in (39., 90.):
    for j in range(6):
        el = (.5 * j + .08) / 2.4
        if start == 90 and el > .97:
            break
        lib('puddle' if start < 60 else 'sneaker', start + el, -12, j + 3, pan=-.1, maxlen=.3)

for i, (t, side, move, res) in enumerate(A + B):
    att, dfd = ('yuji', 'sukuna') if side == 1 else ('sukuna', 'yuji')
    pn = -.12 * side
    lib('whoosh', t - .02, -16, i, pan=-pn)
    if res == 'block':
        lib('block', t, -4 if t == 91.5 else -8, i, pan=pn)
        if i % 2 == 0:
            effort(att, t - .05, 'att', i, -8)
    elif res == 'slip':
        lib('whooshA', t, -12, 3, pan=pn)
        effort(att, t - .05, 'att', i, -8)
    elif res == 'hit':
        lib('hitH' if i % 2 else 'hitL', t, -6, i, pan=pn)
        lib('punch', t, -11, i, pan=pn)
        effort(att, t - .05, 'att', i, -6)
        effort(dfd, t + .06, 'hurt', i, -7)
    elif res == 'launch':
        lib('fin', t, -3, 0, pan=pn)
        lib('whooshH', t + .1, -9, 0, hit=False, fi=.01, fo=.5)
        effort(att, t - .06, 'att', i, -4)
        effort(dfd, t + .08, 'hurt', i + 1, -5)
fx('energy_charge', 46.2, -8, hit=False, fi=.05, fo=.3)
fx('blackflash', 47.25, -6)
lib('puddle', 47.305, -14, 2)
lib('body', 47.869, -16, 5)
# Gojo
fx('redblue', 48.1, -16, hit=False, fi=.15, fo=.2)
lib('sleeve', 49.45, -23, 5)
fx('purple_merge', 50.483, -9)
fx('void', 51.089, -8)
fx('infinity', 52.2, -12, hit=False, fi=.3, fo=.5)
lib('cloth', 52.35, -25, 6)
fx('box_open', 54.05, -5, hit=False, fi=.005, fo=.3)
fx('eyes_hover', 54.5, -17, hit=False, fi=.1, fo=.3)
fx('box_clamp', 56.331, -4)
lib('body', 56.4, -10, 0)
# Nanami
for k in (.454, .954, 1.454):
    pass
for k, t in enumerate((57.182, 57.977, 58.702)):
    lib('dress', t, -12, k + 1, pan=.05)
lib('sleeve', 58.345, -22, 6)
lib('sleeve', 60.98, -25, 7)
lib('tick', 61.136, -24, 9, maxlen=.08)
fx('sand_glasses', 62.584, -10)
fx('butterfly', 63.74, -15, hit=False, fi=.1, fo=.6)
fx('soul_dissolve', 64.2, -9, hit=False, fi=.2, fo=.8)
fx('butterfly', 65.2, -22, hit=False, fi=.2, fo=.6)
# rain, grief
lib('puddle', 66.2, -11, 2)
lib('puddle', 66.55, -12, 3)
lib('puddle', 66.9, -11, 4)
lib('body', 67.353, -8, 2)
lib('puddle', 67.36, -9, 2)
fx('heartbeat', 68.25, -16)
# shrine
fx('candle_paper', 72.0, -20, hit=False, fi=.05, fo=.4)
fx('candle_paper', 75.6, -22, hit=False, fi=.4, fo=.5)
fx('red_energy', 74.15, -14)
lib('slap', 75.35, -9, 1)
fx('shrine_rise', 75.9, -10, hit=False, fi=.1, fo=.3)
lib('body', 77.15, -10, 2, pitch_st=-7)

fx('fire_ignite', 78.15, -9)
fx('detonation', 79.05, -11)
lib('punchHeavy', 79.05, -8, lp=180)
fx('shadow_summon', 80.1, -9)
lib('body', 81.12, -8, 0, pitch_st=-5)
lib('punchHeavy', 81.15, -8, lp=300)
fx('wheel', 81.55, -7)
fx('mahoraga_roar', 81.6, -10)
for k, t in enumerate((81.94, 82.349, 82.785, 83.1, 83.91)):
    lib('dress', t, -7, k + 4, pan=-.3, pitch_st=-2)
for k, t in enumerate((83.35, 83.6, 85.5, 85.66)):
    lib('dress', t, -9, k + 12, pan=-.2, pitch_st=-3)
fx('claw', 83.119, -11)
lib('whooshA', 84.05, -8, 1)
fx('giant_hit', 84.5, -8)
lib('punchHeavy', 84.5, -10)
effort('sukuna', 84.4, 'att', 3, -5)
lib('body', 85.374, -8, 1)
lib('body', 85.435, -12, 6)
fx('slash', 85.95, -11)
fx('wheel_break', 86.3, -11)
lib('punchHeavy', 86.3, -10, lp=250)
fx('mahoraga_roar', 86.6, -14, s0=.2)
# Yuji rises
lib('body', 87.1, -10, 3)
lib('dress', 87.697, -19, 7)
lib('sleeve', 88.07, -21, 8)
lib('sneaker', 88.902, -19, 11)
# fight two
lib('cloth', 90.8, -16, 7)
lib('whoosh', 90.95, -14, 0)
fx('blackflash', 93.375, -9)
lib('whooshH', 94.2, -9, 0, hit=False, fi=.01, fo=.5)
lib('body', 95.324, -6, 4)
lib('body', 94.68, -7, 7)
for k, t in enumerate((94.9, 95.1, 95.45)):
    lib('dress', t, -9, k + 20, pan=.3, pitch_st=-2)
lib('puddle', 95.416, -12, 4)
fx('energy_charge', 97.35, -11, hit=False, fi=.05, fo=.3)
for side, steps in ((-.418, (97.646, 97.936, 98.144)), (.431, (97.717, 98.007, 98.215))):
    for k, t in enumerate(steps):
        lib('sneaker', t, -18, k + 20, pan=side * .6, maxlen=.3)
lib('whoosh', 98.2, -10, 0)
fx('clash', 98.25, -8)
lib('punchHeavy', 98.25, -8)
fx('blackflash', 98.3, -11)
# snow
for k, t in enumerate((99.355, 99.468)):
    lib('snow', t, -10, k, pan=(.3, -.1)[k])
fx('ash', 100.05, -8, fi=.05, fo=.8)
lib('snow', 100.452, -5, 2)
lib('body', 100.455, -20, 3)
for k, t in enumerate((102.1, 102.38, 103.128, 103.215)):
    lib('snow', t, -8, k + 3, pan=(-.35, .35, -.35, .35)[k])
lib('sleeve', 103.15, -21, 9)
lib('sleeve', 104.417, -22, 10)
lib('snow', 104.593, -9, 6)
lib('snow', 105.525, -8, 7)
# home
lib('cloth', 106.95, -23, 8)
lib('cloth', 108.15, -23, 9)
lib('camera', 109.45, -11, 0)
fx('camera_flash', 109.45, -18)
lib('sleeve', 110.15, -25, 11)
lib('kiss', 110.812, -15, 0)
fx('butterfly', 113.65, -19, hit=False, fi=.2, fo=.5)
fx('butterfly', 114.7, -21, hit=False, fi=.2, fo=.6)
for k, (t, i) in enumerate(((115.75, 5), (116.25, 1), (117.05, 3), (117.85, 0))):
    lib('brush', t, -16, i, lp=4500)
fx('stamp', 118.2, -6)


# ---------- ambience ----------
TRAIN = 24.5
AM = [  # film in, film out, recording, offset, LUFS, fade in, fade out
    (5.9, 9.0, 'meadow', 10, -33, .4, .08), (9.0, 18.0, 'meadow', 40, -36, .08, .3),
    (18.0, 21.0, 'rainShibuya', 20, -30, .03, .05), (21.0, 24.0, 'wind', 30, -33, .05, .05), (21.0, 24.0, 'train', TRAIN, -31, .2, .05),
    (24.0, 33.0, 'rainShibuya', 60, -26, .03, .03), (33.0, 39.0, 'rainHeavy', 5, -28, .03, .03),
    (33.0, 39.0, 'rainShibuya', 75, -32, .03, .03), (39.0, 48.0, 'fire', 2, -29, .03, .03),
    (48.0, 51.0, 'rainShibuya', 100, -30, .03, .03), (54.0, 57.0, 'rainShibuya', 110, -30, .03, .1),
    (57.0, 59.25, 'fire', 20, -30, .03, .25), (58.9, 66.0, 'waves', 20, -25, .25, .05),
    (66.0, 72.0, 'rainHeavy', 25, -24, .02, .05), (78.0, 99.0, 'fire', 0, -36, .03, .02),
    (99.0, 106.6, 'wind', 80, -30, .02, .3), (106.5, 116.0, 'meadow', 70, -30, .3, .6),
    (116.0, 120.0, 'meadow', 90, -44, .3, 1.0),
]
for t0, t1, name, off, target, fi, fo in AM:
    y = seg(f'{G}/lib/{name}.mp3', off - fi, off + (t1 - t0) + fo)
    put(AMB, y, t0 - fi, target - lufs(y), fi=fi, fo=fo)
    PLACED['amb'].append(dict(film=[t0, t1], rec=name))

# ---------- bus processing ----------
def envelope(bus, att=.04, rel=.3, thr=-46, depth=-7.):
    h = int(.01 * SR)
    m = np.abs(bus).max(0)
    n = len(m) // h
    lvl = 20 * np.log10(m[:n * h].reshape(n, h).max(1) + 1e-9)
    tgt = np.where(maximum_filter1d((lvl > thr).astype(float), 12) > 0, depth, 0.)
    g = np.zeros(n)
    a, r = np.exp(-.01 / att), np.exp(-.01 / rel)
    for i in range(1, n):
        c = a if tgt[i] < g[i - 1] else r
        g[i] = c * g[i - 1] + (1 - c) * tgt[i]
    g = np.repeat(g, h)
    return db(np.pad(g, (0, N - len(g)), 'edge'))


duck = envelope(DLG)
a, b = int(89.9 * SR), int(100.5 * SR)
k = (1 - duck[a:b]) / (1 - db(-7))
mid = MUS[:, a:b].mean(0)
MUS[:, a:b] -= butter(mid, [1000, 4000], 'band', 2) * k * (1 - db(-6))
MUS[:, a:b] *= 1 - k * (1 - db(-3))
MUS *= duck
a, b = int(91.3 * SR), int(98.4 * SR)
tt = np.arange(b - a) / SR + 91.3
r = np.clip((tt - 91.3) / .3, 0, 1) * .55 + np.clip((tt - 95.6) / .25, 0, 1) * .45
mid = MUS[:, a:b].mean(0)
MUS[:, a:b] -= butter(mid, [250, 5000], 'band', 2) * r * (1 - db(-14))
MUS[:, a:b] *= db(-2 * r)
AMB *= envelope(DLG, depth=-3.)
SFX = SFX.astype(np.float32)
# action scenes: effects ride about 2-3 LU under the music (house rule)
tt = np.arange(N) / SR
auto = np.zeros(N)
for a0, b0, d in ((33.0, 48.0, -3.0), (77.9, 87.0, -7.5), (90.0, 98.6, -4.0)):
    auto += d * np.clip((tt - a0) / .15, 0, 1) * np.clip((b0 - tt) / .15, 0, 1)
SFX *= db(auto).astype(np.float32)
del tt, auto
MUS *= db(1.0)

mix = MUS + DLG + EFF + SFX + AMB
L0 = lufs(mix)
gain = -15.0 - L0
mix *= db(gain)


def limiter(x, ceiling=-1.2, look=.0015, rel=.08):
    up = ss.resample_poly(x, 4, 1, axis=1)
    pk = np.abs(up).max(0).reshape(-1, 4).max(1)[:x.shape[1]]
    need = np.minimum(1., db(ceiling) / np.maximum(pk, 1e-9))
    W = int(look * SR)
    g = uniform_filter1d(minimum_filter1d(need, 2 * W + 1), W)
    h = 48
    blocks = g[:len(g) // h * h].reshape(-1, h).min(1)
    r = np.exp(-(h / SR) / rel)
    out = np.empty_like(blocks)
    out[0] = blocks[0]
    for i in range(1, len(blocks)):
        out[i] = min(blocks[i], r * out[i - 1] + (1 - r))
    sm = np.interp(np.arange(len(g)), np.arange(len(out)) * h + h / 2, out)
    return x * np.minimum(sm, g), float(1 - np.minimum(sm, g).min())


mix, red = limiter(mix)
mix = np.clip(mix, -db(-1.0), db(-1.0))
tp = 20 * np.log10(np.abs(ss.resample_poly(mix, 4, 1, axis=1)).max())
print(f'pre {L0:.1f} LUFS, gain {gain:+.1f} dB, final {lufs(mix):.1f} LUFS, true peak {tp:.2f} dBTP, max limiting {20*np.log10(1-red+1e-9):.1f} dB')
sf.write('build/mix.wav', mix.T, SR, subtype='PCM_24')
for name, bus in (('music', MUS), ('dialogue', DLG), ('efforts', EFF), ('effects', SFX), ('ambience', AMB)):
    sf.write(f'build/stems/{name}.wav', (bus * db(gain)).T, SR, subtype='PCM_24')
    print(f'  {name:9s} {lufs(bus * db(gain)):6.1f} LUFS')


# ---------- subtitles ----------
def ts(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


lines = sorted([l for l in PLACED['lines'] if not l['en'].startswith('(')], key=lambda l: l['start'])
for lang in ('en', 'ja'):
    out = []
    for k, l in enumerate(lines):
        a = l['start']
        b = max(a + .9, l['end'] + .3)
        if k + 1 < len(lines):
            b = min(b, lines[k + 1]['start'] - .03)
        out.append(f"{k + 1}\n{ts(a)} --> {ts(b)}\n{l[lang]}\n")
    open(f'build/subs_{lang}.srt', 'w').write('\n'.join(out))
json.dump(PLACED, open('data/placed.json', 'w'), ensure_ascii=False, indent=1)
print('lines', len(PLACED['lines']), 'sfx', len(PLACED['sfx']), 'music', len(PLACED['music']))
