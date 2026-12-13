import { dayMasters, elementCycle } from "./day-masters.mjs";
import { tenGods } from "./ten-gods.mjs";

const clashes = ["子午","丑未","寅申","卯酉","辰戌","巳亥"];
const harms = ["子未","丑午","寅巳","卯辰","申亥","酉戌"];
const punishments = ["子卯","寅巳","巳申","申寅","丑戌","戌未","未丑"];
const selfPunishment = "辰午酉亥";
const unions = {子丑:"土", 寅亥:"木", 卯戌:"火", 辰酉:"金", 巳申:"水", 午未:"土"};
const triples = {申子辰:"水", 寅午戌:"火", 亥卯未:"木", 巳酉丑:"金"};
const gatherings = {寅卯辰:"木", 巳午未:"火", 申酉戌:"金", 亥子丑:"水"};
const stemUnions = {甲己:"土", 乙庚:"金", 丙辛:"水", 丁壬:"木", 戊癸:"火"};
const matches = (pair, a, b) => pair === a + b || pair === b + a;
const matchingKey = (rules, a, b) => rules.find(pair => matches(pair, a, b));
const branchElement = p => dayMasters[p.hidden[0].stem].element;
const place = p => p.label + p.branch;
const signal = ({stem,ten}) => `${stem}${dayMasters[stem].element}·${ten}`;
const branchSignal = p => `${place(p)}${branchElement(p)}（本氣${signal(p.hidden[0])}）`;

const pillarScenes = {
  "01":"早年生活環境、家庭期待，或後來與長輩及主管合作",
  "02":"原生家庭的習慣與你在親密關係中的選擇",
  "03":"長輩的期待、育兒方式或你想長期投入的計畫",
  "12":"職場分工與伴侶相處，尤其是工作要求擠到私人時間時",
  "13":"眼前職務與育兒、創作或長期計畫之間的安排",
  "23":"日常相處與育兒、作品或未來計畫的分工",
};
const kinds = {
  六沖:{title:"兩種需求正面拉扯", body:"容易出現立場頂住、排程臨時變動，或原本談好的做法需要重訂。", action:"各自說清楚最想守住的一項條件，再約定一個可回顧的短期試行方案。"},
  六害:{title:"默契落差容易累積", body:"明面上能配合，實際上容易因道歉時機、交接方式或未說出口的期待而各自累積不滿。", action:"把期限、責任與變更通知寫成一份共同確認的紀錄。"},
  相刑:{title:"壓力下容易卡在同一種做法", body:"趕進度或怕出錯時，雙方容易重複催促、加碼要求，後來反而更難鬆手。", action:"訂一個停損式回顧點，時間到就把未解決的問題和下一步各寫成一句。"},
  自刑:{title:"容易在同一件事上反覆施壓", body:"熟悉的做法能帶來把握，但壓力一大，你也容易反覆修改已達標的部分。", action:"事前寫好完成標準，達標後交給一位可信任的人做最後確認。"},
  六合:{title:"這兩個生活領域容易互相帶動", body:"一端獲得支持時，另一端也容易跟著投入；當兩件事綁在一起，責任邊界可能跟著模糊。", action:"把共用的時間與資源做成一個具體安排，各自保留一項能獨立決定的工作。"},
};
const clashScenes = {
  子午:"容易在想留時間思索、又被要求即刻回應時感到趕迫。",
  丑未:"容易為存量怎麼管、資源何時拿出來用而僵持。",
  寅申:"容易在打開新局與要求效率、縮減範圍之間來回調整。",
  卯酉:"對保留彈性與嚴格驗收的分歧，容易集中到細節和溝通分寸上。",
  辰戌:"容易為保留原有安排或一次定案而反覆拉鋸。",
  巳亥:"想靠新做法證明自己時，另一端又希望先確認安全和舊規矩，容易在環境變動或規劃被改動時特別有感。",
};
const bridgeActions = {
  木:"把兩邊的要求寫成自己主導的小專案，交出原型或階段成果。用可驗收的進展換取自由度，讓關心風險的人也看得見保障。",
  火:"安排一次有期限的展示或演練，讓大家透過可見成果確認承諾，再決定接下來怎麼分工。",
  土:"把各自的承諾寫成排程、預算和驗收條件，先完成一個雙方都能認可的里程碑。",
  金:"定下明確的決策權、驗收條件與退出方式，將口頭爭執收進可核對的規則。",
  水:"先聽完各自的顧慮，整理成一頁事實與選項，約定新的決定時間，保留轉圜空間。",
};

function findRelief(pillars, a, b) {
  const first = branchElement(a), second = branchElement(b);
  const next = element => elementCycle[(elementCycle.indexOf(element) + 1) % 5];
  // A generating intermediate exists only for a controlling pair.
  const [source, target] = next(next(first)) === second ? [first, second] : [second, first];
  const middle = next(next(source)) === target ? next(source) : null;
  const others = pillars.filter(p => p !== a && p !== b);
  const relief = others.flatMap(p => {
    const unionsWithClash = [a,b].flatMap(endpoint => {
      const key = matchingKey(Object.keys(unions), p.branch, endpoint.branch);
      return key ? [{key, endpoint}] : [];
    });
    const bridge = branchElement(p) === middle;
    if (!bridge && !unionsWithClash.length) return [];
    const involved = [a,b, ...others.filter(q => q !== p)];
    const competing = involved.flatMap(q => {
      const types = [
        matchingKey(clashes, p.branch, q.branch) && "沖",
        matchingKey(harms, p.branch, q.branch) && "害",
        matchingKey(punishments, p.branch, q.branch) && "刑",
        p.branch === q.branch && selfPunishment.includes(p.branch) && "自刑",
      ].filter(Boolean);
      return types.length ? [place(q) + types.join("、")] : [];
    });
    const details = [];
    if (bridge) details.push(`${place(p)}本氣${signal(p.hidden[0])}可通關，形成「${source}生${middle}、${middle}生${target}」`);
    for (const {key, endpoint} of unionsWithClash) details.push(`${place(p)}與${place(endpoint)}有${key}合，可牽動相沖的一端`);
    const actionElement = bridge ? middle : unions[unionsWithClash[0].key];
    return [{
      evidence:details.join("。") + "。" + (competing.length ? `這股助力同時受${competing.join("、")}牽動，適合在小範圍先試出做法。` : "雙方仍可能需要重新協調。"),
      action:bridgeActions[actionElement],
    }];
  });
  // A complete three-branch combination can engage one endpoint using both
  // other pillars. The two opposing endpoints cannot supply their own relief.
  for (const endpoint of [a,b]) {
    const candidates = [endpoint, ...others];
    if (new Set(candidates.map(p => p.branch)).size !== 3) continue;
    for (const [group, element] of Object.entries(triples)) {
      if (!candidates.every(p => group.includes(p.branch))) continue;
      relief.push({
        evidence:`${candidates.map(place).join("、")}構成${group}三合齊支，可為${place(endpoint)}提供另一個合作方向，沖仍可能被觸發。`,
        action:bridgeActions[element],
      });
    }
  }
  return relief;
}

function pairCard(pillars, a, b, kind, key) {
  const info = kinds[kind];
  const [left, right] = [a,b].map(p => tenGods[p.hidden[0].ten].drive);
  const tension = left === right
    ? `你在兩個位置都重視${left}，容易把同一套期待帶進不同的關係。`
    : `你同時需要「${left}」與「${right}」，${kind === "六沖" ? "兩端容易在同一個決定上拉扯" : kind === "六合" ? "兩端有機會互相幫忙" : "兩端有時會讓同一件事更難協調"}。`;
  const scenes = pillarScenes[`${a.index}${b.index}`];
  const relief = kind === "六沖" ? findRelief(pillars, a, b) : [];
  return {
    title:`${key}${kind === "六沖" ? "相沖" : kind}｜${info.title}`,
    evidence:`${branchSignal(a)} × ${branchSignal(b)}｜${a.label}與${b.label}`,
    body:`${tension}${clashScenes[key] && kind === "六沖" ? clashScenes[key] : info.body}這個主題較容易出現在${scenes}時。`,
    paragraphs:relief.length ? relief.map(item => ({label:"盤中可用的協調力量", body:item.evidence})) : [],
    implication:relief.length ? [...new Set(relief.map(item => item.action))].join(" ") : info.action,
  };
}

export function branchReadings(pillars) {
  const tension = [], other = [];
  for (const [index, a] of pillars.entries()) {
    for (const b of pillars.slice(index + 1)) {
      for (const [rules, kind] of [[clashes,"六沖"], [harms,"六害"], [punishments,"相刑"], [Object.keys(unions),"六合"]]) {
        const key = matchingKey(rules, a.branch, b.branch);
        if (key) (kind === "六沖" ? tension : other).push(pairCard(pillars, a, b, kind, key));
      }
      if (a.branch === b.branch && selfPunishment.includes(a.branch)) {
        other.push(pairCard(pillars, a, b, "自刑", a.branch + b.branch));
      }
      const stemPair = matchingKey(Object.keys(stemUnions), a.stem, b.stem);
      if (stemPair) {
        const [first, second] = [a,b].map(p => p.index === 2 ? "你的自主方向" : tenGods[p.ten].drive);
        other.push({
          title:`${stemPair}相合｜兩種做事方式容易綁在一起`,
          evidence:`${a.label}${a.stem}（${a.ten}）與${b.label}${b.stem}（${b.ten}）`,
          body:`你容易把「${first}」與「${second}」放進同一個承諾。這種互相帶動的情況，較可能出現在${pillarScenes[`${a.index}${b.index}`]}時。`,
          implication:"一起接下工作前，確認誰決定做法、誰負責交付，避免一開始說好的協作變成雙重責任。",
        });
      }
    }
  }
  for (const [rules, name] of [[triples, "三合"], [gatherings, "三會"]]) {
    for (const [group, element] of Object.entries(rules)) {
      const involved = pillars.filter(p => group.includes(p.branch));
      if ([...group].every(branch => involved.some(p => p.branch === branch))) {
        other.push({
          title:`${group}${name}齊支｜多個生活領域可以一起動起來`,
          evidence:involved.map(branchSignal).join("、"),
          body:`這些位置相互呼應，讓你在工作和生活同步變動時，更容易把手上的資源集中到同一件事。這組關係呈現聚向${element}的傾向。`,
          implication:bridgeActions[element],
        });
      }
    }
  }
  for (const group of ["寅巳申","丑未戌"]) {
    const involved = pillars.filter(p => group.includes(p.branch));
    if ([...group].every(branch => involved.some(p => p.branch === branch))) {
      other.push({
        title:`${group}三刑齊支｜多頭責任容易互相加壓`,
        evidence:involved.map(branchSignal).join("、"),
        body:"不同關係同時要求進度時，你容易一邊修正做法、一邊繼續接責任，造成承諾累積。",
        implication:"指定一位最終決策人，把各方要求排進同一份清單，先完成不可延後的交付。",
      });
    }
  }
  return {tension, other};
}
