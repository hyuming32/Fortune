import { orbText } from "../engine.mjs";
import { aspectDynamics, pairDynamics, planetDrives } from "./aspect-data.mjs";

const pairKey = (a,b) => [a.i,b.i].sort((x,y)=>x-y).join("-");
const pair = aspect => pairDynamics[pairKey(aspect.a,aspect.b)];
export const aspectEvidence = ({a,b,name,orb}) => `${a.name}與${b.name}${name} ${orbText(orb)}`;

export function describeAspect(aspect) {
  const [strength,strain] = pair(aspect);
  const [opening,closing] = aspectDynamics[aspect.angle];
  if (aspect.angle===0) return opening+strength+"。同一個習慣在壓力下也會放大。"+strain+"。";
  if (aspect.angle===90 || aspect.angle===180) return opening+strain+"。"+closing+strength+"。";
  return opening+strength+"。"+closing;
}

export function detectPatterns(points, aspects) {
  const byPair = new Map(aspects.map(a=>[pairKey(a.a,a.b),a]));
  const edge = (a,b)=>byPair.get(pairKey(a,b));
  const patterns=[];
  const add = (kind, axis, outlet, edges) => patterns.push({
    kind, axis, outlet, edges,
    orb:edges.reduce((total, item)=>total+item.orb,0),
  });
  for (const axis of aspects.filter(a=>a.angle===180)) {
    for (const outlet of points.filter(p=>p.i!==axis.a.i && p.i!==axis.b.i)) {
      const sides=[edge(axis.a,outlet),edge(axis.b,outlet)];
      if (!sides.every(Boolean)) continue;
      const signature=sides.map(a=>a.angle).sort((a,b)=>a-b).join("-");
      if (signature==="60-120") add("調停三角",axis,outlet,[axis,...sides]);
      if (signature==="90-90") add("T 三角",axis,outlet,[axis,...sides]);
    }
  }
  for (const [i,a] of points.entries()) {
    for (const [j,b] of points.entries()) {
      if (j<=i || edge(a,b)?.angle!==120) continue;
      for (const c of points.slice(j+1)) {
        const edges=[edge(a,b),edge(a,c),edge(b,c)];
        if (edges.every(e=>e?.angle===120)) add("大三角",null,null,edges);
      }
    }
  }
  return patterns.sort((a,b)=>a.orb-b.orb);
}

const moonSaturnContext = ({a,b}) => {
  if (pairKey(a,b)!=="1-6") return "";
  const [moon,saturn]=a.i===1?[a,b]:[b,a];
  return moon.house===7 && saturn.house===1
    ? "在親密關係裡，你很想得到明確回應，表面上卻常把自己擺在照顧對方、負責到底的位置。"
    : "";
};
const sunOutlet = (p,w) => {
  if (p.i!==0 || (p.house!==9 && p.house!==10)) return planetDrives[p.i].action;
  const nearMC = Math.abs(((p.lon-w.mc+540)%360)-180)<=5;
  return p.house===10 || nearMC
    ? "把注意力轉向明確的長期目標與公開的專業舞台，例如準備一次提案、教學或發表"
    : "把注意力轉向能長期投入的進修、教學或跨領域計畫";
};

export function describePattern(pattern, chart) {
  const {kind,axis,outlet,edges}=pattern;
  const evidence=edges.map(aspectEvidence).join("｜");
  if (kind==="大三角") {
    const links=[...edges].sort((a,b)=>a.orb-b.orb);
    const shared=[links[0].a,links[0].b].find(p=>[links[1].a.i,links[1].b.i].includes(p.i));
    return {title:kind,evidence,
      body:`${pair(links[0])[0]}，而且多半不覺得這是了不起的本事。${pair(links[1])[0]}。遇到卡關時，可以由${shared.name}先帶動這份天賦，${sunOutlet(shared,chart)}。容易忽略的是，別人未必已經掌握你做得很順手的步驟，把做法教給他人，才能讓成果超過個人習慣。`};
  }
  const [,strain]=pair(axis);
  const action=sunOutlet(outlet,chart);
  const [first,second]=edges.slice(1);
  if (kind==="調停三角") {
    if (outlet.i===0 && moonSaturnContext(axis)) {
      return {title:`${kind}｜太陽是你的天然解方`,evidence,
        body:`${strain}。${moonSaturnContext(axis)}太陽同時接到月亮和土星的支持，讓你有機會同時照顧關係與責任。你可以${action}，把原本用來苛責自己的標準變成能逐步達成的練習。跟伴侶或搭檔談分工時，直接說「我希望你怎麼回應」和「這是我能承擔的部分」，你往往更能把可靠和親近一起留在關係裡。`};
    }
    return {title:`${kind}（${axis.a.name}×${axis.b.name}）｜${outlet.name}是你的天然解方`,evidence,
      body:`${axis.a.name}和${axis.b.name}的對分讓你反覆遇到同一種拉扯。${strain}。${moonSaturnContext(axis)}${outlet.name}能替兩邊找到出口。你可以${action}。${pair(first)[0]}，也有另一股支持讓事情走得下去。${pair(second)[0]}。把這些能力用回當下的分歧，兩端就比較容易一起照顧到。`};
  }
  return {title:`${kind}（${axis.a.name}×${axis.b.name}）｜壓力集中在${outlet.name}`,evidence,
    body:`${strain}。${moonSaturnContext(axis)}這份拉扯會一起推到${outlet.name}身上。你可能同時遇到兩種反應。${pair(first)[1]}。${pair(second)[1]}。最能打開局面的同樣是${outlet.name}。先${action}，讓張力落到一個能控制的步驟，避免三邊同時用力。`};
}
