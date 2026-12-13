import lunar from "lunar-javascript";

export const START_YEAR = 1901;
export const END_YEAR = 2099;
export const MINUTE = 60000;
export const DAY = 86400000;
export const STANDARD = 8 * 60 * MINUTE;
export const mod = (n, divisor) => ((n % divisor) + divisor) % divisor;
export const pad = (n) => String(n).padStart(2,"0");
export const standardStamp = (y,m,d,h=0,min=0,sec=0) => Date.UTC(y,m-1,d,h,min,sec)-STANDARD;
export function civilFields(stamp) {
  const d = new Date(Number(stamp)+STANDARD);
  return [d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds()];
}
export const ymd = (stamp) => civilFields(stamp).slice(0,3).map(pad).join("-");
export const clock = (stamp) => civilFields(stamp).slice(3).map(pad).join(":");
export const calendarAt = (stamp) => lunar.Solar.fromYmdHms(...civilFields(stamp)).getLunar();
export const stampOfSolar = (s) => standardStamp(s.getYear(),s.getMonth(),s.getDay(),s.getHour(),s.getMinute(),s.getSecond());
export const newLunarYear = (year) => stampOfSolar(lunar.Lunar.fromYmd(year,1,1).getSolar());
export function changeYear(date, year) {
  const [,month,day] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year,month,0)).getUTCDate();
  return [year,pad(month),pad(Math.min(lastDay,day))].join("-");
}
export function queryStamp(date,time="12:00") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}(:\d{2})?$/.test(time)) {
    throw new RangeError("請填寫查詢日期及時間。");
  }
  const [y,m,d] = date.split("-").map(Number);
  const [hour,minute,second=0] = time.split(":").map(Number);
  const stamp = standardStamp(y,m,d,hour,minute,second);
  if (y<START_YEAR || y>END_YEAR || hour>=24 || minute>=60 || second>=60 || ymd(stamp)!==date) {
    throw new RangeError("查詢日期須在 1901 至 2099 年間，並使用有效的日期與時間。");
  }
  return stamp;
}
export function plusCalendar(stamp,years=0,months=0) {
  const [year,month,day,hour,minute,second] = civilFields(stamp);
  const shifted = new Date(Date.UTC(year+years,month-1+months,1));
  const y = shifted.getUTCFullYear(), m = shifted.getUTCMonth()+1;
  const max = new Date(Date.UTC(y,m,0)).getUTCDate();
  return standardStamp(y,m,Math.min(day,max),hour,minute,second);
}
