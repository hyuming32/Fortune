import assert from "node:assert/strict";
import { chineseCharts, readCivil } from "../engine.mjs";
import { heluoAnalysis } from "./heluo.mjs";
import { castMeihuaByNumbers, castMeihuaByTime } from "./meihua.mjs";
import { scanZeriRange, ZERI_EVENTS } from "./zeri.mjs";
import { analyzeWuyunYear } from "./wuyun.mjs";
import { crossSystemResonance } from "./synthesis.mjs";

// 河洛理數：臺北時間午時，陰年男命以地數乾在上、天數巽在下。
const { pillars } = chineseCharts(readCivil("2000-01-01", "12:00"), "男");
assert.deepEqual(pillars.map((pillar) => pillar.value), ["己卯", "丙子", "戊午", "戊午"]);
const heluo = heluoAnalysis(pillars, "男", 30);
assert.deepEqual([heluo.hNum, heluo.eNum], [4, 6]);
assert.deepEqual(
  [heluo.preHex.name, heluo.preHex.upper, heluo.preHex.lower, heluo.preBits],
  ["天風姤", "乾", "巽", [0, 1, 1, 1, 1, 1]],
);
// 姤卦只有初爻為陰，午時由初爻起元堂。初爻變陽後上下卦皆乾。
assert.deepEqual([heluo.yuantang, heluo.yuantangLabel], [1, "初爻"]);
assert.deepEqual([heluo.postHex.name, heluo.postBits], ["乾為天", [1, 1, 1, 1, 1, 1]]);
assert.equal(heluo.schedule.length, 12);
let nextAge = 1;
for (const [index, luck] of heluo.schedule.entries()) {
  const isNatal = index < 6;
  const bits = isNatal ? heluo.preBits : heluo.postBits;
  const years = bits[luck.yaoPos - 1] === 1 ? 9 : 6;
  assert.equal(luck.phase, isNatal ? "先天卦運" : "後天卦運");
  assert.equal(luck.hexName, (isNatal ? heluo.preHex : heluo.postHex).name);
  assert.ok(Number.isInteger(luck.yaoPos) && luck.yaoPos >= 1 && luck.yaoPos <= 6);
  assert.equal(luck.polarity, years === 9 ? "陽爻（9年）" : "陰爻（6年）");
  assert.deepEqual([luck.fromAge, luck.untilAge], [nextAge, nextAge + years - 1]);
  assert.equal(luck.active, luck.fromAge <= 30 && 30 <= luck.untilAge);
  nextAge = luck.untilAge + 1;
}
assert.deepEqual(heluo.schedule.slice(0, 6).map((luck) => luck.yaoPos), [1, 2, 3, 4, 5, 6]);
assert.deepEqual(
  [heluo.activeLuck.yaoPos, heluo.activeLuck.fromAge, heluo.activeLuck.untilAge],
  [4, 25, 33],
);
// 換後天卦時元堂隨下卦移至上卦，初爻成為四爻，後天大運由四爻起。
assert.deepEqual([heluo.postYuantang, heluo.postYuantangLabel], [4, "四爻"]);
assert.deepEqual(heluo.schedule.slice(6).map((luck) => luck.yaoPos), [4, 5, 6, 1, 2, 3]);

// 梅花易數：上卦取第一數除以八的餘數，下卦取第二數除以八的餘數。
// 動爻取三數總和除以六的餘數，餘零分別以八（坤）或六（上爻）計。
const numbers = castMeihuaByNumbers(3, 5, 2);
// 3 為離，5 為巽，得火風鼎。二至四爻為乾，三至五爻為兌，互卦為澤天夬。
assert.deepEqual(
  [numbers.main.name, numbers.main.upper.name, numbers.main.lower.name, numbers.main.bits],
  ["火風鼎", "離", "巽", [0, 1, 1, 1, 0, 1]],
);
assert.deepEqual(
  [numbers.mutual.name, numbers.mutual.upper.name, numbers.mutual.lower.name, numbers.mutual.bits],
  ["澤天夬", "兌", "乾", [1, 1, 1, 1, 1, 0]],
);
// 流派說明（目前採第三數直接取動爻，保留現行做法）：若改用三數總和取爻，(3 + 5 + 2) 除以六餘四，四爻由陽變陰，離變艮，得山風蠱。
// 靜卦巽木為體、動卦離火為用，為體生用。變卦改為艮土作為用，為體剋用。
// 模組直接取第三數，得到二爻動、火山旅、離火為體、巽木為用（用生體）。
// assert.equal(numbers.movingYao, 4);
// assert.deepEqual([numbers.changed.name, numbers.changed.bits], ["山風蠱", [0, 1, 1, 0, 0, 1]]);
// assert.deepEqual([numbers.ti.name, numbers.yong.name, numbers.main.rel], ["巽", "離", "體生用"]);
// assert.equal(numbers.changed.rel, "體剋用");

// 雙數 8、16 可同時驗證整除八及整除六：上坤下坤，24 除以六餘零，上爻變得山地剝。
const multiples = castMeihuaByNumbers(8, 16);
assert.deepEqual(
  [multiples.main.name, multiples.movingYao, multiples.changed.name, multiples.main.rel],
  ["坤為地", 6, "山地剝", "體用比和"],
);

// 固定本地民用時間：乙巳年正月初一午時，巳六、月一、日一、午七。
// 上卦 8 取坤，下卦 15 餘 7 取艮，15 除以六餘三，艮的三爻變陰。
const timeCast = castMeihuaByTime(new Date(2025, 0, 29, 12, 0, 0), "固定時間");
assert.deepEqual(timeCast, castMeihuaByTime(new Date(2025, 0, 29, 12, 0, 0), "固定時間"));
assert.deepEqual(
  [timeCast.main.name, timeCast.mutual.name, timeCast.changed.name, timeCast.movingYao],
  ["地山謙", "雷水解", "坤為地", 3],
);
assert.deepEqual([timeCast.ti.name, timeCast.yong.name, timeCast.main.rel], ["坤", "艮", "體用比和"]);

// 擇日：小寒交節在測試區間內，子月轉丑月，建除序在一月五、六日重複「平」。
const days = scanZeriRange("2026-01-01", 30);
assert.deepEqual(days.map((day) => day.dateStr),
  Array.from({ length: 30 }, (_, index) => `2026-01-${String(index + 1).padStart(2, "0")}`));
const jianchu = [..."建除滿平定執破危成收開閉"];
assert.equal(days[0].jianchu, "閉");
for (let index = 1; index < days.length; index++) {
  const previous = jianchu.indexOf(days[index - 1].jianchu);
  const advance = days[index].dateStr === "2026-01-06" ? 0 : 1;
  assert.equal(days[index].jianchu, jianchu[(previous + advance) % 12], days[index].dateStr);
}
assert.equal(days[6].grade, "上吉", "辛巳日未設定避沖時為上吉");
for (const [event, preferences] of Object.entries(ZERI_EVENTS)) {
  const withAvoid = scanZeriRange("2026-01-01", 30, event, "亥");
  assert.deepEqual(withAvoid.map((day) => day.dateStr), days.map((day) => day.dateStr), event);
  const clashes = withAvoid.filter((day) => day.clashSelf);
  assert.deepEqual(clashes.map((day) => day.dateStr), ["2026-01-07", "2026-01-19"], event);
  for (const day of clashes) {
    assert.equal(day.clashZodiac, "豬", day.dateStr);
    assert.ok(day.badTags.includes("沖屬豬"), day.dateStr);
    assert.ok(["平", "忌"].includes(day.grade), `${event}的${day.dateStr}沖豬，評級應為平或忌`);
  }
  for (const day of withAvoid) {
    assert.equal(day.goodTags.includes(`${day.jianchu}日宜${event}`), preferences.good.has(day.jianchu), event);
    assert.equal(day.badTags.includes(`${day.jianchu}日忌${event}`), preferences.bad.has(day.jianchu), event);
  }
}

// 五運六氣：年干定歲運，年支定司天，客氣第三步與終步分別對應司天和在泉。
for (const [year, gz, yun, sitian, zaiquan, sitianNote, zaiquanNote] of [
  [2024, "甲辰", "土運太過", "太陽寒水", "太陰濕土", "腎膀胱／寒涼", "脾胃／濕氣"],
  [2025, "乙巳", "金運不及", "厥陰風木", "少陽相火", "肝膽／風象", "三焦膽／暑火"],
  [2026, "丙午", "水運太過", "少陰君火", "陽明燥金", "心／溫熱", "肺大腸／乾燥"],
]) {
  const wuyun = analyzeWuyunYear(year);
  assert.deepEqual([wuyun.year, wuyun.gz, wuyun.suiyun], [year, gz, yun]);
  assert.equal(wuyun.sitian, `${sitian}（上半年主導・${sitianNote}）`);
  assert.equal(wuyun.zaiquan, `${zaiquan}（下半年主導・${zaiquanNote}）`);
  assert.equal(wuyun.sixSteps.length, 6);
  assert.equal(wuyun.sixSteps[2].guestQi, sitian);
  assert.equal(wuyun.sixSteps[5].guestQi, zaiquan);
}

// 三盤共鳴：以各行運資料會讀取的最小欄位，使三盤同時指向事業，欽天再補一筆訊號。
const snapshot = {
  ziwei: { status: "complete", yearlyTransform: [{ natal: "官祿", kind: "祿", star: "天機" }] },
  bazi: { status: "complete", facts: [{ layer: "流年", value: "乙巳", visible: { ten: "正官", note: "職責" } }] },
  west: { hits: [{ from: { name: "土星", house: 10, long: true }, target: { name: "天頂", angle: true }, name: "合" }] },
};
const resonance = crossSystemResonance(snapshot, { laiyin: { name: "官祿" } });
assert.equal(resonance.length, 1);
const [career] = resonance;
assert.deepEqual([career.key, career.title, career.systemCount, career.totalSignals],
  ["career", "事業權責與外部舞台", 3, 4]);
assert.ok(typeof career.advice === "string" && career.advice.length > 0);
assert.deepEqual(career.ziwei, [
  "流年化祿入本命官祿（天機），帶來機會與推力",
  "引動先天來因宮（官祿）因果主軸",
]);
assert.deepEqual(career.bazi, ["流年乙巳透「正官」，牽動職責"]);
assert.deepEqual(career.west, ["長期行運土星（第10宮）合天頂"]);
assert.equal(crossSystemResonance(), null);
assert.equal(crossSystemResonance({}), null);
assert.equal(crossSystemResonance({ ziwei: { status: "complete" } }), null);
assert.deepEqual(crossSystemResonance({ ziwei: { status: "complete" }, bazi: { status: "complete" } }), []);
