import assert from "node:assert/strict";
import { ziweiReading, resolvePalaces, matchCombinations } from "./reading.mjs";
import { majorStars } from "./major-stars.mjs";
import { transformations } from "./transformations.mjs";
import { auxiliaries } from "./auxiliaries.mjs";
import { palaces } from "./palaces.mjs";

const sample = (...palaces) => ({ palaces });
const star = (name, brightness = "", mutagen = "") => ({ name, brightness, mutagen });
const palace = (name, earthlyBranch, majorStars = [], minorStars = [], extras = {}) =>
  ({ name, earthlyBranch, majorStars, minorStars, ...extras });
const match = chart => matchCombinations(resolvePalaces(chart)).map(rule => rule.id);
const cards = chart => { const { summary, details } = ziweiReading(chart); return [...summary, ...details]; };

const names = "紫微 天機 太陽 武曲 天同 廉貞 天府 太陰 貪狼 巨門 天相 天梁 七殺 破軍".split(" ");
assert.deepEqual(Object.keys(majorStars), names);
assert.deepEqual(Object.keys(transformations), names);
for (const name of names) {
  const { core, action, strength, blindSpot, brightness, contexts } = majorStars[name];
  assert.ok([core, action, strength, blindSpot, brightness.strong, brightness.effort, ...Object.values(contexts)]
    .every(value => typeof value === "string" && value.length > 8), name);
  for (const kind of ["祿", "權", "科", "忌"]) {
    const card = cards(sample(palace("命宮", "辰", [star(name, "旺", kind)])))[0];
    assert.ok(card.body.includes(transformations[name][kind]), name + kind);
    assert.ok(card.body.includes(brightness.strong) && !card.body.includes(brightness.effort), name);
  }
  assert.ok(cards(sample(palace("命宮", "辰", [star(name, "平")])))[0].body.includes(brightness.effort), name);
  assert.ok(!cards(sample(palace("命宮", "辰", [star(name, "得")])))[0].body.includes(brightness.effort), name);
}
assert.equal(new Set(Object.values(transformations).flatMap(Object.values)).size, 56);
assert.deepEqual(Object.keys(auxiliaries), "左輔 右弼 文昌 文曲 天魁 天鉞 擎羊 陀羅 火星 鈴星 地空 地劫 祿存 天馬".split(" "));

const example = sample(
  palace("福德", "午", [star("天梁")], [], { isBodyPalace: true }),
  palace("官祿", "申"),
  palace("夫妻", "寅", [star("天機", "得"), star("太陰", "旺")]),
  palace("命宮", "辰", [star("巨門", "陷", "權")]),
  palace("財帛", "子", [star("太陽", "陷")], [star("祿存")]),
  palace("遷移", "戌", [star("天同", "平")]),
);
const before = JSON.stringify(example);
const reading = cards(example);
const byTitle = title => reading.find(card => card.title === title);
assert.match(byTitle("性格與行動").body, /抓漏洞.*話語權/);
assert.match(byTitle("巨日互動").body, /站出來.*口碑/);
assert.match(byTitle("職涯與工作方式").evidence, /官祿申 無主星｜借夫妻寅 天機（得）、太陰（旺）/);
assert.match(byTitle("職涯與工作方式").body, /可塑性高.*合作夥伴或親密關係.*企劃.*幕後研究/);
assert.match(byTitle("天機、太陰的企劃與整合").body, /改流程.*算成本.*定案/);
assert.match(byTitle("巨門與天同的內外反差").body, /外人初見.*溫和/);
assert.match(byTitle("財帛同宮輔曜").paragraphs[0].body, /長期信用.*謹慎守成.*休息/);
assert.match(byTitle("命宮會照與外部協作").evidence, /財帛子 祿存（三合）/);
assert.match(byTitle("身宮與成熟後的重心").body, /生活質感.*精神空間.*內在成就感/);
assert.ok(!byTitle("日月並明") && !byTitle("日月反背") && !byTitle("機月同梁"));
assert.equal(JSON.stringify(example), before);

const borrowed = sample(palace("命宮", "子"), palace("遷移", "午", [star("太陰", "陷", "忌")]));
const [projection, original] = resolvePalaces(borrowed);
assert.equal(projection.stars[0].source, original.palace);
assert.equal(projection.stars[0].mutagen, "忌");
assert.equal(projection.stars[0].brightness, "陷");
assert.ok(projection.stars[0].borrowed && !original.stars[0].borrowed);
assert.deepEqual(resolvePalaces(sample(palace("命宮", "子"), palace("遷移", "午")))[0].stars, []);
assert.deepEqual(resolvePalaces(sample(palace("命宮", "子"), palace("福德", "申", [star("太陰")])))[0].stars, []);

const quartet = (names, tiers = []) => sample(...["命宮", "財帛", "官祿", "遷移"].map((name, i) =>
  palace(name, "子辰申午"[i], names[i] ? [star(names[i], tiers[i])] : [])));
for (const [group, id] of [
  [["天機", "天梁", "太陰", "天同"], "planner-moon-companion-beam"],
  [["七殺", "破軍", "貪狼"], "kill-break-wolf"],
  [["紫微", "天相", "天府"], "emperor-treasury-minister"],
]) {
  assert.ok(match(quartet(group)).includes(id), id);
  assert.ok(!match(quartet(group.slice(0, -1))).includes(id), id);
  assert.ok(!match(quartet([null, ...group.slice(1)])).includes(id), id);
}
assert.ok(match(quartet(["太陽", "太陰"], ["廟", "旺"])).includes("luminaries-bright"));
assert.ok(match(quartet(["太陽", "太陰"], ["陷", "陷"])).includes("luminaries-dim"));
assert.ok(!match(quartet(["太陽", "太陰"], ["平", "陷"])).includes("luminaries-dim"));
assert.ok(!match(quartet(["太陽", "太陰"], ["得", "旺"])).includes("luminaries-bright"));
assert.ok(!match(quartet(["太陽", "太陰"], ["廟", "旺"])).includes("luminaries"));
assert.ok(!match(sample(palace("命宮", "子", [star("巨門")]), palace("夫妻", "寅", [star("太陽")]),
  palace("官祿", "申"))).includes("giant-sun"));

for (const name of Object.keys(palaces)) {
  const card = cards(sample(palace(name, "子", [], [], { isBodyPalace: true })))
    .find(item => item.title === "身宮與成熟後的重心");
  assert.equal(card.body, palaces[name].bodyFocus + "。");
}
for (const name of Object.keys(auxiliaries)) {
  const chart = sample(palace("命宮", "子", [star("紫微")], [star(name)]),
    palace("財帛", "辰", [star("武曲")], [], { adjectiveStars: [star(name), star(name)] }),
    palace("夫妻", "寅", [], [star(name)]));
  const result = cards(chart);
  const same = result.find(card => card.title === "命宮同宮輔曜");
  const aspect = result.find(card => card.title === "命宮會照與外部協作");
  assert.equal(same.paragraphs.length, 1);
  assert.equal(aspect.paragraphs.length, 1);
  assert.ok(same.paragraphs[0].body.includes("定方向與分派責任"));
  assert.ok(same.paragraphs[0].body.endsWith(auxiliaries[name].same + "。"));
  assert.ok(aspect.paragraphs[0].body.endsWith(auxiliaries[name].aspect + "。"));
  assert.ok(!aspect.evidence.includes("夫妻"));
}
const prose = reading.flatMap(card => [card.body, ...card.paragraphs?.map(p => p.body) ?? []]).join("\n");
assert.doesNotMatch(prose, /先看.{0,25}再看|綜合評估|一起讀|提供.{0,20}線索|避免把祿|起讀|undefined/);
console.log("Passed: 14 major stars, 56 transformations, borrowing and source positions, named patterns, 14 auxiliaries, 12 body palaces, supplied reading.");
