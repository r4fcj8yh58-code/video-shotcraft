# Effects-only soundtrack for the water clock short (own numpy synthesis, no music). Writes out/clock/sfx.wav (48 kHz stereo).
import sys
import numpy as np
from scipy.io import wavfile
from dsp import SR, ns, tt, rng, lp, hp, bp, modal, fades, place, pan, phase, colored, smooth_noise
from sfx_gen import whoosh, clink, rattle, creak, bubbles, bird_chirps, breeze, stroll_step, WOOD, SMALLMETAL

import json
DUR = 47.8
WARP = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None  # story seconds -> new-voice seconds
if WARP:
    DUR = 44.2
r = rng(807)
buf = np.zeros((2, ns(48.0) + SR))
_place = place
def place(b, x, t, gain=1.0):
    if WARP:
        t = float(np.interp(t, WARP["y"], WARP["x"], left=t, right=WARP["x"][-1] + (t - WARP["y"][-1])))
    return _place(b, x, t, gain)


def bell(f0, dur=2.6, tau=0.9):
    return fades(modal(dur, [(f0, 1.0, tau), (f0 * 2.76, 0.45, tau * 0.45), (f0 * 5.4, 0.2, tau * 0.2), (f0 * 1.5, 0.15, tau * 0.6)], r), 0.001, 0.3)


def drip(big=1.0):
    d = 0.35
    t = tt(d)
    f = 900 * (1 + 2.2 * t / d)
    y = np.exp(-t / 0.045) * np.sin(phase(f)) + 0.3 * np.exp(-t / 0.02) * np.sin(phase(f * 2.1))
    tap = bp(r.standard_normal(len(t)), 1500, 7000, 1) * np.exp(-t / 0.003) * 0.4
    return fades((y + tap) * big, 0.0005, 0.05)


def tick(f=2600):
    return modal(0.08, [(f, 1.0, 0.008), (f * 1.9, 0.4, 0.004)], r) + bp(r.standard_normal(ns(0.08)), 2000, 8000, 1) * np.exp(-tt(0.08) / 0.002) * 0.3


def roll(dur, amp=1.0):
    n = ns(dur)
    y = bp(colored(n, r, 0.8), 250, 1800, 2) * (0.6 + 0.4 * smooth_noise(n, r, 12))
    return fades(y * amp, 0.05, 0.08)


# --- desert (0 - 3.6) and road (6.3 - 8.5): wind + soft steps on sand
for a, b in [(0, 3.6), (6.3, 8.5)]:
    place(buf, breeze(b - a, r, level=0.05, bright=700), a)
    tm = a + 0.2
    while tm < b - 0.2:
        place(buf, pan(lp(stroll_step(r, 0.9), 1800) * 0.07, r.uniform(-0.2, 0.2)), tm)
        tm += 0.55
# --- cuts: whooshes
for t0, g in [(3.5, 0.10), (6.2, 0.07), (8.4, 0.07), (31.6, 0.12), (33.55, 0.09), (42.6, 0.10), (46.55, 0.06)]:
    place(buf, pan(whoosh(0.6, r, peak=0.25) * g, r.uniform(-0.3, 0.3)), t0 - 0.2)
# --- palace hall room tone
place(buf, breeze(28.0, r, level=0.012, bright=400), 3.6)
# --- Aachen gate: birds
place(buf, pan(bird_chirps(1.9, r, 1.2) * 0.03, 0.4), 8.5)
# --- box opens (10.36): wooden lid creak + thunk
place(buf, pan(creak(0.6, r, 120, 200, WOOD, [(0, 0), (0.3, 1), (1, 0)]) * 0.06, 0.1), 10.36)
place(buf, pan(lp(r.standard_normal(ns(0.15)), 300) * np.exp(-tt(0.15) / 0.03) * 0.25, 0), 10.95)
# --- the clock appears (14.07): bright shimmer
for k, f in enumerate([1320, 1760, 2093, 2637]):
    place(buf, pan(bell(f, 1.6, 0.5) * 0.035, -0.4 + k * 0.27), 14.07 + k * 0.07)
# --- ball rolls down the chute, then the cymbal (19.65)
place(buf, pan(roll(2.0, 0.05), 0.2), 17.6)
place(buf, pan(bell(620, 3.5, 1.3) * 0.16, 0.1), 19.65)
place(buf, pan(bell(931, 2.5, 0.8) * 0.06, 0.1), 19.65)
# --- twelve little doors (22.05 + k * 0.19) and the riders (24.4 - 26.2)
for k in range(12):
    place(buf, pan(clink(r, 2400 + 80 * k, 0.12) * 0.05, -0.6 + 0.1 * k), 22.05 + k * 0.19)
tm = 24.4
while tm < 26.3:
    place(buf, pan(tick(1700 + r.uniform(-200, 200)) * 0.05, r.uniform(-0.5, 0.5)), tm)
    tm += 0.12
# --- guard: spear swing (26.99), comic twinkle stars (30.0 - 31.0)
place(buf, pan(whoosh(0.35, r, peak=0.12, f_lo=600, f_hi=3000) * 0.08, -0.3), 26.95)
for k in range(5):
    place(buf, pan(clink(r, 4200 + 400 * (k % 3), 0.2) * 0.03, -0.3 + 0.15 * k), 30.0 + k * 0.2)
# --- inside the clock (33.6 - 42.7): slow gear ticks, drops, rising water, lever, ball
for k in range(int((42.7 - 33.6) / 0.5)):
    place(buf, pan(tick(900 if k % 2 else 1150) * 0.025, -0.5 if k % 2 else 0.5), 33.6 + k * 0.5)
for land, big in [(34.62, 1.0), (36.45, 1.0), (37.55, 1.0), (47.43, 1.15)]:
    place(buf, pan(drip(big) * 0.12, 0), land)
    place(buf, pan(bubbles(0.4, r, 20, 600, 2200) * 0.02, 0.1), land + 0.03)
place(buf, pan(bubbles(1.1, r, 30, 300, 1500) * 0.03, 0), 38.85)
place(buf, pan(creak(0.55, r, 300, 450, SMALLMETAL, [(0, 0), (0.4, 1), (1, 0)]) * 0.05, 0.3), 40.0)
place(buf, pan(roll(0.7, 0.06), 0.5), 40.55)
place(buf, pan(bell(520, 1.5, 0.5) * 0.08, 0.5), 41.25)
# --- end: one last soft bell after the last drop
place(buf, pan(bell(784, 2.0, 0.7) * 0.05, 0), 47.5)

y = buf[:, :ns(DUR)]
wavfile.write(sys.argv[1] if len(sys.argv) > 1 else "../out/clock/sfx.wav", SR, y.T.astype(np.float32))
print("ok", y.shape, float(np.abs(y).max()))
