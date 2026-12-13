import assert from "node:assert/strict";
import { chineseCharts, readCivil } from "../engine.mjs";
import { dayMasters } from "./day-masters.mjs";
import { tenGods, tenGodRules } from "./ten-gods.mjs";
import { baziReading } from "./reading.mjs";

const at = (date,time = "02:00") => chineseCharts(readCivil(date,time),"女");
const flatten = ({summary,expanded}) => [...summary,...expanded];
const prose = cards => JSON.stringify(cards);
const lessonVoice = /月令如何取格|根氣與印比|成格與破格要一起查|得令、根氣與扶身是三件事|從[^。]{0,40}起推|先查[^。]{0,40}再看|仍須合看|適合對照上段一起看|才知道能保留多少/;

const example = at("1983-05-26");
assert.deepEqual(example.pillars.map(p => p.value), ["癸亥","丁巳","甲寅","乙丑"]);
const {summary,expanded} = baziReading(example);
assert.match(prose(summary[0]), /甲木日主.*參天大樹/);
assert.match(prose(summary[0]), /巳月丙食神當令.*月干丁傷官/);
assert.match(prose(summary[1]), /中和偏強.*甲寅本氣強根.*癸亥是雙印.*乙（劫財）/);
assert.match(prose(summary[2]), /命局偏燥.*降溫潤木/);
const clash = summary.find(card => card.title.includes("巳亥相沖"));
assert.match(clash.evidence, /年柱亥水（本氣壬水·偏印） × 月柱巳火（本氣丙火·食神）/);
assert.match(prose(clash), /水生木、木生火.*寅亥合.*巳害、刑/);
assert.match(clash.implication, /自己主導的小專案/);
assert.ok(expanded.some(card => card.title.startsWith("食傷配印")));
assert.ok(expanded.some(card => card.title.startsWith("寅巳六害")));
assert.ok(expanded.some(card => card.title.startsWith("寅巳相刑")));

const masters = new Set(), strengths = new Set(), climates = new Set(), outputs = new Set();
const groups = new Set(), months = new Set();
const started = Date.UTC(1981,0,1);
for (let offset = 0; offset < 730; offset++) {
  const date = new Date(started + offset * 86400000).toISOString().slice(0,10);
  const chart = at(date, offset % 2 ? "02:00" : "12:00");
  const reading = baziReading(chart);
  const cards = flatten(reading);
  const copy = prose(cards);
  masters.add(chart.pillars[2].value[0]);
  months.add(chart.pillars[1].value[1]);
  strengths.add(reading.summary[1].title.split("｜")[1]);
  climates.add(reading.summary[2].title.split("｜")[1]);
  for (const card of cards) {
    if (card.title.includes("相沖")) outputs.add(card.title.split("｜")[1].replace("相沖",""));
    for (const rule of tenGodRules) {
      if (card.title.startsWith(rule.name + "｜")) groups.add(rule.name);
    }
  }
  assert.doesNotMatch(copy, lessonVoice);
  assert.doesNotMatch(copy, /undefined|NaN/);
  assert.ok(cards.every(card => card.title && card.evidence && card.body));
}
assert.equal(masters.size,10);
assert.equal(Object.keys(dayMasters).length,10);
assert.equal(Object.keys(tenGods).length,10);
assert.deepEqual(new Set(tenGodRules.flatMap(rule => [...rule.left, ...rule.right])),new Set(Object.keys(tenGods)));
assert.equal(months.size,12);
assert.equal(strengths.size,4);
assert.equal(climates.size,3);
assert.equal(outputs.size,6);
assert.deepEqual(groups,new Set(tenGodRules.map(rule => rule.name)));

const alternative = at("1983-05-26","12:00");
const noonClash = flatten(baziReading(alternative)).find(card => card.title.includes("巳亥相沖"));
assert.match(prose(noonClash), /日柱寅本氣甲木·比肩可通關/);
const withoutRelief = at("1983-05-25","12:00");
const plainClash = flatten(baziReading(withoutRelief)).find(card => card.title.includes("巳亥相沖"));
assert.equal(plainClash.paragraphs.length,0);
assert.match(plainClash.implication,/短期試行方案/);

console.log("八字本命驗證通過：指定命盤、730 組實盤、十日主、十二月令、四種強弱、三種調候、六沖及全部十神組合。");
