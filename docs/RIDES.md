# 놀이기구·탈것 키트 (`b.ride.*`)

`build(b)` 안에서 한 줄로 세운다. 탑승·카메라·소리·효과·안전한 하차·보상은 키트가 맡는다. 모든 기구를 세워 둔 예시가 `src/worlds/_rides.js`에 있다(`node tools/shot.mjs _rides ...`로 볼 수 있다).

```js
b.ride.carousel({ x: -20, z: 12, ry: Math.PI / 2, animals: ['horse', 'swan'], quest: 'spin' });
b.ride.vehicle({ kind: 'carrot', x: 4, z: 10 });
```

## 1. 모두 같은 규칙

- **다가가면 탄다**(노란 점선 고리 + 통통 튀는 화살표). **점프 = 내리기.** 끝나면 안전한 바닥에 내려 준다.
- 내린 뒤 1.5초 + 고리 밖으로 한 번 나가야 다시 탄다. 중간에 뛰어내린 곳이 낭떠러지·물이면 방울이 탄 곳으로 데려다준다.
- 처음 끝까지 타면 코인과 `도장 꾹!` 알림. `quest`는 **처음 끝까지 탔을 때 한 번만** 진행된다.
- `ry`는 정면 방향. **타는 곳은 정면(+Z)** 이고 `ry: Math.PI / 2`면 +X를 본다. 바이킹만 타는 곳이 오른쪽(+X)이다. 큰길 쪽으로 돌려 세울 것.
- `y`를 빼면 `b.heightAt(x, z)`. 평평한 땅에 세운다(기울어진 땅이면 한쪽이 뜬다). 소품·다리 위라면 `y`를 직접 준다.
- 속도와 시간은 정해져 있어 프레임이 느려도 결과가 같다. 월드는 `Math.random`을 쓰지 말 것.

### 공통 옵션

| 옵션 | 뜻 |
|---|---|
| `id` | `level.rides[id]`로 찾는 이름. 없으면 `label`. **같은 기구를 둘 이상 놓으면 반드시 다르게** |
| `label` | 화면과 지도에 나오는 이름 |
| `x, z, y, ry` | 자리와 방향 |
| `quest` / `questEach: true` | 끝까지 타면 `b.quest` 진행 / 탈 때마다 진행 |
| `bonus` | 첫 완주 코인 수 |
| `exit: [x, z]` 또는 `[x, y, z]` | 내리는 곳(기본: 고리 옆) |
| `cam: { dist, pitch, yaw, rate }` | 타는 동안 카메라. `yaw`는 바라보는 방향(고정) |
| `when: (game) => bool`, `lockedHint` | 조건이 맞아야 탄다 / 못 탈 때 하는 말 |
| `locked: true` | `level.rides[id].signal(game)`이 불릴 때까지 잠금 |
| `onBoard(game, ride)`, `onFinish(game, ride)` | 탈 때 / 끝까지 탔을 때 |
| `boardR` | 타는 거리 |
| `mark: false`, `icon` | 지도 표시 끄기 / 그림(`ride`) |
| `landmark: true` 또는 `false` | 안개 끝까지 보이게 / 멀면 숨기기 (큰 기구는 기본 true) |
| `tip` | 처음 탔을 때 한마디. `null`이면 없음 |

상태: `ride.riding`, `ride.rides`(탄 횟수), `ride.finished`(끝까지 탄 횟수), `ride.duration`(걸리는 초), `ride.entry()`(걸어서 타러 올 때 먼저 갈 자리).

색은 숫자(`0xff8fb4`), 모양 옵션(geo)은 `LP`로 만든 **정점 색이 있는** 지오메트리.

## 2. 한눈에 (기본 크기)

| 이름 | 무엇 | 차지하는 땅(m) | 높이 | 시간 |
|---|---|---|---|---|
| `carousel` | 회전목마 | 지름 13 (+고리 2) | 9 | 30초 |
| `teacups` | 찻잔 | 지름 15 (+고리 2) | 3 | 23초 |
| `ferrisWheel` | 대관람차 | 가로 24 × 앞뒤 12 | 26 | 39초 |
| `swingRide` | 회전 그네 | 지름 12, **돌 때 지름 19** | 12 | 25초 |
| `pirateShip` | 바이킹 | 가로 12 × 앞뒤 12, **흔들릴 때 앞뒤 20** | 10 | 22초 |
| `dropTower` | 자이로드롭 | 지름 10 | 34 | 14초 |
| `swing` | 그네 | 5 × 4, **앞뒤로 5m씩 비울 것** | 5 | 30초 |
| `seesaw` | 날려 주는 시소 | 3 × 9 | 4 | 3초 |
| `cannon` | 대포 | 지름 7 + 착지 과녁 지름 6 | 3 | 6초 |
| `balloon` | 열기구 | 지름 7 | 13 | 22초 |
| `bumperArena` | 범퍼카 | 지름 24 | 3 | 계속 |
| `coaster` `rail` `slide` | 길을 따라 달림 | 직접 그린 길 ± 3 | | 길이만큼 |

드로우콜은 기구마다 2~8. 가장 무거운 것은 긴 코스터(200m, 약 3만 삼각형)와 회전목마(약 2만).

## 3. 레일

길은 `[x, y, z, 옵션]` 점들을 부드럽게 잇는다. **월드 좌표**이며, `x, z, ry`를 주면 그 자리를 원점으로 한 로컬 좌표가 된다. `y: null`이면 땅에서 알맞은 높이.

### `coaster` 롤러코스터·광산 수레·통나무 물길

```js
b.ride.coaster({
  id: 'star', label: '별똥별 열차', side: 'left', coins: 24,
  path: [
    [62, null, 128], [62, null, 100],        // 첫 두 점: 곧고 평평하게 12m 이상 (승강장)
    [62, 3, 84], [64, 15, 56], [72, 20, 42], // 오르막은 저절로 끌어올린다
    [88, 19, 38], [98, 8, 52],
    [98, 2.4, 72, { loop: 6.2, shift: 4 }],  // 한 바퀴 고리: 반지름 6.2, 옆으로 4m 비켜 나온다
    [102, 4, 96], [104, 7, 136], [82, 3.5, 137], [68, 1.6, 137],
  ],
});
```

| 옵션 | 기본 | 뜻 |
|---|---|---|
| `car` | `classic` | `classic mine log sled dragon caterpillar duck` |
| `cars` | 4 | 칸 수 (`log`는 1 추천) |
| `track.style` | 차에 맞춤 | `steel wood flume ice rainbow` |
| `track.{rail, spine, tie, post}` | | 색 |
| `closed` | true | false면 편도. 끝에서 내려 주고 차는 출발역으로 돌아온다 |
| `side` | `right` | 승강장 쪽. 진행 방향 기준 `left` 또는 `right` |
| `coins` | 0 | 레일 위 코인 |
| `vMin, vMax` | 7, 25 | 느려도 이만큼 / 빨라도 이만큼. 어린 느낌이면 `vMax: 14` |
| `gravity, lift, laps` | 15, 7, 1 | 중력 / 오르막 속도 / 바퀴 수 |
| `end: [x, y, z]` | | 편도에서 내릴 자리 |
| `station: false`, `stationColors: { deck, trim, side, ramp }` | | 승강장 없애기 / 색 |
| `pillarOk: (x, z) => bool`, `pillarEvery` | | 기둥 세워도 되는 자리(길 위는 false) / 간격 9m |
| `autoBank` | 0.7 | 굽이에서 눕는 정도. 점마다 `{ bank: 도 }`로 직접 지정 가능 |

주의: 굽이는 반지름 8m 이상, 고리 앞 점과 고리 점은 같은 방향으로 15m 이상 떨어뜨리고 고리 점 `y`는 바닥 가까이. 다른 레일과는 위아래 5m 이상 띄운다.

### `rail` 짚라인·케이블카·꼬마 기차·하늘 고래

```js
b.ride.rail({ id: 'zip', label: '짚라인', car: 'zip', mode: 'oneway', path: [[-102, null, -74], [-62, null, -40]], coins: 8 });
b.ride.rail({ id: 'lift', label: '케이블카', car: 'gondola', path: [[-128, null, -40, { stop: '아랫마을' }], [-120, 14, -60], [-112, null, -84, { stop: '언덕 위' }]] });
b.ride.rail({ id: 'train', label: '꼬마 기차', car: 'train', mode: 'loop', run: true, speed: 8,
  path: [[-8, null, 134, { stop: '입구역' }], [-40, null, 134], [-52, null, 98, { stop: '관람차역' }], [-10, null, 60]] });
```

| 옵션 | 기본 | 뜻 |
|---|---|---|
| `car` | `zip` | `zip gondola`(줄) `train mine`(기찻길) `whale carpet cloud duck`(하늘) |
| `mode` | `pingpong` | 왕복. `oneway` 편도(차는 돌아온다), `loop` 한 바퀴 |
| 점의 `{ stop: '이름', side: 'left', pad: [x, y, z] }` | | 정류장. `pad`는 타는 자리를 직접 정할 때 |
| `speed, dwell` | 12, 1.8 | 속도 / 정류장에서 쉬는 초 |
| `run: true` | | 손님이 없어도 돈다 |
| `cars, coins, laps` | 3, 0, 1 | 기차 칸 / 코인 / 순환 횟수 |
| `line` | 차에 맞춤 | `rope rail none` |
| `deck: false` | | 공중·물 위 정류장 밑에 저절로 서는 원두막 발판 끄기 |

다른 정류장에 있는 차는 고리에 서면 0.6초 뒤에 불려 온다. `train`은 땅을 따라간다(가파른 비탈은 피할 것).

### `slide` 미끄럼틀

```js
b.ride.slide({ id: 'water', lift: [118, -20], coins: 15, path: [[130, 17, -30], [130, 16, -16], [108, 11, 2], [104, 6, -20], [98, 0.5, 14], [88, 0.4, 16]] });
```

`style`: `water plain rainbow ice` · `color, trim, post` 색 · **`lift: [x, z]`**: 아래 고리에서 방울을 타고 꼭대기로 올라가 바로 미끄러진다. 없으면 꼭대기 발판까지 걸어가야 한다(언덕 위에 놓을 때) · `coins`(좌우로 흩어짐, 기울여서 줍는다) · `vMin 7, vMax 17` · `end` 내릴 자리 · `pillars: false`.
굽이는 반지름 6m 이상(더 좁으면 물길이 접힌다). 끝점 앞 4m는 마른 평지로.

## 4. 도는 기구와 짜릿한 기구

```js
b.ride.ferrisWheel({ x: -34, z: 76, ry: Math.PI / 2 });
b.ride.pirateShip({ x: 26, z: 76, ry: Math.PI, flyQuest: 'fly' });
b.ride.cannon({ x: 14, z: -36, to: [4, 0, -96], coins: 8 });
b.ride.seesaw({ x: 24, z: 12, to: [24, 0, -4] });
b.ride.balloon({ x: -66, z: -70, to: [-98, 15, -80] });
```

| 기구 | 옵션 (기본값) |
|---|---|
| `carousel` | `animals`: `horse unicorn swan bunny camel reindeer bear dolphin star` 이름 또는 geo · `n 8` · `r 4.8` · `laps 3` · `colors: [지붕 두 색]` · `trim, floor` |
| `teacups` | `n 5` · `r 6` · `time 18` · `colors` 찻잔 색 · `floor, trim`. 왼쪽/오른쪽을 누르면 더 빨리 돈다 |
| `ferrisWheel` | `r 11` · `n 10` · `period 34`(한 바퀴 초) · `color, trim, frame` · `cabins: [색]` · `cabin` geo(매다는 점이 원점, 바닥 y=-2.4) · `onTop(game, ride)` 꼭대기에서 · `stand: false`면 칸 지붕을 못 밟는다 |
| `swingRide` | `r 4.6` · `n 10` · `h 9` · `chain 4.6` · `time 16` · `colors, trim` · `chairs: [색]` · `chair` geo |
| `pirateShip` | `time 20` · `max 72`(각도) · `colors: { hull, trim, frame, accent }` · `ship` geo(회전축이 원점, 앞 +Z, 바닥 y=-7.4) + `seat: [x, y, z]` · `launch: false` 날아가기 끔 · `flyQuest` 높은 곳에서 뛰면 진행. **양 끝에서 점프하면 30m 가까이 난다** |
| `dropTower` | `h 24` · `twice true`(작은 낙하 한 번 더) · `seats 8` · `colors: { main, trim, light }` · `top` geo |
| `swing` | `h 4.8, rope 3.7` · `time 24` · `power 1` · `color, trim` · `seatGeo` · `frame: false` 나뭇가지에 매달 때. 앞으로 올라갈 때 점프하면 멀리 난다 |
| `seesaw` | `power 23`(약 9m) · `to: [x, y, z]` 주면 그곳까지 정확히 · `len 7` · `coins` 머리 위 코인 · `weight` 떨어지는 친구 geo |
| `cannon` | **`to: [x, z]` 또는 `[x, y, z]` 필수**(`y`가 `null`이면 땅 높이) · `apex` 더 솟는 높이 · `coins` 궤적 위 코인 · `ring: false` 과녁 끔 · `geo: { base, barrel }`. 멀어도 정확히 떨어진다. 궤적에 지붕·나무가 없게 |
| `balloon` | `h 22` 구경하고 내려온다 · `to: [x, y, z]` 그곳에 내려 준다(섬 사이 이동) · `top: [x, y, z]` · `stay 5` · `speed 4.2` · `coins` · `colors` · `basket` geo |

## 5. 직접 모는 탈것

```js
b.ride.vehicle({ kind: 'carrot', x: 12, z: -18, ry: Math.PI, quest: 'drive' });
b.ride.vehicle({ kind: 'boat', x: 41, y: -1.15, z: -58 });       // y = 수면 높이
b.ride.boostPad({ x: -70, z: -18, ry: -Math.PI / 2 });           // ry 쪽으로 슝
b.ride.ramp({ x: -92, z: -18, ry: -Math.PI / 2 });               // ry 쪽으로 오르막
b.ride.bumperArena({ x: -36, z: -8, quest: 'bump', need: 10 });
```

다가가면 타고, **R키·내리기 버튼**으로 내린다(점프는 탈것의 점프). 방울에 갇히거나 멀리 두고 떠나면 제자리로 돌아온다. 세워 둔 다른 탈것은 받으면 통 밀려난다.

| `kind` | 모양 | 특징 |
|---|---|---|
| `carrot` `bug` | 당근 차, 무당벌레 차 | 기본 / 잘 도는 차 |
| `bumper` | 범퍼카 | 느리고 잘 돈다 |
| `snowmobile` | 눈썰매 스쿠터 | 빠르고 미끄럽다 (17) |
| `rover` | 달 탐사차 | 붕 뜨는 점프 |
| `camel` `dino` | 낙타, 아기 공룡 | 다리로 걷고 높이 뛴다 |
| `boat` `duck` | 통통배, 오리 배 | 물 전용. 뭍에는 뱃머리(1.4m)만 걸치고 더 못 올라간다 |
| `broom` `cloud` | 빗자루, 구름 | 점프를 꾹 누르면 난다 |

옵션: `colors: { body, trim }` · `tune: { speed, accel, turn, jump, fly, … }` 덮어쓰기 · `zone: { x, z, r }` 벗어날 수 없는 범위(나는 탈것은 기본 반지름 60) · `ceil 16` 나는 높이 · `home: false` 제자리 복귀 끔 · `quest`(처음 몰 때) · `bonus 5` · `when, lockedHint` · `onDrive(player, dt, v)`, `onExit(player, v)`. `level.vehicles[id]`로 찾는다. `v.kick(초)`는 부스트.
직접 만든 모양: `kind: { body: geo, seatY, h, wheels: { geo, at, r }, tune, sound: 'engine', label }`. `b.ride.models.vehicles.carrot({ body: 색 })`을 고쳐 써도 된다.

- **배**는 물가에서 **4m 안**(수심 1m쯤)에 둔다. 물에 못 들어가는 슬라임도 그 거리에서는 폴짝 올라탄다. 물 위에서 내리면 가까운 물가(15m 안)로 뛰고, 없으면 방울이 데려간다.
- 탈것끼리 5m 이상 띄우고, 달릴 길은 폭 8m 이상으로.
- 나는 탈것으로 줄거리를 건너뛸 수 있으면 `zone`과 `ceil`로 막는다.
- `boostPad`: `w 3, len 4, speed 26, color, quest`. 걸어서 밟아도 통 튀어 나간다. `ramp`: `w 4.5, len 7, h 2.2, power 13, colors, quest, onJump`. 부스트 → 점프대는 20m 간격이 좋고 착지할 평지 30m를 남긴다.
- `bumperArena`: `r 11, n 5`(혼자 도는 차) `cars 2`(탈 차) `need 10`번 부딪히면 완료 · `colors: { floor, floor2, rim, trim }` · `carColors`. 앞뒤(±Z)에 문이 있다.

## 6. 봇 경로(route)에서

봇은 `mount: true`가 없으면 실수로 탄 기구에서 바로 뛰어내리고, `drive: true`가 없으면 탈것에서 바로 내린다.

```js
route: [
  { to: [0, 112] },                                  // 1) 먼저 고리 앞(entry)까지
  { to: [-12.5, 112], mount: true,                   // 2) 고리로 가서 끝까지 탄다
    until: (g) => g.level.rides.carousel.finished > 0 },
  { to: [4, -100], r: 2 },                           // 3) 내린 자리에서 이어 간다
]
```

- `mount: true`는 "한 번 타고 내려야" 끝난다. `until`은 끝까지 탔는지 확인할 때만 덧붙인다.
- 타는 동안에는 제한 시간 `t`가 흐르지 않는다. 한 번에 90초가 넘는 기구는 실패한다(기차를 길게 놓을 때 주의).
- 높은 승강장은 경사로 앞을 먼저 들른다. 그 자리는 콘솔에서 `__game.level.rides.coaster.entry()`로 본다.
- 지나가는 길 위에 고리나 탈것을 두지 말 것(고리에서 3m 이상 떨어뜨리기).
- 별과 필수 진행을 기구에만 걸지 말고, 걸어서 가는 길도 하나 남겨 둔다.

## 7. 주의 (미리 알고 놓기)

작은 월드 전체를 이 문서대로 만든 본보기가 `src/worlds/_tour.js`에 있다(300m 땅, 기구 6, 탈것 2, 미니게임 3, 할 일 4, 문 하나).

- **레일끼리, 레일과 건물이 겹치는지는 검사하지 않는다.** 코스터·짚라인·미끄럼틀·대포 궤적은 `shot.mjs`의 조감(`cam/look`)으로 직접 본다. 심은 나무(`scatter`)가 미끄럼틀 끝을 뚫고 나오는 일이 잦으니 `ok`에서 기구 자리를 뺀다.
- **바이킹**은 양 끝에서 뛰면 30m 가까이 난다. 앞뒤 30m 안에 다른 기구의 고리·물·낭떠러지가 있으면 그리로 떨어진다. 자리가 좁으면 `launch: false`.
- **비탈**: 큰 기구(회전목마·관람차·바이킹·범퍼카)는 땅을 고르지 않는다. 반지름 + 2m를 평평하게 만들어 둔다. 언덕 위 짚라인은 두 끝만 평평하면 된다.
- **탈것은 길 한가운데에 세우지 않는다.** 세워 둔 탈것과 걷는 슬라임은 서로 막지 않아 겹쳐 보이고, 다가가면 바로 타 버린다.
- **관문**: 관람차 칸, 열기구, 구름·빗자루, 바이킹, 대포는 담을 넘을 수 있다. 줄거리 관문 근처에 두려면 `zone`, `ceil`, `locked`, `when`으로 막고 봇이 아니라 사람 눈으로 새는 곳을 찾는다.
- **물·용암 가까이**에서 뛰어내리면 방울이 데려간다. 용암 바로 옆과 속성을 가진 채 액체 위에서 내리는 경우는 따로 시험하지 않았으니 그 월드에서 꼭 해 본다.
- **삼각형**: 긴 코스터 약 3만, 회전목마 약 2만. 그림자까지 세면 더 든다. 한자리에서 큰 기구 넷 이상이 함께 보이면 `shot.mjs`의 `tris`를 확인한다(예산 350k).
- `quest`는 월드에 들어온 뒤 **기구마다 한 번** 진행된다. `need`는 `quest`를 단 기구 수보다 크지 않게. 탈것의 `quest`는 처음 몰 때다.
- 할 일의 **완료**는 저장되지만 중간 숫자(2/3)는 다시 들어오면 0부터다.
- 중간에 뛰어내리면 `finished`와 `quest`가 오르지 않는다. "끝까지 타야" 도장이 찍힌다.
- 타는 동안 음악이 속도에 맞춰 저절로 신나진다. 월드에서 따로 할 일은 없다.
