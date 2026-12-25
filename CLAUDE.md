# 말랑 슬라임 대모험

빌드 없는 Three.js 로우폴리 3D 어린이 게임. 정적 파일을 그대로 GitHub Pages로 올린다. 주인공은 말랑 슬라임, 월드 8개(초원마을, 놀이공원, 사막, 설원, 아마존, 화산섬, 달빛 성곽, 별나라).

- 배포 주소: https://kjhbest.github.io/3DKidsRPG/ 배포 브랜치: `claude/happy-meitner-4id177`(루트). 푸시하면 몇 분 뒤 반영된다.
- 실행: `node tools/serve.mjs`. 조작과 도구는 `README.md`, 제작 규약은 `docs/ARCHITECTURE.md`, `docs/RIDES.md`, `docs/TOYS.md`.
- **지금 상태와 남은 일은 `docs/HANDOFF.md`에 있다. 먼저 읽을 것.**

## 지킬 것

- 화면 글, 주석, 커밋 메시지는 한국어로 쉽고 짧게. 아이가 읽는 글은 다정한 반말.
- 외부 주소에서 아무것도 불러오지 않는다. 라이브러리는 `vendor/`, 경로는 모두 상대 경로.
- 예산: 드로우콜 260, 삼각형 35만, 월드 생성 3초. 아마존과 별나라는 거의 찼다.
- **배포되는 파일(`index.html`, `manifest.webmanifest`, `src/`, `assets/`, `vendor/`)을 조금이라도 고쳤으면 커밋 직전에 `node tools/preload.mjs`.** 빼먹으면 설치한 앱이 새 버전을 기기에 담지 못한다.
- 월드를 고쳤으면 `node tools/route.mjs <world>`(봇 완주)와 `node tools/audit.mjs <world>`(부족 0)를 돌린다. Playwright가 필요하다.
- 대사를 고치거나 더했으면 `node tools/voice/lines.mjs`를 돌리고 그 줄의 음성을 만든다(`tools/voice/README.md`).
- 저장 형식(`mallang-slime-v1`)을 깨지 않는다. 새 칸은 `src/core/Save.js`에서 기본값을 채운다.
