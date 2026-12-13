import assert from "node:assert/strict";
import { chineseCharts, westernChart, houseOf, sites } from "../engine.mjs";
import { queryStamp, changeYear, ymd, clock } from "./calendar.mjs";
import { ziweiTimeline, ziweiAt } from "./ziwei.mjs";
import { convertStart, baziTimeline, layerInteractions, baziAt } from "./bazi.mjs";
import { fitTransit, transitsAt } from "./transit.mjs";

const birth=queryStamp("2000-01-01","12:00");
const male=chineseCharts(new Date(birth),"男");
const female=chineseCharts(new Date(birth),"女");
assert.equal(changeYear("2024-02-29",2025),"2025-02-28");
assert.throws(()=>queryStamp("2025-02-29"));
assert.throws(()=>queryStamp("2100-01-01"));

const zm=ziweiTimeline(male.ziwei);
const zf=ziweiTimeline(female.ziwei);
assert.deepEqual(zm.periods.slice(0,3).map(p=>[p.firstAge,p.endAge,p.palaceName,p.stem+p.branch]),
  [[5,15,"命宮","庚午"],[15,25,"兄弟","己巳"],[25,35,"夫妻","戊辰"]]);
assert.deepEqual([zm.forward,zf.forward,zf.periods[1].branch],[false,true,"未"]);
assert.equal(ziweiAt(male.ziwei,zm,queryStamp("2002-12-01"),birth).decade,undefined);
assert.equal(ziweiAt(male.ziwei,zm,queryStamp("1999-12-31"),birth).status,"before-birth");
assert.equal(ziweiAt(male.ziwei,zm,queryStamp("2099-12-31"),birth).decadeStatus,"active");
const zb=ziweiAt(male.ziwei,zm,queryStamp("2026-02-16","23:59:59"),birth);
const za=ziweiAt(male.ziwei,zm,queryStamp("2026-02-17","00:00:00"),birth);
assert.equal(zb.yearly.heavenlyStem+zb.yearly.earthlyBranch,"乙巳");
assert.equal(za.yearly.heavenlyStem+za.yearly.earthlyBranch,"丙午");
assert.equal(za.overlays.find(p=>p.yearly==="命宮").branch,"午");
assert.equal(new Set(za.overlays.map(p=>p.decadal)).size,12);
assert.deepEqual(za.yearlyTransform.map(v=>v.star+v.kind),["天同祿","天機權","文昌科","廉貞忌"]);
assert.ok(za.yearlyTransform.every(v=>v.natal && v.overlay));
for(const item of za.compare) {
  assert.equal(new Set(item.yearly.map(p=>p.branch)).size,4);
  assert.equal(item.yearly.filter(p=>p.position==="三合").length,2);
}
const zBeforeDecade=ziweiAt(male.ziwei,zm,queryStamp("2013-02-09","23:59:59"),birth);
const zNewDecade=ziweiAt(male.ziwei,zm,queryStamp("2013-02-10","00:00:00"),birth);
assert.equal(zBeforeDecade.decade.branch,"午");
assert.equal(zNewDecade.decade.branch,"巳");

for(const [seconds,field] of [[259200,"years"],[720,"days"]]) assert.equal(convertStart(seconds)[field],1);
assert.equal(convertStart(1).minutes,2);
const bm=baziTimeline(birth,male.pillars,"男"), bf=baziTimeline(birth,female.pillars,"女");
assert.deepEqual([bm.forward,bf.forward,bm.term,bf.term,bm.periods[0].value,bf.periods[0].value],
  [false,true,"大雪","小寒","乙亥","丁丑"]);
assert.equal(ymd(bm.termStamp)+" "+clock(bm.termStamp),"1999-12-07 21:47:27");
assert.equal(ymd(bf.termStamp)+" "+clock(bf.termStamp),"2000-01-06 09:00:42");
assert.equal(baziAt(male.pillars,bm,bm.start-1000,birth).active,undefined);
assert.equal(baziAt(male.pillars,bm,bm.start,birth).active.value,"乙亥");
assert.equal(baziAt(male.pillars,bm,bm.periods[0].until,birth).active.value,"甲戌");
const lichun=queryStamp("2026-02-04","04:02:08");
assert.equal(baziAt(male.pillars,bm,lichun-1000,birth).value,"乙巳");
assert.equal(baziAt(male.pillars,bm,lichun,birth).value,"丙午");
const exactForward=baziTimeline(lichun,chineseCharts(new Date(lichun),"男").pillars,"男");
const exactBackward=baziTimeline(lichun,chineseCharts(new Date(lichun),"女").pillars,"女");
assert.equal(exactForward.term,"惊蛰");
assert.equal(exactBackward.seconds,0);

const testNodes = (symbols) => symbols.map((value,i)=>({
  stem:value[0],branch:value[1],layer:["原局","大運","流年"][i%3],
}));
for(const [symbols,kind] of [
  [["甲子","己午"],"天干五合"],[["甲子","己午"],"地支六沖"],
  [["甲申","戊子","壬辰"],"三合齊支"],[["戊寅","乙卯","壬辰"],"三會齊支"],
  [["戊寅","乙巳","壬申"],"三刑齊支"],[["戊子","丁未"],"地支六害"],
  [["戊午","甲午"],"地支自刑"],[["戊寅","乙巳"],"地支相刑"],
]) assert.ok(layerInteractions(testNodes(symbols)).some(r=>r.kind===kind),kind);
assert.equal(layerInteractions(testNodes(["甲申","戊子"])).some(r=>r.kind==="三合齊支"),false);
const bRead=baziAt(male.pillars,bm,queryStamp("2026-07-01"),birth);
assert.equal(bRead.facts.find(x=>x.layer==="流年").visible.ten,"偏印");
assert.ok(bRead.interactions.some(r=>r.groups.some(([group])=>group==="財")));

assert.equal(fitTransit(359,1,1,2).delta,2);
assert.equal(fitTransit(359,1,1,2).state,"入相");
assert.equal(fitTransit(359,1,-1,2).state,"出相");
assert.equal(fitTransit(359,1,0,2).state,"近停滯");
assert.equal(fitTransit(2.5,0,1,2),null);
assert.equal(fitTransit(2.5,0,1,3).delta,2.5);
const cusps=Array.from({length:12},(_,i)=>(350+i*30)%360);
assert.equal(houseOf(350,cusps),1);
assert.equal(houseOf(0,cusps),1);
assert.equal(houseOf(20,cusps),2);
const natal=westernChart(new Date(birth),sites.台北);
const atBirth=transitsAt(natal,birth,2.5);
assert.equal(atBirth.moving.length,10);
assert.equal(atBirth.hits.filter(h=>h.from.i===h.target.i && h.delta===0).length,10);
assert.equal(atBirth.moving.filter(p=>p.long).length,5);
assert.ok(atBirth.hits.some(h=>h.target.name==="MC"));
assert.ok(Math.abs(atBirth.moving[0].lon-280.029114)<0.01);
const distant=transitsAt(natal,queryStamp("2026-07-01"),2.5);
assert.ok(distant.moving.every(p=>p.house>0 && p.house<=12));
assert.ok(distant.hits.length>0 && distant.hits.every(h=>h.delta<=2.5));

const oldest=queryStamp("1901-01-01");
const oldChart=chineseCharts(new Date(oldest),"女").ziwei;
const over=ziweiAt(oldChart,ziweiTimeline(oldChart),queryStamp("2099-12-31"),oldest);
assert.equal(over.decadeStatus,"after-last");
assert.equal(over.overlays.length,12);

for(const day of ["1901-01-01","1901-02-19","1904-02-29","1935-06-07","1970-08-29","2026-02-17","2099-12-31"]) {
  const stamp=queryStamp(day);
  for(const gender of ["男","女"]) {
    const c=chineseCharts(new Date(stamp),gender);
    const period=ziweiTimeline(c.ziwei);
    const flow=ziweiAt(c.ziwei,period,stamp,stamp);
    assert.equal(flow.overlays.find(p=>p.yearly==="命宮").branch,flow.yearly.earthlyBranch,day);
    const b=baziTimeline(stamp,c.pillars,gender);
    assert.equal(baziAt(c.pillars,b,stamp,stamp).status,"complete",day);
    assert.ok(transitsAt(westernChart(new Date(stamp),sites.台北),stamp,2).moving.every(x=>Number.isFinite(x.lon)),day);
  }
}
console.log("Passed: Zi Wei decades and annual boundaries, BaZi qi-yun and all interactions, transit targets and orb limits, date-range and gender samples.");
