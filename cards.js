// 카드 데이터. 수치를 바꾸면 설명 문구도 같이 고칠 것.
// tier 0 = 은(낮은 제단), 1 = 금(중간), 2 = 오색(꼭대기). max = 한 판에 가질 수 있는 장수
export const TIERS = ['은', '금', '오색'];
// 낮은 제단일수록 체력을 더 채워 준다. 늘 꼭대기만 가는 게 정답이 되지 않게
export const ALTAR_HEAL = [30, 12, 0];
export const CARDS = [
  // 은
  { id: 'bean', tier: 0, max: 4, name: '콩 한 줌', text: '콩알탄을 한 번에 1발 더 쏜다', on: s => { s.bean += 1; } },
  { id: 'foot', tier: 0, max: 4, name: '가벼운 발', text: '이동 속도 +10%', on: s => { s.speed *= 1.1; } },
  { id: 'belly', tier: 0, max: 4, name: '든든한 배', text: '최대 체력 +25, 체력 25 회복', on: (s, p) => { s.maxHp += 25; p.hp = Math.min(s.maxHp, p.hp + 25); } },
  { id: 'magnet', tier: 0, max: 3, name: '긴 귀', text: '별조각을 끌어오는 거리 +50%', on: s => { s.magnet *= 1.5; } },
  { id: 'wide', tier: 0, max: 4, name: '넓은 절구', text: '쿵 범위 +15%', on: s => { s.slamR *= 1.15; } },
  { id: 'sharp', tier: 0, max: 5, name: '단단한 콩', text: '자동 무기 피해 +15%', on: s => { s.atk *= 1.15; } },
  // 금
  { id: 'pestle', tier: 1, max: 4, name: '도는 절굿공이', text: '몸 둘레를 도는 절굿공이 +2개 (피해 14)', on: s => { s.pestle += 2; } },
  { id: 'beam', tier: 1, max: 4, name: '달빛 기둥', text: '2.4초마다 적 2마리 머리 위에 달빛 (피해 45). 다시 얻으면 +2마리', on: s => { s.beam += 2; } },
  { id: 'carrot', tier: 1, max: 4, name: '당근 로켓', text: '2.6초마다 쫓아가 터지는 당근 1개 (피해 50). 다시 얻으면 +1개', on: s => { s.carrot += 1; } },
  { id: 'heavy', tier: 1, max: 4, name: '무거운 엉덩이', text: '쿵 피해 +35%', on: s => { s.slamD *= 1.35; } },
  { id: 'jump', tier: 1, max: 2, name: '한 번 더 폴짝', text: '공중 점프 +1번', on: s => { s.airJumps += 1; } },
  { id: 'fast', tier: 1, max: 4, name: '바쁜 앞발', text: '자동 무기 속도 +25%', on: s => { s.rate *= 1.25; } },
  { id: 'after', tier: 1, max: 3, name: '여진', text: '쿵 0.4초 뒤 같은 자리에 쿵 피해의 40%를 한 번 더', on: s => { s.after += 0.4; } },
  // 오색
  { id: 'moonfall', tier: 2, max: 2, name: '달 떨어진다', text: '쿵 피해 +60%, 범위 +20%', on: s => { s.slamD *= 1.6; s.slamR *= 1.2; } },
  { id: 'sky', tier: 2, max: 2, name: '공중 사격', text: '발이 땅에서 떨어져 있는 동안 자동 무기 피해 +80%', on: s => { s.airAtk += 0.8; } },
  { id: 'leech', tier: 2, max: 2, name: '떡 먹기', text: '쿵으로 하나 잡을 때마다 체력 2 회복', on: s => { s.leech += 2; } },
  { id: 'burst', tier: 2, max: 2, name: '당근밭', text: '높이 5 이상에서 쿵 하면 당근 로켓 5개가 튀어나온다', on: s => { s.burst += 5; } },
  { id: 'pierce', tier: 2, max: 2, name: '쇠콩', text: '콩알탄이 적 3마리를 더 뚫고 2발 더 나간다', on: s => { s.pierce += 3; s.bean += 2; } },
  { id: 'fullmoon', tier: 2, max: 2, name: '보름달', text: '자동 무기 피해 +40%, 달빛 기둥 +2마리', on: s => { s.atk *= 1.4; s.beam += 2; } },
];
// 그 등급의 카드를 다 모았을 때 나오는 카드
const FEAST = { id: 'feast', name: '떡 한 접시', text: '체력을 모두 회복하고 자동 무기 피해 +10%', on: (s, p) => { p.hp = s.maxHp; s.atk *= 1.1; } };
export const cardById = Object.fromEntries(CARDS.map(c => [c.id, c]));

// 제단 3곳에 등급마다 1장씩
export function rollOffer(owned, rnd) {
  return [0, 1, 2].map(t => {
    const pool = CARDS.filter(c => c.tier === t && (owned[c.id] || 0) < c.max);
    return pool[Math.floor(rnd() * pool.length)] || { ...FEAST, tier: t };
  });
}
