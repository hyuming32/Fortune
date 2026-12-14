import { astro } from "iztro";
import lunar from "lunar-javascript";
import { Body, Ecliptic, EclipticGeoMoon, GeoVector, Equator, Horizon, Observer, SiderealTime, SunPosition, Rotation_EQD_ECT } from "astronomy-engine";

export const branches = [..."子丑寅卯辰巳午未申酉戌亥"];
export const signs = "牡羊 金牛 雙子 巨蟹 獅子 處女 天秤 天蠍 射手 摩羯 水瓶 雙魚".split(" ");
export const sites = {
  "台北": [25.033, 121.5654], "新北": [25.011, 121.4657], "桃園": [24.9936, 121.301],
  "新竹": [24.8138, 120.9675], "台中": [24.1477, 120.6736], "彰化": [24.0749, 120.5400],
  "南投": [23.9157, 120.6636],
  "埔里": [23.9664, 120.9695], "嘉義": [23.4801, 120.4491], "台南": [22.9999, 120.2269],
  "高雄": [22.6273, 120.3014], "屏東": [22.6667, 120.4863], "宜蘭": [24.7570, 121.7530],
  "花蓮": [23.9911, 121.6112], "台東": [22.7554, 121.1500], "澎湖": [23.5667, 119.5833],
};
const clockFormat = (timeZone) => new Intl.DateTimeFormat("en-GB", {
  timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
const taipeiFormat = clockFormat("Asia/Taipei");
const standardOffset = 8 * 3600000;

export function resolveTimeZone(value) {
  const name = value.trim();
  const offset = /^(?:UTC)?([+-])(\d{2}):(\d{2})$/i.exec(name);
  if (offset) {
    const [, sign, hours, minutes] = offset;
    if (Number(hours) > 14 || Number(minutes) > 59 || (hours === "14" && minutes !== "00")) {
      throw new RangeError("UTC 時差須在 −14:00 至 +14:00 之間。");
    }
    return { name: "UTC" + sign + hours + ":" + minutes,
      offset: (Number(hours) * 60 + Number(minutes)) * 60000 * (sign === "-" ? -1 : 1) };
  }
  if (!/^(?:UTC|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/.test(name)) {
    throw new RangeError("請輸入時區名稱（如 Asia/Tokyo）或 UTC 時差（如 +09:00）。");
  }
  try {
    return { name, formatter: clockFormat(name) };
  } catch {
    throw new RangeError("裝置無法識別這個時區。請核對名稱，或直接輸入出生當時的 UTC 時差。");
  }
}

function wallClock(stamp, formatter) {
  const parts = Object.fromEntries(formatter.formatToParts(stamp).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}
const degree = Math.PI / 180;
const wrap = (n) => ((n % 360) + 360) % 360;
export const distance = (a, b) => Math.abs(wrap(a - b + 180) - 180);
const rad = (n) => n * degree;
const zh = (s) => s.replace(/[财伤杀枭禄阳阴种谷惊蛰满处]/g, (c) => ({
  财:"財",伤:"傷",杀:"殺",枭:"梟",禄:"祿",阳:"陽",阴:"陰",
  种:"種",谷:"穀",惊:"驚",蛰:"蟄",满:"滿",处:"處",
})[c]);

const STEMS = "甲乙丙丁戊己庚辛壬癸";
const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
const BRANCH_COMMAND = {
  寅:[["戊",7,"餘氣"],["丙",7,"中氣"],["甲",16,"本氣"]],
  卯:[["甲",10,"餘氣"],["乙",20,"本氣"]],
  辰:[["乙",9,"餘氣"],["癸",3,"中氣"],["戊",18,"本氣"]],
  巳:[["戊",5,"餘氣"],["庚",9,"中氣"],["丙",16,"本氣"]],
  午:[["丙",10,"餘氣"],["己",9,"中氣"],["丁",11,"本氣"]],
  未:[["丁",9,"餘氣"],["乙",3,"中氣"],["己",18,"本氣"]],
  申:[["戊",7,"餘氣"],["壬",7,"中氣"],["庚",16,"本氣"]],
  酉:[["庚",10,"餘氣"],["辛",20,"本氣"]],
  戌:[["辛",9,"餘氣"],["丁",3,"中氣"],["戊",18,"本氣"]],
  亥:[["戊",7,"餘氣"],["甲",7,"中氣"],["壬",16,"本氣"]],
  子:[["壬",10,"餘氣"],["癸",20,"本氣"]],
  丑:[["癸",9,"餘氣"],["辛",3,"中氣"],["己",18,"本氣"]],
};
const CHANGSHENG_NAMES = ["長生","沐浴","冠帶","臨官","帝旺","衰","病","死","墓","絕","胎","養"];
const CHANGSHENG_START = {
  甲:["亥",1], 乙:["午",-1], 丙:["寅",1], 丁:["酉",-1], 戊:["寅",1],
  己:["酉",-1], 庚:["巳",1], 辛:["子",-1], 壬:["申",1], 癸:["卯",-1],
};
const NAYIN_LIST = [
  "海中金","爐中火","大林木","路旁土","劍鋒金","山頭火","澗下水","城頭土","白蠟金","楊柳木",
  "泉中水","屋上土","霹靂火","松柏木","長流水","砂中金","山下火","平地木","壁上土","金箔金",
  "覆燈火","天河水","大驛土","釵釧金","桑柘木","大溪水","沙中土","天上火","石榴木","大海水",
];
export function changShengOf(master, branch) {
  const [startBranch, dir] = CHANGSHENG_START[master];
  const s = BRANCHES.indexOf(startBranch), b = BRANCHES.indexOf(branch);
  const idx = ((dir === 1 ? b - s : s - b) % 12 + 12) % 12;
  return CHANGSHENG_NAMES[idx];
}
export function naYinOf(ganzhi) {
  const s = STEMS.indexOf(ganzhi[0]), b = BRANCHES.indexOf(ganzhi[1]);
  for (let i = 0; i < 60; i++) {
    if (i % 10 === s && i % 12 === b) return NAYIN_LIST[Math.floor(i / 2)];
  }
  return "";
}
export function kongWangOf(ganzhi) {
  const s = STEMS.indexOf(ganzhi[0]), b = BRANCHES.indexOf(ganzhi[1]);
  const xunStartBranch = ((b - s) % 12 + 12) % 12;
  return BRANCHES[(xunStartBranch + 10) % 12] + BRANCHES[(xunStartBranch + 11) % 12];
}
// 均時差（分鐘）與真太陽時校正
export function equationOfTimeMinutes(date) {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1);
  const dayOfYear = (date.getTime() - startOfYear) / 86400000 + 1;
  const B = 2 * Math.PI * (dayOfYear - 81) / 365;
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}
export function trueSolarOffsetMinutes(date, lon, tzOffsetMs) {
  const tzHours = tzOffsetMs / 3600000;
  const stdMeridian = tzHours * 15;
  return (lon - stdMeridian) * 4 + equationOfTimeMinutes(date);
}

export function readCivil(date, time, zone = { formatter: taipeiFormat }) {
  const fields = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(date);
  const clock = /^([0-9]{2}):([0-9]{2})$/.exec(time);
  if (!fields || !clock) throw new Error("請填寫有效的國曆日期與時間。");
  const [,year,month,day] = fields.map(Number);
  const [,hour,minute] = clock.map(Number);
  const nominal = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(nominal);
  if (year < 1901 || year > 2099 || check.getUTCMonth() !== month - 1 ||
      check.getUTCDate() !== day || hour > 23 || minute > 59) {
    throw new Error("請輸入 1901 至 2099 年之間的有效日期與時間。");
  }
  if (zone.offset !== undefined) return new Date(nominal - zone.offset);
  const { formatter } = zone;
  const offsets = new Set([-36, -12, 0, 12, 36].map(delta => {
    const probe = nominal + delta * 3600000;
    return wallClock(probe, formatter) - probe;
  }));
  const possible = [...offsets].map(offset => nominal - offset)
    .filter(stamp => wallClock(stamp, formatter) === nominal);
  if (!possible.length) throw new Error("這個當地時間落在時鐘往前跳的區間，請核對出生紀錄。");
  if (possible.length > 1) {
    throw new Error("這個當地時間出現兩次。請核對出生紀錄，並在自訂出生地填入當時的 UTC 時差。");
  }
  return new Date(possible[0]);
}

function eastCusp(ramc, obliquity, latitude, arcType, fraction) {
  let left = 0, right = 180;
  const semiArc = (offset) => 90 + Math.asin(
    Math.sin(rad(ramc + offset)) * Math.tan(rad(obliquity)) * Math.tan(rad(latitude))
  ) / degree;
  for (let step = 0; step < 55; step++) {
    const middle = (left + right) / 2;
    const dayArc = semiArc(middle);
    const target = arcType === "day" ? dayArc * fraction : dayArc + (180 - dayArc) * fraction;
    if (middle < target) left = middle;
    else right = middle;
  }
  return (left + right) / 2;
}
export const bodies = [Body.Sun, Body.Moon, Body.Mercury, Body.Venus, Body.Mars, Body.Jupiter,
  Body.Saturn, Body.Uranus, Body.Neptune, Body.Pluto];
export const bodyNames = "太陽 月亮 水星 金星 火星 木星 土星 天王星 海王星 冥王星".split(" ");
export const majorAspects = [[0,"合相"], [60,"六分相"], [90,"四分相"], [120,"三分相"], [180,"對分相"]];
export const planetLon = (id, date) => {
  if (id === Body.Sun) return SunPosition(date).elon;
  if (id === Body.Moon) return EclipticGeoMoon(date).lon;
  return Ecliptic(GeoVector(id, date, true)).elon;
};
export const houseOf = (lon,cusps) => cusps.findIndex((c,i)=>
  wrap(lon-c) < wrap(cusps[(i+1)%12]-c)
)+1;
export function meanNorthNode(date) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525.0;
  return wrap(125.04452 - 1934.136261 * T + 0.0020708 * T * T + (T * T * T) / 450000);
}
export function westernChart(date, [lat, lon], houseMode = "placidus") {
  const rotation = Rotation_EQD_ECT(date).rot;
  const obliquity = Math.atan2(Math.abs(rotation[1][2]), rotation[1][1]) / degree;
  const ramc = wrap(SiderealTime(date) * 15 + lon);
  const longitude = (ra) => wrap(Math.atan2(Math.sin(rad(ra)), Math.cos(rad(ra)) * Math.cos(rad(obliquity))) / degree);
  const mc = longitude(ramc);
  const equalHouses = houseMode !== "whole-sign" && Math.abs(lat) >= 90 - obliquity;
  let asc, cusps, houseSystem;
  if (houseMode === "whole-sign" || equalHouses) {
    // Select the intersection of the eastern horizon and ecliptic.
    const theta = rad(ramc), tilt = rad(obliquity);
    asc = wrap(Math.atan2(Math.cos(theta),
      -Math.sin(theta)*Math.cos(tilt)-Math.tan(rad(lat))*Math.sin(tilt)) / degree);
    const east = -Math.sin(theta)*Math.cos(rad(asc)) + Math.cos(theta)*Math.cos(tilt)*Math.sin(rad(asc));
    if (east < 0) asc = wrap(asc + 180);
    if (houseMode === "whole-sign") {
      const start = Math.floor(asc / 30) * 30;
      cusps = Array.from({length:12}, (_, i) => wrap(start + 30*i));
      houseSystem = "整宮制 (Whole Sign)";
    } else {
      cusps = Array.from({length:12}, (_, i) => wrap(asc + 30*i));
      houseSystem = "等宮制";
    }
  } else {
    const [rising,c2,c3,c11,c12] = [["day",1],["night",1/3],["night",2/3],["day",1/3],["day",2/3]]
      .map(([type,fraction]) => longitude(ramc + eastCusp(ramc, obliquity, lat, type, fraction)));
    asc = rising;
    cusps = [asc,c2,c3,mc+180,c11+180,c12+180,asc+180,c2+180,c3+180,mc,c11,c12].map(wrap);
    houseSystem = "Placidus 宮制";
  }
  const points = bodies.map((body,i) => {
    const lon = wrap(planetLon(body,date));
    const later = planetLon(body,new Date(date.getTime()+3600000));
    const house = houseOf(lon,cusps);
    return {i,name:bodyNames[i],lon,house,sign:Math.floor(lon/30),retro:wrap(later-lon+180)<180};
  });
  const aspects = [];
  for (const a of points) {
    for (const b of points.slice(a.i+1)) {
      const d = distance(a.lon,b.lon);
      const hit = majorAspects.map(([angle,name]) => ({angle,name,orb:Math.abs(d-angle)}))
        .find(aspect => aspect.orb <= 5);
      if (hit) aspects.push({...hit,a,b});
    }
  }
  aspects.sort((a,b) => a.orb-b.orb);
  // Sect uses the geometric horizon, including where equal houses are used.
  const observer = new Observer(lat, lon, 0);
  const solarEquator = Equator(Body.Sun, date, observer, true, true);
  const dayChart = Horizon(date, observer, solarEquator.ra, solarEquator.dec).altitude >= 0;
  const nodeLon = meanNorthNode(date);
  const fortuneLon = dayChart ? wrap(asc + points[1].lon - points[0].lon) : wrap(asc + points[0].lon - points[1].lon);
  const extraPoints = [
    { key: "northNode", name: "北交點", symbol: "☊", lon: nodeLon, sign: Math.floor(nodeLon / 30), house: houseOf(nodeLon, cusps), note: "今生靈魂成長方向" },
    { key: "fortune", name: "幸運點", symbol: "⊗", lon: fortuneLon, sign: Math.floor(fortuneLon / 30), house: houseOf(fortuneLon, cusps), note: dayChart ? "日間盤福點（資源與順流場域）" : "夜間盤福點（資源與順流場域）" },
  ];
  return {points,extraPoints,cusps,asc,mc,aspects,dayChart,houseSystem};
}

export function chineseCharts(date, gender, zone, options = {}) {
  const { coordinates, useTrueSolar = false, lateZiMode = "same-day" } = options;
  // The lunar library's solar terms use UTC+08:00 as the reference clock.
  // A custom location supplies the local day and hour independently.
  const standard = new Date(date.getTime() + standardOffset);
  const solar = d => lunar.Solar.fromYmdHms(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),
    d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds()).getLunar();
  const reference = solar(standard);
  const localMs = zone ? (zone.offset !== undefined
    ? date.getTime() + zone.offset : wallClock(date, zone.formatter)) : standard.getTime();
  const tzOffsetMs = localMs - date.getTime();
  const lon = coordinates?.[1] ?? 121.5654;
  const solarOffsetMin = trueSolarOffsetMinutes(date, lon, tzOffsetMs);
  const trueSolarDate = new Date(localMs + Math.round(solarOffsetMin * 60000));
  const effectiveLocal = useTrueSolar ? trueSolarDate : new Date(localMs);
  const localLunar = (zone || useTrueSolar) ? solar(effectiveLocal) : reference;
  const eight = localLunar.getEightChar();
  eight.setSect(lateZiMode === "next-day" ? 1 : 2);
  const values = [reference.getYearInGanZhiExact(),reference.getMonthInGanZhiExact(),eight.getDay(),eight.getTime()];
  const { SHI_SHEN, ZHI_HIDE_GAN } = lunar.LunarUtil;
  const master = values[2][0];
  const pillars = values.map((value,i) => ({
    label:["年柱","月柱","日柱","時柱"][i], value,
    ten:zh(i===2?"日主":SHI_SHEN[master+value[0]]),
    hidden:ZHI_HIDE_GAN[value[1]].map(stem=>({stem,ten:zh(SHI_SHEN[master+stem])})),
    changSheng: changShengOf(master, value[1]),
    naYin: naYinOf(value),
    kongWang: kongWangOf(value),
  }));
  // 計算月令司令（人元用事）
  const prevJie = reference.getPrevJie();
  const prevSolar = prevJie.getSolar();
  const prevStamp = Date.UTC(prevSolar.getYear(), prevSolar.getMonth() - 1, prevSolar.getDay(),
    prevSolar.getHour(), prevSolar.getMinute(), prevSolar.getSecond()) - standardOffset;
  const daysSinceJie = Math.max(0, (date.getTime() - prevStamp) / 86400000);
  const monthBranch = values[1][1];
  const cmdTable = BRANCH_COMMAND[monthBranch] || [];
  let accDays = 0, cmdEntry = cmdTable[cmdTable.length - 1];
  for (const entry of cmdTable) {
    accDays += entry[1];
    if (daysSinceJie <= accDays) { cmdEntry = entry; break; }
  }
  const commander = cmdEntry ? {
    stem: cmdEntry[0], qi: cmdEntry[2], daysSinceJie: Number(daysSinceJie.toFixed(1)),
    ten: zh(SHI_SHEN[master + cmdEntry[0]]),
  } : null;

  const h = effectiveLocal.getUTCHours();
  const timeIndex = h === 23 ? 12 : Math.floor((h+1)/2);
  const civilDay = [effectiveLocal.getUTCFullYear(),effectiveLocal.getUTCMonth()+1,effectiveLocal.getUTCDate()].join("-");
  const z = astro.bySolar(civilDay,timeIndex,gender,true,"zh-TW");
  return {
    pillars, ziwei:z, commander,
    daylightConversion:!zone && wallClock(date,taipeiFormat)!==standard.getTime(),
    localTime:[h,effectiveLocal.getUTCMinutes()].map(v=>String(v).padStart(2,"0")).join(":"),
    trueSolarInfo: {
      enabled: useTrueSolar,
      offsetMinutes: Number(solarOffsetMin.toFixed(1)),
      clockTime: [trueSolarDate.getUTCHours(), trueSolarDate.getUTCMinutes()].map(v => String(v).padStart(2, "0")).join(":"),
      lon: Number(lon.toFixed(2)),
    },
    lateZiMode,
    fromTerm:zh(prevJie.getName()), nextTerm:zh(reference.getNextJie().getName()),
  };
}

export const orbText = (orb) => {
  const n=Math.round(orb*60);
  return `${Math.floor(n/60)}°${String(n%60).padStart(2,"0")}′`;
};
export { westAnalysis } from "./western-reading/reading.mjs";
