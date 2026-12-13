// 《黃帝內經・五運六氣》先天干支體質與流年六步氣養生引擎

const STEMS = "甲乙丙丁戊己庚辛壬癸";
const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";

const SUIYUN = {
  甲: ["土", "太過", "脾胃（濕重）", "敦阜之紀：土氣偏旺，易濕困脾胃、腹脹倦怠，兼防剋腎水", "飲食宜清爽健脾祛濕（如薏仁、陳皮、山藥），減少冰品甜膩，保持規律流汗。"],
  己: ["土", "不及", "脾胃（虛弱）", "卑監之紀：脾土偏虛，消化吸收較弱，易受肝木乘剋", "宜溫熱細嚼慢嚥、定時定量，少生冷與過度焦慮，保護中焦運化。"],
  乙: ["金", "不及", "肺與大腸（偏弱）", "從革之紀：肺氣偏弱、呼吸與皮膚敏感，易受心火刑金", "留意季節交替保暖、室內濕度與睡眠，適度深呼吸與有氧運動強肺氣。"],
  庚: ["金", "太過", "肺與大腸（燥盛）", "堅成之紀：金氣剛燥，易咽乾咳燥，兼防剋傷肝木", "宜滋陰潤燥（梨、百合、銀耳、足量溫水），並留意情緒放鬆疏肝。"],
  丙: ["水", "太過", "腎與膀胱（寒盛）", "流衍之紀：寒水偏旺，體偏寒濕、循環較慢，兼防剋心火", "忌熬夜與過量寒涼生冷，宜溫補陽氣、泡腳、曬太陽與下肢肌力訓練。"],
  辛: ["水", "不及", "腎與膀胱（偏虛）", "涸流之紀：腎水不足、易虛火腰痠，易受脾土剋制", "首要節制熬夜與過度腦力透支，多補水與黑色滋養食材（黑芝麻、黑豆）。"],
  丁: ["木", "不及", "肝膽（偏弱）", "委和之紀：肝木氣弱、筋脈易倦，易受肺金剋制", "宜規律伸展筋骨、避免久坐憋悶，晚間 11 點前就寢養肝血。"],
  壬: ["木", "太過", "肝膽（風盛）", "發生之紀：肝氣旺盛、易急躁上火目赤，兼防剋脾胃", "宜減壓疏肝、少辛辣油炸與熬夜，多吃深綠色蔬菜與適度戶外走動。"],
  戊: ["火", "太過", "心與小腸（火旺）", "赫曦之紀：火氣炎上、易口乾失眠心煩，兼防傷肺金", "宜清心降火、午間短暫閉目養神，減少咖啡因與高壓連軸轉。"],
  癸: ["火", "不及", "心與小腸（陽虛）", "伏明之紀：心陽偏弱、手腳易涼精神欠足，易受寒水乘剋", "宜溫和有氧提升循環、注意胸背與足部保暖，避免過度節食與熬夜。"],
};

const MAIN_QI = [
  ["厥陰風木", "木", "肝膽／風象"],
  ["少陰君火", "火", "心／溫熱"],
  ["少陽相火", "火", "三焦膽／暑火"],
  ["太陰濕土", "土", "脾胃／濕氣"],
  ["陽明燥金", "金", "肺大腸／乾燥"],
  ["太陽寒水", "水", "腎膀胱／寒涼"],
];

const GUEST_QI = [
  ["厥陰風木", "木", "肝膽／風象"],
  ["少陰君火", "火", "心／溫熱"],
  ["太陰濕土", "土", "脾胃／濕氣"],
  ["少陽相火", "火", "三焦膽／暑火"],
  ["陽明燥金", "金", "肺大腸／乾燥"],
  ["太陽寒水", "水", "腎膀胱／寒涼"],
];

const SITIAN_BY_BRANCH = { 巳:0, 亥:0, 子:1, 午:1, 丑:2, 未:2, 寅:3, 申:3, 卯:4, 酉:4, 辰:5, 戌:5 };
const SUIHUI = new Set(["丁卯", "戊午", "甲辰", "甲戌", "己丑", "己未", "乙酉", "丙子"]);
const GEN = { 木:"火", 火:"土", 土:"金", 金:"水", 水:"木" };
const CTRL = { 木:"土", 土:"水", 水:"火", 火:"金", 金:"木" };

const STEPS = [
  ["初之氣", "大寒～春分前（約 1/20–3/20）"],
  ["二之氣", "春分～小滿前（約 3/21–5/20）"],
  ["三之氣（司天）", "小滿～大暑前（約 5/21–7/22）"],
  ["四之氣", "大暑～秋分前（約 7/23–9/22）"],
  ["五之氣", "秋分～小雪前（約 9/23–11/21）"],
  ["終之氣（在泉）", "小雪～大寒前（約 11/22–1/19）"],
];

function stepIndexOf(month, day) {
  const md = month * 100 + day;
  if (md >= 120 && md < 321) return 0;
  if (md >= 321 && md < 521) return 1;
  if (md >= 521 && md < 723) return 2;
  if (md >= 723 && md < 923) return 3;
  if (md >= 923 && md < 1122) return 4;
  return 5;
}

export function analyzeWuyunYear(year, month = null, day = null) {
  const effYear = (month === 1 && day !== null && day < 20) ? year - 1 : year;
  const stem = STEMS[((effYear - 4) % 10 + 10) % 10];
  const branch = BRANCHES[((effYear - 4) % 12 + 12) % 12];
  const gz = stem + branch;
  const [yunEl, yunStr, yunOrgan, yunDesc, careTip] = SUIYUN[stem];
  const sitianIdx = SITIAN_BY_BRANCH[branch];
  const zaiquanIdx = (sitianIdx + 3) % 6;
  const sitian = GUEST_QI[sitianIdx];
  const zaiquan = GUEST_QI[zaiquanIdx];

  const tags = [];
  if (yunEl === sitian[1]) tags.push("天符（歲運與司天同氣，氣候效應明顯）");
  if (SUIHUI.has(gz)) tags.push("歲會（歲運與年支同氣）");
  if (yunEl === sitian[1] && SUIHUI.has(gz)) tags.push("太乙天符（三合為一）");
  if (yunStr === "太過" && yunEl === zaiquan[1]) tags.push("同天符");
  if (yunStr === "不及" && yunEl === zaiquan[1]) tags.push("同歲會");

  const activeStep = (month && day) ? stepIndexOf(month, day) : null;
  const sixSteps = STEPS.map(([label, range], idx) => {
    const guestIdx = ((sitianIdx - 2 + idx) % 6 + 6) % 6;
    const m = MAIN_QI[idx];
    const g = GUEST_QI[guestIdx];
    let rel = "主剋客（相逆・多變）";
    if (g[1] === m[1]) rel = "同氣（偏盛）";
    else if (GEN[g[1]] === m[1]) rel = "客生主（相得・順）";
    else if (GEN[m[1]] === g[1]) rel = "主生客（相得・洩）";
    else if (CTRL[g[1]] === m[1]) rel = "客剋主（不相得・宜防病）";
    return {
      label, range, mainQi: m[0], guestQi: g[0], relation: rel,
      active: activeStep === idx,
    };
  });

  return {
    year: effYear, gz,
    suiyun: `${yunEl}運${yunStr}`,
    yunEl, yunStr, yunOrgan, yunDesc, careTip,
    sitian: `${sitian[0]}（上半年主導・${sitian[2]}）`,
    zaiquan: `${zaiquan[0]}（下半年主導・${zaiquan[2]}）`,
    tags, sixSteps,
    currentStep: activeStep !== null ? sixSteps[activeStep] : null,
  };
}
