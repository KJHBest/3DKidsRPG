// 그림 속으로: 물결치는 그림에 걸어 들어가면 그 안의 나라로 간다. 두 액자가 서로 이어져 있다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, V, damp } from '../../../world/toys/kit.js';
import { C } from '../model/masonry.js';

export const FRAME = { w: 6.4, h: 7 };

/** 조각 장식이 붙은 금빛 액자 */
export function frame(w, h, t = 0.7) {
  const parts = [];
  for (const s of [-1, 1]) {
    parts.push(LP.bevelBox(t, h + t * 2, t * 1.2, 0.12, C.gold).translate(s * (w / 2 + t / 2), 0, 0));
    parts.push(LP.bevelBox(w + t * 2, t, t * 1.2, 0.12, C.gold).translate(0, s > 0 ? h + t : 0, 0));
    for (const y of [t / 2, h + t * 1.5])
      parts.push(LP.ico(t * 0.8, 1, C.goldLt).translate(s * (w / 2 + t / 2), y, 0.1));
  }
  parts.push(LP.ico(t * 1.1, 1, C.rose, { top: C.roseLt }).translate(0, h + t * 1.6, 0.2));
  return LP.merge(parts);
}
/** 그림 면: 가까이 가면 물결이 번진다 */
function canvasMat(night) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, k: { value: 0 }, n: { value: night ? 1 : 0 } },
    vertexShader:
      'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 u; uniform float t,k,n;
      float hill(float x, float f, float p){ return .5+.5*sin(x*f+p); }
      void main(){
        float r = distance(u, vec2(.5,.42));
        vec2 q = u + (u-vec2(.5,.42))*sin(r*26.-t*5.)*(.012+.03*k);
        vec3 day = mix(vec3(1.,.93,.72), vec3(.42,.78,1.), smoothstep(.3,1.,q.y));
        float sun = smoothstep(.115,.1,distance(q*vec2(1.,1.1),vec2(.72,.86)));
        day = mix(day, vec3(1.,.86,.32), sun);
        day = mix(day, vec3(.62,.88,.58), step(q.y,.36+.1*hill(q.x,7.,.4)));
        day = mix(day, vec3(.4,.76,.46), step(q.y,.24+.09*hill(q.x,9.,2.4)));
        day = mix(day, vec3(1.,.72,.82), step(distance(fract(q*vec2(6.,9.))-.5, vec2(0.)),.16)*step(q.y,.2));
        vec3 dark = mix(vec3(.42,.36,.78), vec3(.08,.08,.32), q.y);
        dark = mix(dark, vec3(1.,.93,.72), smoothstep(.13,.115,distance(q*vec2(1.,1.1),vec2(.66,.8))));
        dark = mix(dark, vec3(.24,.2,.5), step(q.y,.3+.2*step(.5,fract(q.x*5.))));
        vec3 c = mix(day, dark, n);
        c += .22*k*(.5+.5*sin(r*40.-t*8.));
        gl_FragColor = vec4(pow(c, vec3(2.1)),1.);
      }`,
  });
}

export class Painting extends Toy {
  /** o:{to:{x,y,z,yaw} 도착 자리, night: 밤 그림(돌아가는 액자), say, pit:{x,y,z,r} 이 섬에서 떨어지면 데려올 자리} */
  constructor(kit, o) {
    super(kit, o, { size: 6, aimY: 3 });
    this.mark = { icon: 'sparkle', label: o.night ? '돌아가는 그림' : '그림 속 나라' };
    this.part(kit.geo('paint-frame', () => frame(FRAME.w, FRAME.h)));
    this.mat = canvasMat(o.night);
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(FRAME.w, FRAME.h).translate(0, FRAME.h / 2 + 0.7, 0), this.mat);
    this.face.position.copy(this.pos);
    this.face.rotation.y = this.ry;
    this.level.scene.add(this.face);
    this.gl = this.halo(o.night ? 0xb79cff : 0xffe6a0, 11, 0.22, { y: 3.6, z: 0.6 });
    for (const s of [-1, 1])
      this.solid(new THREE.BoxGeometry(0.8, 8, 0.8).translate(0, 4, 0), { x: s * (FRAME.w / 2 + 0.35) });
    this.k = 0;
    this.cool = 0;
    this.wake = 70;
  }
  sim(dt, game) {
    this.cool -= dt;
    const p = game.player;
    const { pit } = this.o;
    if (
      pit &&
      p.state === 'play' &&
      !p.mounted &&
      p.pos.y < pit.y - 7 &&
      Math.hypot(p.pos.x - pit.x, p.pos.z - pit.z) < pit.r
    ) {
      p.bubbleTo(V(pit.x, pit.y + 1, pit.z), { msg: '앗, 그림 밖으로 떨어질 뻔했어!' });
    }
    const l = this.toLocal(p.pos);
    this.near = Math.hypot(l.x, l.z) < 7 && Math.abs(l.y) < 6;
    if (this.near)
      this.kit.tip(
        game,
        'paint' + !!this.o.night,
        this.o.night ? '이 그림으로 들어가면 성으로 돌아가!' : '그림이 물결쳐! 안으로 걸어 들어가 볼까?',
      );
    const inside = Math.abs(l.x) < FRAME.w / 2 && Math.abs(l.z) < 0.8 && l.y > -0.5 && l.y < FRAME.h;
    if (inside && this.cool <= 0 && p.state === 'play' && !p.mounted && !p.vehicle) this.enter(game);
  }
  enter(game) {
    this.cool = 2;
    const { to } = this.o;
    const p = game.player;
    p.pos.set(to.x, to.y + p.radius + 0.4, to.z);
    p.vel.set(0, 0, 0);
    p.ride.set(0, 0, 0);
    p.safe = [p.pos.clone()];
    p.invul = Math.max(p.invul, 1);
    p.facing = to.yaw + Math.PI;
    game.camera.yaw = to.yaw;
    game.camera.snap(p, this.level.physics);
    this.level.refresh();
    game.guide?.busy();
    game.renderer.flash(this.o.night ? 0xc8b0ff : 0xfff3c0, 1);
    game.audio.sfx('warp');
    this.kit.party(p.pos, 1);
    if (this.o.say) game.toast(this.o.say);
    this.finish(game, { coins: 5, again: 0, pos: p.pos.clone() });
  }
  draw(dt, t, game) {
    this.k = damp(this.k, this.near ? 1 : 0, 4, dt);
    // 카메라가 그림 바로 앞이나 뒤로 밀려나면 그림 면을 잠깐 비워 주인공이 보이게 한다
    const eye = this.toLocal((game ?? this.game_).camera.cam.position);
    this.face.visible = !(Math.abs(eye.x) < 6 && eye.y < 9 && eye.z < 1.4 && eye.z > -9);
    this.mat.uniforms.t.value = t;
    this.mat.uniforms.k.value = this.k;
  }
}
