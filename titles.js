// 칭호. live면 플레이 중에 바로, 아니면 판이 끝날 때 검사한다. secret은 얻기 전까지 조건을 숨긴다
import { cardById } from './cards.js?v=7';
const win = g => g.over === 'win', cards = g => Object.entries(g.owned), sum = (g, t) => cards(g).reduce((a, [id, n]) => a + (cardById[id] && cardById[id].tier === t ? n : 0), 0);
export const TITLES = [
  { id: 'rookie', name: '새내기 토끼', text: '첫 판을 끝까지 했다', ok: g => !!g.over },
  { id: 'blanket', name: '달먼지 이불', text: '1분 안에 쓰러졌다', ok: g => g.over === 'lose' && g.t < 60 },
  { id: 'heights', name: '고소공포증', text: '탑을 한 번도 밟지 않고 3분을 버텼다', live: true, ok: g => !g.st.climbed && g.t >= 180 },
  { id: 'vent', name: '분출구 단골', text: '한 판에 분출구를 15번 탔다', live: true, ok: g => g.st.vents >= 15 },
  { id: 'high', name: '달보다 높이', text: '30m 넘는 높이에서 쿵 했다', live: true, ok: g => g.best >= 30 },
  { id: 'thirty', name: '떡메 장인', text: '쿵 한 번으로 50마리를 잡았다', live: true, ok: g => g.st.slamMax >= 50 },
  { id: 'head', name: '머리 위의 토끼', text: '땅을 밟지 않고 큰 적의 머리를 12번 연달아 찧었다', live: true, ok: g => g.st.headMax >= 12 },
  { id: 'pair', name: '짝꿍 부자', text: '한 판에 짝 효과를 3개 켰다', live: true, ok: g => g.pairs.length >= 3 },
  { id: 'triple', name: '탑돌이', text: '한 판에 은, 금, 오색을 이어서 모두 먹은 탑이 4번', live: true, ok: g => g.st.full >= 4 },
  { id: 'miller', name: '방앗간 주인', text: '지금까지 모두 합쳐 10,000마리를 잡았다', ok: (g, all) => all.kills >= 10000 },
  { id: 'guard', name: '달 지킴이', text: '불개를 쫓아냈다', ok: win },
  { id: 'feast', name: '잔칫날 주인공', text: '잔칫날 난이도에서 불개를 쫓아냈다', ok: g => win(g) && g.level3 },
  { id: 'fast', name: '번개 떡메', text: '불개가 나타난 지 45초 안에 쫓아냈다', ok: g => win(g) && g.t - g.boss.since <= 45 },
  { id: 'blind', name: '눈 감고도 쿵', text: '은도 못 먹어 암흑 벌을 받은 판에서 이겼다', ok: g => win(g) && g.st.fails > 0 },
  { id: 'again', name: '오뚝이 토끼', text: '쓰러졌다가 다시 일어나 이겼다', ok: g => win(g) && g.st.revived > 0 },
  { id: 'fur', name: '털끝 하나', text: '한 판 내내 20번 이하로 맞고 이겼다', ok: g => win(g) && g.st.ouch <= 20 },
  { id: 'silver', name: '은수저 토끼', text: '은 카드만 먹고 불개를 쫓아냈다', ok: g => win(g) && sum(g, 0) > 0 && sum(g, 0) === cards(g).reduce((a, [, n]) => a + n, 0) },
  { id: 'bare', name: '맨발의 토끼', text: '카드를 한 장도 먹지 않고 불개를 쫓아냈다', secret: true, ok: g => win(g) && !cards(g).length },
  { id: 'legend', name: '전설의 달토끼', text: '다른 칭호를 모두 모았다', secret: true, ok: (g, all) => TITLES.every(t => t.id === 'legend' || t.id === 'bare' || all.titles[t.id]) },
];
export const titleById = Object.fromEntries(TITLES.map(t => [t.id, t]));
// 새로 얻은 칭호를 all.titles에 적고 돌려준다
export function award(g, all, ended) {
  all.titles = all.titles || {};
  return TITLES.filter(t => !all.titles[t.id] && (ended || t.live) && t.ok(g, all) && (all.titles[t.id] = 1));
}
