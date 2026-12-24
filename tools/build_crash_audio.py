"""Synthesize studio-grade multi-layer crash audio buffers (44.1kHz 16-bit WAV) with numpy.

Layers derived from automotive acoustics & Foley physics:
- Modal synthesis of sheet-metal panels (inharmonic eigenmodes with realistic Q decay)
- Sub-bass impact pressure wave (35-70 Hz pitch-swept sine + saturation harmonics)
- Metallic tearing / folding crackle (impulse trains through resonant bandpass)
- Laminated glass shatter (hundreds of staggered high-Q damped sinusoid pings)
- Street-canyon stereo slapback echo + long reverb tail (synthetic exponentially decaying stereo IR)
Outputs mono/stereo WAVs into public/audio/crash/.
"""
import numpy as np
import wave
from pathlib import Path

SR = 44100
OUT = Path(r"C:/Users/Mark Pranto Sarkar/GPT-6.3 Astra/volt-rush/public/audio/crash")
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(90210)


def one_pole_lp(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    # vectorized via scipy? No scipy guaranteed -> use FFT-based brick/zero-phase filter (clean & fast!)
    n = len(x)
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1 / SR)
    H = 1.0 / np.sqrt(1.0 + (freqs / cutoff) ** 4)
    return np.fft.irfft(spec * H, n)


def bandpass(x, f_lo, f_hi):
    n = len(x)
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1 / SR)
    H = 1.0 / np.sqrt(1 + (f_lo / np.maximum(freqs, 1)) ** 6) * 1.0 / np.sqrt(1 + (freqs / f_hi) ** 6)
    return np.fft.irfft(spec * H, n)


def highpass(x, fc):
    n = len(x)
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1 / SR)
    H = 1.0 / np.sqrt(1 + (fc / np.maximum(freqs, 1)) ** 4)
    return np.fft.irfft(spec * H, n)


def metal_modes(dur, f_base=180, n_modes=14, brightness=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    # Plate/body eigenfrequencies roughly follow sqrt of mode numbers with inharmonic spread
    ratios = rng.uniform(0.75, 1.4, n_modes) * (1 + np.arange(n_modes) * 0.48)
    for i, r in enumerate(ratios):
        f = f_base * r * rng.uniform(0.94, 1.06)
        decay = rng.uniform(4.5, 18.0) / (1 + i * 0.35) * brightness
        amp = rng.uniform(0.3, 1.0) / (1 + i * 0.28)
        sig += amp * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-decay * t)
    return sig


def glass_burst(dur, count=220, gain=0.5):
    n = int(dur * SR)
    out = np.zeros(n)
    for _ in range(count):
        t0 = int((rng.random() ** 1.6) * (dur * 0.85) * SR)
        f = rng.uniform(2400, 9800)
        d = rng.uniform(0.012, 0.075)
        m = min(int(d * 5 * SR), n - t0)
        if m <= 2:
            continue
        tt = np.arange(m) / SR
        ping = np.sin(2 * np.pi * f * tt) * np.exp(-tt / d) * rng.uniform(0.25, 1.0)
        # Second inharmonic partial of shard
        ping += 0.4 * np.sin(2 * np.pi * f * rng.uniform(1.32, 1.71) * tt) * np.exp(-tt / (d * 0.6))
        out[t0:t0 + m] += ping
    return bandpass(out, 1800, 12000) * gain


def stereo_reverb(mono, decay=1.9, wet=0.28, slap=True):
    # Build stereo impulse responses with early street reflections + diffuse tail
    n = len(mono)
    ir_len = int(SR * 2.8)
    t = np.arange(ir_len) / SR
    chans = []
    for ch in range(2):
        ir = rng.normal(0, 1, ir_len) * np.exp(-t / (decay * 0.32))
        # sparse early reflections (buildings 12-60m away)
        for ms in ([17, 29, 43, 67, 89] if ch == 0 else [21, 34, 51, 61, 103]):
            idx = int(ms * 0.001 * SR)
            ir[idx] += (2.2 if slap else 1.1) * rng.uniform(0.7, 1.3)
        ir = lowpass_spectral(ir, 4800)
        ir[0] += 1.0
        ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
        chans.append(ir)
    L = np.fft.irfft(np.fft.rfft(mono, n + ir_len) * np.fft.rfft(chans[0], n + ir_len), n + ir_len)[:n]
    R = np.fft.irfft(np.fft.rfft(mono, n + ir_len) * np.fft.rfft(chans[1], n + ir_len), n + ir_len)[:n]
    return np.stack([mono * (1 - wet) + L * wet * 1.6, mono * (1 - wet) + R * wet * 1.6], axis=-1)


def lowpass_spectral(x, fc):
    return one_pole_lp(x, fc)


def fit(a, n):
    if len(a) >= n: return a[:n]
    out = np.zeros(n); out[:len(a)] = a; return out

def save_wav(name, stereo, peak=0.92):
    s = stereo / max(1e-6, np.max(np.abs(stereo))) * peak
    pcm = (np.clip(s, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(OUT / name), "wb") as w:
        w.setnchannels(stereo.shape[1] if stereo.ndim > 1 else 1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(name, round((OUT / name).stat().st_size / 1024), "KB")


# 1. Heavy frontal / nose slam (huge sub + metal buckling + glass + debris clatter)
def make_impact_heavy():
    dur = 2.8
    n = int(dur * SR)
    t = np.arange(n) / SR
    # Sub-bass pressure drop 95Hz -> 28Hz over 0.5s + 45Hz body boom
    f_inst = 28 + 75 * np.exp(-t * 11)
    phase = 2 * np.pi * np.cumsum(f_inst) / SR
    sub = np.sin(phase) * np.exp(-t * 5.5) * 1.35
    sub += 0.35 * np.sin(phase * 2.01) * np.exp(-t * 9.0)
    # Crisp initial transient crack (impulse shock)
    crack = bandpass(rng.normal(0, 1, n) * np.exp(-t * 120), 500, 6000) * 1.4
    # Metal crush / crumple (broad low-mid crunch + modal body resonance + tearing crackle)
    crunch = bandpass(rng.normal(0, 1, n), 90, 1800) * np.exp(-t * 5.0) * 0.95
    # Crumpling progresses over 0.45s with bursts (steel folding in stages)
    mod = 0.55 + 0.45 * np.sin(2 * np.pi * (13 * t + 6 * t * t)) ** 2
    fold = bandpass(rng.normal(0, 1, n), 260, 2600) * mod * np.exp(-((t - 0.11) / 0.22) ** 2) * 0.8
    body = metal_modes(1.6, f_base=145, n_modes=16) * 0.22
    # Tear / screech of steel (descending resonant scrape)
    tear_f = 1400 - 900 * np.clip(t / 0.9, 0, 1)
    tear = np.sin(2 * np.pi * np.cumsum(tear_f) / SR + 3 * np.sin(2 * np.pi * 37 * t)) * np.exp(-((t - 0.18) / 0.25) ** 2) * 0.16
    glass = glass_burst(2.0, 260, gain=0.36)
    # Secondary part drop clanks at 0.55s, 0.9s, 1.25s
    clanks = np.zeros(n)
    for dt_c, fb in [(0.58, 290), (0.93, 340), (1.27, 410), (1.62, 520)]:
        i0 = int((dt_c + rng.uniform(-0.04, 0.04)) * SR)
        m = int(0.35 * SR)
        seg = metal_modes(0.35, f_base=fb, n_modes=10) * np.exp(-np.arange(m) / SR * 8) * 0.18
        if i0 + m < n:
            clanks[i0:i0 + m] += seg
    mono = sub + crack + crunch + fold + fit(body,n) + tear + fit(glass,n) + clanks
    return stereo_reverb(mono, decay=1.7, wet=0.24)


# 2. Roof / belly slam (heavier dull thud, cabin drum resonance, gravel & glass)
def make_impact_roof():
    dur = 2.4
    n = int(dur * SR)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (32 * t + 18 * (1 - np.exp(-t * 14)) / 14)) * np.exp(-t * 6.5) * 1.5
    # Cabin air-box boom (Helmholtz resonance ~58Hz)
    box = np.sin(2 * np.pi * 58 * t) * np.exp(-t * 7.5) * 0.75
    crunch = bandpass(rng.normal(0, 1, n), 70, 1300) * np.exp(-t * 6.2) * 1.15
    metal = metal_modes(1.4, f_base=98, n_modes=15) * 0.28
    glass = glass_burst(1.6, 180, gain=0.28)
    # Gravel scatter after slap
    gravel = highpass(rng.normal(0, 1, n), 2200) * np.exp(-np.maximum(0, t - 0.12) * 7.0) * (t > 0.12) * 0.18
    mono = sub + box + crunch + fit(metal,n) + fit(glass,n) + gravel
    return stereo_reverb(mono, decay=1.5, wet=0.22)


# 3. Glancing / wall hit & body panel scrape-tear (sharp metallic impact + spin)
def make_impact_wall():
    dur = 2.0
    n = int(dur * SR)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (45 * t + 40 * (1 - np.exp(-t * 16)) / 16)) * np.exp(-t * 8) * 1.0
    slap = bandpass(rng.normal(0, 1, n), 180, 3800) * np.exp(-t * 12) * 1.2
    clang = metal_modes(1.5, f_base=260, n_modes=18, brightness=1.3) * 0.3
    glass = glass_burst(1.3, 140, gain=0.30)
    return stereo_reverb(sub + slap + fit(clang,n) + fit(glass,n), decay=1.9, wet=0.3)


# 4. Medium bounce thud (for secondary bounces, detached parts landing)
def make_impact_bounce():
    dur = 1.1
    n = int(dur * SR)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (55 * t + 30 * (1 - np.exp(-t * 20)) / 20)) * np.exp(-t * 12) * 1.1
    thud = bandpass(rng.normal(0, 1, n), 90, 1100) * np.exp(-t * 18) * 0.8
    clang = metal_modes(0.8, f_base=210, n_modes=10) * 0.22
    return stereo_reverb(sub + thud + fit(clang,n), decay=1.2, wet=0.18)


# 5. Continuous metal-on-asphalt scrape loop (seamless loopable 3.2s)
def make_scrape_loop():
    dur = 3.2
    n = int(dur * SR)
    # Crossfade loop edges for seamless looping
    x = rng.normal(0, 1, n)
    b1 = bandpass(x, 700, 3200)
    b2 = bandpass(x, 2200, 6800)
    t = np.arange(n) / SR
    # Metallic grinding groan (resonant tones modulated by surface roughness)
    groan = np.sin(2 * np.pi * 420 * t + 2.5 * np.sin(2 * np.pi * 11 * t)) * 0.22 + np.sin(2 * np.pi * 1080 * t + 3.0 * np.sin(2 * np.pi * 17 * t)) * 0.12
    sig = b1 * 0.85 + b2 * 0.45 + groan
    # Amplitude roughness flutter
    flut = 0.75 + 0.25 * np.sin(2 * np.pi * 23 * t) * np.cos(2 * np.pi * 7.3 * t)
    sig *= flut
    # Seamless crossfade 120ms
    xf = int(0.12 * SR)
    fade = np.linspace(0, 1, xf)
    sig[:xf] = sig[:xf] * fade + sig[-xf:] * (1 - fade)
    sig = sig[:-xf]
    return stereo_reverb(sig, decay=0.5, wet=0.1, slap=False)


# 6. Massive water splashdown (huge broadband water cannon burst + spray hiss + bubble gurgle + sub plunge)
def make_water_splash():
    dur = 4.2
    n = int(dur * SR)
    t = np.arange(n) / SR
    # Initial explosive displacement wall (lowpass 2kHz, decays over 1.2s)
    wall = bandpass(rng.normal(0, 1, n), 60, 2200) * np.exp(-t * 2.6) * 1.5
    # High spray hiss following crown splash
    hiss = bandpass(rng.normal(0, 1, n), 1400, 9000) * np.exp(-np.maximum(0, t - 0.05) * 2.2) * (t > 0.05) * 0.5
    # Sub plunge thump (car mass entering water)
    sub = np.sin(2 * np.pi * np.cumsum(65 * np.exp(-t * 3) + 26) / SR) * np.exp(-t * 3.2) * 1.2
    # Underwater bubble gurgles (ascending pitch bubble pops: f(t) = f0 * exp(k*tau))
    bubbles = np.zeros(n)
    for _ in range(140):
        t0 = rng.uniform(0.08, 3.4)
        f0 = rng.uniform(280, 1600)
        d = rng.uniform(0.025, 0.11)
        i0 = int(t0 * SR)
        m = min(int(d * 3.5 * SR), n - i0)
        if m < 4:
            continue
        tt = np.arange(m) / SR
        fb = f0 * np.exp(22 * tt)
        ph = 2 * np.pi * np.cumsum(fb) / SR
        bub = np.sin(ph) * np.exp(-tt / d) * rng.uniform(0.2, 0.8)
        bubbles[i0:i0 + m] += bub
    mono = wall + hiss + sub + bubbles * 0.35
    return stereo_reverb(mono, decay=1.4, wet=0.2)


# 7. Continuous wind-rush loop for freefall speed (seamless, speed-modulated via playbackRate)
def make_wind_loop():
    dur = 3.0
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = rng.normal(0, 1, n)
    low = bandpass(x, 70, 420)
    mid = bandpass(x, 350, 1500) * (0.65 + 0.35 * np.sin(2 * np.pi * 0.83 * t))
    sig = low * 1.1 + mid * 0.45
    xf = int(0.15 * SR)
    f = np.linspace(0, 1, xf)
    sig[:xf] = sig[:xf] * f + sig[-xf:] * (1 - f)
    sig = sig[:-xf]
    return np.stack([sig, np.roll(sig, 613) * 0.95], axis=-1)


# 8. Continuous fire crackle loop (rumble + stochastic micro-pops)
def make_fire_loop():
    dur = 2.6
    n = int(dur * SR)
    t = np.arange(n) / SR
    rumble = bandpass(rng.normal(0, 1, n), 45, 380) * 1.1
    crackle = np.zeros(n)
    for _ in range(160):
        i0 = int(rng.integers(0, n - 600))
        m = 320
        tt = np.arange(m) / SR
        crackle[i0:i0 + m] += bandpass(rng.normal(0, 1, m), 1200, 6500) * np.exp(-tt / 0.004) * rng.uniform(0.3, 1.0)
    sig = rumble + crackle * 0.5
    xf = int(0.1 * SR)
    f = np.linspace(0, 1, xf)
    sig[:xf] = sig[:xf] * f + sig[-xf:] * (1 - f)
    sig = sig[:-xf]
    return np.stack([sig, np.roll(sig, 311)], axis=-1)


# 9. Glass-only window shatter accent (punchy shatter + cascade tinkle)
def make_glass_shatter():
    dur = 1.8
    n = int(dur * SR)
    t = np.arange(n) / SR
    crack = bandpass(rng.normal(0, 1, n), 2000, 11000) * np.exp(-t * 28) * 1.2
    g = glass_burst(dur, 380, gain=0.55)
    return stereo_reverb(crack + fit(g,n), decay=1.3, wet=0.2)


save_wav("impact_heavy.wav", make_impact_heavy())
save_wav("impact_roof.wav", make_impact_roof())
save_wav("impact_wall.wav", make_impact_wall())
save_wav("impact_bounce.wav", make_impact_bounce())
save_wav("scrape_loop.wav", make_scrape_loop(), peak=0.75)
save_wav("water_splash.wav", make_water_splash())
save_wav("wind_loop.wav", make_wind_loop(), peak=0.65)
save_wav("fire_loop.wav", make_fire_loop(), peak=0.65)
save_wav("glass_shatter.wav", make_glass_shatter())
