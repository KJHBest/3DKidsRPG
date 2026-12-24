#!/usr/bin/env python3
"""대사 음성 만들기. 내 컴퓨터의 Qwen3-TTS로 tools/voice/lines.json 을 읽어 assets/voice/*.mp3 를 만든다.

  python tools/voice/make_voices.py --sample          목소리마다 한 줄씩만 (먼저 들어 보기)
  python tools/voice/make_voices.py                   아직 없는 것 모두 (중간에 꺼도 이어서 한다)
  python tools/voice/make_voices.py --redo king boy   마음에 안 드는 목소리나 줄(key)을 다시
  python tools/voice/make_voices.py --index           목록(index.json)만 다시 쓰기

방식(--mode)
  design (기본)  VoiceDesign 모델로 배역 목소리를 만들고 Base 모델이 그 목소리로 읽는다. 배역이 가장 뚜렷하다.
  clone          tools/voice/refs/<목소리>.wav 가 이미 다 있을 때. Base 모델만 쓴다.
  custom         CustomVoice 모델의 정해진 목소리 9가지에 높낮이를 더해 쓴다. 모델 하나면 된다.
모델이 내 컴퓨터 폴더에 있으면 --design-model, --base-model, --custom-model 에 그 경로를 준다.
"""
import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "assets" / "voice"
REFS = HERE / "refs"
HUB = "Qwen/Qwen3-TTS-12Hz-1.7B-"
LANG = "Korean"


def options():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--mode", choices=["design", "clone", "custom"], default="design")
    p.add_argument("--design-model", default=HUB + "VoiceDesign")
    p.add_argument("--base-model", default=HUB + "Base")
    p.add_argument("--custom-model", default=HUB + "CustomVoice")
    p.add_argument("--device", help="cuda:0, mps, cpu (기본: 알아서)")
    p.add_argument("--dtype", choices=["bfloat16", "float16", "float32"], help="기본: GPU는 bfloat16, 나머지는 float32")
    p.add_argument("--attn", help="예: flash_attention_2, sdpa")
    p.add_argument("--batch", type=int, default=4, help="한 번에 만들 줄 수. 메모리가 모자라면 1")
    p.add_argument("--sample", action="store_true", help="목소리마다 한 줄씩만")
    p.add_argument("--redo", nargs="*", default=[], help="다시 만들 목소리 이름이나 key")
    p.add_argument("--redo-refs", action="store_true", help="--redo 한 목소리의 기준 음성도 새로 만든다")
    p.add_argument("--index", action="store_true", help="index.json 만 다시 쓴다")
    return p.parse_args()


class Qwen:
    """모델 하나. 다른 모델을 열기 전에 close() 로 메모리를 비운다."""

    def __init__(self, name, o):
        import torch
        from qwen_tts import Qwen3TTSModel

        self.torch = torch
        device = o.device or ("cuda:0" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu")
        dtype = o.dtype or ("bfloat16" if device.startswith("cuda") else "float32")
        extra = {"attn_implementation": o.attn} if o.attn else {}
        print(f"모델 여는 중: {name} ({device}, {dtype})", flush=True)
        self.m = Qwen3TTSModel.from_pretrained(name, device_map=device, dtype=getattr(torch, dtype), **extra)

    def seed(self, n):
        self.torch.manual_seed(n)

    def close(self):
        import gc

        self.m = None
        gc.collect()
        if self.torch.cuda.is_available():
            self.torch.cuda.empty_cache()


def write_index(lines):
    keys = [l["key"] for l in lines if (OUT / f"{l['key']}.mp3").exists()]
    (OUT / "index.json").write_text(json.dumps({"keys": sorted(keys)}) + "\n", encoding="utf-8")
    return len(keys)


def trim(wav, sr):
    """앞뒤의 빈 소리를 잘라 낸다(앞 0.04초, 뒤 0.1초는 남긴다)"""
    import numpy as np

    wav = np.asarray(wav, dtype="float32").reshape(-1)
    loud = np.flatnonzero(np.abs(wav) > 0.006)
    if not len(loud):
        return wav
    return wav[max(0, loud[0] - int(sr * 0.04)) : loud[-1] + int(sr * 0.1)]


def save_mp3(wav, sr, path, semitones):
    """높낮이와 크기를 맞춰 mp3로"""
    import soundfile as sf

    chain = []
    if semitones:
        k = 2 ** (semitones / 12)
        chain += [f"asetrate={round(sr * k)}", f"aresample={sr}", f"atempo={1 / k:.5f}"]
    chain += ["loudnorm=I=-17:TP=-1.5:LRA=11", "aresample=24000"]
    with tempfile.TemporaryDirectory() as d:
        src, dst = Path(d) / "a.wav", Path(d) / "a.mp3"
        sf.write(src, trim(wav, sr), sr)
        cmd = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src, "-af", ",".join(chain), "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k", dst]
        subprocess.run(cmd, check=True, timeout=120)
        shutil.move(dst, path)


def odd(line, wav, sr):
    """글 길이에 비해 너무 짧거나 길면 잘못 읽은 것으로 본다(더듬거나 말이 끊긴 경우)"""
    letters = sum(c.isalnum() for c in line["say"])
    sec = len(wav) / sr
    return sec < 0.25 + letters * 0.06 or sec > 2.5 + letters * 0.42


def base_of(voices, v):
    """기준 음성을 빌려 쓰는 목소리면 그 주인(cast.json 의 same)"""
    return voices[v].get("same", v)


def make_refs(o, voices, need):
    """배역마다 기준 음성 하나. 이 파일을 내가 녹음한 것으로 바꿔도 된다(cast.json 의 ref 문장을 읽을 것)"""
    import soundfile as sf

    REFS.mkdir(exist_ok=True)
    need = dict.fromkeys(base_of(voices, v) for v in need)
    todo = [v for v in need if not (REFS / f"{v}.wav").exists() or (o.redo_refs and v in o.redo)]
    if not todo:
        return
    if o.mode == "clone":
        sys.exit(f"기준 음성이 없다: {', '.join(todo)} (tools/voice/refs/<목소리>.wav)")
    model = Qwen(o.design_model, o)
    for v in todo:
        wavs, sr = model.m.generate_voice_design(text=voices[v]["ref"], language=LANG, instruct=voices[v]["design"])
        sf.write(REFS / f"{v}.wav", wavs[0], sr)
        print("기준 음성:", v, flush=True)
    model.close()


def main():
    o = options()
    lines = json.loads((HERE / "lines.json").read_text(encoding="utf-8"))
    voices = json.loads((HERE / "cast.json").read_text(encoding="utf-8"))["voices"]
    OUT.mkdir(parents=True, exist_ok=True)
    if o.index:
        print("음성", write_index(lines), "/", len(lines))
        return
    unknown = set(o.redo) - set(voices) - {l["key"] for l in lines}
    if unknown:
        sys.exit(f"모르는 목소리나 key: {', '.join(sorted(unknown))}")
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg 가 필요하다 (mac: brew install ffmpeg, windows: winget install ffmpeg)")

    again = [l for l in lines if l["voice"] in o.redo or l["key"] in o.redo]
    todo = again if o.redo else [l for l in lines if not (OUT / f"{l['key']}.mp3").exists()]
    if o.sample:
        # 너무 짧지 않은 줄로 하나씩
        todo = [max((l for l in lines if l["voice"] == v), key=lambda l: min(len(l["say"]), 30)) for v in voices]
        todo = [l for l in todo if not o.redo or l["voice"] in o.redo]
    if not todo:
        print("모두 있음:", write_index(lines))
        return

    order = list(dict.fromkeys(l["voice"] for l in todo))
    if o.mode != "custom":
        make_refs(o, voices, order)
    model = Qwen(o.custom_model if o.mode == "custom" else o.base_model, o)

    def speak(voice, group, prompt):
        text = [l["say"] for l in group]
        if o.mode == "custom":
            v = voices[voice]
            n = len(text)
            return model.m.generate_custom_voice(text=text, language=[LANG] * n, speaker=[v["speaker"]] * n, instruct=[v["instruct"]] * n)
        return model.m.generate_voice_clone(text=text, language=[LANG] * len(text), voice_clone_prompt=prompt)

    done, doubtful = 0, []
    for voice in order:
        group = [l for l in todo if l["voice"] == voice]
        prompt = None
        if o.mode != "custom":
            base = base_of(voices, voice)
            prompt = model.m.create_voice_clone_prompt(ref_audio=str(REFS / f"{base}.wav"), ref_text=voices[base]["ref"])
        for i in range(0, len(group), o.batch):
            left = group[i : i + o.batch]
            for attempt in range(3):
                if attempt or o.redo:
                    model.seed(1000 * attempt + i + done + 7)
                wavs, sr = speak(voice, left, prompt)
                bad = []
                for line, wav in zip(left, wavs):
                    if odd(line, wav, sr) and attempt < 2:
                        bad.append(line)
                        continue
                    if odd(line, wav, sr):
                        doubtful.append(line)
                    save_mp3(wav, sr, OUT / f"{line['key']}.mp3", line["pitch"] if o.mode == "custom" else line["tune"] + voices[voice].get("shift", 0))
                    done += 1
                    print(f"[{done}/{len(todo)}] {line['who']}({voice}) {line['key']}: {line['say']}", flush=True)
                left = bad
                if not left:
                    break
            write_index(lines)
    print("음성", write_index(lines), "/", len(lines))
    if doubtful:
        print("길이가 이상하니 들어 볼 것:")
        for l in doubtful:
            print("  ", l["key"], l["who"], l["say"])


if __name__ == "__main__":
    main()
