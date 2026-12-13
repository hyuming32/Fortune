import { bodies, bodyNames, distance, houseOf, majorAspects, planetLon } from "../engine.mjs";
import { DAY, mod } from "./calendar.mjs";
import { describeTransit } from "../western-reading/transits.mjs";

const wrap = lon=>mod(lon,360);
const signed = angle=>wrap(angle+180)-180;
export function fitTransit(lon,target,speed,orb) {
  const separation=distance(lon,target);
  const matched=majorAspects.find(([angle])=>Math.abs(separation-angle)<=orb+1e-10);
  if (!matched) return null;
  const [angle,name]=matched;
  const a=signed(lon-target-angle), b=signed(lon-target+angle);
  const offset=Math.abs(a)<=Math.abs(b)?a:b;
  const state=Math.abs(offset)<1/3600?"近精確":Math.abs(speed)<0.002?"近停滯":offset*speed<0?"入相":"出相";
  return {angle,name,delta:Math.abs(offset),state};
}
export function transitsAt(natal,stamp,orb) {
  if (!Number.isFinite(orb)||orb<2||orb>3) throw new RangeError("行運容許度須介於 2° 與 3°。");
  const axes=[natal.asc,natal.mc,wrap(natal.asc+180),wrap(natal.mc+180)];
  const targets=[...natal.points,...axes.map((lon,i)=>({i:10+i,name:["ASC","MC","DSC","IC"][i],lon,angle:true}))];
  const moving=bodies.map((body,i)=>{
    const lon=wrap(planetLon(body,new Date(stamp)));
    const before=planetLon(body,new Date(stamp-DAY/48)), after=planetLon(body,new Date(stamp+DAY/48));
    const speed=signed(after-before)*24;
    const house=houseOf(lon,natal.cusps), long=i>=5;
    return {i,name:bodyNames[i],lon,house,speed,long,
      motion:Math.abs(speed)<0.002?"近停滯":speed<0?"逆行":"順行"};
  });
  const hits=moving.flatMap(from=>targets.flatMap(target=>{
    const hit=fitTransit(from.lon,target.lon,from.speed,orb);
    if(!hit) return [];
    return [{...hit,from,target,detail:describeTransit(from,target,hit)}];
  })).sort((a,b)=>a.delta-b.delta);
  return {moving,hits,orb,houseSystem:natal.houseSystem};
}
