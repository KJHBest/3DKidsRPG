// localStorage 저장. 형식이 바뀌면 DEFAULT에 필드만 추가하면 된다.
const KEY = 'mallang-slime-v1';
const DEFAULT = () => ({
  score: 0, coins: 0, // score: 누적 점수(감소하지 않음), coins: 상점에서 쓰는 지갑
  worlds: {},         // id → {cleared, stars:[bool×3], bestScore, bestTime, quests:{id:true}, perfect}
  owned: ['color:mint'], outfit: { color: 'mint', hat: null, wings: null, face: null, back: null, trail: null },
  settings: { music: 0.6, sfx: 0.8, quality: null, camSpeed: 1 },
  seen: {},           // 튜토리얼/도움말 표시 여부
});
export class Save {
  constructor() {
    this.data = DEFAULT();
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && typeof d === 'object') {
        const base = DEFAULT();
        this.data = { ...base, ...d, outfit: { ...base.outfit, ...d.outfit }, settings: { ...base.settings, ...d.settings } };
      }
    } catch { /* 저장소 사용 불가 → 메모리만 사용 */ }
  }
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* 무시 */ } }
  reset() { this.data = DEFAULT(); this.write(); }
  world(id) { const w = (this.data.worlds[id] ??= { cleared: false, stars: [false, false, false], bestScore: 0, bestTime: 0 }); w.quests ??= {}; return w; }
  get starCount() { return Object.values(this.data.worlds).reduce((s, w) => s + w.stars.filter(Boolean).length, 0); }
}
