# Effects-only soundtrack for the Ibn Firnas short (own numpy synthesis, no music).
# argv[1] = out wav, argv[2] = optional warp json (story seconds -> voice seconds), argv[3] = optional duration
import sys, json
import numpy as np
from scipy.io import wavfile
from dsp import SR, ns, tt, rng, lp, hp, bp, modal, fades, place, pan, colored, smooth_noise
from sfx_gen import whoosh, clink, bird_chirps, breeze, stroll_step, flag_flutter, crickets, oof, whoa, babble, push_thump, creak, WOOD

WARP = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None
DUR = float(sys.argv[3]) if len(sys.argv) > 3 else 36.0
r = rng(875)
buf = np.zeros((2, ns(DUR + 12) + SR))
_place = place
def place(b, x, t, gain=1.0):
    if WARP:
        t = float(np.interp(t, WARP["y"], WARP["x"], left=t, right=WARP["x"][-1] + (t - WARP["y"][-1])))
    _place(b, x, max(0.0, t), gain)

def span(a, b):  # story span -> output length
    if not WARP: return b - a
    f = lambda t: float(np.interp(t, WARP["y"], WARP["x"]))
    return max(0.1, f(b) - f(a))

def bell(f0, dur=2.0, tau=0.7):
    return fades(modal(dur, [(f0, 1.0, tau), (f0 * 2.76, 0.4, tau * 0.45), (f0 * 5.4, 0.15, tau * 0.2)], r), 0.001, 0.3)

def rustle(dur, amp=1.0):
    n = ns(dur)
    y = hp(colored(n, r, 0.3), 1800, 2) * np.clip(smooth_noise(n, r, 25) * 1.6 - 0.2, 0, None)
    return fades(y * amp, 0.03, 0.08)

def flap(amp=1.0):
    d = 0.18; t = tt(d)
    y = bp(r.standard_normal(len(t)), 300, 2500, 2) * np.exp(-((t - 0.05) / 0.04) ** 2)
    return y * amp

def thud(amp=1.0):
    d = 0.6; t = tt(d)
    body = np.sin(2 * np.pi * (55 + 60 * np.exp(-t / 0.05)) * t) * np.exp(-t / 0.14)
    dirt = lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.05) * 0.6
    return fades((body + dirt) * amp, 0.0005, 0.1)

# --- cut whooshes
for t0, g in [(2.4, 0.05), (4.8, 0.06), (6.8, 0.08), (9.9, 0.08), (12.0, 0.05), (17.9, 0.06), (21.2, 0.10), (23.7, 0.07), (30.7, 0.09)]:
    place(buf, pan(whoosh(0.6, r, peak=0.25) * g, r.uniform(-0.3, 0.3)), t0 - 0.2)

# --- city (0 - 6.8): breeze, sparrows, steps on cobbles
place(buf, breeze(span(0, 6.8), r, level=0.04, bright=800), 0)
place(buf, pan(bird_chirps(span(0, 4.8), r, 1.0) * 0.035, 0.4), 0.2)
tm = 4.9
while tm < 6.7:
    place(buf, pan(lp(stroll_step(r, 0.6), 2500) * 0.08, r.uniform(-0.15, 0.15)), tm); tm += 0.5

# --- workshop (6.8 - 9.9): room tone, feathers drifting, puff, wings on
place(buf, breeze(span(6.8, 9.9), r, level=0.012, bright=400), 6.8)
place(buf, pan(rustle(1.0, 0.04), -0.2), 7.4)
place(buf, pan(whoosh(0.5, r, peak=0.15, f_lo=500, f_hi=2500) * 0.10, 0), 8.05)
place(buf, pan(lp(r.standard_normal(ns(0.25)), 600) * np.exp(-tt(0.25) / 0.05) * 0.12, 0), 8.2)
place(buf, pan(flag_flutter(0.6, r) * 0.05, 0.1), 8.35)
for k in range(5):
    place(buf, pan(clink(r, 3600 + 350 * (k % 3), 0.2) * 0.022, -0.3 + 0.15 * k), 8.4 + k * 0.12)

# --- hill (9.9 - 21.2): wind, the crowd murmurs, wings spread, the jump, the flight, the crash
place(buf, breeze(span(9.9, 21.2), r, level=0.06, bright=1100), 9.9)
for i in range(5):
    base, sc = r.uniform(100, 230), r.uniform(0.9, 1.2)
    place(buf, pan(babble(span(10.0, 13.2), r, base, sc, r.uniform(3.6, 4.8), r.uniform(0.5, 0.75), fmax=3400) * 0.010, -0.6 + 0.3 * i), 10.0)
place(buf, pan(flag_flutter(0.7, r) * 0.06, 0), 12.3)
place(buf, pan(whoosh(0.8, r, peak=0.3, f_lo=300, f_hi=2000) * 0.14, 0), 13.1)
for i in range(4):
    place(buf, pan(whoa(r, dur=r.uniform(0.4, 0.6)) * 0.035, -0.5 + 0.33 * i), 13.5 + 0.08 * i)
place(buf, breeze(span(13.9, 20.4), r, level=0.09, bright=1600), 13.9)
tm = 14.0
while tm < 20.2:
    place(buf, pan(flap(0.05), r.uniform(-0.2, 0.2)), tm); tm += 0.35 + r.uniform(0, 0.1)
place(buf, pan(whoosh(1.2, r, peak=0.7, f_lo=250, f_hi=1500) * 0.12, 0), 19.3)
place(buf, pan(thud(0.45), 0), 20.4)
place(buf, pan(push_thump(r) * 0.2, 0.05), 20.42)
place(buf, pan(oof(r, "oof", base=110, scale=1.0) * 0.09, 0), 20.48)
place(buf, pan(rustle(0.9, 0.07), 0.1), 20.45)
for i in range(4):
    place(buf, pan(oof(r, "oh") * 0.03, -0.5 + 0.33 * i), 20.7 + 0.1 * i)
for k in range(6):
    place(buf, pan(clink(r, 4200 + 400 * (k % 3), 0.2) * 0.025, -0.3 + 0.12 * k), 20.75 + k * 0.17)

# --- night (21.2 - 30.7): crickets, the rub, a bird flies in and lands
place(buf, pan(crickets(span(21.2, 30.7), r, 3) * 0.010, 0), 21.2)
place(buf, breeze(span(21.2, 30.7), r, level=0.02, bright=500), 21.2)
place(buf, pan(rustle(1.4, 0.03), 0), 21.6)
tm = 24.0
while tm < 26.4:
    place(buf, pan(flap(0.06), 0.3), tm); tm += 1 / 6 * 2
place(buf, pan(bird_chirps(1.2, r, 1.2) * 0.04, 0.3), 25.0)
place(buf, pan(whoosh(0.9, r, peak=0.5, f_lo=500, f_hi=2600) * 0.06, 0.2), 27.2)
for k in range(3):
    place(buf, pan(flap(0.05), 0.2), 28.4 + k * 0.12)
place(buf, pan(clink(r, 2900, 0.1) * 0.02, 0.2), 28.8)
place(buf, pan(bird_chirps(0.8, r, 1.5) * 0.035, 0.2), 29.2)

# --- day again (30.7 - end): breeze, paper unfolds, the idea chime
place(buf, breeze(span(30.7, 36.0), r, level=0.04, bright=900), 30.7)
place(buf, pan(rustle(0.7, 0.06), 0), 31.0)
for k, f in enumerate([1320, 1760, 2093]):
    place(buf, pan(bell(f, 1.6, 0.5) * 0.03, -0.3 + k * 0.3), 32.0 + k * 0.08)
place(buf, pan(bird_chirps(1.5, r, 0.8) * 0.025, -0.4), 33.0)

y = buf[:, :ns(DUR)]
y[:, -ns(0.5):] *= np.linspace(1, 0, ns(0.5))
wavfile.write(sys.argv[1] if len(sys.argv) > 1 else "../out/firnas/sfx.wav", SR, y.T.astype(np.float32))
print("ok", y.shape, float(np.abs(y).max()))
