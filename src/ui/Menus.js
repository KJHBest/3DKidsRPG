// 일시정지, 설정, 조작법, 확인 창
import { el, $, btn, iconBtn } from './dom.js';
import { icon, worldIcon } from './icons.js';
import { appRow, paintSaved } from './Install.js';
import { isFull } from '../core/Offline.js';
import { deviceQuality } from '../core/Renderer.js';

const closeBtn = () => iconBtn('닫기', icon('close'), { tone: 'coral', cls: 'x', attr: 'data-act="close"' });
/** 젤리가 흘러내리는 머리띠가 달린 패널 */
export const panel = (title, body, cls = '', close = true, extra = '') =>
  el(
    `<div class="panel ${cls}"><header class="goo">${extra}<h2>${title}</h2>${close ? closeBtn() : ''}</header><div class="panel-in">${body}</div></div>`,
  );
const tile = (label, ic, act, tone, extra = '') =>
  `<button type="button" class="tile ${tone}" data-act="${act}" ${extra}><i>${icon(ic)}</i><span>${label}</span></button>`;

// ── 소리 끄기 · 크게 보기 (타이틀과 일시정지에서 함께 쓴다) ─────
const isMuted = (ui) => {
  const s = ui.app.save.data.settings;
  return s.music === 0 && s.sfx === 0 && s.voice === 0;
};
export const muteBtn = () =>
  iconBtn('소리 끄기', '', { tone: 'cream', cls: 'b-mute', attr: 'data-act="mute" data-sfx="none"' });
export const fullBtn = () =>
  document.documentElement.requestFullscreen && !isFull()
    ? iconBtn('크게 보기', '', { tone: 'sky', cls: 'b-full', attr: 'data-act="full"' })
    : '';
/** 버튼 그림을 지금 상태에 맞춘다 */
export function paintToggles(ui) {
  const muted = isMuted(ui);
  const label = muted ? '소리 켜기' : '소리 끄기';
  for (const b of ui.root.querySelectorAll('.b-mute')) {
    b.innerHTML = icon(muted ? 'mute' : 'sound');
    b.setAttribute('aria-label', label);
    b.title = label;
    b.setAttribute('aria-pressed', muted);
  }
  for (const b of ui.root.querySelectorAll('.b-full'))
    b.innerHTML = icon(document.fullscreenElement ? 'unfull' : 'full');
}
/** 한 번에 모두 끄기. 다시 누르면 전에 듣던 크기로 돌아온다 */
export function toggleMute(ui) {
  const s = ui.app.save.data.settings;
  if (isMuted(ui)) {
    const back = s.unmute ?? {};
    s.music = back.music || 0.6;
    s.sfx = back.sfx || 0.8;
    s.voice = back.voice || 1;
    delete s.unmute;
  } else {
    s.unmute = { music: s.music, sfx: s.sfx, voice: s.voice };
    s.music = s.sfx = s.voice = 0;
  }
  ui.app.audio.setVolumes();
  ui.app.save.write();
  paintToggles(ui);
  ui.sfx('ui_click');
}
export function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}

// ── 일시정지 ─────────────────────────────────────────
export class PauseScreen {
  constructor(ui) {
    this.ui = ui;
    this.el = el('<section class="screen pause" aria-label="일시정지"></section>');
    this.box = panel(
      '잠깐 쉬는 중',
      `<div class="pause-world"></div>
      ${btn('계속하기', { tone: 'sun', cls: 'big', icon: icon('play'), attr: 'data-act="resume" data-focus' })}
      <div class="tiles">${tile('지도', 'map', 'worldmap', 'mint', 'data-sfx="none"')}${tile('깃발로', 'flag', 'toFlag', 'sun')}${tile('꾸미기', 'outfit', 'shop', 'lilac')}${tile('설정', 'gear', 'settings', 'sky')}${tile('조작법', 'help', 'help', 'cream')}</div>
      <div class="pair">${btn('다시', { tone: 'cream', cls: 'small', icon: icon('retry'), attr: 'data-act="retry" data-sfx="none"' })}${btn('나가기', { tone: 'cream', cls: 'small', icon: icon('home'), attr: 'data-act="leaveWorld"' })}</div>`,
      'pause-panel',
      false,
      `<span class="goo-tools">${muteBtn()}${fullBtn()}</span>`,
    );
    this.el.append(this.box);
    document.addEventListener('fullscreenchange', () => paintToggles(ui));
  }
  show() {
    const { app } = this.ui;
    const L = app.level;
    const w = app.WORLDS.find((q) => q.id === L?.def.id);
    const saved = L ? app.save.world(L.def.id).stars : [];
    const stars = (L?.starsGot ?? []).map((s, i) => icon(s || saved[i] ? 'star' : 'starEmpty')).join('');
    $(this.box, '.pause-world').innerHTML = `${worldIcon(w)}<b>${L?.def.name ?? ''}</b><span>${stars}</span>`;
    paintToggles(this.ui);
  }
}
/** '다시'는 잘못 누르면 몇 분이 날아가므로 꼭 물어본다 */
export function openRetry(ui) {
  const box = panel(
    '어디서 다시 할까?',
    `<div class="stack">${btn('깃발에서 다시', { tone: 'mint', cls: 'big', icon: icon('flag'), attr: 'data-act="toFlag" data-focus' })}${btn('맨 처음부터', { tone: 'coral', icon: icon('retry'), attr: 'data-act="restart"' })}${btn('아니야', { tone: 'cream', attr: 'data-act="close"' })}</div>`,
    'confirm',
    false,
  );
  ui.openModal({ el: box });
}

// ── 설정 ─────────────────────────────────────────────
const SAMPLE = ['몽글 촌장', '어서 와, 말랑이! 무지개가 와장창 깨졌단다.'];
const QUALITY = [
  ['', '자동'],
  ['low', '가볍게'],
  ['medium', '보통'],
  ['high', '예쁘게'],
];
const TEXT = [
  ['1', '보통'],
  ['1.18', '크게'],
  ['1.36', '아주 크게'],
];
const seg = (act, label, list) =>
  `<div class="seg" role="radiogroup" aria-label="${label}">${list.map(([v, n]) => `<button type="button" role="radio" data-act="${act}" data-v="${v}">${n}</button>`).join('')}</div>`;
const slider = (key, name, ic, min, max) =>
  `<label class="row"><i>${icon(ic)}</i><span>${name}</span><input type="range" data-key="${key}" min="${min}" max="${max}" step="0.05" aria-label="${name}"><output></output></label>`;

export function openSettings(ui) {
  const g = ui.app;
  const S = () => g.save.data.settings;
  const box = panel(
    '설정',
    `${slider('music', '음악', 'music', 0, 1)}${slider('sfx', '효과음', 'sound', 0, 1)}${slider('voice', '목소리', 'npc', 0, 1)}${slider('camSpeed', '둘러보기 빠르기', 'camera', 0.4, 2)}
    <div class="row"><i>${icon('text')}</i><span>글씨</span>${seg('text', '글씨 크기', TEXT)}</div>
    <div class="row"><i>${icon('sparkle')}</i><span>그림</span>${seg('quality', '그래픽 품질', QUALITY)}</div>
    ${appRow()}
    <button type="button" class="danger" data-act="wipe">저장한 모험 모두 지우기</button>`,
    'settings',
  );
  const mark = (act, value) =>
    box.querySelectorAll(`[data-act=${act}]`).forEach((b) => {
      const on = b.dataset.v === value;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on);
    });
  const paint = () => {
    mark('quality', S().quality ?? '');
    mark('text', String(S().textSize ?? 1));
  };
  for (const r of box.querySelectorAll('input')) {
    const k = r.dataset.key;
    const draw = () => {
      const v = (r.value - r.min) / (r.max - r.min);
      r.style.setProperty('--v', v);
      r.nextElementSibling.textContent = k === 'camSpeed' ? `×${(+r.value).toFixed(1)}` : Math.round(v * 100);
    };
    r.value = S()[k];
    draw();
    r.addEventListener('input', () => {
      S()[k] = +r.value;
      draw();
      g.audio.setVolumes();
      paintToggles(ui);
    });
    r.addEventListener('change', () => {
      g.save.write();
      if (k === 'sfx') ui.sfx('coin');
      if (k === 'voice') g.audio.voice.say(...SAMPLE); // 바꾼 크기를 바로 들려준다
    });
  }
  paint();
  const askWipe = () =>
    ui.confirm({
      title: '정말 지울까?',
      text: '별조각, 코인, 옷이 모두 사라져.',
      yes: '응, 지울래',
      then: () =>
        ui.confirm({
          title: '보호자 확인',
          text: '지우면 다시는 되돌릴 수 없습니다.<br>보호자께서 확인해 주세요.',
          yes: '모두 지우기',
          then: () => wipe(ui),
        }),
    });
  const { offline } = g;
  offline.onChange = () => paintSaved(box, offline);
  offline.onChange();
  ui.openModal({
    el: box,
    onClose: () => {
      offline.onChange = null;
      g.save.write();
    },
    actions: {
      quality: (b) => {
        S().quality = b.dataset.v || null;
        if (!S().quality) S().autoQuality = null; // '자동'을 고르면 처음부터 다시 맞춘다
        g.save.write();
        applyQuality(g);
        paint();
      },
      text: (b) => {
        S().textSize = +b.dataset.v;
        g.save.write();
        ui.applyTextSize();
        paint();
      },
      wipe: askWipe,
    },
  });
}
/** 품질을 바꾸면 후처리가 새로 만들어지므로 장면을 다시 건다 (색 보정은 렌더러가 기억한다) */
function applyQuality(g) {
  const s = g.save.data.settings;
  const auto = s.autoQuality ?? deviceQuality();
  const r = g.renderer;
  r.setQuality(s.quality ?? auto);
  r.setView(r.scene, r.camera);
}
function wipe(ui) {
  const g = ui.app;
  g.save.reset();
  g.audio.settings = g.save.data.settings;
  g.audio.setVolumes();
  applyQuality(g);
  g.applyOutfit();
  ui.applyTextSize();
  ui.screens = {};
  g.toTitle();
  ui.toast('새 모험을 시작하자!');
}

// ── 확인 창 (되돌릴 수 없는 일에만) ─────────────────────
export function openConfirm(ui, { title, text, yes, no = '아니야', then }) {
  const box = panel(
    title,
    `<p class="ask">${text}</p><div class="pair">${btn(no, { tone: 'mint', attr: 'data-act="close" data-focus' })}${btn(yes, { tone: 'coral', attr: 'data-act="yes"' })}</div>`,
    'confirm',
    false,
  );
  const actions = {
    yes: () => {
      ui.closeModal();
      then();
    },
  };
  ui.openModal({ el: box, actions });
}

// ── 조작법 ───────────────────────────────────────────
const KEYS = [
  ['W A S D', '움직이기', '화살표 키도 돼'],
  ['Space', '점프', '공중에서 한 번 더 누르면 더 높이!'],
  ['F', '박치기 · 발사', '마우스로 콕 눌러도 돼'],
  ['마우스 끌기', '둘러보기', 'Q, E 키로도 돌릴 수 있어'],
  ['R', '탈것에서 내리기', '놀이기구는 Space로 내려'],
  ['M', '큰 지도', '깃발을 누르면 슝!'],
  ['C', '꾸미기', ''],
  ['Esc', '잠깐 멈추기', ''],
];
const TOUCH = [
  ['hand', '왼쪽을 밀기', '미는 쪽으로 움직여'],
  ['jump', '점프 버튼', '공중에서 한 번 더 누르면 더 높이!'],
  ['bump', '별 모양 버튼', '박치기! 변신하면 불꽃·물방울·눈꽃 발사'],
  ['camera', '빈 곳을 밀기', '주위를 둘러봐'],
  ['map', '동그란 지도', '누르면 커져. 깃발을 누르면 슝!'],
  ['leave', '내리기 버튼', '놀이기구와 탈것에서 내려'],
];
const ELEMS = [
  ['fire', '불 슬라임', '얼음벽과 덩굴을 없애고 화로를 켜. 용암 위도 둥둥!'],
  ['water', '물 슬라임', '불벽을 끄고 새싹을 키워. 물 위도 둥둥!'],
  ['ice', '얼음 슬라임', '분수를 얼려 발판으로! 물과 용암 위를 걸어'],
  ['outfit', '날개 옷', '날개를 달고 점프를 꾹 누르면 둥둥 날아'],
];
const helpRow = (head, a, b) => `<li>${head}<div><b>${a}</b><small>${b}</small></div></li>`;
const keyCaps = (k) =>
  `<span class="keys">${(k === '마우스 끌기' ? [k] : k.split(' ')).map((q) => `<kbd>${q}</kbd>`).join('')}</span>`;

export function openHelp(ui) {
  const tabs = [
    ['keys', '키보드'],
    ['touch', '터치'],
    ['elems', '변신'],
  ];
  const box = panel(
    '조작법',
    `<div class="seg wide" role="tablist">${tabs.map(([id, n]) => `<button type="button" role="tab" data-act="page" data-p="${id}">${n}</button>`).join('')}</div>
    <ul data-page="keys">${KEYS.map(([k, a, b]) => helpRow(keyCaps(k), a, b)).join('')}</ul>
    <ul data-page="touch">${TOUCH.map(([i, a, b]) => helpRow(`<i>${icon(i)}</i>`, a, b)).join('')}</ul>
    <ul data-page="elems">${ELEMS.map(([i, a, b]) => helpRow(`<i>${icon(i)}</i>`, a, b)).join('')}</ul>`,
    'help',
  );
  const page = (id) => {
    for (const u of box.querySelectorAll('[data-page]')) u.hidden = u.dataset.page !== id;
    for (const b of box.querySelectorAll('.seg button')) {
      const on = b.dataset.p === id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on);
    }
  };
  page(ui.touch.on ? 'touch' : 'keys');
  ui.openModal({ el: box, actions: { page: (b) => page(b.dataset.p) } });
}
