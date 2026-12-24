// 렌더러 + 후처리(블룸 → 톤매핑/컬러그레이딩/비네트). 품질 단계: low | medium | high
import * as THREE from 'three';
import { EffectComposer, RenderPass, UnrealBloomPass, ShaderPass } from 'three-addons';
import { U } from '../gfx/materials.js';

/**
 * pr: 픽셀 비율 상한, pixels: 총 픽셀 상한, shadow: 그림자맵 크기(0=끔), grass: 풀 양,
 * view: 시야(숨김 거리·안개) 배율, speck: 크기/거리가 이보다 작은 물건은 생략, cheap: 액체를 단순하게
 */
const Q = {
  // 옛 기기에서 low도 버거울 때만 자동으로 쓴다. 설정에는 나오지 않는다
  mini: { pr: 0.62, pixels: 0.45e6, bloom: false, shadow: 0, msaa: 0, grass: 0.12, view: 0.52, speck: 0.018, cheap: true },
  low: { pr: 0.85, pixels: 0.8e6, bloom: false, shadow: 0, msaa: 0, grass: 0.3, view: 0.64, speck: 0.014, cheap: true },
  medium: { pr: 1.35, pixels: 1.6e6, bloom: true, shadow: 1536, msaa: 2, grass: 0.7, view: 1, speck: 0.005, cheap: false },
  high: { pr: 2, pixels: 3.5e6, bloom: true, shadow: 2048, msaa: 4, grass: 1, view: 1, speck: 0.003, cheap: false },
};
const DOWN = { high: 'medium', medium: 'low' };
export const UP = { mini: 'low', low: 'medium', medium: 'high' };
/** 기기만 보고 정하는 첫 품질. 옛 브라우저(src/compat/old.js)는 기기도 오래됐으므로 가장 가볍게 시작한다 */
const isOld = () => document.documentElement.classList.contains('old');
export const down = (name) => DOWN[name] ?? (isOld() ? 'mini' : name);
export const deviceQuality = () => (isOld() ? 'low' : matchMedia('(pointer: coarse)').matches ? 'medium' : 'high');

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null },
    uExposure: { value: 1 },
    uSat: { value: 1.0 },
    uContrast: { value: 1.04 },
    uLift: { value: new THREE.Color(0x000000) },
    uGain: { value: new THREE.Color(0xffffff) },
    uVig: { value: 0.28 },
    uFlash: { value: new THREE.Color(0xffffff) },
    uFlashA: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: /* glsl */ `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uExposure, uSat, uContrast, uVig, uFlashA; uniform vec3 uLift, uGain, uFlash;
    // 채도를 지키는 부드러운 숄더 톤매핑 (Khronos PBR Neutral 계열)
    // 햇빛 받은 밝은 땅이 하얗게 뜨지 않게 중간 밝기부터 천천히 누른다. 어두운 색은 그대로라 밤 세상은 달라지지 않는다
    vec3 tone(vec3 c){ float s = .46, p = max(c.r, max(c.g, c.b)); if (p < s) return c; float d = 1. - s; float np = 1. - d*d/(p + d - s); c *= np/p; float g = 1. - 1./(0.12*(p-np)+1.); return mix(c, vec3(np), g); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb * uExposure;
      c = c * uGain + uLift * (1. - clamp(c, 0., 1.));
      // 대비는 톤매핑 앞에서: 밝은 쪽이 잘리지 않고 부드럽게 눌린다. 밝고 옅은 색일수록 채도를 더 준다
      c = max((c - .18) * uContrast + .18, 0.);
      float l = dot(c, vec3(.2126,.7152,.0722)), hi = max(c.r, max(c.g, c.b));
      float pale = min(c.r, min(c.g, c.b)) / max(hi, 1e-4);
      c = max(mix(vec3(l), c, uSat * (1.05 + .4 * pale * smoothstep(.2, .8, l))), 0.);
      c = clamp(tone(c), 0., 1.);
      vec2 q = vUv - .5; c *= 1. - uVig * smoothstep(.25, .95, dot(q, q) * 2.2);
      c = mix(c, uFlash, uFlashA);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1./2.4)) - .055, step(.0031308, c));
      c = mix(c, c * c * (3. - 2. * c), .16); // 눈에 보이는 밝기에서 살짝 S자: 그늘은 깊게, 밝은 곳은 또렷하게
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453) - .5) / 255.;
      gl_FragColor = vec4(c, 1.);
    }`,
};
/**
 * 번짐에 넣을 밝은 곳 고르기. 햇빛 받은 넓은 땅은 밝기가 1 언저리이고 빛나는 재질(glow)은 1.45배로 나온다.
 * 문턱을 부드럽게 두어 빛나는 것만 번지고, 땅 전체가 뿌옇게 뜨는 일은 없게 한다.
 */
const BRIGHT = /* glsl */ `
  uniform sampler2D tDiffuse; uniform float luminosityThreshold; varying vec2 vUv;
  void main() {
    vec4 c = texture2D(tDiffuse, vUv);
    float v = mix(dot(c.rgb, vec3(.2126, .7152, .0722)), max(c.r, max(c.g, c.b)), .65);
    gl_FragColor = vec4(min(c.rgb, vec3(4.)), 1.) * smoothstep(luminosityThreshold, luminosityThreshold + .45, v);
  }`;

/** 밝기를 넉넉히 담는 화면(half float)에 그릴 수 있는가. 못 그리면 까만 화면이 되므로 옛 기기에서는 먼저 물어본다 */
function canHalf(gl) {
  const tex = gl.createTexture();
  const fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 4, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.deleteFramebuffer(fb);
  gl.deleteTexture(tex);
  return ok;
}

export class Renderer {
  constructor(canvas, quality = 'high') {
    this.gl = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.toneMapping = THREE.NoToneMapping;
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; // sRGB 인코딩은 FinalShader에서
    this.hdr = isOld() && !canHalf(this.gl.getContext()) ? THREE.UnsignedByteType : THREE.HalfFloatType;
    this.camera = null;
    this.scene = null;
    /** 품질이 바뀌면 불린다 (이미 만든 월드에도 새 품질을 적용하도록 Game이 넣는다) */
    this.onQuality = null;
    this.setQuality(quality);
    addEventListener('resize', () => this.resize());
  }
  get q() {
    return Q[this.quality];
  }
  setQuality(name) {
    this.quality = Q[name] ? name : 'high';
    U.uCheap.value = this.q.cheap ? 1 : 0;
    this._build();
    this.onQuality?.(this.q);
  }
  /** 화면 크기에 맞는 픽셀 비율. 큰 모니터에서도 총 픽셀 수가 상한을 넘지 않는다 */
  _ratio(w, h) {
    return Math.min(devicePixelRatio || 1, this.q.pr, Math.sqrt(this.q.pixels / Math.max(1, w * h)));
  }
  _samples(w, h) {
    const pr = this._ratio(w, h);
    return w * h * pr * pr > 2e6 ? Math.min(2, this.q.msaa) : this.q.msaa;
  }
  _build() {
    const q = this.q;
    this.composer?.dispose?.();
    this.bloom?.dispose?.();
    this.final?.dispose?.();
    this.samples = this._samples(innerWidth, innerHeight);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: this.hdr, samples: this.samples });
    this.composer = new EffectComposer(this.gl, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloom = null;
    if (q.bloom) {
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.7, 1.0);
      this.bloom.materialHighPassFilter.fragmentShader = BRIGHT;
      this.composer.addPass(this.bloom);
    }
    const old = this.final?.uniforms;
    this.final = new ShaderPass(FinalShader);
    if (old) for (const k in old) if (k !== 'tDiffuse') this.final.uniforms[k].value = old[k].value;
    this.composer.addPass(this.final);
    this._applyBloom();
    this.resize();
  }
  _applyBloom() {
    if (!this.bloom || !this._bloom) return;
    this.bloom.strength = this._bloom[0];
    this.bloom.threshold = this._bloom[1];
  }
  resize() {
    const w = innerWidth;
    const h = innerHeight;
    if (w < 1 || h < 1) return;
    if (this._samples(w, h) !== this.samples) return this._build();
    const pr = this._ratio(w, h);
    this.gl.setPixelRatio(pr);
    this.gl.setSize(w, h, false);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    if (this.camera) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }
  setView(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.renderPass.scene = scene;
    this.renderPass.camera = camera;
    this.resize();
  }
  /** grade: {exposure,saturation,contrast,lift,gain,vignette,bloom,bloomThreshold} */
  setGrade(g = {}) {
    const u = this.final.uniforms;
    u.uExposure.value = g.exposure ?? 1;
    u.uSat.value = g.saturation ?? 1.0;
    u.uContrast.value = g.contrast ?? 1.04;
    u.uLift.value = new THREE.Color(g.lift ?? 0x000000);
    u.uGain.value = new THREE.Color(g.gain ?? 0xffffff);
    u.uVig.value = g.vignette ?? 0.28;
    this._bloom = [g.bloom ?? 0.32, g.bloomThreshold ?? 1.0];
    this._applyBloom();
  }
  /**
   * 커튼 뒤에서 할 일: 숨은 물체까지 셰이더를 미리 컴파일하고, 정점 데이터를 한 번 올려 둔다.
   * 처음 보는 물체가 나올 때 멈칫하지 않게 한다. extra: 아직 씬에 없는 재질을 담은 물체 목록
   */
  async warmUp(scene, camera, extra = []) {
    const g = new THREE.Group();
    if (extra.length) g.add(...extra);
    scene.add(g);
    const seen = [];
    let rt = null;
    try {
      if (this.gl.getContext().getExtension('KHR_parallel_shader_compile')) {
        const limit = new Promise((ok) => setTimeout(ok, 5000));
        await Promise.race([this.gl.compileAsync(scene, camera), limit]);
      }
      scene.traverse((o) => {
        if (o.isLight) return;
        seen.push([o, o.visible, o.frustumCulled]);
        o.visible = true;
        o.frustumCulled = false;
      });
      rt = new THREE.WebGLRenderTarget(8, 8, { type: this.hdr });
      const prev = this.gl.getRenderTarget();
      this.gl.setRenderTarget(rt);
      this.gl.render(scene, camera);
      this.gl.setRenderTarget(prev);
    } catch (e) {
      console.warn('미리 준비하기 실패(계속 진행):', e);
    } finally {
      for (const [o, visible, culled] of seen) {
        o.visible = visible;
        o.frustumCulled = culled;
      }
      rt?.dispose();
      scene.remove(g);
    }
  }
  flash(color, a) {
    this.final.uniforms.uFlash.value.set(color);
    this.final.uniforms.uFlashA.value = a;
  }
  /** 섬광은 게임 시간으로 사그라든다 */
  update(dt) {
    const f = this.final.uniforms.uFlashA;
    if (f.value > 0) f.value = Math.max(0, f.value - dt * 1.8);
  }
  render(dt) {
    this.composer.render(dt);
  }
}
