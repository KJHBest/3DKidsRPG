// 놀이기구 카메라: 탈 때와 내릴 때 2초만 바깥에서 보고, 타는 동안에는 슬라임 뒤 가까이에서 함께 돈다
import * as THREE from 'three';

const _d = new THREE.Vector3();
const _r = new THREE.Vector3();

/**
 * o: { dist=6, pitch=0.3, edge=2(바깥에서 보는 초), rate=2.6, out(바깥쪽으로 비켜서는 정도 0~1) }
 */
export function chaseCam(ride, o = {}) {
  const far = { ...ride.view };
  const look = ride.look;
  const last = new THREE.Vector3();
  let t = 0;
  ride.look = function (dt, time, game) {
    const v = this.view;
    const edge = o.edge ?? 2;
    t = this.m ? t + dt : 0;
    const wide = t < edge || (this.duration && this.t > this.duration - edge);
    if (wide) Object.assign(v, far);
    look.call(this, dt, time, game);
    if (wide) {
      last.copy(this.seatP);
      return;
    }
    const p = this.seatP;
    _d.copy(p).sub(last);
    last.lerp(p, Math.min(1, dt * 6));
    const go = Math.hypot(_d.x, _d.z);
    if (go < 0.01) return;
    _d.multiplyScalar(-1 / go);
    if (o.out) {
      // 지붕에 가리지 않게 가운데 기둥 바깥쪽으로 조금 비켜선다
      _r.copy(p).sub(this.pos).setY(0).normalize();
      _d.addScaledVector(_r, o.out);
    }
    v.focus = null;
    v.dist = o.dist ?? 6;
    v.pitch = o.pitch ?? 0.3;
    v.rate = o.rate ?? 2.6;
    v.yaw = Math.atan2(_d.x, _d.z);
  };
  return ride;
}
