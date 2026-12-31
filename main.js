// 입력, 메뉴, 진행
import { Sim, MID_AT, BOSS_AT, STAGE, WAVES, LEVELS, TOWERS } from './sim.js?v=7';
import { TIERS, ALTAR_HEAL, cardById, pairOf, nameOf } from './cards.js?v=7';
import { TITLES, titleById, award } from './titles.js?v=7';
import { View } from './view.js?v=7';
import { wake, mute, sound, music } from './audio.js?v=7';

const $ = i => document.getElementById(i), canvas = $('game');
let view;
try { view = new View(canvas, $('over')); } catch (e) { $('load').textContent = '이 브라우저에서 3D(WebGL)를 켤 수 없습니다. 브라우저 설정의 하드웨어 가속을 확인해 주세요.'; throw e; }
view.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let sim = new Sim(7), mode = 'title', stop = 0, wait = 0, keys = {}, tap = { jump: false, slam: false }, touch = false, stick = { x: 0, y: 0 }, jumpHeld = false, locked = false;
let best = {}; try { best = JSON.parse(localStorage.getItem('moonbunny-best') || '{}') || {}; } catch { /* 저장소 없음 */ }
if (best.t) best = { d1: best }; // 난이도가 없던 때의 기록
let diff = [0, 1, 2].includes(best.pick) ? best.pick : 1;
const fmt = t => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`;
const showBest = () => { const b = best['e' + diff]; $('best').textContent = b ? `${LEVELS[diff].name} 최고 기록: ${b.win ? '승리 ' + fmt(b.win) : fmt(b.t) + ' 버팀'} · 가장 높은 쿵 ${b.h.toFixed(1)}m` : '';
  document.querySelectorAll('#diff input').forEach((e, i) => { e.checked = i === diff; }); };
document.querySelectorAll('#diff input').forEach((e, i) => { e.onchange = () => { diff = i; best.pick = i; save(); showBest(); }; });
function save() { try { localStorage.setItem('moonbunny-best', JSON.stringify(best)); } catch { /* 무시 */ } }
showBest();

function set(m) { mode = m; document.body.dataset.mode = m; for (const id of ['title', 'offer', 'pause', 'end', 'titles']) $(id).hidden = id !== m; tap.jump = tap.slam = false; if (m !== 'play') keys = {}; }
// 휴대폰은 가로로만. 안드로이드는 전체 화면으로 바꾸며 가로로 고정하고, 안 되는 기기는 안내를 띄운다
const tall = matchMedia('(orientation:portrait)');
async function wide() { if (!touch) return; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { /* 아이폰 등은 직접 돌리기 */ } }
tall.addEventListener('change', () => { if (touch && tall.matches && mode === 'play') set('pause'); });
$('rotate').onclick = wide;
// 시점: 자동(다음 발판·가는 쪽을 따라감) / 직접
function camMode(v) { view.auto = v === 'auto'; view.handsOff = v === 'hand' && touch; document.querySelectorAll('.cam button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); }
const camNow = () => best.cam || (touch ? 'auto' : 'hand');
document.querySelectorAll('.cam button').forEach(b => { b.onclick = () => { best.cam = b.dataset.v; save(); camMode(best.cam); }; });

// 칭호
let fresh = [], tcheck = 0;
function titles() {
  const have = best.titles || {}, n = TITLES.filter(t => have[t.id]).length; $('tCount').textContent = `${n} / ${TITLES.length}`;
  $('tList').replaceChildren(...TITLES.map(t => {
    const own = have[t.id], b = document.createElement('button'), a = document.createElement('b'), q = document.createElement('span'), li = document.createElement('li');
    b.type = 'button'; b.disabled = !own; b.setAttribute('aria-pressed', best.wear === t.id); a.textContent = own || !t.secret ? t.name : '???'; q.textContent = own || !t.secret ? t.text : '숨은 칭호'; b.append(a, q);
    b.onclick = () => { best.wear = best.wear === t.id ? '' : t.id; save(); titles(); showWear(); }; li.append(b); return li;
  }));
}
function showWear() { const t = titleById[best.wear], n = Object.keys(best.titles || {}).length; $('wear').hidden = !t; $('wear').textContent = t ? t.name : ''; $('bTitles').textContent = `칭호 ${n}/${TITLES.length}`; }
$('bTitles').onclick = () => { titles(); set('titles'); }; $('bBack').onclick = () => { showWear(); set('title'); };

function start() { sim = new Sim(Date.now(), diff); tip = 0; fresh = []; view.reset(); camMode(camNow()); wide(); view.yaw = 0; view.camY = 0; view.squash = 0; $('own').replaceChildren(); last = {}; set('play'); wake(); lock(); }
function lock() { if (touch || !canvas.requestPointerLock) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch { /* 끌어서 돌리기로 */ } }
function resume() { set('play'); wake(); lock(); }
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && mode === 'play') set('pause'); });

function offer() {
  set('offer'); wait = 0.45;
  const H = ['8m', '14m', '23m'];
  $('cards').replaceChildren(...sim.offer.map((c, i) => { const d = document.createElement('li'); d.className = 't' + i; const a = (t, s, k) => { const e = document.createElement(t); e.textContent = s; if (k) e.className = k; d.append(e); }; a('span', `${i + 1}번째 탑 · ${TIERS[i]} ${H[i]}`, 'h'); a('b', c.name); a('p', c.text); a('small', i ? `${TIERS[i - 1]}을 먹고 쿵 하면 열림` : '못 먹으면 암흑'); const q = pairOf(c.id, sim.owned); if (q) { const o = q.a === c.id ? q.b : q.a, on = sim.owned[o]; a('span', on ? `짝 완성! ${q.name}: ${q.text}` : `짝: ${nameOf(o)}`, on ? 'pair on' : 'pair'); } return d; }));
}
function go() { if (mode !== 'offer' || wait > 0) return; sim.begin(); sim.p.inv = Math.max(sim.p.inv, 1); resume(); }
function finish() {
  const win = sim.over === 'win'; document.exitPointerLock && locked && document.exitPointerLock(); locked = false;
  const b = best['e' + diff] || {}; best['e' + diff] = { t: Math.max(b.t || 0, sim.t), h: Math.max(b.h || 0, sim.best), win: win ? Math.min(b.win || 1e9, sim.t) : b.win }; save();
  $('endW').textContent = titleById[best.wear] ? titleById[best.wear].name : ''; $('endT').textContent = win ? '불개를 쫓아냈다!' : sim.boss ? '불개가 달을 삼켰다' : '달먼지에 파묻혔다';
  $('endS').textContent = `${LEVELS[diff].name} · ${fmt(sim.t)} · ${sim.kills}마리 · 레벨 ${sim.level} · 가장 높은 쿵 ${sim.best.toFixed(1)}m`;
  $('endH').textContent = win ? '' : sim.best < 8 ? '더 높은 데서 떨어질수록 쿵이 세집니다. 분출구나 월석 발판에서 떨어져 보세요.' : sim.boss ? '불개가 덮친 자리는 불타니 발판 위로 피하고, 멈췄을 때 머리로 떨어져 보세요.' : '은에서 멈추면 불개를 이기기 어렵습니다. 쿵 한 뒤 금, 오색까지 이어서 올라 보세요.';
  best.kills = (best.kills || 0) + sim.kills; const now = award(sim, best, true); fresh.push(...now); award(sim, best, true).forEach(t => fresh.push(t)); save();
  $('newT').replaceChildren(...fresh.map(t => { const li = document.createElement('li'), b = document.createElement('b'), q = document.createElement('span'); b.textContent = t.name; q.textContent = t.text; li.append(b, q); return li; })); $('newBox').hidden = !fresh.length; if (now.length) sound({ t: 'pair' });
  showBest(); set('end');
}

// 키보드
const MOVE = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 };
addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code.startsWith('Arrow')) { if (!(e.target.tagName === 'BUTTON' && e.code === 'Space' && mode !== 'offer')) e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === 'KeyM') { $('mute').textContent = mute() ? '소리 끄기 (M)' : '소리 켜기 (M)'; return; }
  if (mode === 'offer' && (e.code === 'Space' || e.code === 'Enter')) return go();
  if ((e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON') { if (mode === 'title' || mode === 'end') { if (wait <= 0) start(); return; } if (mode === 'pause') return resume(); }
  if (e.code === 'Escape' && mode === 'titles') return $('bBack').onclick();
  if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play') { set('pause'); locked && document.exitPointerLock(); } else if (mode === 'pause' && e.code === 'KeyP') resume(); return; }
  if (mode !== 'play') return;
  if (MOVE[e.code]) keys[e.code] = 1;
  if (e.code === 'Space') { tap.jump = true; keys.Space = 1; }
  if (e.code === 'KeyF' || e.code === 'KeyE') tap.slam = true;
});
addEventListener('keyup', e => { delete keys[e.code]; });
addEventListener('blur', () => { keys = {}; if (mode === 'play') set('pause'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') set('pause'); });

// 마우스: 잠기면 바로 회전, 안 잠기면 끌어서 회전하고 짧게 누르면 쿵
const turn = (dx, dy, k) => { view.yaw -= dx * k; view.pitch = Math.max(-0.05, Math.min(1.3, view.pitch + dy * k)); view.manual = 0; };
let drag = null, js = null, look = null;
addEventListener('mousemove', e => { if (mode !== 'play') return; if (locked) turn(e.movementX, e.movementY, 0.0026); else if (drag) { turn(e.clientX - drag.x, e.clientY - drag.y, 0.006); drag.m += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY; } });
canvas.addEventListener('mousedown', e => { if (mode === 'offer' && locked) return go(); if (mode !== 'play' || touch) return; if (locked) { if (e.button === 0) tap.slam = true; } else { drag = { x: e.clientX, y: e.clientY, m: 0, t: performance.now() }; } });
addEventListener('mouseup', () => { if (drag && drag.m < 6 && performance.now() - drag.t < 220) { tap.slam = true; lock(); } drag = null; });
canvas.addEventListener('contextmenu', e => e.preventDefault());

// 터치: 왼쪽은 조이스틱, 오른쪽은 끌어서 회전. 버튼을 누른 채 끌어도 회전한다
const pad = $('pad');
const isTouch = () => { if (!touch) { touch = true; document.body.classList.add('touch'); camMode(camNow()); } };
addEventListener('touchstart', isTouch, { passive: true, capture: true }); if (matchMedia('(pointer:coarse)').matches) isTouch();
pad.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || mode !== 'play') return; e.preventDefault(); pad.setPointerCapture(e.pointerId); const b = e.target.id;
  if (b === 'bJump') { tap.jump = true; jumpHeld = true; look = { id: e.pointerId, x: e.clientX, y: e.clientY, jump: true }; }
  else if (b === 'bSlam') { tap.slam = true; look = { id: e.pointerId, x: e.clientX, y: e.clientY }; }
  else if (e.clientX < innerWidth * 0.45 && !js) { js = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('stick').style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; }
  else look = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
pad.addEventListener('pointermove', e => {
  if (js && e.pointerId === js.id) { let x = (e.clientX - js.x) / 52, y = (e.clientY - js.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick = { x, y: -y }; $('knob').style.transform = `translate(${x * 38}px,${y * 38}px)`; }
  if (look && e.pointerId === look.id) { turn(e.clientX - look.x, e.clientY - look.y, 0.0075); look.x = e.clientX; look.y = e.clientY; }
});
const up = e => { if (js && e.pointerId === js.id) { js = null; stick = { x: 0, y: 0 }; $('stick').style.display = 'none'; $('knob').style.transform = ''; } if (look && e.pointerId === look.id) { if (look.jump) jumpHeld = false; look = null; } };
pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);

$('bStart').onclick = start; $('bAgain').onclick = start; $('bResume').onclick = resume; $('bGo').onclick = go; $('bQuit').onclick = () => { sim = new Sim(7); view.reset(); showWear(); set('title'); };
$('mute').onclick = () => { $('mute').textContent = mute() ? '소리 끄기 (M)' : '소리 켜기 (M)'; }; $('bPause').onclick = () => { if (mode === 'play') set('pause'); locked && document.exitPointerLock(); };

let last = {};
const put = (id, v, f) => { if (last[id] !== v) { last[id] = v; f($(id), v); } };
function hud() {
  const p = sim.p, s = sim.s, T = sim.tower, w = (e, v) => { e.style.width = v + '%'; }, t = (e, v) => { e.textContent = v; };
  put('hp', Math.round(p.hp / s.maxHp * 100), w); put('hpN', `${Math.ceil(p.hp)} / ${Math.round(s.maxHp)}`, t); put('xp', Math.min(100, Math.round(sim.xp / sim.need * 100)), w); put('lv', '레벨 ' + sim.level, t);
  const mid = sim.mid && !sim.mid.dead, B = sim.boss || (mid ? sim.mid : null);
  put('time', sim.boss ? '불개' : mid ? '절구 대왕' : fmt(Math.max(0, BOSS_AT - sim.t)), t);
  put('sub', sim.dark > 0 && !B ? `암흑 ${Math.ceil(sim.dark)}초` : sim.flood ? '은하수 밀물! 발판 위로' : sim.boss ? '머리 위에서 쿵!' : (sim.active || []).map(w => WAVES[w.k].name).join(' + ') || (mid ? '머리 위에서 쿵!' : '불개가 올 때까지'), t);
  put('bossBar', !B, (e, v) => { e.hidden = v; }); if (B) put('bhp', Math.max(0, Math.round(B.hp / B.max * 100)), w);
  const C = sim.chain; put('tower', !C, (e, v) => { e.hidden = v; });
  if (C) { put('tl', T ? Math.round(T.left / T.time * 100) : 100, w); put('list', C.cards.map(c => c.id).join() + C.stage, e => { e.replaceChildren(...C.cards.map((c, i) => { const li = document.createElement('li'); li.className = 't' + i + (i < C.stage ? ' done' : i > C.stage ? ' lock' : ''); const b = document.createElement('b'), q = document.createElement('span'); b.textContent = c.name; q.textContent = i < C.stage ? '먹음' : i > C.stage ? `${TIERS[i - 1]}을 먹으면 열림` : c.text; li.append(b, q); return li; }).reverse()); }); }
}
function got(e) {
  const o = $('own'); o.replaceChildren(...Object.entries(sim.owned).map(([id, n]) => { const li = document.createElement('li'), c = cardById[id]; li.className = 't' + (c ? c.tier : 2); li.textContent = (c ? c.name : '떡 한 접시') + (n > 1 ? ' ×' + n : ''); return li; }));
  say(`${e.card.name}: ${e.card.text}`, sim.chain && sim.chain.stage < 3 ? '쿵 하면 다음 탑이 솟는다' : '');
}
const TIP2 = { spiral: '', sway: '비행접시가 크게 오간다', blink: '하늘색 조각은 번갈아 사라진다', spring: '초록 버섯을 밟으면 높이 튄다', ice: '발판이 미끄럽다. 미리 멈추기', lift: '발판이 오르내린다. 올라올 때 타기', spin: '탑 전체가 천천히 돈다' };
let sayT = 0; function say(a, b = '') { $('sayA').textContent = a; $('sayB').textContent = b; $('say').classList.add('on'); sayT = 3.4; }
const TIPS = [[1, '콩알탄은 저절로 나갑니다. 움직이고 뛰는 것만 생각하세요'], [7, '공중에서 한 번 더 점프한 뒤 쿵! 높이 뛸수록 셉니다'], [16, '김이 새는 분출구에 서 있으면 9m까지 솟아오릅니다']]; let tip = 0;

let prev = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now; wait -= dt;
  if (mode === 'play') {
    let sdt = dt; if (stop > 0) { stop -= dt; sdt = dt * 0.06; }
    const kx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), ky = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), ix = kx + stick.x, iy = ky + stick.y, a = view.yaw;
    if (keys.ArrowLeft) turn(-dt * 2.4, 0, 1); if (keys.ArrowRight) turn(dt * 2.4, 0, 1);
    view.steer = ix; const inp = { mx: Math.cos(a) * ix - Math.sin(a) * iy, mz: -Math.sin(a) * ix - Math.cos(a) * iy, jump: tap.jump, slam: tap.slam, held: !!keys.Space || jumpHeld }; tap.jump = tap.slam = false;
    const n = Math.ceil(sdt / 0.0175) || 1; for (let i = 0; i < n; i++) { sim.step(sdt / n, inp); inp.jump = inp.slam = false; }
    if (tip < TIPS.length && sim.t > TIPS[tip][0]) say(TIPS[tip++][1]);
    if ((tcheck -= dt) < 0) { tcheck = 0.5; const q = award(sim, best, false); if (q.length) { fresh.push(...q); save(); say(`칭호 획득: ${q[0].name}`, q[0].text); sound({ t: 'pair' }); } }
    if (sim.offer) offer(); else if (sim.over) { wait = 0.8; finish(); }
  }
  for (const e of sim.ev) { view.event(e); sound(e); if (e.t === 'slam' && e.h > 5) stop = Math.min(0.1, 0.03 + e.h * 0.003); if (e.t === 'ouch') { sim.lastOuch = true; $('hurt').classList.remove('on'); void $('hurt').offsetWidth; $('hurt').classList.add('on'); } if (e.t === 'card') got(e); if (e.t === 'pair') say(`짝 완성: ${e.pair.name}`, e.pair.text); if (e.t === 'wave') say(WAVES[e.k].name, WAVES[e.k].hint); if (e.t === 'calm') say('숨 고르기', '별조각을 줍고 자리를 잡기'); if (e.t === 'floodwarn' && !sim.wave) say('은하수 밀물', '땅이 잠긴다! 발판으로'); if (e.t === 'tower') say(`${TIERS[e.stage]} · ${TOWERS[e.kind]}`, TIP2[e.kind]); if (e.t === 'mid') say('절구 대왕이 나타났다', '자동 무기는 35%만 통한다. 높은 데서 머리로 떨어지기'); if (e.t === 'midwin') say('절구 대왕을 찧었다!', '불개가 오기 전에 더 강해지기'); if (e.t === 'boss') say('불개가 달을 물러 왔다', '쫓아내면 승리. 덮친 자리는 불타오른다'); if (e.t === 'eclipse') say('월식!', '불개가 달을 물었다. 잠시 앞이 보이지 않는다'); if (e.t === 'rage') say('개기월식', '불개가 날뛴다. 빨리 끝내야 한다'); if (e.t === 'fail') say('암흑', '아이템을 하나도 먹지 못했다'); if (e.t === 'skip') say('탑이 가라앉았다', '먹은 것은 그대로. 다음 레벨에 은부터 다시'); if (e.t === 'full') say('세 개 모두 먹었다!', ''); if (e.t === 'land' || e.t === 'slam') sim.lastOuch = sim.lastOuch && sim.p.inv > 0.5; }
  sim.ev.length = 0;
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
  if (mode === 'play') music(!!sim.boss || sim.en.length > 70);
  if (mode !== 'title') hud();
  view.frame(mode === 'play' && stop > 0 ? dt * 0.3 : dt, sim, mode);
}
camMode(camNow()); showWear(); $('load').hidden = true; set('title'); requestAnimationFrame(frame);
window.moon = { get sim() { return sim; }, view, start, go, get mode() { return mode; } };
