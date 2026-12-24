# 대사 음성 만들기 (한국어, Qwen3-TTS)

게임은 `assets/voice/<key>.mp3`가 있는 대사만 소리 내어 읽는다. 없으면 글만 나온다. `key`는 "말하는 이 + 글"로 정해지므로 글을 고치면 그 줄만 다시 만들면 된다.

| 파일 | 하는 일 |
|---|---|
| `cast.json` | 목소리 12가지의 설명과 배역표(98명). 소리 내어 읽을 글을 바꾸고 싶으면 `say` |
| `lines.mjs` | 게임에서 대사를 모두 모아 `lines.json`을 만든다(Playwright 필요). 대사나 배역을 고쳤을 때만 |
| `lines.json` | 만들 대사 목록(329줄). 저장소에 들어 있으니 바로 쓰면 된다 |
| `make_voices.py` | Qwen3-TTS로 읽혀 mp3와 `assets/voice/index.json`을 만든다 |

## 순서

1. 준비: Qwen3-TTS가 깔린 파이썬 환경(`pip install -U qwen-tts soundfile`)과 `ffmpeg`.
2. 먼저 들어 보기: `python tools/voice/make_voices.py --sample` → `assets/voice/`에 목소리마다 한 줄씩.
3. 남자 배역은 `man`의 기준 음성(`refs/man.wav`)을 같이 쓴다. `cast.json`의 `same`이 빌려 올 목소리, `shift`가 바꿀 높낮이(반음)다. 둘을 지우면 `design`대로 따로 만든다.
4. 마음에 안 드는 목소리: `cast.json`의 `design`을 고치고 `--sample --redo boy --redo-refs`.
5. 전부 만들기: `python tools/voice/make_voices.py`. 이미 있는 것은 건너뛰므로 중간에 꺼도 된다. 다 되면 약 18분 길이, 7MB 안팎.
6. 확인: `node tools/serve.mjs`로 게임을 열어 친구들에게 말을 걸어 본다. 끝에 "길이가 이상하니 들어 볼 것"으로 나온 줄은 직접 듣고 `--redo <key>`.
7. `assets/voice/`와 `tools/voice/refs/`를 커밋하고 푸시한다.

## 가진 모델이 다를 때

- 기본(`--mode design`)은 `VoiceDesign`과 `Base` 두 모델을 쓴다. 폴더에 받아 두었으면 `--design-model 경로 --base-model 경로`.
- `CustomVoice` 하나만 있으면 `--mode custom --custom-model 경로`. `cast.json`의 `speaker`와 `pitch`를 쓴다.
- 직접 녹음한 목소리를 쓰려면 `cast.json`의 `ref` 문장을 읽어 `tools/voice/refs/<목소리>.wav`로 두고 `--mode clone`(`Base`만 필요). 남의 목소리는 허락 없이 쓰지 않는다.
- ComfyUI, MLX, 웹 서버처럼 `qwen-tts` 파이썬 꾸러미가 아닌 방식이면 `make_voices.py`의 `Qwen` 클래스, `make_refs()`, `speak()`만 그 방식에 맞게 바꾼다. 나머지(이어 하기, 자르기, 크기 맞추기, 목록)는 그대로 쓴다.

허브에 접속하지 않고(`HF_HUB_OFFLINE=1`) 쓸 때는 모델 이름으로 열리지 않으니 받아 둔 `snapshots/<해시>` 폴더의 경로를 준다. `refs/man.wav`는 새로 뽑으면 다른 목소리가 되므로 지우지 않는다.
