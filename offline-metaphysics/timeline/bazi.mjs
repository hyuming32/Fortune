import lunar from "lunar-javascript";
import { DAY, MINUTE, END_YEAR, calendarAt, mod, plusCalendar, standardStamp, stampOfSolar } from "./calendar.mjs";

const { LunarUtil } = lunar;
const stems = "甲乙丙丁戊己庚辛壬癸";
const elements = [..."木木火火土土金金水水"];
const groupLabels = ["比劫","食傷","財","官殺","印"];
const groupNotes = [
  "同儕、協力與資源分配", "表達、作品與交付", "成本、資源運用與成果", "規格、責任與界線", "學習、方法與支持",
];
const zh = (ten) => ten.replace(/[财伤杀种谷惊蛰满处]/g, (c) => ({财:"財",伤:"傷",杀:"殺",种:"種",谷:"穀",惊:"驚",蛰:"蟄",满:"滿",处:"處"})[c]);
const fiveHarmonies = [["甲己","土"],["乙庚","金"],["丙辛","水"],["丁壬","木"],["戊癸","火"]];
const stemClashes = ["甲庚","乙辛","丙壬","丁癸"];
const sixHarmonies = [["子丑","土"],["寅亥","木"],["卯戌","火"],["辰酉","金"],["巳申","水"],["午未","火土"]];
const clashes = ["子午","丑未","寅申","卯酉","辰戌","巳亥"];
const harms = ["子未","丑午","寅巳","卯辰","申亥","酉戌"];
const breaks = ["子酉","丑辰","寅亥","卯午","巳申","未戌"];
const punishPairs = ["子卯","寅巳","巳申","申寅","丑戌","戌未","未丑"];
const selfPunish = "辰午酉亥";
const combinations = [["申子辰","水"],["亥卯未","木"],["寅午戌","火"],["巳酉丑","金"]];
const gatherings = [["寅卯辰","木"],["巳午未","火"],["申酉戌","金"],["亥子丑","水"]];
const punishmentGroups = ["寅巳申","丑未戌"];
const matches = (p,a,b) => p===a+b || p===b+a;

export function convertStart(seconds) {
  let minutes = seconds*2;
  const take = (size) => {
    const units=Math.floor(minutes/size);
    minutes-=units*size;
    return units;
  };
  return {years:take(360*1440),months:take(30*1440),days:take(1440),hours:take(60),minutes};
}

export function baziTimeline(birth,pillars,gender) {
  const natal=calendarAt(birth);
  const yearStem=natal.getYearInGanZhiExact()[0];
  const forward=(stems.indexOf(yearStem)%2===0)===(gender==="男");
  const term=forward?natal.getNextJie():natal.getPrevJie();
  const termStamp=stampOfSolar(term.getSolar());
  const seconds=Math.abs(termStamp-Number(birth))/1000;
  const startAge=convertStart(seconds);
  const {years,months,days,hours,minutes}=startAge;
  const start=plusCalendar(plusCalendar(birth,years),0,months)+days*DAY+(hours*60+minutes)*MINUTE;
  const monthIndex=LunarUtil.JIA_ZI.indexOf(pillars[1].value);
  const periods=[];
  for(let i=0,from=start; from<standardStamp(END_YEAR+1,1,1); i++,from=plusCalendar(start,i*10)) {
    periods.push({id:"bazi-"+(i+1),from,until:plusCalendar(start,(i+1)*10),
      value:LunarUtil.JIA_ZI[mod(monthIndex+(forward?1:-1)*(i+1),60)]});
  }
  return {forward,term:zh(term.getName()),termStamp,seconds,startAge,start,periods};
}

function tag(master,stem) {
  const ten=zh(LunarUtil.SHI_SHEN[master+stem]);
  const from="木火土金水".indexOf(elements[stems.indexOf(master)]);
  const to="木火土金水".indexOf(elements[stems.indexOf(stem)]);
  const group=mod(to-from,5);
  return {stem,ten,group:groupLabels[group],note:groupNotes[group]};
}
function pillarFacts(input,master) {
  const [stem,branch]=input.value;
  return {...input,stem,branch,visible:tag(master,stem),
    hidden:LunarUtil.ZHI_HIDE_GAN[branch].map(s=>tag(master,s))};
}

export function layerInteractions(input) {
  const result=[];
  for(const [i,a] of input.entries()) {
    for(const b of input.slice(i+1)) {
      if (a.layer===b.layer) continue;
      const hit=fiveHarmonies.find(([pair])=>matches(pair,a.stem,b.stem));
      if(hit) result.push({kind:"天干五合",values:hit[0],element:hit[1],nodes:[a,b],location:"stem"});
      if(stemClashes.some(p=>matches(p,a.stem,b.stem))) {
        result.push({kind:"天干相沖",values:a.stem+b.stem,nodes:[a,b],location:"stem"});
      }
      const sixHit=sixHarmonies.find(([pair])=>matches(pair,a.branch,b.branch));
      if(sixHit) result.push({kind:"地支六合",values:a.branch+b.branch,element:sixHit[1],nodes:[a,b],location:"branch"});
      for(const [rules,kind] of [[clashes,"地支六沖"],[harms,"地支六害"],[breaks,"地支相破"],[punishPairs,"地支相刑"]]) {
        if(rules.some(p=>matches(p,a.branch,b.branch))) {
          result.push({kind,values:a.branch+b.branch,nodes:[a,b],location:"branch"});
        }
      }
      if(a.branch===b.branch && selfPunish.includes(a.branch)) {
        result.push({kind:"地支自刑",values:a.branch+b.branch,nodes:[a,b],location:"branch"});
      }
    }
  }
  for (const [rules,kind] of [[combinations,"三合齊支"],[gatherings,"三會齊支"],[punishmentGroups.map(s=>[s]),"三刑齊支"]]) {
    for (const [values,element] of rules) {
      const found=[...values].map(branch=>input.filter(p=>p.branch===branch));
      if (found.some(nodes=>!nodes.length)) continue;
      const nodes=found.flat();
      if (new Set(nodes.map(n=>n.layer)).size>1) result.push({kind,values,element,nodes,location:"branch"});
    }
  }
  return result;
}

export function baziAt(pillars,timeline,stamp,birth) {
  if (stamp<Number(birth)) return {status:"before-birth"};
  const at = calendarAt(stamp);
  const value=at.getYearInGanZhiExact();
  const active=timeline.periods.find(p=>p.from<=stamp && stamp<p.until);
  const input=pillars.map(p=>({label:p.label,value:p.value,layer:"原局"}));
  if(active) input.push({label:"大運",value:active.value,layer:"大運"});
  input.push({label:"流年",value,layer:"流年"});
  const master=pillars[2].value[0];
  const facts=input.map(p=>pillarFacts(p,master));
  const interactions=layerInteractions(facts).map(r=>({
    ...r,groups:[...new Map(r.nodes.flatMap(p=>r.location==="stem"?[p.visible]:p.hidden).map(ten=>[ten.group,ten.note]))],
  }));
  const allTerms=Object.entries(at.getJieQiTable()).filter(([key])=>key==="立春"||key==="LI_CHUN")
    .map(([,solar])=>stampOfSolar(solar)).sort((a,b)=>a-b);
  let boundary=allTerms.find(t=>t>stamp);
  if (!boundary) {
    const next=calendarAt(standardStamp(at.getSolar().getYear()+1,2,4));
    boundary=stampOfSolar(next.getJieQiTable()["立春"]);
  }
  return {status:"complete",active,value,interactions,master,facts,boundary};
}
