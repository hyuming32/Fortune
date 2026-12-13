import {
  sites, signs, readCivil, resolveTimeZone, westernChart, chineseCharts,
  orbText,
} from "./engine.mjs";
import { westAnalysis, westDetails, withBirthTimeSamples } from "./western-reading/reading.mjs";
import { baziReading } from "./bazi-reading/reading.mjs";
import { dayMasters, elementCycle } from "./bazi-reading/day-masters.mjs";
import { ziweiReading } from "./ziwei-reading/reading.mjs";
import { majorStars } from "./ziwei-reading/major-stars.mjs";
import { portraits } from "./ziwei-reading/portraits.mjs";
import { changeYear, queryStamp, ymd, clock as timelineClock } from "./timeline/calendar.mjs";
import { ziweiTimeline, ziweiAt } from "./timeline/ziwei.mjs";
import { baziTimeline, baziAt } from "./timeline/bazi.mjs";
import { transitsAt } from "./timeline/transit.mjs";
import { timelineSummary, renderZiweiTimeline, renderBaziTimeline, renderTransitTimeline } from "./timeline/panel.mjs";

const $ = (s) => document.querySelector(s);
const form = $("#birth-form");
const results = $("#results");
const status = $("#status");
const place = $("#place");
const unknown = $("#unknown");
const clock = $("#time");
const output = $("#chart-panel");
let selected = "ziwei", data = null;
let snapshot = null;
let queued = 0;
let selectedZodiac = null;
const zodiacArt = JSON.parse($("#zodiac-art-data").textContent);
const ziweiArt = JSON.parse($("#ziwei-art-data").textContent);
const elementArt = JSON.parse($("#element-art-data").textContent);
const portraitDialog = $("#ziwei-portrait");
const portraitSelect = $("#ziwei-portrait-select");
for (const name of Object.keys(portraits)) portraitSelect.add(new Option(name, name));
const zodiacNames = "Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces".split(" ");
const slider=$("#timeline-slider"), yearInput=$("#timeline-year"), queryDate=$("#timeline-date");
const queryClock=$("#timeline-clock"), orbInput=$("#timeline-orb");
const syncYear = () => {
  const value=queryDate.value.slice(0,4);
  slider.value=value; yearInput.value=value; $("#timeline-year-label").value=value+" 年";
};
function updateTimeline() {
  if (!data || data.unknown) return;
  try {
    const stamp=queryStamp(queryDate.value,queryClock.value);
    syncYear();
    snapshot={
      ziwei:ziweiAt(data.chinese.ziwei,data.ziweiPeriods,stamp,data.birth),
      bazi:baziAt(data.chinese.pillars,data.baziPeriods,stamp,data.birth),
      west:transitsAt(data.western,stamp,Number(orbInput.value)),
    };
    $("#timeline-status").textContent="";
    $("#timeline-summary").innerHTML=timelineSummary(snapshot,esc);
  } catch (err) {
    snapshot=null;
    $("#timeline-status").textContent=err.message;
    $("#timeline-summary").textContent="";
  }
  render();
}
function queueTimeline() {
  clearTimeout(queued);
  queued=setTimeout(updateTimeline,0);
}
function chooseYear(value) {
  if (!Number.isInteger(value)||value<1901||value>2099) {
    $("#timeline-status").textContent="請輸入 1901–2099 之間的年份。";
    return;
  }
  queryDate.value=changeYear(queryDate.value||ymd(Date.now()),value);
  syncYear();
  queueTimeline();
}
slider.addEventListener("input",()=>chooseYear(Number(slider.value)));
yearInput.addEventListener("change",()=>chooseYear(Number(yearInput.value)));
for(const el of [queryDate,queryClock,orbInput]) el.addEventListener("input",queueTimeline);

function timelineView() {
  if(!snapshot) return "";
  if(selected==="ziwei") return renderZiweiTimeline(snapshot.ziwei,data.ziweiPeriods,esc);
  if(selected==="bazi") return renderBaziTimeline(snapshot.bazi,data.baziPeriods,esc);
  return renderTransitTimeline(snapshot.west,esc);
}

for (const name of Object.keys(sites)) place.add(new Option(name,name));
place.add(new Option("自訂出生地","custom"));
place.value = "台北";
const latitude=$("#latitude"), longitude=$("#longitude"), birthZone=$("#birth-zone");
function syncLocationFields() {
  const custom = place.value === "custom";
  $("#custom-location").hidden = !custom;
  $("#preset-location-note").hidden = custom;
  for (const input of [latitude,longitude,birthZone]) input.disabled = !custom;
}
place.addEventListener("change",syncLocationFields);
syncLocationFields();

function selectedLocation() {
  if (place.value !== "custom") return { coordinates:sites[place.value], label:"台灣・" + place.value };
  const lat = Number(latitude.value), lon = Number(longitude.value);
  if (!latitude.value || !Number.isFinite(lat) || Math.abs(lat)>=90) {
    throw new RangeError("緯度須大於 −90° 且小於 90°。");
  }
  if (!longitude.value || !Number.isFinite(lon) || Math.abs(lon)>180) {
    throw new RangeError("經度須介於 −180° 至 180°。");
  }
  const zone=resolveTimeZone(birthZone.value);
  return {coordinates:[lat,lon], zone, label:`自訂出生地 ${lat}°, ${lon}° ・ ${zone.name}`};
}
unknown.addEventListener("change", () => {
  clock.disabled = unknown.checked;
  clock.required = !unknown.checked;
});
const esc = (v) => String(v ?? "").replace(/[&<>"']/g,(c)=>({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;",
})[c]);
const signDegree = (lon) => {
  const minutes = Math.round(lon*60)%21600;
  return signs[Math.floor(minutes/1800)]+" "+orbText(minutes%1800/60);
};
const blocks = (summary, expanded) => `<section aria-labelledby="read-head" class="readings">
<h3 id="read-head">本命深度解讀</h3>
<nav class="topics" aria-label="解讀目錄">${[...summary,...expanded].map((item,i)=>`<button type="button" data-reading="reading-${i}">${esc(item.title)}</button>`).join("")}</nav>
${[...summary,...expanded].map((item,i) => `
${i===summary.length ? '<h3 class="detail-heading">分主題細讀</h3>' : ''}
<article class="reading" id="reading-${i}" tabindex="-1"><h4>${esc(item.title)}</h4>
<p class="evidence"><strong>命盤依據</strong> ${esc(item.evidence)}</p>
${item.quote ? `<blockquote><span>${esc(item.quote)}</span><cite>${esc(item.source)}</cite></blockquote>` : ""}
${item.body ? `<p>${esc(item.body)}</p>` : ""}
${(item.paragraphs ?? []).map(({ label, body }) => `<p class="reading-detail"><strong>${esc(label)}</strong> ${esc(body)}</p>`).join("")}
${item.implication ? `<p class="reading-detail"><strong>帶到實際情境</strong> ${esc(item.implication)}</p>` : ""}
${item.limit ? `<p class="reading-limit"><strong>判讀範圍</strong> ${esc(item.limit)}</p>` : ""}
</article>`).join("")}</section>`;

output.addEventListener("click", (event) => {
  const target = event.target.closest("[data-reading]");
  if (target) document.getElementById(target.dataset.reading)?.focus();
  const portrait = event.target.closest("[data-ziwei-star]");
  if (portrait) {
    portraitSelect.value = portrait.dataset.ziweiStar;
    renderPortrait();
    portraitDialog.showModal();
  }
});

function renderPortrait() {
  const name = portraitSelect.value;
  const [, person] = portraits[name];
  const img = $("#ziwei-portrait-image");
  img.src = ziweiArt[name];
  img.alt = name + "・" + person + "工筆人物插畫";
  $("#ziwei-portrait-name").textContent = name + "・" + person;
  $("#ziwei-portrait-trait").textContent = majorStars[name].core + "。";
}
portraitSelect.addEventListener("change", renderPortrait);
$("#ziwei-portrait-close").addEventListener("click", () => portraitDialog.close());

function renderBaziElements(pillars) {
  const dayStem = pillars[2].value[0];
  const dayElement = dayMasters[dayStem].element;
  const counts = Object.fromEntries([...elementCycle].map(element => [element, 0]));
  for (const { value, hidden } of pillars) {
    counts[dayMasters[value[0]].element]++;
    counts[dayMasters[hidden[0].stem].element]++;
  }

  const cards = [...elementCycle].map(element => `<li class="${element === dayElement ? "day-element" : ""}">
    <img src="${elementArt[element]}" width="300" height="628" alt="${element}">
    <span>${counts[element]} 個</span>
  </li>`).join("");
  return `<section class="bazi-elements" aria-labelledby="bazi-elements-title">
    <div class="bazi-elements-heading">
      <h3 id="bazi-elements-title">五行分布</h3>
      <p>你的日主 <strong>${dayStem}${dayElement}</strong></p>
    </div>
    <ul class="bazi-element-cards" role="list">${cards}</ul>
    <p class="note">四個天干與四個地支的本氣各計一次，共八個。命局強弱可見下方的本命解讀。</p>
  </section>`;
}

function renderBazi(data,period) {
  const {summary, expanded} = baziReading(data);
  const cards = data.pillars.map(p => `<article class="pillar"><p>${esc(p.label)} · ${esc(p.ten)}</p>
  <strong>${esc(p.value)}</strong><p>藏干　${esc(p.hidden.map(h=>h.stem+h.ten).join("、"))}</p></article>`).join("");
  return `<h3>四柱命盤</h3><div class="pillars">${cards}</div>
  <p class="muted">節令區間　${esc(data.fromTerm)}至${esc(data.nextTerm)}</p>
  ${renderBaziElements(data.pillars)}${period}${blocks(summary,expanded)}`;
}
const locations = {巳:[1,1],午:[1,2],未:[1,3],申:[1,4],辰:[2,1],酉:[2,4],卯:[3,1],戌:[3,4],寅:[4,1],丑:[4,2],子:[4,3],亥:[4,4]};
const starStatus = ({ mutagen, brightness }) =>
  [mutagen && "化" + mutagen, brightness].filter(Boolean).join(" · ");

function renderLifePalacePortraits(palace) {
  const cards = palace.majorStars.map(star => {
    const { name } = star;
    const [, person] = portraits[name];
    const status = starStatus(star);
    return `<button type="button" class="life-palace-card" data-ziwei-star="${esc(name)}" aria-haspopup="dialog">
      <img src="${ziweiArt[name]}" alt="" width="768" height="512" decoding="async">
      <span class="life-palace-card-caption">
        <strong>${esc(name)}・${esc(person)}</strong>
        ${status ? `<small>${esc(status)}</small>` : ""}
      </span>
    </button>`;
  }).join("");
  return `<section class="life-palace-portraits" aria-labelledby="life-palace-title">
    <div class="life-palace-heading">
      <h3 id="life-palace-title">命宮主星</h3>
      <span class="muted">${esc(palace.heavenlyStem + palace.earthlyBranch)}宮</span>
    </div>
    ${cards ? `<div class="life-palace-cards">${cards}</div>` : '<p class="muted">命宮為空宮，無十四主星坐守。</p>'}
  </section>`;
}

function renderZiwei(z,reading,period,flow) {
  const lifePalace = z.palaces.find(p => p.name === "命宮");
  const overlays=new Map((flow?.overlays??[]).map(p=>[p.branch,p]));
  const cards = z.palaces.map(p=>{
    const [row,col] = locations[p.earthlyBranch];
    const principal = p.majorStars.map(s => {
      const status = starStatus(s);
      return `<li><button class="ziwei-star" type="button" data-ziwei-star="${esc(s.name)}" aria-haspopup="dialog">${esc(s.name)}</button>${status ? `<small>${esc(status)}</small>` : ""}</li>`;
    }).join("");
    const second = p.minorStars.map(s=>s.name+(s.mutagen?"化"+s.mutagen:"")).join("　");
    const overlay=overlays.get(p.earthlyBranch);
    const stack=overlay?`<div class="palace-overlays">
      ${overlay.decadal?`<span>大限${esc(overlay.decadal)}</span>`:""}
      <span>流年${esc(overlay.yearly)}</span>
    </div>`:"";
    return `<article class="palace${p.name==="命宮"?" central":""}" style="grid-area:${row}/${col}">
    <h4>${esc(p.name)} <small>${esc(p.heavenlyStem+p.earthlyBranch)}</small></h4>
    ${principal ? `<ul class="ziwei-stars">${principal}</ul>` : "<p>無十四主星</p>"}<p class="muted">${esc(second)}</p>${p.isBodyPalace?"<p>身宮</p>":""}${stack}</article>`;
  }).join("");
  const { summary, details } = reading;
  return `<div class="ziwei-chart-heading"><h3>十二宮本命盤</h3>
  <button type="button" data-ziwei-star="紫微" aria-haspopup="dialog">十四主星圖鑑</button></div>
  <div class="palaces">${cards}
  <article class="palace center"><strong>${esc(z.fiveElementsClass)}</strong><p>${esc(z.lunarDate)}　${esc(z.time)}</p></article></div>
  ${renderLifePalacePortraits(lifePalace)}${period}${blocks(summary,details)}`;
}
function renderZodiacGallery(sunSign) {
  const index = selectedZodiac ?? sunSign ?? 0;
  const options = signs.map((sign, i) =>
    `<option value="${i}"${i===index?" selected":""}>${sign}座</option>`).join("");
  return `<section class="zodiac-gallery" aria-labelledby="zodiac-gallery-title">
    <div class="zodiac-gallery-heading">
      <div><h3 id="zodiac-gallery-title">十二星座星線圖</h3>
      ${sunSign===undefined?"":`<p class="muted">本命太陽 · ${signs[sunSign]}座</p>`}</div>
      <label>瀏覽星座<select data-zodiac-select>${options}</select></label>
    </div>
    <figure class="zodiac-art">
      <img src="${zodiacArt[index]}" alt="${signs[index]}座金色星線插畫" width="960" height="720">
      <figcaption aria-hidden="true"${index===1?" hidden":""}>${signs[index]}座<span>${zodiacNames[index].toUpperCase()}</span></figcaption>
    </figure>
    <p class="note">星點與連線為藝術示意。</p>
  </section>`;
}
output.addEventListener("change", event => {
  if (!event.target.matches("[data-zodiac-select]")) return;
  selectedZodiac = Number(event.target.value);
  const figure = output.querySelector(".zodiac-art");
  const img = figure.querySelector("img");
  const caption = figure.querySelector("figcaption");
  img.src = zodiacArt[selectedZodiac];
  img.alt = signs[selectedZodiac] + "座金色星線插畫";
  caption.firstChild.textContent = signs[selectedZodiac] + "座";
  caption.querySelector("span").textContent = zodiacNames[selectedZodiac].toUpperCase();
  caption.hidden = selectedZodiac === 1;
});
function renderWest(w,period) {
  const svg = (tag,attrs,txt="")=>`<${tag} ${attrs}>${txt}</${tag}>`;
  const point = (lon,r) => {
    const a=(lon-w.asc)*Math.PI/180;
    return [280-r*Math.cos(a),280+r*Math.sin(a)];
  };
  const line = (a,b,stroke) => svg("line",`x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${stroke}"`);
  const text = (lon,r,str,fill="#e9d9bb") => {
    const [x,y]=point(lon,r);
    return svg("text",`x="${x}" y="${y}" fill="${fill}" text-anchor="middle" dominant-baseline="middle"`,esc(str));
  };
  const circle = (x,y,r,fill="#182435")=>svg("circle",`cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#506579"`);
  const zodiac = signs.map((s,i)=>line(point(i*30,210),point(i*30,245),"#65778a")+text(i*30+15,228,s));
  const houses = w.cusps.map((c,i)=>line(point(c,119),point(c,209),i%3===0?"#d5b180":"#506579")
    +text(c+(((w.cusps[(i+1)%12]-c)+360)%360)/2,136,i+1,"#aabfce"));
  const aspectColors={0:"#d7af73",60:"#73a99f",90:"#b97586",120:"#73a99f",180:"#b97586"};
  const aspectLines=w.aspects.map(a=>line(point(a.a.lon,118),point(a.b.lon,118),aspectColors[a.angle]));
  const sorted=[...w.points].sort((a,b)=>a.lon-b.lon);
  const gap=sorted.map((p,i)=>(p.lon-sorted[(i+9)%10].lon+360)%360);
  const start=gap.indexOf(Math.max(...gap)), order=[...sorted.slice(start),...sorted.slice(0,start)];
  const first=order[0].lon;
  let previous=-9;
  const markers=order.map(p=>{
    const offset=Math.max((p.lon-first+360)%360,previous+9);
    previous=offset;
    const truePoint=point(p.lon,207), visual=point(first+offset,175);
    return line(truePoint,visual,"#a68d6d")+circle(...truePoint,3,"#e1c798")
      +circle(...visual,13,"#253a50")+text(first+offset,175,"☉☽☿♀♂♃♄♅♆♇"[p.i]);
  });
  const wheel = `<svg viewBox="0 0 560 560" role="img" aria-label="十二星座、宮位和相位圓盤">
    ${[245,210,119].map(r=>circle(280,280,r)).join("")}
    ${[...zodiac,...houses,...aspectLines,...markers,text(w.asc,265,"ASC"),text(w.mc,265,"MC")].join("")}</svg>`;
  const rows=w.points.map(p=>`<tr><th scope="row">${esc(p.name)}</th><td>${esc(signDegree(p.lon))}${p.retro?" R":""}</td><td>${p.house}</td></tr>`).join("");
  const table=`<table><caption>熱帶黃道 · ${esc(w.houseSystem)}</caption><thead><tr><th>星體</th><th>位置</th><th>宮</th></tr></thead>
    <tbody>${rows}<tr><th>上升</th><td colspan="2">${esc(signDegree(w.asc))}</td></tr>
    <tr><th>天頂</th><td colspan="2">${esc(signDegree(w.mc))}</td></tr></tbody></table>`;
  return `<h3>西洋本命盤</h3><div class="western">${wheel}${table}</div>
    <p class="muted">主要相位容許度 5°。R 代表逆行。</p>${renderZodiacGallery(w.points[0].sign)}${period}${blocks(westAnalysis(w),westDetails(w))}`;
}
function renderPartial(date, gender, zone) {
  if (selected==="west") {
    return "<h3>需要出生時間</h3><p>西洋星盤的上升和宮位需要出生時間。</p>" + renderZodiacGallery();
  }
  const hours=["00:00","12:00","23:59"];
  const charts=hours.flatMap(hour=>{
    try {return [chineseCharts(readCivil(date,hour,zone),gender,zone)];} catch {return [];}
  });
  if (selected!=="bazi"||!charts.length) {
    return "<h3>需要出生時間</h3><p>紫微的命宮和星曜分布，以及西洋星盤的上升和宮位，都需要出生時間。可先到八字頁籤查看日期參考。</p>";
  }
  return `<h3>八字日期參考</h3><p>用當日三個抽樣時間比對年、月、日柱。這些是日期參考，節氣或換日交界仍需核對實際時刻。</p>
  <div class="pillars">${["年柱","月柱","日柱"].map((name,i)=>
    `<article class="pillar"><p>${name}</p><strong>${esc([...new Set(charts.map(c=>c.pillars[i].value))].join("／"))}</strong></article>`).join("")}</div>`;
}
function render() {
  for(const button of document.querySelectorAll("[data-chart]")) {
    const active=button.dataset.chart===selected;
    button.setAttribute("aria-selected",active);
    button.tabIndex=active?0:-1;
  }
  output.setAttribute("aria-labelledby","tab-"+selected);
  if(data.unknown) output.innerHTML=renderPartial(data.day,data.gender,data.zone);
  else if(selected==="bazi") output.innerHTML=renderBazi(data.chinese,timelineView());
  else if(selected==="ziwei") output.innerHTML=renderZiwei(data.chinese.ziwei,data.ziweiReading,timelineView(),snapshot?.ziwei);
  else output.innerHTML=renderWest(data.western,timelineView());
}
function turnTab(name,focus=false) {
  selected=name;
  render();
  if(focus) $("#tab-"+selected).focus();
}
document.querySelectorAll("[data-chart]").forEach(button=>{
  button.addEventListener("click",()=>turnTab(button.dataset.chart));
  button.addEventListener("keydown",event=>{
    const list=["ziwei","bazi","west"], i=list.indexOf(selected);
    const target={ArrowRight:list[(i+1)%3],ArrowLeft:list[(i+2)%3],Home:list[0],End:list[2]}[event.key];
    if(target){event.preventDefault();turnTab(target,true);}
  });
});
form.addEventListener("submit",event=>{
  event.preventDefault();
  status.textContent="";
  clearTimeout(queued);
  snapshot=null;
  const day=$("#date").value, time=clock.value, gender=$("#gender").value;
  try {
    const {coordinates,zone,label}=selectedLocation();
    let date, chinese;
    if(unknown.checked) {
      data={unknown:true,day,gender,zone};
    } else {
      date=readCivil(day,time,zone);
      chinese=chineseCharts(date,gender,zone);
      const western=withBirthTimeSamples(westernChart(date,coordinates),
        [-5,5].map(minutes=>[minutes,westernChart(new Date(date.getTime()+minutes*60000),coordinates)]));
      data={chinese,western,birth:date,ziweiReading:ziweiReading(chinese.ziwei),
        ziweiPeriods:ziweiTimeline(chinese.ziwei),baziPeriods:baziTimeline(date,chinese.pillars,gender)};
    }
    $("#result-meta").textContent=[day,unknown.checked?"時間不確定":time,label,
      chinese?.daylightConversion?"中式盤換算標準時間 "+chinese.localTime:""].filter(Boolean).join("　·　");
    selectedZodiac=null;
    selected=unknown.checked?"bazi":"ziwei";
    $("#timeline").hidden=false;
    $("#timeline-controls").hidden=unknown.checked;
    $("#timeline-summary").textContent="";
    $("#timeline-status").textContent=unknown.checked?"出生時間未定，時間軸暫停。可先查看八字日期參考。":"";
    if (unknown.checked) {
      render();
    } else {
      const today=ymd(Date.now());
      const birthDay=ymd(date);
      const firstDay=today<birthDay?birthDay:today;
      queryDate.value=firstDay>"2099-12-31"?"2099-12-31":firstDay;
      queryClock.value=queryDate.value===birthDay && timelineClock(date)>"12:00:00"?timelineClock(date):"12:00:00";
      syncYear();
      updateTimeline();
    }
    results.hidden=false;
    $("#"+(unknown.checked?"result-heading":"timeline-title")).setAttribute("tabindex","-1");
    $("#"+(unknown.checked?"result-heading":"timeline-title")).focus();
  } catch(error) {
    results.hidden=true;
    $("#timeline").hidden=true;
    status.textContent=error.message||"排盤失敗，請核對輸入資料。";
  }
});
$("#demo").addEventListener("click",()=>{
  $("#date").value="2000-01-01"; clock.value="12:00"; unknown.checked=false;
  clock.disabled=false; clock.required=true; place.value="台北"; $("#gender").value="男";
  syncLocationFields();
  form.requestSubmit();
});
