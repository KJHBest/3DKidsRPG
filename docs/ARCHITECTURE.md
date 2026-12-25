# 말랑 슬라임 대모험 — 제작 규약

어린이용 로우폴리 3D 플랫포머 어드벤처. 빌드 과정 없음(ES 모듈 + importmap), 정적 호스팅. UI 문구는 모두 한국어(쉬운 반말).

이야기: 심술 먹구름 대왕이 무지개를 깨뜨려 별조각이 온 세상에 흩어졌다. 말랑 슬라임이 일곱 세상(과 언제나 열려 있는 놀이공원 `park`)을 돌며 별조각을 모은다. 여섯 번째 성곽에서 대왕과 겨루고, 일곱 번째 별나라에서 무지개를 되찾는다.

## 폴더와 담당
| 경로 | 역할 |
|---|---|
| `src/core/*` | 루프, 상태, 물리, 입력, 카메라, 저장, 후처리 |
| `src/gfx/*` | `lowpoly.js`(지오메트리 도구, `LP`), `materials.js`, `detail.js`(먼 것 간단히), `Sky.js`, `Particles.js` |
| `src/world/*` | `Level.js`(수명), `WorldBuilder.js`(제작 키트 `b`), `entities.js`(기믹) |
| `src/worlds/<id>.js` | 월드 하나 = 파일 하나. `_sandbox.js`가 모든 기믹 사용 예시 |
| `src/world/rides.js`, `toys.js` | 놀이기구·탈것 키트(`b.ride.*`), 상호작용·놀이 키트(`b.toy.*`) |
| `src/player/*` | 컨트롤러, 슬라임 모델, 꾸미기, 무대 |
| `src/ui/*`, `src/audio/*` | 화면, 소리 |

**자기 담당 파일만 수정한다.** 공용 파일(core/gfx/world)에 버그나 부족한 점이 있으면 고치지 말고 결과 보고에 `sharedIssues`로 적는다(우회책은 자기 파일 안에). 다른 월드 파일은 건드리지 않는다. git 명령(커밋/체크아웃/스태시)은 쓰지 않는다. 임시 파일은 지정된 스크래치 폴더에만 만든다.

## 좌표/수치
- Y가 위. 월드 진행 방향은 대체로 **-Z**. `yaw=0`이면 카메라가 -Z를 본다(+yaw는 왼쪽(-X)으로 회전). 단위 1 = 약 1m, 슬라임 지름 1.1.
- 달리기 8m/s. 1단 점프 높이 약 2.5m, 2단 합계 약 4.5m. 날개를 장착하면 활공(공중에서 점프 유지).
- **설계 한계(아이 기준 여유 포함)**: 1단 점프 턱 ≤1.6m·간격 ≤4m, 2단 점프 턱 ≤3.2m·간격 ≤7m. 필수 경로의 발판은 최소 2.5m 폭. 걸어 오를 경사 ≤40°. 막아야 하는 벽/절벽은 6m 이상(또는 `b.wall` 투명벽).
- 추락하면(`killY` 아래) 또는 액체에 맞지 않는 속성으로 빠지면 방울에 싸여 직전 안전 지점으로 돌아온다. 게임 오버는 없다.

## 속성 규칙
| 속성 | 여는 것 | 액체 |
|---|---|---|
| 불 fire | `iceWall` 녹임, `vines` 태움, `brazier` 점화(→`door`) | 용암 위를 떠다님, 물에는 빠짐 |
| 물 water | `fireWall` 끔, `sprout` 키워 발판(이후 콜라이더 상승) | 물 위를 떠다님, 용암에는 빠짐 |
| 얼음 ice | `geyser` 얼려 기둥 발판 | 물·용암 모두 유빙을 만들며 걸음 |

- 속성은 다른 속성 코인을 먹을 때까지 유지, 속성 코인은 2.5초 뒤 재생성되므로 막히지 않는다. **관문 앞에는 되돌아가지 않아도 되는 위치에 해당 속성 코인을 둔다**(가까이 1개는 필수).
- 관문은 몸으로 닿거나 속성탄(F/클릭) 2발로 열린다. 관문은 길목(좌우가 절벽/벽/허공)에 두고 `blockW`를 통로보다 넓게 준다. 돌아가는 구멍이 없어야 한다.

## 월드 모듈 형식
```js
export default {
  id, name, subtitle,            // subtitle: 입장 때 보일 한 줄
  spawn: { x, z, yaw },          // y 생략 = 지형 높이
  killY: -18,
  theme: {
    sky: { top, mid, bottom, stars?:0..1, aurora?:0..1, aurora1?, aurora2?, sunSize? },
    sun: { dir:[x,y,z], color, intensity(≈2.2~2.9), shadow?:0..1 }, hemi: { sky, ground, intensity(≈1~1.5) },
    fog: { color, glow, near, far, height?:[이 높이 아래로, 두께, 최대강도] }, rim?: { color, strength }, wind?,
    clouds: { count, color, bottom, yMin, yMax, rMin, rMax, size }, ambient: { count, colors, size, vel:[x,y,z], sway, twinkle?, glow? } | null,
    grade: { exposure, saturation, contrast, lift, gain, vignette, bloom, bloomThreshold },
  },
  build(b) { … },                // b = WorldBuilder. 소스의 주석을 먼저 읽을 것
  onStart?(game, level) { … },   // 선택: 입장 연출/이벤트
  route: [ … ],                  // 자동 주행 봇 경로 (src/core/testApi.js 의 route() 주석 참고). 처음부터 포털까지 필수 진행을 모두 포함
};
```
- 라이팅 결과는 톤매핑이 채도를 지켜 준다. 알베도는 중간 명도(HSL L 45~70%)로 잡고 순색(#00ff00 류)은 피한다. 그림자가 있는 면은 `hemi` 색으로 물든다 → 보색/차가운 색을 살짝 넣으면 깊이가 산다.
- `mat:'std'`로 `add/prop`하면 기본으로 충돌이 생긴다. 작은 풀·꽃·장식은 `{collide:false}`, 나무는 잎까지 충돌하면 답답하므로 `{collider: 줄기만}` 또는 `collide:false`+얇은 기둥을 권장. `foliage`는 바람에 흔들리고 충돌 없음.
- 같은 물건이 6개 이상이면 `b.scatter`(인스턴싱). 나머지는 `add/prop`이 청크 병합한다. 움직이는 장식은 `b.object(mesh, fn)`.
- 난수는 `LP.rng(seed)`만 쓴다(`Math.random` 금지: 레이아웃이 매번 같아야 한다).

## 레벨 디자인 기준 (v2: 아주 넓은 놀이터형 월드)
**가장 중요한 두 가지: 맵은 아주 넓게, 만질 수 있는 것은 아주 많게.** 외길 복도가 아니라 여기저기 돌아다니며 노는 땅이다.
- **넓이**: 걸어 다닐 수 있는 땅이 가로 300m × 세로 300m 이상(하늘 월드는 섬과 연결로 전체가 그 범위). 플레이 가능한 폭이 40m보다 좁은 복도가 60m 넘게 이어지지 않는다.
- **구조**: 가운데 광장(허브) + 이름 있는 구역 7~10개(`b.zone`). 구역마다 색·지형·랜드마크·놀이가 서로 다르다. 구역끼리는 길이 2개 이상으로 이어지고, 지름길(짚라인·열차·대포·워프)이 있다. 어디서든 다음 랜드마크가 1~2개 보인다.
- **큰 줄기**: 시작 → 무지개 문(포털)까지 이어지는 속성 관문 줄거리는 유지한다. 코인 줄과 넓은 길로 분명히 보이게. 관문 밖 구역은 순서 없이 자유롭게 논다. 관문은 "그 구역 입구"만 막으면 되고, 옆으로 새는 구멍만 없으면 된다.
- **상호작용**: 월드마다 60개 이상, 14종류 이상(`docs/RIDES.md`, `docs/TOYS.md`의 키트 + 그 월드만의 것 3종 이상). 달려서 3초(약 25m) 안에 항상 만질 것이 하나는 있다. 장식처럼 보이는 것도 건드리면 반응하게(흔들림·소리·코인).
- **놀이기구**: 월드마다 3개 이상(대표 대형 기구 1개 + 작은 것 2개 이상)과 직접 모는 탈것 1종 이상. 모양은 그 세계에 맞게 바꾼다(광산 수레 롤러코스터, 고래 등 바이킹, 나뭇잎 관람차 등). 대표 기구는 랜드마크로 멀리서도 보인다.
- **놀이**: 미니게임 3개 이상(고리 경주, 과녁, 두더지, 축구 등), 할 일(`b.quest`) 5~7개. 할 일은 구역 곳곳을 돌게 만든다. 아기 슬라임 찾기(5마리)는 모든 월드 공통.
- 별조각 **정확히 3개**, 코인 300~450개, 체크포인트 6~10개(길 위, 순간이동 지점을 겸함), 하트 3~6, 상자 5~8, NPC·표지판 8~14, 적 5~12.
- 시간: 줄거리만 따라가는 봇 90~200초, 아이가 다 놀면 15~30분.
- 코인은 "길 안내 문장"이다. 다음 갈 곳, 점프 궤적, 비밀 입구를 코인으로 말한다.
- 막힌 아이를 위해: 관문마다 시각적 단서와 힌트, 되돌아갈 수 없는 낙하 금지, 슬라임이 낄 만한 뾰족한 틈(좁은 V자) 금지.
- 카메라는 약 10m 뒤 위에서 본다. 길 위 5m 미만의 천장, 길 바로 옆의 큰 잎·아치로 화면을 가리지 않는다.
- 놀이기구 타는 중에는 다치지 않고, 점프로 언제든 내린다. 탈것·놀이기구로 관문을 건너뛸 수 없게 궤도와 `zone`을 정한다(건너뛰어도 되는 지름길은 이미 열린 뒤에만 작동).

### 넓은 월드 성능
- `def.cull: 숫자(m)`를 켜면 청크로 병합된 정적 지오메트리가 그 거리 밖에서 숨는다(안개 far보다 크게, 보통 170~220). 멀리서도 보여야 하는 랜드마크·원경은 `add/prop/terrain`에 `{far:true}`.
- `scatter`는 기본 130m(`def.cullProps`, 개별 `{far}`)에서, 키트 엔티티는 130m(`def.cullEntity`)에서 자동으로 숨고 계산도 쉰다. 직접 만든 엔티티를 `b.entity(e)`로 넣을 때는 `cull: true`, `g`(Group), `pos`(Vector3)를 주면 똑같이 숨는다(`cull`을 안 적으면 늘 움직인다). `far`(m)를 주면 그 거리까지 보인다. `off`는 컬링이 쓰는 이름이라 직접 쓰지 않고, `step`은 함수여야 한다(숫자·플래그 이름으로 쓰지 말 것). 제자리 장식은 `b.object(obj, fn, {cull:120})`.
- **멀어지면 저절로 간단해진다**(`gfx/detail.js`, `Level._cull`). 큰 덩어리부터 늘어놓고 화면에서 점만 해진 덩어리·물체는 그리지 않는다(`Q.speck`). 숨김 거리 앞에서는 점무늬로 옅어진다. 꼭짓점 순서에 기대는 물체는 `obj.userData.whole = true`로 뺀다. 저사양은 먼 땅을 성긴 격자로, 작은 꽃 무더기를 멀수록 적게 그린다.
- `{far:true}`는 96m 칸으로 묶인다. `level.cullable(obj, m)`에 `Infinity`를 주면 거리로는 숨지 않고 간단해지기만 한다.
- 어디에 서 있든 예산(드로우콜 260, 삼각형 350k)을 지킨다. 저사양(`--q=low`) 목표는 130, 150k. 월드 생성 시간은 헤드리스에서 3초 이하.
- `def.map: {x0,z0,x1,z1,top}`: 지도 화면에 찍을 범위(top보다 높은 것은 잘라 낸다). 실제 땅과 떠 있는 나무·구름 덮개가 지도를 가리지 않게 정한다.

### 구역 · 할 일 · 표시 (공용 API)
- `b.zone({id,name,x,z,r,icon?,color?})`: 처음 들어가면 이름이 뜨고 지도에 열린다.
- `b.quest({id,title,need,reward,icon?})` → `level.progress(id, n=1)`. 키트의 모든 놀이·기구는 `quest:'id'` 옵션을 받아 끝날 때 스스로 진행시킨다. 전부 끝내면 `save.world(id).perfect`와 월드 한정 꾸미기를 준다.
- **여럿을 모아 길·문·별을 여는 곳**은 나갔다 와도 이어지게 한다: 하나 해낼 때 `progress()`보다 먼저 `level.remember(key)`, 월드를 만들 때 `b.resumed(questId, keys)`가 주는 것들을 이미 해낸 상태로 둔다. 할 일이 없는 줄거리 관문은 `b.did(key)`를 쓰고 key를 `plot:`으로 시작한다(월드를 깨면 지워져 다음엔 새로 논다. 본보기: `sky/story.js`의 별등). 안 그러면 할 일은 '완료'인데 길은 닫혀 있다.
  이미 끝낸 할 일은 완료된 채 시작한다 → 진행을 막는 문은 할 일 완료가 아니라 `link`/`onDone`에 건다. 중간 숫자는 저장하지 않는다.
- `b.zone`에 `y, dy`를 주면 높이가 다른 층을 구별한다(기본 위아래 14m).
- `b.checkpoint({x,z, r?=9, dy?=4, yaw?, name?})`: 달려 지나가기만 해도 켜진다. 이름을 안 주면 그 구역 이름. 부활·순간이동 자리(`spot`)는 깃발이 아니라 **처음 안전하게 선 자리**라 최대 `r`만큼 떨어질 수 있다. 낭떠러지 옆이면 `r`을 줄인다.
- **길·광장·물가는 `b.terrain`의 `paint`로 칠한다**(`color`로 칠하면 가장자리가 톱니가 된다). 지형 삼각형을 경계에서 잘라 매끈하다: `paint: [{pts: PATH, w: 6, color: 0xf2dca8, edge: 0xd9b877, edgeW: 1, wob: 0.8}, {x, z, r: 14, color}, {d: (x,z)=>거리, color}]`. `wob`는 자연스러운 흔들림(m). 굽은 길은 `const PATH = LP.curve([[x,z],...])`로 부드럽게 만들어 칠하기·거리 계산·코인에 함께 쓴다. `color(x, y, z, slope, r)`는 풀밭·바위 같은 바탕에만 쓰고, 구역 사이 색은 여러 톤을 노이즈로 섞어 부드럽게 넘긴다.
- 그 밖에 월드에서 쓸 만한 것: `game.giveCoins(n)`, `game.busy`(연출·완료 화면 중), `game.playing`(하고 있는 미니게임), `game.after(초, fn)`, `player.toCheckpoint()`, `level.signal(id, game)`.
- 길잡이: 오래 헤매면 `def.route`를 따라 다음 갈 곳을 알려 준다. 그래서 `route`는 봇뿐 아니라 아이에게도 쓰인다. 지금 가리키는 자리는 `game.guideTarget`으로 읽는다(지도의 화살표).
- 엔티티에 `mark = {icon,label}`과 `pos`가 있으면 미니맵·지도에 표시된다. icon: ride, car, game, flag, goal, npc, baby, star, lock 등. `flag`·`star`는 진짜 체크포인트와 별조각만 센다(다른 물건에 빌려 쓰면 그림만 나온다). 큰 지도는 자리가 모자라면 덜 중요한 표시부터 숨기고 `＋`로 키우면 모두 보여 준다(`src/ui/mapLayout.js`). `def.map`은 떠 있는 섬까지 모든 구역을 담아야 한다.
- 탑승: `player.mount(m)` / `player.unmount(v)`, 운전: `player.drive(v)` / `player.dismount()` (`src/player/Player.js` 주석).
- UI 훅: `setQuests(list)`, `questProgress(q)`, `setRide({label,kind:'ride'|'vehicle',canExit}|null)`, `zone(z, first)`, `game({title,icon?,time?,score?,need?})`(미니게임 판. 끝: `game({result:'win'|'lose', msg})`, 그만둠: `game(null,'quit')`), `openWorldMap()`, `worldPerfect(def)`, `gotItem(key)`. 지도 데이터는 `game.getMap()`, 순간이동은 `game.warpTo(checkpoint)`.
- 효과음 이름(`game.audio.sfx`): 기존 41종 + zone, quest, tick, warp, ride_start, ride_end, whoosh, clack(레일), cannon, honk, engine, firework, bell, drum, note(`{n:0..14}` 음계), whistle, pop, squeak, rustle, crate, goal, baby, spin, splash_big, win, lose.

## 아트 디렉션 — "로우폴리지만 환상적인"
- 실루엣 먼저: 전경(크고 어두운 프레이밍 요소) / 중경(플레이 공간) / 원경(안개 너머 거대한 랜드마크·산맥·떠 있는 섬) 3겹을 항상 만든다. 플레이 구역 밖이 비어 보이거나 지형 끝 단면이 보이면 실패.
- 색: 월드마다 지배색 1 + 보조색 1 + 포인트색 1. 길은 주변보다 밝게. 상호작용 물체는 채도를 높게.
- 크기 변주: 같은 나무 반복 금지. 초대형 소품(집채만 한 버섯, 하늘까지 닿는 나무)으로 동화 같은 스케일감.
- 빛나는 것(`glow`)은 화면의 5% 이내로 아껴서 시선을 모은다.
- 움직임: 풍차, 깃발, 물고기, 나비, 떠 있는 돌 등 월드마다 최소 5종의 살아있는 움직임.
- 예산: 어느 시점이든 드로우콜 ≤ 260, 삼각형 ≤ 350k (tools/shot.mjs가 출력, 그림자 패스 포함).

## 검증 도구
- `node tools/shot.mjs <world> <출력접두어> '<JSON 배열>'` : 스크린샷(JPG). `at`(플레이어 순간이동)+`yaw/pitch/dist`, 또는 `cam/look`(자유 카메라). 반드시 플레이어 시점과 조감 모두 확인. 같이 돌리는 사람이 많으므로 한 번에 여러 장을 한 배열로.
- `node tools/route.mjs <world>` : 봇이 실제 물리로 시작→포털까지 주행. `PASS`가 나와야 한다. 봇은 막히면 알아서 2단 점프한다. 기구는 `mount: true`, 탈것은 `drive: true`(자세히는 RIDES.md 6).
- `node tools/audit.mjs <world>` : 넓이·종류·할 일·코인 수, 할 일마다 진행시켜 줄 것이 충분한지, 코인마다 실제로 주워지는지(`tools/reach.mjs`), 만질 것이 없는 빈자리, 여러 자리의 드로우콜·삼각형을 기준과 견준다.
- 진짜 화면(제목·지도·축하·미니게임 결과)은 `?test` 없이 열어 본다. `?test`에서는 커튼과 축하 화면을 건너뛴다.

## 옛 브라우저 (사파리 15.4~16.3, 아이패드 에어 2 등)

- `index.html`이 `importmap`을 모르는 브라우저에서만 `src/compat/old.js`를 부른다. 새 브라우저는 관련 파일을 하나도 받지 않는다.
- `old.js`가 하는 일: `<html class="old">`, 없는 기능 채우기(`roundRect` 등), `three`를 옛 문법 판(`vendor/three.old.min.js`)으로 바꾸기, es-module-shims로 게임 부르기.
- `old`이면 품질은 `low`로 시작하고, 버거우면 `mini`까지 내려간다(`src/core/Renderer.js`).
- three.js를 올리면 옛 문법 판도 다시 만든다: `npx esbuild vendor/three.module.min.js --minify --target=safari15 --legal-comments=inline --outfile=vendor/three.old.min.js`
- 사파리 16 이후에 생긴 문법(클래스 `static {}`, 정규식 뒤돌아보기)과 기능은 `src/`에 쓰지 않는다. 꼭 써야 하면 `old.js`에서 채운다.

## 웹앱 (설치와 인터넷 없이 놀기)

- `src/ui/Install.js`: 설치 버튼과 기기별 안내. `src/core/Offline.js`: 앱으로 열었을 때만 켜진다. 브라우저 탭에서는 서비스 워커도 등록하지 않는다.
- `src/core/saver.js`(Worker)가 `files.json`에 적힌 파일을 모두 `mallang-<이름표>` 상자(Cache)에 담는다. 바뀐 파일만 새로 받고, 이름표(git sha1)가 다르면 담지 않는다.
- `sw.js`: 화면을 열 때 인터넷이 되면 늘 새것, 안 되거나 4초보다 느리면 담아 둔 상자. 담아 둔 화면은 `<base href="~<이름표>/">`로 열려 그 상자의 파일만 쓴다. 그래서 새 버전과 옛 버전이 섞이지 않는다.
- 경로는 `document.baseURI` 기준으로 쓴다. 주소창 기준이 필요한 곳은 `Offline.js`의 `ROOT`뿐이다.
- `index.html`의 `<meta name="version">`과 `files.json`은 `node tools/preload.mjs`가 만든다. `node tools/preload.mjs --check`로 확인.
