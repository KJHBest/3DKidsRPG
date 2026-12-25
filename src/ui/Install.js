// 앱으로 설치하기: 바로 설치할 수 있으면 설치 창을 띄우고, 아니면 기기에 맞는 방법을 그림으로 알려 준다.
import { btn } from './dom.js';
import { icon } from './icons.js';
import { panel } from './Menus.js';
import { isApp } from '../core/Offline.js';

const UA = navigator.userAgent;
const IOS = /iPad|iPhone|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const INSIDE = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(UA); // 다른 앱 안에서 연 창에는 설치 메뉴가 없다
const MAC_SAFARI = !IOS && /Macintosh.*Version\/(1[7-9]|[2-9]\d)\S* Safari/.test(UA);
const SAMSUNG = /SamsungBrowser/.test(UA);
const ANDROID = /Android/.test(UA) || SAMSUNG || (/X11; Linux/.test(UA) && navigator.maxTouchPoints > 0); // 큰 태블릿은 컴퓨터인 척한다
const NOT_SAFARI = /CriOS|FxiOS|EdgiOS/.test(UA) && document.documentElement.classList.contains('old'); // iOS 16.4 전에는 사파리만 설치할 수 있다

/** 설치하는 길: ask(브라우저가 창을 띄워 준다) | inside | ios | android | mac | null(이미 앱이거나 방법이 없다) */
function way() {
  if (isApp() || window.installed) return null;
  if (window.installAsk) return 'ask';
  if (INSIDE || (IOS && NOT_SAFARI)) return 'inside';
  return IOS ? 'ios' : ANDROID ? 'android' : MAC_SAFARI ? 'mac' : null;
}
export const canInstall = () => !!way();
export const installBtn = () =>
  btn('앱으로 설치', { tone: 'mint', cls: 'small b-install', icon: icon('install'), attr: 'data-act="install"' });

const STEPS = {
  ios: [
    ['share', '공유 버튼을 눌러', '주소 칸 옆이나 화면 아래에 있어. 안 보이면 점 세 개(⋯)를 먼저 눌러'],
    ['install', "'홈 화면에 추가'를 골라", '안 보이면 목록을 위로 밀어 봐'],
    ['play', '홈 화면의 슬라임을 눌러', '이제 앱처럼 크게 열려!'],
  ],
  android: [
    ['todo', '브라우저 메뉴를 눌러', '점 세 개나 줄 세 개 모양이야'],
    SAMSUNG
      ? ['install', "'현재 페이지 추가'를 누르고 '홈 화면'을 골라", "'앱 설치'가 보이면 그걸 눌러도 돼"]
      : ['install', "'앱 설치'나 '홈 화면에 추가'를 골라", ''],
    ['play', '홈 화면의 슬라임을 눌러', '이제 앱처럼 크게 열려!'],
  ],
  mac: [
    ['share', "'파일' 메뉴를 눌러", '화면 맨 위에 있어'],
    ['install', "'Dock에 추가'를 골라", ''],
    ['play', 'Dock의 슬라임을 눌러', '이제 앱처럼 열려!'],
  ],
  inside: [
    ['share', '메뉴에서 다른 브라우저로 열어', IOS ? '사파리로 열면 돼' : '크롬이나 삼성 인터넷으로 열면 돼'],
    ['install', "거기서 다시 '앱으로 설치'를 눌러", ''],
  ],
};
/** 처음 설치하기 전에 어른이 알아야 할 것 */
const NOTE =
  '처음 열 때 인터넷이 되는 곳에서 조금 기다리면, 그다음부터는 인터넷 없이도 할 수 있어요.' +
  (IOS || MAC_SAFARI ? ' 앱은 새 모험으로 시작해요. 지금까지 모은 것은 이 브라우저에 그대로 남아요.' : '');

export async function openInstall(ui) {
  const how = way();
  if (!how) return;
  if (how === 'ask') {
    const ask = window.installAsk;
    window.installAsk = null; // 한 번만 쓸 수 있다
    await ask.prompt();
    const { outcome } = await ask.userChoice;
    if (outcome === 'accepted') {
      window.installed = true;
      ui.toast('설치했어! 인터넷이 될 때 앱을 한 번 열어 둬.');
    }
    paintInstall(ui);
    return;
  }
  const list = STEPS[how]
    .map(([i, a, b], n) => `<li><i>${icon(i)}</i><div><b>${n + 1}. ${a}</b><small>${b}</small></div></li>`)
    .join('');
  ui.openModal({ el: panel('앱으로 설치하기', `<ul>${list}</ul><p class="for-adult">${NOTE}</p>`, 'help install') });
}
/** 설치할 수 있을 때만 버튼을 보인다 */
export function paintInstall(ui) {
  for (const b of ui.root.querySelectorAll('.b-install')) b.hidden = !canInstall();
}
/** 설정 창의 한 줄: 설치 버튼이거나, 앱이면 얼마나 담았는지 */
export const appRow = () =>
  isApp() || canInstall()
    ? `<div class="row app-row"><i>${icon('install')}</i><span>앱</span>${isApp() ? '<b aria-live="polite"></b>' : installBtn()}</div>`
    : '';
export function paintSaved(box, offline) {
  const b = box.querySelector('.app-row > b');
  if (!b) return;
  const pct = offline.total ? ` ${Math.floor((offline.done / offline.total) * 100)}%` : '';
  b.textContent = {
    off: '이 기기에서는 인터넷이 있어야 해',
    saving: `모험을 담는 중…${pct}`,
    ready: '인터넷 없이도 놀 수 있어!',
    later: '조금 이따 마저 담을게',
  }[offline.state];
}
