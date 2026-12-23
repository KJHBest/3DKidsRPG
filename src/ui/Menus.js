// 일시정지, 설정, 조작법, 확인 창
import { el, $, btn, iconBtn } from './dom.js';
import { icon, worldIcon } from './icons.js';

/** 젤리가 흘러내리는 머리띠가 달린 패널 */
const panel = (title, body, cls = '', close = true) => el(`<div class="panel ${cls}"><header class="goo"><h2>${title}</h2>${close ? iconBtn('닫기', icon('close'), { tone: 'coral', cls: 'x', attr: 'data-act="close"' }) : ''}</header><div class="panel-in">${body}</div></div>`);
const tile = (label, ic, act, tone, extra = '') => `<button type="button" class="tile ${tone}" data-act="${act}" ${extra}><i>${icon(ic)}</i><span>${label}</span></button>`;

export class PauseScreen {
  constructor(ui) {
    this.ui = ui; this.el = el('<section class="screen pause" aria-label="일시정지"></section>');
    this.box = panel('잠깐 쉬는 중', `<div class="pause-world"></div>${btn('계속하기', { tone: 'sun', cls: 'big', icon: icon('play'), attr: 'data-act="resume" data-focus' })}<div class="tiles">${tile('다시', 'retry', 'retry', 'coral')}${tile('지도', 'map', 'map', 'mint')}${tile('꾸미기', 'outfit', 'shop', 'lilac')}${tile('설정', 'gear', 'settings', 'sky')}${tile('조작법', 'help', 'help', 'sun')}</div>`, 'pause-panel', false); this.el.append(this.box);
  }
  show() { const L = this.ui.game.level, w = this.ui.game.WORLDS.find((q) => q.id === L?.def.id); $(this.box, '.pause-world').innerHTML = `${worldIcon(w)}<b>${L?.def.name ?? ''}</b><span>${(L?.starsGot ?? []).map((s) => icon(s ? 'star' : 'starEmpty')).join('')}</span>`; }
}

// ── 설정 ─────────────────────────────────────────────
const QUALITY = [[null, '자동'], ['low', '가볍게'], ['medium', '보통'], ['high', '예쁘게']];
export function openSettings(ui) {
  const g = ui.game, S = () => g.save.data.settings, slider = (key, name, ic, min, max) => `<label class="row"><i>${icon(ic)}</i><span>${name}</span><input type="range" data-key="${key}" min="${min}" max="${max}" step="0.05" aria-label="${name}"><output></output></label>`;
  const box = panel('설정', `${slider('music', '음악', 'music', 0, 1)}${slider('sfx', '효과음', 'sound', 0, 1)}${slider('camSpeed', '카메라 빠르기', 'camera', 0.4, 2)}<div class="row"><i>${icon('sparkle')}</i><span>그래픽</span><div class="seg" role="radiogroup" aria-label="그래픽 품질">${QUALITY.map(([q, n]) => `<button type="button" role="radio" data-act="quality" data-q="${q ?? ''}">${n}</button>`).join('')}</div></div><button type="button" class="danger" data-act="wipe">저장한 모험 모두 지우기</button>`, 'settings');
  const paint = () => box.querySelectorAll('.seg button').forEach((b) => { const on = (S().quality ?? '') === b.dataset.q; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  box.querySelectorAll('input').forEach((r) => {
    const k = r.dataset.key, draw = () => { const v = (r.value - r.min) / (r.max - r.min); r.style.setProperty('--v', v); r.nextElementSibling.textContent = k === 'camSpeed' ? `×${(+r.value).toFixed(1)}` : Math.round(v * 100); }; r.value = S()[k]; draw();
    r.addEventListener('input', () => { S()[k] = +r.value; draw(); g.audio.setVolumes(); }); r.addEventListener('change', () => { g.save.write(); if (k === 'sfx') ui.sfx('coin'); });
  }); paint();
  ui.openModal({ el: box, onClose: () => g.save.write(), actions: {
    quality: (b) => { S().quality = b.dataset.q || null; g.save.write(); applyQuality(g); paint(); },
    wipe: () => ui.confirm({ title: '정말 지울까?', text: '별조각, 코인, 옷이 모두 사라져요.', yes: '응, 지울래', then: () => ui.confirm({ title: '마지막으로 물어볼게!', text: '지우면 다시는 되돌릴 수 없어요. 보호자와 함께 확인해 주세요.', yes: '모두 지우기', then: () => wipe(ui) }) }),
  } });
}
/** 품질을 바꾸면 후처리가 새로 만들어지므로 장면과 색 보정을 다시 건다 */
function applyQuality(g) {
  const auto = matchMedia('(pointer: coarse)').matches ? 'medium' : 'high', r = g.renderer, u = r.final.uniforms, bloom = r._bloom; r.setQuality(g.save.data.settings.quality ?? auto); r.setView(r.scene, r.camera);
  r.setGrade({ exposure: u.uExposure.value, saturation: u.uSat.value, contrast: u.uContrast.value, lift: u.uLift.value, gain: u.uGain.value, vignette: u.uVig.value, bloom: bloom?.[0], bloomThreshold: bloom?.[1] });
}
function wipe(ui) { const g = ui.game; g.save.reset(); g.audio.settings = g.save.data.settings; g.audio.setVolumes(); applyQuality(g); g.applyOutfit(); ui.screens = {}; g.toTitle(); ui.toast('새 모험을 시작하자!'); }

// ── 확인 창 (되돌릴 수 없는 일에만) ─────────────────────
export function openConfirm(ui, { title, text, yes, no = '아니야', then }) {
  const box = panel(title, `<p class="ask">${text}</p><div class="pair">${btn(no, { tone: 'mint', attr: 'data-act="close" data-focus' })}${btn(yes, { tone: 'coral', attr: 'data-act="yes"' })}</div>`, 'confirm', false); ui.openModal({ el: box, actions: { yes: () => { ui.closeModal(); then(); } } });
}

// ── 조작법 ───────────────────────────────────────────
const KEYS = [['W A S D', '움직이기', '화살표 키도 돼요'], ['Space', '점프', '공중에서 한 번 더! 날개가 있으면 꾹 눌러 활공'], ['F', '박치기 · 발사', '마우스 클릭도 돼요'], ['마우스 끌기', '둘러보기', 'Q, E 키로도 돌려요'], ['C', '꾸미기', ''], ['Esc', '잠깐 멈추기', '']];
const TOUCH = [['hand', '왼쪽을 밀기', '미는 쪽으로 움직여요'], ['jump', '점프 버튼', '공중에서 한 번 더! 날개가 있으면 꾹 눌러 활공'], ['bump', '별 모양 버튼', '박치기, 변신하면 불꽃·물방울·눈꽃 발사'], ['camera', '빈 곳을 끌기', '주위를 둘러봐요']];
const ELEMS = [['fire', '불 슬라임', '얼음벽과 덩굴을 없애고 화로를 켜요. 용암 위를 떠다녀요'], ['water', '물 슬라임', '불벽을 끄고 새싹을 키워요. 물 위를 떠다녀요'], ['ice', '얼음 슬라임', '분수를 얼려 발판으로! 물과 용암 위를 걸어요']];
export function openHelp(ui) {
  const row = (head, a, b) => `<li>${head}<div><b>${a}</b><small>${b}</small></div></li>`, touch = ui.touch.on;
  const box = panel('조작법', `<div class="seg wide" role="tablist">${[['keys', '키보드'], ['touch', '터치'], ['elems', '변신']].map(([id, n]) => `<button type="button" role="tab" data-act="page" data-p="${id}">${n}</button>`).join('')}</div>
    <ul data-page="keys">${KEYS.map(([k, a, b]) => row(`<span class="keys">${(k === '마우스 끌기' ? [k] : k.split(' ')).map((q) => `<kbd>${q}</kbd>`).join('')}</span>`, a, b)).join('')}</ul><ul data-page="touch">${TOUCH.map(([i, a, b]) => row(`<i>${icon(i)}</i>`, a, b)).join('')}</ul><ul data-page="elems">${ELEMS.map(([i, a, b]) => row(`<i>${icon(i)}</i>`, a, b)).join('')}</ul>`, 'help');
  const page = (id) => { box.querySelectorAll('[data-page]').forEach((u) => { u.hidden = u.dataset.page !== id; }); box.querySelectorAll('.seg button').forEach((b) => { const on = b.dataset.p === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); }; page(touch ? 'touch' : 'keys');
  ui.openModal({ el: box, actions: { page: (b) => page(b.dataset.p) } });
}
