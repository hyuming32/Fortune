import assert from "node:assert/strict";
import { chineseCharts, readCivil, resolveTimeZone, sites, westernChart } from "./engine.mjs";

const inZone = (day,time,zone) => readCivil(day,time,resolveTimeZone(zone));
const iso = (day,time,zone) => inZone(day,time,zone).toISOString();

assert.equal(iso("2000-01-01","12:00","Asia/Tokyo"),"2000-01-01T03:00:00.000Z");
assert.equal(iso("2000-01-01","12:00","+05:45"),"2000-01-01T06:15:00.000Z");
assert.equal(iso("2000-01-01","00:15","UTC+14:00"),"1999-12-31T10:15:00.000Z");
assert.equal(iso("2000-01-01","23:45","-12:00"),"2000-01-02T11:45:00.000Z");
assert.throws(()=>resolveTimeZone("Pacific/Invalid"),/無法識別/);
assert.throws(()=>resolveTimeZone("+14:30"),/時差/);
assert.throws(()=>iso("2026-03-08","02:30","America/New_York"),/往前跳/);
assert.throws(()=>iso("2026-11-01","01:30","America/New_York"),/出現兩次/);
assert.equal(iso("2026-11-01","01:30","-04:00"),"2026-11-01T05:30:00.000Z");
assert.equal(iso("2026-11-01","01:30","-05:00"),"2026-11-01T06:30:00.000Z");
assert.equal(iso("2026-07-04","12:00","America/New_York"),"2026-07-04T16:00:00.000Z");
assert.equal(iso("2026-01-04","12:00","America/New_York"),"2026-01-04T17:00:00.000Z");

const taiwan = chineseCharts(readCivil("2000-01-01","23:30"),"男");
const nyZone = resolveTimeZone("America/New_York");
const nyDate = readCivil("2000-01-01","23:30",nyZone);
const ny = chineseCharts(nyDate,"男",nyZone);
assert.equal(nyDate.toISOString(),"2000-01-02T04:30:00.000Z");
assert.equal(ny.ziwei.lunarDate,taiwan.ziwei.lunarDate);
assert.deepEqual(ny.pillars.slice(2),taiwan.pillars.slice(2));

const la = resolveTimeZone("America/Los_Angeles");
for (const [clock,year] of [["12:02","乙巳"],["12:03","丙午"]]) {
  assert.equal(chineseCharts(readCivil("2026-02-03",clock,la),"女",la).pillars[0].value,year);
}
const tokyo = westernChart(nyDate,[35.6762,139.6503]);
const changhua = westernChart(nyDate,sites.彰化);
const arctic = westernChart(nyDate,[69.6492,18.9553]);
assert.equal(changhua.houseSystem,"Placidus 宮制");
assert.equal(tokyo.points[0].lon,changhua.points[0].lon);
assert.notEqual(tokyo.asc,changhua.asc);
assert.equal(arctic.houseSystem,"等宮制");
assert.ok(arctic.cusps.every((c,i)=>Math.abs((arctic.cusps[(i+1)%12]-c+360)%360-30)<1e-8));
assert.ok([tokyo,changhua,arctic].every(chart=>chart.points.every(p=>p.house>=1&&p.house<=12)));

console.log("Passed: time zones, UTC offsets, DST gaps and folds, international date boundaries, calendrical terms, local natal date, and polar houses.");
