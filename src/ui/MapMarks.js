// 지도에 표시할 것(깃발, 무지개 문, 별, 놀이기구…)을 레벨에서 모으고, 무엇을 발견했는지 기억한다.
// 미니맵과 큰 지도가 함께 쓴다.
import { Checkpoint, Star } from '../world/entities.js';

/** 이만큼 가까이 가 보면 지도에 남는다 */
const NEAR = 34;
export const KIND_NAME = {
  flag: '깃발',
  goal: '무지개 문',
  star: '별조각',
  baby: '아기 슬라임',
  ride: '놀이기구',
  car: '탈것',
  game: '놀이',
  npc: '친구',
};
/** 자리가 모자랄 때 먼저 보여 줄 순서(작을수록 먼저). 여기 없는 것(그 월드만의 표시)은 REST */
const ORDER = { goal: 0, flag: 1, star: 2, baby: 3, lock: 4, place: 4, ride: 5, car: 6, game: 7, npc: 9 };
const REST = 8;
export const rank = (m) => ORDER[m.kind] ?? REST;

export class MapMarks {
  constructor(app) {
    this.app = app;
    this.level = null;
    this.known = new Set();
    this.t = 0;
  }
  /** 저장된 발견 기록: 다시 들어와도 구름이 걷혀 있다 */
  get saved() {
    const w = this.app.save.world(this.level.def.id);
    return (w.zones ??= {});
  }
  zoneKnown(z) {
    return !!(z.seen || this.saved[z.id]);
  }
  get knownZones() {
    return this.level ? this.level.zones.filter((z) => this.zoneKnown(z)).length : 0;
  }
  /** 처음 발견했으면 true */
  discover(z) {
    if (!this.level || this.saved[z.id]) return false;
    this.saved[z.id] = true;
    return true;
  }

  _sync() {
    if (this.level === this.app.level) return;
    this.level = this.app.level;
    this.known.clear();
  }
  update(dt) {
    this._sync();
    if (!this.level || (this.t -= dt) > 0) return;
    this.t = 0.5;
    const p = this.app.player.pos;
    for (const e of this.level.entities) {
      if (!e.pos || this.known.has(e) || !this._kind(e)) continue;
      if (Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < NEAR || this._inKnownZone(e.pos)) this.known.add(e);
    }
  }
  _inKnownZone(p) {
    return this.level.zones.some((z) => this.zoneKnown(z) && Math.hypot(p.x - z.x, p.z - z.z) < z.r);
  }
  _kind(e) {
    if (e instanceof Checkpoint) return 'flag';
    if (e instanceof Star) return 'star';
    if (e === this.level.goal) return 'goal';
    if (!e.mark) return null;
    const { icon, label } = e.mark;
    // 그림만 빌려 쓴 것(별 전등, 용 알…)을 별조각·아기 슬라임·깃발로 세거나 부르지 않는다
    if (icon === 'flag' || icon === 'star' || (icon === 'baby' && !label?.startsWith(KIND_NAME.baby))) return 'place';
    return icon;
  }

  /** [{ e, kind, icon, label, x, z, known, on }] */
  list() {
    this._sync();
    const out = [];
    if (!this.level) return out;
    let flagNo = 0;
    for (const e of this.level.entities) {
      const kind = e.pos && this._kind(e);
      if (!kind) continue;
      const m = {
        e,
        kind,
        icon: kind === 'place' ? (e.mark.icon === 'flag' ? 'sparkle' : e.mark.icon) : kind,
        label: e.mark?.label || KIND_NAME[kind] || '',
        x: e.pos.x,
        z: e.pos.z,
        on: true,
      };
      m.known = this.known.has(e);
      if (kind === 'flag') {
        m.on = e.on;
        m.no = ++flagNo;
        m.known ||= e.on;
        m.icon = e.on ? 'flag' : 'flagOff';
        m.label = e.name && e.name !== '깃발' ? e.name : `${flagNo}번 깃발`;
      } else if (kind === 'goal')
        m.known = true; // 어디로 가야 하는지는 처음부터 알려 준다
      else if (e.got || e.found) m.done = true;
      out.push(m);
    }
    return out;
  }

  /** 도우미가 가리키는 곳. 없으면 null */
  guide() {
    const g = this.app.guideTarget;
    const p = g?.pos ?? g;
    return p && Number.isFinite(p.x) && Number.isFinite(p.z) ? p : null;
  }
}
