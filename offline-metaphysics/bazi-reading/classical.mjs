import { dayMasters, elementCycle } from "./day-masters.mjs";

const STEMS = "甲乙丙丁戊己庚辛壬癸";
const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";

// 《窮通寶鑑》十干 × 十二月第一調候用神與輔助用神
const QIONGTONG = {
  甲: { 寅:["丙","癸"], 卯:["庚","丙"], 辰:["庚","丁"], 巳:["癸","庚"], 午:["癸","丁"], 未:["癸","庚"], 申:["庚","丁"], 酉:["庚","丁"], 戌:["庚","甲"], 亥:["庚","丁"], 子:["丁","庚"], 丑:["丁","庚"] },
  乙: { 寅:["丙","癸"], 卯:["丙","癸"], 辰:["癸","丙"], 巳:["癸","丙"], 午:["癸","丙"], 未:["癸","丙"], 申:["丙","癸"], 酉:["癸","丙"], 戌:["癸","辛"], 亥:["丙","戊"], 子:["丙","戊"], 丑:["丙","戊"] },
  丙: { 寅:["壬","庚"], 卯:["壬","己"], 辰:["壬","甲"], 巳:["壬","庚"], 午:["壬","庚"], 未:["壬","庚"], 申:["壬","戊"], 酉:["壬","癸"], 戌:["甲","壬"], 亥:["甲","戊"], 子:["壬","戊"], 丑:["壬","甲"] },
  丁: { 寅:["甲","庚"], 卯:["庚","甲"], 辰:["甲","庚"], 巳:["甲","庚"], 午:["壬","庚"], 未:["甲","壬"], 申:["甲","庚"], 酉:["甲","庚"], 戌:["甲","庚"], 亥:["甲","庚"], 子:["甲","庚"], 丑:["甲","庚"] },
  戊: { 寅:["丙","甲"], 卯:["丙","甲"], 辰:["甲","丙"], 巳:["甲","癸"], 午:["壬","甲"], 未:["癸","丙"], 申:["丙","癸"], 酉:["丙","癸"], 戌:["甲","丙"], 亥:["甲","丙"], 子:["丙","甲"], 丑:["丙","甲"] },
  己: { 寅:["丙","癸"], 卯:["甲","癸"], 辰:["丙","癸"], 巳:["癸","丙"], 午:["癸","丙"], 未:["癸","丙"], 申:["丙","癸"], 酉:["丙","癸"], 戌:["甲","丙"], 亥:["丙","甲"], 子:["丙","甲"], 丑:["丙","甲"] },
  庚: { 寅:["戊","丙"], 卯:["丁","甲"], 辰:["甲","丁"], 巳:["壬","戊"], 午:["壬","癸"], 未:["丁","甲"], 申:["丁","甲"], 酉:["丁","甲"], 戌:["甲","壬"], 亥:["丁","丙"], 子:["丁","丙"], 丑:["丙","丁"] },
  辛: { 寅:["己","壬"], 卯:["壬","甲"], 辰:["壬","甲"], 巳:["壬","甲"], 午:["壬","己"], 未:["壬","庚"], 申:["壬","甲"], 酉:["壬","甲"], 戌:["壬","甲"], 亥:["壬","丙"], 子:["丙","壬"], 丑:["丙","壬"] },
  壬: { 寅:["庚","丙"], 卯:["戊","辛"], 辰:["甲","庚"], 巳:["壬","辛"], 午:["癸","庚"], 未:["辛","甲"], 申:["戊","丁"], 酉:["甲","庚"], 戌:["甲","丙"], 亥:["戊","丙"], 子:["戊","丙"], 丑:["丙","丁"] },
  癸: { 寅:["辛","丙"], 卯:["庚","己"], 辰:["丙","辛"], 巳:["辛","壬"], 午:["庚","壬"], 未:["庚","壬"], 申:["丁","甲"], 酉:["辛","丙"], 戌:["辛","甲"], 亥:["庚","戊"], 子:["丙","辛"], 丑:["丙","丁"] },
};

const SHUN_YONG = new Set(["正官", "正財", "偏財", "正印", "偏印", "食神"]);
const NI_YONG = new Set(["七殺", "傷官", "劫財", "比肩"]);

// 依《子平真詮》月令取格法判定格局
export function determinePattern(pillars, master) {
  const month = pillars[1];
  const monthBranch = month.branch;
  const visibleStems = [pillars[0].stem, pillars[1].stem, pillars[3].stem];
  const mainHidden = month.hidden[0];

  // 先檢建祿、月劫／陽刃（月令本氣為日主同五行）
  if (mainHidden.ten === "比肩") {
    return {
      name: "建祿格",
      mode: "月令比劫（宜外取財官食傷為用）",
      basis: `${monthBranch}月本氣${mainHidden.stem}為日主比肩`,
    };
  }
  if (mainHidden.ten === "劫財") {
    const isYangDay = STEMS.indexOf(master) % 2 === 0;
    const isYangRen = isYangDay && "卯午酉子".includes(monthBranch);
    return {
      name: isYangRen ? "陽刃格" : "月劫格",
      mode: "逆用（喜官殺制刃或食傷洩秀）",
      basis: `${monthBranch}月本氣${mainHidden.stem}為劫財`,
    };
  }

  // 本氣透干優先，次取中餘氣透干（排除比劫），皆不透則取月令本氣
  const transparent = month.hidden.find(
    (h) => visibleStems.includes(h.stem) && h.ten !== "比肩" && h.ten !== "劫財",
  );
  const chosen = transparent || mainHidden;
  const ten = chosen.ten;
  const isShun = SHUN_YONG.has(ten);
  return {
    name: `${ten}格`,
    mode: isShun ? "順用（護衛用神、相生相成）" : "逆用（制化有情、以煞化權）",
    basis: transparent
      ? `${monthBranch}月藏干${chosen.stem}（${ten}）透出天干`
      : `${monthBranch}月藏干不透，取本氣${chosen.stem}（${ten}）立格`,
  };
}

// 綜合《子平真詮》《窮通寶鑑》《滴天髓》產出喜用神與最忌五行
export function synthesizeBaziClassical(pillars, structure, commander) {
  const master = pillars[2].stem;
  const monthBranch = pillars[1].branch;
  const masterElement = dayMasters[master].element;
  const idx = elementCycle.indexOf(masterElement);
  const el = {
    same: elementCycle[idx],               // 比劫
    output: elementCycle[(idx + 1) % 5],   // 食傷
    wealth: elementCycle[(idx + 2) % 5],   // 財星
    officer: elementCycle[(idx + 3) % 5],  // 官殺
    seal: elementCycle[(idx + 4) % 5],     // 印星
  };

  const pattern = determinePattern(pillars, master);
  const [qtPrimary, qtAssist] = QIONGTONG[master]?.[monthBranch] ?? ["", ""];
  const qtPrimaryEl = qtPrimary ? dayMasters[qtPrimary].element : "";
  const qtAssistEl = qtAssist ? dayMasters[qtAssist].element : "";

  // 檢查調候字是否已在原局出現
  const allVisible = pillars.map((p) => p.stem);
  const allHidden = pillars.flatMap((p) => p.hidden.map((h) => h.stem));
  const qtStatus = !qtPrimary
    ? "中和"
    : allVisible.includes(qtPrimary)
      ? `第一調候「${qtPrimary}${qtPrimaryEl}」已透天干，調候得力`
      : allHidden.includes(qtPrimary)
        ? `第一調候「${qtPrimary}${qtPrimaryEl}」藏於地支，宜歲運透出引動`
        : `原局未見「${qtPrimary}${qtPrimaryEl}」，宜借歲運或環境補足${qtPrimaryEl}氣`;

  // 依身強弱 + 氣候調候綜合定喜用與最忌
  const strong = structure.strength === "身強" || structure.strength === "中和偏強";
  const favorableSet = new Set();
  const unfavorableSet = new Set();

  // 氣候優先調候
  if (structure.preference) {
    favorableSet.add(structure.preference);
    unfavorableSet.add(structure.preference === "水" ? "火" : "水");
  }
  if (qtPrimaryEl && (structure.preference || qtPrimaryEl === structure.preference)) {
    favorableSet.add(qtPrimaryEl);
  }

  // 扶抑取用
  if (strong) {
    // 身強喜洩耗剋（食傷、財、官殺）
    for (const e of [el.output, el.wealth, el.officer]) {
      if (!unfavorableSet.has(e)) favorableSet.add(e);
    }
    for (const e of [el.same, el.seal]) {
      if (!favorableSet.has(e)) unfavorableSet.add(e);
    }
  } else {
    // 身弱喜生扶（印、比劫）
    for (const e of [el.seal, el.same]) {
      if (!unfavorableSet.has(e)) favorableSet.add(e);
    }
    for (const e of [el.officer, el.wealth, el.output]) {
      if (!favorableSet.has(e)) unfavorableSet.add(e);
    }
  }

  const favorable = [...favorableSet].slice(0, 3);
  const unfavorable = [...unfavorableSet].filter((e) => !favorable.includes(e)).slice(0, 2);

  // 補充病藥一句話
  let medicineNote = "";
  if (structure.preference === "水") {
    medicineNote = `原局偏燥（火旺耗金／炙局），以「水」為第一調候藥神，潤局降溫兼通關；若再逢燥火厚土，易覺心浮氣躁或壓力放大。`;
  } else if (structure.preference === "火") {
    medicineNote = `原局偏寒，以「火」為第一暖局藥神，溫養生機並啟動行動力；若再逢陰寒重水，宜主動爭取外部推力與暖色環境。`;
  } else if (strong) {
    medicineNote = `日主${structure.strength}、氣勢充足，重點在「疏通與變現」，喜${favorable.join("、")}把能量轉為作品、財富或職權。`;
  } else {
    medicineNote = `日主${structure.strength}，重點在「補根與借力」，喜${favorable.join("、")}累積資源、方法與靠山，忌過度分散戰線。`;
  }

  return {
    pattern,
    commander,
    qiongtong: { primary: qtPrimary, primaryEl: qtPrimaryEl, assist: qtAssist, assistEl: qtAssistEl, status: qtStatus },
    favorable,
    unfavorable,
    medicineNote,
  };
}
