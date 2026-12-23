// 렌더러 + 후처리(블룸 → 톤매핑/컬러그레이딩/비네트). 품질 단계: low | medium | high
import * as THREE from 'three';
import { EffectComposer, RenderPass, UnrealBloomPass, ShaderPass } from 'three-addons';

const Q = {
  low: { pr: 1, bloom: false, shadow: 1024, msaa: 0, grass: 0.35 },
  medium: { pr: 1.35, bloom: true, shadow: 1536, msaa: 2, grass: 0.7 },
  high: { pr: 2, bloom: true, shadow: 2048, msaa: 4, grass: 1 },
};
const FinalShader = {
  uniforms: {
    tDiffuse: { value: null }, uExposure: { value: 1 }, uSat: { value: 1.0 }, uContrast: { value: 1.04 },
    uLift: { value: new THREE.Color(0x000000) }, uGain: { value: new THREE.Color(0xffffff) }, uVig: { value: 0.28 },
    uFlash: { value: new THREE.Color(0xffffff) }, uFlashA: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: /* glsl */`
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uExposure, uSat, uContrast, uVig, uFlashA; uniform vec3 uLift, uGain, uFlash;
    // 채도를 지키는 부드러운 숄더 톤매핑 (Khronos PBR Neutral 계열)
    vec3 tone(vec3 c){ float s = .58, p = max(c.r, max(c.g, c.b)); if (p < s) return c; float d = 1. - s; float np = 1. - d*d/(p + d - s); c *= np/p; float g = 1. - 1./(0.2*(p-np)+1.); return mix(c, vec3(np), g); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb * uExposure;
      c = c * uGain + uLift * (1. - clamp(c, 0., 1.));
      float l = dot(c, vec3(.2126,.7152,.0722)); c = max(mix(vec3(l), c, uSat), 0.);
      c = tone(c);
      c = clamp((c - .18) * uContrast + .18, 0., 1.);
      vec2 q = vUv - .5; c *= 1. - uVig * smoothstep(.25, .95, dot(q, q) * 2.2);
      c = mix(c, uFlash, uFlashA);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1./2.4)) - .055, step(.0031308, c));
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453) - .5) / 255.;
      gl_FragColor = vec4(c, 1.);
    }`,
};
export class Renderer {
  constructor(canvas, quality = 'high') {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.toneMapping = THREE.NoToneMapping;
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; // sRGB 인코딩은 FinalShader에서
    this.camera = null; this.scene = null;
    this.setQuality(quality);
    addEventListener('resize', () => this.resize());
  }
  get q() { return Q[this.quality]; }
  setQuality(name) { this.quality = Q[name] ? name : 'high'; this._build(); }
  _build() {
    const q = this.q;
    this.composer?.dispose?.(); this.bloom?.dispose?.(); this.final?.dispose?.();
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.msaa });
    this.composer = new EffectComposer(this.gl, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloom = null;
    if (q.bloom) { this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.7, 1.0); this.composer.addPass(this.bloom); }
    const old = this.final?.uniforms;
    this.final = new ShaderPass(FinalShader);
    if (old) for (const k in old) if (k !== 'tDiffuse') this.final.uniforms[k].value = old[k].value;
    this.composer.addPass(this.final); if (this.bloom && this._bloom) { this.bloom.strength = this._bloom[0]; this.bloom.threshold = this._bloom[1]; }
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, this.q.pr);
    this.gl.setPixelRatio(pr); this.gl.setSize(w, h, false);
    this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
    if (this.camera) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  }
  setView(scene, camera) { this.scene = scene; this.camera = camera; this.renderPass.scene = scene; this.renderPass.camera = camera; this.resize(); }
  /** grade: {exposure,saturation,contrast,lift,gain,vignette,bloom,bloomThreshold} */
  setGrade(g = {}) {
    const u = this.final.uniforms;
    u.uExposure.value = g.exposure ?? 1; u.uSat.value = g.saturation ?? 1.0; u.uContrast.value = g.contrast ?? 1.04;
    u.uLift.value = new THREE.Color(g.lift ?? 0x000000); u.uGain.value = new THREE.Color(g.gain ?? 0xffffff); u.uVig.value = g.vignette ?? 0.28;
    this._bloom = [g.bloom ?? 0.32, g.bloomThreshold ?? 1.0];
    if (this.bloom) { this.bloom.strength = this._bloom[0]; this.bloom.threshold = this._bloom[1]; }
  }
  flash(color, a) { this.final.uniforms.uFlash.value.set(color); this.final.uniforms.uFlashA.value = a; }
  /** 섬광은 게임 시간으로 사그라든다 */
  update(dt) { const f = this.final.uniforms.uFlashA; if (f.value > 0) f.value = Math.max(0, f.value - dt * 1.8); }
  render(dt) {
    this.composer.render(dt);
  }
}
