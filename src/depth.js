import * as T from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

// What the picture gains by knowing how far away everything is: dark where two things touch, the torch's beam in the dusty air with real shadows cut into it,
// a turn of the head that smears, and eyes that need a moment after a bright light. Her hands are drawn into the first fifth of the depth (her.js), so they are easy to leave out.
const HAND = .2, FRONT = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const REACH = `uniform vec2 uPlane, uProj; float away(float d) { return uPlane.x * uPlane.y / (uPlane.y - d * (uPlane.y - uPlane.x)); }`;
const pass = (fragmentShader, uniforms, defines = {}) => new FullScreenQuad(new T.ShaderMaterial({ vertexShader: FRONT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false }));
const u = value => ({ value }), target = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o });

export class Deep extends Pass {
  /* light: the one lamp whose shadow is known. dust: how much hangs in the air. contact: how dark a corner gets. smear: how long the shutter is open, in seconds. adapts: how far her eyes go along with the light */
  light = null; dust = .5; contact = 1; smear = 1 / 100; now = 0; then = 0; adapts = .35; key = .055;
  constructor(scene, camera) {
    super(); Object.assign(this, { scene, camera }); const plane = u(new T.Vector2()), proj = u(new T.Vector2()), un = u(new T.Matrix4());
    this.world = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }); this.half = target(); this.soft = target(); this.lum = [0, 1].map(() => target({ minFilter: T.NearestFilter, magFilter: T.NearestFilter })); for (const l of this.lum) l.setSize(1, 1);
    const depth = this.world.depthTexture, pixel = u(new T.Vector2()); depth.minFilter = depth.magFilter = T.NearestFilter;
    this.near = pass(`precision highp sampler2DShadow; uniform sampler2D tDepth; uniform sampler2DShadow tShade; uniform mat4 uUn, uShade; uniform vec3 uEye, uAt, uDir; uniform vec2 uPixel; uniform float uWide, uTall, uDust, uSun, uTime, uContact, uCore; varying vec2 v; ${REACH}
      vec3 at(vec2 p) { p += uPixel * .25; float z = away(texture2D(tDepth, p).r); return vec3((p * 2. - 1.) / uProj * z, -z); }
      float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      void main() {
        float d = texture2D(tDepth, v).r; vec3 P = at(v); float z = -P.z, j = ign(gl_FragCoord.xy), ao = 1., glow = 0.; bool hand = d < ${HAND};
        if (!hand && d < 1. && uContact > 0.) { vec3 r = at(v + vec2(uPixel.x, 0.)) - P, l = P - at(v - vec2(uPixel.x, 0.)), t = at(v + vec2(0., uPixel.y)) - P, b = P - at(v - vec2(0., uPixel.y)); vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
          float R = min(.55, 56. * z / (uProj.y * .5 * uTall)), R2 = R * R; float px = clamp(R * uProj.y * .5 * uTall / z, 3., 56.), sum = 0.;
          for (int i = 0; i < 12; i++) { float k = (float(i) + .35 + .3 * j) / 12., a = float(i) * 2.3999632 + j * 6.2831853; vec2 q = v + k * px * vec2(cos(a), sin(a)) * uPixel; if (texture2D(tDepth, q).r < ${HAND}) continue; vec3 e = at(q) - P; float vv = dot(e, e), f = max(0., R2 - vv); sum += f * f * f * max(0., dot(e, N) - .006 - z * .0022) / (.0004 + vv); }
          ao = max(0., 1. - sum * uContact * .5 * 5. / (R2 * R2 * R2 * 12.) * R); ao = mix(1., ao, smoothstep(46., 22., z)); }
        if (uDust > 0.) { vec4 w = uUn * vec4(v * 2. - 1., (hand ? .9 : d) * 2. - 1., 1.); vec3 way = w.xyz / w.w - uEye; float far = length(way); way /= far; far = hand ? .5 : min(far, uSun > 0. ? 34. : 17.); const int N = 16; /* many steps near her eyes, few far away */
          for (int i = 0; i < N; i++) { float s0 = (float(i) + j) / float(N), t = s0 * s0 * far, ds = 2. * s0 * far / float(N); vec3 p = uEye + way * t, L = p - uAt; float l = length(L), c = uSun > 0. ? 1. : smoothstep(uWide, 1., dot(L / max(l, .001), uDir)); if (c <= 0.) continue;
            vec4 s = uShade * vec4(p, 1.); s.xyz /= s.w; float in_ = s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. || s.z > 1. ? 1. : texture(tShade, vec3(s.xy, s.z - .0008)); if (in_ <= 0.) continue;
            float face = dot(way, uSun > 0. ? uDir : -L / max(l, .001)), g = .62, ph = (1. - g * g) / pow(1. + g * g - 2. * g * face, 1.5) * .25 + .22; vec3 q = p * 1.3 + vec3(uTime * .05, -uTime * .03, uTime * .02); float puff = .62 + .38 * sin(q.x * 1.7 + sin(q.z * 1.3)) * sin(q.y * 2.1 + q.z * 1.1);
            glow += c * c * in_ * ph * puff * ds * smoothstep(.04, .5, l) / (uSun > 0. ? 6. : uCore + l * l); }
          glow *= uDust; }
        gl_FragColor = vec4(ao, glow, hand ? 0. : z, 1.); }`, { tDepth: u(depth), tShade: u(null), uUn: un, uShade: u(new T.Matrix4()), uEye: u(new T.Vector3()), uAt: u(new T.Vector3()), uDir: u(new T.Vector3()), uPixel: pixel, uWide: u(.8), uTall: u(1), uDust: u(0), uSun: u(0), uCore: u(.12), uTime: u(0), uContact: u(1), uPlane: plane, uProj: proj });
    this.wipe = pass(`uniform sampler2D tNear; uniform vec2 uPixel; varying vec2 v; void main() { vec4 o = texture2D(tNear, v); vec2 s = vec2(0.); float w = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec3 c = texture2D(tNear, v + (vec2(x, y) + .5) * uPixel).rgb; float k = exp(-abs(c.b - o.b) / (o.b * .05 + .02)); s += c.rg * k; w += k; } gl_FragColor = vec4(s / max(w, .001), o.b, 1.); }`, { tNear: u(this.half.texture), uPixel: pixel });
    this.eye = pass(`uniform sampler2D tWorld, tWas; uniform float uRate; varying vec2 v; void main() { float s = 0., w = 0.; for (int y = 0; y < 9; y++) for (int x = 0; x < 14; x++) { vec2 p = (vec2(x, y) + .5) / vec2(14., 9.), c = p - .5; float k = exp(-dot(c, c) * 5.), l = dot(min(texture2D(tWorld, p).rgb, vec3(6.)), vec3(.3, .55, .15)); s += k * log(l + .0025); w += k; } float now = exp(s / w), was = texture2D(tWas, vec2(.5)).r; gl_FragColor = vec4(was > 0. ? mix(was, now, uRate * (now > was ? 2.2 : 1.)) : now); }`, { tWorld: u(this.world.texture), tWas: u(null), uRate: u(1) });
    this.over = pass(`uniform sampler2D tWorld, tDepth, tNear, tLum; uniform mat4 uUn, uWas; uniform vec3 uGlow; uniform vec2 uPixel; uniform float uShut, uAdapt, uKey, uTime; varying vec2 v; ${REACH}
      void main() {
        float d = texture2D(tDepth, v).r, z = d < ${HAND} ? 0. : away(d); vec3 c = texture2D(tWorld, v).rgb;
        if (uShut > 0. && d >= ${HAND}) { vec4 w = uUn * vec4(v * 2. - 1., d * 2. - 1., 1.), q = uWas * vec4(w.xyz / w.w, 1.); vec2 e = (v - (q.xy / q.w * .5 + .5)) * uShut; float l = length(e); if (q.w > 0. && l > .0012) { e *= min(1., .028 / l); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), n = 1.; for (int i = 0; i < 8; i++) { vec2 p = v + e * ((float(i) + j) / 8. - .5); if (texture2D(tDepth, p).r < ${HAND}) continue; c += texture2D(tWorld, p).rgb; n++; } c /= n; } }
        vec2 g = v / uPixel - .5, b = floor(g), f = g - b, s = vec2(0.); float w = 0.; for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec3 o = texture2D(tNear, (b + vec2(x, y) + .5) * uPixel).rgb; float k = (x > 0 ? f.x : 1. - f.x) * (y > 0 ? f.y : 1. - f.y) * (1. / (.004 + abs(o.b - z) / (z * .08 + .02))) + 1e-4; s += o.rg * k; w += k; } s /= w; if (z == 0.) s.r = 1.;
        float l = dot(c, vec3(.3, .55, .15)); c *= mix(max(s.r, .16), 1., .82 * smoothstep(.05, .55, l)); /* what a lamp shines on has no dark in its corners: that is only where the light of the room does not get */ vec3 air = uGlow * s.g; c += air / (1. + max(air.r, max(air.g, air.b)) * 1.6); /* a lamp that stands in the picture gets a halo, never a white hole */
        float e = pow(uKey / max(.004, texture2D(tLum, vec2(.5)).r), uAdapt); gl_FragColor = vec4(c * clamp(e, .72, 1.55), 1.); }`, { tWorld: u(this.world.texture), tDepth: u(depth), tNear: u(this.soft.texture), tLum: u(null), uUn: un, uWas: u(new T.Matrix4()), uGlow: u(new T.Color()), uPixel: pixel, uShut: u(0), uAdapt: u(.35), uKey: u(.05), uTime: u(0), uPlane: plane, uProj: proj });
    Object.assign(this, { plane, proj, un, pixel }); this.vp = new T.Matrix4(); this.was = null; this.pos = new T.Vector3(); this.way = new T.Vector3(); this.pos0 = new T.Vector3(); this.way0 = new T.Vector3(); this.time = 0;
  }
  setSize(w, h) { this.world.setSize(w, h); const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1); this.half.setSize(a, b); this.soft.setSize(a, b); this.pixel.value.set(1 / a, 1 / b); this.near.material.uniforms.uTall.value = b; this.was = null; }
  quad(r, q, to) { r.setRenderTarget(to); q.render(r); }
  render(r, out, in_, dt = 1 / 60) {
    const c = this.camera, L = this.light, N = this.near.material.uniforms, O = this.over.material.uniforms; r.setRenderTarget(this.world); r.clear(); r.render(this.scene, c); this.time = (this.time + dt) % 1000;
    this.plane.value.set(c.near, c.far); this.proj.value.set(c.projectionMatrix.elements[0], c.projectionMatrix.elements[5]); this.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.un.value.copy(this.vp).invert(); this.pos.setFromMatrixPosition(c.matrixWorld); c.getWorldDirection(this.way);
    const shade = L?.castShadow && L.shadow.map?.depthTexture, k = L ? L.intensity : 0, on = shade && k > .02 && this.dust > 0; N.uDust.value = on ? this.dust : 0; N.uContact.value = this.contact; N.uTime.value = this.time;
    if (on) { N.tShade.value = shade; N.uShade.value.copy(L.shadow.matrix); N.uEye.value.copy(this.pos); N.uSun.value = L.isDirectionalLight ? 1 : 0; N.uAt.value.setFromMatrixPosition(L.matrixWorld); N.uDir.value.setFromMatrixPosition(L.target.matrixWorld).sub(N.uAt.value).normalize(); N.uWide.value = Math.cos(L.angle ?? 0); const hers = N.uAt.value.distanceTo(this.pos) < .9; /* her own torch: the beam starts right beside her eyes */ N.uCore.value = hers ? .12 : .8; O.uGlow.value.copy(L.color).multiplyScalar(k * (L.isDirectionalLight ? 1 : hers ? .016 : .05)); } else O.uGlow.value.setRGB(0, 0, 0);
    this.quad(r, this.near, this.half); this.quad(r, this.wipe, this.soft);
    const cut = !this.was || this.now - this.then > .12 || this.pos.distanceTo(this.pos0) > .7 || this.way.dot(this.way0) < .7; O.uShut.value = cut || !this.smear ? 0 : Math.min(1, this.smear / Math.max(dt, .004)); if (!cut) O.uWas.value.copy(this.was); (this.was ??= new T.Matrix4()).copy(this.vp); this.pos0.copy(this.pos); this.way0.copy(this.way); this.then = this.now;
    const [a, b] = this.lum; this.eye.material.uniforms.tWas.value = a.texture; this.eye.material.uniforms.uRate.value = cut ? 1 : 1 - Math.exp(-dt * 1.1); this.quad(r, this.eye, b); this.lum.reverse(); O.tLum.value = b.texture; O.uAdapt.value = this.adapts; O.uKey.value = this.key;
    this.quad(r, this.over, this.renderToScreen ? null : out);
  }
}
