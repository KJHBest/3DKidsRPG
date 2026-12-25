# 말랑 슬라임 대모험

말랑말랑한 슬라임이 되어 별조각을 모으는 어린이용 로우폴리 3D 놀이터 게임. 빌드 과정 없이 브라우저에서 바로 돈다(Three.js, WebGL 2). 아이패드 에어 2처럼 오래된 기기도 iPadOS 15.4 이상이면 가벼운 화면으로 열린다.

## 실행

파일을 두 번 눌러 열면 동작하지 않는다. 작은 서버로 연다(Node.js 18 이상, 설치할 것 없음).

```sh
npm start        # http://localhost:8080
```

아무 정적 호스팅에 폴더째 올려도 된다. 모든 주소가 상대 경로라서 GitHub Pages의 `https://사용자.github.io/저장소이름/` 같은 하위 경로에서도 그대로 돈다(`.nojekyll` 포함). 주소 뒤에 `?q=low`, `?q=medium`, `?q=high`를 붙이면 화질을 정한다.

## 조작

| | 키보드·마우스 | 터치 | 게임패드 |
|---|---|---|---|
| 움직이기 | WASD, 방향키 | 왼쪽 화면 | 왼쪽 스틱 |
| 둘러보기 | 드래그, Q·E | 오른쪽 화면 | 오른쪽 스틱 |
| 점프(두 번까지), 기구에서 내리기 | Space | 점프, 내리기 버튼 | A |
| 콩! 박치기, 속성탄 | F, 클릭 | 공격 버튼 | X |
| 탈것에서 내리기, 미니게임 그만두기 | R | 내리기 버튼 | B |
| 큰 지도 | M | 작은 지도 | 보기 |
| 잠깐 멈춤 | Esc | 멈춤 버튼 | 메뉴 |

## 만들기

- `docs/ARCHITECTURE.md` 제작 규약, `docs/RIDES.md` 놀이기구, `docs/TOYS.md` 소품·미니게임
- `src/worlds/_tour.js` 작은 본보기 월드. `_rides.js`, `_toys.js`는 모든 부품 전시장
- `node tools/audit.mjs <world>` 월드 점검표(빈 곳, 성능, 모든 할 일을 끝낼 수 있는지, 모든 코인에 닿는지)
- 배포되는 파일을 조금이라도 고쳤으면 커밋 직전에 `node tools/preload.mjs`(미리 받을 목록, 앱에 담을 목록, 버전을 새로 쓴다)
- 앱으로 설치: 타이틀의 '앱으로 설치'. 설치한 앱은 게임 전체(약 12MB)를 기기에 담아 인터넷 없이도 열린다
- 대사 음성(한국어)은 `tools/voice/README.md`
- `npm test` 봇이 모든 월드를 처음부터 무지개 문까지 달린다(Playwright 필요)

## 오픈소스 고지

| | 쓰는 곳 | 라이선스 |
|---|---|---|
| [three.js](https://threejs.org) © three.js authors | `vendor/three.module.min.js`, `vendor/three-addons.min.js` | MIT · `vendor/LICENSE-three.txt` |
| [es-module-shims](https://github.com/guybedford/es-module-shims) © Guy Bedford (옛 브라우저에서만 불러온다) | `vendor/es-module-shims.min.js` | MIT · `vendor/LICENSE-es-module-shims.txt` |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) © 2018 Garrett Johnson | `vendor/three-mesh-bvh.min.js` | MIT · `vendor/LICENSE-three-mesh-bvh.txt` |
| 주아체(Jua) © 2018 The Jua Project Authors | `assets/fonts/jua.woff2` | SIL Open Font License 1.1 · `assets/fonts/OFL-Jua.txt` |

그 밖의 모델·그림·음악·효과음은 모두 코드로 만든다. 대사 음성을 만들 때는 [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS)(Apache-2.0)를 쓴다.
