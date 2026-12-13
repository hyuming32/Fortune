// 《協紀辨方書》個人化黃道擇日與良辰掃描引擎
import lunar from "lunar-javascript";

const BRANCHES = [..."子丑寅卯辰巳午未申酉戌亥"];
export const BRANCH_TO_ZODIAC = {
  子:"鼠", 丑:"牛", 寅:"虎", 卯:"兔", 辰:"龍", 巳:"蛇",
  午:"馬", 未:"羊", 申:"猴", 酉:"雞", 戌:"狗", 亥:"豬",
};
const BRANCH_CLASH = {
  子:"午", 午:"子", 丑:"未", 未:"丑", 寅:"申", 申:"寅",
  卯:"酉", 酉:"卯", 辰:"戌", 戌:"辰", 巳:"亥", 亥:"巳",
};
const JIANCHU_12 = ["建", "除", "滿", "平", "定", "執", "破", "危", "成", "收", "開", "閉"];
const HUANGDAO_12 = [
  ["青龍", true], ["明堂", true], ["天刑", false], ["朱雀", false],
  ["金匱", true], ["天德", true], ["白虎", false], ["玉堂", true],
  ["天牢", false], ["玄武", false], ["司命", true], ["勾陳", false],
];
const QINGLONG_START = {
  寅:"子", 申:"子", 卯:"寅", 酉:"寅", 辰:"辰", 戌:"辰",
  巳:"午", 亥:"午", 午:"申", 子:"申", 未:"戌", 丑:"戌",
};
const TIANDE_MAP = {
  寅:"丁", 卯:"申", 辰:"壬", 巳:"辛", 午:"亥", 未:"甲",
  申:"癸", 酉:"寅", 戌:"丙", 亥:"乙", 子:"巳", 丑:"庚",
};
const YUEDE_MAP = {
  寅:"丙", 午:"丙", 戌:"丙", 申:"壬", 子:"壬", 辰:"壬",
  亥:"甲", 卯:"甲", 未:"甲", 巳:"庚", 酉:"庚", 丑:"庚",
};
const SANSHA_MAP = {
  申:"巳午未", 子:"巳午未", 辰:"巳午未",
  寅:"亥子丑", 午:"亥子丑", 戌:"亥子丑",
  巳:"寅卯辰", 酉:"寅卯辰", 丑:"寅卯辰",
  亥:"申酉戌", 卯:"申酉戌", 未:"申酉戌",
};
export const ZERI_EVENTS = {
  通用: { good: new Set(["成","開","定","滿","除","執"]), bad: new Set(["破","閉"]) },
  開業: { good: new Set(["開","成","滿","定"]), bad: new Set(["破","閉","收","危"]) },
  簽約: { good: new Set(["成","定","開","執","滿"]), bad: new Set(["破","閉","危"]) },
  搬家: { good: new Set(["成","開","定","除","滿"]), bad: new Set(["破","閉","危","建"]) },
  嫁娶: { good: new Set(["成","定","滿","開","除"]), bad: new Set(["破","閉","危","執"]) },
  動土: { good: new Set(["定","成","開","執","除"]), bad: new Set(["破","閉","建","危"]) },
  出行: { good: new Set(["開","成","除","滿","定"]), bad: new Set(["破","閉","危"]) },
};
const HOUR_RANGES = {
  子:"23-01", 丑:"01-03", 寅:"03-05", 卯:"05-07", 辰:"07-09", 巳:"09-11",
  午:"11-13", 未:"13-15", 申:"15-17", 酉:"17-19", 戌:"19-21", 亥:"21-23",
};
const FOUR_LI_JUE_NEXT = new Set(["立春", "立夏", "立秋", "立冬", "春分", "夏至", "秋分", "冬至"]);
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

function goodHoursForDay(dayBranch, avoidBranch) {
  const startIdx = BRANCHES.indexOf(QINGLONG_START[dayBranch]);
  const list = [];
  for (let i = 0; i < 12; i++) {
    const br = BRANCHES[(startIdx + i) % 12];
    const [god, isYellow] = HUANGDAO_12[i];
    if (!isYellow) continue;
    if (avoidBranch && BRANCH_CLASH[br] === avoidBranch) continue;
    list.push(`${br}時(${HOUR_RANGES[br]}・${god})`);
  }
  return list;
}

export function scanZeriRange(startDateStr, days = 30, eventType = "通用", avoidBranch = "") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDateStr);
  if (!m) return [];
  const startUtc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const pref = ZERI_EVENTS[eventType] || ZERI_EVENTS["通用"];
  const results = [];

  for (let offset = 0; offset < days; offset++) {
    const cur = new Date(startUtc + offset * 86400000);
    const y = cur.getUTCFullYear(), mo = cur.getUTCMonth() + 1, d = cur.getUTCDate();
    const dateStr = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const weekday = WEEKDAYS[cur.getUTCDay()];

    const solar = lunar.Solar.fromYmdHms(y, mo, d, 12, 0, 0);
    const lun = solar.getLunar();
    const yearGZ = lun.getYearInGanZhiExact();
    const monthGZ = lun.getMonthInGanZhiExact();
    const dayGZ = lun.getDayInGanZhi();
    const yearBranch = yearGZ[1];
    const monthBranch = monthGZ[1];
    const dayStem = dayGZ[0], dayBranch = dayGZ[1];

    // 建除十二神
    const jcIdx = (BRANCHES.indexOf(dayBranch) - BRANCHES.indexOf(monthBranch) + 12) % 12;
    const jianchu = JIANCHU_12[jcIdx];

    // 十二黃黑道
    const qlStart = BRANCHES.indexOf(QINGLONG_START[monthBranch]);
    const hdIdx = (BRANCHES.indexOf(dayBranch) - qlStart + 12) % 12;
    const [huangdaoGod, isHuangdao] = HUANGDAO_12[hdIdx];

    // 貴人吉神
    const goodTags = [];
    if (isHuangdao) goodTags.push(`${huangdaoGod}黃道`);
    if (TIANDE_MAP[monthBranch] === dayStem || TIANDE_MAP[monthBranch] === dayBranch) goodTags.push("天德貴人");
    if (YUEDE_MAP[monthBranch] === dayStem) goodTags.push("月德貴人");
    if (pref.good.has(jianchu)) goodTags.push(`${jianchu}日宜${eventType}`);

    // 大凶與避沖檢核
    const badTags = [];
    if (BRANCH_CLASH[dayBranch] === yearBranch) badTags.push("歲破");
    if (BRANCH_CLASH[dayBranch] === monthBranch) badTags.push("月破");
    if ((SANSHA_MAP[monthBranch] || "").includes(dayBranch)) badTags.push("月三煞");
    if (pref.bad.has(jianchu)) badTags.push(`${jianchu}日忌${eventType}`);

    // 檢四離四絕（隔日為四立或二分二至）
    const nextCur = new Date(startUtc + (offset + 1) * 86400000);
    const nextJieQi = lunar.Solar.fromYmd(nextCur.getUTCFullYear(), nextCur.getUTCMonth() + 1, nextCur.getUTCDate()).getLunar().getJieQi();
    if (FOUR_LI_JUE_NEXT.has(nextJieQi)) badTags.push(`四離四絕（翌日${nextJieQi}）`);

    // 沖命主生肖
    const clashSelf = !!(avoidBranch && BRANCH_CLASH[dayBranch] === avoidBranch);
    if (clashSelf) badTags.push(`沖屬${BRANCH_TO_ZODIAC[avoidBranch]}`);

    // 評分
    let score = 50;
    if (isHuangdao) score += 20; else score -= 8;
    if (pref.good.has(jianchu)) score += 18;
    if (pref.bad.has(jianchu)) score -= 25;
    if (goodTags.includes("天德貴人")) score += 12;
    if (goodTags.includes("月德貴人")) score += 10;
    if (badTags.includes("歲破") || badTags.includes("月破")) score -= 45;
    if (badTags.includes("月三煞")) score -= 22;
    if (badTags.some((t) => t.startsWith("四離四絕"))) score -= 35;
    if (clashSelf) score -= 50;

    const grade = score >= 85 ? "上吉" : score >= 68 ? "吉" : score >= 45 ? "平" : "忌";
    const lunarLabel = `${lun.getMonthInChinese()}月${lun.getDayInChinese()}`;
    results.push({
      dateStr, weekday, lunarLabel, dayGZ,
      clashZodiac: BRANCH_TO_ZODIAC[BRANCH_CLASH[dayBranch]],
      jianchu, huangdaoGod, isHuangdao,
      goodTags, badTags, clashSelf, score, grade,
      goodHours: goodHoursForDay(dayBranch, avoidBranch),
    });
  }
  return results;
}
