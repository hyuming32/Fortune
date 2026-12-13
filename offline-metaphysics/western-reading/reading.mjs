import { distance, orbText, signs } from "../engine.mjs";
import { signProfiles, traditionalRulers } from "./signs.mjs";
import { placements } from "./placements.mjs";
import { sectReading } from "./sect.mjs";
import { planetDrives } from "./aspect-data.mjs";
import { aspectEvidence, describeAspect, describePattern, detectPatterns } from "./aspects.mjs";

const describePoint = p => `${p.name}${signs[p.sign]}第 ${p.house} 宮`;
const functions = ["決定人生方向","想要安心","整理想法與表達","在意好感和公平","準備採取行動","尋找成長機會",
  "承擔責任","想改變既有規則","追求理想","在意信任與主導權"];
const work = ["你的目標與成就感","你需要怎麼被接住","你如何思考與溝通","你如何表達喜歡與建立互惠",
  "你如何行動與處理衝突","你的成長機會","你的壓力與長期實力","你如何打破慣例","你的想像力與界線","你如何面對信任與權力"];
const placement = p => placements[p.i][p.house-1];

const angleNames = ["上升 ASC","天頂 MC","下降 DSC","天底 IC"];
const angleScenes = [
  "旁人很快能從你的作風感覺到這股特質，尤其是在剛認識你或你主動接手事情時",
  "這股特質容易成為別人記得你的專業招牌，在職場、發表成果或帶領他人時尤其明顯",
  "這股特質常在重要的伴侶或搭檔關係裡浮出來，也容易影響你挑選合作者的方式",
  "這股特質在家人面前和獨處時最清楚，也影響你怎麼安頓生活與恢復力氣",
];

function decisionChain(w,ruler) {
  const route=[];
  let next=ruler;
  while (!route.includes(next)) {
    route.push(next);
    next=w.points[traditionalRulers[next.sign]];
  }
  const cycle=route.slice(route.indexOf(next));
  const action=p=>planetDrives[p.i].action;
  const process=route.slice(0,-1).map(p=>action(p)).join("，接著");
  const conclusion=cycle.length===1
    ? `重大決定最後常取決於你能不能${action(next)}。`
    : `最後會在幾個條件之間來回確認。你最在意能否${cycle.map(action).join("、")}。`;
  return {title:"你的核心決策驅動力（守護星鏈）",
    evidence:[...route,next].map(p=>p.name+"（"+signs[p.sign]+"）").join(" → "),
    body:`${process ? "遇到重要的選擇，你往往先"+process+"。" : ""}${conclusion}${placement(next)}`};
}

function minuteChanges(w) {
  return (w.timeSamples ?? []).flatMap(sample => {
    const when=sample.minutes<0?"早":"晚";
    const label=`若出生時間${when} ${Math.abs(sample.minutes)} 分鐘`;
    const suite=sample.points.filter(p=>p.house!==w.points[p.i].house).map(p=>{
      const sunCareer=p.i===0 && p.house===10;
      const meaning=sunCareer ? "追求社會成就和主導權的企圖會更直接外顯，職責和成果更容易被看見" : placement(p);
      return `${label}，${p.name}會從第 ${w.points[p.i].house} 宮進入第 ${p.house} 宮。${meaning}${sunCareer?"。":""}`;
    });
    if (sample.ascSign!==Math.floor(w.asc/30)) {
      suite.push(`${label}，上升會變成${signs[sample.ascSign]}，給人的第一印象會更偏向${signProfiles[sample.ascSign].action}。`);
    }
    if (sample.mcSign!==Math.floor(w.mc/30)) {
      suite.push(`${label}，天頂會變成${signs[sample.mcSign]}，你在公開角色裡更容易以${signProfiles[sample.mcSign].action}的方式帶動成果。`);
    }
    if (sample.dayChart!==w.dayChart) {
      const changed=sectReading({...w,points:sample.points,dayChart:sample.dayChart},sample.points[6]);
      suite.push(`${label}，會變成${changed.evidence}。${changed.body}`);
    }
    return suite;
  });
}

export function westAnalysis(w) {
  const ascSign=Math.floor(w.asc/30);
  const asc=signProfiles[ascSign];
  const ruler=w.points[traditionalRulers[ascSign]];
  const rulerSign=signProfiles[ruler.sign];
  const sun=w.points[0], moon=w.points[1], saturn=w.points[6];
  const off=distance(w.mc,sun.lon);
  const sunCareer=off<=5 ? "太陽緊貼天頂，這股企圖也容易被主管、聽眾或客戶看見。你通常希望專業有公開成果，能由你為它定方向、承擔結果。" : "";
  const saturnSect=sectReading(w,saturn);
  const tight=w.aspects.slice(0,3);
  const patterns=detectPatterns(w.points,w.aspects).map(item=>describePattern(item,w));
  const topAspects=tight.length ? {
    title:"最緊密的相位互動", evidence:tight.map(aspectEvidence).join("｜"),
    paragraphs:tight.map(a=>({label:`${a.a.name}與${a.b.name}${a.name}`,body:describeAspect(a)})),
  } : null;
  return [
    {title:"你的第一印象與真正的行動主場（上升守護星）",
      evidence:`上升${signs[ascSign]}｜${describePoint(ruler)}`,
      body:`你給人的第一印象是${asc.action}。真正需要採取行動時，你會${rulerSign.thinking}。${placement(ruler)}`,
      implication:`${rulerSign.strength}。${asc.blindSpot}。`},
    {title:"你想站上的舞台、關係裡的安全感與抗壓底氣",
      evidence:`${describePoint(sun)}｜太陽距天頂 ${orbText(off)}｜${describePoint(moon)}｜${saturnSect.evidence}第 ${saturn.house} 宮`,
      paragraphs:[
        {label:"你想做出什麼",body:placement(sun)+sunCareer},
        {label:"你需要怎樣的回應",body:placement(moon)},
        {label:saturnSect.evidence,body:placement(saturn)+saturnSect.body},
      ]},
    ...patterns,
    ...(topAspects ? [topAspects] : []),
  ];
}

export function westDetails(w) {
  const angles=[w.asc,w.mc,(w.asc+180)%360,(w.mc+180)%360];
  const angular=w.points.flatMap(p=>angles.flatMap((lon,i)=>{
    const gap=distance(p.lon,lon);
    return gap<=5?[{p,i,gap}]:[];
  })).sort((a,b)=>a.gap-b.gap);
  const changes=minuteChanges(w);
  const mcSign=Math.floor(w.mc/30), mcStyle=signProfiles[mcSign];
  const angularEvidence=angular.map(({p,i,gap})=>`${p.name}距${angleNames[i]} ${orbText(gap)}`);
  const angularBody=angular.map(({p,i})=>`當你${functions[p.i]}，${angleScenes[i]}。`).join("");
  const timing=changes.join("") || ((w.timeSamples?.length ?? 0)>0
    ? "出生時間前後各 5 分鐘內，上升、天頂星座和十顆行星落宮維持一致。"
    : "");
  const additionalAspects=w.aspects.slice(3).map(a=>({
    title:`${a.a.name}與${a.b.name}${a.name}`,evidence:aspectEvidence(a),body:describeAspect(a),
  }));
  return [
    decisionChain(w,w.points[traditionalRulers[Math.floor(w.asc/30)]]),
    {title:"關鍵舞台與時間誤差影響",
      evidence:[`天頂${signs[mcSign]}`,...angularEvidence].join("｜"),
      body:`在需要為成果負責的公開角色裡，你傾向${mcStyle.action}。${angularBody}`,
      implication:timing},
    ...w.points.map(p=>{
      const style=signProfiles[p.sign], sect=sectReading(w,p);
      return {title:work[p.i],
        evidence:[describePoint(p),sect?.evidence].filter(Boolean).join("｜"),
        body:placement(p),
        paragraphs:[{label:signs[p.sign]+"的做事風格",
          body:`當你${functions[p.i]}，通常會${style.thinking}。${style.strength}。${style.blindSpot}。`},
          ...(sect ? [{label:sect.evidence,body:sect.body}] : [])]};
    }),
    ...additionalAspects,
  ];
}

export function withBirthTimeSamples(w,samples) {
  return {...w,timeSamples:samples.map(([minutes,chart])=>({minutes,points:chart.points,
    ascSign:Math.floor(chart.asc/30),mcSign:Math.floor(chart.mc/30),dayChart:chart.dayChart}))};
}
