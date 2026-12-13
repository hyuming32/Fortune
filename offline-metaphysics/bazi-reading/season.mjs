import { dayMasters, elementCycle } from "./day-masters.mjs";

const seasons = {
  寅:["初春", -1.15, 0.15, "寒氣剛退，木氣起勢"],
  卯:["仲春", -0.30, 0.10, "木氣舒展，溫度逐漸回升"],
  辰:["暮春", 0.15, -0.50, "春木漸退，土氣帶濕"],
  巳:["初夏", 1.35, 1.15, "火氣抬頭，日照與熱氣讓環境逐漸轉燥"],
  午:["盛夏", 1.95, 1.45, "火氣最盛，水分消耗加快"],
  未:["季夏", 1.25, 1.55, "餘熱留在土中，氣候偏乾"],
  申:["初秋", 0.30, 0.55, "暑氣漸收，金氣開始明顯"],
  酉:["仲秋", -0.25, 0.85, "金氣集中，溫度轉涼"],
  戌:["暮秋", -0.50, 1.20, "氣溫下滑，土氣仍偏乾"],
  亥:["初冬", -1.40, -0.75, "水氣抬頭，寒意開始加深"],
  子:["隆冬", -1.95, -0.95, "寒氣最盛，水氣集中"],
  丑:["季冬", -1.55, -0.65, "寒氣留在土中，天氣逐漸回暖"],
};

const strengthCopy = {
  身強: "你通常有足夠底氣長期主導工作，在高負荷時仍能按自己的節奏推進。分出成果和決策空間，團隊會更容易跟上你。",
  中和偏強: "你的底氣紮實，能扛住高強度輸出。高峰期適合集中做出成果，再利用學習、休息或協作補足消耗。",
  中和偏弱: "你能接住有挑戰的任務，但連續同時趕幾條線時，消耗容易超過補給。把責任切出清楚的交付節點，表現會更穩。",
  身弱: "你在支援明確、責任可拆分的環境較能持續發揮。同時接下多方要求時，適合先談好資源、人手與期限。",
};

const branchWeights = [1.50, 3.20, 2.50, 1.30];
const stemWeights = [0.85, 1.25, 0, 0.95];
const hiddenShares = [[1], [0.75, 0.25], [0.7, 0.2, 0.1]];

export function assessStructure(pillars, master) {
  const elements = Object.fromEntries([...elementCycle].map(element => [element, 0]));
  for (const [index, pillar] of pillars.entries()) {
    elements[dayMasters[pillar.stem].element] += stemWeights[index];
    for (const [rank, { stem }] of pillar.hidden.entries()) {
      elements[dayMasters[stem].element] += branchWeights[index] * hiddenShares[pillar.hidden.length - 1][rank];
    }
  }

  const masterElement = dayMasters[master].element;
  const source = elementCycle[(elementCycle.indexOf(masterElement) + 4) % 5];
  // A direct main-qi root under the day stem has more leverage than a remote root.
  const seatedRoot = pillars[2].hidden[0].stem === master ? 0.45 : 0;
  const total = Object.values(elements).reduce((sum, weight) => sum + weight, 0);
  const support = (elements[masterElement] + elements[source] + seatedRoot) / (total + seatedRoot);
  const strength = support >= 0.62 ? "身強" : support >= 0.46 ? "中和偏強" : support >= 0.32 ? "中和偏弱" : "身弱";

  // Add the weighted chart's fire/water balance to the solar-month baseline.
  const [season, baseHeat, baseDry, seasonEffect] = seasons[pillars[1].branch];
  const heat = baseHeat + (elements.火 - elements.水) / total * 2.3;
  const dryness = baseDry + (elements.火 + 0.35 * elements.金 - elements.水) / total * 2;
  const preference = heat <= -0.85 ? "火" : dryness >= 0.65 || heat >= 0.95 ? "水" : null;
  const climate = preference === "火" ? "命局偏寒" : preference === "水" ? "命局偏燥" : "濕潤平衡";
  const profile = dayMasters[master];
  const monthElement = dayMasters[pillars[1].hidden[0].stem].element;
  const distance = (elementCycle.indexOf(monthElement) - elementCycle.indexOf(masterElement) + 5) % 5;
  const monthEffect = [
    `當令的${monthElement}給${masterElement}日主同氣支持。`,
    `當令的${monthElement}讓${masterElement}日主容易把力氣用在表達與產出，忙起來會消耗較多能量。`,
    `當令的${monthElement}帶動資源與成果的要求，${masterElement}日主容易把力氣花在交付上。`,
    `當令的${monthElement}帶來進度、規範與責任的要求，${masterElement}日主較容易感受到外在壓力。`,
    `當令的${monthElement}能生助${masterElement}，讓你較容易靠學習與支援累積底氣。`,
  ][distance];
  const climateBody = preference
    ? `你生在${season}${pillars[1].branch}月，${seasonEffect}。${monthEffect}${climate}，調候以${preference}為重，用來${profile.climate[preference]}。工作安排上，有固定的${preference === "火" ? "啟動節奏與回饋" : "恢復時段與支援"}，更容易持續投入。`
    : `你生在${season}${pillars[1].branch}月，${seasonEffect}。${monthEffect}整體呈現濕潤平衡，適合把力氣用在安排長期節奏。${profile.climate.balance}。`;
  return {strength, strengthBody: strengthCopy[strength], climate, season, preference, climateBody};
}
