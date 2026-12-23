// 알림 한 칸. 힌트와 짧은 알림이 겹쳐 쌓이지 않도록 한 번에 하나만, 급한 것부터 보여 준다.
import { el, esc, replay } from './dom.js';
import { icon } from './icons.js';

/** 정보(축하·안내) < 행동(지금 할 일) < 위급(보스전) */
export const LEVEL = { info: 0, act: 1, urgent: 2 };

const QUEUE_MAX = 2;
const QUEUE_LIFE = 6;

export class Notices {
  constructor() {
    this.el = el('<div class="notices" role="status"></div>');
    this.now = null;
    this.queue = [];
    this.hold = false; // 새로운 곳 이름표가 떠 있는 동안은 자리를 비켜 주고, 읽을 시간도 멈춘다
  }

  /** n: { msg, level?, key?, pics?(그림 HTML), t?(초), needs?(이 속성을 얻으면 사라진다) } */
  add(n) {
    const item = { level: LEVEL.info, t: 2.8, ...n, age: 0, wait: 0 };
    const cur = this.now;
    if (cur?.msg === item.msg) {
      cur.age = 0;
      return;
    }
    this.queue = this.queue.filter((q) => q.msg !== item.msg && (!item.key || q.key !== item.key));
    if (!cur) return this._show(item);
    const sameKind = item.level === cur.level && (item.level > LEVEL.info || cur.age > 0.9);
    if (item.level > cur.level || sameKind) {
      if (cur.age < 0.6 && item.level > cur.level) this._push(cur);
      return this._show(item);
    }
    this._push(item);
  }

  _push(item) {
    item.wait = 0;
    this.queue.push(item);
    this.queue.sort((a, b) => b.level - a.level);
    this.queue.length = Math.min(this.queue.length, QUEUE_MAX);
  }

  _show(item) {
    this.now = item;
    item.age = 0;
    this.node?.remove();
    const kind = item.level === LEVEL.info ? 'toast' : 'hint';
    this.node = el(
      `<div class="notice ${kind}">${item.pics ? `<span class="pics">${item.pics}</span>` : ''}<p>${esc(item.msg)}</p></div>`,
    );
    this.el.append(this.node);
    replay(this.node, 'in');
  }

  /** 조건에 맞는 알림을 바로 치운다 (이미 해결한 안내) */
  drop(match) {
    this.queue = this.queue.filter((q) => !match(q));
    if (this.now && match(this.now)) this._next();
  }

  _next() {
    this.node?.remove();
    this.node = this.now = null;
    const item = this.queue.shift();
    if (item) this._show(item);
  }

  clear() {
    this.queue.length = 0;
    this._next();
  }

  update(dt) {
    const away = this.hold && (this.now?.level ?? 0) < LEVEL.urgent;
    this.el.classList.toggle('away', away);
    if (away) return;
    for (const q of this.queue) q.wait += dt;
    if (this.queue.length) this.queue = this.queue.filter((q) => q.wait < QUEUE_LIFE);
    const cur = this.now;
    if (!cur) return;
    cur.age += dt;
    if (cur.age > cur.t - 0.25) this.node.classList.add('out');
    else this.node.classList.remove('out');
    if (cur.age >= cur.t) this._next();
  }
}

// ── 그림 문장 ─────────────────────────────────────────
// 글을 못 읽어도 알 수 있게 "필요한 변신 → 대상"을 그림으로 보여 준다.
const NEED = {
  firewall: [['water'], 'fireWall'],
  icewall: [['fire'], 'iceWall'],
  vines: [['fire'], 'vines'],
  brazier: [['fire'], 'brazier'],
  sprout: [['water'], 'sprout'],
  geyser: [['ice'], 'geyser'],
  water: [['water', 'ice'], 'pool'],
  lava: [['fire', 'ice'], 'lavaPool'],
};
/** 변신했을 때 할 수 있는 일 */
export const CAN = {
  fire: ['iceWall', 'vines', 'brazier', 'lavaPool'],
  water: ['fireWall', 'sprout', 'pool'],
  ice: ['geyser', 'pool', 'lavaPool'],
};
const FALLBACK = [
  [/firewall|sprout/i, 'water'],
  [/icewall|vines|brazier/i, 'fire'],
  [/geyser/i, 'ice'],
  [/^door|^bridge|^lamp/i, 'lock'],
  [/^toy-game/, 'game'],
  [/^toy-(baby|nest)/, 'baby'],
  [/^goal|^guide/, 'goal'],
  [/^ridelock/, 'lock'],
  [/^tip/, 'ride'],
  [/ride|zone|drive|boat/i, 'car'],
  [/boss/i, 'cloudKing'],
];

/** 힌트 key와 문장 → { pics, needs } */
export function hintPicture(key, msg) {
  if (key.startsWith('el_')) {
    const e = key.slice(3);
    return { pics: icon(e) + icon('arrow', 'to') + (CAN[e] ?? []).map((n) => icon(n)).join(''), needs: null };
  }
  if (key === 'bossEl') {
    const e = msg.includes('얼음') ? 'ice' : msg.includes('불') ? 'fire' : 'water';
    return { pics: icon(e) + icon('arrow', 'to') + icon('cloudKing'), needs: [e] };
  }
  const need = NEED[key.toLowerCase()];
  if (need)
    return {
      pics: need[0].map((n) => icon(n)).join('') + icon('arrow', 'to') + icon(need[1]),
      needs: need[0],
    };
  return { pics: icon(FALLBACK.find(([r]) => r.test(key))?.[1] ?? 'slime'), needs: null };
}
