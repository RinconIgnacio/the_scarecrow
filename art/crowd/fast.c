// What is too slow for Python: cloth that falls on a moving body, the nearest point of a surface, how much sky a point sees, triangles into a picture, and a quick look at it all.
// cc -O3 -march=native -ffast-math -shared -o out/fast.dylib fast.c      Called by fast.py. Metres, y up.
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <dispatch/dispatch.h>
typedef float f;
typedef struct { f lo[3], hi[3]; int a, n; } Node; // n > 0: a leaf with n triangles from ord[a]. else children a, a + 1
typedef struct { int nt, nn; const int *t; int *ord; Node *no; } Tree;
#define FOR(i, n) for (int i = 0; i < (n); i++)
static inline f dot(const f *a, const f *b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
static inline void sub(f *o, const f *a, const f *b) { FOR(k, 3) o[k] = a[k] - b[k]; }
static inline void cross(f *o, const f *a, const f *b) { o[0] = a[1] * b[2] - a[2] * b[1]; o[1] = a[2] * b[0] - a[0] * b[2]; o[2] = a[0] * b[1] - a[1] * b[0]; }
static inline f clampf(f v, f a, f b) { return v < a ? a : v > b ? b : v; }

// ---------- a tree of boxes round triangles ----------
static const f *cen_; static int axis_;
static int by(const void *a, const void *b) { f x = cen_[*(int *)a * 3 + axis_], y = cen_[*(int *)b * 3 + axis_]; return x < y ? -1 : x > y; }
static void split(Tree *T, int i, int a, int n) {
  Node *o = &T->no[i]; if (n <= 4) { o->a = a; o->n = n; return; }
  f lo[3] = { 1e9, 1e9, 1e9 }, hi[3] = { -1e9, -1e9, -1e9 }; FOR(j, n) FOR(k, 3) { f c = cen_[T->ord[a + j] * 3 + k]; lo[k] = fminf(lo[k], c); hi[k] = fmaxf(hi[k], c); }
  axis_ = 0; FOR(k, 3) if (hi[k] - lo[k] > hi[axis_] - lo[axis_]) axis_ = k; qsort(T->ord + a, n, sizeof(int), by); int c = T->nn; T->nn += 2; o->a = c; o->n = 0; split(T, c, a, n / 2); split(T, c + 1, a + n / 2, n - n / 2);
}
static void refit(Tree *T, const f *v) {
  for (int i = T->nn - 1; i >= 0; i--) { Node *o = &T->no[i]; FOR(k, 3) { o->lo[k] = 1e9; o->hi[k] = -1e9; }
    if (o->n) FOR(j, o->n) FOR(c, 3) { const f *p = v + 3 * T->t[T->ord[o->a + j] * 3 + c]; FOR(k, 3) { o->lo[k] = fminf(o->lo[k], p[k]); o->hi[k] = fmaxf(o->hi[k], p[k]); } }
    else FOR(c, 2) { Node *q = &T->no[o->a + c]; FOR(k, 3) { o->lo[k] = fminf(o->lo[k], q->lo[k]); o->hi[k] = fmaxf(o->hi[k], q->hi[k]); } } }
}
static Tree plant(const f *v, int nt, const int *t) {
  Tree T = { nt, 1, t, malloc(nt * sizeof(int)), malloc((2 * nt + 2) * sizeof(Node)) }; f *c = malloc(nt * 12); FOR(i, nt) { T.ord[i] = i; FOR(k, 3) c[i * 3 + k] = (v[t[i * 3] * 3 + k] + v[t[i * 3 + 1] * 3 + k] + v[t[i * 3 + 2] * 3 + k]) / 3; }
  cen_ = c; split(&T, 0, 0, nt); refit(&T, v); free(c); return T;
}
static void fell(Tree *T) { free(T->ord); free(T->no); }
/// Nearest point of triangle abc to p: weights in w, distance squared back
static f onto(const f *p, const f *a, const f *b, const f *c, f *w) {
  f ab[3], ac[3], ap[3]; sub(ab, b, a); sub(ac, c, a); sub(ap, p, a); f d1 = dot(ab, ap), d2 = dot(ac, ap), v = 0, u = 0; f aa = dot(ab, ab), bb = dot(ac, ac), h = dot(ab, ac), den = aa * bb - h * h; if (den < 1e-20f) den = 1e-20f; u = (bb * d1 - h * d2) / den; v = (aa * d2 - h * d1) / den;
  if (u < 0 || v < 0 || u + v > 1) { f best = 1e9, bu = 0, bv = 0; f t = clampf(d1 / fmaxf(aa, 1e-20f), 0, 1), q; // the nearest of three edges
    q = aa * t * t - 2 * t * d1; if (q < best) { best = q; bu = t; bv = 0; } t = clampf(d2 / fmaxf(bb, 1e-20f), 0, 1); q = bb * t * t - 2 * t * d2; if (q < best) { best = q; bu = 0; bv = t; }
    f e = aa - 2 * h + bb; t = clampf((d2 - d1 + aa - h) / fmaxf(e, 1e-20f), 0, 1); q = (1 - t) * (1 - t) * aa + t * t * bb + 2 * t * (1 - t) * h - 2 * ((1 - t) * d1 + t * d2); if (q < best) { bu = 1 - t; bv = t; } u = bu; v = bv; }
  w[0] = 1 - u - v; w[1] = u; w[2] = v; f r = 0; FOR(k, 3) { f x = ap[k] - ab[k] * u - ac[k] * v; r += x * x; } return r;
}
static int nearest(const Tree *T, const f *v, const f *p, f far2, f *w) {
  int st[64], s = 0, best = -1; st[s++] = 0; f x[3];
  while (s) { const Node *o = &T->no[st[--s]]; f d = 0; FOR(k, 3) { f e = fmaxf(0, fmaxf(o->lo[k] - p[k], p[k] - o->hi[k])); d += e * e; } if (d >= far2) continue;
    if (o->n) FOR(j, o->n) { int t = T->ord[o->a + j]; const int *i = T->t + 3 * t; f r = onto(p, v + 3 * i[0], v + 3 * i[1], v + 3 * i[2], x); if (r < far2) { far2 = r; best = t; memcpy(w, x, 12); } }
    else { f m[2]; FOR(c, 2) { const Node *q = &T->no[o->a + c]; m[c] = 0; FOR(k, 3) { f e = fmaxf(0, fmaxf(q->lo[k] - p[k], p[k] - q->hi[k])); m[c] += e * e; } } int c = m[0] < m[1]; st[s++] = o->a + c; st[s++] = o->a + 1 - c; } }
  return best;
}
static void normals(const f *v, int n, int nt, const int *t, f *N) { memset(N, 0, n * 12); FOR(i, nt) { f a[3], b[3], c[3]; const int *q = t + 3 * i; sub(a, v + 3 * q[1], v + 3 * q[0]); sub(b, v + 3 * q[2], v + 3 * q[0]); cross(c, a, b); FOR(j, 3) FOR(k, 3) N[3 * q[j] + k] += c[k]; } FOR(i, n) { f l = 1 / sqrtf(dot(N + 3 * i, N + 3 * i) + 1e-20f); FOR(k, 3) N[3 * i + k] *= l; } }
/// For m points: the triangle, its weights, and how far outside (minus: inside). -1 when nothing is within far
void near_(int n, const f *v, int nt, const int *t, int m, const f *p, f far, int *tri, f *w, f *d) {
  Tree T = plant(v, nt, t); f *N = malloc(n * 12); normals(v, n, nt, t, N);
  FOR(i, m) { tri[i] = nearest(&T, v, p + 3 * i, far * far, w + 3 * i); if (tri[i] < 0) { d[i] = far; continue; } const int *q = t + 3 * tri[i]; f c[3], nn[3], e[3]; FOR(k, 3) { c[k] = nn[k] = 0; FOR(j, 3) { c[k] += w[3 * i + j] * v[3 * q[j] + k]; nn[k] += w[3 * i + j] * N[3 * q[j] + k]; } } sub(e, p + 3 * i, c); d[i] = sqrtf(dot(e, e)) * (dot(e, nn) < 0 ? -1 : 1); }
  fell(&T); free(N);
}
static int hits(const Tree *T, const f *v, const f *o, const f *d, f far, f *at) { // any triangle on the way, or the nearest one when at is given
  int st[64], s = 0, got = -1; st[s++] = 0; f inv[3]; FOR(k, 3) inv[k] = 1 / (fabsf(d[k]) < 1e-9f ? 1e-9f : d[k]);
  while (s) { const Node *q = &T->no[st[--s]]; f a = 0, b = far; FOR(k, 3) { f x = (q->lo[k] - o[k]) * inv[k], y = (q->hi[k] - o[k]) * inv[k]; a = fmaxf(a, fminf(x, y)); b = fminf(b, fmaxf(x, y)); } if (a > b) continue;
    if (!q->n) { st[s++] = q->a; st[s++] = q->a + 1; continue; }
    FOR(j, q->n) { const int *i = T->t + 3 * T->ord[q->a + j]; f e1[3], e2[3], p[3], r[3], u[3]; sub(e1, v + 3 * i[1], v + 3 * i[0]); sub(e2, v + 3 * i[2], v + 3 * i[0]); cross(p, d, e2); f det = dot(e1, p); if (fabsf(det) < 1e-14f) continue; det = 1 / det; sub(r, o, v + 3 * i[0]); f x = dot(r, p) * det; if (x < 0 || x > 1) continue; cross(u, r, e1); f y = dot(d, u) * det; if (y < 0 || x + y > 1) continue; f h = dot(e2, u) * det; if (h > 1e-5f && h < far) { got = T->ord[q->a + j]; if (!at) return got; far = h; *at = h; } } }
  return got;
}
/// How much sky m points see within far metres, rays each. soft 1: something far away counts half, 0: a ray gets out or it does not
void sky(int n, const f *v, int nt, const int *t, int m, const f *p, const f *N, int rays, f far, f lift, int soft, f *out) {
  Tree T = plant(v, nt, t); const Tree *Q = &T;
  dispatch_apply(32, DISPATCH_APPLY_AUTO, ^(size_t c_) { for (int i = (long)m * c_ / 32; i < (long)m * (c_ + 1) / 32; i++) { const f *z = N + 3 * i; f x[3], y[3], up[3] = { fabsf(z[1]) > .9f, fabsf(z[1]) <= .9f, 0 }; cross(x, up, z); f l = 1 / sqrtf(dot(x, x) + 1e-20f); FOR(k, 3) x[k] *= l; cross(y, z, x); f sum = 0, spin = fmodf(i * .7548777f, 1); f o[3]; FOR(k, 3) o[k] = p[3 * i + k] + z[k] * lift;
    FOR(r, rays) { f u = (r + .5f) / rays, a = 6.2831853f * fmodf(r * .6180340f + spin, 1), s = sqrtf(u), c = sqrtf(1 - u), d[3], h = far; FOR(k, 3) d[k] = x[k] * s * cosf(a) + y[k] * s * sinf(a) + z[k] * c; if (hits(Q, v, o, d, far, soft ? &h : NULL) < 0) sum += 1; else if (soft) sum += (h / far) * (h / far); }
    out[i] = sum / rays; } });
  fell(&T);
}

// ---------- cloth ----------
/// Small steps, one pass over every thread each. e: pairs that keep their length r (c: how much they give), first ne of them hold always, the rest only push (c again).
/// pins: points led along pt (K, np, 3) with strength pk. body: bv (K, m, 3), triangles bt, bo: how far off its skin. K pictures of the body are gone through in the first `go` of all steps.
/// lim: when a pair is longer than r it always pulls. self: how thick the cloth is for itself. out: the way there, one picture every `every` steps.
int sim(int n, f *x, f *vel, const f *w, int ne, const int *e, const f *r, const f *c, int np, const int *pi, const f *pt, const f *pk, int K, int m, const f *bv, int nt, const int *bt, const f *bo, int steps, f dt, f go, const f *g, f air, f rub, f self, const f *wind, int every, f *out) {
  f *q = malloc(n * 12), *B = malloc(m * 12), *B0 = malloc(m * 12), *N = malloc(m * 12); int *hit = malloc(n * 4); memset(hit, -1, n * 4); memcpy(B, bv, m * 12); __block Tree T = { 0 }; if (nt) T = plant(B, nt, bt); int frames = 0, dead = 0;
  f cell = self * 2.f; int H = 1; while (H < n * 2) H *= 2; int *head = malloc(H * 4), *next = malloc(n * 4); f a = 1 / (dt * dt), keep = expf(-air * dt); f *V = malloc(n * 12); memcpy(V, vel, n * 12); f *x0 = NULL; if (self > 0) { x0 = malloc(n * 12); memcpy(x0, x, n * 12); }
#define KEY(X, Y, Z) (((unsigned)((X) * 73856093) ^ (unsigned)((Y) * 19349663) ^ (unsigned)((Z) * 83492791)) & (H - 1))
  FOR(s, steps) {
    f k = fminf(1, (s + 1) / fmaxf(1, steps * go)) * (K - 1); int k0 = (int)k; if (k0 > K - 2) k0 = K - 2; if (k0 < 0) k0 = 0; f u = K > 1 ? k - k0 : 0; int k1 = K > 1 ? k0 + 1 : k0; memcpy(B0, B, m * 12); const f *b0 = bv + (size_t)k0 * m * 3, *b1 = bv + (size_t)k1 * m * 3; if (s < steps * go + 2) FOR(i, m * 3) B[i] = b0[i] + (b1[i] - b0[i]) * u;
    if (nt && s % 4 == 0 && (s < steps * go + 6 || s == 0)) { refit(&T, B); normals(B, m, nt, bt, N); }
    FOR(i, n) { f *X = x + 3 * i, *Y = V + 3 * i; memcpy(q + 3 * i, X, 12); if (w[i] <= 0) continue; f gust = wind ? .6f + .8f * sinf(s * dt * 5.1f + X[0] * 3 + X[1] * 2.3f) * sinf(s * dt * 2.7f + X[2] * 4) : 0; FOR(j, 3) { Y[j] = (Y[j] + (g[j] + (wind ? wind[j] * gust : 0)) * dt) * keep; } f sp = sqrtf(dot(Y, Y)); if (sp > 6) FOR(j, 3) Y[j] *= 6 / sp; FOR(j, 3) X[j] += Y[j] * dt; }
    const f *p0 = pt + (size_t)k0 * np * 3, *p1 = pt + (size_t)k1 * np * 3; FOR(i, np) { f *X = x + 3 * pi[i]; FOR(j, 3) X[j] += (p0[3 * i + j] + (p1[3 * i + j] - p0[3 * i + j]) * u - X[j]) * pk[i]; }
    int back = s & 1; FOR(i_, ne) { int i = back ? ne - 1 - i_ : i_; f *A = x + 3 * e[2 * i], *C = x + 3 * e[2 * i + 1], d[3]; f wa = w[e[2 * i]], wc = w[e[2 * i + 1]], ws = wa + wc; if (ws <= 0) continue; sub(d, C, A); f l = sqrtf(dot(d, d)) + 1e-9f, z = (l - r[i]) / (l * (ws + c[i] * a)); FOR(j, 3) { A[j] += d[j] * z * wa; C[j] -= d[j] * z * wc; } }
    if (self > 0 && s % 3 == 0) { memset(head, -1, H * 4); FOR(i, n) { f *X = x + 3 * i; int h = KEY((int)floorf(X[0] / cell), (int)floorf(X[1] / cell), (int)floorf(X[2] / cell)); next[i] = head[h]; head[h] = i; }
      FOR(i, n) { f *X = x + 3 * i; int cx = (int)floorf(X[0] / cell), cy = (int)floorf(X[1] / cell), cz = (int)floorf(X[2] / cell), ux = X[0] / cell - cx > .5f ? 1 : -1, uy = X[1] / cell - cy > .5f ? 1 : -1, uz = X[2] / cell - cz > .5f ? 1 : -1; FOR(o, 8) { int h = KEY(cx + (o & 1) * ux, cy + (o >> 1 & 1) * uy, cz + (o >> 2) * uz); for (int j = head[h]; j >= 0; j = next[j]) if (j > i) { f d[3]; sub(d, x + 3 * j, X); f l = dot(d, d); if (l >= self * self || l < 1e-12f) continue; f d0[3]; sub(d0, x0 + 3 * j, x0 + 3 * i); f l0 = dot(d0, d0); f lim = self; if (l0 < self * self) { lim = sqrtf(l0) * .7f; if (l >= lim * lim) continue; } l = sqrtf(l); f ws = w[i] + w[j]; if (ws <= 0) continue; f z = .5f * (lim - l) / (l * ws); FOR(k_, 3) { X[k_] -= d[k_] * z * w[i]; x[3 * j + k_] += d[k_] * z * w[j]; }
            f vi[3], vj[3]; FOR(k_, 3) { vi[k_] = X[k_] - q[3 * i + k_]; vj[k_] = x[3 * j + k_] - q[3 * j + k_]; f av = .5f * (vi[k_] + vj[k_]); X[k_] += .15f * (av - vi[k_]) * (w[i] > 0); x[3 * j + k_] += .15f * (av - vj[k_]) * (w[j] > 0); } } } } }
    if (nt) dispatch_apply(8, DISPATCH_APPLY_AUTO, ^(size_t c_) { for (int i = n * c_ / 8; i < (int)(n * (c_ + 1) / 8); i++) { if (w[i] <= 0) continue; f *X = x + 3 * i, z[3]; if ((s + i) % 6 == 0 || s == 0) { f far = .0036f; int was = hit[i]; if (was >= 0) { const int *q_ = bt + 3 * was; far = fminf(far, onto(X, B + 3 * q_[0], B + 3 * q_[1], B + 3 * q_[2], z) + 1e-9f); } hit[i] = nearest(&T, B, X, far, z); if (hit[i] < 0 && far < .0036f) hit[i] = was; } if (hit[i] < 0) continue; const int *t = bt + 3 * hit[i]; onto(X, B + 3 * t[0], B + 3 * t[1], B + 3 * t[2], z); f C[3], C0[3], M[3], d[3], off = 0; FOR(k_, 3) { C[k_] = C0[k_] = M[k_] = 0; FOR(j, 3) { C[k_] += z[j] * B[3 * t[j] + k_]; C0[k_] += z[j] * B0[3 * t[j] + k_]; M[k_] += z[j] * N[3 * t[j] + k_]; } } FOR(j, 3) off += z[j] * bo[t[j]]; f l = 1 / sqrtf(dot(M, M) + 1e-12f); FOR(k_, 3) M[k_] *= l; sub(d, X, C); f h = dot(d, M); if (h >= off || h < -.05f) continue;
        f push = off - h; FOR(k_, 3) X[k_] += M[k_] * push; f mv[3]; FOR(k_, 3) mv[k_] = X[k_] - q[3 * i + k_] - (C[k_] - C0[k_]); f nn = dot(mv, M); FOR(k_, 3) mv[k_] -= nn * M[k_]; f tl = sqrtf(dot(mv, mv)) + 1e-12f, s_ = fminf(1, rub * push / tl); FOR(k_, 3) X[k_] -= mv[k_] * s_; } });
    FOR(i, n) FOR(j, 3) V[3 * i + j] = (x[3 * i + j] - q[3 * i + j]) / dt; if (!(x[0] == x[0])) { dead = 1; break; }
    if (out && every && (s + 1) % every == 0) memcpy(out + (size_t)n * 3 * frames++, x, n * 12);
  }
  memcpy(vel, V, n * 12); free(q); free(B); free(B0); free(N); free(hit); free(head); free(next); free(V); free(x0); if (nt) fell(&T); return dead ? -1 : frames;
}

// ---------- pictures ----------
/// Triangles whose corners have places in the picture (uv in pixels, y down): a attributes a corner into out (h, w, a). z: how sure (the middle of a triangle wins over its rim)
void raster(int nt, const f *uv, int a, const f *attr, int w, int h, f *out, f *sure) {
  FOR(i, nt) { const f *p = uv + 6 * i; f x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; FOR(j, 3) { x0 = fminf(x0, p[2 * j]); x1 = fmaxf(x1, p[2 * j]); y0 = fminf(y0, p[2 * j + 1]); y1 = fmaxf(y1, p[2 * j + 1]); } f det = (p[2] - p[0]) * (p[5] - p[1]) - (p[4] - p[0]) * (p[3] - p[1]); if (fabsf(det) < 1e-9f) continue;
    int X0 = (int)fmaxf(0, floorf(x0 - 1)), X1 = (int)fminf(w - 1, ceilf(x1 + 1)), Y0 = (int)fmaxf(0, floorf(y0 - 1)), Y1 = (int)fminf(h - 1, ceilf(y1 + 1));
    for (int y = Y0; y <= Y1; y++) for (int x = X0; x <= X1; x++) { f px = x + .5f - p[0], py = y + .5f - p[1]; f u = (px * (p[5] - p[1]) - (p[4] - p[0]) * py) / det, v = ((p[2] - p[0]) * py - px * (p[3] - p[1])) / det, t = 1 - u - v, m = fminf(t, fminf(u, v)); f slack = -.75f * sqrtf((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) / fabsf(det); if (m < fminf(slack, -1e-4f)) continue; f s = m >= 0 ? 1 : .5f + m * .001f; if (s <= sure[y * w + x]) continue; sure[y * w + x] = s; FOR(k, a) out[(y * w + x) * a + k] = t * attr[i * 3 * a + k] + u * attr[(i * 3 + 1) * a + k] + v * attr[(i * 3 + 2) * a + k]; } }
}
/// A quick look: triangles (corner colours and normals), a camera (eye, right, up, ahead, how long its lens), one lamp with shadow, some light from everywhere. out: h, w, 3, linear
void look(int n, const f *v, int nt, const int *t, const f *N, const f *col, const f *cam, f lens, int w, int h, const f *lamp, const f *lampc, const f *amb, f *out) {
  f *z = malloc(w * h * 4); int *id = malloc(w * h * 4); FOR(i, w * h) { z[i] = 1e9; id[i] = -1; } Tree T = plant(v, nt, t); const f *E = cam, *R = cam + 3, *U = cam + 6, *A = cam + 9; f S = lens * h;
  FOR(i, nt) { f s[3][3]; int bad = 0; FOR(j, 3) { f d[3]; sub(d, v + 3 * t[3 * i + j], E); f q = dot(d, A); if (q < .03f) { bad = 1; break; } s[j][0] = w * .5f + S * dot(d, R) / q; s[j][1] = h * .5f - S * dot(d, U) / q; s[j][2] = 1 / q; } if (bad) continue; f det = (s[1][0] - s[0][0]) * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * (s[1][1] - s[0][1]); if (fabsf(det) < 1e-9f) continue;
    int X0 = (int)fmaxf(0, fminf(s[0][0], fminf(s[1][0], s[2][0]))), X1 = (int)fminf(w - 1, fmaxf(s[0][0], fmaxf(s[1][0], s[2][0]))), Y0 = (int)fmaxf(0, fminf(s[0][1], fminf(s[1][1], s[2][1]))), Y1 = (int)fminf(h - 1, fmaxf(s[0][1], fmaxf(s[1][1], s[2][1])));
    for (int y = Y0; y <= Y1; y++) for (int x = X0; x <= X1; x++) { f px = x + .5f - s[0][0], py = y + .5f - s[0][1], a = (px * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * py) / det, b = ((s[1][0] - s[0][0]) * py - px * (s[1][1] - s[0][1])) / det; if (a < 0 || b < 0 || a + b > 1) continue; f q = 1 / (s[0][2] * (1 - a - b) + s[1][2] * a + s[2][2] * b); if (q < z[y * w + x]) { z[y * w + x] = q; id[y * w + x] = i; } } }
  FOR(y, h) FOR(x, w) { int i = id[y * w + x]; f *o = out + 3 * (y * w + x); if (i < 0) continue; f d[3], P[3], W[3]; FOR(k, 3) d[k] = A[k] + R[k] * (x + .5f - w * .5f) / S - U[k] * (y + .5f - h * .5f) / S; FOR(k, 3) P[k] = E[k] + d[k] * z[y * w + x]; const int *q = t + 3 * i; onto(P, v + 3 * q[0], v + 3 * q[1], v + 3 * q[2], W); f M[3] = { 0 }, C[3] = { 0 }; FOR(j, 3) FOR(k, 3) { M[k] += W[j] * N[(i * 3 + j) * 3 + k]; C[k] += W[j] * col[(i * 3 + j) * 3 + k]; } f l = 1 / sqrtf(dot(M, M) + 1e-12f); if (dot(M, d) > 0) l = -l; FOR(k, 3) M[k] *= l;
    f L[3]; sub(L, lamp, P); f r = sqrtf(dot(L, L)); FOR(k, 3) L[k] /= r; f nl = fmaxf(0, dot(M, L)), O[3]; FOR(k, 3) O[k] = P[k] + M[k] * .002f; if (nl > 0 && hits(&T, v, O, L, r, NULL) >= 0) nl = 0; f sk = .55f + .45f * M[1], oc = 0; FOR(j, 6) { f a = j * 1.047f + fmodf((x * 7 + y * 13) * .381f, 1), D[3], V1[3] = { cosf(a), .4f + .2f * (j & 1), sinf(a) }; FOR(k, 3) D[k] = M[k] * .8f + V1[k]; oc += hits(&T, v, O, D, .25f, NULL) < 0; } oc = .25f + .75f * oc / 6; FOR(k, 3) o[k] = C[k] * (nl * lampc[k] / (r * r) + amb[k] * sk * oc); }
  fell(&T); free(z); free(id);
}
