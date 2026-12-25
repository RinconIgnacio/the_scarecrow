import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { Deep } from './depth.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { phone } from './load.js';

// Everything Ines's eyes do: grain, tunnel, blood, blur, blink, and the sack over her head.
// Uniforms, all 0..1 and all set by the story: fear, blood, blur, black, red, sack (1 pulled down), breath (0 blown out, 1 sucked in: her.lung), thread (stitches across the eyes). his: 1 is the brim of his hat over your own eyes. white: all of it at once. gore: her own blood on her eyes. gone: life leaves the picture. mask: a child's paper mask, 1 is right down over her face. slip: the sack is being pulled about, and its holes go with it. bright: the player's setting, 1 is as it was meant.
export class Eyes {
  constructor(renderer, scene, camera) {
    this.composer = new EffectComposer(renderer, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: phone ? 2 : 0 })); this.deep = phone ? null : new Deep(scene, camera);
    this.composer.addPass(this.deep ?? new RenderPass(scene, camera)); this.bloom = new UnrealBloomPass(new T.Vector2(256, 256), .22, .5, .85); this.bloom.enabled = !phone; { const m = this.bloom.materialHighPassFilter; /* a wet stone in the headlights is no sun */ m.fragmentShader = m.fragmentShader.replace('texture2D( tDiffuse, vUv )', 'min( texture2D( tDiffuse, vUv ), vec4( 3. ) )'); } this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    const p = this.pass = new ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 }, fear: { value: 0 }, blood: { value: 0 }, blur: { value: 0 }, black: { value: 1 }, red: { value: 0 }, sack: { value: 0 }, breath: { value: 0 }, thread: { value: 0 }, aspect: { value: 1 }, his: { value: 0 }, white: { value: 0 }, gore: { value: 0 }, gone: { value: 0 }, mask: { value: 0 }, bright: { value: 1 }, slip: { value: new T.Vector2() } },
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float time, fear, blood, blur, black, red, sack, breath, thread, aspect, his, white, gore, gone, mask, bright; uniform vec2 slip; varying vec2 v;
        float h(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
        float h1(vec2 p) { p = floor(p) * .0137 + .11; return h(p); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
        float m(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
        // How far a point is from the rim of an eye hole: 0 in the middle, 1 on the rim. The rim is torn, and sags with the breath
        vec2 C, R;
        float hole(vec2 p, float s, float shut) {
          vec2 q = p - vec2(s * C.x, C.y + s * .012); q.y += .10 * q.x * s; float a = atan(q.y, q.x); q.y /= 1. - .86 * shut;
          float tear = (m(vec2(a * 2.3 + s * 9., 3.)) - .5) * .30 + (m(vec2(a * 7. + s * 4., 7.)) - .5) * .13; return length(q / R) + tear;
        }
        float seg(vec2 p, vec2 a, vec2 b, float k) { vec2 d = b - a; float t = dot(p - a, d) / dot(d, d); vec2 e = p - a - d * clamp(t, 0., k); return length(e); }
        vec3 veil(vec3 seen, vec2 u) {
          float wide = smoothstep(.45, 1.7, aspect), in_ = breath * sack, drop = (1. - sack) * (1. - sack) * 1.75; vec2 p = (u - .5) * vec2(aspect, 1.) - slip; p.y -= drop;
          p *= 1. - .055 * (in_ - .5); p.x += .010 * (in_ - .5) * sin(p.y * 7.); C = vec2(mix(.125, .385, wide), .035 - .012 * in_); R = vec2(mix(.215, .425, wide), mix(.255, .375, wide)) * (1. + .05 * in_);
          float d0 = hole(p, -1., thread), d1 = hole(p, 1., thread), d = min(d0, d1); d = min(d, -log(exp(-9. * d0) + exp(-9. * d1)) / 9. + .03);
          // Loose ends of jute hang into the light, too close to be sharp
          vec2 q = p - vec2(p.x < 0. ? -C.x : C.x, C.y); float a = atan(q.y, q.x), len = m(vec2(a * 9. + 40., 1.)), hair = smoothstep(.62, .95, m(vec2(a * 34. + d * 2.2 * sin(a * 11.), 5.))) * smoothstep(.62 + .30 * len, 1.02, d);
          float cloth = smoothstep(.90, 1.12, d); cloth = max(cloth, hair * .62);
          // The weave: warp and weft, thick and thin, stretched where the face pushes. What light there is out there comes through the gaps
          vec2 w = p * 46. + 1.9 * vec2(m(p * 4.), m(p * 4. + 31.)) + .5 * vec2(m(p * 15. + 3.), m(p * 15. + 17.)) + vec2(0., in_ * .7), id = floor(w), f = fract(w) - .5; float r1 = h1(id + 80.), r2 = h1(id + 150.), wx = m(vec2(id.x * 3.7, p.y * 7.)), wy = m(vec2(p.x * 7., id.y * 5.3)), thick = .5 * (wx + wy);
          vec2 e = abs(f + (vec2(r1, r2) - .5) * .28) / vec2(.20 + .22 * wx, .20 + .22 * wy); float gap = smoothstep(1.35, .25, length(e)) * (.25 + .75 * r2) * step(.10, r1), fold = m(p * vec2(4., 1.6) + vec2(0., in_ * .25)) * .7 + m(p * vec2(11., 4.) + 9.) * .3;
          vec3 glow = vec3(0.); for (int i = 0; i < 10; i++) { float b = float(i) * 2.4, l = sqrt((float(i) + .5) / 10.) * .14; glow += texture2D(tDiffuse, clamp(u + l * vec2(cos(b) / aspect, sin(b)), .01, .99)).rgb; } glow /= 10.; float g = dot(glow, vec3(.3, .55, .15));
          vec3 jute = vec3(.62, .43, .24), c = jute * (.010 + .012 * fold) * (.65 + .6 * thick) + glow * jute * (.16 + .20 * fold) * (.7 + .5 * thick) + mix(glow, vec3(g) * vec3(1., .82, .58), .5) * gap * (.22 + .55 * g); c *= .86 + .14 * cos(f.x * 6.283) * (.5 + wx) * .7 + .10 * cos(f.y * 6.283);
          float rim = exp(-pow((d - 1.10) / .10, 2.)); c *= 1. - .45 * rim * (1. - g); c += glow * jute * rim * .16;
          float hem = p.y + .66 + .02 * sin(p.x * 9.) + .012 * (m(vec2(p.x * 60., 2.)) - .5), on = smoothstep(-.012, .012, hem); // the open end, on its way down
          c *= .55 + .45 * smoothstep(.0, .05, hem); float shade = 1. - .30 * smoothstep(.70, 1.0, d) * (1. - cloth); vec3 o = mix(seen * shade, c, cloth * on);
          if (thread > 0.) { // needle and thread: one stitch after another, each pulling the hole a little more shut
            for (int i = 0; i < 12; i++) { float k = clamp(thread * 13. - float(i), 0., 1.); if (k <= 0.) break; float s = mod(float(i), 2.) < .5 ? -1. : 1., j = floor(float(i) * .5), x = (2.5 - j) / 2.5 * R.x * .80 * s, lean = (h1(vec2(j + 2., s * 5. + 9.)) - .5) * R.x * .42, y = R.y * (1. - .60 * thread) * sqrt(max(.12, 1. - pow(x / R.x, 2.))) + .055;
              vec2 A = vec2(s * C.x + x - lean, C.y + y), B = vec2(s * C.x + x + lean, C.y - y); if (mod(j, 2.) > .5) { vec2 z = A; A = B; B = z; } float l = seg(p, A, B, k), rope = .5 + .5 * sin(dot(p, normalize(B - A)) * 420. + dot(p, vec2(B.y - A.y, A.x - B.x)) * 900.); o = mix(o, o * .35, smoothstep(.030, .008, l) * on * .6); o = mix(o, vec3(.010, .009, .010) + glow * .05 * rope, smoothstep(.0125, .0065, l) * on);
              vec2 e = min(abs(p - A), abs(p - A)); o = mix(o, vec3(.004), smoothstep(.022, .010, length(p - A)) * on * .9); if (k >= 1.) o = mix(o, vec3(.004), smoothstep(.022, .010, length(p - B)) * on * .9); }
          }
          return o;
        }
        void main() { vec2 c = v - .5; float r = dot(c * vec2(min(aspect, 1.8) * .7, 1.), c * vec2(min(aspect, 1.8) * .7, 1.)); vec2 u = v - c * r * .06 * fear;
          float split = (.0010 + .003 * fear) * r * 4. * (1. - his); vec3 col = vec3(texture2D(tDiffuse, u + c * split).r, texture2D(tDiffuse, u).g, texture2D(tDiffuse, u - c * split).b);
          float side = blur + blood * smoothstep(.45, .1, v.x) * .5; if (side > .01) { vec3 s = vec3(0.); for (int i = 0; i < 14; i++) { float a = float(i) * 2.4, d = sqrt(float(i) / 14.) * .028 * side; s += texture2D(tDiffuse, u + d * vec2(cos(a) / aspect, sin(a))).rgb; } col = mix(col, s / 14., min(1., side * 2.)); }
          if (sack > .001) col = veil(col, u);
          if (mask > .001) { // paper and paste, cut out with blunt scissors for a smaller face than hers, too close to be sharp
            vec2 p = (u - .5) * vec2(aspect, 1.); p.y -= (1. - mask) * 1.5; float w = smoothstep(.45, 1.7, aspect); vec2 q = vec2(abs(p.x) - mix(.13, .37, w), p.y + .02 + .10 * abs(p.x)); float a = atan(q.y, q.x), d = length(q / vec2(mix(.20, .40, w), mix(.24, .35, w))) + .07 * (m(vec2(a * 2.6, 3.)) - .5) + .03 * (m(vec2(a * 9., 7.)) - .5), k = smoothstep(.93, 1.07, d);
            vec3 near = texture2D(tDiffuse, clamp(u - (u - .5) * .25, .01, .99)).rgb, in_ = vec3(.36, .22, .13) * (.012 + .20 * dot(near, vec3(.3, .5, .2)) * exp(-3.2 * max(0., d - 1.))) * (.75 + .5 * m(p * 26.)) + vec3(.8, .55, .32) * .05 * exp(-pow((d - 1.05) / .035, 2.)) * dot(near, vec3(1.)); col = mix(col * (1. - .35 * smoothstep(.72, 1., d) * smoothstep(-.84, -.74, p.y)), in_, k * smoothstep(-.80, -.74, p.y)); }
          col *= 1. - smoothstep(.12, .62 - .16 * fear, r) * (.50 + .28 * fear) * (1. - .6 * sack);
          float edge = blood * smoothstep(.34, .02, v.x + .13 * n(v * vec2(5., 7.)) - .06 * n(v * 23.) + .16 * v.y * (1. - v.y)); col = mix(col, vec3(.13, .004, .002) * (.5 + n(v * 9.)), edge * .85);
          if (his > .001) { col = mix(col, dot(col, vec3(.35, .5, .15)) * vec3(1.02, .97, .86), his); // a torn felt brim, too close to be sharp. It hangs lower at the sides, and threads of it hang into the picture
            vec2 q = vec2(c.x * aspect, c.y); float x = q.x + .05, line = .375 - .115 * x * x + .5 * (1. - his) + .018 * (m(vec2(x * 7., 3.)) - .5) + .012 * (m(vec2(x * 31., 9.)) - .5), hang_ = smoothstep(.55, .95, m(vec2(x * 26., 21.))) * (.04 + .11 * m(vec2(x * 5., 33.))), sag = smoothstep(line - .016, line + .016, q.y), hair = smoothstep(line - hang_ - .012, line - hang_ + .03, q.y) * smoothstep(.72, .98, m(vec2(x * 150. + 5. * sin(q.y * 21. + x * 9.), 41.)));
            col *= 1. - max(sag, hair * .85); col *= 1. - .5 * smoothstep(.25, 1.0, abs(q.x)) * smoothstep(-.1, -.5, c.y); }
          if (gore > .001) { // thrown from below, too close to be sharp, and it runs
            vec2 g = vec2(c.x * aspect, c.y); float low = smoothstep(.55, -.6, g.y + .3 * g.x), t = 0., rim = 0., wet = 0.;
            for (int i = 0; i < 4; i++) { float o = float(i), s = 1.7 * pow(1.9, o); vec2 w = mat2(.985, .17, -.17, .985) * g * s + vec2(o * 3.1 + 5., o * 7.3 + 9.);
              for (int y = -1; y <= 2; y++) for (int x = -1; x <= 1; x++) { vec2 id = floor(w) + vec2(x, y); float a = h1(id * 3. + o * 31.), b = h1(id * 5. + 90. + o * 17.), z = h1(id * 7. + 200.); if (a > (.09 + .33 * low) * min(1., gore * 1.3)) continue;
                vec2 e = w - id - .5 - (vec2(b, z) - .5) * .7; float size = .07 + .25 * b * b, len = (.15 + 1.25 * z * b) * gore * gore, k = clamp(-e.y / max(len, .01), 0., 1.); e.y = e.y > 0. ? e.y : min(0., e.y + len);
                float d = length(e * vec2(1. + .25 * z, 1.)) / (size * (1. - .55 * k)) + .5 * (m(g * 19. * (1. + o * .5) + 9.) - .5), in_ = smoothstep(1.02, .72, d); if (in_ > t) { t = in_; wet = smoothstep(.34, .0, length(e / size - vec2(-.32, .36))); } rim = max(rim, smoothstep(1.4, .95, d)); } }
            col *= mix(vec3(1.), vec3(.66, .18, .14), rim * (1. - t) * .8); col = mix(col, vec3(.235, .012, .009) + col * vec3(.20, .012, .01), t * .95) + t * wet * vec3(.10, .05, .045); }
          if (gone > .001) { col = mix(col, vec3(dot(col, vec3(.3, .55, .15))) * vec3(.80, .92, 1.) * .8, gone * .92); col *= 1. - gone * smoothstep(.02, .30, r) * .96; }
          col = pow(max(col, 0.), vec3(1. / bright)); /* her own setting: it lifts the dark and leaves black and white alone */
          col = mix(col, vec3(1., .95, .84), white); col = mix(col, vec3(.2, 0., 0.), red); col += (h(v * vec2(913., 719.) + fract(time) * 7.) - .5) * (.026 + .022 * fear) * (1. - .5 * dot(col, vec3(.33)));
          gl_FragColor = vec4(col * (1. - black), 1.); }` });
    this.composer.addPass(p); this.u = p.uniforms;
  }
  size(w, h, ratio) { this.composer.setPixelRatio(ratio); this.composer.setSize(w, h); this.u.aspect.value = w / h; }
  render(dt) { this.u.time.value = (this.u.time.value + dt) % 100; this.composer.render(dt); }
}
