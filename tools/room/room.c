/*
 * A living room, as dust. Built out of simple solids, scattered with points,
 * and each point lit properly: by the lamp, by the sky through the window,
 * and by a low sun, and by what bounces off everything else.
 *
 *   cc -O3 -march=native -ffast-math -fopenmp tools/room/room.c -o /tmp/room -lm && /tmp/room public/room
 *
 * It's nobody's room yet. The app only needs points with a colour and a number
 * saying what they belong to, so a scan of somebody's real room can go here.
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float x, y, z; } V;
static V v(float x, float y, float z) { V a = {x, y, z}; return a; }
static V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static V mul(V a, float k) { return v(a.x * k, a.y * k, a.z * k); }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V unit(V a) { return mul(a, 1.f / sqrtf(dot(a, a) + 1e-20f)); }
static float U(uint32_t *s) { *s ^= *s << 13; *s ^= *s >> 17; *s ^= *s << 5; return (*s >> 8) * (1.f / 16777216.f); }

/* What things are, for the app (src/room/scene.ts has the same list) */
enum { SHELL, PHOTOS, STORIES, SONGS, RECORD, VOICES, FILMS, SCREEN, SMALL, CHAIR, LAMP, SHADE, WINDOW, DOOR, PAPER, OTHER, THINGS };
enum { BOX, CYL, ELL };
typedef struct { int kind, id, mat, noray; V c, h; float yaw, cs, sn, round, dens; V col; float bound; } P;
static P S[900]; static int n = 0;
static P *put(int kind, int id, V c, V h, float yaw, V col) {
  P *p = &S[n++]; memset(p, 0, sizeof *p); p->kind = kind; p->id = id; p->c = c; p->h = h; p->yaw = yaw; p->cs = cosf(yaw); p->sn = sinf(yaw); p->col = col; p->dens = 1; p->bound = sqrtf(dot(h, h)); return p;
}
static V rgb(int x) { return v(((x >> 16) & 255) / 255.f, ((x >> 8) & 255) / 255.f, (x & 255) / 255.f); }
/* From where a piece of furniture stands, and which way it's turned */
static V O; static float OY;
static V at(float x, float y, float z) { float c = cosf(OY), s = sinf(OY); return v(O.x + x * c + z * s, O.y + y, O.z - x * s + z * c); }
static P *box(int id, float x, float y, float z, float w, float h, float d, int col) { return put(BOX, id, at(x, y + h / 2, z), v(w / 2, h / 2, d / 2), OY, rgb(col)); }
static P *cyl(int id, float x, float y, float z, float r, float h, int col) { return put(CYL, id, at(x, y + h / 2, z), v(r, h / 2, r), OY, rgb(col)); }
static P *ell(int id, float x, float y, float z, float rx, float ry, float rz, int col) { return put(ELL, id, at(x, y, z), v(rx, ry, rz), OY, rgb(col)); }
static V in(const P *p, V a) { return v(a.x * p->cs - a.z * p->sn, a.y, a.x * p->sn + a.z * p->cs); }
static V out(const P *p, V a) { return v(a.x * p->cs + a.z * p->sn, a.y, -a.x * p->sn + a.z * p->cs); }

#define X0 -2.35f
#define X1 2.35f
#define Z0 -2.15f
#define Z1 2.15f
#define TOP 2.5f
/* The window's in the left wall */
#define WZ0 -1.05f
#define WZ1 .55f
#define WY0 .86f
#define WY1 2.12f

static float hit(const P *p, V o, V d, float far) {
  V q = sub(o, p->c); float b = dot(q, d), c = dot(q, q) - p->bound * p->bound;
  if (c > 0 && (b > 0 || b * b < c)) return far;
  V a = in(p, q), e = in(p, d);
  if (p->kind == BOX) {
    float t0 = 1e-4f, t1 = far; const float *A = &a.x, *E = &e.x, *H = &p->h.x;
    for (int i = 0; i < 3; i++) { float k = 1.f / (fabsf(E[i]) < 1e-9f ? 1e-9f : E[i]), u = (-H[i] - A[i]) * k, w = (H[i] - A[i]) * k; if (u > w) { float s = u; u = w; w = s; } if (u > t0) t0 = u; if (w < t1) t1 = w; if (t0 > t1) return far; }
    return t0;
  }
  if (p->kind == ELL) { a = v(a.x / p->h.x, a.y / p->h.y, a.z / p->h.z); V f = v(e.x / p->h.x, e.y / p->h.y, e.z / p->h.z); float A = dot(f, f), B = dot(a, f), C = dot(a, a) - 1, D = B * B - A * C; if (D < 0) return far; float t = (-B - sqrtf(D)) / A; return t > 1e-4f && t < far ? t : far; }
  float r = p->h.x, A = e.x * e.x + e.z * e.z, B = a.x * e.x + a.z * e.z, C = a.x * a.x + a.z * a.z - r * r, best = far;
  if (A > 1e-9f) { float D = B * B - A * C; if (D < 0) return far; float t = (-B - sqrtf(D)) / A; if (t > 1e-4f && t < best && fabsf(a.y + t * e.y) < p->h.y) best = t; }
  for (int s = -1; s < 2; s += 2) if (fabsf(e.y) > 1e-9f) { float t = (s * p->h.y - a.y) / e.y; if (t > 1e-4f && t < best) { float x = a.x + t * e.x, z = a.z + t * e.z; if (x * x + z * z < r * r) best = t; } }
  return best;
}
static int blocked(V o, V d, float far) { for (int i = 0; i < n; i++) if (!S[i].noray && hit(&S[i], o, d, far) < far) return 1; return 0; }
static const V BULB = {-1.72f, 1.5f, -1.02f}; static V SUN;
/* lamp, sky, sun: straight from each */
static void direct(V p, V N, uint32_t *s, int nl, int ns, int nu, float *L) {
  L[0] = L[1] = L[2] = 0;
  for (int i = 0; i < nl; i++) { V r = unit(v(U(s) - .5f, U(s) - .5f, U(s) - .5f)), q = sub(add(BULB, mul(r, .13f)), p); float d2 = dot(q, q), d = sqrtf(d2); q = mul(q, 1 / d); float c = dot(N, q); if (c > 0 && !blocked(p, q, d - .02f)) { /* more of it up and down than sideways, because of the shade */ float up = fabsf(q.y); L[0] += c / d2 * (.3f + 1.15f * up * up) / nl; } }
  for (int i = 0; i < ns; i++) { V w = v(X0 - .03f, WY0 + U(s) * (WY1 - WY0), WZ0 + U(s) * (WZ1 - WZ0)), q = sub(w, p); float d2 = dot(q, q), d = sqrtf(d2); q = mul(q, 1 / d); float c = dot(N, q), k = -q.x; if (c > 0 && k > 0 && !blocked(p, q, d - .06f)) L[1] += c * k / d2 * (.55f + .9f * fmaxf(0, q.y + .3f)) / ns; }
  for (int i = 0; i < nu; i++) { V q = unit(add(SUN, mul(v(U(s) - .5f, U(s) - .5f, U(s) - .5f), .035f))); float c = dot(N, q); if (c <= 0 || q.x >= 0) continue; float t = (X0 - p.x) / q.x, y = p.y + t * q.y, z = p.z + t * q.z; if (t > 0 && y > WY0 && y < WY1 && z > WZ0 && z < WZ1 && fabsf(z - (WZ0 + WZ1) / 2) > .03f && fabsf(y - 1.72f) > .025f && !blocked(p, q, t - .06f)) L[2] += c / nu; }
}
static V shell(V o, V d, float *t, V *N) {
  float b = 1e9f; V c = v(.6f, .6f, .6f);
  float k[6] = {(X0 - o.x) / d.x, (X1 - o.x) / d.x, -o.y / d.y, (TOP - o.y) / d.y, (Z0 - o.z) / d.z, (Z1 - o.z) / d.z}; V m[6] = {{1, 0, 0}, {-1, 0, 0}, {0, 1, 0}, {0, -1, 0}, {0, 0, 1}, {0, 0, -1}};
  for (int i = 0; i < 6; i++) if (k[i] > 1e-4f && k[i] < b) { b = k[i]; *N = m[i]; c = i == 2 ? v(.36f, .24f, .15f) : i == 3 ? v(.82f, .8f, .76f) : v(.42f, .52f, .5f); }
  *t = b; return c;
}
static void light(V p, V N, uint32_t *s, float *L) {
  direct(p, N, s, 20, 36, 10, L);
  float B[3] = {0, 0, 0}; const int R = 72;
  for (int i = 0; i < R; i++) {
    V o = p, m = N; float w = 1;
    for (int b = 0; b < 2; b++) {
      V r = unit(add(m, unit(v(U(s) * 2 - 1, U(s) * 2 - 1, U(s) * 2 - 1)))); float t; V M; V c = shell(o, r, &t, &M); int k = -1;
      for (int j = 0; j < n; j++) if (!S[j].noray) { float u = hit(&S[j], o, r, t); if (u < t) { t = u; k = j; } }
      V h = add(o, mul(r, t));
      if (k >= 0) { c = S[k].col; V q = in(&S[k], sub(h, S[k].c)); if (S[k].kind == BOX) { V f = v(fabsf(q.x) / S[k].h.x, fabsf(q.y) / S[k].h.y, fabsf(q.z) / S[k].h.z); M = f.x > f.y && f.x > f.z ? v(q.x > 0 ? 1 : -1, 0, 0) : f.y > f.z ? v(0, q.y > 0 ? 1 : -1, 0) : v(0, 0, q.z > 0 ? 1 : -1); } else if (S[k].kind == ELL) M = unit(v(q.x / (S[k].h.x * S[k].h.x), q.y / (S[k].h.y * S[k].h.y), q.z / (S[k].h.z * S[k].h.z))); else M = fabsf(q.y) > S[k].h.y - 1e-3f ? v(0, q.y > 0 ? 1 : -1, 0) : unit(v(q.x, 0, q.z)); M = out(&S[k], M); }
      w *= .3f * c.x + .59f * c.y + .11f * c.z; o = add(h, mul(M, 2e-3f)); m = M;
      float D[3]; direct(o, M, s, 1, 2, 1, D); for (int a = 0; a < 3; a++) B[a] += w * D[a] / R;
    }
  }
  /* (each light's as strong as the room needs it) */
  for (int a = 0; a < 3; a++) L[a] += B[a] * (a == 0 ? 1.f : 1.f);
}

/* ——— What's in it */
static void furnish(void) {
  /* The fireplace, in the middle of the far wall */
  O = v(.1f, 0, Z0); OY = 0;
  box(OTHER, 0, 0, .13f, 1.42f, .06f, .62f, 0x6d6a66); box(OTHER, -.53f, .06f, .14f, .26f, 1.04f, .28f, 0x8d8578); box(OTHER, .53f, .06f, .14f, .26f, 1.04f, .28f, 0x8d8578); box(OTHER, 0, .78f, .14f, .82f, .32f, .28f, 0x8d8578); box(OTHER, 0, 1.1f, .17f, 1.56f, .055f, .36f, 0xb3a893)->round = .012f; box(OTHER, 0, .06f, .06f, .8f, .72f, .1f, 0x17130f);
  for (int i = 0; i < 9; i++) cyl(OTHER, -.24f + i * .06f, .09f, .28f, .008f, .2f, 0x2b2724); for (int i = 0; i < 14; i++) ell(OTHER, -.22f + .034f * i, .15f + .03f * (i % 3), .19f + .03f * (i % 2), .05f, .04f, .045f, i % 3 ? 0x2a211c : 0x8c3f1b);
  /* a clock, two candlesticks and a jug */
  box(OTHER, 0, 1.155f, .17f, .26f, .2f, .11f, 0x4f3220)->round = .03f; P *face = cyl(OTHER, 0, 1.2f, .226f, .001f, .001f, 0xffffff); face->kind = ELL; face->h = v(.075f, .075f, .012f); face->c = at(0, 1.265f, .226f); face->bound = .11f; face->col = rgb(0xefe7d2);
  for (int s = -1; s < 2; s += 2) { cyl(OTHER, s * .58f, 1.155f, .18f, .045f, .018f, 0xc79a48); cyl(OTHER, s * .58f, 1.17f, .18f, .012f, .15f, 0xc79a48); cyl(OTHER, s * .58f, 1.32f, .18f, .011f, .13f, 0xefe8d8); }
  ell(OTHER, .36f, 1.225f, .18f, .058f, .07f, .058f, 0x3d6c8c); cyl(OTHER, .36f, 1.28f, .18f, .032f, .05f, 0x3d6c8c);
  /* Six frames, over it */
  float fr[6][4] = {{-.42f, 1.5f, .34f, .44f}, {.0f, 1.52f, .42f, .31f}, {.46f, 1.48f, .36f, .27f}, {-.42f, 2.0f, .4f, .29f}, {.02f, 1.89f, .33f, .43f}, {.45f, 1.83f, .33f, .43f}};
  for (int i = 0; i < 6; i++) { float x = fr[i][0], y = fr[i][1], w = fr[i][2], h = fr[i][3], b = .02f; int c = i % 3 == 0 ? 0x2b211a : i % 3 == 1 ? 0xa77d3d : 0x5a3a22; box(PHOTOS, x, y - b, .015f, w + 2 * b, b, .03f, c); box(PHOTOS, x, y + h, .015f, w + 2 * b, b, .03f, c); box(PHOTOS, x - w / 2 - b / 2, y, .015f, b, h, .03f, c); box(PHOTOS, x + w / 2 + b / 2, y, .015f, b, h, .03f, c); }

  /* The books, in the alcove on the left */
  O = v(-1.62f, 0, Z0 + .16f); OY = 0;
  box(STORIES, -.5f, 0, 0, .03f, 1.95f, .3f, 0x5b3b24); box(STORIES, .5f, 0, 0, .03f, 1.95f, .3f, 0x5b3b24); box(STORIES, 0, 0, -.14f, 1.f, 1.95f, .015f, 0x3e2818);
  uint32_t s = 77; int cs[14] = {0x7b2a22, 0x23445a, 0xcdbb91, 0x3c5a3c, 0x8a6a2f, 0x2c2a33, 0xb5532c, 0xe0d6bd, 0x4d2f45, 0x55707a, 0x6b1f1f, 0x1f3a34, 0xa88a5a, 0x394a75};
  for (int r = 0; r < 6; r++) { float y = .06f + r * .315f; box(STORIES, 0, y, 0, 1.f, .022f, .29f, 0x6a4529); if (r == 5) { ell(STORIES, -.25f, y + .09f, 0, .08f, .07f, .08f, 0x9c6b3e); continue; }
    for (float x = -.47f; x < .44f;) { float w = .017f + .032f * U(&s), h = .19f + .08f * U(&s), d = .15f + .06f * U(&s); if (U(&s) < .05f) { x += .06f + .05f * U(&s); continue; } if (r == 2 && x > .1f && x < .34f) { x += .02f; if (x > .32f) x = .35f; continue; } P *b = box(STORIES, x + w / 2, y + .022f, .13f - d / 2 - .02f * U(&s), w * .93f, h, d, cs[(int)(U(&s) * 14)]); b->dens = 1.35f; x += w; } }
  /* (and one thing that isn't a book) */
  box(STORIES, .22f, .06f + 2 * .315f + .022f, .02f, .17f, .13f, .012f, 0xc7a45a);

  /* The radiogram, on the right, with its lid up */
  O = v(1.5f, 0, Z0 + .27f); OY = 0;
  for (int i = 0; i < 4; i++) cyl(SONGS, i % 2 ? .5f : -.5f, 0, i < 2 ? -.17f : .17f, .018f, .2f, 0x3b2415);
  P *q = box(SONGS, 0, .2f, 0, 1.18f, .52f, .46f, 0x8a4f28); q->round = .02f; q->mat = 3;
  box(SONGS, -.3f, .27f, .232f, .5f, .38f, .012f, 0xb59a6a)->mat = 4; box(SONGS, .3f, .27f, .232f, .5f, .38f, .012f, 0x6f3d1e)->mat = 3; box(SONGS, .1f, .45f, .243f, .03f, .06f, .02f, 0xd3a955);
  P *lid = box(SONGS, 0, .72f, -.205f, 1.14f, .42f, .025f, 0x7d4522); lid->mat = 3; box(SONGS, -.12f, .72f, .03f, .62f, .03f, .37f, 0x23201f); cyl(SONGS, -.18f, .75f, .03f, .155f, .012f, 0x3a3836);
  cyl(RECORD, -.18f, .764f, .03f, .15f, .006f, 0x111114)->mat = 5; cyl(SONGS, .1f, .75f, -.08f, .02f, .06f, 0xd0cbc0); for (int i = 0; i < 10; i++) ell(SONGS, .1f - .021f * i, .805f, -.08f + .013f * i, .012f, .007f, .009f, 0xd8d3c8);
  for (int i = 0; i < 16; i++) box(SONGS, .34f + .012f * i, .72f, .02f, .008f, .3f - .006f * (i % 4), .31f, cs[i % 14]);

  /* The television, on its legs, by the other wall, turned to the chair */
  O = v(1.88f, 0, -.62f); OY = -1.22f;
  for (int i = 0; i < 4; i++) cyl(FILMS, i % 2 ? .27f : -.27f, 0, i < 2 ? -.15f : .15f, .014f, .42f, 0x2e1c10);
  P *tv = box(FILMS, 0, .42f, 0, .72f, .52f, .42f, 0x7a4a29); tv->round = .025f; tv->mat = 3; box(FILMS, -.07f, .455f, .212f, .54f, .45f, .012f, 0x1c1916)->round = .03f;
  P *sc = put(ELL, SCREEN, at(-.07f, .68f, .208f), v(.235f, .19f, .035f), OY, rgb(0x9fb4b8)); sc->dens = 2.2f; sc->mat = 6; for (int i = 0; i < 2; i++) { P *k = cyl(FILMS, .28f, .78f - i * .11f, .22f, .026f, .02f, 0xcbbf9f); k->kind = ELL; k->h = v(.026f, .026f, .02f); } for (int i = 0; i < 6; i++) box(FILMS, .28f, .49f + i * .022f, .216f, .09f, .008f, .008f, 0xb8a988);
  for (int k = -1; k < 2; k += 2) for (int i = 0; i < 12; i++) ell(FILMS, k * (.03f + i * .02f), .95f + i * .035f, -.05f, .005f, .02f, .005f, 0xc9ccd0);

  /* The telephone, on its own little table, by the door */
  O = v(2.02f, 0, .38f); OY = -1.57f;
  cyl(VOICES, 0, .6f, 0, .23f, .025f, 0x5f3a20)->mat = 3; cyl(VOICES, 0, .03f, 0, .022f, .58f, 0x4a2b17); cyl(VOICES, 0, 0, 0, .15f, .03f, 0x4a2b17); 
  box(VOICES, 0, .625f, .0f, .2f, .06f, .18f, 0xa8231b)->round = .025f; ell(VOICES, 0, .69f, -.01f, .075f, .045f, .07f, 0xa8231b); P *dial = put(ELL, VOICES, at(0, .705f, .045f), v(.056f, .04f, .03f), OY, rgb(0xeee6d4)); dial->dens = 2; for (int i = 0; i < 11; i++) ell(VOICES, -.11f + i * .022f, .765f + .012f * (i > 1 && i < 9), -.03f, .018f, .017f, .02f, 0x8d1b14); for (int k = -1; k < 2; k += 2) ell(VOICES, k * .115f, .752f, -.03f, .032f, .028f, .032f, 0x8d1b14); for (int i = 0; i < 26; i++) { float a = i * .9f; ell(VOICES, .13f + .012f * cosf(a), .73f - .021f * i * .9f + .1f * (i > 13) * (i - 13) * .16f, .012f * sinf(a), .007f, .007f, .007f, 0x6d1510); }

  /* The chair, turned a little to the fire */
  O = v(-.92f, 0, -.42f); OY = .62f; int g = 0x3f6457;
  P *c; for (int i = 0; i < 4; i++) cyl(CHAIR, i % 2 ? .3f : -.3f, 0, i < 2 ? -.3f : .28f, .022f, .13f, 0x2e1c10);
  c = box(CHAIR, 0, .13f, .0f, .74f, .2f, .74f, g); c->round = .05f; c = box(CHAIR, 0, .32f, .06f, .54f, .16f, .62f, 0x49705f); c->round = .065f; c = box(CHAIR, 0, .3f, -.33f, .72f, .74f, .19f, g); c->round = .09f; c = box(CHAIR, 0, .5f, -.22f, .5f, .46f, .13f, 0x49705f); c->round = .06f;
  for (int k = -1; k < 2; k += 2) { c = box(CHAIR, k * .35f, .2f, .02f, .17f, .42f, .7f, g); c->round = .075f; c = box(CHAIR, k * .345f, .42f, -.27f, .13f, .5f, .22f, g); c->round = .06f; }
  c = box(CHAIR, .06f, .47f, -.09f, .34f, .32f, .1f, 0xc8862f); c->round = .05f; c->mat = 7; c = box(CHAIR, .35f, .615f, .06f, .2f, .02f, .34f, 0xd9ccb0); c->mat = 7;

  /* Beside it: the tin, and a cup */
  O = v(-1.72f, 0, -.42f); OY = .2f;
  cyl(SMALL, 0, .5f, 0, .25f, .025f, 0x6c4425)->mat = 3; for (int i = 0; i < 3; i++) cyl(SMALL, .16f * cosf(i * 2.094f), 0, .16f * sinf(i * 2.094f), .014f, .5f, 0x4a2b17);
  cyl(SMALL, .02f, .525f, .05f, .105f, .1f, 0x9d2f2a)->mat = 8; cyl(SMALL, .02f, .625f, .05f, .108f, .02f, 0xc9a04e); cyl(SMALL, -.14f, .525f, -.08f, .036f, .07f, 0xe9e2d0); cyl(SMALL, -.14f, .525f, -.08f, .065f, .008f, 0xe9e2d0);

  /* The lamp behind it */
  O = v(BULB.x, 0, BULB.z); OY = 0;
  cyl(LAMP, 0, 0, 0, .15f, .03f, 0x3b2415); cyl(LAMP, 0, .03f, 0, .016f, 1.32f, 0x7a4d28); for (int i = 0; i < 22; i++) { float k = i / 21.f; P *r = cyl(SHADE, 0, 1.36f + .3f * k, 0, .235f - .1f * k, .3f / 21, 0xf0cf93); r->noray = 1; r->mat = 9; r->dens = 1.2f; } for (int i = 0; i < 60; i++) { float a = i * .1047f; P *r = cyl(SHADE, .236f * cosf(a), 1.31f, .236f * sinf(a), .003f, .05f, 0xd9a85c); r->noray = 1; r->mat = 9; }

  /* The window: its frame, its sill, and the curtains */
  O = v(X0, 0, 0); OY = 0; float mz = (WZ0 + WZ1) / 2, wd = WZ1 - WZ0;
  box(WINDOW, .06f, WY0 - .04f, mz, .2f, .035f, wd + .16f, 0xece5d6); box(WINDOW, .01f, WY1, mz, .05f, .06f, wd + .1f, 0xece5d6); box(WINDOW, .01f, WY0, WZ0 - .025f, .05f, WY1 - WY0, .05f, 0xece5d6); box(WINDOW, .01f, WY0, WZ1 + .025f, .05f, WY1 - WY0, .05f, 0xece5d6); box(WINDOW, .005f, WY0, mz, .035f, WY1 - WY0, .04f, 0xece5d6); box(WINDOW, .005f, 1.7f, mz, .035f, .035f, wd, 0xece5d6);
  P *rod = cyl(WINDOW, .13f, 2.25f, mz, .012f, .001f, 0xc79a48); rod->kind = BOX; rod->h = v(.011f, .011f, wd / 2 + .34f); rod->bound = 1.4f;
  for (int k = 0; k < 2; k++) for (int i = 0; i < 9; i++) { float z = k ? WZ1 + .0f + i * .036f : WZ0 - i * .036f; P *f = cyl(WINDOW, .12f + .022f * sinf(i * 2.3f), .06f, z, .026f, 2.18f, 0xb0503a); f->mat = 10; f->dens = .8f; }
  /* a geranium */
  cyl(WINDOW, .1f, WY0 - .004f, .3f, .055f, .1f, 0xa9552f); for (int i = 0; i < 26; i++) { float a = i * 2.4f, r = .02f + .022f * sqrtf(i); ell(WINDOW, .1f + r * cosf(a) * .8f, WY0 + .12f + .0065f * (26 - i) + .02f * sinf(i), .3f + r * sinf(a), .03f, .012f, .03f, i % 6 == 0 ? 0xcf3b2a : 0x4c7a45); }

  /* Under it, a table with a book open, and a pen: for whoever's here now */
  O = v(-1.98f, 0, 1.12f); OY = 1.57f;
  box(PAPER, 0, .7f, 0, .92f, .03f, .5f, 0x7b4e2b)->mat = 3; for (int i = 0; i < 4; i++) box(PAPER, i % 2 ? .41f : -.41f, 0, i < 2 ? -.2f : .2f, .04f, .7f, .04f, 0x5d391e);
  for (int k = -1; k < 2; k += 2) { P *b = box(PAPER, k * .108f, .73f, .02f, .21f, .018f, .28f, 0xf3ecda); b->mat = 11; b->dens = 2; } box(PAPER, 0, .728f, .02f, .45f, .006f, .3f, 0x23314f); for (int i = 0; i < 16; i++) ell(PAPER, .27f + .006f * i, .737f, -.06f + .009f * i, .006f, .005f, .006f, i < 2 ? 0xd8b25a : 0x16181f);
  /* a chair, pushed back from it */
  O = v(-1.45f, 0, 1.12f); OY = -1.45f; box(OTHER, 0, .42f, 0, .4f, .035f, .4f, 0x6c4425)->mat = 3; for (int i = 0; i < 4; i++) box(OTHER, i % 2 ? .18f : -.18f, 0, i < 2 ? -.18f : .18f, .034f, i < 2 ? .9f : .42f, .034f, 0x5d391e); for (int i = 0; i < 3; i++) box(OTHER, 0, .56f + .12f * i, -.18f, .34f, .045f, .018f, 0x6c4425);

  /* The door, and what's on the back of it */
  O = v(X1, 0, 1.3f); OY = -1.57f;
  box(DOOR, 0, 0, .02f, .84f, 2.02f, .04f, 0xe6dcc6); for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) { box(DOOR, i ? .2f : -.2f, j ? 1.08f : .16f, .042f, .28f, j ? .76f : .72f, .012f, 0xd9ceb5); } box(DOOR, -.46f, 0, .03f, .08f, 2.08f, .07f, 0xefe7d6); box(DOOR, .46f, 0, .03f, .08f, 2.08f, .07f, 0xefe7d6); box(DOOR, 0, 2.04f, .03f, 1.f, .08f, .07f, 0xefe7d6); ell(DOOR, -.34f, 1.f, .08f, .03f, .03f, .035f, 0xcfa24b);
  box(DOOR, .1f, 1.74f, .05f, .5f, .07f, .02f, 0x6c4425); for (int i = 0; i < 3; i++) ell(DOOR, -.05f + .15f * i, 1.755f, .085f, .012f, .022f, .03f, 0xcfa24b);
  c = box(DOOR, .1f, .82f, .115f, .36f, .86f, .1f, 0xb3271d); c->round = .05f; c->mat = 10; for (int k = -1; k < 2; k += 2) { c = box(DOOR, .1f + k * .205f, .98f, .115f, .1f, .62f, .1f, 0xa3221a); c->round = .045f; c->mat = 10; } c = box(DOOR, .1f, 1.58f, .12f, .2f, .13f, .1f, 0x8c1b15); c->round = .045f;
  /* The rug */
  O = v(.05f, 0, -.25f); OY = 0; P *rug = box(OTHER, 0, 0, 0, 2.5f, .014f, 1.75f, 0x8c3b2f); rug->mat = 12; rug->dens = .85f;
}

static float grain(V p, float k) { return sinf(p.x * 41 * k + 3 * sinf(p.y * 23 * k)) * .5f + sinf(p.y * 97 * k + p.z * 61 * k) * .5f; }
/* What colour it is, exactly there */
static V colour(const P *p, V a, V N, V w, uint32_t *s) {
  V c = p->col; float j = 1 + .09f * (U(s) - .5f);
  switch (p->mat) {
    case 3: j *= 1 + .13f * grain(v(a.y, a.x * .16f, a.z), 1.2f); break;
    case 4: j *= sinf(a.x * 420) * sinf(a.y * 420) > 0 ? 1.12f : .8f; break;
    case 5: { float r = hypotf(a.x, a.z); if (r < .05f) c = rgb(0xd9602f); else j *= 1 + .7f * (sinf(r * 700) > .6f) + 2.2f * powf(fabsf(cosf(atan2f(a.z, a.x))), 24); if (r < .006f) c = rgb(0xffffff); break; }
    case 7: j *= 1 + .12f * sinf(a.x * 260) * sinf(a.y * 260 + a.z * 260); break;
    case 8: { float t = atan2f(a.z, a.x); if (sinf(t * 6) * sinf((a.y + .05f) * 62) > .35f) c = rgb(0xe9d9a8); break; }
    case 10: j *= 1 + .1f * sinf(w.z * 210 + w.x * 90); break;
    case 11: if (N.y > .5f && fmodf(a.z + 1, .021f) < .0045f && fabsf(a.x) < .088f) c = rgb(0x9aa6b8); break;
    case 12: { float x = fabsf(a.x) / p->h.x, z = fabsf(a.z) / p->h.z, ex = (1 - x) * p->h.x, ez = (1 - z) * p->h.z, e = fminf(ex, ez); if (e < .06f) c = rgb(0x27303f); else if (e < .1f) c = rgb(0xd6b777); else if (e < .28f) c = sinf(a.x * 36) * sinf(a.z * 36) > .25f ? rgb(0xd6b777) : rgb(0x2f4257); else if (e < .31f) c = rgb(0xd6b777); else { float u = fabsf(fmodf(a.x + 10.2f, .4f) - .2f) + fabsf(fmodf(a.z + 10.2f, .4f) - .2f); if (u < .07f) c = rgb(0xd6b777); else if (u < .13f) c = rgb(0x27303f); else if (u < .155f) c = rgb(0xc98f52); } j *= 1 + .22f * (U(s) - .5f); break; }
  }
  return mul(c, j);
}
typedef struct { V p, N, c; int id; float L[3]; } Pt;
static Pt *T; static int m = 0;
static void scatter(float per) {
  uint32_t s = 4242;
  for (int i = 0; i < n; i++) {
    P *p = &S[i]; V h = p->h; float A;
    if (p->kind == BOX) A = 8 * (h.x * h.y + h.y * h.z + h.x * h.z); else if (p->kind == CYL) A = 6.2832f * h.x * (2 * h.y + h.x); else { float a = powf(h.x * h.y, 1.6f), b = powf(h.x * h.z, 1.6f), c = powf(h.y * h.z, 1.6f); A = 12.566f * powf((a + b + c) / 3, 1 / 1.6f); }
    /* (small things need more, or there's nothing of them) */
    float small = A < .02f ? 2.6f : A < .1f ? 1.7f : 1; int k = (int)(A * per * p->dens * small + U(&s));
    while (k--) {
      V a, N;
      if (p->kind == BOX) { float x = h.y * h.z, y = h.x * h.z, z = h.x * h.y, r = U(&s) * (x + y + z), g = U(&s) < .5f ? -1 : 1, e = U(&s) * 2 - 1, f = U(&s) * 2 - 1; if (r < x) a = v(g * h.x, e * h.y, f * h.z), N = v(g, 0, 0); else if (r < x + y) a = v(e * h.x, g * h.y, f * h.z), N = v(0, g, 0); else a = v(e * h.x, f * h.y, g * h.z), N = v(0, 0, g);
        if (p->round > 0) { float R = p->round; V q = v(fmaxf(-h.x + R, fminf(h.x - R, a.x)), fmaxf(-h.y + R, fminf(h.y - R, a.y)), fmaxf(-h.z + R, fminf(h.z - R, a.z))); N = unit(sub(a, q)); a = add(q, mul(N, R)); } }
      else if (p->kind == CYL) { float side = 2 * h.y, r = U(&s) * (side + h.x), t = U(&s) * 6.2832f; if (r < side) a = v(cosf(t) * h.x, (U(&s) * 2 - 1) * h.y, sinf(t) * h.x), N = v(cosf(t), 0, sinf(t)); else { float g = U(&s) < .5f ? -1 : 1, q = sqrtf(U(&s)) * h.x; a = v(cosf(t) * q, g * h.y, sinf(t) * q), N = v(0, g, 0); } }
      else { V d = unit(v(U(&s) + U(&s) + U(&s) - 1.5f, U(&s) + U(&s) + U(&s) - 1.5f, U(&s) + U(&s) + U(&s) - 1.5f)); a = v(d.x * h.x, d.y * h.y, d.z * h.z), N = unit(v(d.x / h.x, d.y / h.y, d.z / h.z)); }
      V w = add(out(p, a), p->c), Q = out(p, N);
      if (w.x < X0 - .02f || w.x > X1 + .001f || w.z < Z0 - .001f || w.y < 0) continue;
      /* (inside something else: nobody'll ever see it) */
      int in_ = 0; for (int j = 0; j < n && !in_; j++) if (j != i && S[j].kind == BOX && !S[j].noray && S[j].round == 0) { V b = in(&S[j], sub(w, S[j].c)); if (fabsf(b.x) < S[j].h.x - 2e-3f && fabsf(b.y) < S[j].h.y - 2e-3f && fabsf(b.z) < S[j].h.z - 2e-3f) in_ = 1; } if (in_) continue;
      Pt *t = &T[m++]; t->p = w; t->N = Q; t->id = p->id; t->c = colour(p, a, N, w, &s);
    }
  }
  /* The room itself: thin, so that it's more an idea of a room than a box */
  float W = X1 - X0, D = Z1 - Z0; struct { float a; int k; } f[6] = {{D * TOP, 700}, {D * TOP, 700}, {W * D, 1500}, {W * D, 90}, {W * TOP, 1150}, {W * TOP, 380}};
  for (int i = 0; i < 6; i++) for (int k = (int)(f[i].a * f[i].k); k--;) {
    float a = U(&s), b = U(&s); V p, N, c = v(0, 0, 0); 
    if (i < 2) { p = v(i ? X1 : X0, a * TOP, Z0 + b * D); N = v(i ? -1 : 1, 0, 0); if (!i && p.y > WY0 && p.y < WY1 && p.z > WZ0 && p.z < WZ1) continue; } else if (i < 4) { p = v(X0 + a * W, i == 2 ? 0 : TOP, Z0 + b * D); N = v(0, i == 2 ? 1 : -1, 0); } else { p = v(X0 + a * W, b * TOP, i == 4 ? Z0 : Z1); N = v(0, 0, i == 4 ? 1 : -1); }
    if (i == 2) { int q = (int)floorf((p.x + 9) / .11f); float e = fmodf(p.x + 9, .11f), g = fmodf(p.z + 9 + (q * 37 % 11) * .17f, 1.3f); c = mul(rgb(0x6a4327), .84f + .3f * ((q * 7919) % 13) / 13.f); if (e < .006f || g < .006f) c = rgb(0x22140b); } else if (i == 3) c = rgb(0xd8d2c4);
    else { float u = i < 2 ? p.z : p.x, st = fmodf(u + 20, .22f); if (p.y < .13f) c = rgb(0xe9e1cf); else if (p.y > 2.33f) c = rgb(0xe3dccb); else { c = st < .012f || st > .208f ? rgb(0x9db3a8) : rgb(0x6d8a80); float mu = fmodf(u + 20, .22f) - .11f, mv = fmodf(p.y + (int)((u + 20) / .22f) % 2 * .12f, .24f) - .12f, r = hypotf(mu, mv); if (r < .034f && sinf(atan2f(mv, mu) * 5) * .012f + .022f > r) c = rgb(0xc9d2b8); } }
    int in_ = 0; for (int j = 0; j < n && !in_; j++) if (S[j].kind == BOX && !S[j].noray) { V q = in(&S[j], sub(p, S[j].c)); if (fabsf(q.x) < S[j].h.x && fabsf(q.y) < S[j].h.y && fabsf(q.z) < S[j].h.z) in_ = 1; } if (in_) continue;
    Pt *t = &T[m++]; t->p = p; t->N = N; t->id = SHELL; t->c = mul(c, 1 + .12f * (U(&s) - .5f));
  }
}
int main(int argc, char **argv) {
  SUN = unit(v(-1.f, .47f, .34f)); furnish(); T = malloc(sizeof(Pt) * 900000); scatter(argc > 2 ? atof(argv[2]) : 3000);
  fprintf(stderr, "%d solids, %d points\n", n, m);
  #pragma omp parallel for schedule(dynamic, 512)
  for (int i = 0; i < m; i++) { uint32_t s = 1234567u + i * 7919u; for (int k = 0; k < 4; k++) U(&s); light(add(T[i].p, mul(T[i].N, 4e-3f)), T[i].N, &s, T[i].L); }
  /* In no order, so that any first part of them is a thinner room, for a phone */
  uint32_t s = 99; for (int i = m - 1; i > 0; i--) { int j = (int)(U(&s) * (i + 1)); if (j > i) j = i; Pt t = T[i]; T[i] = T[j]; T[j] = t; }
  /* Two files: enough of a room for a phone, and the rest of it */
  int cut = m * 45 / 100; float K[3] = {.62f, 1.1f, .75f};
  for (int q = 0; q < 2; q++) {
    int from = q ? cut : 0, k = q ? m - cut : cut; char f[512]; snprintf(f, 512, "%s/room-%d.bin", argv[1], q + 1); FILE *o = fopen(f, "wb"); uint32_t head[2] = {0x31524f59u, (uint32_t)k}; fwrite(head, 4, 2, o);
    /* metres to thousandths: two bytes is thirty metres either way */
    for (int i = from; i < from + k; i++) { int16_t p[3] = {(int16_t)lrintf(T[i].p.x * 1000), (int16_t)lrintf(T[i].p.y * 1000), (int16_t)lrintf(T[i].p.z * 1000)}; fwrite(p, 2, 3, o); }
    if (k & 1) { int16_t z = 0; fwrite(&z, 2, 1, o); }
    for (int i = from; i < from + k; i++) { uint8_t b[8]; const float *c = &T[i].c.x; for (int j = 0; j < 3; j++) b[j] = (uint8_t)fminf(255, fmaxf(0, c[j] * 255)); b[3] = T[i].id; for (int j = 0; j < 3; j++) b[4 + j] = (uint8_t)fminf(255, sqrtf(T[i].L[j] * K[j]) * 180); b[7] = (uint8_t)(U(&s) * 255); fwrite(b, 1, 8, o); }
    fclose(o);
  }
  return 0;
}
