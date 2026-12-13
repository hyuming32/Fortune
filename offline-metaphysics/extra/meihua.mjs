// 《梅花易數》（傳宋・邵雍）時間起卦、報數起卦與體用生剋引擎
import lunar from "lunar-javascript";

const BRANCHES = [..."子丑寅卯辰巳午未申酉戌亥"];

const TRIGRAMS = {
  1: { name: "乾", el: "金", bits: [1, 1, 1], img: "天、父、領導、西北、圓形、金屬、剛健" },
  2: { name: "兌", el: "金", bits: [1, 1, 0], img: "澤、少女、口舌、正西、喜悅、金融、溝通" },
  3: { name: "離", el: "火", bits: [1, 0, 1], img: "火、中女、文書、正南、光明、電子、顯露" },
  4: { name: "震", el: "木", bits: [1, 0, 0], img: "雷、長男、動象、正東、交通、聲響、突發" },
  5: { name: "巽", el: "木", bits: [0, 1, 1], img: "風、長女、入象、東南、商貿、猶豫、資訊" },
  6: { name: "坎", el: "水", bits: [0, 1, 0], img: "水、中男、險陷、正北、流動、智慧、隱憂" },
  7: { name: "艮", el: "土", bits: [0, 0, 1], img: "山、少男、止象、東北、不動產、阻礙、守成" },
  8: { name: "坤", el: "土", bits: [0, 0, 0], img: "地、母、眾人、西南、穩重、包容、緩慢" },
};
const BITS_TO_NUM = Object.fromEntries(Object.entries(TRIGRAMS).map(([k, v]) => [v.bits.join(""), Number(k)]));

const HEX_NAMES = {
  乾乾:"乾為天", 坤乾:"地天泰", 震乾:"雷天大壯", 巽乾:"風天小畜", 坎乾:"水天需", 離乾:"火天大有", 艮乾:"山天大畜", 兌乾:"澤天夬",
  乾坤:"天地否", 坤坤:"坤為地", 震坤:"雷地豫", 巽坤:"風地觀", 坎坤:"水地比", 離坤:"火地晉", 艮坤:"山地剝", 兌坤:"澤地萃",
  乾震:"天雷無妄", 坤震:"地雷復", 震震:"震為雷", 巽震:"風雷益", 坎震:"水雷屯", 離震:"火雷噬嗑", 艮震:"山雷頤", 兌震:"澤雷隨",
  乾巽:"天風姤", 坤巽:"地風升", 震巽:"雷風恆", 巽巽:"巽為風", 坎巽:"水風井", 離巽:"火風鼎", 艮巽:"山風蠱", 兌巽:"澤風大過",
  乾坎:"天水訟", 坤坎:"地水師", 震坎:"雷水解", 巽坎:"風水渙", 坎坎:"坎為水", 離坎:"火水未濟", 艮坎:"山水蒙", 兌坎:"澤水困",
  乾離:"天火同人", 坤離:"地火明夷", 震離:"雷火豐", 巽離:"風火家人", 坎離:"水火既濟", 離離:"離為火", 艮離:"山火賁", 兌離:"澤火革",
  乾艮:"天山遯", 坤艮:"地山謙", 震艮:"雷山小過", 巽艮:"風山漸", 坎艮:"水山蹇", 離艮:"火山旅", 艮艮:"艮為山", 兌艮:"澤山咸",
  乾兌:"天澤履", 坤兌:"地澤臨", 震兌:"雷澤歸妹", 巽兌:"風澤中孚", 坎兌:"水澤節", 離兌:"火澤睽", 艮兌:"山澤損", 兌兌:"兌為澤",
};

const GEN = { 木:"火", 火:"土", 土:"金", 金:"水", 水:"木" };
const CTRL = { 木:"土", 土:"水", 水:"火", 火:"金", 金:"木" };

function judgeTiYong(tiEl, yongEl) {
  if (tiEl === yongEl) return { rel: "體用比和", level: "good", verdict: "大吉｜同氣相求、合作順遂，事易成。" };
  if (GEN[yongEl] === tiEl) return { rel: "用生體", level: "good", verdict: "大吉｜有進益、貴人相助，事來就我。" };
  if (CTRL[tiEl] === yongEl) return { rel: "體剋用", level: "mid", verdict: "中吉｜主動努力可掌控局面，進度略緩。" };
  if (GEN[tiEl] === yongEl) return { rel: "體生用", level: "warn", verdict: "小凶／耗洩｜付出心力或成本較多，防破耗。" };
  return { rel: "用剋體", level: "bad", verdict: "大凶｜阻力較大、易受掣肘，宜保守或改道。" };
}

export function castMeihua(upNum, loNum, mvNum, method, question = "") {
  const upN = ((Math.abs(Math.floor(upNum)) - 1) % 8 + 8) % 8 + 1;
  const loN = ((Math.abs(Math.floor(loNum)) - 1) % 8 + 8) % 8 + 1;
  const mv = ((Math.abs(Math.floor(mvNum)) - 1) % 6 + 6) % 6 + 1;

  const up = TRIGRAMS[upN], lo = TRIGRAMS[loN];
  const mainBits = [...lo.bits, ...up.bits];
  const mainName = HEX_NAMES[up.name + lo.name];

  const huLo = TRIGRAMS[BITS_TO_NUM[mainBits.slice(1, 4).join("")]];
  const huUp = TRIGRAMS[BITS_TO_NUM[mainBits.slice(2, 5).join("")]];
  const huBits = [...huLo.bits, ...huUp.bits];
  const huName = HEX_NAMES[huUp.name + huLo.name];

  const chBits = mainBits.map((b, i) => (i === mv - 1 ? 1 - b : b));
  const chLo = TRIGRAMS[BITS_TO_NUM[chBits.slice(0, 3).join("")]];
  const chUp = TRIGRAMS[BITS_TO_NUM[chBits.slice(3, 6).join("")]];
  const chName = HEX_NAMES[chUp.name + chLo.name];

  const tiIsUpper = mv <= 3;
  const ti = tiIsUpper ? up : lo;
  const yong = tiIsUpper ? lo : up;
  const chYong = tiIsUpper ? chLo : chUp;

  const mainJudge = judgeTiYong(ti.el, yong.el);
  const huUpJudge = judgeTiYong(ti.el, huUp.el);
  const huLoJudge = judgeTiYong(ti.el, huLo.el);
  const chJudge = judgeTiYong(ti.el, chYong.el);

  return {
    question, method, movingYao: mv,
    tiPosition: tiIsUpper ? "上卦為體（我方）、下卦為用（事體）" : "下卦為體（我方）、上卦為用（事體）",
    ti, yong,
    main: { name: mainName, upper: up, lower: lo, bits: mainBits, ...mainJudge },
    mutual: { name: huName, upper: huUp, lower: huLo, bits: huBits, upRel: huUpJudge.rel, loRel: huLoJudge.rel },
    changed: { name: chName, upper: chUp, lower: chLo, bits: chBits, yongChanged: chYong, ...chJudge },
    timingHint: upN + loN,
  };
}

export function castMeihuaByTime(date = new Date(), question = "") {
  const solar = lunar.Solar.fromYmdHms(
    date.getFullYear(), date.getMonth() + 1, date.getDate(),
    date.getHours(), date.getMinutes(), date.getSeconds(),
  );
  const lun = solar.getLunar();
  const yearBranchNum = BRANCHES.indexOf(lun.getYearInGanZhi()[1]) + 1;
  const lunarMonth = Math.abs(lun.getMonth());
  const lunarDay = lun.getDay();
  const hourBranchNum = ((date.getHours() === 23 ? 0 : Math.floor((date.getHours() + 1) / 2)) % 12) + 1;

  const upSum = yearBranchNum + lunarMonth + lunarDay;
  const totalSum = upSum + hourBranchNum;
  const label = `時間起卦（農曆 ${lun.getYearInGanZhi()}年 ${lun.getMonthInChinese()}月${lun.getDayInChinese()} ${BRANCHES[hourBranchNum - 1]}時）`;
  return castMeihua(upSum, totalSum, totalSum, label, question);
}

export function castMeihuaByNumbers(n1, n2, n3 = null, question = "") {
  const a = Number(n1), b = Number(n2);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
    throw new RangeError("請輸入大於 0 的整數報數。");
  }
  const c = n3 !== null && n3 !== "" ? Number(n3) : (a + b);
  if (!Number.isFinite(c) || c <= 0) throw new RangeError("第三數須為大於 0 的整數。");
  const label = n3 !== null && n3 !== "" ? `三數起卦（${a}、${b}、${c}）` : `雙數起卦（${a}、${b}）`;
  return castMeihua(a, b, c, label, question);
}
