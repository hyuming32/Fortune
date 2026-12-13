import { orbText, signs } from "../engine.mjs";
import { clock, ymd } from "./calendar.mjs";

const timeLabel = stamp => ymd(stamp)+" "+clock(stamp);
function table(headers,rows,esc) {
  return `<div class="timeline-table"><table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
  <tbody>${rows.map(row=>`<tr>${row.map(value=>`<td>${esc(value??"—")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
const sub = (title,html) => `<details><summary>${title}</summary>${html}</details>`;
const section = (title,html) => `<section class="timeline-panel" aria-label="${title}"><h3>${title}</h3>${html}</section>`;
const list = values => values?.length?values.join("、"):"—";
const concat = (values) => values.filter(Boolean).join("、");
const yearlyName = s=>s.yearly.heavenlyStem+s.yearly.earthlyBranch;
const inactiveLimit = d => d.decadeStatus==="after-last"?"超過十二個大限的範圍":"尚未入首個大限";
function notice(status) {
  return status==="before-birth" ? "<p>查詢時刻早於出生，尚無個人大限、大運或流年運勢。</p>" : "";
}

export function timelineSummary(snapshot,esc) {
  const {ziwei,bazi,west}=snapshot;
  return [
    ["紫微",ziwei.status==="complete"?yearlyName(ziwei)+"流年｜"+(ziwei.decade?ziwei.decade.stem+ziwei.decade.branch+"大限":inactiveLimit(ziwei)):"尚未出生"],
    ["八字",bazi.status==="complete"?bazi.value+"流年｜"+(bazi.active?bazi.active.value+"大運":"尚未交運"):"尚未出生"],
    ["西洋",west.hits.filter(h=>h.from.long).length+" 項長期｜"+west.hits.filter(h=>!h.from.long).length+" 項短期相位"],
  ].map(([name,value])=>`<span><strong>${name}</strong> ${esc(value)}</span>`).join("");
}

export function renderZiweiTimeline(data,base,esc) {
  if(data.status!=="complete") return section("紫微大限與流年",notice(data.status));
  const {decade,yearly,lunarYear}=data;
  const focus=(key,tag)=>{
    const relation=data.compare.find(p=>p.focus===key)[tag];
    if (!relation) return "";
    const baseRow=relation[0];
    const support=concat(relation.flatMap(p=>p.periodSupport)), pressure=concat(relation.flatMap(p=>p.periodPressure));
    const one=tag==="decadal"?"大限":"流年";
    const action={命宮:"觀察需要主動決策的場合",官祿:"確認分工與交付標準",財帛:"先把資源分配和成本算清楚",夫妻:"把彼此在意的條件談清楚"}[key];
    return `${one}${key}疊本命${baseRow.natal}（${baseRow.branch}）。${support?"會照見 "+support+"，可留意能取得哪些協助。":""}${pressure?"另見 "+pressure+"，可把摩擦、變動或反覆確認列入觀察。":""}${action}。`;
  };
  const changeRows=[["大限",data.decadalTransform],["流年",data.yearlyTransform]]
    .flatMap(([label,values])=>values.map(v=>[label,"化"+v.kind,v.star,v.branch,v.natal,v.overlay]));
  const relationRows=data.compare.flatMap(({focus,decadal,yearly})=>
    [["大限",decadal],["流年",yearly]].flatMap(([label,items])=>(items??[]).map(p=>[
      label,focus,p.position,p.branch,p.natal,p.overlay,list(p.natalSupport),list(p.natalPressure),
      list(p.periodSupport),list(p.periodPressure),
    ])));
  const overlays=data.overlays.map(p=>[p.branch,p.natal,p.decadal,p.yearly,list(p.decadalStars),list(p.yearlyStars)]);
  const decadeRows=base.periods.map(p=>[
    p.stem+p.branch,p.palaceName,`${p.firstAge}–${p.endAge-1}`,`${p.fromYear}–${p.untilYear-1}`,p.id===decade?.id?"目前":""
  ]);
  return section("紫微大限與流年",`
    <p>${esc(lunarYear)} 農曆年 · ${esc(yearlyName(data))} · 虛歲 ${esc(data.age)} · ${esc(base.forward?"順行":"逆行")} · ${esc(base.count)} 局</p>
    <p class="muted">流年命宮在 ${esc(yearly.earthlyBranch)}。流年自 ${esc(ymd(data.annualStart))} 至 ${esc(ymd(data.annualEnd))} 換年。</p>
    <p>${decade?`大限 ${esc(decade.stem+decade.branch)} · 疊本命${esc(decade.palaceName)} · 虛歲 ${esc(decade.firstAge)}–${esc(decade.endAge-1)}`:esc(inactiveLimit(data))+"。以下顯示流年。"}</p>
    <div class="timeline-reminders"><strong>重點提醒</strong>${["decadal","yearly"].flatMap(label=>["命宮","官祿","財帛","夫妻"].map(key=>focus(key,label)))
      .filter(Boolean).map(row=>`<p>${esc(row)}</p>`).join("")}</div>
    <h4>大限四化與流年四化</h4>${table(["層","四化","星曜","地支","原局落宮","運限疊宮"],changeRows,esc)}
    ${sub("十二宮疊宮與流曜",table(["地支","原局","大限疊宮","流年疊宮","運曜","流曜"],overlays,esc))}
    ${sub("三方四正吉煞會照",table(["層","主題","關係","地支","本命宮","疊宮","原局吉輔","原局煞曜","新增吉輔","新增煞曜"],relationRows,esc))}
    ${sub("全部十年大限",table(["干支","疊本命宮","虛歲","農曆年","狀態"],decadeRows,esc))}
    <p class="muted">吉輔、煞曜與四化作為分層解讀線索。流年於農曆正月初一切換。</p>`);
}

const effects = {
  天干五合:"可留意兩組十神如何互相牽制或協作。合化另需條件。",
  天干相沖:"天干正面交鋒，容易在表層立場、決策或公開互動上出現轉折。",
  地支六合:"兩支相合帶出羈絆、合作或轉化機會，是否合化仍須參看月令。",
  地支六沖:"檢視原有安排與新變動在這兩柱如何拉扯。",
  地支六害:"檢視合作、交接或累積條件是否被間接牽動。",
  地支相破:"細節磨耗或既有默契出現縫隙，宜提早檢查條件與收尾。",
  地支相刑:"查看限制或流程摩擦集中在哪些藏干與十神。",
  地支自刑:"共同地支反覆出現，留意相關主題是否重複被觸發。",
  三合齊支:"三支齊備，可追查合局方向，是否成化需要另判。",
  三會齊支:"三支齊備，可追查季節五行的集中程度，仍須合看原局。",
  三刑齊支:"三支齊備，應把牽動的柱位與各支藏干一起看。",
};
export function renderBaziTimeline(data,base,esc) {
  if(data.status!=="complete") return section("八字大運與流年",notice(data.status));
  const age=base.startAge, {active}=data;
  const tags=data.facts.filter(p=>p.layer!=="原局").map(p=>p.label+p.value+"天干為"+p.visible.ten+"，可先觀察"+p.visible.note);
  const rows=data.interactions.map(i=>[
    i.kind+" "+i.values,concat(i.nodes.map(p=>p.label+p.value)),
    concat(i.groups.map(([group])=>group)),i.element?"合／會局候選五行 "+i.element:"—",
    effects[i.kind]+" "+i.groups.map(([group,note])=>group+"涉及"+note).join("、")+"。",
  ]);
  return section("八字大運與流年",`
    <p>${esc(base.forward?"順行，取下一節":"逆行，取前一節")} · ${esc(base.term)} ${esc(timeLabel(base.termStamp))}</p>
    <p class="muted">出生至節相差 ${esc(Math.floor(base.seconds/86400))} 日 ${esc(Math.floor(base.seconds%86400/3600))} 時 ${esc(Math.floor(base.seconds%3600/60))} 分 ${esc(base.seconds%60)} 秒。</p>
    <p>起運 ${esc(age.years)} 年 ${esc(age.months)} 月 ${esc(age.days)} 日 ${esc(age.hours)} 時 ${esc(age.minutes)} 分 · 交運 ${esc(timeLabel(base.start))}</p>
    <p>流年 ${esc(data.value)} · ${active?`大運 ${esc(active.value)}，自 ${esc(timeLabel(active.from))} 至 ${esc(timeLabel(active.until))} 交下柱`:"尚未交運，先看原局與流年"}。</p>
    <p class="muted">下次立春換年 ${esc(timeLabel(data.boundary))}。</p>
    <div class="timeline-reminders"><strong>十神重點</strong><p>${esc(tags.join("。"))}。</p></div>
    <h4>原局、大運、流年十神</h4>
    ${table(["柱位","干支","天干十神","藏干與十神"],data.facts.map(p=>[p.label,p.value,p.visible.ten,concat(p.hidden.map(h=>h.stem+h.ten))]),esc)}
    <h4>跨層沖合、刑害與合會</h4>
    ${rows.length?table(["關係","參與柱位","牽動十神","候選五行","判讀線索"],rows,esc):"<p>所選日期未檢出上述跨層組合。</p>"}
    ${sub("全部十年大運",table(["大運","交運時刻","下一柱交運","狀態"],base.periods.map(p=>[p.value,timeLabel(p.from),timeLabel(p.until),p.id===active?.id?"目前":""]),esc))}
    <p class="muted">以立春瞬間換年。合、會齊支與候選五行用於比較，是否成化還要看月令和制衡。</p>`);
}

function signPoint(lon) {
  const minutes=Math.round(lon*60)%21600;
  return signs[Math.floor(minutes/1800)]+" "+orbText(minutes%1800/60);
}
export function renderTransitTimeline(data,esc) {
  const groups=[[true,"長期課題｜木星至冥王星"],[false,"短期觸發｜日月水金火"]];
  const render=flag=>{
    const entries=data.hits.filter(hit=>hit.from.long===flag);
    if(!entries.length) return "<p>此日期、時刻及容許度下沒有命中的相位。</p>";
    return table(["行運","本命目標","相位","偏差","入／出相","解讀"],entries.map(h=>[
      h.from.name+"・第"+h.from.house+"宮",h.target.angle?h.target.name:"本命"+h.target.name,h.name,
      orbText(h.delta),h.state,h.detail,
    ]),esc);
  };
  return section("西洋占星行運",`
    <p class="muted">行運容許度 ${esc(data.orb)}°。相位以本命十星與四角點為目標。落宮採本命盤的${esc(data.houseSystem)}。</p>
    <h4>各行運天體所在本命宮位</h4>
    ${table(["行運天體","熱帶黃經","本命落宮","運動","時間尺度"],data.moving.map(p=>[
      p.name,signPoint(p.lon),"第 "+p.house+" 宮",p.motion,p.long?"較長期":"較短期"
    ]),esc)}
    ${groups.map(([flag,title])=>`<h4>${title}</h4>${render(flag)}`).join("")}
    <p class="muted">相位反映所選時刻及容許度下的解讀線索。表中的長短期依天體分組。</p>`);
}
