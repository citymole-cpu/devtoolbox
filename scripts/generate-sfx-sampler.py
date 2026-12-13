#!/usr/bin/env python3
"""
Generate the 100% code-synthesized Free Sampler pack (10 Retro SFX + 1 Seamless Loop)
and package it as public/sfx/retro-vol1-free-sampler.zip for DevToolBox / ZapBits.

Zero external dependencies, zero AI / zero SynthID watermarks.
Output:
  - public/sfx/samples/*.wav  (44.1kHz 16-bit PCM WAV)
  - public/sfx/samples/manifest.json
  - public/sfx/retro-vol1-free-sampler.zip
"""
import json
import math
import os
import random
import struct
import wave
import zipfile
from pathlib import Path

SAMPLE_RATE = 44100
ROOT_DIR = Path(__file__).resolve().parent.parent
SFX_DIR = ROOT_DIR / "public" / "sfx"
SAMPLES_DIR = SFX_DIR / "samples"
ZIP_PATH = SFX_DIR / "retro-vol1-free-sampler.zip"


def clamp_sample(x: float) -> float:
    return max(-0.98, min(0.98, x))


def normalize(samples: list[float], peak_db: float = -1.5) -> list[float]:
    max_amp = max((abs(s) for s in samples), default=0.0)
    if max_amp < 1e-9:
        return samples
    target = 10 ** (peak_db / 20.0)
    scale = target / max_amp
    return [clamp_sample(s * scale) for s in samples]


def apply_fade(samples: list[float], fade_in_s: float = 0.004, fade_out_s: float = 0.012) -> list[float]:
    n = len(samples)
    fi = min(n // 2, int(SAMPLE_RATE * fade_in_s))
    fo = min(n // 2, int(SAMPLE_RATE * fade_out_s))
    out = list(samples)
    for i in range(fi):
        out[i] *= i / max(1, fi)
    for i in range(fo):
        out[n - 1 - i] *= i / max(1, fo)
    return out


def write_wav(path: Path, samples: list[float]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = bytearray()
    for s in samples:
        val = int(round(clamp_sample(s) * 32767))
        pcm += struct.pack("<h", val)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(bytes(pcm))


def osc_square(phase: float, duty: float = 0.5) -> float:
    return 1.0 if (phase % 1.0) < duty else -1.0


def osc_triangle(phase: float) -> float:
    p = phase % 1.0
    return 4.0 * p - 1.0 if p < 0.5 else 3.0 - 4.0 * p


def osc_saw(phase: float) -> float:
    return 2.0 * (phase % 1.0) - 1.0


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def gen_ui_click() -> list[float]:
    dur = 0.065
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        u = i / n
        freq = 1280.0 - 680.0 * u
        phase += freq / SAMPLE_RATE
        env = math.exp(-t * 58.0)
        sig = 0.65 * math.sin(2 * math.pi * phase) + 0.35 * osc_triangle(phase)
        out.append(sig * env)
    return normalize(apply_fade(out, 0.002, 0.008))


def gen_ui_confirm() -> list[float]:
    notes = [(72, 0.075), (76, 0.125)]  # C5 -> E5
    out = []
    phase = 0.0
    for midi, dur in notes:
        n = int(SAMPLE_RATE * dur)
        freq = midi_to_hz(midi)
        for i in range(n):
            t = i / SAMPLE_RATE
            phase += freq / SAMPLE_RATE
            env = math.exp(-t * 16.0)
            sig = 0.55 * osc_square(phase, 0.25) + 0.45 * math.sin(2 * math.pi * phase)
            out.append(sig * env)
    return normalize(apply_fade(out, 0.003, 0.015))


def gen_coin_pickup() -> list[float]:
    # Classic B5 -> E6 bright arcade coin chime
    segments = [(83, 0.075), (88, 0.26)]
    out = []
    phase = 0.0
    for idx, (midi, dur) in enumerate(segments):
        n = int(SAMPLE_RATE * dur)
        freq = midi_to_hz(midi)
        for i in range(n):
            t = i / SAMPLE_RATE
            phase += freq / SAMPLE_RATE
            env = math.exp(-t * (8.0 if idx == 0 else 10.5))
            sig = 0.6 * osc_square(phase, 0.25) + 0.4 * osc_triangle(phase)
            out.append(sig * env)
    return normalize(apply_fade(out, 0.002, 0.02))


def gen_powerup() -> list[float]:
    # Rising 5-note chiptune arpeggio: C5 E5 G5 C6 E6
    notes = [72, 76, 79, 84, 88]
    note_dur = 0.095
    out = []
    phase = 0.0
    for idx, midi in enumerate(notes):
        dur = note_dur * (1.8 if idx == len(notes) - 1 else 1.0)
        n = int(SAMPLE_RATE * dur)
        freq = midi_to_hz(midi)
        for i in range(n):
            t = i / SAMPLE_RATE
            phase += freq / SAMPLE_RATE
            env = math.exp(-t * (6.0 if idx == len(notes) - 1 else 8.0))
            sig = 0.65 * osc_square(phase, 0.5) + 0.35 * osc_triangle(phase * 0.5)
            out.append(sig * env)
    return normalize(apply_fade(out, 0.003, 0.02))


def gen_jump() -> list[float]:
    dur = 0.22
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    for i in range(n):
        u = i / n
        freq = 185.0 * (4.1 ** u)
        phase += freq / SAMPLE_RATE
        env = (1.0 - 0.85 * u) * (1.0 if u < 0.85 else (1.0 - u) / 0.15)
        sig = 0.65 * osc_square(phase, 0.35) + 0.35 * osc_triangle(phase)
        out.append(sig * env)
    return normalize(apply_fade(out, 0.003, 0.015))


def gen_laser() -> list[float]:
    dur = 0.23
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        u = i / n
        freq = 1480.0 * math.exp(-u * 2.2) + 120.0
        phase += freq / SAMPLE_RATE
        env = math.exp(-t * 11.5)
        sig = 0.7 * osc_saw(phase) + 0.3 * osc_square(phase, 0.2)
        out.append(sig * env)
    return normalize(apply_fade(out, 0.002, 0.015))


def gen_hit_impact() -> list[float]:
    rng = random.Random(42)
    dur = 0.20
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    lp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        u = i / n
        freq = 170.0 * math.exp(-u * 2.5) + 45.0
        phase += freq / SAMPLE_RATE
        noise = rng.uniform(-1.0, 1.0)
        lp = 0.72 * lp + 0.28 * noise
        env = math.exp(-t * 20.0)
        sig = 0.55 * math.sin(2 * math.pi * phase) + 0.45 * lp
        out.append(sig * env)
    return normalize(apply_fade(out, 0.001, 0.015))


def gen_explosion() -> list[float]:
    rng = random.Random(1337)
    dur = 0.56
    n = int(SAMPLE_RATE * dur)
    out = []
    phase = 0.0
    held_noise = 0.0
    lp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        u = i / n
        # Stepped retro LFSR-like hold rate slowing down over time
        step = 3 + int(u * 14)
        if i % step == 0:
            held_noise = rng.uniform(-1.0, 1.0)
        lp = 0.84 * lp + 0.16 * held_noise
        sub_freq = 95.0 * math.exp(-u * 2.0) + 32.0
        phase += sub_freq / SAMPLE_RATE
        env = math.exp(-t * 5.8)
        sig = 0.7 * lp + 0.3 * osc_triangle(phase)
        out.append(sig * env)
    return normalize(apply_fade(out, 0.002, 0.03))


def gen_magic_sparkle() -> list[float]:
    notes = [72, 76, 79, 83, 84, 88, 91]
    out = []
    phase = 0.0
    for idx, midi in enumerate(notes):
        dur = 0.062 if idx < len(notes) - 1 else 0.16
        n = int(SAMPLE_RATE * dur)
        freq = midi_to_hz(midi)
        for i in range(n):
            t = i / SAMPLE_RATE
            phase += freq / SAMPLE_RATE
            env = math.exp(-t * (10.0 if idx < len(notes) - 1 else 8.5))
            sig = 0.65 * math.sin(2 * math.pi * phase) + 0.35 * osc_triangle(phase * 2.0)
            out.append(sig * env)
    return normalize(apply_fade(out, 0.003, 0.02))


def gen_hurt_error() -> list[float]:
    segments = [(55, 0.12), (48, 0.18)]  # G3 -> C3
    out = []
    phase1 = 0.0
    phase2 = 0.0
    for midi, dur in segments:
        n = int(SAMPLE_RATE * dur)
        freq = midi_to_hz(midi)
        for i in range(n):
            t = i / SAMPLE_RATE
            phase1 += freq / SAMPLE_RATE
            phase2 += (freq * 1.015) / SAMPLE_RATE
            env = math.exp(-t * 10.0)
            sig = 0.5 * osc_saw(phase1) + 0.5 * osc_square(phase2, 0.4)
            out.append(sig * env)
    return normalize(apply_fade(out, 0.003, 0.018))


def gen_seamless_loop() -> list[float]:
    """
    120 BPM, 4 bars (16 beats = 8.000 seconds = 352,800 samples).
    Sample-accurate seamless chiptune adventure loop with crossfaded wrap tail.
    """
    bpm = 120.0
    beats = 16
    step_beats = 0.25  # 16th-note grid -> 64 steps
    total_steps = int(beats / step_beats)
    dur_s = beats * 60.0 / bpm  # exact 8.0s
    total_samples = int(round(dur_s * SAMPLE_RATE))
    step_samples = total_samples / total_steps

    # 16-step bar patterns repeated/varied across 4 bars (C major / A minor chiptune progression)
    chord_roots = [48, 45, 41, 43]  # C3, A2, F2, G2
    arp_offsets = [
        [0, 4, 7, 12, 7, 4, 0, 7],
        [0, 3, 7, 12, 7, 3, 0, 7],
        [0, 4, 7, 12, 7, 4, 0, 7],
        [0, 4, 7, 12, 7, 4, 2, 7],
    ]
    melody_bar = [
        [72, 0, 76, 79, 84, 0, 79, 76, 74, 0, 76, 79, 76, 0, 72, 0],
        [81, 0, 84, 83, 81, 0, 79, 76, 72, 0, 74, 76, 79, 0, 76, 0],
        [77, 0, 81, 84, 81, 0, 79, 77, 76, 0, 72, 74, 76, 0, 72, 0],
        [74, 0, 79, 83, 86, 0, 83, 79, 84, 0, 83, 79, 76, 0, 74, 0],
    ]

    # Render slightly past loop boundary to crossfade tail into head for click-free wrap
    tail_pad = int(SAMPLE_RATE * 0.04)
    buf = [0.0] * (total_samples + tail_pad)
    rng = random.Random(2026)

    lead_phase = 0.0
    bass_phase = 0.0
    arp_phase = 0.0

    for i in range(len(buf)):
        pos_in_loop = i % total_samples
        step_float = pos_in_loop / step_samples
        step_idx = int(step_float) % total_steps
        step_frac = step_float - int(step_float)
        step_t = step_frac * (60.0 / bpm * step_beats)

        bar = step_idx // 16
        step_in_bar = step_idx % 16

        # 1. Bass (every 8th note)
        bass_midi = chord_roots[bar] + (12 if (step_in_bar % 4 == 2) else 0)
        bass_hz = midi_to_hz(bass_midi)
        bass_phase += bass_hz / SAMPLE_RATE
        bass_env = math.exp(-((step_idx % 2) * (60.0 / bpm * step_beats) + step_t) * 7.5)
        bass = 0.32 * osc_triangle(bass_phase) * bass_env

        # 2. Arpeggio (16th notes)
        arp_seq = arp_offsets[bar]
        arp_midi = chord_roots[bar] + 12 + arp_seq[step_in_bar % len(arp_seq)]
        arp_hz = midi_to_hz(arp_midi)
        arp_phase += arp_hz / SAMPLE_RATE
        arp_env = math.exp(-step_t * 14.0)
        arp = 0.16 * osc_square(arp_phase, 0.25) * arp_env

        # 3. Lead melody (with legato hold across 0 rests)
        m_note = melody_bar[bar][step_in_bar]
        if m_note == 0:
            # Find previous active note within bar for gentle tail
            prev_note = 0
            for back in range(1, step_in_bar + 1):
                if melody_bar[bar][step_in_bar - back] != 0:
                    prev_note = melody_bar[bar][step_in_bar - back]
                    break
            lead_hz = midi_to_hz(prev_note) if prev_note else 0.0
            lead_env = 0.35 * math.exp(-step_t * 10.0) if prev_note else 0.0
        else:
            lead_hz = midi_to_hz(m_note)
            lead_env = 0.9 * math.exp(-step_t * 4.5)
        if lead_hz > 0:
            lead_phase += lead_hz / SAMPLE_RATE
            lead = 0.34 * osc_square(lead_phase, 0.5) * lead_env
        else:
            lead = 0.0

        # 4. Crisp 8-bit drums (Kick on 0,8; Snare on 4,12; Hat on odd 8ths)
        drum = 0.0
        beat_step = step_in_bar % 4
        if step_in_bar in (0, 8):
            k_hz = 135.0 * math.exp(-step_t * 26.0) + 42.0
            drum += 0.38 * math.sin(2 * math.pi * k_hz * step_t) * math.exp(-step_t * 18.0)
        elif step_in_bar in (4, 12):
            drum += 0.22 * rng.uniform(-1.0, 1.0) * math.exp(-step_t * 28.0)
        elif step_in_bar % 2 == 1:
            drum += 0.08 * rng.uniform(-1.0, 1.0) * math.exp(-step_t * 55.0)

        buf[i] = bass + arp + lead + drum

    # Mix tail pad cleanly into loop start for sample-accurate wrap
    out = buf[:total_samples]
    for j in range(tail_pad):
        fade_w = j / tail_pad
        out[j] = out[j] * fade_w + buf[total_samples + j] * (1.0 - fade_w)

    return normalize(out, peak_db=-2.0)


TRACKS = [
    {
        "id": "ui-click",
        "file": "01_ui_click.wav",
        "title": "UI Hover / Click",
        "titleZh": "UI 悬停 / 点击",
        "category": "ui",
        "duration": "0.07s",
        "loop": False,
        "gen": gen_ui_click,
    },
    {
        "id": "ui-confirm",
        "file": "02_ui_confirm.wav",
        "title": "UI Confirm Chime",
        "titleZh": "UI 确认提示音",
        "category": "ui",
        "duration": "0.20s",
        "loop": False,
        "gen": gen_ui_confirm,
    },
    {
        "id": "coin-pickup",
        "file": "03_coin_pickup.wav",
        "title": "Coin Pickup (8-Bit)",
        "titleZh": "8-Bit 金币拾取",
        "category": "gameplay",
        "duration": "0.34s",
        "loop": False,
        "gen": gen_coin_pickup,
    },
    {
        "id": "powerup",
        "file": "04_powerup_levelup.wav",
        "title": "Power-Up / Level Up",
        "titleZh": "升级 / 道具强化",
        "category": "gameplay",
        "duration": "0.55s",
        "loop": False,
        "gen": gen_powerup,
    },
    {
        "id": "jump-retro",
        "file": "05_jump_retro.wav",
        "title": "Retro Arcade Jump",
        "titleZh": "复古街机跳跃",
        "category": "gameplay",
        "duration": "0.22s",
        "loop": False,
        "gen": gen_jump,
    },
    {
        "id": "laser-pew",
        "file": "06_laser_pew.wav",
        "title": "Sci-Fi Laser Zap",
        "titleZh": "科幻激光发射",
        "category": "combat",
        "duration": "0.23s",
        "loop": False,
        "gen": gen_laser,
    },
    {
        "id": "hit-impact",
        "file": "07_hit_impact.wav",
        "title": "Retro Hit Impact",
        "titleZh": "打击命中反馈",
        "category": "combat",
        "duration": "0.20s",
        "loop": False,
        "gen": gen_hit_impact,
    },
    {
        "id": "explosion-8bit",
        "file": "08_explosion_8bit.wav",
        "title": "8-Bit Explosion",
        "titleZh": "8-Bit 像素爆炸",
        "category": "combat",
        "duration": "0.56s",
        "loop": False,
        "gen": gen_explosion,
    },
    {
        "id": "magic-sparkle",
        "file": "09_magic_sparkle.wav",
        "title": "Magic Heal Sparkle",
        "titleZh": "魔法治疗闪烁",
        "category": "gameplay",
        "duration": "0.53s",
        "loop": False,
        "gen": gen_magic_sparkle,
    },
    {
        "id": "hurt-error",
        "file": "10_hurt_error.wav",
        "title": "Error / Damage Buzz",
        "titleZh": "错误 / 受伤提示",
        "category": "gameplay",
        "duration": "0.30s",
        "loop": False,
        "gen": gen_hurt_error,
    },
    {
        "id": "loop-pixel-adventure",
        "file": "11_loop_pixel_adventure_120bpm.wav",
        "title": "Pixel Adventure (120 BPM Seamless Loop)",
        "titleZh": "像素冒险 BGM（120 BPM 无缝循环）",
        "category": "loop",
        "duration": "8.00s",
        "loop": True,
        "gen": gen_seamless_loop,
    },
]

LICENSE_TEXT = """Retro Game SFX & Music Loops — Free Sampler License
=====================================================
Pack: 10 Retro SFX + 1 Seamless Loop (44.1 kHz, 16-bit PCM WAV)
Origin: 100% Code-Synthesized (Python procedural synthesis — Zero AI, Zero SynthID watermarks)

YOU MAY:
- Use all included WAV files in unlimited personal and commercial projects (indie games, game jams, videos, apps, streams).
- Edit, layer, pitch-shift, or process the sounds inside your projects.
- Share this unmodified Free Sampler ZIP with attribution to ZapBits / DevToolBox.

YOU MAY NOT:
- Resell, repackage, or redistribute these audio files as standalone stock audio / sound packs.
- Claim authorship of the raw pack files.

UPGRADE TO THE FULL PACK (77 SFX + 10 Seamless Loops · WAV + MP3 · $7+):
https://zapbits.gumroad.com/l/czmitz?utm_source=free_sampler&utm_medium=license_txt

LIVE INTERACTIVE PREVIEW & DEVELOPER TOOLS:
https://zapbits.xyz/tools/sfx/?src=sampler_zip

JOIN THE ZAPBITS TELEGRAM CHANNEL (Free drops, updates & indie tools):
https://t.me/zapbits
"""

README_TEXT = """Retro Game SFX & Music Loops Vol. 1 — Free Sampler (10 SFX + 1 Loop)
====================================================================

Included Tracks (44.1 kHz · 16-bit PCM WAV · 100% Code-Synthesized):
  01_ui_click.wav                       UI Hover / Click (0.07s)
  02_ui_confirm.wav                     UI Confirm Chime (0.20s)
  03_coin_pickup.wav                    Coin Pickup 8-Bit (0.34s)
  04_powerup_levelup.wav                Power-Up / Level Up (0.55s)
  05_jump_retro.wav                     Retro Arcade Jump (0.22s)
  06_laser_pew.wav                      Sci-Fi Laser Zap (0.23s)
  07_hit_impact.wav                     Retro Hit Impact (0.20s)
  08_explosion_8bit.wav                 8-Bit Explosion (0.56s)
  09_magic_sparkle.wav                  Magic Heal Sparkle (0.53s)
  10_hurt_error.wav                     Error / Damage Buzz (0.30s)
  11_loop_pixel_adventure_120bpm.wav    Pixel Adventure 120 BPM Seamless Loop (8.00s)

Need all 77 SFX + 10 Seamless Music Loops (WAV + MP3)?
-> Get the full pack ($7+): https://zapbits.gumroad.com/l/czmitz?utm_source=free_sampler&utm_medium=readme

Test seamless loops & browse 266+ free offline developer tools:
-> Preview page: https://zapbits.xyz/tools/sfx/?src=sampler_zip
-> Telegram channel: https://t.me/zapbits
"""


def main() -> None:
    SFX_DIR.mkdir(parents=True, exist_ok=True)
    SAMPLES_DIR.mkdir(parents=True, exist_ok=True)

    manifest = []
    for item in TRACKS:
        samples = item["gen"]()
        out_path = SAMPLES_DIR / item["file"]
        write_wav(out_path, samples)
        size_kb = round(out_path.stat().st_size / 1024.0, 1)
        manifest.append(
            {
                "id": item["id"],
                "file": item["file"],
                "title": item["title"],
                "titleZh": item["titleZh"],
                "category": item["category"],
                "duration": item["duration"],
                "loop": item["loop"],
                "sizeKb": size_kb,
            }
        )

    (SAMPLES_DIR / "manifest.json").write_text(
        json.dumps({"tracks": manifest}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for item in TRACKS:
            wav_path = SAMPLES_DIR / item["file"]
            zf.write(wav_path, arcname=f"Retro_Game_SFX_Free_Sampler/{item['file']}")
        zf.writestr("Retro_Game_SFX_Free_Sampler/LICENSE.txt", LICENSE_TEXT)
        zf.writestr("Retro_Game_SFX_Free_Sampler/README.txt", README_TEXT)

    print(f"Generated {len(TRACKS)} WAV files in {SAMPLES_DIR}")
    print(f"Packaged {ZIP_PATH} ({ZIP_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
