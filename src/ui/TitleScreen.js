// 타이틀: 젤리 로고 + 시작/꾸미기/설정. 가운데 3D 슬라임을 가리지 않도록 위와 아래에만 놓는다.
import { installBtn, paintInstall } from './Install.js';
import { el, btn, num, $ } from './dom.js';
import { icon, shade } from './icons.js';
import { muteBtn, fullBtn, paintToggles } from './Menus.js';

/** 글자 속을 채우는 로우폴리 삼각형 무늬 */
const facets = (id, c) =>
  `<pattern id="${id}" width="76" height="66" patternUnits="userSpaceOnUse">${[
    ['0,0 38,0 19,33', 0.22],
    ['38,0 57,33 19,33', 0.02],
    ['38,0 76,0 57,33', 0.32],
    ['0,0 19,33 0,66', 0.1],
    ['76,0 57,33 76,66', -0.08],
    ['0,66 19,33 38,66', -0.16],
    ['19,33 57,33 38,66', 0.14],
    ['38,66 57,33 76,66', -0.24],
  ]
    .map(([p, k]) => {
      const f = shade(c, k > 0 ? '#ffffff' : '#3a2f8f', Math.abs(k));
      return `<polygon points="${p}" fill="${f}" stroke="${f}" stroke-width=".7"/>`;
    })
    .join('')}</pattern>`;
function letters(text, { x, y, size, pitch, fill, i0 = 0, arc = 0 }) {
  const w = [...text].map((c) => (c === ' ' ? 0.42 : 1) * pitch),
    total = w.reduce((a, b) => a + b, 0);
  let px = x - total / 2,
    i = i0;
  return [...text]
    .map((c, k) => {
      const cx = px + w[k] / 2;
      px += w[k];
      if (c === ' ') return '';
      const u = (cx - x) / total,
        cy = y + arc * u * u * 4,
        n = i++;
      const t = (attr, dy = 0) => `<text x="${cx}" y="${cy + dy}" font-size="${size}" ${attr}>${c}</text>`;
      return `<g class="lt" style="--i:${n}"><g transform="rotate(${(u * 13).toFixed(1)} ${cx} ${cy})">${t('class="l-ink"', 7)}${t('class="l-ink"')}${t('class="l-white"')}${t(`class="l-fill" fill="url(#${fill[k % fill.length]})" stroke="url(#${fill[k % fill.length]})"`)}</g></g>`;
    })
    .join('');
}
export const logo =
  () => `<svg class="logo" viewBox="0 0 700 336" role="img" aria-label="말랑 슬라임 대모험"><defs>${facets('fm', '#1fc79f')}${facets('fp', '#ff5a90')}${facets('fb', '#3a97ff')}${facets('fy', '#ffab0f')}</defs>
  ${letters('말랑 슬라임', { x: 350, y: 158, size: 138, pitch: 127, fill: ['fm'], arc: 26 })}${letters('대모험', { x: 350, y: 292, size: 120, pitch: 118, fill: ['fp', 'fy', 'fp', 'fb'].slice(1), i0: 5, arc: 14 })}
  <svg x="82" y="206" width="78" height="78" viewBox="0 0 48 48" class="logo-star">${icon('star')}</svg><svg x="542" y="206" width="78" height="78" viewBox="0 0 48 48" class="logo-star b">${icon('coin')}</svg></svg>`;

export class TitleScreen {
  constructor(ui) {
    this.ui = ui;
    this.el =
      el(`<section class="screen title" aria-label="타이틀"><div class="corner">${muteBtn()}${fullBtn()}${installBtn()}</div><h1>${logo()}</h1><div class="title-wallet"></div>
      <nav>${btn('시작하기', { tone: 'sun', cls: 'big', icon: icon('play'), attr: 'data-act="map" data-sfx="ui_open" data-focus' })}<div class="pair">${btn('꾸미기', { tone: 'lilac', icon: icon('outfit'), attr: 'data-act="shop"' })}${btn('설정', { tone: 'sky', icon: icon('gear'), attr: 'data-act="settings"' })}</div></nav></section>`);
  }
  show() {
    const s = this.ui.app.save,
      played = s.data.coins > 0 || s.starCount > 0;
    $(this.el, '.big span').textContent = played ? '이어하기' : '시작하기';
    $(this.el, '.title-wallet').innerHTML = played ? walletHtml(this.ui) : '';
    paintToggles(this.ui);
    paintInstall(this.ui);
  }
}
/** 모은 별과 코인 */
export const walletHtml = (ui) =>
  `<div class="wallet"><span aria-label="별조각">${icon('star')}<b>${ui.app.save.starCount}</b><small>/${ui.app.WORLDS.length * 3}</small></span><span aria-label="코인">${icon('coin')}<b class="w-coin">${num(ui.app.save.data.coins)}</b></span></div>`;
