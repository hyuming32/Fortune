import { branches } from "../engine.mjs";
import { calendarAt, mod, newLunarYear, ymd } from "./calendar.mjs";

const stems = "甲乙丙丁戊己庚辛壬癸";
const positives = /^(左輔|右弼|文昌|文曲|天魁|天鉞|祿存|運昌|運曲|運魁|運鉞|運祿|流昌|流曲|流魁|流鉞|流祿)$/;
const difficulties = /^(擎羊|陀羅|火星|鈴星|地空|地劫|運羊|運陀|流羊|流陀)$/;
const changes = ["祿","權","科","忌"];
const banks = (p) => [...p.majorStars,...p.minorStars,...p.adjectiveStars];

export function ziweiTimeline(chart) {
  const birthYear = chart.rawDates.lunarDate.lunarYear;
  const birthStem = chart.rawDates.chineseDate.yearly[0];
  const forward = (stems.indexOf(birthStem)%2===0)===(chart.gender==="男");
  const count = "零一二三四五六".indexOf(chart.fiveElementsClass[1]);
  const soul = chart.palaces.find(p=>p.name==="命宮");
  const entry = chart.decadalList();
  const periods = entry.map((period,i)=>{
    const branch = branches[mod(branches.indexOf(soul.earthlyBranch)+(forward?i:-i),12)];
    const palace = chart.palaces.find(p=>p.earthlyBranch===branch);
    const firstAge = count+i*10, endAge = firstAge+10;
    if (count<2 || palace.index!==period.index || period.ageRange[0]!==firstAge ||
        period.ageRange[1]!==endAge-1 || palace.heavenlyStem!==period.heavenlyStem) {
      throw new Error("大限順逆、五行局或干支與紫微排盤基準不一致。");
    }
    return {...period, id:"ziwei-"+(i+1), firstAge,endAge,branch,
      stem:palace.heavenlyStem, fromYear:birthYear+firstAge-1, untilYear:birthYear+endAge-1};
  });
  return {forward,birthYear,count,periods};
}

function relation(chart,scope,focus) {
  if (!scope) return null;
  const center=scope.palaceNames.indexOf(focus);
  return [0,4,8,6].map((offset)=>{
    const index=mod(center+offset,12);
    const natal=chart.palaces[index];
    const natalStars=banks(natal), periodStars=scope.stars[index];
    const collect=(stars,re)=>stars.map(s=>s.name).filter(name=>re.test(name));
    return {
      branch:natal.earthlyBranch, natal:natal.name, overlay:scope.palaceNames[index],
      position:offset===0?"本宮":offset===6?"對宮":"三合",
      natalSupport:collect(natalStars,positives), natalPressure:collect(natalStars,difficulties),
      periodSupport:collect(periodStars,positives), periodPressure:collect(periodStars,difficulties),
    };
  });
}

function transform(chart,scope) {
  if (!scope) return [];
  return scope.mutagen.map((star,i)=>{
    const palace=chart.palaces.find(p=>banks(p).some(s=>s.name===star));
    return {star,kind:changes[i],branch:palace?.earthlyBranch,natal:palace?.name,overlay:scope.palaceNames[palace?.index]};
  });
}

export function ziweiAt(chart,timeline,stamp,birth) {
  if (stamp<Number(birth)) return {status:"before-birth"};
  const lunarYear = calendarAt(stamp).getYear();
  const age = lunarYear-timeline.birthYear+1;
  const decade = timeline.periods.find(p=>p.firstAge<=age && age<p.endAge);
  const decadeStatus=decade?"active":age<timeline.count?"before-first":"after-last";
  const {yearly} = chart.horoscope(ymd(stamp),6);
  const annualStart=newLunarYear(lunarYear), annualEnd=newLunarYear(lunarYear+1);
  const overlays=chart.palaces.map(p=>({
    branch:p.earthlyBranch,natal:p.name,decadal:decade?.palaceNames[p.index],yearly:yearly.palaceNames[p.index],
    decadalStars:decade?.stars[p.index].map(s=>s.name)||[],yearlyStars:yearly.stars[p.index].map(s=>s.name),
  }));
  const compare=["命宮","官祿","財帛","夫妻"].map(focus=>({
    focus,decadal:relation(chart,decade,focus),yearly:relation(chart,yearly,focus),
  }));
  return {status:"complete",age,lunarYear,annualStart,annualEnd,decade,decadeStatus,yearly,overlays,compare,
    decadalTransform:transform(chart,decade),yearlyTransform:transform(chart,yearly)};
}
