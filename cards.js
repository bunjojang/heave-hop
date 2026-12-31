// 카드 데이터. 수치를 바꾸면 설명 문구도 같이 고칠 것.
// tier 0 = 은(낮은 제단), 1 = 금(중간), 2 = 오색(꼭대기). max = 한 판에 가질 수 있는 장수
export const TIERS = ['은', '금', '오색'];
export const ALTAR_HEAL = [30, 30, 30];
export const CARDS = [
  // 은
  { id: 'bean', tier: 0, max: 3, name: '콩 한 줌', text: '콩알탄을 한 번에 3발 더 쏜다', on: s => { s.bean += 3; } },
  { id: 'foot', tier: 0, max: 3, name: '가벼운 발', text: '이동 속도 +15%', on: s => { s.speed *= 1.15; } },
  { id: 'belly', tier: 0, max: 3, name: '든든한 배', text: '최대 체력 +50, 체력 50 회복', on: (s, p) => { s.maxHp += 50; p.hp = Math.min(s.maxHp, p.hp + 50); } },
  { id: 'magnet', tier: 0, max: 2, name: '긴 귀', text: '별조각을 끌어오는 거리 2배', on: s => { s.magnet *= 2; } },
  { id: 'wide', tier: 0, max: 3, name: '넓은 절구', text: '쿵 범위 +30%', on: s => { s.slamR *= 1.3; } },
  { id: 'sharp', tier: 0, max: 3, name: '단단한 콩', text: '자동 무기 피해 +35%', on: s => { s.atk *= 1.35; } },
  { id: 'spring', tier: 0, max: 2, name: '스프링 신발', text: '점프 높이 +20%', on: s => { s.jump *= 1.095; } },
  { id: 'regen', tier: 0, max: 2, name: '달맞이', text: '1초마다 체력 1 회복', on: s => { s.regen += 1; } },
  { id: 'luck', tier: 0, max: 2, name: '별 부스러기', text: '별조각 경험치 +30%, 이동 속도 +8%', on: s => { s.xp *= 1.3; s.speed *= 1.08; } },
  { id: 'fur', tier: 0, max: 3, name: '두꺼운 털', text: '받는 피해 -18%', on: s => { s.guard *= 0.82; } },
  { id: 'glue', tier: 0, max: 1, name: '끈끈한 발판', text: '발판이 무너지기까지 걸리는 시간 2배, 쿵 범위 +15%', on: s => { s.hold *= 2; s.slamR *= 1.15; } },
  // 금
  { id: 'pestle', tier: 1, max: 3, name: '도는 절굿공이', text: '몸 둘레를 도는 절굿공이 +3개 (피해 20)', on: s => { s.pestle += 3; } },
  { id: 'beam', tier: 1, max: 3, name: '달빛 기둥', text: '2.4초마다 적 3마리 머리 위에 달빛 (피해 75). 다시 얻으면 +3마리', on: s => { s.beam += 3; } },
  { id: 'carrot', tier: 1, max: 3, name: '당근 로켓', text: '2.6초마다 쫓아가 터지는 당근 2개 (피해 70). 다시 얻으면 +2개', on: s => { s.carrot += 2; } },
  { id: 'heavy', tier: 1, max: 3, name: '무거운 엉덩이', text: '쿵 피해 +60%', on: s => { s.slamD *= 1.6; } },
  { id: 'jump', tier: 1, max: 2, name: '한 번 더 폴짝', text: '공중 점프 +1번, 쿵 피해 +20%', on: s => { s.airJumps += 1; s.slamD *= 1.2; } },
  { id: 'fast', tier: 1, max: 3, name: '바쁜 앞발', text: '자동 무기 속도 +45%', on: s => { s.rate *= 1.45; } },
  { id: 'after', tier: 1, max: 2, name: '여진', text: '쿵 0.4초 뒤 같은 자리에 쿵 피해의 70%를 한 번 더', on: s => { s.after += 0.7; } },
  { id: 'boomer', tier: 1, max: 3, name: '초승달 부메랑', text: '1.8초마다 9m 나갔다 돌아오며 모두 베는 초승달 2개 (피해 36). 다시 얻으면 +2개', on: s => { s.boomer += 2; } },
  { id: 'mine', tier: 1, max: 3, name: '찹쌀 지뢰', text: '점프한 자리에 지뢰를 남긴다 (피해 130). 다시 얻으면 피해 +130', on: s => { s.mine += 1; } },
  { id: 'gust', tier: 1, max: 3, name: '차! 바람', text: '공중에서 점프할 때 발밑으로 충격파 (반지름 4.5m, 피해 100). 다시 얻으면 피해 +100', on: s => { s.gust += 1; } },
  { id: 'frost', tier: 1, max: 2, name: '서리 쿵', text: '쿵에 맞은 적이 3초 동안 절반으로 느려지고, 그동안 모든 피해를 30% 더 받는다. 다시 얻으면 +2초', on: s => { s.frost += s.frost ? 2 : 3; } },
  { id: 'drone', tier: 1, max: 2, name: '고쳐 쓴 위성', text: '머리 위 위성 2대가 0.9초마다 광선을 쏜다 (피해 30). 다시 얻으면 +2대', on: s => { s.drone += 2; } },
  { id: 'thorn', tier: 1, max: 2, name: '별 가시', text: '맞으면 둘레 5m 적에게 피해 150을 돌려준다', on: s => { s.thorn += 150; } },
  // 오색
  { id: 'moonfall', tier: 2, max: 2, name: '달 떨어진다', text: '쿵 피해 +110%, 범위 +25%', on: s => { s.slamD *= 2.1; s.slamR *= 1.25; } },
  { id: 'sky', tier: 2, max: 2, name: '공중 사격', text: '발이 땅에서 떨어져 있는 동안 자동 무기 피해 +150%', on: s => { s.airAtk += 1.5; } },
  { id: 'leech', tier: 2, max: 2, name: '떡 먹기', text: '쿵으로 하나 잡을 때마다 체력 3 회복', on: s => { s.leech += 3; } },
  { id: 'burst', tier: 2, max: 2, name: '당근밭', text: '높이 5 이상에서 쿵 하면 당근 로켓 9개가 튀어나온다 (피해 70)', on: s => { s.burst += 9; } },
  { id: 'pierce', tier: 2, max: 2, name: '쇠콩', text: '콩알탄이 적 4마리를 더 뚫고 4발 더 나간다', on: s => { s.pierce += 4; s.bean += 4; } },
  { id: 'fullmoon', tier: 2, max: 2, name: '보름달', text: '자동 무기 피해 +80%, 달빛 기둥 +3마리', on: s => { s.atk *= 1.8; s.beam += 3; } },
  { id: 'bounce', tier: 2, max: 1, name: '통통 엉덩이', text: '높이 5 이상에서 쿵 하면 그 높이의 45%까지 다시 튀어 오른다. 쿵 피해 +25%', on: s => { s.bounce = 0.45; s.slamD *= 1.25; } },
  { id: 'starfall', tier: 2, max: 2, name: '별똥별 소원', text: '높이 8 이상에서 쿵 하면 적들 머리 위로 유성 7개 (피해 150)', on: s => { s.starfall += 7; } },
  { id: 'hole', tier: 2, max: 2, name: '주머니 블랙홀', text: '5초마다 적이 많은 곳에 블랙홀. 2.5초 동안 한데 끌어모은다', on: s => { s.hole += 1; } },
  { id: 'revive', tier: 2, max: 1, name: '영~차!', text: '쓰러지면 한 번, 체력을 가득 채워 벌떡 일어나며 둘레를 날려 버린다', on: s => { s.revive += 1; } },
  { id: 'charge', tier: 2, max: 2, name: '뜸 들이기', text: '떠 있는 1초마다 다음 쿵 피해 +35% (최대 +175%)', on: s => { s.charge += 1; } },
];
// 짝: 두 장을 모두 가지면 저절로 켜진다
export const PAIRS = [
  { a: 'pestle', b: 'heavy', name: '절구질', text: '도는 절굿공이 피해 2배', on: s => { s.pestleX = 2; } },
  { a: 'carrot', b: 'mine', name: '당근 밭매기', text: '지뢰가 터질 때 당근 로켓도 1개', on: s => { s.mineCarrot = true; } },
  { a: 'beam', b: 'frost', name: '얼음 달빛', text: '달빛 기둥도 적을 느리게 한다', on: s => { s.beamFrost = true; } },
  { a: 'hole', b: 'after', name: '빅뱅', text: '블랙홀이 닫힐 때 터진다 (피해 300)', on: s => { s.holeBoom = true; } },
  { a: 'boomer', b: 'foot', name: '쌍둥이 달', text: '초승달 부메랑 +3개', on: s => { s.boomer += 3; } },
  { a: 'drone', b: 'sky', name: '궤도 폭격', text: '위성이 두 배로 빨리 쏜다', on: s => { s.droneX = 2; } },
  { a: 'gust', b: 'jump', name: '회오리바람', text: '차! 바람의 범위 +50%, 피해 +50%', on: s => { s.gustX = 1.5; } },
  { a: 'bounce', b: 'charge', name: '무한 도약', text: '튀어 오르는 높이가 45% → 70%', on: s => { s.bounce = 0.7; } },
];
export const nameOf = id => cardById[id].name;
// 이 카드를 얻으면 켜질 짝, 또는 앞으로 노릴 수 있는 짝
export const pairOf = (id, owned) => { const q = PAIRS.filter(p => p.a === id || p.b === id).filter(p => !(owned[p.a] && owned[p.b])); return q.find(p => owned[p.a === id ? p.b : p.a]) || q[0]; };
// 그 등급의 카드를 다 모았을 때 나오는 카드
const FEAST = { id: 'feast', name: '떡 한 접시', text: '체력을 모두 회복하고 자동 무기 피해 +25%', on: (s, p) => { p.hp = s.maxHp; s.atk *= 1.25; } };
export const cardById = Object.fromEntries(CARDS.map(c => [c.id, c]));

// 제단 3곳에 등급마다 1장씩
export function rollOffer(owned, rnd) {
  return [0, 1, 2].map(t => {
    const pool = CARDS.filter(c => c.tier === t && (owned[c.id] || 0) < c.max);
    // 짝이 될 카드는 일곱 배로 잘 나온다
    const bag = pool.flatMap(c => PAIRS.some(p => (p.a === c.id && owned[p.b] && !owned[p.a]) || (p.b === c.id && owned[p.a] && !owned[p.b])) ? Array(7).fill(c) : [c]);
    return bag[Math.floor(rnd() * bag.length)] || { ...FEAST, tier: t };
  });
}
