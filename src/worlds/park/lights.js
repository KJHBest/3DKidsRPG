// 전구 줄: 기둥 사이로 늘어진 반짝이 전구를 60m 칸마다 하나로 묶어 그린다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { bulbMat } from '../../world/rides/util.js';

const CELL = 60;
const COLORS = [0xffe9a0, 0xffb3cc, 0xfff6de, 0xa8e4ff, 0xffd07a];
let seed = null;

function oneBulb(x, y, z, color, r) {
  seed ??= new THREE.OctahedronGeometry(1);
  return LP.paint(
    seed
      .clone()
      .scale(r, r * 1.2, r)
      .translate(x, y, z),
    color,
    { jitter: 0 },
  );
}

export class Lights {
  constructor(b) {
    this.b = b;
    this.cells = new Map();
  }
  put(geo, x, z, kind) {
    const k = [kind, Math.floor(x / CELL), Math.floor(z / CELL)].join('|');
    if (!this.cells.has(k)) this.cells.set(k, []);
    this.cells.get(k).push(geo);
  }
  bulb(x, y, z, color = 0xffe9a0, r = 0.17) {
    this.put(oneBulb(x, y, z, color, r), x, z, 'bulb');
  }
  /** a→b 로 늘어진 줄. a,b: [x,y,z] */
  string(a, b, o = {}) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(2, Math.round(len / (o.gap ?? 1.7)));
    const sag = o.sag ?? len * 0.1;
    const at = (t) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t - (k === 1 ? Math.sin(t * Math.PI) * sag : 0));
    const colors = o.colors ?? COLORS;
    const v = [];
    for (let i = 0; i <= n; i++) {
      const p = at(i / n);
      if (i && i < n) this.bulb(p[0], p[1] - 0.12, p[2], colors[i % colors.length], o.r ?? 0.17);
      if (i === n) break;
      const q = at((i + 1) / n);
      v.push(
        p[0],
        p[1],
        p[2],
        q[0],
        q[1],
        q[2],
        q[0],
        q[1] + 0.05,
        q[2],
        p[0],
        p[1],
        p[2],
        q[0],
        q[1] + 0.05,
        q[2],
        p[0],
        p[1] + 0.05,
        p[2],
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    this.put(LP.paint(g, 0x7a62a8, { jitter: 0 }), a[0], a[2], 'wire');
    return this;
  }
  finish() {
    for (const [key, list] of this.cells) {
      const wire = key.startsWith('wire');
      let mat = bulbMat();
      if (wire) mat = this.wireMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
      const m = new THREE.Mesh(LP.merge(list), mat);
      this.b.object(m, null, { cull: 120 });
    }
  }
}
