// localStorage 저장. 불러올 때 필드마다 검사해서 이상한 값만 기본값으로 바꾼다.
const KEY = 'mallang-slime-v1';
const BACKUP = KEY + '-backup'; // 고쳐 쓴 적이 있으면 원본을 여기에 남긴다
const QUALITIES = ['low', 'medium', 'high'];
const PARTS = ['color', 'hat', 'wings', 'face', 'back', 'trail'];

const DEFAULT = () => ({
  score: 0, // 누적 점수(줄어들지 않음)
  coins: 0, // 상점에서 쓰는 지갑
  worlds: {}, // id → {cleared, stars:[bool×3], bestScore, bestTime, quests:{id:true}, steps:{id:하다 만 개수}, zones:{id:true}, woke:[길을 여는 데 쓰는, 이미 해낸 것의 이름], perfect, allCoins}
  owned: ['color:mint'],
  outfit: { color: 'mint', hat: null, wings: null, face: null, back: null, trail: null },
  // quality: 직접 고른 품질(null=자동), autoQuality: 자동으로 낮춘 결과(다음 접속의 시작 단계)
  settings: { music: 0.6, sfx: 0.8, voice: 1, quality: null, autoQuality: null, camSpeed: 1 },
  seen: {}, // 튜토리얼/도움말 표시 여부
});
const WORLD = () => ({ cleared: false, stars: [false, false, false], bestScore: 0, bestTime: 0, quests: {} });

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v, base, lo = 0, hi = Number.MAX_SAFE_INTEGER) => {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : base;
};
const obj = (v) => (isObj(v) ? v : {});
const pick = (v, list, base) => (list.includes(v) ? v : base);

function cleanWorld(w) {
  const base = WORLD();
  if (!isObj(w)) return base;
  return {
    ...w,
    cleared: w.cleared === true,
    stars: Array.isArray(w.stars) ? base.stars.map((_, i) => w.stars[i] === true) : base.stars,
    bestScore: num(w.bestScore, 0),
    bestTime: num(w.bestTime, 0),
    quests: obj(w.quests),
    steps: obj(w.steps),
    zones: obj(w.zones),
    woke: Array.isArray(w.woke) ? w.woke.filter((v) => typeof v === 'string') : [],
  };
}
/** 형식이 틀린 필드만 기본값으로 바꾼 새 데이터. 모르는 필드는 그대로 둔다 */
export function cleanSave(d) {
  const base = DEFAULT();
  if (!isObj(d)) return base;
  const outfit = { ...base.outfit };
  if (isObj(d.outfit)) for (const k of PARTS) if (typeof d.outfit[k] === 'string') outfit[k] = d.outfit[k];
  const s = isObj(d.settings) ? d.settings : {};
  const worlds = {};
  if (isObj(d.worlds)) for (const id of Object.keys(d.worlds)) worlds[id] = cleanWorld(d.worlds[id]);
  const seen = { ...obj(d.seen) };
  if ('coach' in seen) seen.coach = obj(seen.coach);
  const owned = Array.isArray(d.owned) ? d.owned.filter((k) => typeof k === 'string') : [];
  return {
    ...d,
    score: num(d.score, 0),
    coins: Math.floor(num(d.coins, 0)),
    worlds,
    owned: [...new Set([...base.owned, ...owned])],
    outfit,
    settings: {
      ...s,
      music: num(s.music, base.settings.music, 0, 1),
      sfx: num(s.sfx, base.settings.sfx, 0, 1),
      voice: num(s.voice, base.settings.voice, 0, 1),
      quality: pick(s.quality, QUALITIES, null),
      autoQuality: pick(s.autoQuality, [...QUALITIES, 'mini'], null),
      camSpeed: num(s.camSpeed, 1, 0.2, 3),
      textSize: num(s.textSize, 1, 0.8, 1.6),
      unmute: isObj(s.unmute) ? s.unmute : undefined,
    },
    seen,
  };
}
/** 저장된 값 중 clean이 버리거나 바꾼 것이 있는가 (새로 생긴 기본 필드는 세지 않는다) */
function changed(from, to) {
  if (!isObj(from) && !Array.isArray(from)) return from !== to;
  if (!isObj(to) && !Array.isArray(to)) return true;
  return Object.keys(from).some((k) => changed(from[k], to[k]));
}

export class Save {
  constructor() {
    this.data = DEFAULT();
    this.dirty = false;
    let text = null;
    try {
      text = localStorage.getItem(KEY);
      if (!text) return;
      const raw = JSON.parse(text);
      this.data = cleanSave(raw);
      if (changed(raw, this.data)) this._backup(text);
    } catch {
      this._backup(text); // 읽을 수 없는 글자이거나 저장소를 쓸 수 없음 → 메모리만 사용
    }
  }
  _backup(text) {
    try {
      if (text) localStorage.setItem(BACKUP, text);
    } catch {
      /* 무시 */
    }
  }
  write() {
    this.dirty = false;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* 무시 */
    }
  }
  reset() {
    this.data = DEFAULT();
    this.write();
  }
  world(id) {
    return (this.data.worlds[id] ??= WORLD());
  }
  get starCount() {
    return Object.values(this.data.worlds).reduce((s, w) => s + w.stars.filter(Boolean).length, 0);
  }
}
