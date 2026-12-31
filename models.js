// 모형: 부드러운 덩어리를 합쳐 만들고 꼭짓점 색 + 먹선(뒤집은 껍데기)으로 그린다
import * as THREE from './lib/three.module.min.js';

const C = c => new THREE.Color(c);
// 둥근 덩어리. sq가 작을수록 네모에 가깝다(1 = 공)
export function blob(sx, sy, sz, sq = 1, seg = 18) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)), p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** sq;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * sx, f(p.getY(i)) * sy, f(p.getZ(i)) * sz);
  if (sq !== 1) g.computeVertexNormals(); else { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const v = new THREE.Vector3(n.getX(i) / sx, n.getY(i) / sy, n.getZ(i) / sz).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
  return g;
}
export const lathe = (pts, seg = 24) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
// parts: [geometry, 색, [x,y,z], [rx,ry,rz], 먹선 없음]
export function merge(parts, line = false) {
  const P = [], N = [], K = [], m = new THREE.Matrix4(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  for (const [geo, col, at = [0, 0, 0], rot = [0, 0, 0], bare] of parts) {
    if (line && bare) continue;
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); m.compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(e.set(...rot)), one); g.applyMatrix4(m);
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = C(col);
    for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) K.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  return g;
}
const ramp = new THREE.DataTexture(new Uint8Array([135, 200, 255, 255]), 4, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
export const toon = (o = {}) => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...o });
export function ink(w = 0.05, o = {}) {
  const m = new THREE.MeshBasicMaterial({ color: '#191a30', side: THREE.BackSide, ...o });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(3)};`); };
  m.customProgramCacheKey = () => 'ink' + w; return m;
}
export function solid(parts, w = 0.045) { const g = new THREE.Group(); g.add(new THREE.Mesh(merge(parts), toon()), new THREE.Mesh(merge(parts, true), ink(w))); return g; }

// 오각 별
export function star(R, r, d) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r : R; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; }
const DARK = '#2b1b24', eye = (x, y, z, s = 0.1) => [[blob(s, s * 1.35, s * 0.6), DARK, [x, y, z], [0, 0, 0], true], [blob(s * 0.35, s * 0.4, s * 0.3), '#ffffff', [x + s * 0.3, y + s * 0.5, z + s * 0.5], [0, 0, 0], true]];
const cheek = (x, y, z, c = '#f0708a') => [blob(0.12, 0.07, 0.05), c, [x, y, z], [0, 0, 0], true];
const brow = (x, y, z, r, l = 0.2) => [blob(l, 0.05, 0.05), DARK, [x, y, z], [0, 0, r], true];

export const ENEMY = {
  // 달먼지
  kkul: () => [[blob(0.62, 0.56, 0.6), '#c08af0', [0, 0.6, 0]], ...[[-0.45, 0.5, 0.1], [0.45, 0.5, 0.1], [-0.25, 1, 0], [0.28, 0.98, -0.1], [0, 0.45, -0.45], [-0.3, 0.3, 0.25], [0.3, 0.3, 0.25]].map(([x, y, z], i) => [blob(0.3, 0.28, 0.3, 1, 12), i % 2 ? '#d3a9f7' : '#b47ce6', [x, y, z]]), ...eye(-0.19, 0.66, 0.58), ...eye(0.19, 0.66, 0.58), cheek(-0.38, 0.5, 0.52), cheek(0.38, 0.5, 0.52)],
  // 별똥이
  song: () => [[star(0.9, 0.46, 0.2), '#ffd23f', [0, 0.82, 0]], [blob(0.42, 0.42, 0.34), '#ffe27a', [0, 0.8, 0.08]], ...eye(-0.15, 0.85, 0.4), ...eye(0.15, 0.85, 0.4), brow(-0.17, 1.04, 0.38, -0.35, 0.11), brow(0.17, 1.04, 0.38, 0.35, 0.11), cheek(-0.28, 0.7, 0.36, '#ff9a4d'), cheek(0.28, 0.7, 0.36, '#ff9a4d')],
  // 월석 병정
  garae: () => [[blob(0.62, 0.62, 0.55, 0.55, 12), '#3f8f94', [0, 0.72, 0]], [blob(0.7, 0.6, 0.6, 0.55, 12), '#4aa3a6', [0, 1.55, 0], [0, 0.3, 0]], [blob(0.5, 0.42, 0.46, 0.6, 12), '#58b6b6', [0, 2.3, 0]], ...[-0.18, 0.18].map(x => [blob(0.11, 0.09, 0.05), '#fff07a', [x, 2.32, 0.46], [0, 0, 0], true]), [blob(0.05, 0.3, 0.04), '#fff07a', [0.15, 1.6, 0.6], [0, 0, 0.5], true], [blob(0.05, 0.2, 0.04), '#fff07a', [-0.1, 1.4, 0.6], [0, 0, -0.6], true], ...[-1, 1].map(s => [blob(0.24, 0.5, 0.26, 0.6, 10), '#3f8f94', [s * 0.86, 1.25, 0.15], [0.3, 0, s * 0.2]])],
  // 운석 장군
  injeol: () => { const q = [[blob(1.7, 1.45, 1.55, 0.7, 11), '#6d4440', [0, 1.7, 0]], ...[-1, 1].map(s => [blob(0.55, 0.32, 0.65, 0.7, 10), '#573330', [s * 0.85, 0.28, 0.1]]), ...[-1, 1].flatMap(s => [[blob(0.36, 0.3, 0.14), '#ffd23f', [s * 0.55, 1.95, 1.56], [0, 0, s * 0.35], true], [blob(0.1, 0.16, 0.08), DARK, [s * 0.5, 1.93, 1.7], [0, 0, 0], true]]), [blob(0.55, 0.13, 0.1), '#ff7a2e', [0, 1.25, 1.58], [0, 0, 0], true]]; for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 0.9 + (i * 0.37 % 1) * 2, r = 1.62 * Math.sqrt(Math.max(0.1, 1 - ((y - 1.7) / 1.6) ** 4)); if (Math.cos(a) > 0.6 && y > 1 && y < 2.4) continue; q.push([blob(0.08, 0.34, 0.08, 1, 8), i % 2 ? '#ff7a2e' : '#ffb52e', [Math.sin(a) * r, y, Math.cos(a) * r * 0.92], [0, a, 0.7 - (i % 3) * 0.7], true]); } for (const [x, z, h] of [[-0.8, 0, 0.7], [0.1, -0.4, 1], [0.85, 0.2, 0.75]]) q.push([new THREE.ConeGeometry(0.35, h, 6), '#573330', [x, 3.05 + h * 0.3, z], [0, 0, -x * 0.3]]); return q; },
  // 고장 난 위성
  crow: () => [[blob(0.42, 0.4, 0.5, 0.55), '#f4f6fb', [0, 0.7, 0]], [lathe([[0, 0], [0.34, 0.12], [0.42, 0.28], [0, 0.16]], 16), '#cfd6e6', [0, 1.05, 0]], [blob(0.05, 0.22, 0.05), '#8d97b0', [0, 1.35, 0]], [blob(0.1, 0.1, 0.1), '#ff4d5e', [0, 1.6, 0]], [blob(0.2, 0.2, 0.1), '#ff4d5e', [0, 0.72, 0.5], [0, 0, 0], true], [blob(0.07, 0.07, 0.05), '#ffffff', [0.05, 0.78, 0.6], [0, 0, 0], true], ...[-1, 1].flatMap(s => [[blob(0.5, 0.05, 0.36, 0.3), '#2f6fd8', [s * 1.05, 0.72, 0], [0.35, 0, s * 0.18]], [blob(0.03, 0.06, 0.36, 0.3), '#bfe0ff', [s * 1.05, 0.73, 0], [0.35, 0, s * 0.18], true], [blob(0.5, 0.06, 0.03, 0.3), '#bfe0ff', [s * 1.05, 0.73, 0], [0.35, 0, s * 0.18], true]])],
  // 불개: 해와 달을 물러 다닌다는 설화 속 개
  final: () => {
    const B = '#3a1f2e', L = '#54303f', F = ['#ff7a2e', '#ffb52e', '#ffe27a'], q = [
      [blob(1.35, 1.25, 2.1, 0.9), B, [0, 2.1, -0.5]], [blob(1.45, 1.35, 1.1, 0.9), L, [0, 2.3, 0.9]],
      [blob(1.1, 0.95, 1, 0.85), B, [0, 3.3, 1.9]], [blob(0.62, 0.45, 0.75, 0.75), L, [0, 3.05, 2.85]], [blob(0.2, 0.15, 0.14), '#120a14', [0, 3.35, 3.55], [0, 0, 0], true],
      [blob(0.52, 0.16, 0.6, 0.75), B, [0, 2.5, 2.7], [0.25, 0, 0]], [blob(0.36, 0.1, 0.45), '#ff5a3c', [0, 2.68, 2.75], [0.25, 0, 0], true],
      ...[-1, 1].flatMap(s => [[new THREE.ConeGeometry(0.11, 0.36, 7), '#fff6e3', [s * 0.36, 2.72, 3.25], [3.14, 0, 0], true], [blob(0.27, 0.2, 0.12), '#ffe14d', [s * 0.52, 3.6, 2.72], [0, s * 0.4, s * 0.4], true], [blob(0.08, 0.16, 0.08), '#120a14', [s * 0.5, 3.6, 2.84], [0, 0, 0], true],
        [new THREE.ConeGeometry(0.4, 1.1, 8), B, [s * 0.68, 4.35, 1.55], [-0.2, 0, -s * 0.25]],
        ...[1.05, -1.75].flatMap(z => [[blob(0.42, 1, 0.46, 0.8, 12), B, [s * 0.92, 1, z]], [blob(0.5, 0.26, 0.62, 0.8, 12), L, [s * 0.92, 0.24, z + 0.15]]])])];
    for (let i = 0; i < 22; i++) { const a = -2.1 + (i % 11) * 0.42, r = i < 11 ? 1.35 : 1.15, z = i < 11 ? 0.95 : 0.1; q.push([new THREE.ConeGeometry(0.34, i % 2 ? 1.5 : 1.05, 7), F[i % 3], [Math.sin(a) * r, 2.6 + Math.cos(a) * r * 1.05, z], [-0.75, 0, -a]]); }
    for (let i = 0; i < 7; i++) q.push([new THREE.ConeGeometry(0.42 - i * 0.03, 1.2, 7), F[i % 3], [Math.sin(i * 1.3) * 0.2, 2.9 + i * 0.32, -2.5 - i * 0.2], [-0.6 + i * 0.1, 0, Math.sin(i * 2) * 0.4]]);
    return q;
  },
  // 절구 대왕: 통나무를 판 절구에 쇠테와 왕관
  boss: () => [
    [lathe([[0, 0], [2.5, 0], [2.65, 0.3], [2.5, 0.9], [2.35, 1.6], [2.5, 2.3], [2.85, 3.2], [3.05, 4.1], [3.05, 4.6], [2.9, 4.75], [2.45, 4.7], [2.35, 4.3], [0, 4.2]], 32), '#8f5534'],
    ...[[2.62, 0.35], [3.04, 3.95]].map(([r, y]) => [lathe([[r, y], [r + 0.14, y + 0.08], [r + 0.14, y + 0.4], [r, y + 0.48]], 32), '#e9b23c']),
    ...Array.from({ length: 12 }, (_, i) => [blob(0.09, 0.62, 0.07), '#74401f', [Math.sin(i * 0.5236 + 0.26) * 2.42, 1.6, Math.cos(i * 0.5236 + 0.26) * 2.42], [0, i * 0.5236, 0], true]),
    [blob(2.35, 0.5, 2.35), '#f7a3b4', [0, 4.5, 0]],
    ...Array.from({ length: 9 }, (_, i) => [new THREE.ConeGeometry(0.42, 0.95, 5), '#e9b23c', [Math.cos(i * 0.698) * 2.72, 5.1, Math.sin(i * 0.698) * 2.72]]),
    ...[-1, 1].flatMap(s => [[blob(0.52, 0.42, 0.2), '#fff6e3', [s * 0.95, 3.05, 2.55], [-0.25, s * 0.35, 0], true], [blob(0.2, 0.26, 0.12), DARK, [s * 0.85, 3.02, 2.74], [0, 0, 0], true], [blob(0.72, 0.17, 0.2), '#4f2a17', [s * 0.98, 3.5, 2.72], [0, s * 0.35, s * 0.35], true], [blob(0.85, 0.42, 1), '#74401f', [s * 1.35, 0.32, 1.3]]]),
    [blob(1.05, 0.34, 0.16), DARK, [0, 2.1, 2.42], [-0.15, 0, 0], true], ...[-0.6, -0.2, 0.2, 0.6].map(x => [blob(0.16, 0.16, 0.09), '#fff6e3', [x, 2.27, 2.52], [0, 0, 0], true])],
};

export function rabbit() {
  const W = '#fffaf2', PK = '#f5a3ad', root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (parts, x, y, z, to = body) => { const g = solid(parts, 0.04); g.position.set(x, y, z); to.add(g); return g; };
  add([[blob(0.46, 0.5, 0.42), W, [0, 0.62, 0]], [blob(0.49, 0.36, 0.45), '#e8503a', [0, 0.72, 0]], [blob(0.1, 0.28, 0.06), '#f6d068', [0, 0.72, 0.42], [0, 0, 0], true], [blob(0.17, 0.17, 0.17), W, [0, 0.42, -0.45]]], 0, 0, 0);
  const head = add([[blob(0.48, 0.42, 0.43), W, [0, 0.3, 0]], ...eye(-0.17, 0.33, 0.41, 0.075), ...eye(0.17, 0.33, 0.41, 0.075), [blob(0.05, 0.035, 0.04), '#e2647a', [0, 0.23, 0.44], [0, 0, 0], true], cheek(-0.31, 0.2, 0.33, PK), cheek(0.31, 0.2, 0.33, PK)], 0, 1.02, 0.05);
  const ear = s => add([[blob(0.12, 0.42, 0.08), W, [0, 0.38, 0]], [blob(0.06, 0.3, 0.05), PK, [0, 0.38, 0.055], [0, 0, 0], true]], s * 0.2, 0.62, -0.02, head);
  const arm = s => add([[blob(0.12, 0.24, 0.12), W, [0, -0.16, 0]]], s * 0.46, 0.88, 0.05);
  const leg = s => add([[blob(0.15, 0.2, 0.15), W, [0, -0.12, 0]], [blob(0.15, 0.09, 0.27), W, [0, -0.26, 0.1]]], s * 0.21, 0.35, 0);
  const pestle = add([[lathe([[0, -1.1], [0.2, -1.05], [0.24, -0.8], [0.2, -0.45], [0.09, -0.2], [0.09, 0.2], [0.2, 0.45], [0.24, 0.8], [0.2, 1.05], [0, 1.1]], 14), '#c4874a'], [lathe([[0.215, -0.55], [0.26, -0.7], [0.25, -0.85]], 14), '#e0b070']], 0, 0.75, -0.5);
  return { root, body, head, earL: ear(-1), earR: ear(1), armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1), pestle };
}

const slab = (cols, topDots, dot) => {
  const n = cols.length, h = 0.7 / n, q = cols.map((c, i) => [lathe([[0, -i * h - h], [0.97, -i * h - h], [1, -i * h - h * 0.8], [1, -i * h - h * 0.2], [i ? 0.99 : 0.96, -i * h], [0, -i * h]], 26), c]);
  for (let i = 0; i < topDots; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / topDots) * 0.9; q.push([blob(0.05, 0.02, 0.035, 1, 7), dot[i % dot.length], [Math.cos(a) * r, 0.005, Math.sin(a) * r], [0, a, 0], true]); }
  return q;
};
// 월석: 울퉁불퉁한 옆면에 작은 분화구
const rock = (top, side, dark, craters = 5) => {
  const g = lathe([[0, -0.8], [0.5, -0.74], [0.8, -0.5], [0.97, -0.2], [1, -0.08], [0.95, 0], [0, 0]], 15), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = y < -0.1 ? 1 + Math.sin(a * 5) * 0.07 + Math.sin(a * 3 + 1) * 0.06 : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  const q = [[g, side], [lathe([[0.93, 0.001], [0, 0.004]], 26), top, [0, 0.002, 0], [0, 0, 0], true]];
  q[1][0] = new THREE.CircleGeometry(0.93, 26).rotateX(-Math.PI / 2); q[1][2] = [0, 0.006, 0];
  for (let i = 0; i < craters; i++) { const a = i * 2.4 + 0.6, r = 0.25 + (i % 3) * 0.22, z = 0.09 + (i * 7 % 4) * 0.03; q.push([blob(z, 0.008, z, 1, 12), dark, [Math.cos(a) * r, 0.01, Math.sin(a) * r], [0, 0, 0], true]); }
  return q;
};
const saucer = () => { const q = [[lathe([[0, -0.55], [0.35, -0.5], [0.95, -0.22], [1, -0.12], [0.94, 0], [0, 0]], 28), '#aeb9d4'], [new THREE.CircleGeometry(0.9, 28).rotateX(-Math.PI / 2), '#e6ecfa', [0, 0.006, 0], [0, 0, 0], true], [new THREE.RingGeometry(0.5, 0.58, 28).rotateX(-Math.PI / 2), '#58c4e8', [0, 0.012, 0], [0, 0, 0], true]]; for (let i = 0; i < 10; i++) { const a = i * 0.628; q.push([blob(0.055, 0.05, 0.055, 1, 8), i % 2 ? '#ff5f7a' : '#ffe14d', [Math.cos(a) * 0.96, -0.17, Math.sin(a) * 0.96], [0, 0, 0], true]); } return q; };
const shroom = () => { const q = [[lathe([[0, -0.75], [0.3, -0.72], [0.24, -0.3], [0.3, -0.25], [0.95, -0.28], [1, -0.18], [0.9, -0.04], [0, 0]], 26), '#46d6a0']]; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 9) * 0.78; q.push([blob(0.1, 0.02, 0.1, 1, 10), '#e4fff0', [Math.cos(a) * r, -0.01 - r * 0.03, Math.sin(a) * r], [0, 0, 0], true]); } return q; };
export const fireParts = () => [[new THREE.ConeGeometry(0.7, 1.7, 8), '#ff7a2e', [0, 0.8, 0]], [new THREE.ConeGeometry(0.42, 1.15, 8), '#ffe27a', [0.12, 0.6, 0.45], [0, 0, 0], true]];
export const crescentParts = () => { const s = new THREE.Shape(); s.absarc(0, 0, 0.85, -1.9, 1.9, false); s.absarc(0.42, 0, 0.72, 1.55, -1.55, true); const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 10 }); g.rotateX(Math.PI / 2); return [[g, '#ffe98a']]; };
export const mineParts = () => [[blob(0.42, 0.3, 0.42), '#ffffff', [0, 0.28, 0]], [blob(0.14, 0.08, 0.14), '#ff4d5e', [0, 0.56, 0], [0, 0, 0], true]];
export const droneParts = () => [[blob(0.3, 0.26, 0.34, 0.55), '#59e0c0', [0, 0, 0]], [blob(0.13, 0.13, 0.07), '#ffffff', [0, 0, 0.35], [0, 0, 0], true], ...[-1, 1].map(s => [blob(0.32, 0.04, 0.22, 0.3), '#ffd23f', [s * 0.62, 0, 0]])];
export const holeParts = () => [[blob(1, 0.75, 1), '#120a2a', [0, 0, 0]], [new THREE.TorusGeometry(1.7, 0.16, 8, 32), '#a45cff', [0, 0, 0], [1.4, 0, 0], true], [new THREE.TorusGeometry(2.5, 0.08, 8, 36), '#5fd0ff', [0, 0, 0], [1.7, 0, 0], true]];
export const SLAB = {
  siru: () => rock('#8fa2dc', '#56649c', '#6c7dbb'),
  rainbow: () => rock('#fff3c9', '#d0a95c', '#e6cd8a'),
  sway: saucer, spring: shroom,
  blink: () => slab(['#9ff0ff', '#4fb9e8', '#d8fbff'], 12, ['#ffffff']),
  ice: () => rock('#f2feff', '#7cc4ea', '#bfeaff', 3),
  lift: () => rock('#ffd9a0', '#b06a3c', '#eab36e', 3),
  spin: () => rock('#e9c9ff', '#8450b8', '#c79ae8', 4),
  raft: () => rock('#effcff', '#8fd0f0', '#c0e8f8'),
  altar0: () => slab(['#e8eef0', '#a9b7bd', '#d3dde0'], 10, ['#ffffff']),
  altar1: () => slab(['#ffd766', '#d99a2b', '#ffe9a6'], 10, ['#fff3c4']),
  altar2: () => slab(['#fff2fb', '#ff8fb0', '#ffd766', '#7fd0b8'], 16, ['#ff8fb0', '#7fd0b8', '#ffd766']),
};
export const tree = () => { const q = [[lathe([[0, 0], [1.3, 0], [0.8, 1.6], [0.6, 5], [0.45, 8], [0, 8.4]], 10), '#7d83a8']]; for (const [x, y, z, r, c] of [[0, 9.5, 0, 3.3, '#7fe0cf'], [2.4, 8.2, 0.6, 2.3, '#a5f0de'], [-2.3, 8.4, 0.4, 2.5, '#66c9bd'], [0.4, 8, 2.1, 2.2, '#a5f0de'], [-0.5, 11.6, -0.4, 2.2, '#c6faec']]) q.push([blob(r, r * 0.78, r, 0.95, 14), c, [x, y, z]]); return q; };
// 달 착륙선
export const lander = () => [[blob(2.6, 1.1, 2.6, 0.45, 12), '#f2b53c', [0, 3.2, 0]], [blob(1.8, 1.4, 1.7, 0.5, 12), '#eef1f8', [0, 5.2, 0]], [blob(0.5, 0.5, 0.15), '#27456e', [-0.7, 5.4, 1.65], [0, 0, 0], true], [blob(0.5, 0.5, 0.15), '#27456e', [0.7, 5.4, 1.65], [0, 0, 0], true], [new THREE.CylinderGeometry(0.5, 1.1, 1, 14), '#6b7390', [0, 1.9, 0]], ...[0, 1, 2, 3].flatMap(i => { const a = i * 1.571 + 0.785, x = Math.cos(a), z = Math.sin(a); return [[new THREE.CylinderGeometry(0.16, 0.16, 4, 8), '#c9d0e2', [x * 2.9, 1.7, z * 2.9], [-z * 0.5, 0, x * 0.5]], [blob(0.75, 0.15, 0.75), '#c9d0e2', [x * 3.8, 0.12, z * 3.8]]]; }), [new THREE.CylinderGeometry(0.06, 0.06, 2, 6), '#c9d0e2', [0.8, 7.2, 0]], [lathe([[0, 0], [0.7, 0.3], [0.8, 0.5], [0, 0.25]], 14), '#ffffff', [0.8, 8, 0], [0.5, 0, 0]]];
export const meteorParts = () => [[blob(1.1, 1, 1.05, 0.8, 9), '#6d4440'], [blob(0.5, 0.2, 0.5, 1, 8), '#ffb52e', [0, -0.85, 0], [0, 0, 0], true], [blob(0.7, 1.7, 0.7, 1, 10), '#ff8a3c', [0, 1.4, 0], [0, 0, 0], true], [blob(0.4, 1.5, 0.4, 1, 10), '#ffe27a', [0, 2.6, 0], [0, 0, 0], true]];
export const carrotParts = () => [[new THREE.ConeGeometry(0.2, 0.8, 10), '#f5803a', [0, 0, 0.1], [1.57, 0, 0]], [blob(0.08, 0.08, 0.24), '#6fae4f', [0.08, 0, -0.42], [0, 0.3, 0]], [blob(0.08, 0.08, 0.24), '#6fae4f', [-0.08, 0, -0.42], [0, -0.3, 0]]];
export const pestleParts = () => [[lathe([[0, -0.9], [0.24, -0.85], [0.28, -0.6], [0.1, -0.15], [0.1, 0.15], [0.28, 0.6], [0.24, 0.85], [0, 0.9]], 12), '#c4874a']];
export const gemParts = () => [[blob(0.17, 0.26, 0.17, 1.5, 10), '#ff9d1f', [0, 0, 0]], [blob(0.26, 0.09, 0.09, 1.5, 10), '#ffc94a', [0, 0, 0]]];
export const healParts = () => [[blob(0.42, 0.24, 0.42), '#ffffff', [0, 0, 0]], [blob(0.17, 0.08, 0.17), '#ff6b81', [0, 0.22, 0], [0, 0, 0], true]];
export { THREE };
