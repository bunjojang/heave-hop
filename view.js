// 화면: three.js 장면, 카메라, 효과, 겹쳐 그리는 글자
import { THREE, blob, lathe, merge, toon, ink, solid, rabbit, ENEMY, SLAB, tree, lander, fireParts, crescentParts, mineParts, droneParts, holeParts, meteorParts, carrotParts, pestleParts, gemParts, healParts } from './models.js?v=6';
import { TYPES, ARENA, MIN_SLAM, slamRadius } from './sim.js?v=6';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D = new THREE.Object3D(), COL = new THREE.Color(), lerp = (a, b, k) => a + (b - a) * k;
export const TIER_COLOR = ['#c9d9e0', '#ffc933', '#ff7fa8'];

class Pool { // 같은 모형을 한꺼번에
  constructor(scene, parts, max, w = 0.05) {
    this.max = max; this.m = new THREE.InstancedMesh(merge(parts), toon(), max); this.o = w ? new THREE.InstancedMesh(merge(parts, true), ink(w), max) : null;
    for (const q of [this.m, this.o]) if (q) { q.frustumCulled = false; scene.add(q); }
    this.m.setColorAt(0, COL.set('#fff')); this.n = 0;
  }
  start() { this.n = 0; }
  put(x, y, z, ry, sx = 1, sy = sx, sz = sx, glow = 1, rx = 0, rz = 0) {
    if (this.n >= this.max) return;
    D.position.set(x, y, z); D.rotation.set(rx, ry, rz, 'YXZ'); D.scale.set(sx, sy, sz); D.updateMatrix();
    this.m.setMatrixAt(this.n, D.matrix); this.o && this.o.setMatrixAt(this.n, D.matrix); this.m.setColorAt(this.n, COL.setRGB(glow, glow, glow)); this.n++;
  }
  end() { for (const q of [this.m, this.o]) if (q) { q.count = this.n; q.instanceMatrix.needsUpdate = true; } this.m.instanceColor.needsUpdate = true; }
}

export class View {
  constructor(canvas, over) {
    this.over = over; this.g2 = over.getContext('2d');
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#2a3566', 50, 190);
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
    this.yaw = 0; this.pitch = 0.5; this.camY = 0; this.manual = 9; this.shake = 0; this.nums = []; this.puffs = []; this.fx = []; this.time = 0; this.plm = new Map(); this.squash = 0; this.ratio = Math.min(devicePixelRatio || 1, 2); this.slow = 0;
    this.world(); this.actors(); this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.R.setPixelRatio(this.ratio); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 72 : 60; this.cam.updateProjectionMatrix();
    const d = Math.min(devicePixelRatio || 1, 2); this.over.width = w * d; this.over.height = h * d; this.dpr = d;
  }
  world() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight('#e8eeff', '#7f86b8', 1.7)); const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(-30, 60, 25); s.add(sun);
    // 하늘: 공기가 없는 검푸른 우주
    const sky = new THREE.SphereGeometry(400, 32, 24), c = [], p = sky.attributes.position, a = COL.clone().set('#3b4a8c'), b = COL.clone().set('#1c2454'), t = COL.clone().set('#090c22'), q = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 400; if (h < 0.22) q.copy(a).lerp(b, Math.max(0, h) / 0.22); else q.copy(b).lerp(t, Math.min(1, (h - 0.22) / 0.4)); c.push(q.r, q.g, q.b); }
    sky.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); this.sky = new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); s.add(this.sky);
    const st = []; for (let i = 0; i < 900; i++) { const y = 0.03 + Math.random() * 0.97, r = Math.sqrt(1 - y * y), k = Math.random() * 6.283; st.push(Math.cos(k) * r * 380, y * 380, Math.sin(k) * r * 380); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(st, 3)); this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, fog: false, transparent: true })); s.add(this.stars);
    // 멀리 보이는 지구
    const ep = [[blob(42, 42, 42, 1, 40), '#4aa5bd']]; for (const [x, y, z, r, k] of [[-14, 12, 37, 15, '#8fbf6b'], [12, -6, 39, 13, '#a9cc78'], [22, 20, 28, 10, '#8fbf6b'], [-22, -16, 30, 11, '#a9cc78'], [2, 33, 25, 10, '#f7f3ea']]) ep.push([blob(r, r * 0.7, 4.5), k, [x, y, z], [-y / 48, x / 42, 0], true]);
    const earth = new THREE.Mesh(merge(ep), toon({ fog: false })); earth.position.set(-80, 105, -260); earth.scale.setScalar(1.25); s.add(earth); this.earth = earth;
    // 땅: 붓질한 분화구
    const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'); g.fillStyle = '#ccd1df'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { g.fillStyle = ['#d9dde9', '#bfc5d6', '#d3d8e5', '#c5cbda'][i % 4]; g.globalAlpha = 0.45; g.save(); g.translate(Math.random() * S, Math.random() * S); g.rotate(-0.5 + Math.random() * 0.4); g.beginPath(); g.ellipse(0, 0, 25 + Math.random() * 90, 5 + Math.random() * 16, 0, 0, 7); g.fill(); g.restore(); }
    g.globalAlpha = 1;
    for (let i = 0; i < 80; i++) { const x = Math.random() * S, y = Math.random() * S, r = 14 + Math.random() ** 2 * 95; const e = (dx, dy, k, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x + dx, y + dy, r * k, r * k * 0.96, 0, 0, 7); g.fill(); }; e(r * 0.05, r * 0.06, 1.12, '#eef1f8'); e(0, 0, 1, '#8b93ae'); e(r * 0.09, r * 0.1, 0.9, '#a4abc2'); e(r * 0.16, r * 0.18, 0.72, '#b4bacd'); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const gr = new THREE.Mesh(new THREE.CircleGeometry(72, 64), new THREE.MeshBasicMaterial({ map: tex })); gr.rotation.x = -Math.PI / 2; s.add(gr);
    // 은하수
    this.soup = new THREE.Mesh(new THREE.CircleGeometry(66, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3450d8', transparent: true, opacity: 0.93 })); this.soup.visible = false; s.add(this.soup); this.soupY = -1;
    const cg = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2); this.foam = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ color: '#bfe2ff', depthWrite: false, transparent: true, opacity: 0.8 }), 120); this.foam.frustumCulled = false; this.foam.visible = false; s.add(this.foam);
    this.foamP = Array.from({ length: 120 }, () => { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 58; return [Math.cos(a) * r, Math.sin(a) * r, 0.4 + Math.random() * 1.8, Math.random() * 6]; });
    // 둘레 언덕과 계수나무
    const hills = [], n = 34; for (let i = 0; i < n; i++) { const k = i / n * 6.283, r = 63 + (i * 7 % 5) * 1.6, h = 3.5 + (i * 13 % 7) * 1.1; hills.push([blob(8.5, h, 6, 0.9, 14), i % 3 ? '#b3bace' : '#98a0ba', [Math.cos(k) * r, 0, Math.sin(k) * r], [0, -k + 1.57, 0]]); }
    s.add(solid(hills, 0.16));
    const tg = tree(), tm = merge(tg), tl = merge(tg, true), mt = toon(), mi = ink(0.13);
    for (let i = 0; i < 3; i++) { const k = i * 2.1 + 0.2, r = 65 + (i % 3) * 5, u = new THREE.Group(); u.add(new THREE.Mesh(tm, mt), new THREE.Mesh(tl, mi)); u.position.set(Math.cos(k) * r, 2.5, Math.sin(k) * r); u.rotation.y = i * 1.7; u.scale.setScalar(1 + (i % 4) * 0.22); s.add(u); }
    const ld = solid(lander(), 0.08); ld.position.set(-17, 0, -61); ld.rotation.y = 0.3; ld.scale.setScalar(1.5); s.add(ld);
  }
  actors() {
    const s = this.scene;
    this.rab = rabbit(); this.rab.root.rotation.order = 'YXZ'; s.add(this.rab.root);
    this.pool = {}; for (const k in ENEMY) this.pool[k] = new Pool(s, ENEMY[k](), k === 'boss' || k === 'final' ? 1 : k === 'injeol' ? 12 : k === 'crow' ? 60 : 260, k === 'boss' || k === 'final' ? 0.1 : 0.05);
    this.gem = new Pool(s, gemParts(), 420, 0.04); this.healP = new Pool(s, healParts(), 30, 0.04); this.carrot = new Pool(s, carrotParts(), 60, 0.035); this.fire = new Pool(s, fireParts(), 90, 0.05); this.moon = new Pool(s, crescentParts(), 40, 0.05); this.mine = new Pool(s, mineParts(), 16, 0.04); this.drone = new Pool(s, droneParts(), 4, 0.04); this.holeP = new Pool(s, holeParts(), 6, 0.04); this.met = new Pool(s, meteorParts(), 30, 0.06); this.pest = new Pool(s, pestleParts(), 10, 0.04);
    this.bean = new Pool(s, [[blob(0.17, 0.17, 0.17, 1, 9), '#6b3f2a']], 160, 0.05); this.puff = new Pool(s, [[blob(1, 1, 1, 1, 8), '#eceffa']], 260, 0);
    const flat = (geo, col, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })); geo.rotateX(-Math.PI / 2); return m; };
    this.flat = flat;
    this.shadows = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7a4a3c', transparent: true, opacity: 0.32, depthWrite: false }), 330); this.shadows.frustumCulled = false; s.add(this.shadows);
    this.mark = flat(new THREE.CircleGeometry(0.5, 24), '#5a2f35', 0.6); this.aim = flat(new THREE.RingGeometry(0.95, 1, 56), '#e23f5c', 0.9); this.aimIn = flat(new THREE.CircleGeometry(1, 48), '#e23f5c', 0.13); s.add(this.mark, this.aim, this.aimIn);
    this.ringM = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8382f' })); m.visible = false; s.add(m); return m; });
    this.warn = flat(new THREE.CircleGeometry(1, 40), '#e8382f', 0.25); this.warn.visible = false; s.add(this.warn);
    this.metM = Array.from({ length: 14 }, () => { const g = new THREE.Group(), a = flat(new THREE.CircleGeometry(1, 32), '#ff3d3d', 0.28), b = flat(new THREE.RingGeometry(0.93, 1, 40), '#ff3d3d', 0.95); g.add(a, b); g.a = a; g.visible = false; s.add(g); return g; });
    this.ventM = Array.from({ length: 6 }, () => { const g = solid([[lathe([[1.5, 0], [2.3, 0], [1.75, 0.5], [1.45, 0.42], [1.2, 0.05]], 22), '#8088a8']], 0.05); g.hole = flat(new THREE.CircleGeometry(1.5, 24), '#2a3160', 1); g.hole.position.y = 0.07; g.add(g.hole); g.visible = false; s.add(g); return g; });
    this.slabG = {}; for (const k in SLAB) { const q = SLAB[k](); this.slabG[k] = [merge(q), merge(q, true)]; }
    this.altarFx = [0, 1, 2].map(i => { const g = new THREE.Group(), orb = new THREE.Mesh(blob(0.55, 0.55, 0.55, 0.6), new THREE.MeshBasicMaterial({ color: TIER_COLOR[i] })), ray = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 26, 20, 1, true), new THREE.MeshBasicMaterial({ color: TIER_COLOR[i], transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide, fog: false })); orb.add(new THREE.Mesh(orb.geometry, ink(0.07))); orb.position.y = 1.5; ray.position.y = 13; g.add(orb, ray); g.visible = false; g.orb = orb; s.add(g); return g; });
  }
  reset() { for (const [, m] of this.plm) this.scene.remove(m); this.plm.clear(); this.nums = []; this.puffs = []; for (const f of this.fx) this.scene.remove(f.m); this.fx = []; this.pitch = 0.5; }

  dust(x, y, z, n, sp, size = 0.4, up = 2) { for (let i = 0; i < n && this.puffs.length < 250; i++) { const a = i / n * 6.283 + Math.random() * 0.5; this.puffs.push({ x, y: y + 0.2, z, vx: Math.cos(a) * sp * (0.7 + Math.random() * 0.5), vy: up * Math.random(), vz: Math.sin(a) * sp * (0.7 + Math.random() * 0.5), t: 0, l: 0.35 + Math.random() * 0.3, s: size * (0.7 + Math.random() * 0.6) }); } }
  ring(x, y, z, r, col, l = 0.35, op = 0.85) { const m = this.flat(new THREE.RingGeometry(0.72, 1, 48), col, op); m.position.set(x, y + 0.07, z); this.scene.add(m); this.fx.push({ m, t: 0, l, f: k => { m.scale.setScalar(Math.max(0.01, r * (1 - (1 - k) ** 3))); m.material.opacity = op * (1 - k); } }); }
  dronePos(sim, i) { const a = this.time * 1.4 + i * 2.1, p = sim.p; return { x: p.x + Math.cos(a) * 1.5, y: p.y + 3 + Math.sin(this.time * 3 + i) * 0.15, z: p.z + Math.sin(a) * 1.5 }; }
  shout(e, s, c) { this.nums = this.nums.filter(n => !n.shout); this.nums.push({ x: e.x - 0.9, y: e.y + 2, z: e.z, s, big: 23, c, t: 0, l: 0.55, shout: true }); }
  event(e) {
    if (e.t === 'slam') { this.ring(e.x, e.y, e.z, e.r, '#fffbe8', 0.4, 1); this.ring(e.x, e.y, e.z, e.r * 0.75, '#ff8a5c', 0.3); this.dust(e.x, e.y, e.z, Math.min(26, 8 + e.h * 1.2 | 0), e.r * 3.4, 0.28 + e.h * 0.016, 3 + e.h * 0.2); this.shake = Math.min(1.1, 0.16 + e.h * 0.045); this.squash = 1; if (e.h >= 5) this.nums.push({ x: e.x, y: e.y + 2.4, z: e.z, s: '쿵!', big: Math.min(84, 30 + e.h * 2.2), c: '#fff7df', t: 0, l: 0.8 }); }
    else if (e.t === 'gust') { this.ring(e.x, e.y, e.z, e.r, '#d8fbff', 0.3, 0.9); this.dust(e.x, e.y, e.z, 8, e.r * 2, 0.3, 1); }
    else if (e.t === 'laser') { const q = this.dronePos(this.sim, e.i), a = V(q.x, q.y, q.z), b = V(e.x, e.y, e.z), L = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, L, 6), new THREE.MeshBasicMaterial({ color: '#7dffe0', transparent: true })); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize()); this.scene.add(m); this.fx.push({ m, t: 0, l: 0.14, f: k => { m.material.opacity = 1 - k; } }); }
    else if (e.t === 'revive') { this.event({ t: 'slam', x: e.x, y: e.y, z: e.z, r: e.r, h: e.h }); this.nums.push({ x: e.x, y: e.y + 3, z: e.z, s: '영~차!!', big: 64, c: '#ffdf6b', t: 0, l: 1.3 }); }
    else if (e.t === 'meteor') { this.ring(e.x, 0, e.z, 3.4, '#ff8a3c', 0.35); this.dust(e.x, 0, e.z, 14, 8, 0.55, 6); const d = Math.hypot(e.x - this.cam.position.x, e.z - this.cam.position.z); this.shake = Math.max(this.shake, d < 22 ? 0.35 : 0.1); }
    else if (e.t === 'after') { this.ring(e.x, e.y, e.z, e.r, '#ffd35c', 0.4); this.shake = Math.max(this.shake, 0.15); }
    else if (e.t === 'land') { this.squash = 0.5; this.dust(e.x, e.y, e.z, 4, 2.5, 0.2, 0.6); }
    else if (e.t === 'jump') { this.dust(e.x, e.y, e.z, 5, 2.5, 0.22, 0.6); this.squash = -0.6; this.shout(e, '영~', '#fff7df'); }
    else if (e.t === 'jump2') { this.ring(e.x, e.y - 0.1, e.z, 1.3, '#ffffff', 0.25); this.squash = -0.6; this.shout(e, '차!', '#ffdf6b'); }
    else if (e.t === 'spring') { this.ring(e.x, e.y, e.z, 2, '#8ff0b4', 0.3); this.squash = -1; this.shout(e, '영~차!', '#b8f0c8'); }
    else if (e.t === 'hit') { if (this.nums.length < 70) this.nums.push({ x: e.x + (Math.random() - 0.5) * 0.8, y: e.y + 0.3, z: e.z, s: Math.round(e.d), big: e.src === 'slam' ? 24 : 15, c: e.src === 'slam' ? '#ffdf6b' : e.src === 'vent' ? '#9ff0e0' : '#ffffff', t: 0, l: 0.6 }); }
    else if (e.t === 'die') { this.dust(e.x, e.y + 0.4, e.z, (e.type === 'boss' || e.type === 'final') ? 60 : e.type === 'injeol' ? 24 : 4, (e.type === 'boss' || e.type === 'final') ? 12 : 4, (e.type === 'boss' || e.type === 'final') ? 1.2 : 0.3, 4); }
    else if (e.t === 'boom') { this.dust(e.x, e.y, e.z, 9, 7, 0.5, 4); this.ring(e.x, 0, e.z, 3, '#ff9a4d', 0.3); }
    else if (e.t === 'beam') { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 30, 18, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6c9', transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(e.x, 15, e.z); this.scene.add(m); this.fx.push({ m, t: 0, l: 0.35, f: k => { m.scale.set(1.7 * (1 - k), 1, 1.7 * (1 - k)); m.material.opacity = 0.85 * (1 - k); } }); this.ring(e.x, 0, e.z, 2.2, '#fff6c9', 0.3); }
    else if (e.t === 'stomp') { this.shake = Math.max(this.shake, 0.3); this.dust(e.x, 0, e.z, 18, 8, 0.5, 3); }
    else if (e.t === 'crumble') this.dust(e.x, e.y, e.z, 14, 3, 0.4, 0.5);
    else if (e.t === 'ouch') { this.shake = Math.max(this.shake, 0.4); this.nums.push({ x: e.x, y: e.y + 2.2, z: e.z, s: '-' + Math.round(e.d), big: 28, c: '#ff5a63', t: 0, l: 0.9 }); }
    else if (e.t === 'heal') this.nums.push({ x: e.x, y: e.y + 2.2, z: e.z, s: '+20', big: 28, c: '#a8f0a0', t: 0, l: 0.9 });
  }

  frame(dt, sim, mode) {
    const p = sim.p, T = this.time += dt; this.sim = sim;
    // 탑을 오를 때 손대지 않으면 카메라가 탑 바깥에서 안쪽을 보게 돈다
    this.manual += dt;
    if (mode === 'play' && this.auto) {
      // 자동 시점: 탑에서는 다음에 밟을 단을, 평소에는 가는 쪽을 앞에 둔다. 손으로 돌리면 1.2초 양보
      if (this.manual > 1.2) {
        const n = sim.nextStep(); let want = null, sp = 2.6;
        if (n) { const dx = n.x - p.x, dz = n.z - p.z; if (Math.hypot(dx, dz) > 1.2) want = Math.atan2(-dx, -dz); this.pitch = lerp(this.pitch, 0.36, Math.min(1, dt * 1.5)); }
        else { this.yaw -= (this.steer || 0) * 1.5 * dt; this.pitch = lerp(this.pitch, 0.5, Math.min(1, dt)); }
        if (want !== null) { let q = want - this.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); this.yaw += q * Math.min(1, dt * sp); }
      }
    } else if (mode === 'play' && !this.handsOff && sim.tower && this.manual > 1.4) {
      const dx = sim.tower.x - p.x, dz = sim.tower.z - p.z, d = Math.hypot(dx, dz);
      if (d > 3 && d < 13 && p.y > 0.5) { let q = Math.atan2(-dx, -dz) - this.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); this.yaw += q * Math.min(1, dt * 1.5); this.pitch = lerp(this.pitch, 0.3, Math.min(1, dt)); }
    }
    this.darkness(dt, sim); this.flood(dt, sim); this.hero(dt, sim); this.platforms(dt, sim); this.crowd(sim); this.effects(dt, sim);
    // 높은 데서 떨어질 때는 착지점이 보이게 고개를 숙인다
    const drop = this.fall && p.vy < 0 ? Math.min(0.6, Math.max(0, (p.y - this.fall.y - 3) * 0.05)) : 0; this.dip = lerp(this.dip || 0, drop, Math.min(1, dt * 7));
    // 카메라
    const c = this.cam; this.camY = Math.abs(p.y - this.camY) > 14 ? p.y : lerp(this.camY, p.y, Math.min(1, dt * (p.vy < -15 ? 14 : 7)));
    if (mode === 'title') { const a = T * 0.1; c.position.set(Math.sin(a) * 13, 5.5, Math.cos(a) * 13); c.lookAt(0, 4.2, 0); }
    else {
      const boss = sim.boss && !sim.boss.dead ? 2.5 : 0, dist = 11.5 + Math.min(4, p.y * 0.18) + boss, pt = Math.min(1.35, this.pitch + this.dip), cp = Math.cos(pt), ty = this.camY + 1.5;
      c.position.set(p.x + Math.sin(this.yaw) * cp * dist, Math.max(0.5, ty + Math.sin(pt) * dist), p.z + Math.cos(this.yaw) * cp * dist); c.lookAt(p.x, ty, p.z);
      this.shake = Math.max(0, this.shake - dt * 2.4); const k = this.calm ? 0 : this.shake * this.shake; c.position.x += Math.sin(T * 71) * k * 0.7; c.position.y += Math.sin(T * 83) * k * 0.7;
    }
    this.R.render(this.scene, c); this.text(dt, sim, mode);
    // 느린 기기에서는 해상도를 낮춘다
    this.slow = dt > 0.024 ? this.slow + 1 : Math.max(0, this.slow - 1); if (this.slow > 70 && this.ratio > 0.7) { this.ratio *= 0.8; this.slow = 0; this.resize(); }
  }

  // 암흑: 토끼 둘레만 남기고 어둠이 심장 박동처럼 조였다 풀린다
  darkness(dt, sim) {
    const k = this.dk = lerp(this.dk || 0, sim.dark > 0 ? 1 : 0, Math.min(1, dt * (sim.dark > 0 ? 3 : 1.5))), f = this.scene.fog, camD = this.cam.position.distanceTo(V(sim.p.x, sim.p.y + 1, sim.p.z));
    const beat = (Math.sin(this.time * 1.9) + 1) / 2; f.color.set('#2a3566').lerp(COL.set('#020208'), k);
    f.near = lerp(50, camD - 3, k); f.far = lerp(190, camD + 5 + beat * 6, k ** 0.5);
    this.sky.material.color.setScalar(1 - k * 0.99); this.stars.material.opacity = 1 - k; this.earth.visible = k < 0.6;
    this.dark = k * (0.55 + (1 - beat) * 0.35);
  }
  flood(dt, sim) {
    const f = sim.flood, goal = !f ? -0.6 : f.up ? 0.55 : -0.12 + Math.max(0, 4 - f.warn) * 0.05; this.soupY = lerp(this.soupY, goal, Math.min(1, dt * (f ? 3 : 1.6)));
    const on = this.soupY > -0.1; this.soup.visible = this.foam.visible = on; if (!on) return;
    this.soup.position.y = this.soupY + Math.sin(this.time * 1.8) * 0.05;
    this.foamP.forEach((q, i) => { const k = 0.7 + Math.sin(this.time * 1.5 + q[3]) * 0.3; D.position.set(q[0] + Math.sin(this.time * 0.6 + q[3]), this.soup.position.y + 0.03, q[1]); D.rotation.set(0, 0, 0); D.scale.set(q[2] * k, 1, q[2] * k * 0.6); D.updateMatrix(); this.foam.setMatrixAt(i, D.matrix); }); this.foam.instanceMatrix.needsUpdate = true;
  }
  hero(dt, sim) {
    const p = sim.p, r = this.rab, T = this.time, run = p.on ? Math.min(1, Math.hypot(p.vx, p.vz) / 7) : 0, w = T * 15;
    r.root.position.set(p.x, p.y, p.z); let q = p.face - r.root.rotation.y; q = Math.atan2(Math.sin(q), Math.cos(q)); r.root.rotation.y += q * Math.min(1, dt * 16);
    this.squash = lerp(this.squash, 0, Math.min(1, dt * 11)); const s = this.squash;
    r.body.scale.set(1 + s * 0.35, 1 - s * 0.38, 1 + s * 0.35); r.body.position.y = run * Math.abs(Math.sin(w)) * 0.16;
    r.body.rotation.x = p.dive ? 0.5 : run * 0.16; r.root.visible = !(p.inv > 0 && p.hp < sim.s.maxHp && Math.sin(T * 45) > 0.3 && sim.lastOuch);
    const fly = p.on ? 0 : Math.max(-1, Math.min(1, p.vy / 14));
    r.legL.rotation.x = p.on ? Math.sin(w) * run : 0.7; r.legR.rotation.x = p.on ? -Math.sin(w) * run : -0.4;
    const ex = p.on ? -0.18 - run * 0.5 + Math.sin(w * 2) * 0.1 * run : fly * -0.9; r.earL.rotation.set(ex, 0, 0.14 + (fly < 0 ? -fly * 0.3 : 0)); r.earR.rotation.set(ex, 0, -0.14 - (fly < 0 ? -fly * 0.3 : 0));
    const up = p.dive ? -2.7 : p.on ? 0 : -1.2; r.armL.rotation.set(up + Math.sin(w) * run * 0.9, 0, -0.35); r.armR.rotation.set(up - Math.sin(w) * run * 0.9, 0, 0.35);
    if (p.dive) { r.pestle.position.set(0, 0.45, 0.45); r.pestle.rotation.set(-0.45, 0, 0); } else { r.pestle.position.set(0, 0.8, -0.52); r.pestle.rotation.set(0.05, 0, 0.75); }
  }
  platforms(dt, sim) {
    const seen = new Set(), c = this.cam.position, p = sim.p;
    for (const o of sim.plats) {
      seen.add(o.id); let m = this.plm.get(o.id);
      if (!m) {
        const al = o.altar ? o.altar - 1 : -1, G = this.slabG[al >= 0 ? 'altar' + al : o.spring ? 'spring' : o.ice ? 'ice' : o.lift ? 'lift' : o.tower && sim.tower && sim.tower.spin ? 'spin' : o.blink ? 'blink' : o.sway > 2 ? 'sway' : o.raft ? 'raft' : o.tower ? 'rainbow' : 'siru'];
        m = new THREE.Group(); m.a = new THREE.Mesh(G[0], toon({ transparent: true })); m.b = new THREE.Mesh(G[1], ink(0.05, { transparent: true })); m.add(m.a, m.b); m.k = o.tower ? 0 : 1; m.wait = o.tower ? o.y * 0.02 : 0; this.scene.add(m); this.plm.set(o.id, m);
      }
      m.wait -= dt; m.k = lerp(m.k, o.gone || m.wait > 0 ? 0 : 1, Math.min(1, dt * 9)); m.visible = m.k > 0.03;
      const w = o.stand / (o.hold * sim.s.hold), sh = w > 0.45 ? (w - 0.45) * 0.22 : 0;
      m.position.set(o.x + Math.sin(this.time * 60) * sh, o.y - (1 - m.k) * 3 - (p.plat === o ? 0.05 : 0), o.z + Math.cos(this.time * 53) * sh); m.scale.set(o.r * m.k, m.k, o.r * m.k);
      m.a.material.color.setRGB(1, 1 - w * 0.45, 1 - w * 0.5);
      // 토끼를 가리는 발판은 비치게
      const ax = p.x - c.x, ay = p.y + 1 - c.y, az = p.z - c.z, L = ax * ax + ay * ay + az * az, t = ((o.x - c.x) * ax + (o.y - c.y) * ay + (o.z - c.z) * az) / L, d = Math.hypot(o.x - c.x - ax * t, o.y - c.y - ay * t, o.z - c.z - az * t), hide = t > 0 && t < 0.93 && d < o.r + 0.5 && p.plat !== o;
      m.op = lerp(m.op ?? 1, o.off ? 0.13 : o.soon ? 0.6 + Math.sin(this.time * 28) * 0.35 : hide ? 0.28 : 1, Math.min(1, dt * (o.blink ? 24 : 10))); m.a.material.opacity = m.op; m.b.material.opacity = m.op; m.a.material.depthWrite = m.b.material.depthWrite = m.op > 0.9;
    }
    for (const [id, m] of this.plm) if (!seen.has(id)) { m.k -= dt * 3; m.position.y -= dt * 14; m.rotation.x += dt; m.scale.multiplyScalar(0.94); if (m.k < 0) { this.scene.remove(m); m.a.material.dispose(); m.b.material.dispose(); this.plm.delete(id); } }
    this.altarFx.forEach((g, i) => { const a = sim.tower && sim.tower.altars.find(q => q.tier === i); g.visible = !!a; if (a) { g.position.set(a.x, a.y, a.z); g.children[1].material.opacity = 0.24 * Math.max(0, Math.min(1, (Math.hypot(a.x - c.x, a.z - c.z) - 10) / 14)); g.orb.rotation.set(this.time, this.time * 1.4, 0); g.orb.position.y = 1.5 + Math.sin(this.time * 3) * 0.15; } });
  }
  crowd(sim) {
    const T = this.time, p = sim.p; let n = 0;
    const sh = (x, y, z, r) => { if (n < 330) { D.position.set(x, y + 0.04, z); D.rotation.set(0, 0, 0); D.scale.set(r, 1, r); D.updateMatrix(); this.shadows.setMatrixAt(n++, D.matrix); } };
    for (const k in this.pool) this.pool[k].start(); this.warn.visible = false;
    for (const e of sim.en) {
      const ry = e.mode === 'charge' ? Math.atan2(e.cx, e.cz) : Math.atan2(p.x - e.x, p.z - e.z), b = Math.min(1, e.born * 2.5), g = e.flash > 0 ? 3 : e.slow > 0 ? 0.62 : 1, a = T * (e.slow > 0 ? 0.5 : 1) * (e.type === 'song' ? 11 : 8) + e.ph, hop = Math.abs(Math.sin(a)), sq = 1 + (hop - 0.5) * 0.22;
      if (e.type === 'crow') this.pool.crow.put(e.x, e.y + Math.sin(a) * 0.15, e.z, ry, b, b * (1 + Math.sin(a * 2) * 0.35), b, g);
      else if (e.type === 'boss' || e.type === 'final' || e.type === 'injeol') {
        const boss = e.type !== 'injeol', k = e.mode === 'wind' ? 1 - Math.max(0, e.act) / 0.9 : 0, st = Math.sin(T * 5 + e.ph) * (e.mode ? 0 : 0.05), y = k * (boss ? 1.6 : 1.1);
        this.pool[e.type].put(e.x, y, e.z, ry, b * (1 - k * 0.06), b * (1 + k * 0.1), b * (1 - k * 0.06), g, e.mode === 'aim' ? -0.15 : e.mode === 'charge' ? 0.22 : 0, st);
        if (e.mode === 'wind' || e.mode === 'aim') { this.warn.visible = true; this.warn.position.set(e.x, 0.05, e.z); this.warn.scale.setScalar((boss ? 5.5 : 3.4) * (0.8 + Math.sin(T * 22) * 0.12)); }
      } else this.pool[e.type].put(e.x, hop * (e.type === 'garae' ? 0.12 : e.type === 'song' ? 0.7 : 0.35), e.z, ry, b / Math.sqrt(sq), b * sq, b / Math.sqrt(sq), g, 0, e.type === 'garae' ? Math.sin(a) * 0.12 : 0);
      sh(e.x, 0, e.z, TYPES[e.type].r * (e.type === 'crow' ? 0.7 : 1.05) * b);
    }
    for (const k in this.pool) this.pool[k].end();
    this.gem.start(); this.healP.start(); for (const g of sim.gems) (g.heal ? this.healP : this.gem).put(g.x, g.y - 0.15 + Math.sin(T * 4 + g.x) * 0.1, g.z, T * 2 + g.x, g.v > 6 ? 1.7 : g.v > 2 ? 1.35 : 1); this.gem.end(); this.healP.end();
    this.bean.start(); for (const b of sim.beans) this.bean.put(b.x, b.y, b.z, 0); this.bean.end();
    this.carrot.start(); for (const c of sim.carrots) { const h = Math.hypot(c.vx, c.vz); this.carrot.put(c.x, c.y, c.z, Math.atan2(c.vx, c.vz), 1.2, 1.2, 1.2, 1, -Math.atan2(c.vy, h)); } this.carrot.end();
    this.pest.start(); for (let i = 0; i < sim.s.pestle; i++) { const a = sim.spin + i / sim.s.pestle * 6.283; this.pest.put(p.x + Math.cos(a) * 3, p.y + 0.9, p.z + Math.sin(a) * 3, -a, 1, 1, 1, 1, 0.5); } this.pest.end();
    this.shadows.count = n; this.shadows.instanceMatrix.needsUpdate = true;
    this.ringM.forEach((m, i) => { const r = sim.rings[i]; m.visible = !!r; if (r) { m.position.set(r.x, 0.3, r.z); m.scale.set(r.r, 10, r.r); } });
    this.metM.forEach((g, i) => { const m = sim.meteors[i]; g.visible = !!m; if (m && m.mine) g.visible = false; if (m) { g.position.set(m.x, 0.06, m.z); g.scale.setScalar(2.7); g.a.scale.setScalar(1 - m.t / 1.4); } });
    this.fire.start(); for (const f of sim.fires) { const k = Math.min(1, f.t * 2, (5 - f.t) * 5); this.fire.put(f.x, 0, f.z, f.x + T * 2, k, k * (0.8 + Math.sin(T * 13 + f.x * 3) * 0.25), k); } this.fire.end();
    this.moon.start(); for (const m of sim.moons) this.moon.put(m.x, m.y, m.z, T * 16, 1.25); this.moon.end();
    this.mine.start(); for (const m of sim.mines) this.mine.put(m.x, m.y, m.z, 0, 1 + Math.sin(T * 9) * 0.07); this.mine.end();
    this.drone.start(); for (let i = 0; i < sim.s.drone; i++) { const q = this.dronePos(sim, i); this.drone.put(q.x, q.y, q.z, T * 1.5 + i); } this.drone.end();
    this.holeP.start(); for (const h of sim.holes) { const k = Math.min(1, (2.5 - h.t) * 4, h.t * 5); this.holeP.put(h.x, 1.3, h.z, T * 5, k * 1.15); } this.holeP.end();
    this.met.start(); for (const m of sim.meteors) this.met.put(m.x + m.t * 9, m.t * 34 + 0.5, m.z - m.t * 5, m.t * 2, 1.1, 1.1, 1.1, 1, 0, -0.25); this.met.end();
    this.ventM.forEach((g, i) => { const v = sim.vents[i]; g.visible = !!v; if (!v) return; g.position.set(v.x + (v.soon ? Math.sin(T * 70) * 0.05 : 0), 0, v.z); g.hole.material.color.set(v.up ? '#c8fff2' : v.soon ? (Math.sin(T * 20) > 0 ? '#5fe8cf' : '#2f8f9a') : '#2a3160');
      if (v.up) this.puffs.length < 240 && this.puffs.push({ x: v.x + (Math.random() - 0.5) * 1.6, y: 0.3, z: v.z + (Math.random() - 0.5) * 1.6, vx: 0, vy: 15 + Math.random() * 7, vz: 0, t: 0, l: 0.55, s: 0.7 + Math.random() * 0.5 }); else if (v.soon && Math.random() < 0.3) this.puffs.push({ x: v.x, y: 0.2, z: v.z, vx: Math.random() - 0.5, vy: 2, vz: Math.random() - 0.5, t: 0, l: 0.5, s: 0.35 }); });
    // 떨어질 자리와 쿵 범위
    const f = sim.surfaceBelow(p.x, p.z, p.y), h = Math.max(p.peak, p.y) - f.y, big = !p.on && h >= MIN_SLAM; this.fall = big ? { h, y: f.y } : null;
    this.mark.position.set(p.x, f.y + 0.06, p.z); this.mark.scale.setScalar(p.on ? 1 : 0.85); this.aim.visible = this.aimIn.visible = big;
    if (big) { const r = slamRadius(h, sim.s); for (const m of [this.aim, this.aimIn]) { m.position.set(p.x, f.y + 0.08, p.z); m.scale.setScalar(r); } }
  }
  effects(dt) {
    this.puff.start(); for (const q of this.puffs) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vx *= 0.93; q.vz *= 0.93; const k = q.t / q.l; if (k < 1) this.puff.put(q.x, q.y, q.z, 0, q.s * Math.sin(Math.PI * Math.min(1, 0.25 + k * 0.75))); } this.puff.end(); this.puffs = this.puffs.filter(q => q.t < q.l);
    for (const f of this.fx) { f.t += dt; f.f(Math.min(1, f.t / f.l)); if (f.t >= f.l) { this.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); } } this.fx = this.fx.filter(f => f.t < f.l);
  }
  proj(x, y, z) { const v = V(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, back: v.z > 1 }; }
  text(dt, sim, mode) {
    const g = this.g2, W = innerWidth, H = innerHeight; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, W, H); if (mode === 'title') return;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const put = (s, x, y, px, col, a = 1) => { g.globalAlpha = a; g.font = `${px}px Jua, sans-serif`; g.lineWidth = Math.max(3, px * 0.2); g.strokeStyle = '#191a30'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
    if (this.dark > 0.02) { const q = this.proj(sim.p.x, sim.p.y + 1, sim.p.z), R = Math.max(W, H), h = g.createRadialGradient(q.x, q.y, R * 0.1, q.x, q.y, R * 0.55); h.addColorStop(0, 'rgba(2,2,8,0)'); h.addColorStop(1, `rgba(2,2,8,${this.dark})`); g.fillStyle = h; g.fillRect(0, 0, W, H); }
    for (const n of this.nums) { n.t += dt; const k = n.t / n.l, q = this.proj(n.x, n.y + k * 1.1, n.z); if (!q.back) put(n.s, q.x, q.y, n.big * (k < 0.15 ? 0.6 + k * 4 : 1.2 - 0.2 * k), n.c, k > 0.6 ? (1 - k) / 0.4 : 1); } this.nums = this.nums.filter(n => n.t < n.l);
    if (this.fall && mode === 'play') { const q = this.proj(sim.p.x, sim.p.y + 2.5, sim.p.z); put(`${Math.round(sim.slamNow(this.fall.h))}`, q.x + 46, q.y + 16, Math.min(34, 17 + this.fall.h * 0.7), '#ffdf6b'); }
    if (sim.tower) sim.tower.altars.forEach(a => { const i = a.tier;
      const q = this.proj(a.x, a.y + 3, a.z), m = 60; let x = q.x, y = q.y; if (q.back) { x = W - x; y = H * 0.9; }
      const off = q.back || x < m || x > W - m || y < 96 || y > H - 60; x = Math.max(m, Math.min(W - m, x)); y = Math.max(96 + i * 0, Math.min(H - 60, y));
      put(a.card.name, x, y, off ? 15 : 20, TIER_COLOR[i]); if (off) put(q.y < 96 && !q.back ? '▲' : q.x < W / 2 !== q.back ? '◀' : '▶', x, y + 18, 13, TIER_COLOR[i]);
    });
    g.globalAlpha = 1;
  }
}
