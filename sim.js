// 게임 규칙 전부. 화면(three.js)과 분리되어 있어 node에서 봇으로 돌릴 수 있다.
import { rollOffer, ALTAR_HEAL, PAIRS } from './cards.js?v=7';

export const ARENA = 56, GRAV = 18, JUMP_V = 10.4, AIR_V = 9.2, MID_AT = 255, BOSS_AT = 500, RAGE = 110;
// 탑이 끝나고 다음 레벨업까지 최소 간격(초). 한 판에 4~5번
export const GAP = 62;
// 탑 3단계: 은을 먹고 쿵 하면 금 탑, 금을 먹고 쿵 하면 오색 탑
export const STAGE = [{ top: 6.3, time: 24, dark: 12 }, { top: 12.6, time: 30 }, { top: 21, time: 38 }];
const NEED = [120, 330, 620, 950, 1300]; // 두 번째 탑부터 필요한 경험치
const KING = { boss: 1, final: 1 };
export const TYPES = {
  kkul:   { hp: 14,  speed: 3.8, dmg: 6,  r: 0.7, h: 1.3, xp: 1 },
  song:   { hp: 30,  speed: 4.9, dmg: 8,  r: 0.7, h: 1.2, xp: 2 },
  garae:  { hp: 85,  speed: 3.1, dmg: 12, r: 0.8, h: 2.6, xp: 4 },
  injeol: { hp: 520, speed: 2.7, dmg: 18, r: 1.8, h: 3.2, xp: 20 },
  crow:   { hp: 22,  speed: 6.4, dmg: 6,  r: 0.8, h: 1.2, xp: 2, fly: true },
  final:  { hp: 15000, speed: 4.4, dmg: 20, r: 2.7, h: 4.3, xp: 0 }, // 불개
  boss:   { hp: 4200, speed: 3.4, dmg: 18, r: 3.2, h: 5.4, xp: 60 },
};
// 쿵: 떨어진 높이 h의 제곱에 가깝게 커진다. 높은 곳에서 떨어질 이유
export const slamDamage = (h, s) => (5 * h + 0.5 * h * h) * s.slamD;
export const slamRadius = (h, s) => (2.4 + 0.25 * h) * s.slamR;
export const MIN_SLAM = 2.5;

// 습격: 판마다 순서가 섞인다. 저마다 통하는 답이 다르다
export const WAVES = {
  ring:  { name: '별똥이 포위', hint: '원이 좁혀 온다. 뛰어서 빠져나가거나 한가운데서 쿵', len: 27 },
  wall:  { name: '월석 병정 행진', hint: '벽이 밀고 온다. 두 번 점프로 넘기', len: 27 },
  crows: { name: '고장 난 위성', hint: '높은 곳이 위험하다. 땅에서 버티기', len: 25 },
  elite: { name: '운석 장군', hint: '붉은 고리는 뛰어넘고 머리를 찧기', len: 29 },
  flood: { name: '은하수 밀물', hint: '땅이 잠긴다! 발판으로 올라가서 계속 옮겨 다니기', len: 25 },
  meteor: { name: '유성우', hint: '붉은 원에서 벗어나기. 발판도 부서지고 적도 맞는다', len: 25 },
};
export const LEVELS = [
  { name: '마실', text: '느긋하게', spawn: 0.75, hp: 0.72, dmg: 0.55 },
  { name: '장날', text: '보통', spawn: 0.9, hp: 0.92, dmg: 0.85 },
  { name: '잔칫날', text: '정신없이', spawn: 1.15, hp: 1.1, dmg: 1.1 },
];
export const TOWERS = { spiral: '월석 탑', sway: '비행접시 탑', blink: '달빛 조각 탑', spring: '달버섯 탑', ice: '얼음 탑', lift: '승강기 탑', spin: '도는 탑' };
const CALM = 22, REST = 11;
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hyp = Math.hypot;

export class Sim {
  constructor(seed = Date.now(), diff = 1) {
    this.diff = LEVELS[diff]; this.level3 = diff === 2;
    this.st = { ouch: 0, slamMax: 0, head: 0, headMax: 0, vents: 0, fails: 0, revived: 0, full: 0, climbed: false }; // 칭호용 기록
    this.rnd = rng(seed);
    this.t = 0; this.kills = 0; this.best = 0; this.over = null; this.ev = [];
    this.s = { speed: 9, airJumps: 1, maxHp: 100, magnet: 4, atk: 1, rate: 1, slamD: 1, slamR: 1, after: 0, leech: 0, burst: 0, airAtk: 1, bean: 1, pierce: 0, pestle: 0, beam: 0, carrot: 0,
      jump: 1, regen: 0, xp: 1, guard: 1, hold: 1, boomer: 0, mine: 0, gust: 0, gustX: 1, frost: 0, drone: 0, droneX: 1, thorn: 0, bounce: 0, starfall: 0, hole: 0, revive: 0, charge: 0, pestleX: 1 };
    this.mines = []; this.moons = []; this.holes = []; this.pairs = [];
    this.p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, on: true, plat: null, hp: 100, inv: 0, peak: 0, air: 0, coyote: 0, buf: 0, dive: false, face: 0 };
    this.owned = {}; this.level = 1; this.xp = 0; this.need = 12;
    this.en = []; this.gems = []; this.beans = []; this.carrots = []; this.rings = []; this.later = [];
    this.plats = []; this.tower = null; this.offer = null; this.boss = null;
    this.cd = { bean: 0, beam: 1, carrot: 1, boomer: 0.5, drone: 0.5, hole: 2, mine: 0 }; this.spin = 0; this.spawnAcc = 0; this.crowAt = 45; this.flood = null; this.meteors = []; this.vents = []; this.towers = 0; this.eclipse = 0.66; this.dark = 0; this.chain = null; this.rest = 0; this.fires = []; this.mid = null; this.nid = 1;
    this.makePlats();
    // 습격 5번의 순서를 섞는다. 첫 습격은 땅에서 배우는 것 중에서
    const mix = () => { const w = Object.keys(WAVES); for (let i = w.length - 1; i > 0; i--) { const j = this.rnd() * (i + 1) | 0; [w[i], w[j]] = [w[j], w[i]]; } return w; };
    const w = mix(), w2 = mix();
    if (w[0] === 'flood' || w[0] === 'elite' || w[0] === 'crows') { const j = w.findIndex(q => q === 'ring' || q === 'wall'); [w[0], w[j]] = [w[j], w[0]]; }
    // 전반 여섯 번 → 절구 대왕 → 후반 여섯 번(뒤로 갈수록 두 가지가 겹친다) → 불개
    this.plan = []; let at = CALM; const put = (k, a, n) => { this.plan.push({ k, at: a, end: a + WAVES[k].len, n, beat: 0 }); return a + WAVES[k].len; };
    w.forEach((k, i) => { at = put(k, at, i * 0.7) + REST; });
    at = MID_AT + 28; w2.forEach((k, i) => { const a = at; at = put(k, a, 3 + i * 0.6) + REST - 4; if (i > 2) put(w2[i - 3], a + 4, 1.5); });
    this.wave = null;
  }
  makePlats() {
    const spots = [];
    for (let k = 0; k < 400 && spots.length < 9; k++) {
      const a = this.rnd() * 6.283, d = 13 + this.rnd() * 32, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (spots.every(q => hyp(q[0] - x, q[1] - z) > 16)) spots.push([x, z]);
    }
    // 가스 분출구: 6초마다 솟아 토끼를 9m 띄운다
    for (let k = 0; k < 300 && this.vents.length < 6; k++) {
      const a = this.rnd() * 6.283, d = 9 + this.rnd() * 36, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (spots.every(q => hyp(q[0] - x, q[1] - z) > 8.5) && this.vents.every(v => hyp(v.x - x, v.z - z) > 14)) this.vents.push({ x, z, ph: this.rnd() * 6, k: 1, n: -1 });
    }
    for (const [cx, cz] of spots) {
      const a0 = this.rnd() * 6.283, n = 3 + (this.rnd() * 3 | 0);
      for (let i = 0; i < n; i++) {
        const a = a0 + i * 1.25;
        this.plats.push(this.plat(cx + Math.cos(a) * 4.4, 2.2 + i * 2.3, cz + Math.sin(a) * 4.4, 1.9 - i * 0.08));
      }
    }
  }
  plat(x, y, z, r, o = {}) { return { id: this.nid++, x, y, z, r, bx: x, bz: z, stand: 0, gone: 0, hold: 2.6, back: 5, ...o }; }

  // 레벨업 = 탑이 솟는다. 제단은 단계마다 하나
  begin() { this.chain = { cards: this.offer, stage: 0, wait: 0 }; this.offer = null; this.raiseTower(); }
  raiseTower() {
    const p = this.p, stage = this.chain.stage, G = STAGE[stage], d = hyp(p.x, p.z) || 1;
    let ux = -p.x / d, uz = -p.z / d;
    if (d < 1.5) { ux = 1; uz = 0; }
    const cx = p.x + ux * 12, cz = p.z + uz * 12, a0 = Math.atan2(p.z - cz, p.x - cx), turn = this.rnd() < 0.5 ? 1 : -1;
    const T = { x: cx, z: cz, stage, left: G.time, time: G.time, touched: false, plats: [], altars: [], steps: [], base: 0 };
    const add = (a, rad, y, r, o) => { const q = this.plat(cx + Math.cos(a) * rad, y, cz + Math.sin(a) * rad, r, { tower: true, back: 2.5, hold: 3, ...o }); T.plats.push(q); this.plats.push(q); return q; };
    // 첫 탑은 늘 월석 탑. 그 뒤로는 같은 탑이 연달아 나오지 않는다
    const kinds = Object.keys(TOWERS).filter(k => k !== this.lastTower && !(k === 'spring' && !stage)); const kind = T.kind = this.towers++ ? kinds[this.rnd() * kinds.length | 0] : 'spiral'; this.lastTower = kind;
    T.spin = kind === 'spin' ? 0.2 * turn : 0;
    const tight = Math.min(0.25, this.towers * 0.01), S = kind === 'spring';
    let ys = S ? [2.1, 4.2, 6.3, 8.4, 13.1, 15.2, 17.3, 22] : Array.from({ length: 10 }, (_, i) => 2.1 * (i + 1)); ys = ys.slice(0, ys.findIndex(y => y > G.top - 0.1) + 1);
    ys.forEach((y, k) => {
      const i = k + 1, a = a0 + turn * k * 0.86, o = {};
      if (S && (i === 4 || i === 7)) o.spring = true;
      if (kind === 'blink' && i > 1) o.blink = i % 2 ? 1 : 2;
      if (kind === 'sway' && i > 1) { o.sway = 2.3; o.sa = a + 1.57; o.sp = i * 1.1; }
      if (kind === 'ice') o.ice = true;
      if (kind === 'lift' && i > 1) { o.lift = 1; o.sp = i * 1.7; }
      if (kind === 'spiral' && i > 3 && i % 2 === 0) { o.sway = i > 7 ? 1.5 : 1; o.sa = a + 1.57; o.sp = this.rnd() * 6; }
      T.steps.push(add(a, 6.6, y, (y > 14 ? 1.6 : y > 7 ? 1.8 : 2.05) - tight + (o.sway > 2 || o.spring || o.ice ? 0.3 : 0), o));
    });
    const q = add(0, 0, ys[ys.length - 1] + 1.6, 2.3, { hold: 1e9, altar: stage + 1 });
    T.altars.push({ q, tier: stage, x: q.x, y: q.y, z: q.z, after: ys.length, card: this.chain.cards[stage] });
    for (const o of this.plats) if (!o.tower && !o.raft && hyp(o.x - cx, o.z - cz) < 11) o.gone = G.time + 1;
    this.tower = T; this.ev.push({ t: 'tower', x: cx, z: cz, kind, stage });
  }
  dropTower() {
    for (const o of this.plats) if (!o.tower && o.gone > 3) o.gone = 1.5;
    this.plats = this.plats.filter(o => !o.tower); this.tower = null;
    if (this.p.plat && this.p.plat.tower) { this.p.plat = null; this.p.on = false; this.p.peak = this.p.y; }
  }
  // 탑 흐름: 먹으면 발판이 사라지고, 쿵 하면 다음 탑. 못 먹으면 암흑
  towerStep(dt) {
    const p = this.p, T = this.tower, c = this.chain; this.dark = Math.max(0, this.dark - dt); this.rest -= dt;
    if (T) {
      T.left -= dt; if (p.plat && p.plat.tower) T.touched = this.st.climbed = true;
      const a = T.altars[0];
      if (hyp(a.x - p.x, a.z - p.z) < 1.7 && p.y > a.y - 0.6 && p.y < a.y + 2.4) {
        this.take(a.card, false); this.dropTower(); p.inv = Math.max(p.inv, 1);
        if (++c.stage < 3) { c.wait = 0.35; c.age = 0; } else { this.chain = null; this.rest = GAP; this.st.full++; this.ev.push({ t: 'full' }); }
      } else if (T.left <= 0 || (T.stage && !T.touched && T.left < T.time - 10)) {
        // 하나도 못 먹었을 때만 암흑. 은이라도 먹었으면 벌은 없다(은만으로는 불개를 못 이기니 멈추는 것 자체가 손해)
        const bad = !T.stage; this.dropTower(); this.chain = null; this.rest = GAP;
        if (bad) { this.st.fails++; this.dark = STAGE[T.stage].dark; this.ev.push({ t: 'fail', stage: T.stage }); } else this.ev.push({ t: 'skip' });
      }
    } else if (c) {
      c.age += dt; if (p.on) c.wait -= dt; if (c.wait <= 0 || c.age > 5) this.raiseTower();
    } else if (this.xp >= this.need && this.rest <= 0 && !this.over) {
      this.xp -= this.need; this.level++; this.need = NEED[Math.min(this.level - 2, NEED.length - 1)];
      this.offer = rollOffer(this.owned, this.rnd); this.ev.push({ t: 'offer' });
    }
  }
  take(card, auto) {
    this.owned[card.id] = (this.owned[card.id] || 0) + 1;
    card.on(this.s, this.p);
    if (!auto) this.p.hp = Math.min(this.s.maxHp, this.p.hp + ALTAR_HEAL[card.tier]);
    this.ev.push({ t: 'card', card, auto });
    for (const q of PAIRS) if (!this.pairs.includes(q) && this.owned[q.a] && this.owned[q.b]) { q.on(this.s); this.pairs.push(q); this.ev.push({ t: 'pair', pair: q }); }
  }

  nextStep() {
    const T = this.tower, p = this.p; if (!T) return null;
    if (p.on) T.base = p.y; return T.steps.find(q => q.y > (T.base || 0) + 1.05) || T.altars[0];
  }
  surfaceBelow(x, z, y) {
    let best = 0, pl = null;
    for (const o of this.plats) if (!o.gone && !o.off && o.y <= y + 0.05 && o.y > best && hyp(o.x - x, o.z - z) < o.r + 0.3) { best = o.y; pl = o; }
    return { y: best, plat: pl };
  }

  step(dt, inp) {
    if (this.over || this.offer) return;
    this.t += dt;
    this.movePlats(dt); this.hazards(dt); this.movePlayer(dt, inp); this.spawn(dt); this.moveEnemies(dt); this.weapons(dt); this.projectiles(dt); this.gemsStep(dt);
    for (const l of this.later) l.t -= dt;
    const due = this.later.filter(l => l.t <= 0); this.later = this.later.filter(l => l.t > 0);
    for (const l of due) l.f();
    this.en = this.en.filter(e => !e.dead);
    this.towerStep(dt);
  }

  hazards(dt) {
    const p = this.p;
    for (const f of this.fires) { f.t -= dt; if (p.y < 0.8 && hyp(p.x - f.x, p.z - f.z) < 1.5) this.hitPlayer(9, f.x, f.z); }
    this.fires = this.fires.filter(f => f.t > 0);
    if (this.tower) for (const a of this.tower.altars) { a.x = a.q.x; a.y = a.q.y; a.z = a.q.z; }
    for (const v of this.vents) {
      const c = this.t + v.ph; v.k = c % 6; v.up = v.k < 0.6; v.soon = v.k > 4.7;
      if (!v.up || (this.flood && this.flood.up)) continue;
      if (v.n !== Math.floor(c / 6)) { v.n = Math.floor(c / 6); this.ev.push({ t: 'vent', x: v.x, z: v.z }); for (const e of this.en) if (e.y < 2 && hyp(e.x - v.x, e.z - v.z) < 2.2 + TYPES[e.type].r) this.hurt(e, 40 + this.t * 0.4, 'vent'); }
      if (p.y < 2.5 && p.vy < 8 && hyp(p.x - v.x, p.z - v.z) < 2.1) { this.launch(18); this.st.vents++; this.ev.push({ t: 'spring', x: p.x, y: p.y, z: p.z }); }
    }
    for (const m of this.meteors) {
      m.t -= dt; if (m.t > 0) continue;
      this.ev.push({ t: 'meteor', x: m.x, z: m.z });
      if (m.mine) { for (const e of this.en) if (hyp(e.x - m.x, e.z - m.z) < 2.9 + TYPES[e.type].r) this.hurt(e, 150 * this.s.atk, 'vent'); continue; }
      if (p.y < 12 && hyp(p.x - m.x, p.z - m.z) < 2.7) this.hitPlayer(15, m.x, m.z);
      for (const e of this.en) if (hyp(e.x - m.x, e.z - m.z) < 2.9 + TYPES[e.type].r) this.hurt(e, 60 + this.t * 0.4, 'vent');
      for (const o of this.plats) if (!o.tower && !o.gone && hyp(o.x - m.x, o.z - m.z) < 2.4) { o.gone = 4; if (p.plat === o) { p.plat = null; p.on = false; p.peak = p.y; } this.ev.push({ t: 'crumble', x: o.x, y: o.y, z: o.z }); }
    }
    this.meteors = this.meteors.filter(m => m.t > 0);
  }
  // 튕겨 오르기: 점프 키를 안 누르고 있어도 끝까지 올라간다
  launch(v) { const p = this.p; p.vy = v; p.on = false; p.plat = null; p.air = 0; p.dive = false; p.peak = p.y; p.boost = true; }

  movePlats(dt) {
    const p = this.p;
    this.plats = this.plats.filter(o => !(o.raft && !this.flood));
    if (p.plat && !this.plats.includes(p.plat)) { p.plat = null; p.on = false; p.peak = p.y; }
    for (const o of this.plats) {
      if (o.blink) { // 두 무리가 번갈아 나타난다. 3.8초 가운데 2.65초
        const k = (this.t + (o.blink - 1) * 1.9) % 3.8; o.off = k > 2.65; o.soon = k > 2 && !o.off;
        if (o.off && p.plat === o) { p.plat = null; p.on = false; p.coyote = 0.12; p.peak = p.y; }
      }
      if (o.sway) {
        const k = Math.sin(this.t * 1.1 + o.sp) * o.sway, nx = o.bx + Math.cos(o.sa) * k, nz = o.bz + Math.sin(o.sa) * k;
        if (p.plat === o) { p.x += nx - o.x; p.z += nz - o.z; }
        o.x = nx; o.z = nz;
      }
      if (o.lift) { o.y0 ??= o.y; o.y = o.y0 + Math.sin(this.t * 1.3 + o.sp) * o.lift; if (p.plat === o) { p.y = o.y; p.peak = p.y; } }
      if (this.tower && this.tower.spin && o.tower) { // 탑 전체가 돈다
        const T = this.tower, c = Math.cos(T.spin * dt), s = Math.sin(T.spin * dt), dx = o.x - T.x, dz = o.z - T.z, nx = T.x + dx * c - dz * s, nz = T.z + dx * s + dz * c;
        if (p.plat === o) { p.x += nx - o.x; p.z += nz - o.z; } o.x = nx; o.z = nz;
      }
      if (o.gone) { o.gone = Math.max(0, o.gone - dt); if (!o.gone) o.stand = 0; continue; }
      if (p.plat === o) { o.stand += dt; if (o.stand > o.hold * this.s.hold) { o.gone = o.back; p.plat = null; p.on = false; p.coyote = 0.12; this.ev.push({ t: 'crumble', x: o.x, y: o.y, z: o.z }); } }
      else o.stand = Math.max(0, o.stand - dt * 0.7);
    }
  }

  movePlayer(dt, inp) {
    const p = this.p, s = this.s;
    p.inv = Math.max(0, p.inv - dt); p.coyote -= dt; p.buf -= dt;
    if (inp.jump) p.buf = 0.13;
    const m = hyp(inp.mx, inp.mz), k = (m > 1 ? 1 / m : 1) * (this.flood && this.flood.up && p.on && !p.plat ? 0.6 : 1), tx = inp.mx * k * s.speed, tz = inp.mz * k * s.speed;
    p.airT = p.on ? 0 : (p.airT || 0) + dt; p.hp = Math.min(s.maxHp, p.hp + s.regen * dt);
    const acc = (p.on ? (p.plat && p.plat.ice ? 15 : 80) : p.dive ? 30 : 48) * dt, dx = tx - p.vx, dz = tz - p.vz, dl = hyp(dx, dz);
    if (dl <= acc) { p.vx = tx; p.vz = tz; } else { p.vx += dx / dl * acc; p.vz += dz / dl * acc; }
    if (m > 0.1) p.face = Math.atan2(inp.mx, inp.mz);
    if (p.buf > 0) {
      if (p.on || p.coyote > 0) { p.boost = false; p.vy = JUMP_V * s.jump; this.dropMine(); p.on = false; p.plat = null; p.coyote = 0; p.buf = 0; p.peak = p.y; this.ev.push({ t: 'jump', x: p.x, y: p.y, z: p.z }); }
      else if (p.air < s.airJumps && !p.dive) { p.boost = false; p.vy = AIR_V * s.jump; this.gust(); p.air++; p.buf = 0; this.ev.push({ t: 'jump2', x: p.x, y: p.y, z: p.z }); }
    }
    if (inp.slam && !p.on && !p.dive) { p.dive = true; p.vy = Math.min(p.vy, -30); this.ev.push({ t: 'dive' }); }
    if (!p.on) {
      p.vy -= GRAV * dt * (p.vy > 0 && !inp.held && !p.boost ? 1.9 : 1);
      if (p.vy <= 0) p.boost = false;
      p.vy = Math.max(p.vy, -42);
    }
    const y0 = p.y;
    p.x += p.vx * dt; p.z += p.vz * dt;
    const d = hyp(p.x, p.z); if (d > ARENA) { p.x *= ARENA / d; p.z *= ARENA / d; }
    if (p.on) {
      if (p.plat && hyp(p.plat.x - p.x, p.plat.z - p.z) > p.plat.r + 0.3) { p.on = false; p.plat = null; p.coyote = 0.12; p.vy = 0; p.peak = p.y; }
    } else {
      p.y += p.vy * dt; p.peak = Math.max(p.peak, p.y);
      if (p.vy <= 0) {
        // 큰 적은 머리를 밟고 튕긴다
        for (const e of this.en) if ((KING[e.type] || e.type === 'injeol') && !e.dead) {
          const T = TYPES[e.type];
          if (y0 >= T.h - 0.1 && p.y < T.h && hyp(e.x - p.x, e.z - p.z) < T.r + 0.5) {
            const h = p.peak - T.h; p.y = T.h;
            if (h > 0.8) this.slam(Math.max(h, MIN_SLAM), T.h, e);
            this.launch(11.7); this.st.headMax = Math.max(this.st.headMax, ++this.st.head); p.inv = Math.max(p.inv, 0.5); return;
          }
        }
        const f = this.surfaceBelow(p.x, p.z, y0);
        if (p.y <= f.y && f.plat && f.plat.spring) { p.y = f.y; this.launch(15); this.ev.push({ t: 'spring', x: p.x, y: p.y, z: p.z }); return; }
        if (p.y <= f.y) {
          const h = p.peak - f.y; p.y = f.y; p.vy = 0; p.on = true; p.plat = f.plat; this.st.head = 0; p.air = 0;
          if (h >= MIN_SLAM || (p.dive && h > 1)) { this.slam(h, f.y); if (this.s.bounce && h >= 5 && !(f.plat && f.plat.tower)) { this.launch(Math.sqrt(2 * GRAV * h * this.s.bounce)); return; } } else this.ev.push({ t: 'land', x: p.x, y: p.y, z: p.z });
          p.dive = false; p.peak = p.y;
        }
      }
    }
  }

  slam(h, y, head) {
    const p = this.p, s = this.s, r = slamRadius(h, s), d = this.slamNow(h), x = p.x, z = p.z;
    p.inv = Math.max(p.inv, 0.45); this.best = Math.max(this.best, h);
    this.ev.push({ t: 'slam', x, y, z, r, h, head: !!head });
    const blast = (mul, main) => {
      let n = 0;
      for (const e of this.en) {
        if (e.dead || Math.abs(e.y - (head ? 0 : y)) > 3.2) continue;
        const dd = hyp(e.x - x, e.z - z), T = TYPES[e.type];
        if (dd > r + T.r) continue;
        const head2 = e === head ? 1.5 : 1;
        this.hurt(e, d * mul * head2, 'slam');
        if (s.frost && main) e.slow = s.frost; if (e.dead) n++; else if (!KING[e.type]) { const kb = (e.type === 'injeol' ? 4 : 13) * mul; e.kx = (e.x - x) / (dd || 1) * kb; e.kz = (e.z - z) / (dd || 1) * kb; }
      }
      if (main) this.st.slamMax = Math.max(this.st.slamMax, n);
      if (n && s.leech) p.hp = Math.min(s.maxHp, p.hp + n * s.leech);
      if (main) for (const g of this.gems) if (hyp(g.x - x, g.z - z) < r * 1.6 + 1) g.pull = true;
    };
    blast(1, true);
    if (s.after) this.later.push({ t: 0.4, f: () => { this.ev.push({ t: 'after', x, y, z, r }); blast(s.after, false); } });
    if (s.burst && h >= 5) for (let i = 0; i < s.burst; i++) this.fireCarrot(i / s.burst * 6.283);
    if (s.starfall && h >= 8) { const near = this.en.filter(e => !e.dead && hyp(e.x - x, e.z - z) < 22); for (let i = 0; i < s.starfall && near.length; i++) { const e = near.splice(this.rnd() * near.length | 0, 1)[0]; this.meteors.push({ x: e.x, z: e.z, t: 0.35 + i * 0.12, mine: true }); } }
    p.airT = 0;
  }
  slamNow(h) { return slamDamage(h, this.s) * (1 + Math.min(1.75, (this.p.airT || 0) * 0.35) * this.s.charge); }
  dropMine() { const p = this.p, s = this.s; if (!s.mine || this.cd.mine > 0) return; this.cd.mine = 0.5; if (this.mines.length > 14) this.mines.shift(); this.mines.push({ x: p.x, y: p.y, z: p.z, t: 12 }); }
  gust() {
    const p = this.p, s = this.s; if (!s.gust) return; const r = 4.5 * s.gustX;
    this.ev.push({ t: 'gust', x: p.x, y: Math.max(0, p.y - 2), z: p.z, r });
    for (const e of this.en) { const d = hyp(e.x - p.x, e.z - p.z); if (e.y <= p.y + 1 && p.y - e.y < 7 && d < r + TYPES[e.type].r) { this.hurt(e, 100 * s.gust * s.gustX * s.atk, 'vent'); if (!KING[e.type] && e.type !== 'injeol') { e.kx = (e.x - p.x) / (d || 1) * 12; e.kz = (e.z - p.z) / (d || 1) * 12; } } }
  }

  hurt(e, d, src) {
    if (e.dead) return;
    if (KING[e.type] && src !== 'slam') d *= 0.35;
    if (e.slow > 0) d *= 1.3;
    e.hp -= d; e.flash = 0.1;
    this.ev.push({ t: 'hit', x: e.x, y: e.y + TYPES[e.type].h, z: e.z, d, src });
    if (e.hp <= 0) {
      e.dead = true; this.kills++;
      this.ev.push({ t: 'die', x: e.x, y: e.y, z: e.z, type: e.type, src });
      if (e.type === 'final') { this.over = 'win'; return; }
      if (e.type === 'boss') { this.ev.push({ t: 'midwin' }); for (let i = 0; i < 3; i++) this.gems.push({ x: e.x + i - 1, y: 1, z: e.z, v: 0, heal: 20, pull: true }); }
      if (e.type === 'injeol' || this.rnd() < 0.03) this.gems.push({ x: e.x, y: e.y + 0.7, z: e.z, v: 0, heal: 20, pull: false });
      const xp = TYPES[e.type].xp, n = xp >= 60 ? 16 : xp >= 20 ? 8 : 1;
      for (let i = 0; i < n; i++) {
        if (this.gems.length > 350) { this.gems[this.rnd() * 350 | 0].v += xp / n; continue; }
        const a = this.rnd() * 6.283, q = n > 1 ? 2.5 : 0.3;
        this.gems.push({ x: e.x + Math.cos(a) * q, y: e.y + 0.6, z: e.z + Math.sin(a) * q, v: xp / n, pull: false });
      }
    }
  }
  hitPlayer(d, x, z) {
    const p = this.p; if (p.inv > 0 || this.over) return;
    d *= this.diff.dmg * this.s.guard; p.hp -= d; this.st.ouch++;
    if (this.s.thorn) { this.ev.push({ t: 'gust', x: p.x, y: p.y, z: p.z, r: 5 }); for (const e of this.en) if (hyp(e.x - p.x, e.z - p.z) < 5 + TYPES[e.type].r && Math.abs(e.y - p.y) < 4) this.hurt(e, this.s.thorn * this.s.atk, 'vent'); } p.inv = 0.7; this.ev.push({ t: 'ouch', x: p.x, y: p.y, z: p.z, d });
    const l = hyp(p.x - x, p.z - z) || 1; p.vx += (p.x - x) / l * 7; p.vz += (p.z - z) / l * 7;
    if (p.hp <= 0 && this.s.revive > 0) {
      this.s.revive--; this.st.revived++; p.hp = this.s.maxHp; this.launch(15); p.inv = 2.5; this.ev.push({ t: 'revive', x: p.x, y: p.y, z: p.z, r: 10, h: 12 });
      for (const e of this.en) { const q = hyp(e.x - p.x, e.z - p.z); if (q < 10) { this.hurt(e, 250, 'slam'); if (!KING[e.type]) { e.kx = (e.x - p.x) / (q || 1) * 20; e.kz = (e.z - p.z) / (q || 1) * 20; } } }
      return;
    }
    if (p.hp <= 0) { p.hp = 0; this.over = 'lose'; }
  }

  add(type, x, z) {
    const T = TYPES[type], m = (KING[type] ? 1 : 1 + this.t / 60 * 0.36) * this.diff.hp;
    const e = { id: this.nid++, type, x, y: T.fly ? 6 : 0, z, hp: T.hp * m, max: T.hp * m, kx: 0, kz: 0, flash: 0, ph: this.rnd() * 6, born: 0, act: 3, mode: '', orb: 0 };
    this.en.push(e); return e;
  }
  spawn(dt) {
    const p = this.p, t = this.t;
    const come = type => { const a = Math.atan2(-p.z, -p.x), e = this.add(type, Math.cos(a) * 18, Math.sin(a) * 18); e.since = t; return e; };
    if (!this.mid && t >= MID_AT) { this.mid = come('boss'); this.ev.push({ t: 'mid' }); }
    if (!this.boss && t >= BOSS_AT) { this.boss = come('final'); this.ev.push({ t: 'boss' }); }
    const at = type => {
      for (let k = 0; k < 12; k++) { const a = this.rnd() * 6.283, d = 19 + this.rnd() * 9, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (hyp(x, z) < ARENA) return this.add(type, x, z); }
    };
    this.spawnAcc += dt * this.diff.spawn * (this.boss ? 2 : (0.9 + Math.min(t, 240) * 0.0135 + Math.max(0, t - 240) * 0.007) * (this.wave ? (this.wave.k === 'crows' ? 0.9 : 0.75) : t < CALM ? 1 : 0.45));
    while (this.spawnAcc > 1) {
      this.spawnAcc--; if (this.en.length >= 240) continue;
      const q = this.rnd(); at(t > 90 && q < 0.16 ? 'garae' : t > 30 && q < 0.45 ? 'song' : 'kkul');
    }
    // 습격이 아닐 때도 까마귀 한두 마리는 탑에 붙는다
    if (t > this.crowAt) { at('crow'); if (t > 240) at('crow'); this.crowAt = t + 16; }
    this.waves(dt, at); this.floodStep(dt);
  }

  waves(dt, at) {
    const t = this.t, b = this.boss;
    if (b) {
      this.wave = null; this.active = [];
      if (b.hp / b.max < this.eclipse) { this.eclipse -= 0.33; this.dark = Math.max(this.dark, 9); this.ev.push({ t: 'eclipse' }); for (let i = 0; i < 3; i++) at('crow'); }
      if (!this.raged && t > b.since + RAGE) { this.raged = true; this.ev.push({ t: 'rage' }); }
      if (this.raged) this.dark = Math.max(this.dark, 0.5);
      return;
    }
    const m = this.mid; if (m && !m.dead && !this.midFlood && !this.flood && m.hp < m.max / 2) { this.midFlood = true; this.startFlood(10); }
    if (this.wave && t > this.wave.end) this.ev.push({ t: 'calm' });
    this.active = this.plan.filter(q => t >= q.at && t <= q.end); this.wave = this.active[0] || null;
    for (const w of this.active) this.waveStep(w, dt, at);
  }
  waveStep(w, dt, at) {
    const t = this.t, p = this.p;
    if (!w.on) { w.on = true; w.beat = w.k === 'flood' ? 0 : 1.6; this.ev.push({ t: 'wave', k: w.k }); }
    w.beat -= dt; if (w.beat > 0 || w.end - t < 5) return;
    const n = w.n, sp = this.diff.spawn;
    if (w.k === 'ring') {
      const c = Math.round((15 + n * 3) * sp), a0 = this.rnd() * 6;
      for (let i = 0; i < c; i++) { const a = a0 + i / c * 6.283, x = p.x + Math.cos(a) * 15, z = p.z + Math.sin(a) * 15; if (hyp(x, z) < ARENA) this.add('song', x, z).hold = 0.9; }
      w.beat = 10;
    } else if (w.k === 'wall') {
      // 한 줄로 곧장 가로지른다. 두 번째 줄은 옆에서
      const a = (w.a = (w.a ?? this.rnd() * 6.283) + 1.9), dx = -Math.cos(a), dz = -Math.sin(a), c = Math.round((9 + n * 1.5) * sp);
      for (let i = 0; i < c; i++) { const o = (i - (c - 1) / 2) * 1.75, x = p.x - dx * 21 - dz * o, z = p.z - dz * 21 + dx * o; if (hyp(x, z) < ARENA) { const e = this.add('garae', x, z); e.march = 6; e.cx = dx; e.cz = dz; } }
      w.beat = 7.5;
    } else if (w.k === 'crows') { const c = Math.round((1.6 + n) * sp); for (let i = 0; i < c; i++) at('crow'); w.beat = 5.5; }
    else if (w.k === 'elite') { const c = n >= 3 ? 2 : 1; for (let i = 0; i < c; i++) at('injeol'); w.beat = 99; }
    else if (w.k === 'meteor') {
      const near = this.rnd() < 0.45, a = this.rnd() * 6.283, d = near ? this.rnd() * 1.5 : 3 + this.rnd() * 13;
      this.meteors.push({ x: p.x + (near ? p.vx * 0.9 : 0) + Math.cos(a) * d, z: p.z + (near ? p.vz * 0.9 : 0) + Math.sin(a) * d, t: 1.4 });
      w.beat = 0.42 / sp;
    } else { this.startFlood(w.end - t - 4); w.beat = 99; }
  }
  // 은하수: 4초 예고 뒤 땅이 잠긴다. 가까이에 뗏목 발판이 뜬다
  startFlood(len) {
    this.flood = { warn: 4, left: len, up: false };
    const p = this.p, a0 = this.rnd() * 6.283;
    for (let i = 0; i < 6; i++) {
      const a = a0 + i * 1.047, d = 6.2, q = Math.min(1, (ARENA - 9) / (hyp(p.x, p.z) || 1)), x = p.x * q + Math.cos(a) * d, z = p.z * q + Math.sin(a) * d;
      this.plats.push(this.plat(x, 2.2 + (i % 2) * 1.5, z, 1.9, { raft: true, hold: 2.4, back: 4 }));
    }
    this.ev.push({ t: 'floodwarn' });
  }
  floodStep(dt) {
    const f = this.flood, p = this.p; if (!f) return;
    if (!f.up) { f.warn -= dt; if (f.warn <= 0) { f.up = true; this.ev.push({ t: 'flood' }); } return; }
    f.left -= dt; if (f.left <= 0) { this.flood = null; return; }
    if (p.y < 0.7) this.hitPlayer(9, p.x + 0.01, p.z);
  }

  moveEnemies(dt) {
    const p = this.p, grid = new Map(), key = (x, z) => (Math.floor(x / 2) + 100) * 1000 + Math.floor(z / 2) + 100;
    for (const e of this.en) if (!TYPES[e.type].fly) { const k = key(e.x, e.z); let g = grid.get(k); if (!g) grid.set(k, g = []); g.push(e); }
    for (const e of this.en) {
      const T = TYPES[e.type]; e.born += dt; e.flash = Math.max(0, e.flash - dt); e.orb -= dt;
      let dx = p.x - e.x, dz = p.z - e.z; const d = hyp(dx, dz) || 1; dx /= d; dz /= d;
      let sp = T.speed;
      if (T.fly) {
        // 까마귀: 높이 있는 토끼를 더 빠르게 노린다
        const ty = p.y > 3 ? p.y + 0.4 : 4.6 + Math.sin(this.t * 2 + e.ph) * 0.6, high = p.y > 3;
        if (!high && d < 5) sp = 1; if (high) sp *= 1.05;
        e.act -= dt;
        if (!high && e.act < 0 && d < 9) { e.y += (p.y + 0.4 - e.y) * dt * 5; sp = 9; if (e.act < -1.3) e.act = 3.5; }
        else e.y += (ty - e.y) * Math.min(1, dt * 1.6);
        e.x += (dx * sp + Math.cos(e.ph + this.t) * 1.2 + e.kx) * dt; e.z += (dz * sp + Math.sin(e.ph + this.t) * 1.2 + e.kz) * dt;
      } else {
        if (KING[e.type] || e.type === 'injeol') sp = this.bigStep(e, dt, d, dx, dz, sp);
        if (d < 0.6) sp = 0;
        if (e.slow > 0) { e.slow -= dt; if (!KING[e.type]) sp *= 0.5; }
        if (e.hold > 0) { e.hold -= dt; sp = 0; }
        if (e.march > 0) { e.march -= dt; sp = e.slow > 0 ? 3.1 : 6.2; }
        if (this.flood && this.flood.up) sp *= 0.45;
        if (!KING[e.type]) for (const h of this.holes) { const q = hyp(h.x - e.x, h.z - e.z); if (q < 9 && q > 0.4) { const k = (e.type === 'injeol' ? 4 : 13) * (1 - q / 12); e.x += (h.x - e.x) / q * k * dt; e.z += (h.z - e.z) / q * k * dt; } }
        const go = e.mode === 'charge' || e.march > 0, mx = go ? e.cx : dx, mz = go ? e.cz : dz;
        let sx = 0, sz = 0;
        const gx = Math.floor(e.x / 2), gz = Math.floor(e.z / 2);
        if (!KING[e.type]) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
          const g = grid.get((gx + i + 100) * 1000 + gz + j + 100); if (!g) continue;
          for (const o of g) if (o !== e) { const ax = e.x - o.x, az = e.z - o.z, q = hyp(ax, az), w = T.r + TYPES[o.type].r; if (q < w && q > 0.001) { sx += ax / q * (w - q); sz += az / q * (w - q); } }
        }
        e.x += (mx * sp + sx * 7 + e.kx) * dt; e.z += (mz * sp + sz * 7 + e.kz) * dt;
        const r = hyp(e.x, e.z); if (r > ARENA) { e.x *= ARENA / r; e.z *= ARENA / r; }
      }
      const dec = Math.exp(-6 * dt); e.kx *= dec; e.kz *= dec;
      if (e.born > 0.5 && d < T.r + 0.45 && p.y < e.y + T.h - 0.15 && p.y > e.y - 1.3) this.hitPlayer(T.dmg * (KING[e.type] ? 1 : 1 + this.t / 600), e.x, e.z);
    }
    for (const r of this.rings) {
      const r0 = r.r; r.r += dt * 13;
      const d = hyp(p.x - r.x, p.z - r.z); if (p.y < 0.7 && d < r.r + 0.4 && d > r0 - 0.4) this.hitPlayer(r.dmg, r.x, r.z);
    }
    this.rings = this.rings.filter(r => r.r < r.max);
  }
  // 불개: 발 구르기, 덮치기(지나간 자리에 불길), 울부짖기(유성 비)
  houndStep(e, dt, dx, dz, sp) {
    const mad = this.raged, half = e.hp < e.max / 2, fast = mad ? 0.55 : half ? 0.75 : 1; e.act -= dt;
    if (!e.mode && e.act < 0) { const q = this.rnd(); e.mode = q < 0.42 ? 'aim' : q < 0.74 ? 'wind' : 'howl'; e.act = 0.85; this.ev.push({ t: e.mode === 'howl' ? 'howl' : 'warn', x: e.x, z: e.z }); }
    else if (e.mode === 'wind' && e.act < 0) {
      const ring = () => { if (!e.dead) { this.rings.push({ x: e.x, z: e.z, r: 1, max: 32, dmg: 16 }); this.ev.push({ t: 'stomp', x: e.x, z: e.z }); } };
      ring(); this.later.push({ t: 0.75, f: ring }); if (half) this.later.push({ t: 1.5, f: ring }); e.mode = ''; e.act = 2.8 * fast;
    } else if (e.mode === 'aim') { e.cx = dx; e.cz = dz; if (e.act < 0) { e.mode = 'charge'; e.act = 1.1; e.trail = 0; e.again = half ? 1 : 0; } }
    else if (e.mode === 'charge') {
      e.trail -= dt; if (e.trail < 0) { e.trail = 0.09; this.fires.push({ x: e.x, z: e.z, t: 5 }); }
      if (e.act < 0) { if (e.again-- > 0) { e.cx = dx; e.cz = dz; e.act = 1; } else { e.mode = ''; e.act = 2.4 * fast; } } return 21;
    } else if (e.mode === 'howl' && e.act < 0) {
      const p = this.p; for (let i = 0; i < (half ? 9 : 6); i++) { const a = this.rnd() * 6.283, d = i ? 2 + this.rnd() * 10 : 0; this.meteors.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, t: 1.2 + i * 0.16 }); }
      e.mode = ''; e.act = 2.6 * fast;
    }
    return e.mode ? 0 : sp;
  }
  // 큰 적: 발 구르기(고리 충격파, 뛰어넘기)와 돌진(대장만)
  bigStep(e, dt, d, dx, dz, sp) {
    if (e.type === 'final') return this.houndStep(e, dt, dx, dz, sp);
    const boss = KING[e.type], angry = boss && e.hp < e.max / 2;
    e.act -= dt;
    if (!e.mode && e.act < 0) { e.mode = boss && this.rnd() < 0.4 ? 'aim' : 'wind'; e.act = 0.9; this.ev.push({ t: 'warn', x: e.x, z: e.z }); }
    else if (e.mode === 'wind' && e.act < 0) {
      const ring = () => { if (!e.dead) { this.rings.push({ x: e.x, z: e.z, r: 1, max: boss ? 30 : 14, dmg: boss ? 15 : 13 }); this.ev.push({ t: 'stomp', x: e.x, z: e.z }); } };
      ring(); if (angry) this.later.push({ t: 0.75, f: ring });
      e.mode = ''; e.act = boss ? (angry ? 2.2 : 3) : 4;
    } else if (e.mode === 'aim') { e.cx = dx; e.cz = dz; if (e.act < 0) { e.mode = 'charge'; e.act = 1.2; } }
    else if (e.mode === 'charge') { if (e.act < 0) { e.mode = ''; e.act = 2.5; } return angry ? 19 : 16; }
    return e.mode ? 0 : sp;
  }

  nearest(x, y, z, max, skip) {
    let b = null, bd = max;
    for (const e of this.en) { if (e.dead || (skip && skip.includes(e.id))) continue; const d = hyp(e.x - x, (e.y + 0.6 - y) * 0.8, e.z - z); if (d < bd) { bd = d; b = e; } }
    return b;
  }
  fireCarrot(a) { const p = this.p; this.carrots.push({ x: p.x, y: p.y + 1.5, z: p.z, vx: Math.cos(a) * 9, vy: 7, vz: Math.sin(a) * 9, life: 4 }); }
  weapons(dt) {
    const p = this.p, s = this.s, c = this.cd; this.atkNow = s.atk * (p.on ? 1 : s.airAtk);
    c.bean -= dt * s.rate; c.beam -= dt * s.rate; c.carrot -= dt * s.rate;
    if (c.bean <= 0) {
      const used = []; let shot = false;
      for (let i = 0; i < s.bean; i++) {
        const e = this.nearest(p.x, p.y + 1, p.z, 17, used) || (used.length ? this.en.find(q => q.id === used[i % used.length]) : null); if (!e) break;
        used.push(e.id); const T = TYPES[e.type], dx = e.x - p.x, dy = e.y + T.h * 0.5 - p.y - 1, dz = e.z - p.z, l = hyp(dx, dy, dz) || 1;
        this.beans.push({ x: p.x, y: p.y + 1, z: p.z, vx: dx / l * 26, vy: dy / l * 26, vz: dz / l * 26, life: 0.9, dmg: 10 * this.atkNow, pierce: s.pierce, hit: [] }); shot = true;
      }
      c.bean = 0.62; if (shot) this.ev.push({ t: 'shoot' });
    }
    if (s.beam && c.beam <= 0) {
      c.beam = 2.4; const near = this.en.filter(e => !e.dead && hyp(e.x - p.x, e.z - p.z) < 20);
      for (let i = 0; i < s.beam && near.length; i++) {
        const e = near.splice(this.rnd() * near.length | 0, 1)[0]; this.ev.push({ t: 'beam', x: e.x, z: e.z });
        for (const o of this.en) if (hyp(o.x - e.x, o.z - e.z) < 1.8 + TYPES[o.type].r) { this.hurt(o, 75 * this.atkNow); if (s.beamFrost) o.slow = 2; }
      }
    }
    if (s.carrot && c.carrot <= 0) { c.carrot = 2.6; for (let i = 0; i < s.carrot; i++) this.fireCarrot(this.rnd() * 6.283); }
    this.extra(dt);
    if (s.pestle) {
      this.spin += dt * 3.4 * Math.sqrt(s.rate);
      for (const e of this.en) if (e.orb <= 0 && !e.dead && Math.abs(e.y - p.y) < 2.4) {
        const d = hyp(e.x - p.x, e.z - p.z); if (Math.abs(d - 3) > 0.7 + TYPES[e.type].r) continue;
        const a = Math.atan2(e.z - p.z, e.x - p.x), gap = 6.283 / s.pestle, q = ((a - this.spin) % gap + gap) % gap;
        if (Math.min(q, gap - q) < 0.4) { e.orb = 0.35; this.hurt(e, 20 * s.pestleX * this.atkNow); if (!KING[e.type] && e.type !== 'injeol') { e.kx = (e.x - p.x) / d * 6; e.kz = (e.z - p.z) / d * 6; } }
      }
    }
  }
  extra(dt) {
    const p = this.p, s = this.s, c = this.cd; c.mine -= dt; c.boomer -= dt * s.rate; c.drone -= dt * s.rate * s.droneX; c.hole -= dt;
    if (s.boomer && c.boomer <= 0) {
      c.boomer = 1.8; const e = this.nearest(p.x, p.y, p.z, 14), a0 = e ? Math.atan2(e.z - p.z, e.x - p.x) : p.face;
      for (let i = 0; i < s.boomer; i++) this.moons.push({ a: a0 + i * 6.283 / s.boomer, t: 0, x: p.x, y: p.y + 0.8, z: p.z, hit: [], dmg: 36 * this.atkNow });
    }
    for (const m of this.moons) {
      const k0 = m.t; m.t += dt / 1.5; if (k0 < 0.5 && m.t >= 0.5) m.hit = [];
      const d = Math.sin(Math.PI * Math.min(1, m.t)) * 9; m.x = p.x + Math.cos(m.a) * d; m.z = p.z + Math.sin(m.a) * d; m.y = p.y + 0.8;
      for (const e of this.en) if (!m.hit.includes(e.id) && e.y < m.y + 1.5 && e.y + TYPES[e.type].h > m.y - 1.5 && hyp(e.x - m.x, e.z - m.z) < 1.1 + TYPES[e.type].r) { m.hit.push(e.id); this.hurt(e, m.dmg); }
    }
    this.moons = this.moons.filter(m => m.t < 1);
    for (const m of this.mines) {
      m.t -= dt; if (m.t > 11.4) continue;
      if (this.en.some(e => !e.dead && Math.abs(e.y - m.y) < 1.5 && hyp(e.x - m.x, e.z - m.z) < 1.1 + TYPES[e.type].r)) {
        m.t = 0; this.ev.push({ t: 'boom', x: m.x, y: m.y + 0.3, z: m.z });
        for (const e of this.en) if (Math.abs(e.y - m.y) < 3 && hyp(e.x - m.x, e.z - m.z) < 3 + TYPES[e.type].r) this.hurt(e, 130 * s.mine * s.atk);
        if (s.mineCarrot) { this.fireCarrot(this.rnd() * 6.283); const q = this.carrots[this.carrots.length - 1]; q.x = m.x; q.y = m.y + 1; q.z = m.z; }
      }
    }
    this.mines = this.mines.filter(m => m.t > 0);
    if (s.drone && c.drone <= 0) {
      c.drone = 0.9; const used = [];
      for (let i = 0; i < s.drone; i++) { const e = this.nearest(p.x, p.y, p.z, 16, used); if (!e) break; used.push(e.id); this.ev.push({ t: 'laser', i, x: e.x, y: e.y + 0.7, z: e.z }); this.hurt(e, 30 * this.atkNow); }
    }
    if (s.hole && c.hole <= 0) {
      const near = this.en.filter(e => !TYPES[e.type].fly && hyp(e.x - p.x, e.z - p.z) < 16);
      if (near.length > 3) {
        c.hole = 5; for (let i = 0; i < s.hole; i++) { let b = near[0], bn = -1; for (let k = 0; k < 8; k++) { const e = near[this.rnd() * near.length | 0], n = near.filter(o => hyp(o.x - e.x, o.z - e.z) < 5).length; if (n > bn && !this.holes.some(h => hyp(h.x - e.x, h.z - e.z) < 5)) { b = e; bn = n; } } this.holes.push({ x: b.x, z: b.z, t: 2.5 }); }
        this.ev.push({ t: 'hole' });
      }
    }
    for (const h of this.holes) { h.t -= dt; if (h.t <= 0 && s.holeBoom) { this.ev.push({ t: 'meteor', x: h.x, z: h.z }); for (const e of this.en) if (hyp(e.x - h.x, e.z - h.z) < 4 + TYPES[e.type].r) this.hurt(e, 300 * s.atk, 'vent'); } }
    this.holes = this.holes.filter(h => h.t > 0);
  }
  projectiles(dt) {
    for (const b of this.beans) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt;
      for (const e of this.en) {
        const T = TYPES[e.type]; if (e.dead || b.hit.includes(e.id) || b.y < e.y - 0.4 || b.y > e.y + T.h + 0.4 || hyp(e.x - b.x, e.z - b.z) > T.r + 0.35) continue;
        this.hurt(e, b.dmg); b.hit.push(e.id); if (b.pierce-- <= 0) { b.life = 0; break; }
      }
    }
    this.beans = this.beans.filter(b => b.life > 0);
    for (const c of this.carrots) {
      c.life -= dt; const e = this.nearest(c.x, c.y, c.z, 40);
      if (e) { const dx = e.x - c.x, dy = e.y + 0.7 - c.y, dz = e.z - c.z, l = hyp(dx, dy, dz) || 1, k = Math.min(1, dt * 5); c.vx += (dx / l * 19 - c.vx) * k; c.vy += (dy / l * 19 - c.vy) * k; c.vz += (dz / l * 19 - c.vz) * k; if (l < TYPES[e.type].r + 0.8) c.life = 0; }
      c.x += c.vx * dt; c.y = Math.max(0.3, c.y + c.vy * dt); c.z += c.vz * dt;
      if (c.life <= 0) { this.ev.push({ t: 'boom', x: c.x, y: c.y, z: c.z }); for (const o of this.en) if (hyp(o.x - c.x, o.y + 0.6 - c.y, o.z - c.z) < 2.8 + TYPES[o.type].r) this.hurt(o, 70 * this.s.atk); }
    }
    this.carrots = this.carrots.filter(c => c.life > 0);
  }
  gemsStep(dt) {
    const p = this.p, m = this.s.magnet; let got = 0;
    for (const g of this.gems) {
      const dx = p.x - g.x, dy = p.y + 0.8 - g.y, dz = p.z - g.z, d = hyp(dx, dy, dz) || 1;
      if (d < m) g.pull = true;
      if (g.pull) { g.v0 = Math.min(34, (g.v0 || 6) + 40 * dt); const k = Math.min(1, g.v0 * dt / d); g.x += dx * k; g.y += dy * k; g.z += dz * k; if (d < 1.1) { g.got = true; got++; this.xp += g.v * this.s.xp; if (g.heal) { p.hp = Math.min(this.s.maxHp, p.hp + g.heal); this.ev.push({ t: 'heal', x: p.x, y: p.y, z: p.z }); } } }
    }
    if (got) { this.gems = this.gems.filter(g => !g.got); this.ev.push({ t: 'gem', n: got }); }
  }
}
