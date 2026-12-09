// Film-style particle building blocks: turbulent fire/smoke textures and velocity-stretched
// spark streaks (instanced, camera-facing). Replaces point sprites that read as square pixels.
import * as THREE from 'three';
const cache = new Map();
const BAKED_KEYS=['fire0','smoke0','fire1','smoke1','fire2','smoke2','flare'];
let warming;
export function prewarmVfxTextures({fetcher=fetch}={}) {
  return warming??= (async()=>{
    try {
      const response=await fetcher(new URL('../assets/vfx/film-surfaces.rgba',import.meta.url));
      if(!response.ok)throw Error('VFX texture bundle unavailable');
      const bytes=new Uint8Array(await response.arrayBuffer()),header=new DataView(bytes.buffer,bytes.byteOffset,12),size=128,stride=size*size*4;
      if(bytes.length!==12+BAKED_KEYS.length*stride||header.getUint32(0)!==0x56465831||header.getUint32(4)!==size||header.getUint32(8)!==BAKED_KEYS.length)throw Error('Invalid VFX texture bundle');
      for(let i=0;i<BAKED_KEYS.length;i++)if(!cache.has(BAKED_KEYS[i]))cache.set(BAKED_KEYS[i],dataTexture(bytes.slice(12+i*stride,12+(i+1)*stride),size,size));
      return true;
    }catch{return false;}
  })();
}
function dataTexture(data,w,h){
  const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;
}

function hash(x, y, s) { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, oct = 5) { let a = .5, f = 1, t = 0; for (let i = 0; i < oct; i++) { t += a * vnoise(x * f, y * f, s + i * 13); f *= 2.03; a *= .5; } return t; }
// Domain-warped turbulence gives billowing, non-repeating structure instead of a smooth gradient.
function turb(x, y, s) { const qx = fbm(x + 1.7, y + 9.2, s), qy = fbm(x + 8.3, y + 2.8, s + 5); return fbm(x + 2.6 * qx, y + 2.6 * qy, s + 9); }

function bake(size, fn) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size * 2 - 1, v = (y + .5) / size * 2 - 1, r = Math.hypot(u, v);
    const [R, G, B, A] = fn(u, v, r, x / size * 3.2, y / size * 3.2);
    data.set([R, G, B, A], (y * size + x) * 4);
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}

/** variant 0..2 so adjacent puffs don't look cloned */
export function fireTexture(variant = 0) {
  const k = 'fire' + variant; if (cache.has(k)) return cache.get(k);
  const t = bake(128, (u, v, r, nx, ny) => {
    const n = turb(nx, ny, variant * 17 + 3), edge = Math.max(0, 1 - r * r * 1.05);
    const heat = Math.min(1, Math.max(0, (n * 1.35 - .25) * edge * 1.6));         // hot core, ragged tongues
    const a = Math.min(1, Math.pow(edge, .9) * (.2 + n * 1.25) * 1.05);
    // black body ramp: white-yellow -> orange -> deep red -> ember
    const r8 = 255, g8 = Math.round(60 + 195 * Math.pow(heat, 1.3)), b8 = Math.round(10 + 175 * Math.pow(heat, 3.2));
    return [r8, g8, b8, Math.round(255 * a * a * (1.25 - .25 * a))];
  });
  cache.set(k, t); return t;
}
export function smokeTexture(variant = 0) {
  const k = 'smoke' + variant; if (cache.has(k)) return cache.get(k);
  const t = bake(128, (u, v, r, nx, ny) => {
    const n = turb(nx, ny, variant * 23 + 41), edge = Math.max(0, 1 - r * r);
    const lit = .22 + .55 * (1 - Math.min(1, (u * -.5 + v * -.7 + .6) * .6)) * n;  // lit from above, billow shading
    const a = Math.min(1, Math.pow(edge, 1.1) * (n * 1.5 - .1));
    const c = Math.round(255 * Math.min(1, lit));
    return [c, Math.round(c * .96), Math.round(c * .92), Math.round(255 * Math.max(0, a))];
  });
  cache.set(k, t); return t;
}
export function flareTexture() {
  if (cache.has('flare')) return cache.get('flare');
  const t = bake(128, (u, v, r) => {
    const core = Math.exp(-r * r * 9), halo = Math.exp(-r * 3.2) * .35;
    const star = Math.exp(-Math.abs(u) * 26) * Math.exp(-Math.abs(v) * 2.2) + Math.exp(-Math.abs(v) * 26) * Math.exp(-Math.abs(u) * 2.2);
    const a = Math.min(1, core + halo * .6 + star * .8) * Math.max(0, 1 - r * r);
    return [255, Math.round(205 + 50 * core), Math.round(130 + 120 * core), Math.round(255 * a)];
  });
  cache.set('flare', t); return t;
}
function streakTexture() {
  if (cache.has('streak')) return cache.get('streak');
  const w = 64, h = 16, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + .5) / w, v = (y + .5) / h * 2 - 1;
    const along = Math.pow(u, 1.6);                                   // bright head at u=1, fading tail
    const across = Math.exp(-v * v * 5.5), head = Math.exp(-Math.pow((u - .94) * 9, 2));
    const edge=Math.sin(Math.PI*x/(w-1))*Math.sin(Math.PI*y/(h-1));
    const a = Math.min(1, along * across + head * across)*Math.pow(Math.max(0,edge),.65);
    data.set([255, Math.round(215 + 40 * head), Math.round(150 + 105 * head), Math.round(255 * a)], (y * w + x) * 4);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  cache.set('streak', t); return t;
}

const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _p = new THREE.Vector3();
const _c = new THREE.Color();

/** GPU-instanced spark streaks: stretched along velocity, cooling white -> orange -> red, bouncing on ground. */
export class SparkStreaks {
  constructor(scene, ground, capacity = 192) {
    this.n = capacity; this.ground = ground;
    this.pos = new Float32Array(capacity * 3); this.vel = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity); this.max = new Float32Array(capacity); this.size = new Float32Array(capacity); this.drag = new Float32Array(capacity);
    this.cursor = 0;
    const geo = new THREE.PlaneGeometry(1, 1).translate(-.5, 0, 0);     // origin at the tail end, +x is the head
    const mat = new THREE.MeshBasicMaterial({ map: streakTexture(), vertexColors: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
    this.mesh = new THREE.InstancedMesh(geo, mat, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'Spark streaks';
    this.mesh.count = capacity; scene.add(this.mesh);
    _m.makeScale(0, 0, 0); for (let i = 0; i < capacity; i++) this.mesh.setMatrixAt(i, _m);
  }
  emit(p, v, life = .5, size = .035, drag = 1.2) {
    const i = this.cursor++ % this.n, j = i * 3;
    this.pos[j] = p.x; this.pos[j + 1] = p.y; this.pos[j + 2] = p.z;
    this.vel[j] = v.x; this.vel[j + 1] = v.y; this.vel[j + 2] = v.z;
    this.life[i] = this.max[i] = life; this.size[i] = size; this.drag[i] = drag;
  }
  burst(at, count, speed, spread = 1, up = .6, life = .45, size = .035) {
    for (let n = 0; n < count; n++) {
      const a = Math.random() * 6.2832, e = (Math.random() - .25) * spread, s = speed * (.35 + Math.random() * .9);
      _p.set(Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s * .9 + up * s * .5, Math.sin(a) * Math.cos(e) * s);
      this.emit(at, _p, life * (.5 + Math.random() * .8), size * (.7 + Math.random() * .8));
    }
  }
  update(dt, camera) {
    let live = false; const cam = camera.position;
    for (let i = 0; i < this.n; i++) {
      const j = i * 3;
      if (this.life[i] <= 0) { if (this.life[i] > -9) { _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); this.life[i] = -10; } continue; }
      live = true; this.life[i] -= dt;
      const d = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[j] *= d; this.vel[j + 2] *= d; this.vel[j + 1] = this.vel[j + 1] * d - 9.8 * dt;
      for (let a = 0; a < 3; a++) this.pos[j + a] += this.vel[j + a] * dt;
      const g = this.ground(this.pos[j], this.pos[j + 2]) + .02;
      if (this.pos[j + 1] < g) { this.pos[j + 1] = g; this.vel[j + 1] = Math.abs(this.vel[j + 1]) * .32; this.vel[j] *= .6; this.vel[j + 2] *= .6; if (Math.random() < .35) this.life[i] *= .5; }
      const t = Math.max(0, this.life[i]) / this.max[i], speed = Math.hypot(this.vel[j], this.vel[j + 1], this.vel[j + 2]);
      _x.set(this.vel[j], this.vel[j + 1], this.vel[j + 2]);
      if (speed < .01) _x.set(1, 0, 0); else _x.divideScalar(speed);
      _p.set(this.pos[j], this.pos[j + 1], this.pos[j + 2]);
      _z.copy(cam).sub(_p).normalize(); _y.crossVectors(_z, _x);
      if (_y.lengthSq() < 1e-6) _y.set(0, 1, 0); _y.normalize(); _z.crossVectors(_x, _y);
      const len = Math.max(.05, speed * .045) * (.4 + .6 * t), wid = this.size[i] * (.4 + .6 * t);
      _m.makeBasis(_x.multiplyScalar(len), _y.multiplyScalar(wid), _z); _m.setPosition(_p);
      this.mesh.setMatrixAt(i, _m);
      // heat: white-hot -> orange -> dull red as it cools
      _c.setRGB(1.5 * (.35 + .65 * t) + .3, 1.0 * t * t + .12, .35 * t * t * t); this.mesh.setColorAt(i, _c);
    }
    this.mesh.visible = live;
    if (live) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
  }
}

// ---- Organic blade light. Procedural shader instead of a flat textured strip: the leading rim is
// white-hot and razor thin, the smear behind it is torn by streak noise and dissolves as it ages.
const GLSL_NOISE = `
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
/** Crescent cut. uv.x runs along the arc, uv.y across it (1 = leading rim). uProg 0..1 is the sweep + fade clock. */
export function arcLightMaterial(col = 0xffc870, hot = 0xfff3d2) {
  return new THREE.ShaderMaterial({
    uniforms: { uProg: { value: 0 }, uAlpha: { value: 1 }, uSeed: { value: Math.random() * 40 }, uCol: { value: new THREE.Color(col) }, uHot: { value: new THREE.Color(hot) } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;uniform float uProg,uAlpha,uSeed;uniform vec3 uCol,uHot;${GLSL_NOISE}
    void main(){
      float u=vUv.x,v=vUv.y;
      float head=uProg*1.35-.08, behind=head-u;
      float lead=smoothstep(-.03,.03,behind);                       // crisp front, nothing ahead of the blade
      float tail=exp(-max(behind,0.)*2.9);                          // long fading wake
      float life=1.-smoothstep(.5,1.,uProg);
      float rim=pow(v,4.5), smear=pow(v,1.3)*(1.-pow(v,5.));
      float st=vn(vec2(u*4.+uSeed,v*34.))*.6+vn(vec2(u*11.-uSeed,v*88.))*.4;   // streaks run along the sweep, not blotches
      float tear=smoothstep(.18,.85,st+tail*.45-.3);
      float taper=pow(sin(3.14159*clamp(u,0.,1.)),.55);
      float a=lead*tail*taper*(rim*1.4+smear*1.05*mix(.5,1.,tear))*life*uAlpha;
      vec3 c=mix(uCol,uHot,clamp(rim*1.5,0.,1.));
      gl_FragColor=vec4(c*1.9,a);
      #include <colorspace_fragment>
    }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  });
}
/** Motion ribbon between two blade points. uv.x = age (0 newest .. 1 oldest), uv.y = 0 mid-blade .. 1 tip. */
export function bladeRibbonMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uAlpha: { value: 1 }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;uniform float uAlpha,uTime;${GLSL_NOISE}
    void main(){
      float u=vUv.x,v=vUv.y;
      float fade=pow(1.-u,1.7)*smoothstep(0.,.03,1.-u);
      float rim=pow(v,3.4), glow=pow(v,1.2)*(1.-pow(v,7.));
      float st=vn(vec2(u*22.-uTime*3.,v*7.))*.6+vn(vec2(u*60.+uTime*2.,v*19.))*.4;
      float a=fade*(rim*1.35+glow*.5*smoothstep(.2,.8,st+.25))*uAlpha;
      vec3 c=mix(vec3(1.,.72,.30),vec3(1.,.95,.80),clamp(rim*1.6+fade*.3,0.,1.));
      gl_FragColor=vec4(c*1.3,a);
      #include <colorspace_fragment>
    }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  });
}
