// The square on its feast day: a night over it, one lamp with a shadow that is three lamps, ten strings of bulbs worked out in the shader, what the lens sees, and a tray in red light.
import * as T from 'three';
import { Corn } from './corn-world.js';
import { Crowd } from './crowd.js';
import { FALLEN, HIGH, HOLES, HOOKS, LENS, LOOSE, MAST, PAN, ROUND, SAG, SHE, STALLS, WORK } from './fair-map.js';
import { Boy, Girl } from './kids.js';
import { PI, V, air, clamp, lerp, noise, soft, spark } from './kit.js';
import { dice, phone } from './load.js';
import { Plaza } from './plaza.js';
import { Ride } from './ride.js';
import { World } from './world.js';

const { atan2, cos, exp, hypot, min, sin } = Math, away = (a, b) => Math.abs(atan2(sin(a - b), cos(a - b))), FEET = 18, DEEP = -40, HOT = 3; // DEEP: how far below the square the dark room lies. HOT: the layer only the lens and the lamps see: her own head
/** What the one lamp with a shadow can be. */
export const LAMPS = {
  mast: { pos: V(...MAST), to: V(MAST[0] + .5, 0, MAST[2] - .6), color: 0xffcf8e, wide: 1.2, k: .30, near: .6, bias: -.0004 },
  work: { pos: V(...WORK), to: V(0, 1.2, -8.6), color: 0xfff0d6, wide: .66, k: .24, near: .5, bias: -.0004 },
  fallen: { pos: V(...FALLEN), to: V(.8, 2.1, 14), color: 0xffecc8, wide: .80, k: .19, near: .35, bias: -.0003 },
};

/** Each string is a line of light from the top of the mast to its hook. And under everybody's feet it is a little darker. */
const STRUNG = /* glsl */`uniform vec4 fHook[ 10 ], fFeet[ ${FEET} ]; uniform vec3 fTop, fWarm; varying vec3 vF;
vec3 strung( vec3 n ) { vec3 s = vec3( 0. );
  for ( int i = 0; i < 10; i ++ ) { vec4 h = fHook[ i ]; if ( h.w < .002 ) continue; vec3 d = h.xyz - fTop; float t = clamp( dot( vF - fTop, d ) / dot( d, d ), .04, .97 ); vec3 l = fTop + d * t - vF; l.y -= ${(4 * SAG).toFixed(2)} * t * ( 1. - t ); float e = dot( l, l ) + .2, r = inversesqrt( e ); s += fWarm * h.w * ( .26 + .74 * max( 0., dot( n, l ) * r ) ) * r / ( 1. + .03 * e ); }
  return s * ( 1. - .97 * step( length( vF.xz - vec2( ${ROUND.x.toFixed(2)}, ${ROUND.z.toFixed(2)} ) ), ${(ROUND.r + .06).toFixed(2)} ) * step( vF.y, ${(ROUND.floor - .03).toFixed(2)} ) ); }
float feet() { float k = 1.; if ( vF.y < .05 && vF.y > -.3 ) for ( int i = 0; i < ${FEET}; i ++ ) { vec2 d = vF.xz - fFeet[ i ].xy; k *= 1. - fFeet[ i ].z * exp( - dot( d, d ) * fFeet[ i ].w ); } return k; }`;

export class Fair {
  static needs = [Plaza.needs, Ride.needs, Crowd.needs, Boy.needs, { tex: ['j-photo'] }];
  constructor(renderer, assets) {
    const { models, tex } = assets; Object.assign(this, { renderer, models, tex, time: 0, storm: 0, dawn: 0, gloom: .5, job: 'mast', level: 1, bolt: 0, lens: 0, moon: 1, red: 0, burns: 1, hush: 1, stuck: null, lies: null }); air.uNoise.value ??= noise(); // job: which of LAMPS burns, or null. burns: how bright the bulbs are all together. hush: how much of the light between the boards is left. lens: 1 there is a picture in the lens. red: the dark room. lies: where a lantern lies on the ground and burns
    const s = this.scene = new T.Scene(); this.fog = s.fog = new T.FogExp2(0x0b0d14, .011); s.background = new T.Color(0x04070c); World.prototype.lights.call(this);
    this.torch.shadow.camera.layers.enable(HOT); const b = this.boltLight; b.color.set(0xfff4e0); b.target.position.set(0, 1, -8.4); b.position.copy(b.target.position).addScaledVector(V(PAN[0], 1.25, PAN[2] + 8.4).normalize(), 20); Object.assign(b.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 40 }); b.shadow.camera.updateProjectionMatrix(); b.shadow.camera.layers.enable(HOT);
    this.sky.color.set(0x8fa6d6); this.sky.groundColor.set(0x2a1d12); this.face.color.set(0xffe2b8); this.pool.forEach((p, i) => { p.distance = [12, 7, 6, 4][i]; p.color.set([0xffb060, 0xfff0d6, 0xff7a30, 0xffb764][i]); p.position.set(...[[ROUND.x, 3.7, ROUND.z], [0, 1.7, -6.2], [STALLS.food[0] - .3, 1, STALLS.food[1]], [0, 2, 0]][i]); }); // the merry-go-round, what the group throws back at the camera, embers, a lantern in somebody's hand
    this.u = { ...air, uGo: { value: 0 }, uMoon: { value: V(.30, .47, 1).normalize() }, uMoonK: { value: .8 }, uBolt: { value: new T.Vector2(0, 1) } }; Corn.prototype.dome.call(this);
    this.f = { fHook: { value: HOOKS.map(h => new T.Vector4(...h, 0)) }, fTop: { value: V(...MAST) }, fWarm: { value: V(1, .60, .27) }, fFeet: { value: Array.from({ length: FEET }, () => new T.Vector4(99, 99, 0, 9)) } };
    this.plaza = new Plaza(assets); this.ride = new Ride(assets); this.crowd = new Crowd(assets); this.boy = new Boy(assets); this.girl = new Girl(assets); s.add(this.plaza.g, this.ride.g, this.crowd.g, this.boy.g, this.girl.g); const neck = this.neck = new T.Mesh(new T.SphereGeometry(1, 20, 12), new T.MeshStandardMaterial({ color: 0x8a5a40, roughness: .7 })); neck.scale.set(.062, .016, .056); neck.position.set(0, -.030, .004); neck.receiveShadow = true; this.girl.B.neck.add(neck); /* what she sees in her collar when she looks down: her head is not drawn for her */ this.breaks(); s.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) this.lit(m); }); this.headed(false);
    this.frame = { x: 0, y: 1.52, z: SHE[1] - 1.4, fov: 52 }; this.glass(); this.rays(); this.dust(); this.tray(); this.pm = new T.PMREMGenerator(renderer);
  }
  /** A lamp without a pattern: the edge is soft and that is all. */
  beam() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 2, 64, 64, 63); for (const [s, v] of [[0, 255], [.6, 238], [.86, 160], [1, 0]]) f.addColorStop(s, `rgb(${v},${v},${v})`); g.fillStyle = f; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  /** Adds the light of the bulbs to a material, and keeps what it does already. */
  lit(m) {
    if (!m?.isMeshStandardMaterial || m.userData.strung) return m; m.userData.strung = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, this.f); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\nw = instanceMatrix * w;\n#endif\nvF = ( modelMatrix * w ).xyz; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + STRUNG).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float k = feet(); reflectedLight.indirectDiffuse += strung( inverseTransformDirection( normal, viewMatrix ) ) * BRDF_Lambert( material.diffuseContribution ); reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; }'); };
    m.customProgramCacheKey = () => 'strung ' + key; m.needsUpdate = true; return m;
  }
  /** Brass and eyes: the night, with ten strings of light in it. */
  reflections() {
    const s = new T.Scene(); s.add(this.sky_.clone()); const m = new T.MeshBasicMaterial({ color: new T.Color(9, 5.2, 2.2) }), g = new T.SphereGeometry(.10, 6, 5), at = V(0, 1.3, -5); for (const line of this.plaza.strings) for (const p of line) { const o = new T.Mesh(g, m); o.position.copy(p).sub(at); s.add(o); }
    const land = new T.Mesh(new T.CircleGeometry(60, 24).rotateX(-PI / 2).translate(0, -1.3, 0), new T.MeshBasicMaterial({ color: 0x2c1d10 })); s.add(land); this.scene.environment = this.pm.fromScene(s, 0, .1, 400, { size: 128 }).texture; this.scene.environmentIntensity = .5; this.pm.dispose(); g.dispose(); m.dispose();
  }
  /** Her own head: only the lens and the lamps see it, or everybody does. */
  headed(on) { this.girl.head.traverse(o => o.layers.set(on ? 0 : HOT)); this.neck.visible = !on; }
  /** The powder goes off. */
  flash(k = 1) { this.bolt = k; this.aims(false); this.boltLight.shadow.needsUpdate = true; }
  /** The one light from far away is the powder over the camera, or the moon that shines under the merry-go-round from behind. */
  aims(moon) { const b = this.boltLight; if (this.moons === moon) return; this.moons = moon; b.color.set(moon ? 0x9db6ea : 0xfff4e0); if (moon) { b.target.position.set(ROUND.x, .5, ROUND.z); b.position.copy(b.target.position).addScaledVector(this.u.uMoon.value, 20); } else { b.target.position.set(0, 1, -8.4); b.position.copy(b.target.position).addScaledVector(V(PAN[0], 1.25, PAN[2] + 8.4).normalize(), 20); } b.target.updateMatrixWorld(); }

  // ---------- the lens -------------------------------------------------------------------------------------------------------------------
  /** She sees them small and upside down in it, the way the plate does. frame: where the lens looks and how wide. stuck: { from, to, fov } the lens looks from somewhere else, into an eye for one. lid: 1 = that eye is shut */
  glass() {
    const n = phone ? 256 : 512; this.seen = new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, samples: phone ? 0 : 2 }); this.eye = new T.PerspectiveCamera(52, 1, .04, 60); this.eye.layers.enable(HOT);
    this.ride.glass.material = this.brass = new T.ShaderMaterial({ uniforms: { uSeen: { value: this.seen.texture }, uOn: { value: 0 }, uLamp: { value: 0 }, uLid: { value: 0 }, uRed: { value: 0 } }, vertexShader: 'varying vec2 v; varying vec3 n, e; void main() { v = uv; vec4 p = modelViewMatrix * vec4( position, 1. ); n = normalMatrix * normal; e = - p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: /* glsl */`uniform sampler2D uSeen; uniform float uOn, uLamp, uLid; varying vec2 v; varying vec3 n, e;
      void main() { vec2 q = v * 2. - 1.; float r = length( q ), side = 1. - max( 0., dot( normalize( n ), normalize( e ) ) ); 
        vec2 A = vec2( .974, - .225 ), B = vec2( .225, .974 ), C = vec2( - .155, .105 ), p = vec2( dot( q - C, A ), dot( q - C, B ) ); /* his eye lies aslant in it. Shut: above and below, his own skin is drawn over it */ float open = .37 * sqrt( max( 0., 1. - p.x * p.x / .58 ) ), y = p.y + sign( p.y ) * uLid * open * smoothstep( .95, .1, abs( p.y ) );
        vec2 d = - ( C + A * p.x + B * y ) * ( .70 + .26 * r * r ); /* upside down, and it bulges */
        vec3 c = vec3( texture2D( uSeen, d * .506 + .5 ).r, texture2D( uSeen, d * .5 + .5 ).g, texture2D( uSeen, d * .494 + .5 ).b ) * uOn * smoothstep( 1.02, .74, r ) * 1.15 * ( 1. - .85 * uLid * min( 1., open * 9. ) * exp( - abs( p.y ) * 42. ) );
        c += vec3( .010, .012, .022 ) + vec3( .05, .035, .09 ) * side; /* old glass is never quite clear */ c += vec3( 1., .93, .80 ) * uLamp * ( 1.1 * exp( - dot( q - vec2( .46, .42 ), q - vec2( .46, .42 ) ) * 260. ) + .16 * exp( - dot( q + vec2( .36, .30 ), q + vec2( .36, .30 ) ) * 340. ) ); gl_FragColor = vec4( c, 1. ); }` });
  }
  /** Draws what the lens sees, before the picture itself. */
  look() {
    if (!this.lens) return; const { renderer: r, eye, stuck } = this; if (stuck) { eye.position.copy(stuck.from); eye.lookAt(stuck.to); eye.fov = stuck.fov; } else { eye.position.set(LENS[0], LENS[1] + .02, LENS[2] - .06); eye.lookAt(this.frame.x, this.frame.y, this.frame.z); eye.fov = this.frame.fov; } eye.updateProjectionMatrix();
    const hid = [this.ride.camera, this.shafts, this.motes].map(o => [o, o.visible]), auto = r.shadowMap.autoUpdate; for (const [o] of hid) o.visible = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.seen); r.render(this.scene, eye); r.setRenderTarget(null); r.shadowMap.autoUpdate = auto; for (const [o, v] of hid) o.visible = v;
  }

  // ---------- under the merry-go-round ----------------------------------------------------------------------------------------------------
  /** Where he looks in, three boards are broken off above the knee, as wide as his shoulders. The lamp and the moon come in there too. holes: the middle of each, as an angle */
  breaks() {
    const { ride } = this; this.holes = HOLES.map(w => { const [a, wide] = ride.gaps.reduce((b, g) => away(g[0], w) < away(b[0], w) ? g : b); return a + (.095 + wide / 2) / ROUND.r; });
    const hole = `float tri( float x ) { return abs( fract( x ) * 2. - 1. ); }
float torn( vec3 p ) { vec2 q = p.xz - vec2( ${ROUND.x.toFixed(3)}, ${ROUND.z.toFixed(3)} ); float s = 9.; ${this.holes.map(a => `{ vec2 d = vec2( ${sin(a).toFixed(5)}, ${cos(a).toFixed(5)} ); float x = q.x * d.y - q.y * d.x; if ( dot( q, d ) > 3. && abs( x ) < .326 ) s = x; }`).join(' ')} if ( s > 8. ) return 1.; return max( p.y - ${HIGH} - ( s < - .11 ? .05 : s > .11 ? - .04 : .02 ) - .075 * tri( s * 19. ) - .05 * tri( s * 47. + .3 ), .015 + .06 * tri( s * 15. ) * tri( s * 4.3 ) - p.y ); }`; // below 0 there is no wood
    const m = this.ride.fence.material = ride.skin({ side: T.DoubleSide }, 'fence'), was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('void main() {', hole + '\nvoid main() {').replace('#include <alphatest_fragment>', 'float left = torn( sW ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .36, .25, .14 ), smoothstep( .035, .0, left ) * .8 );\n#include <alphatest_fragment>').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif ( left < 0. ) discard;'); };
    const d = ride.fence.customDepthMaterial = new T.MeshDepthMaterial(); d.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 hW; void main() { hW = position;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 hW; ' + hole + '\nvoid main() { if ( torn( hW ) < 0. ) discard;'); };
  }
  /** Light comes through the boards in sheets, broad through the holes and through the loose piece when it stands open. legs: where his feet are (y: how much wider than a foot): a sheet they stand in goes out */
  rays() {
    const loose = atan2(LOOSE[0] - ROUND.x, LOOSE[1] - ROUND.z), many = (a, wide, high, door) => Array.from({ length: 8 }, (_, i) => [a + (i - 3.5) * wide / 8 / ROUND.r, .034, high, door]), last = this.ride.gaps.length - 4, gaps = [...this.ride.gaps.map((g, i) => [...g, ROUND.floor - .06, i < last ? 0 : -1]).filter(g => !this.holes.some(a => away(g[0], a) * ROUND.r < .33)), ...this.holes.flatMap(a => many(a, .62, HIGH + .06, 0)), ...many(loose, .82, .74, 1)];
    const list = gaps.map(([a, wide, high, door]) => ({ x: ROUND.x + sin(a) * ROUND.r, z: ROUND.z + cos(a) * ROUND.r, wide, a, high, door })).filter(g => { const dx = g.x - FALLEN[0], dz = g.z - FALLEN[2]; g.d = hypot(dx, dz); g.sx = dx / g.d; g.sz = dz / g.d; g.in_ = -(sin(g.a) * g.sx + cos(g.a) * g.sz); return g.in_ > .12; }), m = this.u.uMoon.value, mh = hypot(m.x, m.z), low = m.y / mh; for (const [a, wide, high, door] of gaps) { const o = { x: ROUND.x + sin(a) * ROUND.r, z: ROUND.z + cos(a) * ROUND.r, wide, a, high, door, sx: -m.x / mh, sz: -m.z / mh, d: 3, low }; o.in_ = -(sin(a) * o.sx + cos(a) * o.sz); if (o.in_ > .12) list.push(o); } // the moon stands in the south, so its light falls through the other half, and down to the ground
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1).translate(.5, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = list.length; const A = new Float32Array(list.length * 4), B = new Float32Array(list.length * 4); list.forEach((o, i) => { A.set([o.x, o.z, o.sx, o.sz], i * 4); B.set([Math.min(2 * ROUND.r * o.in_ * .98, o.low ? .95 / o.low : 99), o.wide, o.low ?? 0, 1], i * 4); }); g.setAttribute('aA', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('aC', new T.InstancedBufferAttribute(Float32Array.from(list, o => o.high), 1)); this.sheets = new T.InstancedBufferAttribute(B, 4).setUsage(T.DynamicDrawUsage); g.setAttribute('aB', this.sheets); this.gaps = list; this.legs = [V(99, 0, 99), V(99, 0, 99), V(99, .30, 99)];
    this.shafts = new T.Mesh(g, spark(`attribute vec4 aA, aB; attribute float aC; varying vec3 w; varying float s, k, m; void main() { s = position.x; m = step( .01, aB.z ); w = vec3( aA.x + aA.z * aB.x * s, position.y * aC - aB.z * aB.x * s, aA.y + aA.w * aB.x * s ); k = aB.w * aB.y * 22.; gl_Position = projectionMatrix * viewMatrix * vec4( w, 1. ); }`, `uniform sampler2D uNoise; uniform float uTime, uOn, uMoonOn; varying vec3 w; varying float s, k, m; void main() { float n = texture2D( uNoise, vec2( s * .7 + uTime * .012, w.y * .8 - uTime * .02 ) + w.xz * .13 ).r, d = distance( w, cameraPosition ); gl_FragColor = vec4( mix( vec3( 1., .90, .72 ) * uOn, vec3( .42, .56, .95 ) * uMoonOn, m ) * k * ( .10 + .9 * n * n ) * smoothstep( 0., .10, s ) * smoothstep( 1., .55, s ) * smoothstep( .05, .7, d ) * exp( d * - .42 ) * .085, 1. ); }`, { uOn: { value: 0 }, uMoonOn: { value: 0 } }, { side: T.DoubleSide })); this.shafts.frustumCulled = false; this.scene.add(this.shafts);
  }
  /** Dust in the beam of whatever lamp burns, and smoke of frying in the light of the bulbs. */
  dust() {
    const roll = dice(41), n = phone ? 260 : 760, g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(Float32Array.from({ length: n * 3 }, roll), 3));
    this.motes = new T.Points(g, spark(`uniform vec3 uTorch, uTorchDir; uniform float uTime, uBeam, uWarm; varying vec3 c; void main() { vec3 s = position * 9. + vec3( sin( uTime * .21 + position.z * 9. ), - uTime * .04, cos( uTime * .17 + position.x * 9. ) ) * .6, w = cameraPosition + mod( s - cameraPosition, 9. ) - 4.5, e = w - uTorch; float d = distance( w, cameraPosition ), l = length( e ); c = ( vec3( 1., .90, .72 ) * uBeam * smoothstep( .66, .80, dot( e / l, uTorchDir ) ) * 1.5 / ( 1. + l * .20 ) + vec3( 1., .62, .30 ) * uWarm * .10 ) * step( .02, w.y ) * position.y * smoothstep( .25, .8, d ) * smoothstep( 4.5, 3.2, d ); vec4 v = viewMatrix * vec4( w, 1. ); gl_Position = projectionMatrix * v; gl_PointSize = clamp( 11. / - v.z, 1., 4.5 ); }`, 'varying vec3 c; void main() { gl_FragColor = vec4( c * smoothstep( .5, 0., length( gl_PointCoord - .5 ) ), 1. ); }', { uBeam: { value: 0 }, uWarm: { value: 0 } })); this.motes.frustumCulled = false; this.scene.add(this.motes);
  }

  // ---------- the dark room -----------------------------------------------------------------------------------------------------------------
  /** A photograph comes up in the water: two children, then a village that did not hold still, then the one who did. comes: 0..1 */
  tray() {
    const g = this.room = new T.Group(), std = (color, roughness = .7, more = {}) => new T.MeshStandardMaterial({ color, roughness, ...more }), box = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o; }; g.position.set(0, DEEP, 0);
    box(1.6, .05, 1.1, 0, -.045, 0, std(0x3a2416, .8)); const tin = std(0xd9d2c4, .28); box(.62, .012, .46, 0, -.012, 0, tin); for (const [w, d, x, z] of [[.62, .014, 0, .23], [.62, .014, 0, -.23], [.014, .474, .31, 0], [.014, .474, -.31, 0]]) box(w, .05, d, x, .01, z, tin);
    this.paper = { uPhoto: { value: this.tex['j-photo'] ?? this.seen.texture }, uComes: { value: 0 }, uTurn: { value: this.tex['j-photo'] ? 0 : 1 }, uTime: air.uTime, uNoise: air.uNoise, uRed: { value: 0 }, uBlur: { value: 0 } };
    const p = new T.Mesh(new T.PlaneGeometry(.50, .36, 24, 16).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms: this.paper, vertexShader: 'uniform float uTime; varying vec2 v; varying vec3 w; void main() { v = uv; vec3 p = position; p.y += .002 * sin( p.x * 14. + uTime * 1.1 ) + .0016 * sin( p.z * 19. - uTime * .8 ); w = p; gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 1. ); }', fragmentShader: /* glsl */`uniform sampler2D uPhoto, uNoise; uniform float uComes, uTime, uRed, uBlur; varying vec2 v; varying vec3 w;
      float at( vec2 c, vec2 r, float soft_ ) { return smoothstep( 1., soft_, length( ( v - c ) / r ) ); }
      void main() { vec2 q = v + .0026 * vec2( sin( v.y * 21. + uTime * 1.3 ), sin( v.x * 17. - uTime ) ); vec3 p = texture2D( uPhoto, q ).rgb; float girl = at( vec2( .485, .30 ), vec2( .085, .28 ), .5 ); if ( uBlur > 0. && girl > 0. ) { vec3 s = vec3( 0. ); for ( int i = 0; i < 9; i ++ ) s += texture2D( uPhoto, q + vec2( float( i ) - 4., .4 * sin( float( i ) ) ) * .011 ).rgb; p = mix( p, s / 9., girl * uBlur ); }
        float dark = 1. - dot( p, vec3( .3, .59, .11 ) ), kids = at( vec2( .52, .27 ), vec2( .17, .34 ), .45 ), he = at( vec2( .5, .72 ), vec2( .16, .24 ), .5 ), t = mix( mix( .30, .02, kids ), .70, he ) + ( texture2D( uNoise, v * 1.7 ).r - .5 ) * .10, k = smoothstep( t, t + .28, uComes );
        vec3 c = vec3( .93, .90, .84 ) * ( 1. - .06 * texture2D( uNoise, v * 5. ).g ) * ( 1. - .97 * dark * k ); float glint = pow( max( 0., sin( w.x * 9. + sin( w.z * 21. + uTime ) * 1.4 + uTime * .5 ) * sin( w.z * 13. - uTime * .7 ) ), 14. );
        gl_FragColor = vec4( c * vec3( .95, .060, .022 ) * uRed * ( .75 + .5 * at( vec2( .5 ), vec2( .8 ), .1 ) ) + vec3( 1., .22, .10 ) * glint * .35 * uRed, 1. ); }` })); p.position.y = .022; g.add(p); g.visible = false; this.scene.add(g);
  }

  // ---------- every picture -------------------------------------------------------------------------------------------------------------
  /** The lamp for the director, D.lamp, as bright as it is right now. */
  lamp() { const l = LAMPS[this.job]; return l ? Object.assign(this.lamp_ ??= {}, l, { k: l.k * this.level }) : { pos: LAMPS.mast.pos, to: LAMPS.mast.to, k: 0 }; }
  /** Somebody stands there: the ground knows it. */
  stands(list) { const f = this.f.fFeet.value; for (let i = 0; i < FEET; i++) { const p = list[i]; p ? f[i].set(p[0], p[1], p[2] ?? .62, p[3] ?? 13) : f[i].set(99, 99, 0, 9); } }
  update(dt, camera) {
    this.time += dt; const t = this.time, u = this.u; air.uTime.value = t; u.uGo.value += dt * .5; u.uMoonK.value = .8 * this.moon; this.bolt *= exp(-7 * dt); air.uFlash.value = 0; this.boltLight.intensity = 16 * this.bolt;
   
    let all = 0; this.plaza.bulbs.forEach((k, i) => { const w = k * this.burns * (1 - .05 * soft(sin(t * 9 + i * 7.3), .86, 1)); this.f.fHook.value[i].w = w * .55; all += w / 10; }); const under = camera && hypot(camera.position.x - ROUND.x, camera.position.z - ROUND.z) < ROUND.r && camera.position.y < ROUND.floor, below = this.red > 0;
    this.sky.intensity = below ? 0 : (under ? .015 : .10 + .09 * all) + .5 * this.bolt; this.scene.environmentIntensity = below ? .02 : .06 + .44 * all; const [ring, back, fire, hand] = this.pool; ring.intensity = below ? 0 : 9 * this.ride.bulbs; back.intensity = this.job === 'work' ? 1.5 * this.level : 0; fire.intensity = below ? 0 : 2.2 * (.8 + .2 * sin(t * 7.1) * sin(t * 4.3)) * min(1, .25 + all);
    if (below) { hand.position.set(.25, DEEP + .8, .1); hand.color.set(0xff2010); hand.intensity = 1.6 * this.red; hand.distance = 4; } else if (this.lies) { hand.color.set(0xffb764); hand.position.copy(this.lies); hand.position.y += .36; hand.intensity = 3.6 * (.92 + .08 * sin(t * 13) * sin(t * 7.7)); hand.distance = 5; } else { let best = 99; hand.color.set(0xffb764); hand.intensity = 0; hand.distance = 4; for (const id of ['lantern', 'jaguar', 'candle']) { const k = this.crowd.lights[id] ?? 0, p = k > .01 ? this.crowd.at(id) : null, d = p && camera ? p.distanceTo(camera.position) : 99; if (d < best) { best = d; hand.position.copy(p); hand.intensity = 1.5 * k * (.9 + .1 * sin(t * 13) * sin(t * 7.7)); } } }
    this.room.visible = below; this.paper.uRed.value = this.red; const q = this.torch; air.uTorch.value.copy(q.position); air.uTorchDir.value.copy(q.target.position).sub(q.position).normalize(); const m = this.motes.material.uniforms; m.uBeam.value = this.job ? this.level * (this.job === 'mast' ? .35 : 1) : 0; m.uWarm.value = all; this.motes.visible = !below;
    if (under && this.bolt < .01) { this.aims(true); this.boltLight.intensity = .55 * this.moon; this.boltLight.shadow.needsUpdate = true; } const s = this.shafts; s.visible = !!under; s.material.uniforms.uMoonOn.value = this.moon * this.hush; s.material.uniforms.uOn.value = this.job === 'fallen' ? this.level * this.hush : 0; if (under) { const open = clamp(this.ride.leaf.a, 0, 1); this.gaps.forEach((g, i) => { let k = g.door ? g.door > 0 ? open : 1 - open : 1; for (const f of this.legs) { const dx = f.x - g.x, dz = f.z - g.z, along = dx * g.sx + dz * g.sz; if (along > -g.d && along < .1) k = min(k, soft(Math.abs(dx * g.sz - dz * g.sx), .10 + f.y, .22 + f.y)); } this.sheets.array[i * 4 + 3] = k; }); this.sheets.needsUpdate = true; }
    const g = this.brass.uniforms; g.uOn.value = this.lens; g.uLid.value = this.lid ?? 0; g.uLamp.value = this.job === 'work' ? this.level : 0; this.plaza.update(dt); this.ride.update(dt); this.crowd.update(dt); this.boy.update(dt); this.girl.update(dt); this.look();
  }
}
