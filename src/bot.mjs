import { Sim, TYPES, ARENA } from '../sim.js';
// skill: 0 땅에만(탑 안 오름) 1 은까지 2 금까지 3 오색까지
const DIFF = +(process.argv[3] ?? 1);
function run(seed, goal, react) {
  const g = new Sim(seed, DIFF), dt = 1 / 60; let prev = {}, climb = { taken: [0, 0, 0], auto: 0 }, n = 0, tstart = 0, durs = [], mx = 0, mz = 0, held = true, hopT = 0, maxEn = 0;
  while (!g.over && g.t < 800) {
    if (g.offer) { g.begin(); tstart = g.t; }
    if (g.tower && g.tower !== g.seenT) { g.seenT = g.tower; tstart = g.t; }
    const p = g.p, i = { mx: 0, mz: 0, jump: false, held: true, slam: false }; n++;
    const T = g.tower; if (T && T.go === undefined) T.go = goal === 4 ? !T.stage || p.hp > g.s.maxHp * (T.stage === 2 ? 0.6 : 0.4) : T.stage < goal;
    const al = T && goal && T.go ? T.altars[0] : null;
    if (al) {
      // 지금 높이에서 다음 단을 찾는다
      const path = T.steps.slice(0, al.after).concat([al]);
      let base = p.on ? p.y : g.lastY || 0; if (p.on) g.lastY = p.y;
      let k = path.findIndex(q => q.y > base + 0.3); if (k < 0) k = path.length - 1;
      const q = path[k], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
      const r = q.r || 2; const w = d < 0.4 ? 0 : Math.min(1, d / 1.5); i.mx = dx / (d || 1) * w; i.mz = dz / (d || 1) * w;
      const need = Math.max(0.1, (d - r * 0.4) / g.s.speed);
      if (p.on && d < 7.8 && !q.gone && !q.off && !q.soon && n % react === 0) i.jump = true;
      if (!p.on && p.vy < 0 && p.y < q.y + 0.4 && p.air < g.s.airJumps && d < 9) i.jump = true;
      if (p.on && p.y < 0.1 && k === 0 && d > 7.5) { /* 달려감 */ }
    } else if (goal && g.flood) {
      // 밀물: 발판을 옮겨 다닌다
      if (!g.hop || g.hop.gone || !g.plats.includes(g.hop) || (p.plat === g.hop && g.hop.stand > 1.3)) { const c = g.plats.filter(q => !q.gone && !q.tower && q !== g.hop && q.stand < 0.8 && q.y < p.y + 4); g.hop = c.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; }
      const q = g.hop; if (q) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), w = d < 0.4 ? 0 : Math.min(1, d / 1.5); i.mx = dx / (d || 1) * w; i.mz = dz / (d || 1) * w; if (p.on && p.plat !== q && d < 7.5 && n % react === 0) i.jump = true; if (!p.on && p.vy < 0 && p.y < q.y + 0.4 && p.air < g.s.airJumps) i.jump = true; }
    } else {
      if (n % react === 0) {
        let ax = 0, az = 0;
        for (const e of g.en) { const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz); if (d < 9) { const f = (e.type === 'boss' ? 6 : 1) / (d * d + 0.5); ax += dx / d * f; az += dz / d * f; } }
        const gm = g.gems.reduce((b, q) => { const d = Math.hypot(q.x - p.x, q.z - p.z); return d < b.d ? { d, q } : b; }, { d: 25 }); if (gm.q) { ax += (gm.q.x - p.x) / gm.d * 0.25; az += (gm.q.z - p.z) / gm.d * 0.25; }
        for (const m of g.meteors) { const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz); if (d < 4.5) { ax += dx / (d || 1) * 2; az += dz / (d || 1) * 2; } }
        const r = Math.hypot(p.x, p.z); ax -= p.x / ARENA * (r / ARENA) ** 3 * 1.5; az -= p.z / ARENA * (r / ARENA) ** 3 * 1.5;
        const l = Math.hypot(ax, az) || 1; mx = ax / l; mz = az / l;
        const near = g.en.filter(e => Math.hypot(e.x - p.x, e.z - p.z) < 4).length;
        if (goal && p.on && (near >= 2 || g.rings.some(q => Math.abs(Math.hypot(q.x - p.x, q.z - p.z) - q.r) < 4))) i.jump = true;
      }
      if (goal && !p.on && p.vy < 1 && p.air < g.s.airJumps && !p.dive) i.jump = true;
      else if (goal && !p.on && p.vy < 0 && p.y > 3) i.slam = true;
      i.mx = mx; i.mz = mz;
    }
    g.step(dt, i); maxEn = Math.max(maxEn, g.en.length);
    for (const e of g.ev) if (e.t === 'spring') g.lastY = e.y; else if (e.t === 'tower') climb.k = e.kind; else if (e.t === 'fail') { climb.auto++; (climb.fail = climb.fail || []).push(climb.k); } else if (e.t === 'ouch' && (climb.where = climb.where || {}, climb.where[g.boss ? 'boss' : g.wave ? g.wave.k : 'calm'] = (climb.where[g.boss ? 'boss' : g.wave ? g.wave.k : 'calm'] || 0) + 1, true)) climb.ouch = (climb.ouch || 0) + 1; else if (e.t === 'card') { if (e.auto) { climb.auto++; (climb.fail = climb.fail || []).push(climb.k); } else { (climb.ok = climb.ok || []).push(climb.k); climb.taken[e.card.tier]++; durs.push(g.t - tstart); } }
    g.ev.length = 0; if (!isFinite(p.x + p.y + p.z + p.hp)) throw Error('NaN ' + seed);
  }
  return { over: g.over || 'time', t: g.t, level: g.level, kills: g.kills, ...climb, dur: durs, maxEn, bossLeft: g.boss ? g.boss.hp / g.boss.max : 1 };
}
const N = +process.argv[2] || 30;
for (const [name, goal] of [['땅에만', 0], ['은', 1], ['금', 2], ['오색', 3], ['체력 보고', 4]]) for (const react of [18, 8]) {
  const R = Array.from({ length: N }, (_, i) => run(i + 1, goal, react)), avg = f => (R.reduce((a, r) => a + f(r), 0) / N).toFixed(1);
  const d = R.flatMap(r => r.dur), cnt = a => a.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {}), W = {}; for (const r of R) for (const k in r.where) W[k] = (W[k] || 0) + r.where[k];
  console.log(name, '반응', react, '승', R.filter(r => r.over === 'win').length + '/' + N, '시간', avg(r => r.t), '레벨', avg(r => r.level), '처치', avg(r => r.kills), '제단', [0, 1, 2].map(k => avg(r => r.taken[k])).join('/'), '자동', avg(r => r.auto), '오르기', (d.reduce((a, b) => a + b, 0) / (d.length || 1)).toFixed(1) + 's', '맞음', avg(r => r.ouch), '최대적', avg(r => r.maxEn), '대장남음', avg(r => r.bossLeft * 100), '\n   맞은곳', JSON.stringify(W), '성공', JSON.stringify(cnt(R.flatMap(r => r.ok || []))), '실패', JSON.stringify(cnt(R.flatMap(r => r.fail || []))));
}
