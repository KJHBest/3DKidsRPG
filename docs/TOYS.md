# 상호작용 소품·미니게임 키트 (`b.toy`)

월드의 `build(b)` 안에서 `b.toy.이름({ x, z, ...옵션 })` 으로 놓는다. 시연 월드는 `src/worlds/_toys.js`
(`node tools/shot.mjs _toys /tmp/t '[{"at":[0,24]}]'`).

```js
b.quest({ id: 'baby', title: '아기 슬라임 5마리 찾기', need: 5 });
b.toy.many('crate', [[3, 4], [4.4, 4.2], [3.6, 5.5]], { look: 'barrel' });
b.toy.baby({ x: 40, z: -12 });
b.toy.whack({ x: 0, z: -30, quest: 'play' });
b.toy.lever({ x: 8, z: 0, link: 'fan1', repeat: true });
b.toy.windmillFan({ x: 12, z: 0, id: 'fan1', on: false, up: true });
```

## 꼭 알아 둘 것

- **평평한 곳에 놓는다.** 소품은 기울지 않는다. 아래 "크기"보다 1m쯤 넓게 `b.terrain` 을 고르게 만들거나 넓은 발판 위에 `y` 를 적어 놓는다.
- 미니게임 시작 발판은 비탈의 턱이 1m 아래면 받침이 저절로 깔린다. 더 가파르면 걸어 올라올 수 없는 쪽이 생기니 평평한 데로 옮긴다.
- `y` 를 안 적으면 땅 높이(`heightAt`)다. 떠 있는 발판·다리 위라면 **반드시 `y`(발판 윗면)** 를 적는다.
- **앞은 +Z**(`ry: 0`). 미니게임 마당은 시작 발판의 **뒤쪽(-Z)** 에 펼쳐진다. `ry: Math.PI` 면 +Z 쪽.
- 움직이는 발판 위에는 놓지 않는다.
- 많이 놓아도 된다. 모양이 달라도 재질마다 드로우콜 1개로 묶인다. 예외: `freezePond`, `fish` 는 물 표면 때문에 하나에 +1.
- 새 모양은 `geo` 로 넘긴다. **같은 모양은 변수 하나를 돌려쓴다**(매번 새로 만들면 메모리만 늘어난다).
- `spawn` 이나 깃발 1.5m 안에는 부딪히는 소품을 놓지 않는다.

## 공통 옵션

| 옵션 | 뜻 |
| --- | --- |
| `x, z, y?, dy?, ry?, s?` | 자리, 높이(생략하면 땅), 땅에서 띄우기, 방향, 크기 배율(부딪히는 몸도 함께) |
| `coins` | 처음 성공했을 때 주는 코인. 다음부터는 1개 안팎으로 정해져 있다 |
| `quest: 'id'` | 처음 성공했을 때 할 일 +1 (`b.quest` 와 짝) |
| `link: 'id'` | 처음 성공했을 때 그 id 를 가진 것에 신호(`b.door` 등 모든 것) |
| `id: '이름'` | 신호를 받으면 스스로 작동(폭죽이 터지고, 송풍기가 켜지고, 종이 울린다) |
| `onDone(game, toy, first)` | 성공할 때마다. `first` 는 처음인지 |
| `hint` | 다가왔을 때 뜨는 말 바꾸기(8~28자, 쉬운 반말) |
| `mark: true \| { icon, label }` | 지도에 표시. 미니게임과 집(`nest`)은 저절로 표시된다 |

`b.toy.many(이름, [[x,z] 또는 {x,z,y,ry,s}, ...], 옵션)` 은 여러 개를 한꺼번에 놓고 배열을 돌려준다.

## 부수고 건드리기

| 이름 | 하는 일 | 옵션(기본값) | 크기 |
| --- | --- | --- | --- |
| `crate` | 박치기·밟기·속성탄·공으로 와장창. 뒤에 다시 생김 | `look`: `crate` `barrel` `pot` `gift` `pumpkin` `sandcastle` `snowpile` `crystal` `egg` `coral` `candy` / `color`, `coins`(2), `respawn`(45초, `false`면 안 생김), `geo`+`r`+`h`, `bits`(조각 geo) | 1.1m, 쌓을 때는 `y` +1.08 |
| `pot` | 항아리 모양 `crate` | 위와 같음 | 1.0m |
| `bush` | 지나가면 부스럭, 셋 중 하나쯤 코인 | `color`, `top`(꼭대기 색), `berry`(색 \| `null`), `flowers`, `coins`(정하면 반드시), `geo` | 지름 2m, 안 막힘 |
| `iceBlock` | 불(속성탄 2번 또는 불 슬라임이 닿기)로 녹임 | `inside`: `coins`(5) `chest`(10) `baby` / `babyQuest`, `snow`(true), `respawn`(60) | 1.5m |
| `poke` | **아무 모양이나** 반응하게 만들기 | `geo`(필수), `react`: `squash` `sway` `spin` `hop`, `sfx`, `n`(음 높이), `colors`(반짝이), `collide`, `bounce`(밟으면 튀는 속도), `r`, `h`, `onPoke` | geo 크기 |

## 굴리기

| 이름 | 하는 일 | 옵션(기본값) | 크기 |
| --- | --- | --- | --- |
| `ball` | 밀고, 박치기로 차고, 위에서 밟으면 통. 상자를 부수고 종·북을 울리고 단추를 누른다 | `look`: `soccer` `beach` `stripe` `pumpkin` `coconut` `snow` `gem` / `r`(.6), `mass`(1), `bounce`(.55), `roll`(.55 클수록 빨리 멈춤), `leash`(70m 벗어나면 제자리), `geo` | 지름 1.2m |
| `goalNet` | 공이 들어가면 골 | `w`(5) `h`(2.6) `d`(1.8), `need`(1), `keeper`(문지기 꼬마), `coins`(8) | 앞이 +Z |
| `snowball` | 굴릴수록 커짐. 목표에 가져가면 눈사람 | `goal: { x, z, ry, geo }`, `max`(1.5), `grow`(.032), `on(x, z)`(커지는 땅인지), `coins`(12) | 지름 1 → 3m |

공을 둔 곳 둘레 8m는 비우고, 낭떠러지 옆은 피한다(떨어져도 제자리로 돌아오기는 한다).

## 뛰고 두드리기

| 이름 | 하는 일 | 옵션(기본값) | 크기 |
| --- | --- | --- | --- |
| `trampoline` | 이어 뛸수록 높이 | `r`(2), `power`(15 ≈ 4m 높이), `max`(21 ≈ 7.5m), `color`, `trim`, `skin` | 지름 4.8m |
| `xylophone` | 음표를 따라 밟으면 연주 완성, 보상 | `song`: `arp` `up` `star` `bell` 또는 `[0,2,4]`, `n`(8), `tileW`(1.3), `len`(2.8), `pitch`, `colors`, `coins`(8) | 10.9 × 3.3m |
| `pianoTiles` | 피아노 모양 | 위와 같음 | 위와 같음 |
| `drum` | 위에서 뛰면 둥! 튕김 | `n`(음 높이), `power`(12), `need`(3번), `onBeat`, `color`, `trim` | 지름 2.1, 높이 1.05m |
| `bell` | 부딪히면 뎅~ 주변 소품도 들썩 | `need`(1), `onRing`, `frame`(true), `geo`, `n`, `color` | 폭 2.8, 높이 3.2m |

## 누르고 돌리기

| 이름 | 하는 일 | 옵션(기본값) | 크기 |
| --- | --- | --- | --- |
| `button` | 밟으면 `link` 신호. 공으로도 눌림 | `stay`(한 번이면 끝), `time`(초 뒤 풀림, 째깍째깍), `repeat`(매번 신호), `onChange(on, game)`, `r`(.95), `color` | 지름 2.6m |
| `plate` | 올라가 있는 동안만 눌린 네모 발판 | 위와 같음 | 3.2m |
| `lever` | 부딪히면 철컥 | `on`(false), `repeat`, `onChange(on, game)` | 1.1m |
| `spinner` | 회전 발판. 달리면 점점 빨라짐 | `r`(2.4), `idle`(.35), `max`(4.2), `turns`(3바퀴면 보상) | 지름 5.8m |
| `spinner` + `kind: 'bar'` | 뛰어서 붙잡고 빙글, 점프로 슝 | `h`(2.3), `max`(6.5) | 둘레 3m 비우기 |
| `windmillFan` | 바람. 슬라임도 공도 민다 | `up`(위로), `len`(9 / 위로 8), `power`(9 / 10), `on`(true), `r`(1.3). `id` 로 신호 받으면 켜짐↔꺼짐 | 지름 2.6m |
| `pinwheel` | 지나가면 팽그르르 | `h`(1.7), `colors`(4색), `geo` | 안 막힘 |

## 불·물·얼음

| 이름 | 하는 일 | 옵션(기본값) | 크기 |
| --- | --- | --- | --- |
| `torch` `lantern` | 불로 켜고 물로 끔. `look`: `torch` `lantern` `candle` `stone` | `any`(속성 없이 톡 쳐도 켜짐), `group: '이름'`(같은 묶음을 모두 켜면 보상+`link`), `lit`, `glow`(빛 색) | 0.7m |
| `campfire` | 물로 끄고 불로 켬. 닿으면 통 튐(안 다침) | `lit`(true), `onChange` | 지름 2.4m |
| `firework` | 세 발이 차례로 펑. 7초 뒤 다시 장전 | `any`(기본 true: 박치기로도), `h`(13), `colors`(3색), `reload`(7) | 1.5m |
| `flowerBed` | 물을 주면 꽃이 가득 | `r`(2.4), `n`, `flower`: `daisy` `tulip` `bell`, `colors`, `any` | 지름 5.2m |
| `freezePond` | 얼리면 미끄럼 놀이터, 40초 뒤 녹음 | `r`(4.5), `time`(40), `shallow`, `deep`(물 색) | 지름 10m |

속성이 필요한 소품 둘레 15m 안에는 `b.elementCoin` 을 함께 둔다.

## 신기한 것

| 이름 | 하는 일 | 옵션(기본값) | 크기 |
| --- | --- | --- | --- |
| `bubbleMaker` | 방울에 들어가면 둥실둥실. 방향키로 이동, 점프로 내림 | `h`(9m까지), `n`(4), `color` | 1.8m, **위쪽 비우기** |
| `warp` | 두 구멍을 오간다 | `a: { x, z, ry }`, `b: { x, z, ry }`(`ry`는 튀어나오는 방향, **앞 3m는 비우기**), `look`: `hole` `pipe` `pot` `mushroom`, `oneWay`, `locked`+`id`(신호로 열림), `lockHint`, `glow`, `color` | 지름 2.6m |
| `danceFloor` | 빛나는 칸을 밟으며 춤 | `n`(4×4칸), `need`(8), `friends`(색 배열), `speakers` | 6.5m + 뒤 2m |
| `photoSpot` | 별 위에 서면 찰칵, 친구들이 나타남 | `dist`(5), `friends`(색 배열), `color` | 앞(+Z) 6m 비우기. 뒤에 멋진 풍경을! |

`warp` 는 `{ a, b, open(game) }` 를 돌려준다.

## 살아 있는 것

| 이름 | 하는 일 | 옵션(기본값) |
| --- | --- | --- |
| `critter` | 다가가면 도망. 지치면 잡힌다. 잡으면 5초 친구 | `kind`: `bunny` `chick` `crab` `squirrel` `frog` `ladybug` `penguin` `mouse` / `range`(9), `shy`(5m), `flat`(발판 위에 `y`로 놓을 때 **필수**), `color`, `geo` |
| `fish` | 물고기가 폴짝. 공중에서 닿으면 코인 | `r`(3.2), `n`(3), `h`(2.6), `need`(3), `water: false`(이미 있는 물에 물고기만. `y`=물 높이) |
| `butterflies` | 다가가면 화르르 | `r`(2.5), `n`(5), `colors` |
| `baby` | 숨어 있다가 만나면 졸졸 따라옴. 놀이기구를 타면 방울에 담겨 오고 순간이동도 함께 | `quest`(기본 `'baby'`), `color`, `hat`(0~4), `coins`(5) |
| `nest` | 아기들의 집. 데려오면 한 마리씩 쏙 | `need`(기본: 월드의 아기 수), `each`(3), `coins`(20), `geo` |

아기는 16m 안에서 "삐약" 소리를 낸다. 덤불 뒤, 지붕 위, 얼음 속(`iceBlock` 의 `inside: 'baby'`)에 숨긴다.

## 미니게임

시작 발판(지름 3m)을 밟으면 "셋 둘 하나 시작!". 한 번에 하나만 할 수 있다.
멀리 가거나 R키로 언제든 그만두고, 져도 벌이 없으며, 질 때마다 조금씩 쉬워진다(목표 -15%, 시간 +15%, 세 번까지).
처음 이기면 `coins`(15) + `quest`, 다음부터는 `again`(5).

공통: `title`, `how`(놀이 방법 한 줄), `time`, `need`, `coins`, `again`, `color`(발판 색), `fieldY`(마당이 발판과 다른 높이일 때), `onEnd(game, 'win' | 'lose' | 'quit')`

| 이름 | 놀이 | 옵션(기본값) | 마당 크기(발판 뒤쪽) |
| --- | --- | --- | --- |
| `ringRace` | 고리를 차례로 통과. **탈것을 타고 해도 된다** | `rings: [[x,z] \| [x,y,z]]`(월드 좌표), `r`(2.2) | 고리 자리. 간격 8~15m |
| `targets` | 과녁 10개 맞히기 | `list: [[x,z] \| [x,y,z]]`(생략하면 반원), `n`(6), `move`(좌우 움직임 m), `post` | 13 × 11m |
| `whack` | 두더지 12번 콩. 금색은 두 배 | `n`(7), `dirt`(흙 색), `moleColor`, `geo` | 지름 8m |
| `catchFalling` | 떨어지는 것 14개 받기 | `r`(7), `items`: `star` `apple` `orange` `acorn` `candy` `snow` `gem` `coconut` / `geos` | 지름 14m |
| `memory` | 반짝인 순서대로 밟기(시간 제한 없음, 틀리면 다시 보여 줌) | `need`(3판), `start`(2개부터), `n`(4), `colors` | 8 × 6m |
| `hideSeek` | 몰래 움직이는 덤불 찾기 3번 | `r`(6.5), `n`(6), `bush` `berry` `friend`(색), `geo`(덤불 대신) | 지름 14m |
| `bowling` | 공을 쳐서 핀 쓰러뜨리기, 세 번까지 | `n`(6), `len`(12), `w`(4), `lane`, `pin`, `ball`(공 look), `pinGeo` | 5 × 15m |
| `coinRush` | 쏟아지는 코인 줍기. 주운 코인은 모두 내 것 | `r`(6.5), `time`(14), `count`(30), `cool`(20초 뒤 다시) | 지름 13m |

점수판·결과 카드·음악(`game`)은 키트가 맡는다. 직접 만든 놀이라면 `game.ui.game({ title, time, score, need })` 를 바뀔 때마다 부르고,
끝나면 `game.ui.game({ result: 'win' | 'lose', msg })`, 그만두면 `game.ui.game(null, 'quit')`. 시간이 없는 놀이는 `time: null`.
지금 하는 놀이는 `game.playing`(없으면 `null`).

## 월드마다 다르게 쓰기

같은 소품도 `look`·색·`geo` 와 **이어지는 짝**을 바꾸면 새 놀이가 된다. 한 월드에 미니게임은 3~5종, 이웃 월드와 겹치지 않게 고른다.

| 분위기 | 추천 조합 |
| --- | --- |
| 숲·정글 | `critter`(다람쥐·개구리), 과일 `catchFalling`, `hideSeek`, 버섯 `warp`, `coconut` 볼링, 통나무 `drum` |
| 바다·물놀이 | `crate look:'coral'\|'sandcastle'`, `critter`(게), `bubbleMaker` 로 배 위에 오르기, `beach` 공, `fish` |
| 눈·얼음 | `snowball` → 눈사람 여럿, `iceBlock` 속 아기, `freezePond`, 눈 `catchFalling`, 펭귄 |
| 사막·유적 | `stone` 등불 묶음 → `b.door`, `plate` 에 무거운 공 굴려 올리기, `pot`, 움직이는 `targets` |
| 불·화산 | `campfire` 를 모두 끄면 길 열기, `firework`, `windmillFan up` 으로 용암 건너기 |
| 하늘 | `windmillFan up` 사다리, `ringRace` 를 구름 탈것으로, `bubbleMaker`, `trampoline` 이어 뛰기 |
| 도시·놀이공원 | `danceFloor`, `photoSpot`, `pianoTiles`, `bowling`, `bell`, `coinRush` |
| 우주·꿈 | `gem` 공과 골대, `memory`, `pipe` 워프 미로, `poke react:'spin'` 행성, 별 `catchFalling` |

이어 붙이기 예:

```js
// 등불 셋을 켜면 문이 열리고 폭죽이 터진다
b.toy.many('lantern', [[0, 0], [3, 0], [6, 0]], { group: 'gate', link: 'gate', onDone: (g) => b.level.signal('fw', g) });
b.toy.firework({ x: 3, z: -4, id: 'fw' });

// 이미 만든 나무·바위를 만질 수 있게: 장식을 놓는 대신 poke 로
b.toy.poke({ x: 5, z: 5, geo: tree, react: 'sway', sfx: 'rustle', r: 0.8, coins: 1 });

// 송풍기 바람으로 공을 밀어 골대에 넣기
b.toy.ball({ x: 0, z: 3, look: 'beach' });
b.toy.windmillFan({ x: 0, z: 0, id: 'blow', on: false });
b.toy.goalNet({ x: 0, z: 12, ry: Math.PI });
b.toy.button({ x: -4, z: 0, link: 'blow', repeat: true });
```

## 주의 (미리 알고 놓기)

- **문을 할 일 완료에 걸지 않는다.** 끝낸 할 일은 저장되어 다시 들어오면 처음부터 완료 상태다(보상도 다시 안 준다). 이때 `progress` 가 불려도 아무 일이 없으므로 문이 안 열린다. 문은 `link` 나 `onDone` 으로 연다.
- 할 일의 중간 숫자는 저장되지 않는다. 아기 5마리는 한 번에 찾아야 한다(아기도 들어올 때마다 다시 숨는다).
- `need` 와 놓은 개수를 맞춘다. `baby` 할 일의 `need` 는 아기 수 이하, `iceBlock` 속 아기는 `babyQuest`.
- **미니게임 마당은 비워 둔다.** 마당끼리, 마당과 길이 겹치면 지나가다 시작된다. 발판은 길에서 4m 이상 떨어뜨린다. 시작하고 `area + 4m` 를 벗어나 2.5초가 지나면 그만둔 것으로 친다.
- 발판 위에 순간이동·부활로 바로 서면 시작하지 않는다. 3m 밖으로 나갔다가 다시 밟아야 한다.
- 아기는 16m 안에 들어와야 지도에 나온다. `mark` 를 직접 주면 처음부터 보인다.
- `bubbleMaker` 는 내린 자리에 서 있으면 2초쯤 뒤 다시 태운다. 길 한가운데나 좁은 발판에는 두지 않는다.
- `bowling` 은 쉬운 편이다. 어렵게 하려면 `n` 을 늘리거나 `len` 을 길게.
- `critter` 를 떠 있는 발판에 놓을 때 `flat` 을 빠뜨리면 땅 높이로 뛰어내린다.
- `lantern` 묶음은 `any: true` 가 아니면 불 슬라임만 켤 수 있다. 관문에 쓸 때는 바로 앞에 불 코인을 두거나 `any: true`.
- `warp` 로 관문을 넘을 수 있으면 `locked` 를 건다. 아기·탈것은 관문을 구별하지 않는다.
- 성곽의 대왕은 미니게임이나 대화 중에도 공격한다. 싸움터에는 미니게임과 긴 대화를 두지 않는다.
- `node tools/audit.mjs <월드>` 가 만질 것이 없는 빈자리와 종류 수를 알려 준다. 넓은 물 한가운데도 빈자리로 센다(배·물고기·고리를 놓는다).

## 새 소품을 만들 때 (키트 안쪽)

`src/world/toys/kit.js` 의 `Toy` 를 물려받는다. `part(geo, 'std' | 'glow' | 'glass' | 'ice')` 로 조각을 만들고 `p`·`r`·`s` 를 바꾼 뒤 `sync()`.
부딪히는 몸은 `solid(geo)`, 물리는 `sim(dt, game)`(고정 스텝, 45m 안), 보이는 움직임은 `draw(dt, t, game)`(95m 안), 보상은 `finish(game)`.
턱은 `slab`/`disc` 처럼 비스듬한 치마를 달아야 슬라임이 걸리지 않고 올라간다. 멀리서 멈춰 있던 시간이 필요하면 `slept(sec)`.
