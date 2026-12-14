import {
  sites, signs, readCivil, resolveTimeZone, westernChart, chineseCharts,
  orbText,
} from "./engine.mjs";
import { westAnalysis, westDetails, withBirthTimeSamples } from "./western-reading/reading.mjs";
import { baziReading } from "./bazi-reading/reading.mjs";
import { dayMasters, elementCycle } from "./bazi-reading/day-masters.mjs";
import { assessStructure } from "./bazi-reading/season.mjs";
import { synthesizeBaziClassical } from "./bazi-reading/classical.mjs";
import { ziweiReading } from "./ziwei-reading/reading.mjs";
import { majorStars } from "./ziwei-reading/major-stars.mjs";
import { portraits } from "./ziwei-reading/portraits.mjs";
import { analyzeQintian } from "./ziwei-reading/qintian.mjs";
import { changeYear, queryStamp, ymd, clock as timelineClock } from "./timeline/calendar.mjs";
import { ziweiTimeline, ziweiAt } from "./timeline/ziwei.mjs";
import { baziTimeline, baziAt } from "./timeline/bazi.mjs";
import { transitsAt } from "./timeline/transit.mjs";
import { timelineSummary, renderZiweiTimeline, renderBaziTimeline, renderTransitTimeline } from "./timeline/panel.mjs";
import { heluoAnalysis } from "./extra/heluo.mjs";
import { analyzeWuyunYear } from "./extra/wuyun.mjs";
import { crossSystemResonance } from "./extra/synthesis.mjs";
import { scanZeriRange, ZERI_EVENTS, BRANCH_TO_ZODIAC } from "./extra/zeri.mjs";
import { castMeihuaByTime, castMeihuaByNumbers } from "./extra/meihua.mjs";

const $ = (s) => document.querySelector(s);
const form = $("#birth-form");
const results = $("#results");
const status = $("#status");
const place = $("#place");
const unknown = $("#unknown");
const clock = $("#time");
const output = $("#chart-panel");
const TAB_ORDER = ["ziwei", "bazi", "west", "heluo", "wuyun", "zeri", "meihua"];
let selected = "ziwei", data = null;
let snapshot = null;
let queued = 0;
let selectedZodiac = null;
let selectedFlyBranch = null;
const todayYmd = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const zeriState = { start: todayYmd(), days: 30, event: "通用", avoid: "" };
const meihuaState = { question: "", n1: "", n2: "", n3: "", result: null, error: "" };

const zodiacArt = JSON.parse($("#zodiac-art-data").textContent);
const ziweiArt = JSON.parse($("#ziwei-art-data").textContent);
const elementArt = JSON.parse($("#element-art-data").textContent);
const portraitDialog = $("#ziwei-portrait");
const portraitSelect = $("#ziwei-portrait-select");
for (const name of Object.keys(portraits)) portraitSelect.add(new Option(name, name));
const zodiacNames = "Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces".split(" ");
const slider = $("#timeline-slider"), yearInput = $("#timeline-year"), queryDate = $("#timeline-date");
const queryClock = $("#timeline-clock"), orbInput = $("#timeline-orb");

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]);

// ---------- 本地命盤簿（純本機 localStorage） ----------
const PROFILE_KEY = "fortune_saved_profiles_v1";
const savedSelect = $("#saved-profiles");
function loadProfiles() {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || "[]"); }
  catch { return []; }
}
function storeProfiles(list) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(list)); } catch {}
}
function refreshProfileSelect(keepId = "") {
  const list = loadProfiles();
  savedSelect.innerHTML = `<option value="">— 本地命盤簿（共 ${list.length} 筆，純本機儲存）—</option>`;
  for (const p of list) {
    savedSelect.add(new Option(`${p.name}（${p.day} ${p.unknown ? "時間不確定" : p.time}・${p.gender}）`, p.id));
  }
  if (keepId) savedSelect.value = keepId;
}
refreshProfileSelect();

$("#save-profile").addEventListener("click", () => {
  const day = $("#date").value, time = clock.value, gender = $("#gender").value;
  const defaultName = `${day} ${gender}`;
  const name = (window.prompt("請輸入這組命盤的稱呼（僅儲存在本機瀏覽器）：", defaultName) || "").trim();
  if (!name) return;
  const id = String(Date.now());
  const entry = {
    id, name, day, time, unknown: unknown.checked, gender, place: place.value,
    latitude: $("#latitude").value, longitude: $("#longitude").value, birthZone: $("#birth-zone").value,
    optTrueSolar: $("#opt-truesolar").value, optLateZi: $("#opt-latezi").value,
    optGeng: $("#opt-geng").value, optHouse: $("#opt-house").value,
  };
  const list = loadProfiles();
  list.unshift(entry);
  storeProfiles(list);
  refreshProfileSelect(id);
});
savedSelect.addEventListener("change", () => {
  const id = savedSelect.value;
  if (!id) return;
  const p = loadProfiles().find((item) => item.id === id);
  if (!p) return;
  $("#date").value = p.day;
  clock.value = p.time || "12:00";
  unknown.checked = !!p.unknown;
  clock.disabled = unknown.checked;
  clock.required = !unknown.checked;
  $("#gender").value = p.gender || "男";
  place.value = p.place || "台北";
  $("#latitude").value = p.latitude || "";
  $("#longitude").value = p.longitude || "";
  $("#birth-zone").value = p.birthZone || "";
  if (p.optTrueSolar) $("#opt-truesolar").value = p.optTrueSolar;
  if (p.optLateZi) $("#opt-latezi").value = p.optLateZi;
  if (p.optGeng) $("#opt-geng").value = p.optGeng;
  if (p.optHouse) $("#opt-house").value = p.optHouse;
  syncLocationFields();
  form.requestSubmit();
});
$("#delete-profile").addEventListener("click", () => {
  const id = savedSelect.value;
  if (!id) return;
  const list = loadProfiles().filter((item) => item.id !== id);
  storeProfiles(list);
  refreshProfileSelect();
});

// ---------- 人生時間軸與三盤共鳴 ----------
const syncYear = () => {
  const value = queryDate.value.slice(0, 4);
  slider.value = value; yearInput.value = value; $("#timeline-year-label").value = value + " 年";
};

function renderResonance(cards) {
  const box = $("#timeline-resonance");
  if (!cards || !cards.length) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  box.hidden = false;
  box.innerHTML = `<h3>三盤交叉共鳴總結（${esc(queryDate.value.slice(0, 4))} 年）</h3>
  <div class="resonance-grid">${cards.map((c) => `
    <article class="resonance-card">
      <h4><span>${esc(c.title)}</span><span class="badge${c.systemCount === 3 ? "" : " badge-mint"}">${c.systemCount === 3 ? "三盤共鳴" : "雙盤共鳴"}</span></h4>
      <ul>
        ${c.ziwei.length ? `<li><strong>紫微：</strong>${esc(c.ziwei.join("；"))}</li>` : ""}
        ${c.bazi.length ? `<li><strong>八字：</strong>${esc(c.bazi.join("；"))}</li>` : ""}
        ${c.west.length ? `<li><strong>占星：</strong>${esc(c.west.join("；"))}</li>` : ""}
      </ul>
      <p class="resonance-advice">行動建議：${esc(c.advice)}</p>
    </article>`).join("")}</div>`;
}

function updateTimeline() {
  if (!data || data.unknown) return;
  try {
    const stamp = queryStamp(queryDate.value, queryClock.value);
    syncYear();
    snapshot = {
      ziwei: ziweiAt(data.chinese.ziwei, data.ziweiPeriods, stamp, data.birth),
      bazi: baziAt(data.chinese.pillars, data.baziPeriods, stamp, data.birth),
      west: transitsAt(data.western, stamp, Number(orbInput.value)),
    };
    const qYear = Number(queryDate.value.slice(0, 4));
    const qMonth = Number(queryDate.value.slice(5, 7));
    const qDay = Number(queryDate.value.slice(8, 10));
    const age = Math.max(1, qYear - Number(data.day.slice(0, 4)) + 1);
    snapshot.heluo = heluoAnalysis(data.chinese.pillars, data.gender, age);
    snapshot.wuyun = analyzeWuyunYear(qYear, qMonth, qDay);
    snapshot.resonance = crossSystemResonance(snapshot, data.qintian);

    $("#timeline-status").textContent = "";
    $("#timeline-summary").innerHTML = timelineSummary(snapshot, esc);
    renderResonance(snapshot.resonance);
  } catch (err) {
    snapshot = null;
    $("#timeline-status").textContent = err.message;
    $("#timeline-summary").textContent = "";
    renderResonance(null);
  }
  render();
}
function queueTimeline() {
  clearTimeout(queued);
  queued = setTimeout(updateTimeline, 0);
}
function chooseYear(value) {
  if (!Number.isInteger(value) || value < 1901 || value > 2099) {
    $("#timeline-status").textContent = "請輸入 1901–2099 之間的年份。";
    return;
  }
  queryDate.value = changeYear(queryDate.value || ymd(Date.now()), value);
  syncYear();
  queueTimeline();
}
slider.addEventListener("input", () => chooseYear(Number(slider.value)));
yearInput.addEventListener("change", () => chooseYear(Number(yearInput.value)));
for (const el of [queryDate, queryClock, orbInput]) el.addEventListener("input", queueTimeline);

function timelineView() {
  if (!snapshot) return "";
  if (selected === "ziwei") return renderZiweiTimeline(snapshot.ziwei, data.ziweiPeriods, esc);
  if (selected === "bazi") return renderBaziTimeline(snapshot.bazi, data.baziPeriods, esc);
  if (selected === "west") return renderTransitTimeline(snapshot.west, esc);
  return "";
}

// ---------- 地點與表單欄位 ----------
for (const name of Object.keys(sites)) place.add(new Option(name, name));
place.add(new Option("自訂出生地", "custom"));
place.value = "台北";
const latitude = $("#latitude"), longitude = $("#longitude"), birthZone = $("#birth-zone");
function syncLocationFields() {
  const custom = place.value === "custom";
  $("#custom-location").hidden = !custom;
  $("#preset-location-note").hidden = custom;
  for (const input of [latitude, longitude, birthZone]) input.disabled = !custom;
}
place.addEventListener("change", syncLocationFields);
syncLocationFields();

function selectedLocation() {
  if (place.value !== "custom") return { coordinates: sites[place.value], label: "台灣・" + place.value };
  const lat = Number(latitude.value), lon = Number(longitude.value);
  if (!latitude.value || !Number.isFinite(lat) || Math.abs(lat) >= 90) {
    throw new RangeError("緯度須大於 −90° 且小於 90°。");
  }
  if (!longitude.value || !Number.isFinite(lon) || Math.abs(lon) > 180) {
    throw new RangeError("經度須介於 −180° 至 180°。");
  }
  const zone = resolveTimeZone(birthZone.value);
  return { coordinates: [lat, lon], zone, label: `自訂出生地 ${lat}°, ${lon}° ・ ${zone.name}` };
}
unknown.addEventListener("change", () => {
  clock.disabled = unknown.checked;
  clock.required = !unknown.checked;
});

const signDegree = (lon) => {
  const minutes = Math.round(lon * 60) % 21600;
  return signs[Math.floor(minutes / 1800)] + " " + orbText(minutes % 1800 / 60);
};
const blocks = (summary, expanded) => `<section aria-labelledby="read-head" class="readings">
<h3 id="read-head">本命深度解讀</h3>
<nav class="topics" aria-label="解讀目錄">${[...summary, ...expanded].map((item, i) => `<button type="button" data-reading="reading-${i}">${esc(item.title)}</button>`).join("")}</nav>
${[...summary, ...expanded].map((item, i) => `
${i === summary.length ? '<h3 class="detail-heading">分主題細讀</h3>' : ''}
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
  if (target) { document.getElementById(target.dataset.reading)?.focus(); return; }
  const portrait = event.target.closest("[data-ziwei-star]");
  if (portrait) {
    event.stopPropagation();
    portraitSelect.value = portrait.dataset.ziweiStar;
    renderPortrait();
    portraitDialog.showModal();
    return;
  }
  const palaceEl = event.target.closest("[data-palace-branch]");
  if (palaceEl && selected === "ziwei") {
    const br = palaceEl.dataset.palaceBranch;
    selectedFlyBranch = selectedFlyBranch === br ? null : br;
    render();
    return;
  }
  if (event.target.closest("[data-meihua-time]")) {
    meihuaState.question = output.querySelector("#mh-q")?.value.trim() || "";
    meihuaState.error = "";
    meihuaState.result = castMeihuaByTime(new Date(), meihuaState.question);
    render();
    return;
  }
  if (event.target.closest("[data-meihua-num]")) {
    meihuaState.question = output.querySelector("#mh-q")?.value.trim() || "";
    meihuaState.n1 = output.querySelector("#mh-n1")?.value.trim() || "";
    meihuaState.n2 = output.querySelector("#mh-n2")?.value.trim() || "";
    meihuaState.n3 = output.querySelector("#mh-n3")?.value.trim() || "";
    try {
      meihuaState.error = "";
      meihuaState.result = castMeihuaByNumbers(meihuaState.n1, meihuaState.n2, meihuaState.n3, meihuaState.question);
    } catch (err) {
      meihuaState.error = err.message;
    }
    render();
    return;
  }
  if (event.target.closest("[data-meihua-rand]")) {
    meihuaState.question = output.querySelector("#mh-q")?.value.trim() || "";
    const r1 = Math.floor(Math.random() * 64) + 1;
    const r2 = Math.floor(Math.random() * 64) + 1;
    const r3 = Math.floor(Math.random() * 6) + 1;
    meihuaState.n1 = String(r1); meihuaState.n2 = String(r2); meihuaState.n3 = String(r3);
    meihuaState.error = "";
    meihuaState.result = castMeihuaByNumbers(r1, r2, r3, meihuaState.question);
    render();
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

// ---------- 子平八字渲染（含三書診斷、司令、空亡、長生、納音、真太陽時） ----------
function renderBaziElements(pillars) {
  const dayStem = pillars[2].value[0];
  const dayElement = dayMasters[dayStem].element;
  const counts = Object.fromEntries([...elementCycle].map((element) => [element, 0]));
  for (const { value, hidden } of pillars) {
    counts[dayMasters[value[0]].element]++;
    counts[dayMasters[hidden[0].stem].element]++;
  }
  const cards = [...elementCycle].map((element) => `<li class="${element === dayElement ? "day-element" : ""}">
    <img src="${elementArt[element]}" width="300" height="628" alt="${element}">
    <span>${counts[element]} 個</span>
  </li>`).join("");
  return `<section class="bazi-elements" aria-labelledby="bazi-elements-title">
    <div class="bazi-elements-heading">
      <h3 id="bazi-elements-title">五行分布</h3>
      <p>你的日主 <strong>${dayStem}${dayElement}</strong></p>
    </div>
    <ul class="bazi-element-cards" role="list">${cards}</ul>
    <p class="note">四個天干與四個地支的本氣各計一次，共八個。命局強弱與喜用可見下方古典三書總結。</p>
  </section>`;
}

function renderBazi(chinese, period, classical, activeBazi) {
  const { summary, expanded } = baziReading(chinese);
  const cards = chinese.pillars.map((p) => `<article class="pillar">
    <p>${esc(p.label)} · ${esc(p.ten)}</p>
    <strong>${esc(p.value)}</strong>
    <p>藏干　${esc(p.hidden.map((h) => h.stem + h.ten).join("、"))}</p>
    <p class="pillar-meta">長生：${esc(p.changSheng)}｜納音：${esc(p.naYin)}<br>空亡：${esc(p.kongWang)}</p>
  </article>`).join("");

  const dayKW = chinese.pillars[2].kongWang;
  const activeLuckVal = activeBazi?.active?.value;
  const luckInKW = activeLuckVal && dayKW.includes(activeLuckVal[1]);
  const solar = chinese.trueSolarInfo;
  const solarLine = solar
    ? `真太陽時（經度 ${solar.lon}°）校正 ${solar.offsetMinutes >= 0 ? "+" : ""}${solar.offsetMinutes} 分 → ${solar.clockTime}（目前排盤${solar.enabled ? "已套用真太陽時" : "採當地鐘錶時間，可於上方進階選項開啟"}）`
    : "";
  const cmdLine = chinese.commander
    ? `月令司令：交節後第 ${chinese.commander.daysSinceJie} 天 → ${chinese.commander.stem}（${chinese.commander.ten}・${chinese.commander.qi}司令）`
    : "";

  const classicalHtml = classical ? `<section class="classical-card" aria-label="古典三書綜合診斷">
    <h4>古典三書綜合診斷（《子平真詮》×《窮通寶鑑》×《滴天髓》）</h4>
    <dl class="classical-grid">
      <div><dt>格局定名（子平真詮）</dt><dd>${esc(classical.pattern.name)}｜${esc(classical.pattern.mode)}</dd></div>
      <div><dt>立格依據</dt><dd>${esc(classical.pattern.basis)}</dd></div>
      <div><dt>調候首選（窮通寶鑑）</dt><dd>${esc(classical.qiongtong.primary)}${esc(classical.qiongtong.primaryEl)}（佐 ${esc(classical.qiongtong.assist)}${esc(classical.qiongtong.assistEl)}）</dd></div>
      <div><dt>核心喜用五行</dt><dd>${classical.favorable.map((e) => `<span class="badge badge-mint">${esc(e)}</span>`).join(" ")}</dd></div>
      <div><dt>最忌五行</dt><dd>${classical.unfavorable.map((e) => `<span class="badge badge-warn">${esc(e)}</span>`).join(" ")}</dd></div>
      <div><dt>日柱旬空檢核</dt><dd>${esc(dayKW)}空亡${luckInKW ? `（目前大運 ${esc(activeLuckVal)} 落日柱空亡，宜務實防虛耗）` : ""}</dd></div>
    </dl>
    <p class="note">${esc(classical.qiongtong.status)}。${esc(classical.medicineNote)}</p>
  </section>` : "";

  return `<h3>四柱命盤</h3><div class="pillars">${cards}</div>
  <p class="muted">節令區間　${esc(chinese.fromTerm)}至${esc(chinese.nextTerm)}${cmdLine ? "　｜　" + esc(cmdLine) : ""}</p>
  ${solarLine ? `<p class="note">${esc(solarLine)}</p>` : ""}
  ${classicalHtml}
  ${renderBaziElements(chinese.pillars)}${period}${blocks(summary, expanded)}`;
}

// ---------- 紫微斗數渲染（三合＋欽天四化：來因宮、離心／向心自化、點擊飛星） ----------
const locations = { 巳:[1,1], 午:[1,2], 未:[1,3], 申:[1,4], 辰:[2,1], 酉:[2,4], 卯:[3,1], 戌:[3,4], 寅:[4,1], 丑:[4,2], 子:[4,3], 亥:[4,4] };
const starStatus = ({ mutagen, brightness }) => [mutagen && "化" + mutagen, brightness].filter(Boolean).join(" · ");

function renderLifePalacePortraits(palace) {
  const cards = palace.majorStars.map((star) => {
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

function renderZiwei(z, reading, period, flow, qintian) {
  const lifePalace = z.palaces.find((p) => p.name === "命宮");
  const overlays = new Map((flow?.overlays ?? []).map((p) => [p.branch, p]));
  const flyResult = selectedFlyBranch ? qintian.flyFrom(selectedFlyBranch) : null;
  const flyHitBranches = new Set((flyResult?.targets || []).map((t) => t.branch));

  const cards = z.palaces.map((p) => {
    const [row, col] = locations[p.earthlyBranch];
    const principal = p.majorStars.map((s) => {
      const status = starStatus(s);
      return `<li><button class="ziwei-star" type="button" data-ziwei-star="${esc(s.name)}" aria-haspopup="dialog">${esc(s.name)}</button>${status ? `<small>${esc(status)}</small>` : ""}</li>`;
    }).join("");
    const second = p.minorStars.map((s) => s.name + (s.mutagen ? "化" + s.mutagen : "")).join("　");
    const overlay = overlays.get(p.earthlyBranch);
    const stack = overlay ? `<div class="palace-overlays">
      ${overlay.decadal ? `<span>大限${esc(overlay.decadal)}</span>` : ""}
      <span>流年${esc(overlay.yearly)}</span>
    </div>` : "";
    const isLaiyin = qintian?.laiyin?.branch === p.earthlyBranch;
    const outs = qintian?.centrifugal?.get(p.earthlyBranch) || [];
    const ins = qintian?.centripetal?.get(p.earthlyBranch) || [];
    const zihuaHtml = (outs.length || ins.length)
      ? `<div class="zihua-tags">${outs.map((o) => `<span class="zihua-out" title="${esc(o.star)}離心自化${esc(o.tag)}">${esc(o.star)}${esc(o.code)}</span>`).join("")}${ins.map((i) => `<span class="zihua-in" title="對宮${esc(i.fromPalace)}向心自化${esc(i.tag)}入本宮">←${esc(i.star)}${esc(i.code)}</span>`).join("")}</div>`
      : "";
    const flyCls = selectedFlyBranch === p.earthlyBranch
      ? " palace-fly-source"
      : (flyHitBranches.has(p.earthlyBranch) ? " palace-fly-hit" : "");

    return `<article class="palace${p.name === "命宮" ? " central" : ""}${flyCls}" style="grid-area:${row}/${col}" data-palace-branch="${esc(p.earthlyBranch)}" title="點擊查看此宮宮干飛星四化">
    <h4><span>${esc(p.name)}${isLaiyin ? '<span class="laiyin-badge">來因</span>' : ""}</span><small>${esc(p.heavenlyStem + p.earthlyBranch)}</small></h4>
    ${principal ? `<ul class="ziwei-stars">${principal}</ul>` : "<p>無十四主星</p>"}<p class="muted">${esc(second)}</p>${p.isBodyPalace ? "<p>身宮</p>" : ""}${zihuaHtml}${stack}</article>`;
  }).join("");

  const flyPanelHtml = flyResult
    ? `<section class="fly-panel" aria-live="polite">
        <h4>立太極飛星｜${esc(flyResult.source.name)}（${esc(flyResult.source.stem + flyResult.source.branch)}）宮干四化（再點一次取消）</h4>
        <div class="fly-chips">${flyResult.targets.map((t) => `<span class="fly-chip"><strong>${esc(t.full)}（${esc(t.key)}）</strong>：${esc(t.star)} → ${esc(t.palace)}（${esc(t.branch)}）· <small>${esc(t.relation)}</small></span>`).join("")}</div>
      </section>`
    : `<p class="note">提示：點擊十二宮中任意一宮（非主星按鈕處），可即時高亮顯示該宮的「宮干飛星四化（祿權科忌）」。</p>`;

  const qintianCard = qintian ? `<section class="classical-card" aria-label="欽天四化核心總覽">
    <h4>欽天四化總覽（${qintian.gengMode === "fu" ? "庚干：陽武府同" : "庚干：陽武陰同"}）</h4>
    <dl class="classical-grid">
      <div><dt>先天來因宮</dt><dd>${qintian.laiyin ? `${esc(qintian.laiyin.name)}（${esc(qintian.laiyin.stem + qintian.laiyin.branch)}）` : "—"}</dd></div>
      <div><dt>生年四化（A祿 / B權 / C科 / D忌）</dt><dd>${qintian.birthSihua.map((s) => `${s.key}${s.label}：${s.star}(${s.palace})`).join("｜")}</dd></div>
      <div><dt>自化統計</dt><dd>離心自化 ${qintian.allSelfTransforms.filter((x) => x.type === "離心").length} 處｜向心自化 ${qintian.allSelfTransforms.filter((x) => x.type === "向心").length} 處</dd></div>
    </dl>
    ${qintian.laiyin ? `<p class="note">${esc(qintian.laiyin.note)}</p>` : ""}
  </section>` : "";

  const { summary, details } = reading;
  return `<div class="ziwei-chart-heading"><h3>十二宮本命盤</h3>
  <button type="button" data-ziwei-star="紫微" aria-haspopup="dialog">十四主星圖鑑</button></div>
  <div class="palaces">${cards}
  <article class="palace center"><strong>${esc(z.fiveElementsClass)}</strong><p>${esc(z.lunarDate)}　${esc(z.time)}</p></article></div>
  ${flyPanelHtml}${qintianCard}${renderLifePalacePortraits(lifePalace)}${period}${blocks(summary, details)}`;
}

// ---------- 西洋占星渲染（含北交點、幸運點與分宮制） ----------
function renderZodiacGallery(sunSign) {
  const index = selectedZodiac ?? sunSign ?? 0;
  const options = signs.map((sign, i) => `<option value="${i}"${i === index ? " selected" : ""}>${sign}座</option>`).join("");
  return `<section class="zodiac-gallery" aria-labelledby="zodiac-gallery-title">
    <div class="zodiac-gallery-heading">
      <div><h3 id="zodiac-gallery-title">十二星座星線圖</h3>
      ${sunSign === undefined ? "" : `<p class="muted">本命太陽 · ${signs[sunSign]}座</p>`}</div>
      <label>瀏覽星座<select data-zodiac-select>${options}</select></label>
    </div>
    <figure class="zodiac-art">
      <img src="${zodiacArt[index]}" alt="${signs[index]}座金色星線插畫" width="960" height="720">
      <figcaption aria-hidden="true"${index === 1 ? " hidden" : ""}>${signs[index]}座<span>${zodiacNames[index].toUpperCase()}</span></figcaption>
    </figure>
    <p class="note">星點與連線為藝術示意。</p>
  </section>`;
}
output.addEventListener("change", (event) => {
  if (event.target.matches("[data-zeri-ctrl]")) {
    zeriState.start = output.querySelector("#zr-start")?.value || todayYmd();
    zeriState.days = Number(output.querySelector("#zr-days")?.value || 30);
    zeriState.event = output.querySelector("#zr-event")?.value || "通用";
    zeriState.avoid = output.querySelector("#zr-avoid")?.value ?? "";
    render();
    return;
  }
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

function renderWest(w, period) {
  const svg = (tag, attrs, txt = "") => `<${tag} ${attrs}>${txt}</${tag}>`;
  const point = (lon, r) => {
    const a = (lon - w.asc) * Math.PI / 180;
    return [280 - r * Math.cos(a), 280 + r * Math.sin(a)];
  };
  const line = (a, b, stroke) => svg("line", `x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${stroke}"`);
  const text = (lon, r, str, fill = "#e9d9bb") => {
    const [x, y] = point(lon, r);
    return svg("text", `x="${x}" y="${y}" fill="${fill}" text-anchor="middle" dominant-baseline="middle"`, esc(str));
  };
  const circle = (x, y, r, fill = "#182435") => svg("circle", `cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#506579"`);
  const zodiac = signs.map((s, i) => line(point(i * 30, 210), point(i * 30, 245), "#65778a") + text(i * 30 + 15, 228, s));
  const houses = w.cusps.map((c, i) => line(point(c, 119), point(c, 209), i % 3 === 0 ? "#d5b180" : "#506579")
    + text(c + (((w.cusps[(i + 1) % 12] - c) + 360) % 360) / 2, 136, i + 1, "#aabfce"));
  const aspectColors = { 0: "#d7af73", 60: "#73a99f", 90: "#b97586", 120: "#73a99f", 180: "#b97586" };
  const aspectLines = w.aspects.map((a) => line(point(a.a.lon, 118), point(a.b.lon, 118), aspectColors[a.angle]));
  const sorted = [...w.points].sort((a, b) => a.lon - b.lon);
  const gap = sorted.map((p, i) => (p.lon - sorted[(i + 9) % 10].lon + 360) % 360);
  const start = gap.indexOf(Math.max(...gap)), order = [...sorted.slice(start), ...sorted.slice(0, start)];
  const first = order[0].lon;
  let previous = -9;
  const markers = order.map((p) => {
    const offset = Math.max((p.lon - first + 360) % 360, previous + 9);
    previous = offset;
    const truePoint = point(p.lon, 207), visual = point(first + offset, 175);
    return line(truePoint, visual, "#a68d6d") + circle(...truePoint, 3, "#e1c798")
      + circle(...visual, 13, "#253a50") + text(first + offset, 175, "☉☽☿♀♂♃♄♅♆♇"[p.i]);
  });
  const wheel = `<svg viewBox="0 0 560 560" role="img" aria-label="十二星座、宮位和相位圓盤">
    ${[245, 210, 119].map((r) => circle(280, 280, r)).join("")}
    ${[...zodiac, ...houses, ...aspectLines, ...markers, text(w.asc, 265, "ASC"), text(w.mc, 265, "MC")].join("")}</svg>`;
  const rows = w.points.map((p) => `<tr><th scope="row">${esc(p.name)}</th><td>${esc(signDegree(p.lon))}${p.retro ? " R" : ""}</td><td>${p.house}</td></tr>`).join("");
  const extraRows = (w.extraPoints || []).map((ep) => `<tr><th scope="row">${esc(ep.symbol + " " + ep.name)}</th><td>${esc(signDegree(ep.lon))}<br><small>${esc(ep.note)}</small></td><td>${ep.house}</td></tr>`).join("");
  const table = `<table><caption>熱帶黃道 · ${esc(w.houseSystem)}</caption><thead><tr><th>星體</th><th>位置</th><th>宮</th></tr></thead>
    <tbody>${rows}${extraRows}<tr><th>上升</th><td colspan="2">${esc(signDegree(w.asc))}</td></tr>
    <tr><th>天頂</th><td colspan="2">${esc(signDegree(w.mc))}</td></tr></tbody></table>`;
  return `<h3>西洋本命盤</h3><div class="western">${wheel}${table}</div>
    <p class="muted">主要相位容許度 5°。R 代表逆行。已加入平均北交點（☊）與福點（⊗）。</p>${renderZodiacGallery(w.points[0].sign)}${period}${blocks(westAnalysis(w), westDetails(w))}`;
}

// ---------- 河洛易經卦渲染 ----------
function renderYaoStack(bits, highlightPos, label = "元堂") {
  const names = ["初", "二", "三", "四", "五", "上"];
  return `<div class="yao-stack">${bits.map((b, i) => {
    const pos = i + 1;
    const isHit = pos === highlightPos;
    const bar = b === 1
      ? `<span class="yao-yang"></span>`
      : `<span class="yao-yin"></span><span class="yao-yin"></span>`;
    return `<div class="yao-line${isHit ? " yao-active" : ""}"><span>${names[i]}爻</span><div class="yao-bar">${bar}</div><span>${isHit ? label : ""}</span></div>`;
  }).join("")}</div>`;
}

function renderHeluo(heluo) {
  if (!heluo) return "<p>需要完整出生時間以排《河洛理數》先後天卦。</p>";
  const rows = heluo.schedule.map((s) => `<tr class="${s.active ? "step-active" : ""}">
    <td>${esc(s.phase)}</td><td>${esc(s.hexName)}</td><td>${esc(s.yaoLabel)}</td>
    <td>${esc(s.polarity)}</td><td>${s.fromAge}–${s.untilAge} 歲</td><td>${esc(s.theme)}</td>
  </tr>`).join("");
  return `<h3>《河洛理數》八字轉易經本命卦</h3>
  <p class="muted">天數總和 ${heluo.heavenSum}（洛書數 ${heluo.hNum}）｜地數總和 ${heluo.earthSum}（洛書數 ${heluo.eNum}）｜元堂落 <strong>${esc(heluo.yuantangLabel)}</strong></p>
  <div class="hex-grid">
    <article class="hex-card">
      <h4>先天本命卦：${esc(heluo.preHex.name)}（${esc(heluo.preHex.upper)}上${esc(heluo.preHex.lower)}下）</h4>
      ${renderYaoStack(heluo.preBits, heluo.yuantang)}
      <p>${esc(heluo.preHex.summary)}</p>
      <p class="note">主導前半生先天格局與人生底色，元堂在${esc(heluo.yuantangLabel)}。</p>
    </article>
    <article class="hex-card">
      <h4>後天運化卦：${esc(heluo.postHex.name)}（${esc(heluo.postHex.upper)}上${esc(heluo.postHex.lower)}下）</h4>
      ${renderYaoStack(heluo.postBits, heluo.postYuantang)}
      <p>${esc(heluo.postHex.summary)}</p>
      <p class="note">由先天卦元堂爻變動並上下易位而成，元堂隨之移至${esc(heluo.postYuantangLabel)}，主導後半生轉折與修煉方向。</p>
    </article>
  </div>
  <section class="classical-card">
    <h4>目前時間軸大運爻位：${esc(heluo.activeLuck.phase)} · ${esc(heluo.activeLuck.hexName)} ${esc(heluo.activeLuck.yaoLabel)}（虛歲 ${heluo.activeLuck.fromAge}–${heluo.activeLuck.untilAge}）</h4>
    <p>${esc(heluo.activeLuck.theme)}</p>
  </section>
  <h4>陽九陰六大運全表</h4>
  <div class="timeline-table"><table><thead><tr><th>階段</th><th>卦名</th><th>爻位</th><th>陽九／陰六</th><th>虛歲區間</th><th>哲理指引</th></tr></thead>
  <tbody>${rows}</tbody></table></div>`;
}

// ---------- 五運六氣養生渲染 ----------
function renderWuyun(natalWy, flowWy) {
  const stepRows = (flowWy?.sixSteps || []).map((s) => `<tr class="${s.active ? "step-active" : ""}">
    <td>${esc(s.label)}${s.active ? "（目前）" : ""}</td><td>${esc(s.range)}</td>
    <td>${esc(s.mainQi)}</td><td>${esc(s.guestQi)}</td><td>${esc(s.relation)}</td>
  </tr>`).join("");
  return `<h3>《黃帝內經・五運六氣》體質與年度養生</h3>
  <div class="wuyun-grid">
    <article class="wuyun-card">
      <h4>先天體質盤（${esc(natalWy.year)} ${esc(natalWy.gz)} 年）</h4>
      <p><strong>歲運（中運）：</strong>${esc(natalWy.suiyun)}｜主臟腑：${esc(natalWy.yunOrgan)}</p>
      <p><strong>司天之氣：</strong>${esc(natalWy.sitian)}</p>
      <p><strong>在泉之氣：</strong>${esc(natalWy.zaiquan)}</p>
      ${natalWy.tags.length ? `<p><span class="badge">${esc(natalWy.tags.join("、"))}</span></p>` : ""}
      <p class="note">${esc(natalWy.yunDesc)}</p>
      <p class="resonance-advice">日常調養建議：${esc(natalWy.careTip)}</p>
    </article>
    ${flowWy ? `<article class="wuyun-card">
      <h4>時間軸流年運氣（${esc(flowWy.year)} ${esc(flowWy.gz)} 年）</h4>
      <p><strong>流年歲運：</strong>${esc(flowWy.suiyun)}｜主臟腑：${esc(flowWy.yunOrgan)}</p>
      <p><strong>流年司天：</strong>${esc(flowWy.sitian)}</p>
      <p><strong>流年在泉：</strong>${esc(flowWy.zaiquan)}</p>
      ${flowWy.currentStep ? `<p><strong>查詢日期所處：</strong>${esc(flowWy.currentStep.label)}（主氣 ${esc(flowWy.currentStep.mainQi)} × 客氣 ${esc(flowWy.currentStep.guestQi)} → ${esc(flowWy.currentStep.relation)}）</p>` : ""}
      <p class="resonance-advice">當年重點保養：${esc(flowWy.careTip)}</p>
    </article>` : ""}
  </div>
  ${flowWy ? `<h4>${esc(flowWy.year)} ${esc(flowWy.gz)} 年六步氣全覽（大寒起初之氣）</h4>
  <div class="timeline-table"><table><thead><tr><th>氣步</th><th>節氣區間</th><th>主氣</th><th>客氣</th><th>客主加臨順逆</th></tr></thead>
  <tbody>${stepRows}</tbody></table></div>` : ""}
  <p class="note">五運六氣為古典體質與季節養生參考，非醫療診斷；若有身體不適請諮詢專業醫師。</p>`;
}

// ---------- 《協紀辨方書》個人化黃道擇日渲染 ----------
function renderZeri() {
  const natalYearBranch = data && !data.unknown ? data.chinese.pillars[0].value[1] : "";
  const effectiveAvoid = zeriState.avoid === "none" ? "" : (zeriState.avoid || natalYearBranch);
  const avoidLabel = effectiveAvoid ? `自動避開沖屬「${BRANCH_TO_ZODIAC[effectiveAvoid]}（${effectiveAvoid}）」` : "不限生肖避沖";
  const allDays = scanZeriRange(zeriState.start, zeriState.days, zeriState.event, effectiveAvoid);
  const recommended = allDays
    .filter((d) => !d.clashSelf && (d.grade === "上吉" || d.grade === "吉"))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  const eventOptions = Object.keys(ZERI_EVENTS).map((k) =>
    `<option value="${k}"${k === zeriState.event ? " selected" : ""}>${k}</option>`).join("");
  const zodiacOptions = `<option value="none"${zeriState.avoid === "none" ? " selected" : ""}>不指定避沖</option>` +
    Object.entries(BRANCH_TO_ZODIAC).map(([br, z]) =>
      `<option value="${br}"${effectiveAvoid === br ? " selected" : ""}>避沖屬${z}（${br}）${br === natalYearBranch ? "・命主本命" : ""}</option>`).join("");

  const gradeCls = (g) => g === "上吉" ? "grade-up" : g === "吉" ? "grade-good" : g === "忌" ? "grade-bad" : "";
  const rowHtml = (d) => `<tr>
    <td><strong>${esc(d.dateStr)}</strong>（週${esc(d.weekday)}）<br><small>${esc(d.lunarLabel)} · ${esc(d.dayGZ)}日</small></td>
    <td><span class="${gradeCls(d.grade)}">${esc(d.grade)}</span>（${d.score}分）</td>
    <td>${esc(d.jianchu)}日 · ${esc(d.huangdaoGod)}${d.isHuangdao ? "（黃道）" : "（黑道）"}</td>
    <td>${esc(d.goodTags.join("、") || "—")}</td>
    <td>${esc(d.badTags.join("、") || `沖${d.clashZodiac}`)}</td>
    <td><small>${esc(d.goodHours.slice(0, 4).join("、") || "—")}</small></td>
  </tr>`;

  return `<h3>《協紀辨方書》個人化黃道擇日</h3>
  <p class="muted">依建除十二神、十二值神黃黑道、天德／月德貴人、歲破月破、月三煞與四離四絕篩選，並支援避開命主生肖沖煞（目前：${esc(avoidLabel)}）。</p>
  <div class="tool-controls">
    <div><label for="zr-event">擇日事項</label><select id="zr-event" data-zeri-ctrl>${eventOptions}</select></div>
    <div><label for="zr-start">起始日期</label><input id="zr-start" type="date" value="${esc(zeriState.start)}" min="1901-01-01" max="2099-12-31" data-zeri-ctrl></div>
    <div><label for="zr-days">掃描區間</label><select id="zr-days" data-zeri-ctrl>
      <option value="14"${zeriState.days === 14 ? " selected" : ""}>未來 14 天</option>
      <option value="30"${zeriState.days === 30 ? " selected" : ""}>未來 30 天</option>
      <option value="60"${zeriState.days === 60 ? " selected" : ""}>未來 60 天</option>
    </select></div>
    <div><label for="zr-avoid">個人生肖避沖</label><select id="zr-avoid" data-zeri-ctrl>${zodiacOptions}</select></div>
  </div>
  <h4>精選推薦吉日（共 ${recommended.length} 日，依綜合評分排序）</h4>
  ${recommended.length
    ? `<div class="timeline-table"><table><thead><tr><th>日期／干支</th><th>評等</th><th>建除／黃黑道</th><th>吉神宜事</th><th>禁忌／沖煞</th><th>當日推薦黃道吉時</th></tr></thead><tbody>${recommended.map(rowHtml).join("")}</tbody></table></div>`
    : `<p class="muted">此區間內無上吉／吉日，建議將掃描區間調整為 60 天或更換起始日期。</p>`}
  <details><summary>展開區間內全部 ${allDays.length} 日明細</summary>
    <div class="timeline-table"><table><thead><tr><th>日期／干支</th><th>評等</th><th>建除／黃黑道</th><th>吉神宜事</th><th>禁忌／沖煞</th><th>當日推薦黃道吉時</th></tr></thead><tbody>${allDays.map(rowHtml).join("")}</tbody></table></div>
  </details>`;
}

// ---------- 《梅花易數》快速占卜渲染 ----------
function renderMeihua() {
  const r = meihuaState.result;
  const levelBadge = (lv, rel) => {
    const cls = lv === "good" ? "badge badge-mint" : lv === "bad" || lv === "warn" ? "badge badge-warn" : "badge";
    return `<span class="${cls}">${esc(rel)}</span>`;
  };
  const resultHtml = r ? `
    <section class="classical-card" aria-live="polite">
      <h4>占斷總覽${r.question ? "｜" + esc(r.question) : ""}</h4>
      <p class="muted">${esc(r.method)}｜動爻：<strong>第 ${r.movingYao} 爻</strong>｜${esc(r.tiPosition)}</p>
      <p style="margin-top:8px"><strong>體卦（我方）：</strong>${esc(r.ti.name)}卦（五行屬${esc(r.ti.el)}）— 類象：${esc(r.ti.img)}</p>
      <p style="margin-top:4px"><strong>先天卦數應期參考：</strong>上下卦數之和 = <strong>${r.timingHint}</strong>（視事件大小參斷日／週／月）</p>
    </section>
    <div class="meihua-grid">
      <article class="hex-card">
        <h4>本卦（起因現狀）：${esc(r.main.name)}</h4>
        ${renderYaoStack(r.main.bits, r.movingYao, "動爻")}
        <p>${esc(r.main.upper.name)}(${esc(r.main.upper.el)})上 ／ ${esc(r.main.lower.name)}(${esc(r.main.lower.el)})下</p>
        <p style="margin-top:6px">${levelBadge(r.main.level, r.main.rel)} ${esc(r.main.verdict)}</p>
      </article>
      <article class="hex-card">
        <h4>互卦（發展過程）：${esc(r.mutual.name)}</h4>
        ${renderYaoStack(r.mutual.bits, 0)}
        <p>${esc(r.mutual.upper.name)}(${esc(r.mutual.upper.el)})上 ／ ${esc(r.mutual.lower.name)}(${esc(r.mutual.lower.el)})下</p>
        <p class="note">上互對體：${esc(r.mutual.upRel)}｜下互對體：${esc(r.mutual.loRel)}</p>
      </article>
      <article class="hex-card">
        <h4>變卦（最終結果）：${esc(r.changed.name)}</h4>
        ${renderYaoStack(r.changed.bits, r.movingYao, "變爻")}
        <p>${esc(r.changed.upper.name)}(${esc(r.changed.upper.el)})上 ／ ${esc(r.changed.lower.name)}(${esc(r.changed.lower.el)})下</p>
        <p style="margin-top:6px">${levelBadge(r.changed.level, r.changed.rel)} ${esc(r.changed.verdict)}</p>
        <p class="note">變用類象：${esc(r.changed.yongChanged.img)}</p>
      </article>
    </div>` : `<p class="muted">請先輸入想問的小事，選擇「立即時間起卦」、「報數起卦」或「隨機靈感起卦」，即可秒斷起因、過程與結果。</p>`;

  return `<h3>《梅花易數》日常快速占卜</h3>
  <p class="muted">專為日常決策小事設計（會議提案、買賣詢價、合作意向、尋物方向），不須排本命盤也能隨時起卦。</p>
  <div class="tool-controls">
    <div style="grid-column:1/-1"><label for="mh-q">想占問的事情（選填）</label><input id="mh-q" type="text" value="${esc(meihuaState.question)}" placeholder="例如：今天下午的提案能否順利過關？"></div>
    <div><label for="mh-n1">報數 1（上卦）</label><input id="mh-n1" type="number" min="1" value="${esc(meihuaState.n1)}" placeholder="例如 7"></div>
    <div><label for="mh-n2">報數 2（下卦）</label><input id="mh-n2" type="number" min="1" value="${esc(meihuaState.n2)}" placeholder="例如 18"></div>
    <div><label for="mh-n3">報數 3（動爻，選填）</label><input id="mh-n3" type="number" min="1" value="${esc(meihuaState.n3)}" placeholder="留空則取兩數和"></div>
    <div style="grid-column:1/-1" class="meihua-actions">
      <button type="button" class="primary" style="flex:0 1 auto" data-meihua-time>立即時間起卦（當下農曆時辰）</button>
      <button type="button" data-meihua-num>以輸入報數起卦</button>
      <button type="button" data-meihua-rand>隨機靈感起卦</button>
    </div>
  </div>
  ${meihuaState.error ? `<p id="status" role="alert">${esc(meihuaState.error)}</p>` : ""}
  ${resultHtml}`;
}

// ---------- 一鍵複製結構化 Markdown 報告 ----------
function buildMarkdownReport() {
  if (!data || data.unknown) return "# 命盤報告\n\n尚未輸入完整出生時間。";
  const z = data.chinese.ziwei;
  const lifeP = z.palaces.find((p) => p.name === "命宮");
  const qt = data.qintian;
  const cl = data.baziClassical;
  const w = data.western;
  const hl = snapshot?.heluo || data.heluo;
  const wy = data.natalWuyun;
  const fwy = snapshot?.wuyun;
  const qYear = queryDate.value.slice(0, 4);

  const lines = [
    `# 命盤工作台・五合一整合報告`,
    `- **出生資料**：${data.day} ${data.time}｜${data.gender}｜${data.locationLabel}`,
    `- **查詢時間軸**：${queryDate.value} ${queryClock.value}`,
    ``,
    `## 一、三盤交叉共鳴（${qYear} 年）`,
    ...(snapshot?.resonance?.length
      ? snapshot.resonance.map((c) => `- **${c.title}（${c.systemCount === 3 ? "三盤共鳴" : "雙盤共鳴"}）**\n  - 紫微：${c.ziwei.join("；") || "—"}\n  - 八字：${c.bazi.join("；") || "—"}\n  - 占星：${c.west.join("；") || "—"}\n  - 建議：${c.advice}`)
      : [`- 目前年份無多系統重疊警示，可按各盤細項檢視。`]),
    ``,
    `## 二、紫微斗數（三合＋欽天四化）`,
    `- **基本盤局**：${z.fiveElementsClass}｜農曆 ${z.lunarDate} ${z.time}`,
    `- **命宮**：${lifeP.heavenlyStem}${lifeP.earthlyBranch}（${lifeP.majorStars.map((s) => s.name).join("、") || "空宮"}）｜**來因宮**：${qt.laiyin ? `${qt.laiyin.name}（${qt.laiyin.stem}${qt.laiyin.branch}）` : "—"}`,
    `- **生年四化**：${qt.birthSihua.map((s) => `${s.key}${s.label} ${s.star}(${s.palace})`).join("｜")}`,
    `- **離心／向心自化**：${qt.allSelfTransforms.map((t) => `${t.palace}${t.star}${t.code}`).join("、") || "無"}`,
    ``,
    `## 三、子平八字（三書整合）`,
    `- **四柱**：${data.chinese.pillars.map((p) => `${p.label}${p.value}(${p.ten})`).join("｜")}`,
    `- **月令司令**：${data.chinese.commander ? `${data.chinese.commander.stem}（${data.chinese.commander.ten}・${data.chinese.commander.qi}）` : "—"}｜**日柱空亡**：${data.chinese.pillars[2].kongWang}`,
    `- **格局與喜用**：${cl.pattern.name}｜喜用五行：${cl.favorable.join("、")}｜最忌五行：${cl.unfavorable.join("、")}`,
    `- **調候用神**：${cl.qiongtong.primary}${cl.qiongtong.primaryEl}（${cl.qiongtong.status}）`,
    ``,
    `## 四、西洋占星（${w.houseSystem}）`,
    `- **上升 / 天頂**：ASC ${signDegree(w.asc)}｜MC ${signDegree(w.mc)}`,
    `- **行星與輔助點**：${w.points.map((p) => `${p.name} ${signDegree(p.lon)}(${p.house}宮${p.retro ? " R" : ""})`).join("、")}；${(w.extraPoints || []).map((e) => `${e.name} ${signDegree(e.lon)}(${e.house}宮)`).join("、")}`,
    ``,
    `## 五、河洛易經卦 × 五運六氣`,
    `- **河洛先後天卦**：先天「${hl.preHex.name}」（元堂 ${hl.yuantangLabel}）→ 後天「${hl.postHex.name}」｜目前大運：${hl.activeLuck.phase} ${hl.activeLuck.hexName} ${hl.activeLuck.yaoLabel}`,
    `- **先天五運六氣**：${wy.gz}年 ${wy.suiyun}（${wy.yunOrgan}）｜司天：${wy.sitian}｜在泉：${wy.zaiquan}`,
    ...(fwy ? [`- **流年五運六氣（${fwy.year} ${fwy.gz}）**：${fwy.suiyun}｜${fwy.currentStep ? `當前 ${fwy.currentStep.label}（${fwy.currentStep.mainQi}×${fwy.currentStep.guestQi}，${fwy.currentStep.relation}）` : ""}`] : []),
  ];
  return lines.join("\n");
}

$("#copy-markdown").addEventListener("click", async () => {
  const btn = $("#copy-markdown");
  const text = buildMarkdownReport();
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
    else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    btn.textContent = "已複製 Markdown！";
    setTimeout(() => { btn.textContent = "複製 Markdown 報告"; }, 1800);
  } catch {
    btn.textContent = "複製失敗，請手動選取";
    setTimeout(() => { btn.textContent = "複製 Markdown 報告"; }, 2000);
  }
});

function renderPartial(date, gender, zone) {
  if (selected === "west") {
    return "<h3>需要出生時間</h3><p>西洋星盤的上升和宮位需要出生時間。</p>" + renderZodiacGallery();
  }
  if (selected === "wuyun") {
    return renderWuyun(analyzeWuyunYear(Number(date.slice(0, 4))), analyzeWuyunYear(new Date().getFullYear()));
  }
  const hours = ["00:00", "12:00", "23:59"];
  const charts = hours.flatMap((hour) => {
    try { return [chineseCharts(readCivil(date, hour, zone), gender, zone)]; } catch { return []; }
  });
  if (selected !== "bazi" || !charts.length) {
    return "<h3>需要出生時間</h3><p>紫微命宮、西洋星盤與河洛元堂爻皆需要出生時間。可先到「子平八字」或「五運六氣養生」頁籤查看日期參考。</p>";
  }
  return `<h3>八字日期參考</h3><p>用當日三個抽樣時間比對年、月、日柱。這些是日期參考，節氣或換日交界仍需核對實際時刻。</p>
  <div class="pillars">${["年柱", "月柱", "日柱"].map((name, i) =>
    `<article class="pillar"><p>${name}</p><strong>${esc([...new Set(charts.map((c) => c.pillars[i].value))].join("／"))}</strong></article>`).join("")}</div>`;
}

function render() {
  for (const button of document.querySelectorAll("[data-chart]")) {
    const active = button.dataset.chart === selected;
    button.setAttribute("aria-selected", active);
    button.tabIndex = active ? 0 : -1;
  }
  output.setAttribute("aria-labelledby", "tab-" + selected);
  if (selected === "zeri") { output.innerHTML = renderZeri(); return; }
  if (selected === "meihua") { output.innerHTML = renderMeihua(); return; }
  if (!data) {
    output.innerHTML = "<h3>請先輸入出生資料</h3><p>填寫上方出生資料並點擊排盤，即可查看本命五盤；或直接使用「黃道擇日」與「梅花易數占卜」頁籤。</p>";
    return;
  }
  if (data.unknown) output.innerHTML = renderPartial(data.day, data.gender, data.zone);
  else if (selected === "bazi") output.innerHTML = renderBazi(data.chinese, timelineView(), data.baziClassical, snapshot?.bazi);
  else if (selected === "ziwei") output.innerHTML = renderZiwei(data.chinese.ziwei, data.ziweiReading, timelineView(), snapshot?.ziwei, data.qintian);
  else if (selected === "west") output.innerHTML = renderWest(data.western, timelineView());
  else if (selected === "heluo") output.innerHTML = renderHeluo(snapshot?.heluo || data.heluo);
  else output.innerHTML = renderWuyun(data.natalWuyun, snapshot?.wuyun);
}
function turnTab(name, focus = false) {
  selected = name;
  render();
  if (focus) $("#tab-" + selected).focus();
}
document.querySelectorAll("[data-chart]").forEach((button) => {
  button.addEventListener("click", () => turnTab(button.dataset.chart));
  button.addEventListener("keydown", (event) => {
    const i = TAB_ORDER.indexOf(selected);
    const target = {
      ArrowRight: TAB_ORDER[(i + 1) % TAB_ORDER.length],
      ArrowLeft: TAB_ORDER[(i + TAB_ORDER.length - 1) % TAB_ORDER.length],
      Home: TAB_ORDER[0], End: TAB_ORDER[TAB_ORDER.length - 1],
    }[event.key];
    if (target) { event.preventDefault(); turnTab(target, true); }
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  status.textContent = "";
  clearTimeout(queued);
  snapshot = null;
  selectedFlyBranch = null;
  const day = $("#date").value, time = clock.value, gender = $("#gender").value;
  const useTrueSolar = $("#opt-truesolar").value === "on";
  const lateZiMode = $("#opt-latezi").value;
  const gengMode = $("#opt-geng").value;
  const houseMode = $("#opt-house").value;
  try {
    const { coordinates, zone, label } = selectedLocation();
    let date, chinese;
    if (unknown.checked) {
      data = { unknown: true, day, gender, zone, locationLabel: label };
    } else {
      date = readCivil(day, time, zone);
      chinese = chineseCharts(date, gender, zone, { coordinates, useTrueSolar, lateZiMode });
      const western = withBirthTimeSamples(
        westernChart(date, coordinates, houseMode),
        [-5, 5].map((minutes) => [minutes, westernChart(new Date(date.getTime() + minutes * 60000), coordinates, houseMode)]),
      );
      const normPillars = chinese.pillars.map((p, index) => ({
        label: p.label, index, stem: p.value[0], branch: p.value[1], ten: p.ten, hidden: p.hidden,
      }));
      const baziStruct = assessStructure(normPillars, normPillars[2].stem);
      const baziClassical = synthesizeBaziClassical(normPillars, baziStruct, chinese.commander);
      const qintian = analyzeQintian(chinese.ziwei, chinese.pillars[0].value[0], gengMode);
      const heluo = heluoAnalysis(chinese.pillars, gender, Math.max(1, new Date().getFullYear() - Number(day.slice(0, 4)) + 1));
      const natalWuyun = analyzeWuyunYear(Number(day.slice(0, 4)), Number(day.slice(5, 7)), Number(day.slice(8, 10)));

      data = {
        day, time, gender, locationLabel: label,
        chinese, western, birth: date, baziClassical, qintian, heluo, natalWuyun,
        ziweiReading: ziweiReading(chinese.ziwei),
        ziweiPeriods: ziweiTimeline(chinese.ziwei),
        baziPeriods: baziTimeline(date, chinese.pillars, gender),
      };
    }
    $("#result-meta").textContent = [day, unknown.checked ? "時間不確定" : time, label,
      chinese?.trueSolarInfo?.enabled ? "已啟用真太陽時 " + chinese.trueSolarInfo.clockTime : "",
      chinese?.daylightConversion ? "中式盤換算標準時間 " + chinese.localTime : "",
    ].filter(Boolean).join("　·　");
    selectedZodiac = null;
    selected = unknown.checked ? "bazi" : "ziwei";
    $("#timeline").hidden = false;
    $("#timeline-controls").hidden = unknown.checked;
    $("#timeline-summary").textContent = "";
    renderResonance(null);
    $("#timeline-status").textContent = unknown.checked ? "出生時間未定，時間軸暫停。可先查看八字日期參考或五運六氣。" : "";
    if (unknown.checked) {
      render();
    } else {
      const today = ymd(Date.now());
      const birthDay = ymd(date);
      const firstDay = today < birthDay ? birthDay : today;
      queryDate.value = firstDay > "2099-12-31" ? "2099-12-31" : firstDay;
      queryClock.value = queryDate.value === birthDay && timelineClock(date) > "12:00:00" ? timelineClock(date) : "12:00:00";
      syncYear();
      updateTimeline();
    }
    results.hidden = false;
    $("#" + (unknown.checked ? "result-heading" : "timeline-title")).setAttribute("tabindex", "-1");
    $("#" + (unknown.checked ? "result-heading" : "timeline-title")).focus();
  } catch (error) {
    results.hidden = true;
    $("#timeline").hidden = true;
    status.textContent = error.message || "排盤失敗，請核對輸入資料。";
  }
});

$("#demo").addEventListener("click", () => {
  $("#date").value = "1990-05-15"; clock.value = "10:30"; unknown.checked = false;
  clock.disabled = false; clock.required = true; place.value = "台北"; $("#gender").value = "男";
  syncLocationFields();
  form.requestSubmit();
});
for (const [btnId, tab] of [["#quick-zeri", "zeri"], ["#quick-meihua", "meihua"]]) {
  $(btnId)?.addEventListener("click", () => {
    results.hidden = false;
    if (!data) $("#result-meta").textContent = "免排盤快速工具模式（若先輸入出生資料，擇日將自動避開你的生肖沖煞）";
    turnTab(tab, true);
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
