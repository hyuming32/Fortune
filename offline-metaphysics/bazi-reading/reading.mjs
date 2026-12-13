import { dayMasters } from "./day-masters.mjs";
import { tenGods, tenGodRules } from "./ten-gods.mjs";
import { assessStructure } from "./season.mjs";
import { branchReadings } from "./branches.mjs";

const normalize = ten => ten.replace(/[财伤杀]/g, c => ({财:"財", 伤:"傷", 杀:"殺"})[c]);
const describe = ({label,stem,ten,position}) => `${label}${position}${stem}（${ten}）`;
const list = facts => facts.map(describe).join("、");
const supportGroups = ["印星","比劫"];
const rootScenes = ["家庭或早年形成的習慣", "工作與成長環境", "日常生活與親密關係", "自主專案與長期安排"];

function getPlacements(pillars) {
  return pillars.flatMap(p => {
    const heaven = p.index === 2 ? [] : [{...p, position:"透", rank: p.index === 1 ? 5 : 4}];
    const earth = p.hidden.map(({stem,ten}, rank) => ({
      index:p.index, stem, ten, label:p.label + p.branch,
      position:rank === 0 ? "本氣" : "藏",
      rank:rank === 0 ? (p.index === 1 ? 6 : 4) : (rank === 1 ? 2 : 1),
    }));
    return [...heaven, ...earth];
  });
}

function matchCombinations(placements) {
  const matched = new Map();
  // Exact rules precede related broader rules for the same two placements.
  const usedPairs = new Set();
  for (const rule of tenGodRules) {
    const candidates = [];
    for (const left of placements) {
      if (!rule.left.includes(left.ten)) continue;
      for (const right of placements) {
        if (!rule.right.includes(right.ten) || left === right) continue;
        if (rule.requireVisible && (left.position !== "透" || right.position !== "透")) continue;
        const distance = Math.abs(left.index - right.index);
        if (Math.max(left.rank, right.rank) < 4 || Math.min(left.rank, right.rank) < 2) continue;
        if (Math.min(left.rank, right.rank) === 2 && distance > 1) continue;
        const key = [placements.indexOf(left), placements.indexOf(right)].sort((a,b) => a - b).join("-");
        if (usedPairs.has(key)) continue;
        usedPairs.add(key);
        const score = left.rank + right.rank + (distance <= 1 ? 1 : 0);
        candidates.push({left, right, score});
      }
    }
    candidates.sort((a,b) => b.score - a.score);
    if (candidates.length) matched.set(rule.name, {...rule, ...candidates[0]});
  }
  return [...matched.values()].sort((a,b) => b.score - a.score);
}

export function baziReading({pillars:input}) {
  const pillars = input.map(({label,value,ten,hidden}, index) => ({
    label, index, stem:value[0], branch:value[1], ten:normalize(ten),
    hidden:hidden.map(h => ({...h,ten:normalize(h.ten)})),
  }));
  const [year,month,day] = pillars;
  const master = day.stem;
  const profile = dayMasters[master];
  const structure = assessStructure(pillars, master);
  const monthly = month.hidden[0];
  const seasonVoice = tenGods[monthly.ten];
  const placements = getPlacements(pillars);
  const extraMonthVoice = month.ten === monthly.ten ? "" : `月干${month.stem}${month.ten}也帶出「${tenGods[month.ten].drive}」的傾向，你${tenGods[month.ten].style}。`;
  const roots = placements.filter(p => p.position !== "透" && dayMasters[p.stem].element === profile.element);
  const supports = placements.filter(p => supportGroups.includes(tenGods[p.ten].group) && p.position === "透");
  const branchSeals = placements.filter(p => p.position === "本氣" && tenGods[p.ten].group === "印星");
  const ownRoot = roots.find(p => p.index === 2 && p.position === "本氣" && p.stem === master);
  const doubleSeal = supports.find(p => p.index === 0 && tenGods[p.ten].group === "印星")
    && branchSeals.find(p => p.index === 0);
  const rootsBody = ownRoot
    ? `你自坐${day.stem}${day.branch}本氣強根，遇到反覆修改或外界質疑時，較能抓住自己的方向。`
    : roots.length
      ? `同五行的根落在${[...new Set(roots.map(p => p.label))].join("、")}，你較容易從${[...new Set(roots.map(p => rootScenes[p.index]))].join("、")}找回熟悉的做事節奏。`
      : "你比較容易靠清楚的分工、資源和準備時間維持表現，外界要求頻繁變動時尤其有感。";
  const yearElement = doubleSeal && dayMasters[year.stem].element;
  const sealsBody = doubleSeal
    ? `年柱${year.stem}${year.branch}是雙印（${yearElement}），讓你容易從師長、資料與既有方法補充底氣。${yearElement === structure.preference ? `這股${yearElement}也正好補足當季所需的${yearElement === "水" ? "降溫與滋潤" : "溫暖"}。` : ""}`
    : branchSeals.length ? `你較容易走得長久的方式，是把${tenGods[branchSeals[0].ten].drive}變成可重用的工作方法。` : "";
  const peerSupports = supports.filter(p => tenGods[p.ten].group === "比劫");
  const peersBody = peerSupports.length ? `${list(peerSupports)}帶來同儕互助與自主行動的空間。` : "";
  const combinations = matchCombinations(placements);
  const {tension, other} = branchReadings(pillars);

  const summary = [
    {title:"你的核心格局與天賦底色",
      evidence:`${master}${profile.element}日主（${profile.yinYang}${profile.element}）｜${month.branch}月${monthly.stem}${monthly.ten}當令｜月干${month.stem}${month.ten}`,
      body:`你是${master}${profile.element}日主，像${profile.image}，${profile.character}。做事時，你${profile.style}。你生在${structure.season}${month.branch}月，${monthly.ten}當令，把「${seasonVoice.drive}」帶進你的工作習慣。你${seasonVoice.style}。${extraMonthVoice}`,
      paragraphs:[{label:"你的優勢", body:`你${profile.strength}。`}, {label:"容易卡住的地方", body:`你${profile.blindSpot}。`}]},
    {title:`你的抗壓底氣與能量來源｜${structure.strength}`,
      evidence:[structure.strength, list([...roots, ...supports, ...branchSeals])].filter(Boolean).join("｜"),
      body:`${rootsBody}${sealsBody}${peersBody}${structure.strengthBody}`},
    {title:`先天體質與環境適配度｜${structure.climate}`,
      evidence:`${structure.season}${month.branch}月｜${structure.climate}${structure.preference ? "｜調候重" + structure.preference : ""}`,
      body:structure.climateBody},
  ];
  const expanded = [
    ...combinations.map(({name, left, right, work, money}) => ({
      title:`${name}｜${tenGods[left.ten].drive} × ${tenGods[right.ten].drive}`,
      evidence:list([left, right]),
      body:Math.min(left.rank,right.rank) === 2 ? `這個傾向在特定情境較明顯。${work}` : work,
      paragraphs:[{label:"報酬與合作", body:money}],
    })),
    ...other,
  ];
  if (tension.length) summary.push(...tension.map(card => ({...card, title:"命局的內在張力與破局關鍵｜" + card.title})));
  return {summary, expanded};
}
