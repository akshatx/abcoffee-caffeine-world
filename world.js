// The city itself: decodes the map data, then streams terrain, roads, buildings, trees and rail around the player.
// 1 game metre = 6 real metres on the ground; everything you see (cars, floors, people) is life-size.
'use strict';
const HALF = [8, 7.5, 6.5, 5.5, 4.5, 3.6], KERB = 2.2, CH = 200, OC = 2.5;
const O_ROAD = 1, O_BLD = 2, O_RES = 4;
const scene = new T.Scene();
let W = null;
const inflate = async b => new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());

/* style zones: [lat, lng, real radius in m, style]. First hit wins. */
const ZONES = {
  mumbai: [[18.9415, 72.8232, 900, 'deco'], [18.9335, 72.8345, 1100, 'heritage'], [18.9215, 72.8325, 900, 'heritage'], [18.9505, 72.8325, 1500, 'chawl'], [18.963, 72.818, 1500, 'chawl'], [18.952, 72.798, 1200, 'tower'], [19.0, 72.826, 1700, 'tower'], [19.013, 72.838, 900, 'glass'], [19.0275, 72.846, 1200, 'deco'], [19.0405, 72.854, 900, 'slum'], [19.0655, 72.8665, 1300, 'glass'], [19.056, 72.829, 1300, 'bungalow'], [19.075, 72.884, 1000, 'slum'], [19.105, 72.828, 900, 'bungalow'], [19.117, 72.872, 1700, 'glass'], [19.1185, 72.910, 1300, 'tower'], [19.1025, 72.9225, 900, 'glass'], [19.153, 72.8555, 600, 'glass'], [19.172, 72.8605, 900, 'tower'], [19.1625, 73.0025, 900, 'glass'], [19.125, 73.010, 1100, 'glass'], [19.235, 72.985, 1600, 'tower'], [19.262, 72.985, 1300, 'tower'], [19.176, 72.835, 700, 'glass'], [19.128, 72.813, 700, 'slum']],
  ncr: [[28.6328, 77.2197, 620, 'cp'], [28.606, 77.213, 3100, 'lutyens'], [28.6535, 77.231, 1500, 'old'], [28.497, 77.0905, 1100, 'glass'], [28.503, 77.083, 1500, 'glass'], [28.4075, 77.045, 1500, 'tower'], [28.425, 77.040, 1300, 'glass'], [28.45, 77.098, 1300, 'tower'], [28.402, 77.09, 1500, 'glass'], [28.407, 77.119, 1500, 'tower'], [28.5505, 77.1215, 900, 'glass'], [28.625, 77.368, 1500, 'glass'], [28.571, 77.319, 1300, 'glass'], [28.4985, 77.404, 2200, 'tower'], [28.544, 77.331, 1100, 'glass'], [28.636, 77.363, 2400, 'tower'], [28.60, 77.40, 3000, 'tower'], [28.557, 77.268, 900, 'glass'], [28.49, 77.12, 1500, 'kothi']],
  bangalore: [[12.9738, 77.607, 1300, 'cbd'], [12.9715, 77.5955, 600, 'cbd'], [13.0485, 77.6215, 1300, 'glass'], [12.951, 77.6425, 900, 'glass'], [12.94, 77.695, 1700, 'glass'], [12.986, 77.737, 1700, 'glass'], [13.012, 77.5555, 700, 'tower'], [12.965, 77.575, 1300, 'old'], [13.058, 77.594, 700, 'tower'], [12.96, 77.72, 1800, 'tower']] };
const BEACH = { mumbai: [[19.075, 19.1255, 72.812, 72.832], [19.1255, 19.147, 72.80, 72.8225], [18.9508, 18.9585, 72.807, 72.8168], [19.012, 19.046, 72.826, 72.842], [19.16, 19.195, 72.78, 72.80], [19.205, 19.26, 72.76, 72.795]] };
const TINTS = { flat: ['#e9d9b8', '#dfe3dc', '#e7c9ae', '#cfd8d6', '#f0e6d2', '#d9c7b0', '#c9d4c0', '#e8d5d0'], bright: ['#f0c36a', '#e59a7a', '#9cc3b2', '#d9b3cc', '#a9c4de', '#efdca0', '#c9d69a', '#e8b0a0'], deco: ['#f6e3b8', '#f1c9b4', '#cfe0d4', '#fbf3df', '#f3d9a6', '#d7dfe8'], white: ['#ffffff', '#fbf7ec', '#f3efe4'] };

/* ---------- loading ---------- */
/* ---------- real buildings: outline, height, roof colour and use of a sample that fits the 1:6 map ---------- */
const REAL = {}, GREY = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); GREY.needsUpdate = true;
U.uSat = { value: GREY }; U.uDet = { value: GREY }; U.uGrid = { value: new T.Vector3(1, 1, 0) };
const pic = (src, o) => new Promise(ok => { const t = setTimeout(() => ok(null), 15000); new T.TextureLoader().load(src, m => { clearTimeout(t); m.flipY = false; m.anisotropy = 4; Object.assign(m, o); ok(m); }, undefined, () => { clearTimeout(t); ok(null); }); });
let detOnce = null;
async function loadGround(id) { detOnce = detOnce || pic('ground-detail.jpg', { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }).then(m => { if (m) U.uDet.value = m; }); await detOnce; return pic(`ground-${id}.jpg`, { wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping }); }
async function loadReal(id) {
  if (!REAL[id]) await new Promise(ok => { const s = document.createElement('script'); s.src = `real-${id}.js`; photoPack(id); s.onload = s.onerror = ok; document.head.append(s); });
  const R = REAL[id]; if (!R) return null; const [b, green] = await Promise.all([inflate(R.b), inflate(R.green)]), dv = new DataView(b.buffer), n = dv.getUint32(0, true); let o = 8; const u8 = () => { const a = b.subarray(o, o + n); o += n; return a; };
  const q = { n, total: R.total, green, x: new Uint16Array(b.buffer.slice(o, o + n * 2)), z: new Uint16Array(b.buffer.slice(o + n * 2, o + n * 4)) }; o += n * 4;
  for (const k of ['w', 'd', 'a', 'fl', 'k', 'nv', 'roof']) q[k] = u8(); q.v = new Int8Array(b.buffer, o); q.pal = R.pal.map(c => lin('#' + c)); q.used = new Uint8Array(n); q.vo = new Uint32Array(n); let s = 0; q.g = new Map();
  for (let i = 0; i < n; i++) { q.vo[i] = s; s += q.nv[i] * 2; const c = floor(q.x[i] / 200) * 1024 + floor(q.z[i] / 200); let l = q.g.get(c); if (!l) q.g.set(c, l = []); l.push(i); } return q;
}
/* the real buildings closest to a spot, nearest first; ones already standing elsewhere come last */
function realNear(x, z, R, n) { const Q = W.real, X = x * 8, Z = z * 8, r = R * 8, out = []; for (let i = floor((X - r) / 200); i <= floor((X + r) / 200); i++) for (let j = floor((Z - r) / 200); j <= floor((Z + r) / 200); j++) for (const k of Q.g.get(i * 1024 + j) || []) { const d = hypot(Q.x[k] - X, Q.z[k] - Z); if (d < r) out.push([d + (Q.used[k] ? r * Q.used[k] : 0), k]); } out.sort((a, b) => a[0] - b[0]); return out.slice(0, n).map(q => q[1]); }
/* turns real building k into a plot whose front faces angle a (or keeps its own bearing) */
function realLot(k, x, z, r, rank, a) {
  const Q = W.real, A = -Q.a[k] / 255 * PI / 2, t = a === undefined ? 0 : round((a - A) / (PI / 2)), q = ((t % 4) + 4) % 4, base = styleAt(x, z, r, rank, true, true); if (!base) return null; let w = Q.w[k] / 7, d = Q.d[k] / 7, fl = Q.fl[k], cls = Q.k[k], P = null;
  if (Q.nv[k]) { P = []; for (let i = 0, o = Q.vo[k]; i < Q.nv[k]; i++, o += 2) { let u = Q.v[o] / 7, v = Q.v[o + 1] / 7; for (let j = 0; j < q; j++) [u, v] = [-v, u]; P.push([u, v]); } let s = 0; P.forEach((p, i) => { const n = P[(i + 1) % P.length]; s += p[0] * n[1] - n[0] * p[1]; }); if (s > 0) P.reverse(); }
  if (q & 1) [w, d] = [d, w]; const l = { ...base, w, d, fl, P, a: a === undefined ? A : a, rc: Q.pal[Q.roof[k]], cls, gap: min(base.gap ?? .8, 1.6), back: 0 }, lu = landAt(x, z), old = /slum|heritage|kothi|blrhouse|deco|shed|colonnade/.test(l.layer);
  if (cls === 1 || (lu === 6 && fl <= 4 && w * d > 120)) Object.assign(l, { layer: 'shed', roof: 'shed', shop: 0, lobby: 0, fins: 0, crown: 0 }); else if (l.layer === 'shed') { l.layer = 'flat'; l.roof = ''; }
  if (cls === 2) { l.layer = fl > 5 ? 'glass' : 'band'; l.tint = '#ffffff'; l.lobby = 1; l.shop = 0; } else if (cls === 3) { l.layer = fl > 2 ? 'band' : 'flat'; l.shop = 1; l.lobby = 0; } else if (cls === 5) l.shop = 0; else if (cls === 6 || cls === 7) { l.shop = 0; l.lobby = 0; if (/glass/.test(l.layer)) l.layer = 'band'; }
  if (fl > 9 && old && l.layer !== 'shed') { l.layer = r() < .6 ? 'balcony' : 'band'; l.tint = r.pick(TINTS.white.concat(TINTS.flat)); } else if (fl > 3 && l.layer === 'slum') l.layer = 'flat'; if (/glass/.test(l.layer) && (fl < 4 || w * d < 90)) { l.layer = r() < .5 ? 'band' : 'flat'; l.tint = r.pick(TINTS.flat); l.lobby = 0; }
  if (l.roof === 'tiles' && (P || fl > 4)) l.roof = ''; if (l.roof === 'tarp' && fl > 3) l.roof = ''; l.crown = fl > 8 && r() < .5; l.fins = l.fins && !P && fl > 6; if (l.lobby && fl < 3) l.lobby = 0; if (w < 3.6) l.shop = 0;
  return l;
}
const scaleLot = (l, k) => { l.w *= k; l.d *= k; if (l.P) l.P = l.P.map(p => [p[0] * k, p[1] * k]); return l; };
/* widest wall that looks at the street: [centre x, wall z, width] */
function frontWall(l) { if (!l.P) return [0, l.d / 2, l.w]; let b = [0, 0, 0]; l.P.forEach((p, i) => { const n = l.P[(i + 1) % l.P.length], dx = n[0] - p[0], dz = n[1] - p[1], L = hypot(dx, dz); if (dx / L > .985 && (p[1] + n[1]) / 2 > l.d * .1 && L > b[2]) b = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2, L]; }); return b; }
async function loadCity(id, step) {
  const d = CITY[id]; step(.05, 'Unrolling the map'); const [raw, lu] = await Promise.all([inflate(d.sdf), inflate(d.land)]);
  const REALD = await loadReal(id), GT = await loadGround(id);
  const w = d.w, h = d.h, sdf = new Int8Array(raw.buffer); for (let j = 0; j < h; j++) for (let i = 1, o = j * w; i < w; i++) sdf[o + i] = sdf[o + i - 1] + sdf[o + i];
  const kx = cos(d.lat0 * PI / 180) * 111320 / d.s, kz = 110740 / d.s;
  W = { id, d, w, h, sdf, lu, X: w * 5, Z: h * 5, chunks: new Map(), ll: (la, lo) => [(lo - d.lon0) * kx - d.x0, -(la - d.lat0) * kz - d.z0], toLL: (x, z) => [d.lat0 - (z + d.z0) / kz, d.lon0 + (x + d.x0) / kx], group: new T.Group(), names: d.names, real: REALD };
  U.uSat.value = GT || GREY; U.uGrid.value.set(W.X, W.Z, GT ? 1 : 0);
  scene.add(W.group);
  for (const [a, b, c, e] of BEACH[id] || []) { const p = W.ll(b, c), q = W.ll(a, e); for (let j = max(0, p[1] / 5 | 0); j < min(h, q[1] / 5); j++) for (let i = max(0, p[0] / 5 | 0); i < min(w, q[0] / 5); i++) { const o = j * w + i, s = sdf[o] / 4; if (s < 15 && s > -8 && lu[o] !== 3) lu[o] = 4; } }
  W.zones = ZONES[id].map(z => { const p = W.ll(z[0], z[1]); return { x: p[0], z: p[1], r2: (z[2] / d.s) ** 2, k: z[3] }; });
  W.areas = d.areas; W.stations = d.stations;
  /* graph */
  const N = d.nodes.length / 2, nx = i => d.nodes[i * 2] / 4, nz = i => d.nodes[i * 2 + 1] / 4;
  W.nodes = Array.from({ length: N }, (_, i) => ({ x: nx(i), z: nz(i), adj: [], h: 0, big: 9 }));
  W.edges = d.edges.map((e, i) => { const pts = [[nx(e[0]), nz(e[0])]]; for (let k = 0; k < e[4].length; k += 2) pts.push([e[4][k] / 4, e[4][k + 1] / 4]); pts.push([nx(e[1]), nz(e[1])]); const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return { i, a: e[0], b: e[1], rank: e[2], name: d.names[e[3]], pts, cum, len: cum[cum.length - 1], half: HALF[e[2]] }; });
  W.edges.forEach(e => { W.nodes[e.a].adj.push(e); if (e.a !== e.b) W.nodes[e.b].adj.push(e); for (const n of [e.a, e.b]) { W.nodes[n].h = max(W.nodes[n].h, e.half); W.nodes[n].big = min(W.nodes[n].big, e.rank); } });
  W.seg = new Map(); const sk = (i, j) => i * 4096 + j;
  for (const e of W.edges) for (let k = 0; k + 1 < e.pts.length; k++) { const [a, b] = [e.pts[k], e.pts[k + 1]], i0 = floor(min(a[0], b[0]) / 50), i1 = floor(max(a[0], b[0]) / 50), j0 = floor(min(a[1], b[1]) / 50), j1 = floor(max(a[1], b[1]) / 50); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const q = sk(i, j); let l = W.seg.get(q); if (!l) W.seg.set(q, l = []); l.push([e, k]); } }
  step(.12, 'Laying real roads'); await tick();
  /* occupancy: what is already standing where */
  const ow = W.ow = w * 2, oh = W.oh = h * 2, occ = W.occ = new Uint8Array(ow * oh);
  W.stamp = (x, z, r, bit) => { const i0 = max(0, floor((x - r) / OC)), i1 = min(ow - 1, floor((x + r) / OC)), j0 = max(0, floor((z - r) / OC)), j1 = min(oh - 1, floor((z + r) / OC)), r2 = r * r; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + .5) * OC - x, dz = (j + .5) * OC - z; if (dx * dx + dz * dz <= r2) occ[j * ow + i] |= bit; } };
  W.box = (x, z, a, hw, hd, bit, test) => { const c = cos(a), s = sin(a), nu = max(1, ceil(hw * 2 / 2)), nv = max(1, ceil(hd * 2 / 2)); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = -hw + 2 * hw * i / nu, v = -hd + 2 * hd * j / nv, X = floor((x + u * c + v * s) / OC), Z = floor((z - u * s + v * c) / OC); if (X < 0 || Z < 0 || X >= ow || Z >= oh) return false; if (test) { if (occ[Z * ow + X]) return false; } else occ[Z * ow + X] |= bit; } return true; };
  for (const e of W.edges) for (let k = 0; k + 1 < e.pts.length; k++) { const [a, b] = [e.pts[k], e.pts[k + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, ceil(L / 3)); for (let i = 0; i <= n; i++) W.stamp(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), e.half + KERB - .4, O_ROAD); }
  W.rails = d.rails.map(([k, p]) => { const pts = []; for (let i = 0; i < p.length; i += 2) pts.push([p[i], p[i + 1]]); const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { metro: k === 'metro', pts, cum, len: cum[cum.length - 1] }; });
  for (const r of W.rails) if (!r.metro) sideRail(r);
  /* the 1:6 squeeze lays two tracks across a shopfront: swing them round the back */
  for (const o of OUTLETS) if (o.city === id) for (const r of W.rails) { if (r.metro) continue; const cx = o.x + o.nx * 3, cz = o.z + o.nz * 3; let bd = 24, bs = 0; const p = {}; for (let s = 0; s < r.len; s += 2) { along(r, s, p); const q = hypot(p.x - cx, p.z - cz); if (q < bd) { bd = q; bs = s; } } if (bd > 21) continue; along(r, bs, p); const mx = -p.dz, mz = p.dx, off = (cx - p.x) * mx + (cz - p.z) * mz, sh = [off + 24, off - 24].sort((a, b) => abs(a) - abs(b))[0], pts = []; for (let s = 0; s < r.len; s += 7) { along(r, s, p); const k = abs(s - bs) < 130 ? cos((s - bs) / 130 * PI / 2) ** 2 : 0; pts.push([p.x + mx * sh * k, p.z + mz * sh * k]); } pts.push(r.pts[r.pts.length - 1]); const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); r.pts = pts; r.cum = cum; r.len = cum[cum.length - 1]; }
  for (const r of W.rails) if (!r.metro) for (let s = 0; s < r.len; s += 3) { const p = along(r, s); W.stamp(p.x, p.z, 7, O_RES); }
  step(.2, 'Placing outlets and monuments'); await tick();
  W.outlets = OUTLETS.filter(o => o.city === id); for (const o of W.outlets) { o.a = atan2(-o.nx, -o.nz); W.box(o.x + o.nx * 3.5, o.z + o.nz * 3.5, o.a, 9.5, 9, O_RES); W.stamp((o.fx + o.sx) / 2, (o.fz + o.sz) / 2, 5, O_RES); }
  W.landmarks = placeLandmarks(d.landmarks);
  W.home = placeHome(id);
  /* buildings along every street */
  W.byChunk = new Map(); W.lotN = 0; const E = W.edges, bs = Math.ceil(E.length / 12);
  for (let q = 0; q < 12; q++) { for (let i = q * bs; i < min(E.length, (q + 1) * bs); i++) frontage(E[i]); step(.22 + q * .03, 'Raising ' + (W.lotN).toLocaleString('en-IN') + ' buildings'); await tick(); }
  placeAds();
  /* textures and shared meshes */
  step(.6, 'Painting shop signs'); if (U.uArr.value) U.uArr.value.dispose(); U.uArr.value = buildAtlas(id); await tick();
  const sb = new Uint8Array(w * h); for (let i = 0; i < sb.length; i++) sb[i] = sdf[i] + 128; const st = new T.DataTexture(sb, w, h, T.RedFormat); st.magFilter = st.minFilter = T.LinearFilter; st.unpackAlignment = 1; st.needsUpdate = true; W.sdfTex = st; W.group.add(W.water = makeWater()); makeRail(); makeInst();
}
/* the same squeeze drops tracks onto the road that runs beside them: ease them off to the side */
const railOver = (x, z, tx, tz, f) => { for (let i = floor((x - 26) / 50); i <= floor((x + 26) / 50); i++) for (let j = floor((z - 26) / 50); j <= floor((z + 26) / 50); j++) for (const [e, k] of W.seg.get(i * 4096 + j) || []) { const a = e.pts[k], b = e.pts[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz); if (L < 1 || abs(tx * dz - tz * dx) / L > .5) continue; const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (L * L), 0, 1), qx = x - a[0] - dx * t, qz = z - a[1] - dz * t, d = hypot(qx, qz), need = e.half + 5.6; if (d < need) f(need - d, qx * -tz + qz * tx >= 0 ? 1 : -1); } };
function sideRail(r) {
  const n = max(2, ceil(r.len / 6)), p = {}; let pts = []; for (let i = 0; i <= n; i++) { along(r, r.len * i / n, p); pts.push([p.x, p.z]); } const T_ = i => { const a = pts[max(0, i - 2)], b = pts[min(n, i + 2)], L = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  for (let it = 0; it < 14; it++) { const mv = pts.map((q, i) => { const [tx, tz] = T_(i); let l = 0, h = 0; railOver(q[0], q[1], tx, tz, (d, s) => { s > 0 ? h = max(h, d) : l = max(l, d); }); return h && l ? (h - l) * .5 : h - l; }), m2 = mv.map((v, i) => { let a = 0, w = 0; for (let k = -6; k <= 6; k++) { const u = mv[i + k]; if (u === undefined) continue; const g = 7 - abs(k); a += u * g; w += g; } return a / w; }); pts = pts.map((q, i) => { const [tx, tz] = T_(i), x = q[0] - tz * m2[i] * .9, z = q[1] + tx * m2[i] * .9; return sd(x, z) > 7 || sd(q[0], q[1]) < 7 ? [x, z] : q; }); }
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); r.pts = pts; r.cum = cum; r.len = cum[cum.length - 1];
}
const { ceil } = Math, tick = () => new Promise(r => setTimeout(r));
function unloadCity() { if (!W) return; for (const m of W.adMats || []) { GLOWS.splice(GLOWS.indexOf(m), 1); m.dispose(); } for (const c of W.chunks.values()) dropChunk(c); for (const k in INST) for (const m of [INST[k].m, INST[k].f]) if (m) { W.group.remove(m); m.dispose(); } W.sdfTex.dispose(); scene.remove(W.group); W.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); W = null; }

/* ---------- queries ---------- */
function sd(x, z) { const u = clamp(x / 5 - .5, 0, W.w - 1.01), v = clamp(z / 5 - .5, 0, W.h - 1.01), i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * W.w + i, s = W.sdf; return ((s[o] * (1 - f) + s[o + 1] * f) * (1 - g) + (s[o + W.w] * (1 - f) + s[o + W.w + 1] * f) * g) / 4; }
const landAt = (x, z) => W.lu[clamp(z / 5 | 0, 0, W.h - 1) * W.w + clamp(x / 5 | 0, 0, W.w - 1)];
const occAt = (x, z) => { const i = floor(x / OC), j = floor(z / OC); return i < 2 || j < 2 || i >= W.ow - 2 || j >= W.oh - 2 ? O_BLD : W.occ[j * W.ow + i]; };
const blocked = (x, z) => { const o = occAt(x, z); if (o & O_BLD) return true; return !(o & O_ROAD) && sd(x, z) < -2.2; };
function groundY(x, z) { const s = sd(x, z); if (s > 12) return 0; const o = occAt(x, z); if (landAt(x, z) === 4) return o & O_ROAD ? 0 : s > 0 ? -.5 * smooth(11, 0, s) : max(-3, -.5 + s * .11); return s > 1 ? 0 : max(-3, (s - 1) * .9); }
/* point at distance s along an edge or rail */
function along(e, s, out = {}) { const c = e.cum; s = clamp(s, 0, e.len); let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (c[m] <= s) lo = m; else hi = m; } const a = e.pts[lo], b = e.pts[hi], L = c[hi] - c[lo] || 1, t = (s - c[lo]) / L; out.x = lerp(a[0], b[0], t); out.z = lerp(a[1], b[1], t); out.dx = (b[0] - a[0]) / L; out.dz = (b[1] - a[1]) / L; return out; }
function nearestRoad(x, z, R = 120, ok) { let best = null, bd = R; for (let i = floor((x - R) / 50); i <= floor((x + R) / 50); i++) for (let j = floor((z - R) / 50); j <= floor((z + R) / 50); j++) for (const [e, k] of W.seg.get(i * 4096 + j) || []) { if (ok && !ok(e)) continue; const a = e.pts[k], b = e.pts[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L, 0, 1) : 0, d = hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < bd) { bd = d; best = { e, d, s: e.cum[k] + t * sqrt(L), x: a[0] + dx * t, z: a[1] + dz * t, dx: dx / sqrt(L || 1), dz: dz / sqrt(L || 1) }; } } return best; }
const areaName = (x, z) => { let b = '', d = 260 * 260; for (const a of W.areas) { const q = (a[1] - x) ** 2 + (a[2] - z) ** 2; if (q < d) { d = q; b = a[0]; } } return b; };
const zoneAt = (x, z) => { for (const q of W.zones) if ((x - q.x) ** 2 + (z - q.z) ** 2 < q.r2) return q.k; return ''; };

/* ---------- building plots ---------- */
function styleAt(x, z, r, rank, fill, real) {
  const lu = landAt(x, z), zk = zoneAt(x, z), id = W.id, P = r.pick;
  if (real) { if (lu === 3 || lu === 4 || lu === 12) return null; } else if (lu === 1 || lu === 2 || lu === 3 || lu === 4 || lu === 7 || lu === 12 || lu === 9) return null;
  if (!real && ((lu === 10 && r() < .75) || (lu === 8 && r() < .9))) return null;
  const S = (w, d, fl, layer, tint, o = {}) => ({ w, d, fl, layer, tint, ...o });
  if (lu === 6 && zk !== 'glass' && r() < .8) return S(r.r(14, 24), r.r(14, 22), r.r(2, 3), 'shed', P(['#cfd6d8', '#a9bccb', '#c9b9a0', '#9fb2a4']), { roof: 'shed' });
  switch (zk) {
    case 'heritage': return r() < .82 ? S(r.r(14, 22), r.r(12, 16), r.pick([3, 4, 4, 5]), r() < .75 ? 'heritage' : 'band', P(['#f2dcae', '#e6cfa6', '#d9b88f', '#efe3c6', '#cdb59a']), { roof: r() < .5 ? 'tiles' : '', shop: 1 }) : S(16, 16, r.r(10, 20) | 0, 'band', P(TINTS.white));
    case 'deco': return S(r.r(14, 18), r.r(12, 15), r.pick([5, 5, 6, 4]), 'deco', P(TINTS.deco), { shop: r() < .4, crown: 1 });
    case 'chawl': return r() < .85 ? S(r.r(10, 16), r.r(10, 14), r.pick([3, 4, 4, 5]), r() < .6 ? 'balcony' : 'flat', P(TINTS.bright), { roof: r() < .45 ? 'tiles' : '', shop: 1 }) : S(15, 15, r.r(18, 34) | 0, 'flat', P(TINTS.flat));
    case 'tower': return r() < .5 ? S(r.r(16, 21), r.r(15, 19), r.r(16, 38) | 0, r() < .6 ? 'balcony' : 'band', P(TINTS.white.concat(TINTS.flat)), { crown: 1 }) : S(r.r(13, 18), r.r(12, 15), r.r(5, 11) | 0, 'flat', P(TINTS.flat), { shop: r() < .6 });
    case 'glass': return r() < .72 ? S(r.r(18, 28), r.r(16, 24), r.r(6, 21) | 0, r() < .55 ? 'glass' : r() < .6 ? 'glassdark' : 'band', '#ffffff', { fins: r() < .5, lobby: 1 }) : S(r.r(12, 16), 12, r.r(3, 6) | 0, 'flat', P(TINTS.flat), { shop: 1 });
    case 'slum': return r() < .8 ? S(r.r(6, 9), r.r(6, 9), r.pick([1, 2, 2, 3]), 'slum', P(['#ffffff', '#f0e6da', '#dfe8ee']), { roof: 'tarp', gap: .6, shop: r() < .3 }) : S(13, 12, r.r(6, 9) | 0, 'flat', P(TINTS.flat), { shop: 1 });
    case 'bungalow': return S(r.r(10, 14), r.r(9, 13), r.pick([2, 3, 4, 5, 7]), r() < .5 ? 'balcony' : 'flat', P(TINTS.flat.concat(TINTS.bright)), { roof: r() < .4 ? 'tiles' : '', shop: r() < .45, gap: 3 });
    case 'cp': return S(16, 12, 2, 'colonnade', '#ffffff', { white: 1, gap: 0 });
    case 'lutyens': return real || r() < .3 ? S(16, 13, r.pick([1, 2, 2]), 'kothi', '#ffffff', { gap: 16, back: 7 }) : null;
    case 'old': return S(r.r(7, 11), r.r(9, 13), r.pick([2, 3, 3, 4]), id === 'ncr' ? r() < .4 ? 'heritage' : 'kothi' : r() < .5 ? 'blrhouse' : 'balcony', P(TINTS.bright), { gap: .4, shop: 1 });
    case 'cbd': return r() < .5 ? S(r.r(16, 22), 16, r.r(6, 14) | 0, r() < .5 ? 'glass' : 'band', '#fff', { lobby: 1 }) : S(14, 13, r.r(2, 5) | 0, 'blrhouse', P(TINTS.flat), { shop: 1 });
  }
  if (lu === 5) return r() < .5 ? S(r.r(15, 22), r.r(14, 19), r.r(5, 12) | 0, r() < .5 ? 'glass' : 'band', '#fff', { lobby: 1 }) : S(14, 12, r.r(3, 5) | 0, 'flat', P(TINTS.flat), { shop: 1 });
  if (id === 'mumbai') return r() < .22 ? S(r.r(14, 17), r.r(13, 16), r.r(12, 24) | 0, r() < .5 ? 'balcony' : 'flat', P(TINTS.flat), { crown: r() < .4, shop: r() < .5 }) : S(r.r(11, 17), r.r(10, 14), r.r(3, 8) | 0, r() < .6 ? 'flat' : 'balcony', P(TINTS.flat.concat(TINTS.bright)), { shop: r() < (rank < 4 ? .8 : .45) });
  if (id === 'ncr') return S(r.r(10, 14), r.r(11, 15), r.pick([2, 3, 3, 4, 4]), r() < .8 ? 'kothi' : 'balcony', P(TINTS.white.concat(TINTS.flat)), { shop: r() < (rank < 4 ? .4 : .2), gap: r() < .3 ? 3 : .8 });
  return S(r.r(10, 14), r.r(10, 14), r.pick([1, 2, 2, 3, 3, 4]), r() < .75 ? 'blrhouse' : 'balcony', P(TINTS.bright.concat(TINTS.flat)), { roof: r() < .3 ? 'tiles' : '', shop: r() < (rank < 4 ? .55 : .25), gap: r() < .5 ? 3 : 1 });
}
function addLot(l) { const k = floor(l.x / CH) * 512 + floor(l.z / CH); let a = W.byChunk.get(k); if (!a) W.byChunk.set(k, a = []); a.push(l); W.lotN++; }
function frontage(e) {
  if (e.len < 14) return; const r = rng(e.i * 7919 + 13), p = {}, n1 = W.nodes[e.a], n2 = W.nodes[e.b];
  for (const sg of [1, -1]) {
    let s = (n1.adj.length > 2 ? n1.h + 3 : 1); const end = e.len - (n2.adj.length > 2 ? n2.h + 3 : 1);
    while (s < end - 5) {
      if (W.real) { along(e, s + 6, p); const zc = zoneAt(p.x, p.z) === 'cp'; if (!zc) {
        const nx = -p.dz * sg, nz = p.dx * sg, pr = e.half + 9, c = realNear(p.x + nx * pr, p.z + nz * pr, 19, 5); let ok = 0;
        for (const k of c) { if (W.real.used[k] > 1) continue; const l = realLot(k, p.x + nx * pr, p.z + nz * pr, r, e.rank, atan2(-nx, -nz)); if (!l) break; if (l.w > 26) scaleLot(l, 26 / l.w);
          for (const q of [1, .72]) { if (q < 1) scaleLot(l, q); if (l.w < 3 || s + l.w > end + 2) continue; along(e, min(e.len, s + l.w / 2), p); const NX = -p.dz * sg, NZ = p.dx * sg, off = e.half + KERB + .5 + r() * .9 + l.d / 2, x = p.x + NX * off, z = p.z + NZ * off; l.a = atan2(-NX, -NZ); if (sd(x, z) < l.w * .6 || !W.box(x, z, l.a, l.w / 2, l.d / 2, 0, true)) continue;
            W.box(x, z, l.a, l.w / 2, l.d / 2, O_BLD); W.real.used[k]++; addLot({ x, z, front: 1, sd: r() * 1e9 | 0, ...l, a: l.a }); s += l.w + l.gap; ok = 1; break; }
          if (ok) break; along(e, s + 6, p); }
        if (!ok) s += 5; continue; } }
      along(e, s + 6, p); const nx = -p.dz * sg, nz = p.dx * sg, probe = e.half + 9, st = styleAt(p.x + nx * probe, p.z + nz * probe, r, e.rank);
      if (!st) { s += 12; continue; }
      along(e, min(e.len, s + st.w / 2), p); const NX = -p.dz * sg, NZ = p.dx * sg, off = e.half + KERB + .5 + (st.back || r() * .9) + st.d / 2, x = p.x + NX * off, z = p.z + NZ * off, a = atan2(-NX, -NZ);
      if (sd(x, z) > st.w * .6 && W.box(x, z, a, st.w / 2, st.d / 2, 0, true)) { W.box(x, z, a, st.w / 2, st.d / 2, O_BLD); addLot({ x, z, a, front: 1, sd: r() * 1e9 | 0, ...st }); s += st.w + (st.gap ?? .8); } else s += 4;
    }
  }
}
function fillChunk(ci, cj) {
  const r = rng(ci * 991 + cj * 7 + 5), id = W.id;
  if (W.real) { const Q = W.real, put = (k, x, z, tries) => { if (sd(x, z) < 7) return; const l = realLot(k, x, z, r, 5); if (!l) return; for (const q of [1, .8, .8]) { if (q < 1) scaleLot(l, q); if (min(l.w, l.d) < 3) return; for (const [u, v] of tries) if (sd(x + u, z + v) > 5 && W.box(x + u, z + v, l.a, l.w / 2, l.d / 2, 0, true)) { W.box(x + u, z + v, l.a, l.w / 2, l.d / 2, O_BLD); Q.used[k]++; l.shop = 0; l.lobby = 0; addLot({ x: x + u, z: z + v, sd: r() * 1e9 | 0, ...l }); return; } } };
    const near = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]], all = []; for (let i = ci * 8; i < ci * 8 + 8; i++) for (let j = cj * 8; j < cj * 8 + 8; j++) for (const k of Q.g.get(i * 1024 + j) || []) if (!Q.used[k]) all.push(k); all.sort((a, b) => Q.w[b] * Q.d[b] * (Q.fl[b] + 4) - Q.w[a] * Q.d[a] * (Q.fl[a] + 4)); for (const k of all) put(k, Q.x[k] / 8, Q.z[k] / 8, near);
    /* roads take less room here than the lanes they stand for, so tight neighbourhoods repeat a few of their own houses */
    for (let i = 0; i < CH / 12; i++) for (let j = 0; j < CH / 12; j++) { const x = ci * CH + (i + r()) * 12, z = cj * CH + (j + r()) * 12; if (occAt(x, z)) continue; const c = realNear(x, z, 12, 9); if (c.length > 2 && Q.used[c[0]] < 3) put(c[floor(r() * min(3, c.length))], x, z, [[0, 0]]); } return; }
  for (const [G, keep] of [[15, 1], [13, .8]]) for (let i = 0; i < CH / G; i++) for (let j = 0; j < CH / G; j++) {
    const x = ci * CH + (i + r()) * G, z = cj * CH + (j + r()) * G; if (occAt(x, z) || sd(x, z) < 9) continue; const st = styleAt(x, z, r, 5, true); if (!st || st.gap > 8 || r() < (id === 'mumbai' ? .04 : id === 'ncr' ? .16 : .22)) continue; if (keep < 1) { st.w = min(st.w, 11); st.d = min(st.d, 11); st.fl = min(st.fl, 7); }
    const q = nearestRoad(x, z, 110); if (!q) continue; const a = atan2(q.dx, q.dz) + (r() < .5 ? 0 : PI / 2); let ok = false; for (const k of [1, .8, .62]) { if (W.box(x, z, a, st.w / 2 * k, st.d / 2 * k, 0, true)) { st.w *= k; st.d *= k; ok = true; break; } } if (!ok) continue;
    W.box(x, z, a, st.w / 2, st.d / 2, O_BLD); st.shop = 0; addLot({ x, z, a, sd: r() * 1e9 | 0, ...st });
  }
}

/* ---------- building mesher ---------- */
class City3 {
  constructor() { this.P = []; this.N = []; this.C = []; this.V = []; this.I = []; }
  quad(a, b, c, d, nx, ny, nz, col, u0, v0, u1, v1, l) { const i = this.P.length / 3; this.P.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) { this.N.push(nx, ny, nz); this.C.push(col.r, col.g, col.b); } this.V.push(u0, v0, l, u1, v0, l, u1, v1, l, u0, v1, l); this.I.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  /* four walls of a box in the lot's own frame (cx,cz offset) */
  walls(L, ox, oz, w, d, y0, y1, lay, col, bay, fl, u = 0, sides = 15) { const c = L.c, s = L.s, f = (x, z) => [L.x + x * c + z * s, L.z - x * s + z * c], h = [[-w / 2 + ox, d / 2 + oz, w / 2 + ox, d / 2 + oz, 0, 1, w], [w / 2 + ox, d / 2 + oz, w / 2 + ox, -d / 2 + oz, 1, 0, d], [w / 2 + ox, -d / 2 + oz, -w / 2 + ox, -d / 2 + oz, 0, -1, w], [-w / 2 + ox, -d / 2 + oz, -w / 2 + ox, d / 2 + oz, -1, 0, d]], v = (y1 - y0) / fl / 4;
    h.forEach((q, i) => { if (!(sides >> i & 1)) return; const a = f(q[0], q[1]), b = f(q[2], q[3]), n = max(1, round(q[6] / bay)) / 4, uu = u + i * .25; this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], q[4] * c + q[5] * s, 0, -q[4] * s + q[5] * c, col, uu, 0, uu + n, v, lay); }); }
  top(L, ox, oz, w, d, y, lay, col, k = 13) { const c = L.c, s = L.s, f = (x, z) => [L.x + (x + ox) * c + (z + oz) * s, y, L.z - (x + ox) * s + (z + oz) * c]; this.quad(f(-w / 2, d / 2), f(w / 2, d / 2), f(w / 2, -d / 2), f(-w / 2, -d / 2), 0, 1, 0, col, 0, 0, w / k, d / k, lay); }
  bx(L, ox, oz, w, d, y0, y1, lay, col) { this.walls(L, ox, oz, w, d, y0, y1, lay, col, 4, 3.4); this.top(L, ox, oz, w, d, y1, LAY.plain, col); }
  pitched(L, w, d, y, h, col) { const c = L.c, s = L.s, f = (x, yy, z) => [L.x + x * c + z * s, yy, L.z - x * s + z * c], o = .6, W2 = w / 2 + o, D2 = d / 2 + o, n = hypot(h, D2); for (const g of [1, -1]) this.quad(f(-W2 * g, y - .15, D2 * g), f(W2 * g, y - .15, D2 * g), f(W2 * g, y + h, 0), f(-W2 * g, y + h, 0), s * h / n * g, D2 / n, c * h / n * g, col, 0, 0, w / 5, n / 5, LAY.tiles); for (const g of [1, -1]) this.quad(f(w / 2 * g, y, d / 2 * g), f(w / 2 * g, y, -d / 2 * g), f(w / 2 * g, y + h * .96, 0), f(w / 2 * g, y + h * .96, 0), c * g, 0, -s * g, lin('#e8dcc4'), 0, 0, 1, 1, LAY.plain); }
  /* walls and flat roof of a true outline */
  ring(L, P, k, y0, y1, lay, col, bay, fl, u = 0, skip = -1) { const c = L.c, s = L.s, v = (y1 - y0) / fl / 4; P.forEach((p, i) => { if (i === skip) return; const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], n = hypot(dx, dz); if (n < .05) return; const m = n < 1.7 ? 0 : max(1, round(n / bay)) / 4, nx = -dz / n, nz = dx / n, ax = p[0] * k, az = p[1] * k, bx = q[0] * k, bz = q[1] * k; this.quad([L.x + ax * c + az * s, y0, L.z - ax * s + az * c], [L.x + bx * c + bz * s, y0, L.z - bx * s + bz * c], [L.x + bx * c + bz * s, y1, L.z - bx * s + bz * c], [L.x + ax * c + az * s, y1, L.z - ax * s + az * c], nx * c + nz * s, 0, -nx * s + nz * c, col, m ? u + i * .25 : 0, 0, m ? u + i * .25 + m : .06, m ? v : .2, m ? lay : LAY.plain); }); }
  lid(L, P, y, lay, col) { const c = L.c, s = L.s, i0 = this.P.length / 3; for (const p of P) { this.P.push(L.x + p[0] * c + p[1] * s, y, L.z - p[0] * s + p[1] * c); this.N.push(0, 1, 0); this.C.push(col.r, col.g, col.b); this.V.push(p[0] / 13, p[1] / 13, lay); } for (const [a, b, d] of T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[0], p[1])), [])) { const A = P[a], B = P[b], D = P[d], up = (B[1] - A[1]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[1] - A[1]) > 0; this.I.push(i0 + a, i0 + (up ? b : d), i0 + (up ? d : b)); } }
  geometry() { const g = new T.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); f('position', this.P, 3); f('normal', this.N, 3); f('color', this.C, 3); f('tuv', this.V, 3); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
}
const WHITE = lin('#ffffff'), CLUT = ['#1c1d1f', '#2b5fa0', '#e8e6dd'];
function emitLot(M, l, B) {
  const r = rng(l.sd), L = { x: l.x, z: l.z, c: cos(l.a), s: sin(l.a) }, col = lin(l.tint), lay = LAY[l.layer], fl = l.layer === 'colonnade' ? 2.4 : 3.2, P = l.P, FW = frontWall(l), hasShop = l.shop && l.front && FW[2] > 3.4, y0 = hasShop ? 4 : l.lobby && l.front ? 4.6 : 0, H = l.h = (l.fl | 0) * (l.layer === 'colonnade' ? 4.8 : 3.2) + y0, u = floor(r() * 4) / 4, bay = l.layer === 'glass' ? 3.4 : 3.6;
  const w = l.w, d = l.d, body = (y0, y1, la, co, bay_, fl_, u_) => P ? M.ring(L, P, 1, y0, y1, la, co, bay_, fl_, u_) : M.walls(L, 0, 0, w, d, y0, y1, la, co, bay_, fl_, u_), roofC = l.rc ? new T.Color().copy(l.rc).lerp(WHITE, .18) : null, inside = (x, z) => { if (!P) return true; let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; return q; }, fits = (x, z, h) => inside(x - h, z - h) && inside(x + h, z - h) && inside(x + h, z + h) && inside(x - h, z + h);
  if (y0) { if (hasShop) { const sl = LAY['shops' + floor(r() * 3)], sw = FW[2], sx = FW[0], sz = FW[1], n = max(1, round(sw / 3.9)); if (P) M.ring(L, P, 1, 0, y0, LAY.plain, col, 4, 4, 0, P.findIndex((p, i) => { const q = P[(i + 1) % P.length]; return abs((p[0] + q[0]) / 2 - sx) < .01 && abs((p[1] + q[1]) / 2 - sz) < .01; })); else M.walls(L, 0, 0, w, d, 0, y0, LAY.plain, col, 4, 4, 0, 14); const f = (x, z) => [L.x + x * L.c + z * L.s, L.z - x * L.s + z * L.c], a = f(sx - sw / 2, sz), b = f(sx + sw / 2, sz); M.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], y0, b[1]], [a[0], y0, a[1]], L.s, 0, L.c, WHITE, u, 0, u + n / 4, 1, sl);
      if (r() < .7) { const cc = lin(r.pick(['#c8442f', '#2f6fae', '#e3b23a', '#3e8a57', '#ece5d4', '#8a4f9a'])), k = sw / n, i0 = floor(r() * n), dp = 1.3; for (let i = i0; i < min(n, i0 + 2); i++) { const x0 = sx - sw / 2 + i * k + .1, x1 = x0 + k - .2, A = f(x0, sz + .05), Bq = f(x1, sz + .05), Cq = f(x1, sz + dp), D = f(x0, sz + dp); M.quad([D[0], 2.35, D[1]], [Cq[0], 2.35, Cq[1]], [Bq[0], 2.85, Bq[1]], [A[0], 2.85, A[1]], L.s * .4, .9, L.c * .4, cc, 0, 0, .2, .2, LAY.plain); } } }
    else if (P) M.ring(L, P, .94, 0, y0, LAY.lobby, WHITE, 4, 1.15); else M.walls(L, 0, 0, w - 1.2, d - 1.2, 0, y0, LAY.lobby, WHITE, 4, 1.15); }
  if (!P && l.layer === 'glass' && l.fl > 9 && r() < .5) { const h1 = y0 + (H - y0) * r.r(.55, .8); M.walls(L, 0, 0, w, d, y0, h1, lay, WHITE, bay, fl, u); M.top(L, 0, 0, w, d, h1 - .4, LAY.roof, WHITE); M.walls(L, w * .12, -d * .08, w * .7, d * .74, h1 - .4, H, lay, WHITE, bay, fl, u); M.top(L, w * .12, -d * .08, w * .7, d * .74, H - .5, LAY.roof, WHITE); }
  else { body(y0, H + (l.roof ? 0 : .9), lay, l.layer === 'glass' ? WHITE : col, bay, fl, u); if (l.roof === 'tiles') { M.pitched(L, w, d, H, min(3, d * .22), lin(r.pick(['#ffffff', '#e8c8b0', '#d8d0c8']))); } else (P ? (la, co) => M.lid(L, P, H, la, co) : (la, co) => M.top(L, 0, 0, w, d, H, la, co))(l.roof === 'tarp' ? LAY.plain : l.roof === 'shed' ? LAY.shed : LAY.roof, roofC || (l.roof === 'tarp' ? lin(r.pick(['#3f78b8', '#3f78b8', '#8f9498', '#b0562f'])) : l.roof === 'shed' ? lin('#d9dee0') : lin(r.pick(['#e6ded0', '#cfc6b8', '#dcd8d0', '#c98f74'])))); }
  /* projecting bays, fins, crowns and the usual rooftop clutter */
  if ((l.layer === 'balcony' || l.layer === 'flat' || l.layer === 'deco') && l.fl > 3 && FW[2] > 5 && r() < .75) { const w = FW[2], d = FW[1] * 2, n = w > 14 ? 2 : 1; for (let i = 0; i < n; i++) { const ox = FW[0] + (n === 1 ? (r() - .5) * w * .25 : (i ? 1 : -1) * w * .27); M.walls(L, ox, d / 2 + .55, 3.6, 1.1, y0 + .1, H - .4, LAY.balcony, col, 3.6, 3.2, u, 11); M.top(L, ox, d / 2 + .55, 3.6, 1.1, H - .4, LAY.plain, col); } }
  if (l.fins) for (let i = -1; i <= 1; i += 2) M.bx(L, i * (w / 2 + .15), 0, .5, d * .7, 0, H + 1.6, LAY.plain, lin('#e9ecec'));
  if (l.crown && fits(0, 0, min(w, d) * .24)) { M.bx(L, 0, 0, w * .45, d * .5, H, H + 3.4, LAY.plain, l.layer === 'deco' ? col : lin('#e4ddcf')); if (l.fl > 20 && r() < .5) M.bx(L, 0, 0, .3, .3, H + 3.4, H + 11, LAY.plain, lin('#c94a3a')); }
  if (!l.roof || l.roof === 'tarp') { if (min(w, d) < 5) { } else if (l.fl < 16) { const hx = (r() - .5) * w * .5; if (fits(hx, -d * .2, 1.4)) M.bx(L, hx, -d * .2, 2.6, 2.8, H, H + 2.4, LAY.plain, col); const n = l.roof ? 0 : 1 + floor(r() * 3); for (let i = 0; i < n; i++) { const ox = (r() - .5) * w * .7, oz = (r() - .5) * d * .6; if (!fits(ox, oz, .8)) continue; const X = L.x + ox * L.c + oz * L.s, Z = L.z - ox * L.s + oz * L.c; B.cyl(.72, .8, 1.5, X, H + .35, Z, r.pick(CLUT), { seg: 8 }); B.cyl(.25, .72, .3, X, H + 1.85, Z, '#1c1d1f', { seg: 8 }); } } else if (l.layer !== 'glass' && fits(w * .1, 0, 2)) M.bx(L, w * .1, 0, 4, 4, H, H + 3, LAY.plain, col); if (l.layer === 'glass' || l.layer === 'band' || l.layer === 'glassdark') for (let i = 0; i < 3; i++) if (w > 9 && fits((i - 1) * w * .24, -d * .15, 1.3)) M.bx(L, (i - 1) * w * .24, -d * .15, 2.6, 2.6, H - .2, H + 1.3, LAY.plain, lin('#cfd3d2')); }
  if (l.cls === 6 && min(w, d) > 5 && !l.roof && fits(0, 0, 2)) B.dome(min(3, min(w, d) * .24), l.x, H + .4, l.z, '#f3ecdc');
}

/* ---------- roads ---------- */
class Rib { constructor() { this.P = []; this.C = []; this.V = []; this.I = []; } v(x, z, u, k, c) { this.P.push(x, .03, z); this.V.push(u, k); this.C.push(c.r, c.g, c.b); return this.P.length / 3 - 1; } q(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
  disc(x, z, r, c) { const n = 14, o = this.v(x, z, x, 0, c); for (let i = 0; i < n; i++) this.v(x + cos(i / n * TAU) * r, z + sin(i / n * TAU) * r, x + cos(i / n * TAU) * r, 0, c); for (let i = 0; i < n; i++) this.I.push(o, o + 1 + (i + 1) % n, o + 1 + i); }
  mesh(mat, ro) { if (!this.I.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.P), 3)); const n = new Float32Array(this.P.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.C), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.V), 2)); g.setIndex(this.I); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.renderOrder = ro; m.receiveShadow = true; m.matrixAutoUpdate = false; return m; } }
const flatMat = (o, po) => new T.MeshStandardMaterial({ vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: po, polygonOffsetUnits: po * 2, ...o });
const wetPatch = (m, key, extra = '') => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec2 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vA = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec2 vA; uniform float uWet; uniform float uNight; uniform sampler2D uSat, uDet; uniform vec3 uGrid;
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + vec2(1, 1), vec2(127.1, 311.7)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }`)
  .replace('#include <color_fragment>', `#include <color_fragment>\nfloat gr = n2(vW.xz * 7.) * .5 + n2(vW.xz * 1.1) * .3 + n2(vW.xz * .16) * .2; diffuseColor.rgb *= .84 + gr * .32; ${extra} diffuseColor.rgb *= 1. - uWet * .38;`)
  .replace('#include <roughnessmap_fragment>', 'float pud = smoothstep(.52, .68, n2(vW.xz * .23)) * uWet; float roughnessFactor = mix(roughness, mix(.42, .06, pud), uWet);'); }; m.customProgramCacheKey = () => key; return m; };
MAT.walk = wetPatch(flatMat({ roughness: .95 }, -1), 'walk', 'vec2 pv = abs(fract(vW.xz * 1.1) - .5); diffuseColor.rgb *= 1. - .14 * step(.46, max(pv.x, pv.y));');
MAT.road = wetPatch(flatMat({ roughness: .93 }, -2), 'road', 'if (uGrid.z > .5) diffuseColor.rgb *= .5 + texture2D(uDet, vW.xz * .21).b * .62 + texture2D(uDet, vW.zx * .043).b * .38;');
MAT.mark = wetPatch(flatMat({ roughness: .8 }, -3), 'mark', `float kd = floor(vA.y + .5); if (kd == 1. && mod(vA.x, 9.) > 3.6) discard; if (kd == 2.) diffuseColor.rgb = mix(vec3(.02), diffuseColor.rgb, step(1.1, mod(vA.x, 2.2))); if (kd == 4. && mod(vA.x, 1.1) > .6) discard;`);
/* ground: Sentinel-2 colour of the real place, with grass or soil grain up close */
MAT.ground = wetPatch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 'ground', `if (uGrid.z > .5) { vec3 sc = texture2D(uSat, vW.xz / uGrid.xy).rgb; sc *= sc * (sc * .305 + .682) + .0125; float gn = smoothstep(.0, .035, sc.g - max(sc.r, sc.b) * .92); vec2 dp = vW.xz; vec3 d1 = texture2D(uDet, dp * .19).rgb, d2 = texture2D(uDet, dp.yx * .047 + .3).rgb; float dt = mix(d1.g * .6 + d2.g * .4, d1.r * .6 + d2.r * .4, gn); diffuseColor.rgb = mix(diffuseColor.rgb, sc * mix(vec3(.86, .8, .73), vec3(.8, 1.02, .55), gn), vA.x) * (.42 + dt * 1.16); }`);
function roads(ci, cj, R1, R2, R3, B) {
  const x0 = ci * CH, z0 = cj * CH, seen = new Set(), mine = (x, z) => floor(x / CH) === ci && floor(z / CH) === cj, id = W.id;
  const cW = lin(id === 'bangalore' ? '#a89a8c' : id === 'ncr' ? '#b9a78e' : '#a7a097'), cR = [lin('#3b3c3e'), lin('#3f4042'), lin('#444446'), lin('#48484a'), lin('#4d4c4b'), lin('#565350')], cK = lin(id === 'mumbai' ? '#e9c02c' : id === 'ncr' ? '#e9c02c' : '#e8e4d8'), cM = lin('#e9e5d6'), cY = lin('#e0aa2a'), nodes = new Set();
  for (let i = floor((x0 - 8) / 50); i <= floor((x0 + CH + 8) / 50); i++) for (let j = floor((z0 - 8) / 50); j <= floor((z0 + CH + 8) / 50); j++) for (const [e, k] of W.seg.get(i * 4096 + j) || []) {
    for (const n of [e.a, e.b]) if (mine(W.nodes[n].x, W.nodes[n].z)) nodes.add(n);
    const key = e.i * 512 + k; if (seen.has(key)) continue; seen.add(key); const a = e.pts[k], b = e.pts[k + 1]; if (!mine((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
    const nrm = q => { const p = e.pts[q - 1] || e.pts[q], n = e.pts[q + 1] || e.pts[q], dx = n[0] - p[0], dz = n[1] - p[1], L = hypot(dx, dz) || 1; let nx = -dz / L, nz = dx / L; const sx = b[0] - a[0], sz = b[1] - a[1], S = hypot(sx, sz) || 1, c = abs(nx * -sz / S + nz * sx / S); const m = 1 / max(.6, c); return [nx * m, nz * m]; }, na = nrm(k), nb = nrm(k + 1), sa = e.cum[k], sb = e.cum[k + 1], h = e.half;
    const strip = (R, o0, o1, col, kind, s0 = sa, s1 = sb) => { if (s1 <= s0) return; const t0 = (s0 - sa) / (sb - sa || 1), t1 = (s1 - sa) / (sb - sa || 1), f = (t, o) => [lerp(a[0], b[0], t) + lerp(na[0], nb[0], t) * o, lerp(a[1], b[1], t) + lerp(na[1], nb[1], t) * o], p = f(t0, o0), q = f(t0, o1), r = f(t1, o1), s = f(t1, o0); R.q(R.v(...p, s0, kind, col), R.v(...q, s0, kind, col), R.v(...r, s1, kind, col), R.v(...s, s1, kind, col)); };
    strip(R1, -h - KERB, h + KERB, cW, 0); strip(R2, -h, h, cR[e.rank], 0);
    const A = W.nodes[e.a], Z = W.nodes[e.b], t0 = max(sa, A.adj.length > 2 ? A.h + 1 : 0), t1 = min(sb, e.len - (Z.adj.length > 2 ? Z.h + 1 : 0));
    if (e.rank < 5) for (const g of [1, -1]) strip(R3, g > 0 ? h - .28 : -h - .02, g > 0 ? h + .02 : -h + .28, cK, 2, t0, t1);
    if (e.rank <= 2) { strip(R3, -.32, -.14, cY, 0, t0, t1); strip(R3, .14, .32, cY, 0, t0, t1); for (const o of [-h / 2, h / 2]) strip(R3, o - .08, o + .08, cM, 1, t0, t1); } else if (e.rank < 5) strip(R3, -.08, .08, cM, 1, t0, t1);
    if (e.rank <= 3) for (const [n, near] of [[A, 0], [Z, 1]]) if (n.adj.length > 2) { const c = n.h + 2.4, s0 = near ? e.len - c - 2.6 : c, s1 = s0 + 2.6; if (s0 >= sa && s1 <= sb && e.len > c * 2 + 8) for (let o = -h + .8; o < h - .6; o += 1.1) strip(R3, o, o + .55, cM, 0, s0, s1); }
    /* anything over water becomes a proper bridge */
    const wx = (a[0] + b[0]) / 2, wz = (a[1] + b[1]) / 2; if (min(sd(a[0], a[1]), sd(b[0], b[1]), sd(wx, wz)) < 1.5) { const L = sb - sa, ry = atan2(b[0] - a[0], b[1] - a[1]); B.at(wx, 0, wz, ry, q => { q.box(h * 2 + 2.6, 1.1, L + 1.6, 0, -1.12, 0, '#a9a59b'); for (const g of [1, -1]) { const n = ceil(L / 3), l = (L + .6) / n; for (let i = 0; i < n; i++) { const y = -L / 2 - .3 + (i + .5) * l, X = wx + g * (h + 1.15) * cos(ry) + y * sin(ry), Z = wz - g * (h + 1.15) * sin(ry) + y * cos(ry); if (W.outlets.some(o => hypot(o.x - o.nx * 6 - X, o.z - o.nz * 6 - Z) < 9)) continue; q.box(.35, .85, l, g * (h + 1.15), -.02, y, '#d9d4c6'); q.box(.12, .1, l, g * (h + 1.15), 1.05, y, '#8f9599'); } } for (let s = -L / 2 + 4; s < L / 2; s += 22) { q.box(h * 1.5, 1, 2.2, 0, -2, s, '#98948a'); q.cyl(.9, 1, 3, h * .45, -5, s, '#98948a', { seg: 8 }); q.cyl(.9, 1, 3, -h * .45, -5, s, '#98948a', { seg: 8 }); } }); }
  }
  for (const n of nodes) { const q = W.nodes[n]; if (!q.adj.length) continue; R1.disc(q.x, q.z, q.h + KERB * (q.adj.length > 2 ? 1 : .99), cW); R2.disc(q.x, q.z, q.h, cR[min(5, q.big)]); if (q.big <= 2 && q.adj.length > 2) W.nodes[n].sig = true; }
  return nodes;
}

/* ---------- instanced street furniture and trees ---------- */
const INST = {};
const TREES = {
  palm(b, lo) { if (lo) { b.bar(0, 0, 0, 1.1, 8.2, 0, .13, '#7d6954', { seg: 4 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.box(2.6, .05, .6, 1.2 + cos(a) * 1.4, 7.9, sin(a) * 1.4, i % 2 ? '#5d8a3a' : '#4d7a34', { ry: -a, rz: -.4 }); } return; } for (let i = 0; i < 6; i++) b.cyl(.13 - i * .008, .15 - i * .008, 1.4, i * i * .035, i * 1.35, 0, i % 2 ? '#8a7560' : '#7d6954', { seg: 6 }); const x = 1.2, y = 8.1; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, c = cos(a), s = sin(a); for (let k = 0; k < 3; k++) b.box(1.25, .05, .62 - k * .16, x + c * (.6 + k * 1.05), y + .25 - k * k * .33, s * (.6 + k * 1.05), k % 2 ? '#5d8a3a' : '#4d7a34', { ry: -a, rz: -.2 - k * .38 }); } for (let i = 0; i < 4; i++) b.sph(.19, x + cos(i * 1.6) * .28, y - .15, sin(i * 1.6) * .28, '#8d7a33', { seg: 6 }); },
  blob(b, cols, h, sp, trunk = '#6b5542', lo) { const r = rng(h * 31 + sp * 7); if (lo) { b.cyl(.16, .3, h, 0, 0, 0, trunk, { seg: 4 }); for (let i = 0; i < 4; i++) { const a = i / 3 * TAU, q = i === 3 ? 0 : sp * .55; b.sph(sp * .62, cos(a) * q, h + (i === 3 ? 1.4 : .9), sin(a) * q, cols[i % cols.length], { seg: 6, sy: .6 }); } return; } b.cyl(.16, .3, h, 0, 0, 0, trunk, { seg: 6 }); for (let i = 0; i < 3; i++) b.bar(0, h * .8, 0, cos(i * 2.1) * sp * .5, h + .8, sin(i * 2.1) * sp * .5, .09, trunk, { seg: 4 }); for (let i = 0; i < 9; i++) { const a = i / 8 * TAU, q = i === 8 ? 0 : sp * r.r(.5, .75); b.sph(sp * r.r(.4, .55), cos(a) * q, h + r.r(.6, 1.5) + (i === 8 ? .9 : 0), sin(a) * q, r.pick(cols), { seg: 7, sy: .62 }); } },
  rain: (b, lo) => TREES.blob(b, ['#4c7a33', '#5b8a3b', '#40692c', '#6a9742'], 4.4, 3.4, undefined, lo), neem: (b, lo) => TREES.blob(b, ['#5f8a3f', '#54803a', '#6d9a4a'], 3.4, 2.3, undefined, lo), gul: (b, lo) => TREES.blob(b, ['#5a8a3c', '#c9502f', '#4f7f36', '#6a9742', '#5b8a3b'], 3.6, 2.8, undefined, lo), pink: (b, lo) => TREES.blob(b, ['#e89ab8', '#f0b3c8', '#dd84a8', '#f4c6d6'], 3.6, 2.5, '#5d4c42', lo), jac: (b, lo) => TREES.blob(b, ['#8d78c4', '#a18ed2', '#7a66b2', '#7f9a5a'], 3.8, 2.6, undefined, lo),
  ashoka(b, lo) { if (lo) { b.cyl(.2, 1.15, 7.4, 0, .9, 0, '#417031', { seg: 5 }); return; } b.cyl(.12, .18, 1.2, 0, 0, 0, '#6b5542', { seg: 5 }); for (let i = 0; i < 5; i++) b.cyl(.35, 1.15 - i * .17, 1.9, 0, 1 + i * 1.35, 0, i % 2 ? '#3d6b2e' : '#477835', { seg: 7 }); },
  lamp(b) { b.cyl(.07, .11, 7, 0, 0, 0, '#8d9396', { seg: 6 }); b.bar(0, 6.9, 0, 0, 7.35, 1.7, .05, '#8d9396'); b.box(.3, .12, .7, 0, 7.25, 1.9, '#fff0c8', { glow: 2 }); b.cyl(.2, .24, .5, 0, 0, 0, '#e9c02c', { seg: 6 }); decorLamp(b); },
  tetra(b) { b.sph(.62, 0, .2, 0, '#8f8b80', { seg: 6 }); for (const [x, y, z] of [[0, 1.5, 0], [1.3, -.4, 0], [-.7, -.4, 1.1], [-.7, -.4, -1.1]]) b.bar(0, .2, 0, x, y + .2, z, .4, '#a19d91', { seg: 6 }); },
  signal(b) { b.cyl(.08, .1, 4.4, 0, 0, 0, '#e9c02c', { seg: 6 }); b.box(.42, 1.3, .34, 0, 3.3, .1, '#1d1e20'); b.sph(.13, 0, 4.35, .28, '#e8402c', { seg: 6, glow: 2.4 }); b.sph(.13, 0, 3.95, .28, '#5a4a14', { seg: 6 }); b.sph(.13, 0, 3.55, .28, '#16402a', { seg: 6 }); },
  stall(b) { b.box(2, .95, 1.1, 0, .25, 0, '#3f74a8'); b.box(2.1, .08, 1.2, 0, 1.2, 0, '#c9c4b8'); for (const s of [-1, 1]) b.cyl(.34, .34, .1, s * .75, .34, .62, '#26282a', { ax: 'z', seg: 10 }); for (const s of [-1, 1]) b.bar(s * .95, 1.2, -.4, s * .95, 2.5, -.4, .035, '#7a6a52'); b.box(2.6, .06, 1.9, 0, 2.5, .1, '#d8502f', { rx: .12 }); for (let i = 0; i < 9; i++) b.sph(.12, -.8 + (i % 5) * .35, 1.38, -.2 + (i / 5 | 0) * .4, ['#e8a22c', '#d9402c', '#7fae3a'][i % 3], { seg: 6 }); b.cyl(.2, .18, .3, .8, 1.28, .3, '#c9ccce', { seg: 8, gloss: 1 }); },
  hoard(b) { for (const s of [-1, 1]) b.cyl(.12, .14, 6, s * 2.6, 0, 0, '#7b7f82', { seg: 6 }); b.box(7.4, 3.9, .3, 0, 5.4, 0, '#54585a'); b.box(7.4, .12, .8, 0, 5.2, .4, '#7b7f82'); },
  cow(b) { b.box(.62, .72, 1.5, 0, .72, 0, '#d9cbb4'); b.box(.5, .4, .3, 0, 1.35, .35, '#d9cbb4', {}); b.box(.3, .38, .55, 0, 1.2, 1, '#cdbca2'); for (const s of [-1, 1]) { b.box(.15, .75, .15, s * .2, 0, .55, '#c8b79c'); b.box(.15, .75, .15, s * .2, 0, -.55, '#c8b79c'); b.bar(s * .1, 1.55, .95, s * .28, 1.8, .9, .035, '#5a5044'); } b.bar(0, 1.35, -.75, 0, .6, -.9, .03, '#8d7a62'); },
  busstop(b) { b.box(5, .12, 1.7, 0, 2.6, 0, W.id === 'mumbai' ? '#c22f28' : W.id === 'ncr' ? '#c8cccd' : '#2f6fae'); for (const s of [-2.2, 2.2]) b.cyl(.06, .06, 2.6, s, 0, -.6, '#9aa0a3', { seg: 6 }); b.box(4.4, 1.7, .06, 0, .7, -.7, '#a9c3c9', { gloss: 1 }); b.box(3.4, .1, .45, 0, .5, -.35, '#8a8f92'); b.box(1.1, 1.7, .1, 2.1, .7, 0, C.lime, { glow: .5 }); },
};
function makeInst() {
  const cap = { lamp: 700, tetra: 1100, signal: 160, stall: 200, hoard: 60, cow: 60, busstop: 90 }, tr = { mumbai: ['palm', 'rain', 'gul', 'ashoka', 'neem'], ncr: ['neem', 'rain', 'ashoka', 'gul'], bangalore: ['rain', 'pink', 'jac', 'palm', 'gul', 'neem'] }[W.id];
  for (const k in INST) delete INST[k]; W.trees = tr; const col = new T.Color(1, 1, 1);
  /* every kind exists twice: detailed with shadows close by, simplified further out */
  const mk = (k, lo, n) => { const b = new Build(); TREES[k](b, lo); const m = new T.InstancedMesh(b.geometry(), MAT.uber, n); m.castShadow = !lo && k !== 'tetra'; m.receiveShadow = !lo; m.frustumCulled = false; m.setColorAt(0, col); m.count = 0; W.group.add(m); return m; };
  for (const k of [...tr, 'lamp', 'tetra', 'signal', 'stall', 'cow', 'busstop']) INST[k] = { m: mk(k, 0, cap[k] ? min(cap[k], 260) : 420), f: mk(k, 1, cap[k] || 2600) };
  const pt = tex('pool', 128, 128, (g, w) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,205,130,.85)'); q.addColorStop(.35, 'rgba(255,180,95,.32)'); q.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  MAT.pool = MAT.pool || new T.MeshBasicMaterial({ map: pt, transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false }); const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), MAT.pool, 900); m.frustumCulled = false; m.renderOrder = 2; m.count = 0; W.group.add(m); INST.pool = { m, f: null };
  /* lamp-post flags and bus-shelter posters, two designs of each */
  for (const [k, n, w, h, x, y, z, c] of [['flagA', 'f_logo', .8, 2, 0, 4.6, .56, 130], ['flagB', 'f_99', .8, 2, 0, 4.6, .56, 130], ['busA', 'p99', 1.02, 1.6, 2.1, 1.55, .056, 50], ['busB', 'daily', 1.02, 1.6, 2.1, 1.55, .056, 50]]) { const g = new T.PlaneGeometry(w, h); if (k[0] === 'f') g.rotateY(PI / 2); g.translate(x, y, k[0] === 'f' ? z : z - 0); const q = new T.InstancedMesh(g, adMesh(n, 1, 1).material.clone(), c); q.material.side = T.DoubleSide; q.material.userData.glow = .8; GLOWS.push(q.material); W.adMats = (W.adMats || []).concat(q.material); q.frustumCulled = false; q.count = 0; W.group.add(q); INST[k] = { m: q, f: null }; }
}
const _im = new T.Matrix4(), _ic = new T.Color();
function bakeInst(I) { const out = {}; for (const k in I) { const L = I[k], m = new Float32Array(L.length * 16), c = new Float32Array(L.length * 3).fill(1); L.forEach((p, i) => { _im.compose(_p.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(0, p[3], 0)), _s.set(p[4], p[5] || p[4], p[4])).toArray(m, i * 16); if (p[6] !== undefined) { c[i * 3] = c[i * 3 + 1] = p[6]; c[i * 3 + 2] = p[6] * .96; } }); out[k] = { n: L.length, m, c }; } return out; }
function refreshInst(x, z) {
  const at = {}; for (const k in INST) at[k] = [0, 0]; for (const c of W.chunks.values()) { if (!c.inst) continue; const far = hypot((c.ci + .5) * CH - x, (c.cj + .5) * CH - z) > 215 ? 1 : 0; for (const k in c.inst) { const I = INST[k], L = c.inst[k], w = I.f ? far : 0, M = w ? I.f : I.m, o = at[k][w], n = min(L.n, M.instanceMatrix.count - o); if (n <= 0) continue; M.instanceMatrix.array.set(n === L.n ? L.m : L.m.subarray(0, n * 16), o * 16); if (M.instanceColor) M.instanceColor.array.set(n === L.n ? L.c : L.c.subarray(0, n * 3), o * 3); at[k][w] += n; } }
  for (const k in INST) [INST[k].m, INST[k].f].forEach((m, w) => { if (!m) return; m.count = at[k][w]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
}
function furnish(ci, cj, nodes) {
  const r = rng(ci * 613 + cj * 37 + 3), I = {}, add = (k, x, y, z, ry, s, sy, t) => (I[k] || (I[k] = [])).push([x, y, z, ry, s, sy, t]), mine = (x, z) => floor(x / CH) === ci && floor(z / CH) === cj, tr = W.trees, id = W.id, x0 = ci * CH, z0 = cj * CH, seen = new Set(), p = {};
  const G = W.real && W.real.green, gAt = (x, z) => G[clamp(z / 5 | 0, 0, W.h - 1) * W.w + clamp(x / 5 | 0, 0, W.w - 1)] / 15;
  const dens = id === 'bangalore' ? .9 : id === 'ncr' ? .85 : .56, pick = zk => id === 'mumbai' ? r.pick(['palm', 'palm', 'rain', 'rain', 'neem', 'rain', 'ashoka', 'neem', 'gul']) : id === 'ncr' ? r.pick(['neem', 'neem', 'rain', 'neem', 'ashoka', 'rain', 'neem', 'gul']) : r.pick(['rain', 'rain', 'neem', 'pink', 'jac', 'palm', 'neem', 'rain', 'gul']);
  for (let i = floor(x0 / 50); i <= floor((x0 + CH) / 50); i++) for (let j = floor(z0 / 50); j <= floor((z0 + CH) / 50); j++) for (const [e] of W.seg.get(i * 4096 + j) || []) {
    if (seen.has(e.i)) continue; seen.add(e.i); const A = W.nodes[e.a], Z = W.nodes[e.b], s0 = A.h + 5, s1 = e.len - Z.h - 5, q = rng(e.i * 31 + 7);
    for (let s = s0, k = 0; s < s1; s += 9.5, k++) { along(e, s, p); const u = q(), v = q(), t = q(); if (!mine(p.x, p.z)) continue; const g = k % 2 ? 1 : -1, off = e.half + KERB - .5, x = p.x - p.dz * g * off, z = p.z + p.dx * g * off, sea = sd(x, z), brg = sd(p.x, p.z) < 1.5;
      if (k % 3 === 0 && e.rank < 5) { const ry = atan2(p.dz * g, -p.dx * g); add('lamp', x, 0, z, ry, 1); if (e.rank < 4 && k % 2 === 0) add(k % 4 ? 'flagA' : 'flagB', x, 0, z, ry, 1); add('pool', p.x - p.dz * g * (off - 2.6), .05, p.z + p.dx * g * (off - 2.6), 0, 15); }
      else if (!brg && sea > 3 && u < (G ? .3 + .75 * smooth(.1, .5, gAt(x, z)) : dens) && !(occAt(x - p.dz * g, z + p.dx * g) & O_RES)) { const ty = sea < 26 && id === 'mumbai' ? 'palm' : r.pick(tr) && pick(); const sc = .72 + v * .42; add(ty, x, 0, z, t * 6.3, sc, sc * (.9 + u * .25), .82 + t * .3); }
      else if (!brg && u > .955 && e.rank > 1 && e.rank < 5) add('stall', x, 0, z, atan2(p.dz * g, -p.dx * g), 1); else if (!brg && u > .94 && e.rank > 0 && id !== 'mumbai' && e.rank < 5) add('cow', x, 0, z, t * 6.3, 1);
      else if (!brg && u > .925 && e.rank < 4 && e.rank > 0) { const B_ = [p.x - p.dz * g * (e.half + 1.4), 0, p.z + p.dx * g * (e.half + 1.4), atan2(p.dz * g, -p.dx * g), 1]; add('busstop', ...B_); add(u > .96 ? 'busA' : 'busB', ...B_); } }
    /* tetrapods where a road runs along open sea */
    if (id === 'mumbai' && e.rank < 4) for (let s = 2; s < e.len; s += 1.7) { along(e, s, p); if (!mine(p.x, p.z)) continue; for (const g of [1, -1]) { const nx = -p.dz * g, nz = p.dx * g; for (let o = e.half + 3; o < e.half + 26; o += 2.4) { const x = p.x + nx * o, z = p.z + nz * o, q2 = sd(x, z); if (q2 < 1 && q2 > -3.2 && !(occAt(x, z) & (O_ROAD | O_RES)) && sd(x + nx * 34, z + nz * 34) < -20) { if (landAt(x, z) !== 4 && landAt(x, z) !== 3 && sd(p.x, p.z) > 3) { add('tetra', x + r() - .5, -.5 - r() * .4, z + r() - .5, r() * 6, .8 + r() * .4); if (r() < .7) add('tetra', x + nx * 2, -1.2, z + nz * 2, r() * 6, 1); } break; } } } }
  }
  for (const n of nodes) { const q = W.nodes[n]; if (!q.sig) continue; const e = q.adj[0], o = e.a === n ? along(e, 1) : along(e, e.len - 1), dx = e.a === n ? o.dx : -o.dx, dz = e.a === n ? o.dz : -o.dz; add('signal', q.x + dx * (q.h + 1.5) - dz * (e.half + .8), 0, q.z + dz * (q.h + 1.5) + dx * (e.half + .8), atan2(dx, dz), 1); }
  /* parks, hills, mangroves and yards */
  for (let k = 0; k < (G ? 560 : 260); k++) { const x = x0 + r() * CH, z = z0 + r() * CH, l = landAt(x, z), s = sd(x, z), a = r(), v = r(), t = r(); if (s < 2 || occAt(x, z)) continue; const want = G && l !== 4 && l !== 12 ? (l === 3 ? .45 : 1) * smooth(.16, .6, gAt(x, z)) : l === 2 ? 1 : l === 1 ? .42 : l === 3 ? .55 : l === 8 ? .3 : l === 10 ? .4 : l === 7 || l === 12 || l === 4 || l === 9 ? 0 : id === 'bangalore' ? .5 : id === 'ncr' ? zoneAt(x, z) === 'lutyens' ? .85 : .3 : .24; if (a > want) { if (l === 4 && a > .93 && s > 6) add('palm', x, 0, z, t * 6, .8 + v * .3, undefined, 1); continue; } const sc = l === 3 ? .5 + v * .2 : .75 + v * .5; if (l === 2 && a > .62) continue; add(l === 3 ? tr.includes('neem') ? 'neem' : 'rain' : l === 2 && t < .93 ? (v < .55 ? 'rain' : 'neem') : pick(), x, l === 3 ? -.6 : 0, z, t * 6.3, sc, sc, .8 + t * .3); }
  return bakeInst(I);
}

/* ---------- chunks ---------- */
const GCOL = { mumbai: '#b3a48c', ncr: '#c0ad8a', bangalore: '#b08a68' }, LU = ['', '#8fae5a', '#5f8a44', '#6f8a5c', '#e6cf96', '#b5aea2', '#aaa59a', '#9fb070', '#b7b678', '#8c867c', '#a9a77c', '#b9aa92', '#4a4b4d'].map(c => c && lin(c));
function makeChunk(ci, cj) {
  const k = ci * 512 + cj, c = { ci, cj, k, o: [] }; W.chunks.set(k, c); if (!W.filled) W.filled = new Set(); if (!W.filled.has(k)) { W.filled.add(k); fillChunk(ci, cj); }
  const n = 40, st = CH / n, P = new Float32Array((n + 1) ** 2 * 3), K = new Float32Array((n + 1) ** 2 * 3), V = new Float32Array((n + 1) ** 2 * 2), I = [], base = lin(GCOL[W.id]), deep = lin('#6d6a52'), sand = LU[4]; let anyLand = false;
  for (let j = 0, q = 0; j <= n; j++) for (let i = 0; i <= n; i++, q++) { const x = ci * CH + i * st, z = cj * CH + j * st, s = sd(x, z), l = landAt(x, z), y = groundY(x, z); if (s > -20) anyLand = true; P[q * 3] = x; P[q * 3 + 1] = y; P[q * 3 + 2] = z; let cc = LU[l] || base; let r = cc.r, g = cc.g, b = cc.b; if (s < 0 && l !== 4) { const t = min(1, -s / 5); r = lerp(r, deep.r, t); g = lerp(g, deep.g, t); b = lerp(b, deep.b, t); } else if (l === 4 && s < 2) { r *= .66; g *= .62; b *= .56; } K[q * 3] = r; K[q * 3 + 1] = g; K[q * 3 + 2] = b; V[q * 2] = l === 4 ? .35 : s < 0 ? 0 : l === 12 ? .5 : min(.88, s * .2); V[q * 2 + 1] = 0; if (i < n && j < n) I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
  const add = m => { if (m) { m.matrixAutoUpdate = false; W.group.add(m); c.o.push(m); } };
  if (anyLand) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(K, 3)); g.setAttribute('uv', new T.BufferAttribute(V, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new T.Mesh(g, MAT.ground); m.receiveShadow = true; m.renderOrder = -10; add(m); }
  const R1 = new Rib, R2 = new Rib, R3 = new Rib, deck = new Build, B = new Build, nodes = roads(ci, cj, R1, R2, R3, deck);
  if (deck.P.length) { const m = deck.mesh(); m.renderOrder = -8.5; add(m); } add(R1.mesh(MAT.walk, -8)); add(R2.mesh(MAT.road, -7)); add(R3.mesh(MAT.mark, -6));
  const lots = W.byChunk.get(k); if (lots) { const M = new City3; for (const l of lots) emitLot(M, l, B); const m = new T.Mesh(M.geometry(), MAT.city); m.castShadow = m.receiveShadow = true; add(m); }
  railChunk(ci, cj, B); adsChunk(k, B, add); if (B.P.length) add(B.mesh()); c.inst = furnish(ci, cj, nodes); W.dirty = true; return c;
}
function dropChunk(c) { for (const m of c.o) { W.group.remove(m); m.geometry.dispose(); } W.chunks.delete(c.k); W.dirty = true; }
/* returns true when everything in range is built */
function updateChunks(x, z, R, budget) {
  const ci = floor(x / CH), cj = floor(z / CH), q = ceil(R / CH) + 1, want = []; for (let i = ci - q; i <= ci + q; i++) for (let j = cj - q; j <= cj + q; j++) { if (i < 0 || j < 0 || i * CH >= W.X || j * CH >= W.Z) continue; const d = hypot(max(0, abs((i + .5) * CH - x) - CH / 2), max(0, abs((j + .5) * CH - z) - CH / 2)); if (d < R && !W.chunks.has(i * 512 + j)) want.push([d, i, j]); }
  want.sort((a, b) => a[0] - b[0]); const t = performance.now(); let n = 0; for (const w of want) { makeChunk(w[1], w[2]); n++; if (performance.now() - t > budget) break; }
  for (const c of [...W.chunks.values()]) { const d = hypot(max(0, abs((c.ci + .5) * CH - x) - CH / 2), max(0, abs((c.cj + .5) * CH - z) - CH / 2)); if (d > R + 110) dropChunk(c); }
  const now = performance.now(), mv = W.rx === undefined ? 1e9 : hypot(W.rx - x, W.rz - z); if ((W.dirty && (want.length === n || now - W.rt > 500)) || mv > 70) { W.dirty = false; W.rt = now; W.rx = x; W.rz = z; refreshInst(x, z); } return want.length - n;
}

/* ---------- water ---------- */
function makeWater() {
  const m = new T.MeshStandardMaterial({ color: { mumbai: '#2a6470', ncr: '#4d6a5c', bangalore: '#3f7068' }[W.id], roughness: .12, metalness: .1, envMapIntensity: 1.1 }), id = W.id;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uSdf: { value: W.sdfTex }, uSize: { value: new T.Vector2(W.X, W.Z) }, uSea: { value: id === 'mumbai' ? 1 : 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uTime, uSea, uNight; uniform sampler2D uSdf; uniform vec2 uSize; float wv(vec2 p) { float t = uTime; p += vec2(sin(p.y * .073 + p.x * .021), sin(p.x * .061 - p.y * .017)) * 5.; return sin(p.x * .29 + p.y * .11 + t * .9) + sin(p.y * .37 - p.x * .19 - t * 1.1) * .7 + sin(p.x * .83 + p.y * .61 + t * 1.7) * .32 + sin(p.x * .97 - p.y * 1.71 - t * 2.1) * .2 + sin(p.x * 3.1 + p.y * 1.3 + t * 2.6) * .1 + sin(p.y * 3.7 - p.x * 2.3 + t * 3.1) * .08; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat sdv = (texture2D(uSdf, vW.xz / uSize).r * 255. - 128.) / 4.; vec2 in01 = step(vec2(0.), vW.xz) * step(vW.xz, uSize); float ins = in01.x * in01.y; if (uSea < .5 && (ins < .5 || sdv > 4.)) discard; if (sdv > 9.) discard; sdv = mix(-31., sdv, ins); diffuseColor.rgb = mix(diffuseColor.rgb * 1.7 + vec3(.02, .045, .035), diffuseColor.rgb, smoothstep(0., -22., sdv)); float wob = wv(vW.xz * .5) * 1.1; float f1 = smoothstep(1.1, 0., abs(sdv + 1.2 + sin(uTime * .55) * 1.6 + wob * .6)) * .9; float f2 = smoothstep(.55, 0., abs(sdv + 9. - mod(uTime * 1.2, 8.) + 4. + wob)) * .5; float foam = (f1 + f2) * uSea * ins; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .93, .9), clamp(foam, 0., .85));`)
      .replace('#include <normal_fragment_maps>', `vec2 wp = vW.xz; float e = .35; float a0 = wv(wp); float amp = mix(.035, .085, uSea) / (1. + length(cameraPosition - vW) * .006); vec3 wn = normalize(vec3((a0 - wv(wp + vec2(e, 0.))) * amp / e, 1., (a0 - wv(wp + vec2(0., e))) * amp / e)); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .9, clamp(foam, 0., 1.));'); }; m.customProgramCacheKey = () => 'water';
  const w = new T.Mesh(new T.PlaneGeometry(3400, 3400).rotateX(-PI / 2), m); w.position.y = -.62; w.renderOrder = -9; w.receiveShadow = false; w.userData.mat = m; return w;
}

/* ---------- rail: Mumbai locals, Delhi Metro, Namma Metro ---------- */
function railChunk(ci, cj, B) {
  const x0 = ci * CH, z0 = cj * CH, m = 5, mt = W.id === 'mumbai' ? '#c9c4b8' : '#c8c4ba';
  for (const r of W.rails) for (let k = 0; k + 1 < r.pts.length; k++) { let a = r.pts[k], b = r.pts[k + 1]; const L = r.cum[k + 1] - r.cum[k], n = max(1, ceil(L / 24)), ry = atan2(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); if (floor(x / CH) !== ci || floor(z / CH) !== cj) continue; const l = L / n + .3; B.at(x, 0, z, ry, q => {
    if (r.metro) { q.box(5.6, .7, l, 0, 9.4, 0, mt); for (const s of [-1, 1]) q.box(.22, 1, l, s * 2.75, 10.1, 0, '#d9d5ca'); q.taper(5, 1.2, 1.8, 0, 8.2, 0, mt, 1.1, 1); q.cyl(.85, .95, 8.3, 0, 0, 0, '#b9b4a8', { seg: 10 }); for (const s of [-1.35, 1.35]) q.box(.12, .14, l, s * .55, 10.1, 0, '#6b6f72'); }
    else { q.box(8.6, .3, l, 0, 0, 0, '#8d8375'); for (const o of [-2.1, 2.1]) for (const s of [-.75, .75]) q.box(.12, .16, l, o + s, .3, 0, '#7a6a5a', { gloss: .5 }); for (let y = -l / 2 + .6; y < l / 2; y += 1.6) for (const o of [-2.1, 2.1]) q.box(2.4, .1, .3, o, .28, y, '#5f564c'); if (i % 2 === 0) { q.box(.2, 6.4, .2, 4.4, 0, 0, '#8f9599'); q.box(4.8, .12, .12, 2.2, 6.1, 0, '#8f9599'); } } }); } }
}
const TRAINS = [];
function makeRail() {
  TRAINS.length = 0; const id = W.id, car = (metro, ad) => { const b = new Build, L = 19; if (ad) adCoach(b, metro, L); else if (!metro) { b.box(3.1, 3.1, L, 0, .8, 0, '#e9e6ee', { gloss: .3 }); b.box(3.14, .55, L, 0, .8, 0, '#6b4a9c'); b.box(3.14, .3, L, 0, 3.1, 0, '#6b4a9c'); b.box(3.18, .85, L - .8, 0, 2, 0, '#2a3036', { gloss: 1, glow: .5 }); for (let i = -2; i <= 2; i++) { b.box(3.24, 2.1, 1.6, 0, 1.1, i * 3.8, '#23272b', { glow: .15 }); for (const s of [-1, 1]) b.box(.3, .9, .3, s * 1.45, 1.3, i * 3.8 + .3, ['#c9502e', '#e8e4d4', '#3f6fae'][abs(i + s) % 3]); } b.taper(2.9, .4, L, 0, 3.9, 0, '#b9bcc0', .7, 1); }
    else { b.box(2.9, 3.1, L, 0, .7, 0, '#d5d9db', { gloss: .9 }); const s = id === 'ncr' ? '#e0b428' : id === 'bangalore' ? '#7a3f94' : '#2f8f8a'; b.box(2.94, .5, L, 0, 1, 0, s); b.box(2.98, 1, L - 1, 0, 2, 0, '#242a30', { gloss: 1, glow: .7 }); b.box(2.94, .2, L, 0, 3.5, 0, s); }
    for (const z of [-6, 6]) b.box(2.4, .7, 3, 0, .1, z, '#3a3d40'); return b.geometry(); };
  const gR = car(false), gM = car(true), aR = car(false, 1), aM = car(true, 1); W.trainGeo = [gR, gM, aR, aM];
  for (const metro of [false, true]) { const g = new T.Group, cars = []; for (let i = 0; i < (metro ? 4 : 8); i++) { const ad = i % 2 === 0, m = new T.Mesh(metro ? ad ? aM : gM : ad ? aR : gR, MAT.uber); m.castShadow = true; coachBanner(m, metro, ad ? 1 : 2); g.add(m); cars.push(m); } g.visible = false; W.group.add(g); TRAINS.push({ g, cars, metro, r: null, s: 0, dir: 1, t: 0 }); }
}
function updateTrains(dt, px, pz) {
  for (const t of TRAINS) { t.t -= dt; const span = t.cars.length * 19.6; if (!t.r || t.t < 0 && (() => { const p = along(t.r, t.s); return hypot(p.x - px, p.z - pz) > 420; })()) { t.t = 4; let best = null, bd = 380; for (const r of W.rails) if (r.metro === t.metro && r.len > span + 60) for (let i = 0; i < r.pts.length; i++) { const d = hypot(r.pts[i][0] - px, r.pts[i][1] - pz); if (d < bd) { bd = d; best = [r, r.cum[i]]; } } if (best) { t.r = best[0]; t.dir = Math.random() < .5 ? 1 : -1; t.s = clamp(best[1] - t.dir * 330, span / 2, t.r.len - span / 2); } else { t.r = null; t.g.visible = false; continue; } }
    t.s += t.dir * dt * (t.metro ? 17 : 20); if (t.s > t.r.len - 2 || t.s < 2) { t.r = null; t.g.visible = false; continue; } t.g.visible = true; const p = {}; t.cars.forEach((c, i) => { const s = t.s - t.dir * i * 19.6; if (s < 0 || s > t.r.len) { c.visible = false; return; } c.visible = true; along(t.r, s, p); const o = t.metro ? 0 : 2.1 * t.dir; c.position.set(p.x - p.dz * o, t.metro ? 10.2 : .4, p.z + p.dx * o); c.rotation.y = atan2(p.dx, p.dz); }); }
}
