"""Makes sounds/real.mp3 (one file with every recorded sound of the site's own games) and the table in js/core/real-sounds.js.
The pieces are the engine's own takes (d37-engine: `cargo run -p d37-sound --example bank` writes them as <voice>_<n>.bank.wav);
whose recordings they are: sounds/SOURCES.md.   python -I scripts/real-sounds.py <folder with *.bank.wav>"""
import glob, json, os, re, subprocess, sys, wave
import numpy as np

SR = 32000
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
# name of the site: (voice of the engine, how loud (RMS of its loudest 50 ms), longest s, loop)
ONE = {
    # the shell of every game (games.js gameSfx)
    "ui_tick": ("click_soft", .05, .2), "ui_move": ("ui_click", .06, .2), "ui_ok": ("mode_pop", .09, .3), "ui_bad": ("knock_dull", .10, .4), "ui_win": ("craft_done", .10, 1),
    # the browser engine (js/engine/synth.js)
    "jump": ("cloth", .05, .3), "land": ("land", .13, .5), "roll": ("cloth", .07, .5), "grip": ("knock_dull", .06, .3), "scuff": ("step_gravel", .08, .4),
    "door_wood_open": ("door", .10, .9), "door_wood_close": ("knock_dull", .13, .5), "door_metal_open": ("metal_hit", .08, .8), "door_metal_close": ("metal_hit", .11, .9),
    "build_wood": ("wood_drop", .12, .6), "build_metal": ("metal_hit", .10, .8), "hit": ("body_hit", .16, .4), "break": ("debris", .15, 1.2), "glass": ("glass_break", .12, 1.2),
    "pickup": ("cloth", .08, .3), "keypad": ("ui_click", .08, .2), "buzz": ("knock_dull", .10, .4), "coin": ("coin", .09, .6), "click": ("click_soft", .06, .2),
    "ph_pocket": ("cloth", .05, .3), "ph_tap": ("click_soft", .06, .2), "ph_shutter": ("ui_click", .08, .2), "wx_thunder": ("thunder_near", .20, 5),
    "fw_launch": ("whoosh", .08, .6), "fw_boom": ("boom", .18, 2.5), "fw_crackle": ("ember", .08, 1.4), "flint_strike": ("pick_stone", .10, .3), "fire_ignite": ("ignite", .12, 1.2), "fire_out": ("hiss", .09, 1.2),
    "whoosh": ("whoosh", .10, .4), "arrow": ("whoosh", .06, .3), "shot": ("snap", .09, .3),
}
LOOP = {"amb_fire": ("fire_loop", .06, 5), "fire_roar": ("fire_loop", .09, 5), "amb_rain": ("rain_leaf", .06, 5), "amb_wind": ("wind_leaf", .045, 6), "amb_water": ("water_run", .05, 5), "amb_magic": ("wind_pine", .025, 5),
        "veh_car": ("car_engine_loop", .07, 4), "veh_boat": ("car_pull_loop", .07, 4), "veh_rotor": ("car_pull_loop", .08, 4), "veh_prop": ("car_pull_loop", .07, 4)}
STEP = {"carpet": ("step_grass", .05), "concrete": ("step_stone", .09), "tile": ("step_stone", .08), "metal": ("step_stone", .08), "water": ("step_wade", .10), "wood": ("step_wood", .10), "grass": ("step_grass", .09)}

src = sys.argv[1]

def load(voice, n):
    all_ = sorted(glob.glob(os.path.join(src, voice + "_*.bank.wav")))
    if not all_:
        raise SystemExit("no take of " + voice)
    f = all_[n % len(all_)]
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return os.path.basename(f), np.frombuffer(r.stdout, np.float32).copy()

out, table, at, kept = [np.zeros(SR // 10, np.float32)], {}, SR // 10, {}

def put(name, voice, n, loud, longest, loop):
    """The piece lies in the file once; its loudness is a number of the table."""
    global at
    f, x = load(voice, n)
    m = int(longest * SR)
    key = (f, min(m, len(x)))
    if key not in kept:
        y = x[:m]
        if len(x) > m and not loop:
            k = int(.25 * m); y[-k:] *= np.linspace(1, 0, k)
        y = y / max(1e-6, np.abs(y).max()) * .8
        w = max(1, int(.05 * SR))
        e = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, "valid").max()) if len(y) > w else np.sqrt((y ** 2).sum() / w)
        kept[key] = (at, len(y), float(e))
        out.extend([y, np.zeros(SR // 10, np.float32)]); at += len(y) + SR // 10
    a, l, e = kept[key]
    table[name] = [round(a / SR, 4), round(l / SR, 4), round(min(1.2, loud / e), 3)] + ([1] if loop else [])

for k, (v, loud, s) in ONE.items():
    put(k, v, 0, loud, s, False)
for k, (v, loud, s) in LOOP.items():
    put(k, v, 0, loud, s, True)
for k, (v, loud) in STEP.items():
    for n in range(3):
        put(f"step_{k}{n}", v, n, loud, .5, False)
pcm = np.concatenate(out)
os.makedirs(os.path.join(ROOT, "sounds"), exist_ok=True)
mp3 = os.path.join(ROOT, "sounds", "real.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "56k", mp3], input=pcm.tobytes(), check=True)
js = os.path.join(ROOT, "js", "core", "real-sounds.js")
t = open(js, encoding="utf-8", newline="").read()
t2 = re.sub(r"(/\*table\*/)\{.*?\}(/\*end\*/)", lambda m: m[1] + json.dumps(table, separators=(",", ":")) + m[2], t, flags=re.S)
assert t2 != t or json.dumps(table, separators=(",", ":")) in t, "no table place"
open(js, "w", encoding="utf-8", newline="").write(t2)
print(len(table), "names,", len(kept), "pieces,", round(len(pcm) / SR, 1), "s,", os.path.getsize(mp3), "bytes")
