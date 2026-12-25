// The old man before the television. Nothing recorded: his hands lie where they lie, the rest of him hangs between them and the chair. Built by tools/build-don.sh.
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { PI, V, clamp, lerp, soft } from './kit.js';
import { dice } from './load.js';
import { OLD } from './house-map.js';

const Q = () => new T.Quaternion(), X = V(1), Z = V(0, 0, 1), pull = (k, dt) => 1 - Math.exp(-k * dt), never = (t, a, b = 0) => Math.sin(t * a + b) * Math.sin(t * a * .618 + b * 2.3); // does not repeat
const a = V(), b = V(), c = V(), d = V(), e = V(), qa = Q(), qb = Q(), qc = Q(), inv = new T.Matrix4(), M = new T.Matrix4(), N = new T.Matrix4();

// ---- What light does to old skin, wet eyes, thin hair and wool. round_: how far the surface looks towards the lamp -------------------------------------
const DIRECT = T.ShaderChunk.lights_physical_pars_fragment, FALLS = 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', FROM = 'vec3 irradiance = dotNL * directLight.color;', SHINES = 'vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );';
const also = (more, before = '') => DIRECT.replace(FALLS, `${FALLS}\n { float round_ = dot( geometryNormal, directLight.direction ); reflectedLight.directDiffuse += directLight.color * ( ${more} ); }`).replace('void RE_Direct_Physical(', before + '\nvoid RE_Direct_Physical(');
const dress = (m, key, pars, turns = {}, own = {}) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, own); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', pars); for (const [k, to] of Object.entries(turns)) s.fragmentShader = s.fragmentShader.replace(`#include <${k}>`, to); }; m.customProgramCacheKey = () => 'don ' + key; return m; };
const FLESH = also('diffuseBRDF * vec3( .034, .021, .016 ) * smoothstep( -.45, .1, round_ ) * smoothstep( .7, 0., round_ )').replace(FROM, FROM + ' float plain_ = dot( normalize( vNormal ), directLight.direction ); vec3 through_ = mix( dotNL, saturate( plain_ ), .7 * smoothstep( .8, .1, plain_ ) ) * directLight.color;').replace('directDiffuse += irradiance', 'directDiffuse += through_'); // blood where the light ends, and no wrinkle is black there: skin lets light through
const BALL = DIRECT.replace(FROM, 'float side_ = dot( geometryNormal, directLight.direction ); vec3 irradiance = .55 * smoothstep( -1.2, 1., side_ ) * smoothstep( -.6, 0., side_ ) * directLight.color;').replace(SHINES, 'float wet_ = max( 0., dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) ) ); vec3 specularBRDF = vec3( 3.4 * pow( wet_, 2600. ) + .05 * pow( wet_, 160. ) + .012 * pow( wet_, 24. ) );');
const STRANDS = also('diffuseBRDF * ( .40 * smoothstep( -1., .3, round_ ) * smoothstep( .9, .1, round_ ) + .75 * pow( max( 0., - dot( geometryViewDir, directLight.direction ) ), 4. ) * smoothstep( .55, .05, abs( dot( geometryNormal, geometryViewDir ) ) ) )', 'vec3 strand = vec3( 0., 1., 0. );').replace(SHINES, 'float along = dot( strand, normalize( directLight.direction + geometryViewDir ) ), across = sqrt( max( 0., 1. - along * along ) ); vec3 specularBRDF = vec3( .020 * pow( across, 90. ) + .012 * pow( across, 14. ) );');
const WOOL = also('diffuseBRDF * .20 * pow( 1. - abs( dot( geometryNormal, geometryViewDir ) ), 2.5 ) * smoothstep( -.6, .6, round_ )');
/** The normal lies in red and green, how rough he is in blue */
const PORES = '{ vec3 n_ = texture2D( normalMap, vNormalMapUv ).xyz; roughnessFactor = n_.z; n_.xy = ( n_.xy * 2. - 1. ) * normalScale; n_.z = sqrt( max( .04, 1. - dot( n_.xy, n_.xy ) ) ); normal = normalize( tbn * n_ ); }';
/** Five cloths out of one picture (art/don/cloth.py). uv counts metres from -1 to 1, alpha says which: 0 knitted, 1 ribbed, 2 flannel, 3 plaid, 4 felt, 5 the fringe, a thread every four millimetres. uHole: his elbow */
const CLOTHS = `uniform vec2 uHole; vec2 at_, gx_, gy_; float deep_;
float bent_( float x ) { float s = sin( x * .5 ); return sqrt( s * s + .02 ) - 1.; }
/* How deep the wool of his sleeves lies in folds, in metres. They are too long for him: slanting from the armpit to the elbow, rolls in the crook, rings above the cuff. t: from the shoulder down, p: round the arm, 0 the tip of the elbow */
float slack_( vec2 m ) { float r = step( .5, m.x ), k = 1. - 2. * r, p = ( m.x - .76 * r ) / .05, t = - m.y; if ( t < .02 || abs( p ) > 3.5 ) return 0.; float in_ = .5 - .5 * cos( p ), c = ( t - .25 ) / .05;
  return .0040 * smoothstep( .03, .11, t ) * smoothstep( .27, .19, t ) * ( .45 + .55 * in_ ) * bent_( t * 84. + k * p + 1.2 * sin( t * 29. + p + r ) ) + .0034 * in_ * exp( - c * c ) * bent_( t * 215. + .9 * cos( p * 2. + k ) )
    + .0034 * smoothstep( .27, .33, t ) * smoothstep( .47, .40, t ) * ( .5 + .5 * sin( p * 2. + t * 37. + r * 2. ) ) * bent_( t * 96. - k * p + 1.9 * sin( t * 33. + p + r * 2. ) ) + .0020 * smoothstep( .40, .44, t ) * smoothstep( .50, .47, t ) * bent_( t * 270. + .8 * sin( p * 2. + r ) ); }
vec4 cloth_( sampler2D t ) { return textureGrad( t, at_, gx_, gy_ ); }
void tile_( vec2 m, float k ) { vec4 r = k < .5 ? vec4( 0., 512., 512., 512. ) : k < 1.5 ? vec4( 512., 512., 256., 512. ) : k < 2.5 ? vec4( 0., 0., 512., 512. ) : k < 3.5 ? vec4( 512., 0., 512., 512. ) : vec4( 768., 512., 256., 512. ); vec2 s = k < .5 ? vec2( .15 ) : k < 1.5 ? vec2( .083, .166 ) : k < 2.5 ? vec2( .096 ) : k < 3.5 ? vec2( .562, .474 ) : vec2( .10, .20 ), w = r.zw - 32.; at_ = ( r.xy + 16. + fract( m / s ) * w ) / 1024.; gx_ = dFdx( m ) / s * w / 1024.; gy_ = dFdy( m ) / s * w / 1024.; }`;
const WEAVE = `{ vec2 m = ( vMapUv - .5 ) * 2.; float k = floor( vColor.a * 255. / 36. + .5 ); deep_ = 1.;
  if ( k > 4.5 ) { float w = m.x / .0042 + .35 * sin( m.y * 5. + floor( m.x / .0042 ) * 2.4 ), t = abs( fract( w ) - .5 ); if ( t > .33 - .16 * m.y || m.y > .72 + .28 * fract( sin( floor( w ) * 12.9 ) * 43758. ) ) discard; m = vec2( m.x, .47 ); k = 3.; }
  tile_( m * 1.9, 4. ); float fade = cloth_( map ).g; tile_( m, k ); vec3 c = cloth_( map ).rgb * mix( .74, 1.12, smoothstep( .45, .80, fade ) );
  if ( k < .5 ) { deep_ = .7; c *= 1. + 95. * slack_( m ); vec2 q = ( m - uHole ) * vec2( 1., .84 ); float g = atan( q.y, q.x ), l = length( q ), e = .0195 + .0030 * sin( g * 3. + 1. ) + .0016 * sin( g * 7. ) + .0010 * sin( g * 17. ), rung = abs( fract( m.y / .0062 + .12 * sin( m.x * 260. ) ) - .5 );
    if ( l < e && ! ( rung > .42 && l > e * .4 ) ) { tile_( m * 1.05, 2. ); deep_ = 1.; c = cloth_( map ).rgb * mix( .22, .80, smoothstep( e, e * .35, l ) ); } /* his pyjama sleeve */
    else c = mix( c * vec3( 1.25, 1.22, 1.18 ), c, smoothstep( e + .004, e + .034, l ) ) * mix( .55, 1., smoothstep( e - .001, e + .004, l ) ); }
  if ( ! gl_FrontFacing ) c *= .6; diffuseColor.rgb = c; }`;
const NAP = '{ vec3 n_ = cloth_( normalMap ).xyz; n_.xy = ( n_.xy * 2. - 1. ) * normalScale * deep_; if ( vColor.a < .07 ) { vec2 m = ( vMapUv - .5 ) * 2.; float h = slack_( m ); n_.xy -= .85 * vec2( slack_( m + vec2( .001, 0. ) ) - h, slack_( m + vec2( 0., .001 ) ) - h ) / .001; } n_.z = sqrt( max( .04, 1. - dot( n_.xy, n_.xy ) ) ); normal = normalize( tbn * n_ ); }';
const THIN = '#include <lights_physical_fragment>\n{ vec3 p = dFdx( -vViewPosition ), q = dFdy( -vViewPosition ); vec2 s = dFdx( vMapUv ), t = dFdy( vMapUv ); strand = normalize( ( q * s.x - p * t.x ) * sign( s.x * t.y - t.x * s.y ) + vec3( 0., 1e-9, 0. ) ); }';

/** One hand that shakes: it begins, it grows, he holds it down, it begins again. */
const WAYS = [[.9, 1.6, 1, 1.1], [1.2, 2.6, .8, 2], [.45, 1.1, 0, 10], [.3, 1.5, .06, 3]]; // how long at least, how much longer, how hard, how quickly it gets there
class Shake {
  constructor(seed, hz) { this.roll = dice(seed); this.hz = hz; this.way = 3; this.left = .3; this.k = this.hold = this.phase = this.time = this.down = 0; }
  /** Gives true in the moment the ring touches the wood. */
  step(dt, much) {
    this.time += dt; if ((this.left -= dt) < 0) { this.way = (this.way + 1) % 4; this.left = WAYS[this.way][0] + WAYS[this.way][1] * this.roll(); }
    const w = WAYS[this.way]; this.k += (w[2] * much - this.k) * pull(w[3], dt); this.hold += ((this.way === 2 ? much : 0) - this.hold) * pull(9, dt); this.phase += dt * 2 * PI * (this.hz + .7 * never(this.time, 1.9, this.hz));
    const was = this.down; this.down = clamp(-4.5 * this.k * Math.sin(this.phase), 0, 1); return was < 1 && this.down === 1;
  }
  get to() { return this.k * Math.sin(this.phase + .6); }
}

const SPOTS = { head: ['head', V(.000, .045, .026)], mouth: ['head', V(.011, -.022, .108)], handL: ['ringL', V(.0024, -.0132, .0196)], handR: ['middleR', V(0, .008, -.02)], lap: ['hips', V(0, .12, .20)] }, TOUCH = .30, MILD = .3, SHUT = -.35; // so far the ring finger goes down until the wood stops it. MILD: a little of his fear is always there. SHUT: his lips meet

export class Don {
  static needs = { models: ['v-don'], tex: ['v-don', 'v-don_n', 'v-don-cloth', 'v-don-cloth_n', 'v-don-hair'] };
  says = 0; shakes = 0; taps = 0; fear = 0;
  constructor({ models, tex }) {
    const g = this.g = new T.Group(), body = clone(models['v-don'].scene), B = this.B = {}, on = this.on = {}; g.add(body); body.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isMesh) { on[o.name] = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    const skin = { map: tex['v-don'], normalMap: tex['v-don_n'], vertexColors: true }, wool = { map: tex['v-don-cloth'], normalMap: tex['v-don-cloth_n'], vertexColors: true, side: T.DoubleSide, roughness: 1 }, { hole } = B.hips.userData; for (const k of ['v-don', 'v-don_n', 'v-don-cloth', 'v-don-cloth_n']) tex[k].anisotropy = 8;
    on.skin.material = dress(new T.MeshStandardMaterial(skin), 'skin', FLESH, { normal_fragment_maps: PORES, color_fragment: 'diffuseColor.rgb *= pow( max( vColor.rgb, 0. ), vec3( .92, 1., 1.02 ) );', aomap_fragment: 'reflectedLight.directSpecular *= smoothstep( .1, .6, vColor.r );' }); // nothing shines inside his mouth
    on.eyes.material = dress(new T.MeshStandardMaterial({ map: skin.map, roughness: .1 }), 'eyes', BALL, { color_fragment: 'diffuseColor.rgb *= mix( 1., .35, smoothstep( -.02, .42, dot( normalize( vNormal ), viewMatrix[ 1 ].xyz ) ) );' }); on.eyes.castShadow = false; // the shade of his lids
    on.cloth.material = dress(new T.MeshStandardMaterial(wool), 'cloth', WOOL, { map_pars_fragment: '#include <map_pars_fragment>\n' + CLOTHS, map_fragment: WEAVE, color_fragment: 'diffuseColor.rgb *= vColor.rgb;', normal_fragment_maps: NAP }, { uHole: { value: new T.Vector2(hole[0] * 2 - 1, hole[1] * 2 - 1) } });
    on.hair.material = dress(new T.MeshStandardMaterial({ map: tex['v-don-hair'], color: new T.Color(.94, .83, .66), vertexColors: true, roughness: .5, transparent: true, forceSinglePass: true, side: T.DoubleSide, alphaTest: .35, depthWrite: false }), 'hair', STRANDS, { alphatest_fragment: 'if ( diffuseColor.a < .02 ) discard;', normal_fragment_begin: 'vec3 normal = normalize( vNormal ), nonPerturbedNormal = normal; float faceDirection = 1.;', lights_physical_fragment: THIN }); // alphaTest is for its shadow
    on.ring.material = new T.MeshStandardMaterial({ color: 0xd9a84e, metalness: .55, roughness: .28 });
    g.updateMatrixWorld(true); this.rest = Object.fromEntries(Object.entries(B).map(([k, o]) => [k, o.position.clone()])); this.at = Object.fromEntries(Object.entries(B).map(([k, o]) => [k, V().setFromMatrixPosition(o.matrixWorld)])); this.spots = Object.fromEntries(Object.keys(SPOTS).map(k => [k, V()])); this.face = on.skin.morphTargetInfluences; this.brow = on.hair.morphTargetInfluences;
    const pole = (s, m, w) => { w = V().subVectors(w, s).normalize(); const p = V().subVectors(m, s); return p.addScaledVector(w, -p.dot(w)).normalize(); }, at = this.at; // which way elbows and knuckles stand out
    this.arms = ['L', 'R'].map(S => ({ col: B['collar' + S], up: B['arm' + S], low: B['fore' + S], hand: B['hand' + S], end: this.rest['hand' + S], lies: at['hand' + S], pole: pole(at['arm' + S], at['fore' + S], at['hand' + S]), thumb: B['thumb' + S], thumb2: B['thumb' + S + 2], fingers: ['index', 'middle', 'ring', 'little'].map(n => n + S).map(k => { const tip = V(...B.hips.userData.tips[k]); return { up: B[k], low: B[k + 2], end: V().subVectors(tip, at[k + 2]), tip, pole: pole(at[k], at[k + 2], tip) }; }) }));
    this.point = null; this.time = this.air = this.held = this.afraid = this.lips = this.beg = 0; this.lung = 0; this.wink = 4; this.gaze = { x: 0, y: 0, hx: 0, hy: 0, next: 1, jx: 0, jy: 0 }; this.hands = [new Shake(5, 5.0), new Shake(23, 4.3)]; this.update(1 / 60);
  }

  /** A Vector3 in the world, or null for the set. It is kept, not copied: his eyes follow it. */
  look(p) { this.point = p; }
  where(name) { const [bone, at] = SPOTS[name], o = this.B[bone]; o.updateWorldMatrix(true, false); return this.spots[name].copy(at).applyMatrix4(o.matrixWorld); }

  update(dt) {
    dt = Math.min(dt, .05); if (!(dt > 0)) return; const { B, rest, gaze: g } = this, t = this.time += dt, says = clamp(this.says, 0, 1), f = this.afraid += (clamp(this.fear, 0, 1) - this.afraid) * pull(7, dt);
    // Breath, with the shoulders. At the end of his fear there is none, and afterwards he has to catch up
    const stops = soft(f, .82, .97); this.held = clamp(this.held + dt * (stops > .5 ? .3 : -.22), 0, 1); const debt = this.held * (1 - stops); this.air += dt * lerp(1.75, 3.6, Math.max(f * .8, debt)) * (1 - stops) * (1 - .55 * says); const lung = this.lung += ((Math.sin(this.air + .45 * Math.sin(this.air)) * lerp(1, .6, f) * (1 + .9 * debt) - .35 * says) * (1 - stops) + .5 * stops - this.lung) * pull(8, dt);
    B.hips.position.copy(rest.hips); B.hips.position.z -= .014 * f; B.hips.rotation.set(-.05 * f, 0, .006 * never(t, .21, 2)); B.spine.rotation.set(-.04 * f - .005 * lung, .010 * never(t, .17, 1), 0); B.chest.rotation.set(.05 * f - .015 * lung + .005 * Math.sin(t * .5), 0, -.008 * never(t, .21, 2)); B.neck.position.copy(rest.neck); B.neck.position.y -= .017 * f; B.neck.position.z -= .010 * f; // in fear his head goes down between his shoulders
    // His eyes are there first. His head comes after them, a little, slowly, and not at all while he whispers
    if (this.point) a.copy(this.point); else a.fromArray(OLD.screen); this.g.updateWorldMatrix(true, false); inv.copy(this.g.matrixWorld).invert(); a.applyMatrix4(inv).sub(b.copy(this.at.eyeL).setX(.01)); const yaw = clamp(Math.atan2(a.x, a.z), -1.5, 1.5), pitch = clamp(Math.atan2(a.y, Math.hypot(a.x, a.z)), -.9, .9);
    if ((g.next -= dt) < 0) { const much = this.point ? .02 : .05; g.jx = much * never(t, 5.3, 2); g.jy = much * .4 * never(t, 7.1, 4); g.next = lerp(1.5, .5, f) * (.35 + Math.abs(never(t, 3.7, 1)) * 1.7); }
    const slow = pull(1.5, dt) * (1 - soft(says, .02, .2)); g.hx += (clamp((yaw - .10) * .36, -.46, .46) - g.hx) * slow; g.hy += (clamp((pitch + .05) * (pitch > 0 ? .5 : .34), -.2, .32) - g.hy) * slow; const ex = clamp(yaw + g.jx - g.hx, -.60, .74), ey = clamp(pitch + g.jy - g.hy - .11 * this.beg, -.42, .46), quick = pull(34, dt); g.x += (ex - g.x) * quick; g.y += (ey - g.y) * quick;
    const nod = -g.hy - .11 * this.beg + .20 * f + .014 * lung + .008 * never(t, .33, 3), shiver = .005 * this.hands[0].to + .010 * f * Math.sin(t * 41) * Math.sin(t * 5.3); B.neck.rotation.set(nod * .35 - .12 * f, g.hx * .45, 0); B.head.rotation.set(nod * .65 + .10 * f, g.hx * .55 + shiver * .5, .012 * never(t, .27, 5) + shiver);
    // He blinks seldom. Behind the lids his eyes sink back to the middle, as eyes do, and find her again: else a half open eye is only white
    if ((this.wink -= dt) < -.36) this.wink = lerp(6, 14, Math.abs(never(t, 2.9, 5))) * (1 + 2 * f); const w = -this.wink, shut = w > 0 ? soft(w, 0, .09) * (1 - soft(w, .14, .36)) : 0, up = g.y + .15 + .07 * f; this.face[0] = Math.max(shut, clamp(-.6 * up, 0, .22) * (1 - .7 * f)); this.face[3] = clamp(up / .34 + .3 * Math.max(f, this.beg), 0, 1.5) * (1 - shut); B.eyeL.rotation.set(-g.y * (1 - .9 * shut), g.x * (1 - .7 * shut), 0, 'YXZ'); B.eyeR.rotation.copy(B.eyeL.rotation); // the lids go up and down with the eyes
    const word = Math.max(0, Math.sin(t * 27 + 3 * Math.sin(t * 5.1))) * (.55 + .45 * Math.sin(t * 9.7 + 1)) * soft(Math.sin(t * 3.3) + Math.sin(t * 5.9 + 1), -1.1, -.3); this.lips += (says * word - this.lips) * pull(24, dt); this.beg += (says - this.beg) * pull(3, dt); this.face[1] = lerp(MILD, 1, Math.max(f, .6 * this.beg)) * (1 - .8 * shut); this.face[2] = SHUT + this.lips * 1.7 + .12 * f; this.brow[0] = this.face[1]; this.brow[1] = this.face[2];
    // Shoulders, and two arms that end where his hands lie
    for (let i = 0; i < 2; i++) {
      const { col, up, low, hand, end, lies, pole, thumb, thumb2, fingers } = this.arms[i], s = i ? -1 : 1, h = this.hands[i], much = clamp(this.shakes, 0, 1) * (i ? .62 : 1); if (h.step(dt, much) && !i) this.taps++;
      col.rotation.set(0, 0, s * (.050 * lung + .27 * f)); const { to, hold } = h, grip = Math.max(hold, f * (1 - soft(h.k, .02, .3))); // a hand that shakes cannot hold on
      qc.setFromAxisAngle(Z, s * .15 * to).multiply(qa.setFromAxisAngle(X, (i ? .17 : .08) * to - .09 * grip)); c.copy(lies); c.y += .0085 * Math.abs(to) + .005 * grip; c.x += s * .0070 * to; c.z += .007 * grip; // the hand, in his own space
      this.reach(up, low, end, c, pole); low.updateWorldMatrix(true, false); low.getWorldQuaternion(qa); this.g.getWorldQuaternion(qb); hand.quaternion.copy(qa.invert().multiply(qb)).multiply(qc);
      thumb.rotation.set(-.04 * to - .03 * grip, 0, s * .10 * to); thumb2.rotation.x = .1 * grip;
      for (let j = 0; j < 4; j++) { // the tips of his fingers stay on the wood whatever the hand does. Then they drum, and the one with the ring knocks
        const F = fingers[j], ring = !i && j === 2, lifts = (ring ? .30 : !i && j === 3 ? .22 : .08) * h.k * Math.max(0, Math.sin(h.phase - (ring ? 0 : j * .7 + .7))); this.reach(F.up, F.low, F.end, F.tip, F.pole); F.up.rotateX((ring ? TOUCH * h.down : 0) - lifts); if (ring) F.low.rotateX(-1.4 * TOUCH * h.down);
      }
    }
  }
  /** Two bones whose end (in the second one's space) comes to p (his own space), the joint between them on the side of pole: arms and fingers. */
  reach(up, low, end, p, pole) {
    up.parent.updateWorldMatrix(true, false); N.multiplyMatrices(inv, up.parent.matrixWorld); a.copy(up.position).applyMatrix4(N); const A = low.position.length(), C = end.length(), r = d.subVectors(p, a), l = clamp(r.length(), Math.abs(A - C) + .001, (A + C) * .9999); r.normalize(); e.copy(pole); e.addScaledVector(r, -e.dot(r)).normalize(); const k = (A * A + l * l - C * C) / (2 * A * l); b.copy(a).addScaledVector(r, k * A).addScaledVector(e, Math.sqrt(Math.max(0, 1 - k * k)) * A); // the elbow
    M.copy(N).invert(); up.quaternion.setFromUnitVectors(d.copy(low.position).normalize(), e.copy(b).applyMatrix4(M).sub(up.position).normalize()); up.updateMatrix(); M.multiplyMatrices(N, up.matrix).invert(); low.quaternion.setFromUnitVectors(d.copy(end).normalize(), e.copy(p).applyMatrix4(M).sub(low.position).normalize());
  }
}
