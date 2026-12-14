// 《河洛理數》（宋・邵雍一脈）八字轉易經先後天卦與陽九陰六大運引擎

const STEM_NUM = { 戊:1, 乙:2, 癸:2, 庚:3, 辛:4, 壬:6, 甲:6, 丁:7, 丙:8, 己:9 };
const BRANCH_NUM = {
  子:[1,6], 亥:[1,6], 寅:[3,8], 卯:[3,8], 巳:[7,2], 午:[7,2],
  申:[9,4], 酉:[9,4], 辰:[5,10], 戌:[5,10], 丑:[5,10], 未:[5,10],
};
const LUOSHU = {
  1:["坎",[0,1,0]], 2:["坤",[0,0,0]], 3:["震",[1,0,0]], 4:["巽",[0,1,1]],
  6:["乾",[1,1,1]], 7:["兌",[1,1,0]], 8:["艮",[0,0,1]], 9:["離",[1,0,1]],
};
const BITS_TO_NAME = Object.fromEntries(Object.values(LUOSHU).map(([name, bits]) => [bits.join(""), name]));

const HEXAGRAM_INFO = {
  "乾乾":["乾為天","自強不息、開創領航，宜保持清醒自律，戒亢龍有悔。"],
  "坤乾":["地天泰","天地交泰、上下通達，順勢布局與合作收成之象。"],
  "震乾":["雷天大壯","氣勢正盛、動能強勁，宜守禮法與節奏，忌蠻力硬衝。"],
  "巽乾":["風天小畜","小有積蓄、密雲不雨，宜耐心蓄力、累積細節待時。"],
  "坎乾":["水天需","險在前而待時，飲食宴樂、養精蓄銳，切忌急躁冒進。"],
  "離乾":["火天大有","日麗中天、豐盛大有，宜廣結善緣、遏惡揚善以守成。"],
  "艮乾":["山天大畜","厚積薄發、多識前言往行，適合深造累積後大展拳腳。"],
  "兌乾":["澤天夬","剛決果斷、清除積弊，宜公開透明溝通，忌剛愎自用。"],
  "乾坤":["天地否","氣機暫閉、外阻內守，宜儉德避難、盤點內功靜待轉機。"],
  "坤坤":["坤為地","厚德載物、以柔克剛，利於配合團隊、穩紮穩打承接資源。"],
  "震坤":["雷地豫","順動和樂、預作準備，適合推動創意與號召，忌逸樂忘憂。"],
  "巽坤":["風地觀","冷靜觀察、審時度勢，適合進修、市場調研與樹立典範。"],
  "坎坤":["水地比","親附協作、尋求同盟，得道多助，宜慎選核心夥伴。"],
  "離坤":["火地晉","明出地上、步步高升，利於展現專業實力爭取拔擢。"],
  "艮坤":["山地剝","舊局剝落、減法整頓，宜斷捨離止損、保留根基。"],
  "兌坤":["澤地萃","人氣與資源匯聚，宜建立制度與防範突發消耗。"],
  "乾震":["天雷無妄","守正不妄動，順應自然規律，避免投機取巧。"],
  "坤震":["地雷復","一陽來復、谷底翻轉，新週期剛萌芽，宜小心呵護。"],
  "震震":["震為雷","突發變動帶來警醒，處變不驚反而能藉震盪打開新局。"],
  "巽震":["風雷益","損上益下、互利共贏，利於投資學習、跨界合作與擴張。"],
  "坎震":["水雷屯","萬事起頭難、草創盤整期，宜建構制度與尋求貴人助力。"],
  "離震":["火雷噬嗑","咬合去梗、直面核心障礙，以明確規則化解久拖問題。"],
  "艮震":["山雷頤","慎言語、節飲食，重身心調養與長期專業養分累積。"],
  "兌震":["澤雷隨","因勢利導、順時變通，跟著對的趨勢與人脈走最省力。"],
  "乾巽":["天風姤","不期而遇的新變數或機緣，宜保持界線、辨明真偽。"],
  "坤巽":["地風升","積小高大、循序上升，一步一腳印最能走出長紅曲線。"],
  "震巽":["雷風恆","持之以恆、立不易方，長期主義與穩定節奏是最大優勢。"],
  "巽巽":["巽為風","順勢滲透、靈活溝通，利於顧問、協調與柔性影響力。"],
  "坎巽":["水風井","深耕專業如掘井，實力夠深自然能穩定供應他人需求。"],
  "離巽":["火風鼎","革故鼎新、重塑架構，適合打造代表作與核心位置。"],
  "艮巽":["山風蠱","整頓陳年積弊、撥亂反正，先治本再圖新。"],
  "兌巽":["澤風大過","承載過重或超常挑戰，宜果斷調整架構或借力分擔。"],
  "乾坎":["天水訟","立場分歧易起爭執，凡事謀始立約，以和解止訟為上。"],
  "坤坎":["地水師","紀律治軍、專案作戰，須有明確主帥與章法方能克敵。"],
  "震坎":["雷水解","險難緩解、壓力鬆綁，宜把握窗口快速處理收尾。"],
  "巽坎":["風水渙","化解僵局與內耗，重新凝聚共識或拓展異地機會。"],
  "坎坎":["坎為水","重重考驗中練就定力，以誠信與專業穿過風浪。"],
  "離坎":["火水未濟","臨門一腳尚未定案，切忌鬆懈，細心把關最後關卡。"],
  "艮坎":["山水蒙","啟蒙學習期，放下成見請教前輩，越學越明朗。"],
  "兌坎":["澤水困","資源受限時考驗心性，守住信譽與核心技術必能突圍。"],
  "乾離":["天火同人","志同道合、公開合作，打破小圈子方能成就大事。"],
  "坤離":["地火明夷","韜光養晦、外柔內明，暫避鋒芒以保全實力。"],
  "震離":["雷火豐","聲勢宏大、舞台耀眼，盛時更宜居安思危防過度透支。"],
  "巽離":["風火家人","先把內部團隊與家庭安頓好，外在事業自然穩固。"],
  "坎離":["水火既濟","水火平衡、階段圓滿，宜防微杜漸維持長久秩序。"],
  "離離":["離為火","光明依附正道，重品牌形象、表達力與穩定情緒。"],
  "艮離":["山火賁","重視美感、包裝與文化內涵，但須避免華而不實。"],
  "兌離":["澤火革","順應時勢徹底變革，時機成熟時果斷轉型升級。"],
  "乾艮":["天山遯","適時退一步海闊天空，避開無謂消耗以保主動權。"],
  "坤艮":["地山謙","謙遜受益、低調聚財，越不居功越容易贏得長久信任。"],
  "震艮":["雷山小過","宜做小幅微調與細節優化，暫不宜好高騖遠大舉冒進。"],
  "巽艮":["風山漸","循序漸進、水到渠成，重長期累積與穩健升遷。"],
  "坎艮":["水山蹇","前方有阻先停看聽，借重智囊與轉彎繞道勝過硬碰硬。"],
  "離艮":["火山旅","變動遷移或跨界探索期，保持彈性與謙和最易得助。"],
  "艮艮":["艮為山","當止則止、沉澱定靜，專注眼前本分反而能看清全局。"],
  "兌艮":["澤山咸","真誠感應、彼此契合，利於感情互動與跨界共鳴。"],
  "乾兌":["天澤履","如履薄冰而終吉，守規矩、懂分寸就能化解高風險。"],
  "坤兌":["地澤臨","陽氣漸長、貴人臨門，把握上升期擴大影響力。"],
  "震兌":["雷澤歸妹","合作或關係須先看長遠名分與條件，勿因一時衝動拍板。"],
  "巽兌":["風澤中孚","誠信感人、說到做到，是談判合作與建立口碑的關鍵。"],
  "坎兌":["水澤節","建立界線與節制預算，不過度透支方能走得長遠。"],
  "離兌":["火澤睽","意見相左時求同存異，從小處合作切入化解誤解。"],
  "艮兌":["山澤損","先捨後得、精簡聚焦，把資源留給最關鍵的目標。"],
  "兌兌":["兌為澤","悅以動人、以交流生財，重口碑溝通與正向人脈。"],
};

const YAO_NAMES = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];
const YAO_THEMES = [
  "起步潛藏期：打地基、學本事，重在方向正確而非急著收成。",
  "內部深耕期：得中位而務實，靠實力與日常累積建立口碑。",
  "轉折試煉期：處內外之交，易遇考驗與選擇，宜戒慎防躁。",
  "跨界起飛期：進入外部舞台，宜善用合作與靈活應變。",
  "中正主導期：資源與權責最集中，適合承擔核心與展現格局。",
  "收官轉換期：階段圓滿或物極必反，宜適時交棒、轉型或沉澱。",
];

function reduceLuoshu(val, isYangMaleOrYinFemale) {
  let d = val % 10;
  if (d === 0 || d === 5) d = isYangMaleOrYinFemale ? 8 : 2;
  return d;
}

function pickYuantang(bits, hourBranch) {
  const isYangHour = "子丑寅卯辰巳".includes(hourBranch);
  const hourIdx = (isYangHour ? "子丑寅卯辰巳" : "午未申酉戌亥").indexOf(hourBranch);
  const target = isYangHour ? 1 : 0;
  let matching = bits.map((b, i) => (b === target ? i + 1 : null)).filter(Boolean);
  if (!matching.length) matching = [1, 2, 3, 4, 5, 6];
  return matching[hourIdx % matching.length];
}

function buildHexagram(upper, lower) {
  const [name, summary] = HEXAGRAM_INFO[upper + lower] || [`${upper}${lower}卦`, ""];
  return { upper, lower, name, summary };
}

export function heluoAnalysis(pillars, gender, currentAge = 30) {
  const bazi = pillars.map((p) => p.value);
  let heavenSum = 0, earthSum = 0;
  for (const gz of bazi) {
    const sNum = STEM_NUM[gz[0]];
    if (sNum % 2 === 1) heavenSum += sNum; else earthSum += sNum;
    const [bOdd, bEven] = BRANCH_NUM[gz[1]];
    heavenSum += bOdd;
    earthSum += bEven;
  }
  const yearStem = bazi[0][0];
  const isYangYear = "甲丙戊庚壬".includes(yearStem);
  const isYangMaleOrYinFemale = (isYangYear && gender === "男") || (!isYangYear && gender === "女");

  const hNum = reduceLuoshu(heavenSum % 25 || 25, isYangMaleOrYinFemale);
  const eNum = reduceLuoshu(earthSum % 30 || 30, isYangMaleOrYinFemale);
  const [hTri, hBits] = LUOSHU[hNum];
  const [eTri, eBits] = LUOSHU[eNum];

  // 陽男陰女天數在上、地數在下；陰男陽女地數在上、天數在下
  const [upper, lower, uBits, lBits] = isYangMaleOrYinFemale
    ? [hTri, eTri, hBits, eBits]
    : [eTri, hTri, eBits, hBits];

  const preBits = [...lBits, ...uBits]; // 初爻(0)到上爻(5)
  const preHex = buildHexagram(upper, lower);
  const yuantang = pickYuantang(preBits, bazi[3][1]);

  // 後天卦：元堂爻陰陽翻轉，上下卦互換
  const flipped = preBits.map((b, i) => (i === yuantang - 1 ? 1 - b : b));
  const newLower = BITS_TO_NAME[flipped.slice(0, 3).join("")];
  const newUpper = BITS_TO_NAME[flipped.slice(3, 6).join("")];
  const postHex = buildHexagram(newLower, newUpper); // 上下易位
  const postBits = [...flipped.slice(3, 6), ...flipped.slice(0, 3)];
  // 元堂隨所在卦體一同易位：內卦爻升至外卦（+3），外卦爻降至內卦（-3）
  const postYuantang = yuantang <= 3 ? yuantang + 3 : yuantang - 3;

  // 陽九陰六大運（先天卦走前半生、後天卦走後半生）
  const schedule = [];
  let age = 1;
  for (const [phase, hex, bits, start] of [["先天卦運", preHex, preBits, yuantang], ["後天卦運", postHex, postBits, postYuantang]]) {
    for (let step = 0; step < 6; step++) {
      const yaoPos = ((start - 1 + step) % 6) + 1;
      const isYang = bits[yaoPos - 1] === 1;
      const years = isYang ? 9 : 6;
      const fromAge = age;
      const untilAge = age + years - 1;
      schedule.push({
        phase, hexName: hex.name, yaoPos, yaoLabel: YAO_NAMES[yaoPos - 1],
        polarity: isYang ? "陽爻（9年）" : "陰爻（6年）",
        fromAge, untilAge, theme: YAO_THEMES[yaoPos - 1],
        active: currentAge >= fromAge && currentAge <= untilAge,
      });
      age += years;
    }
  }
  const activeLuck = schedule.find((s) => s.active) || schedule[0];

  return {
    heavenSum, earthSum, hNum, eNum,
    preHex, preBits, yuantang, yuantangLabel: YAO_NAMES[yuantang - 1],
    postHex, postBits, postYuantang, postYuantangLabel: YAO_NAMES[postYuantang - 1],
    schedule, activeLuck,
  };
}
