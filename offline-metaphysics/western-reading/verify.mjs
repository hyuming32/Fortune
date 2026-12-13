import assert from "node:assert/strict";
import { bodyNames, distance, readCivil, sites, westernChart } from "../engine.mjs";
import { fitTransit, transitsAt } from "../timeline/transit.mjs";
import { renderTransitTimeline } from "../timeline/panel.mjs";
import { aspectEvidence, describeAspect, detectPatterns } from "./aspects.mjs";
import { pairDynamics } from "./aspect-data.mjs";
import { placements } from "./placements.mjs";
import { westAnalysis, westDetails, withBirthTimeSamples } from "./reading.mjs";
import { sectReading } from "./sect.mjs";
import { signProfiles } from "./signs.mjs";
import { describeTransit } from "./transits.mjs";

assert.equal(signProfiles.length,12);
for (const sign of signProfiles) {
  assert.deepEqual(Object.keys(sign),["action","thinking","strength","blindSpot"]);
  assert.ok(Object.values(sign).every(text=>text.length>=10));
}
assert.equal(placements.length,10);
assert.ok(placements.every(houses=>houses.length===12 && houses.every(text=>text.length>=34)));
assert.equal(new Set(placements.flat()).size,120);
assert.equal(Object.keys(pairDynamics).length,45);

const birth=readCivil("2000-01-01","12:00");
const chartAt = date => westernChart(date,sites.台北);
const chart=withBirthTimeSamples(chartAt(birth),
  [-5,5].map(minutes=>[minutes,chartAt(new Date(+birth+minutes*60000))]));
const readings=westAnalysis(chart);
const details=westDetails(chart);
assert.deepEqual([Math.floor(chart.asc/30),chart.points[4].sign,chart.points[4].house],[0,10,11]);
assert.deepEqual([chart.points[0].house,chart.points[1].house,chart.points[6].house,chart.dayChart],[9,7,1,true]);
assert.equal(Math.round(distance(chart.mc,chart.points[0].lon)*60),43);
assert.deepEqual(chart.timeSamples.map(sample=>sample.points[0].house),[10,9]);
assert.match(details[1].implication,/早 5 分鐘，太陽會從第 9 宮進入第 10 宮/);
assert.match(readings[0].body,/團隊.*共同理想/);
assert.match(readings[1].paragraphs[0].body,/專業.*舞台.*公開成果/);
assert.match(readings[1].paragraphs[1].body,/夥伴.*安定感/);
assert.match(readings[1].paragraphs[2].body,/抗壓性.*專業權威/);
const patterns=detectPatterns(chart.points,chart.aspects);
const mediation=patterns.find(p=>p.kind==="調停三角" && p.outlet.i===0 && p.axis.a.i===1 && p.axis.b.i===6);
assert.ok(mediation);
assert.deepEqual(mediation.edges.map(aspectEvidence),["月亮與土星對分相 1°06′","太陽與月亮六分相 0°43′","太陽與土星三分相 0°22′"]);
assert.ok(readings.some(p=>p.title.includes("太陽是你的天然解方") && p.body.includes("公開的專業舞台")));
assert.equal(sectReading({...chart,dayChart:false},chart.points[6]).aligned,false);
assert.equal(sectReading({...chart,dayChart:false},chart.points[4]).aligned,true);
assert.equal(sectReading(chart,chart.points[8]),null);
assert.equal(chartAt(readCivil("2000-01-01","00:00")).dayChart,false);
const arctic=westernChart(readCivil("2000-06-20","00:00",{offset:0}),[80,0]);
assert.equal(arctic.houseSystem,"等宮制");
assert.equal(arctic.dayChart,true);
assert.equal(sectReading({...chart,dayChart:true},{i:2,lon:chart.points[0].lon-8,name:"水星"}).aligned,true);
assert.equal(sectReading({...chart,dayChart:true},{i:2,lon:chart.points[0].lon+8,name:"水星"}).aligned,false);

const synthetic = (longitudes) => {
  const points=longitudes.map((lon,i)=>({lon,i,name:bodyNames[i]}));
  const aspects=points.flatMap((a,i)=>points.slice(i+1).flatMap(b=>{
    const separation=distance(a.lon,b.lon);
    return [0,60,90,120,180].filter(angle=>Math.abs(separation-angle)<=5)
      .map(angle=>({a,b,angle,orb:Math.abs(separation-angle)}));
  }));
  return detectPatterns(points,aspects);
};
assert.equal(synthetic([359,179,89])[0].kind,"T 三角");
assert.equal(synthetic([359,179,89])[0].outlet.i,2);
assert.equal(synthetic([359,119,239])[0].kind,"大三角");
assert.equal(synthetic([359,119,246]).length,0);
assert.equal(synthetic([0,180,59,89]).length,2);
assert.equal(synthetic([0,180,90,270]).length,4);
assert.ok(distance(chart.points[1].lon,chart.points[7].lon)-90>5);
assert.ok(!patterns.some(p=>p.kind==="T 三角" && p.outlet.i===7));

const mercury={i:2,house:8};
const pluto=chart.points[9];
const rising=fitTransit(pluto.lon-62/60,pluto.lon,1,2.5);
const fading=fitTransit(pluto.lon+62/60,pluto.lon,1,2.5);
assert.match(describeTransit(mercury,pluto,rising),/【正在升溫】.*合約.*證據.*猜疑.*權力角力/);
assert.match(describeTransit(mercury,pluto,fading),/【正在收尾】.*先前.*核對/);
assert.equal(fitTransit(pluto.lon-62/60,pluto.lon,-1,2.5).state,"出相");
assert.equal(fitTransit(pluto.lon,pluto.lon,1,2.5).state,"近精確");
assert.equal(fitTransit(pluto.lon-62/60,pluto.lon,0,2.5).state,"近停滯");
const banned=/先看|也值得一起解讀|可觀察兩者|需要連同|undefined|對照「/;
for (const a of chart.points) {
  for (const b of chart.points.slice(a.i+1)) {
    const independent=new Set([0,60,90,120,180].map(angle=>describeAspect({a,b,angle})));
    assert.equal(independent.size,5);
    assert.ok([...independent].every(text=>!banned.test(text)));
  }
  for(let house=1;house<=12;house++) {
    for(let i=0;i<14;i++) {
      for(const angle of [0,60,90,120,180]) {
        const text=describeTransit({i:a.i,house},{i},{angle,state:"入相"});
        assert.ok(text.length>70 && !banned.test(text),`${a.i}/${house}/${i}/${angle}`);
      }
    }
  }
}
const report=JSON.stringify([...readings,...details]);
assert.doesNotMatch(report,banned);
const stamp=+readCivil("2026-12-13","12:00");
const snapshot=transitsAt(chart,stamp,2.5);
const html=renderTransitTimeline(snapshot,String);
assert.match(html,/西洋占星行運/);
assert.ok(snapshot.hits.some(h=>h.state==="入相") && snapshot.hits.some(h=>h.state==="出相"));
assert.ok(snapshot.hits.every(h=>html.includes(h.detail)));
console.log("Passed: 12 signs, 120 placements, 45 pairs × 5 aspects, 3 patterns, 8,400 transit combinations, sect, ±5 minutes and transit table.");
