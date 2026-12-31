// 소리는 전부 즉석에서 만든다(파일 없음)
let ac, out, noise, on = true, next = 0, beat = 0, last = {};
export function wake() {
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.5; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    ac.resume();
  } catch { ac = null; }
}
export function mute() { on = !on; if (out) out.gain.value = on ? 0.5 : 0; return on; }
function tone(f0, f1, l, v, type = 'sine', at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + l); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + l); o.connect(g); g.connect(out); o.start(t); o.stop(t + l); }
function hiss(l, v, f, q = 1) { const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(80, t + l); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + l); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + l); }
const gap = (k, s) => { const t = ac.currentTime; if (t - (last[k] || 0) < s) return false; last[k] = t; return true; };
export function sound(e) {
  if (!ac || !on) return;
  const k = e.t;
  if (k === 'slam') { const h = Math.min(26, e.h); tone(150 - h * 2.5, 34, 0.22 + h * 0.018, 0.55 + h * 0.015); hiss(0.14 + h * 0.012, 0.3 + h * 0.015, 900 + h * 90); }
  else if (k === 'jump') tone(300, 560, 0.12, 0.13, 'triangle'); else if (k === 'jump2') tone(460, 860, 0.13, 0.13, 'triangle');
  else if (k === 'spring') tone(240, 1100, 0.28, 0.2, 'triangle');
  else if (k === 'vent') { if (gap(k, 0.3)) hiss(0.5, 0.1, 2400); }
  else if (k === 'gust') { if (gap(k, 0.1)) hiss(0.22, 0.2, 1800); }
  else if (k === 'laser') { if (gap(k, 0.08)) tone(1900, 900, 0.07, 0.03, 'square'); }
  else if (k === 'hole') tone(70, 200, 0.9, 0.2, 'sawtooth');
  else if (k === 'pair') [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.4, 0.13, 'triangle', 0.25 + i * 0.08));
  else if (k === 'revive') { tone(120, 700, 0.6, 0.35, 'triangle'); hiss(0.6, 0.4, 2000); }
  else if (k === 'fail' || k === 'eclipse') { tone(180, 40, 1.4, 0.4, 'sawtooth'); [0.3, 0.55, 1.4, 1.65].forEach(t => tone(62, 38, 0.18, 0.5, 'sine', t)); }
  else if (k === 'howl') { tone(260, 620, 0.5, 0.2, 'sawtooth'); tone(620, 300, 0.8, 0.2, 'sawtooth', 0.45); }
  else if (k === 'full' || k === 'midwin') [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.35, 0.14, 'triangle', 0.3 + i * 0.09));
  else if (k === 'mid' || k === 'rage') [98, 92, 82].forEach((f, i) => tone(f, f * 0.95, 0.5, 0.25, 'sawtooth', i * 0.35));
  else if (k === 'wave') [294, 392, 294, 392].forEach((f, i) => tone(f, f, 0.16, 0.13, 'square', i * 0.13));
  else if (k === 'floodwarn') { [220, 185, 220, 185].forEach((f, i) => tone(f, f, 0.3, 0.14, 'sawtooth', i * 0.4)); } else if (k === 'flood') hiss(1.4, 0.35, 700);
  else if (k === 'dive') tone(900, 260, 0.16, 0.08, 'triangle');
  else if (k === 'shoot') { if (gap(k, 0.09)) tone(700, 300, 0.05, 0.035, 'square'); }
  else if (k === 'die') { if (gap(k, 0.04)) tone(330 + Math.random() * 120, 130, 0.1, 0.09, 'triangle'); }
  else if (k === 'gem') { if (gap(k, 0.05)) tone(1050 + Math.random() * 260, 1500, 0.07, 0.045); }
  else if (k === 'ouch') { tone(240, 90, 0.22, 0.28, 'sawtooth'); hiss(0.1, 0.2, 1400); }
  else if (k === 'heal') [660, 880].forEach((f, i) => tone(f, f, 0.18, 0.12, 'sine', i * 0.08));
  else if (k === 'boom' || k === 'stomp' || k === 'meteor') { if (gap(k, 0.07)) { tone(110, 40, 0.25, 0.3); hiss(0.2, 0.2, 900); } }
  else if (k === 'beam') { if (gap(k, 0.05)) tone(1500, 500, 0.22, 0.06); }
  else if (k === 'crumble') hiss(0.25, 0.18, 700); else if (k === 'warn') tone(150, 210, 0.3, 0.12, 'square');
  else if (k === 'offer') [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.25, 0.12, 'triangle', i * 0.07));
  else if (k === 'tower') { hiss(0.7, 0.22, 500); tone(60, 130, 0.7, 0.25); }
  else if (k === 'card') [659, 880, 1319].forEach((f, i) => tone(f, f, 0.35, 0.14, 'triangle', i * 0.08));
  else if (k === 'boss') [98, 92, 82].forEach((f, i) => tone(f, f * 0.95, 0.5, 0.25, 'sawtooth', i * 0.35));
}
// 오음 음계 반주. 떼가 많을수록 조금 빨라진다
const S = [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3], MEL = [4, -1, 5, 4, 2, -1, 3, -1, 4, 5, 7, -1, 6, 5, 4, -1, 2, -1, 3, 4, 3, 2, 0, -1, 1, 2, 3, -1, 2, 1, 0, -1];
export function music(fast) {
  if (!ac || !on) return; const t = ac.currentTime; if (next < t) next = t + 0.05;
  while (next < t + 0.15) { const at = next - t, n = MEL[beat % 32]; if (n >= 0) tone(S[n], S[n] * 0.995, 0.4, 0.045, 'triangle', at); if (beat % 4 === 0) tone(S[[0, 2, 1, 0][(beat >> 3) % 4]] / 2, 60, 0.3, 0.12, 'sine', at); if (beat % 8 === 4) tone(180, 60, 0.12, 0.09, 'sine', at); beat++; next += fast ? 0.17 : 0.21; }
}
