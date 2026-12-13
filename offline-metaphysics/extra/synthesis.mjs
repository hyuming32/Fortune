// 三盤交叉共鳴總結（紫微斗數 × 子平八字 × 西洋占星）

const THEMES = {
  career: {
    title: "事業權責與外部舞台",
    advice: "適合盤點核心目標與交付標準，把精力集中在能累積長期話語權的關鍵任務。",
  },
  wealth: {
    title: "財務資源與現金流",
    advice: "預算、合約與投資條件宜白紙黑字核對，避免因衝動擴張或人情讓利造成漏財。",
  },
  home: {
    title: "家庭、居所與資產底盤",
    advice: "優先安頓生活基地、家人溝通或不動產安排，內部穩定後外在衝刺才更有底氣。",
  },
  relation: {
    title: "關係、合夥與重要他人",
    advice: "把彼此的期待、邊界與責任分工提前說開，能將摩擦轉化為長期默契。",
  },
  change: {
    title: "階段變動與自我重塑",
    advice: "順勢調整舊習慣與節奏，主動做小步試錯，勝過被動等待外部變化推著走。",
  },
};

export function crossSystemResonance(snapshot, qintian) {
  if (!snapshot?.ziwei || snapshot.ziwei.status !== "complete" || snapshot.bazi?.status !== "complete") {
    return null;
  }
  const buckets = Object.fromEntries(Object.keys(THEMES).map((k) => [k, { ziwei: [], bazi: [], west: [] }]));
  const add = (theme, sys, text) => {
    if (!buckets[theme][sys].includes(text)) buckets[theme][sys].push(text);
  };

  // 1. 紫微訊號（大限四化、流年四化、流年命宮疊宮）
  const { ziwei, bazi, west } = snapshot;
  const palaceTheme = {
    命宮: "change", 遷移: "change",
    官祿: "career", 疾厄: "career",
    財帛: "wealth", 兄弟: "wealth",
    田宅: "home", 父母: "home",
    夫妻: "relation", 子女: "relation", 交友: "relation", 僕役: "relation",
  };
  for (const [layer, list] of [["大限", ziwei.decadalTransform], ["流年", ziwei.yearlyTransform]]) {
    for (const t of list || []) {
      const theme = palaceTheme[t.natal] || palaceTheme[t.overlay];
      if (!theme) continue;
      if (t.kind === "忌") add(theme, "ziwei", `${layer}化忌入本命${t.natal}（${t.star}），該領域易有考驗或修整`);
      else if (t.kind === "祿" || t.kind === "權") add(theme, "ziwei", `${layer}化${t.kind}入本命${t.natal}（${t.star}），帶來機會與推力`);
    }
  }
  const yearlyLife = ziwei.overlays?.find((o) => o.yearly === "命宮");
  if (yearlyLife && palaceTheme[yearlyLife.natal]) {
    add(palaceTheme[yearlyLife.natal], "ziwei", `流年命宮疊本命${yearlyLife.natal}，焦點直指此舞台`);
  }
  if (qintian?.laiyin && palaceTheme[qintian.laiyin.name]) {
    const lyHit = [...(ziwei.decadalTransform || []), ...(ziwei.yearlyTransform || [])]
      .some((t) => t.natal === qintian.laiyin.name);
    if (lyHit) add(palaceTheme[qintian.laiyin.name], "ziwei", `引動先天來因宮（${qintian.laiyin.name}）因果主軸`);
  }

  // 2. 八字訊號（流年與大運十神、跨層沖合刑害）
  const tenTheme = {
    正官: "career", 七殺: "career", 正印: "career", 偏印: "career",
    正財: "wealth", 偏財: "wealth", 比肩: "wealth", 劫財: "wealth",
    食神: "change", 傷官: "change",
  };
  for (const f of (bazi.facts || []).filter((x) => x.layer !== "原局")) {
    const th = tenTheme[f.visible.ten];
    if (th) add(th, "bazi", `${f.layer}${f.value}透「${f.visible.ten}」，牽動${f.visible.note}`);
  }
  for (const inter of bazi.interactions || []) {
    const labels = inter.nodes.map((n) => n.label).join("×");
    if (inter.kind.includes("沖") || inter.kind.includes("刑")) {
      const hasDay = inter.nodes.some((n) => n.label === "日柱");
      const hasYear = inter.nodes.some((n) => n.label === "年柱");
      const hasMonth = inter.nodes.some((n) => n.label === "月柱");
      if (hasDay) add("relation", "bazi", `${inter.kind}（${inter.values}）牽動日柱，影響親密互動或自身節奏`);
      if (hasMonth) add("career", "bazi", `${inter.kind}（${inter.values}）牽動月柱提綱，事業環境易有調整`);
      if (hasYear) add("home", "bazi", `${inter.kind}（${inter.values}）牽動年柱，留意長輩、家庭或根基變動`);
      if (!hasDay && !hasMonth && !hasYear) add("change", "bazi", `${labels}見${inter.kind}（${inter.values}）`);
    } else if (inter.kind.includes("合")) {
      add("relation", "bazi", `${labels}出現${inter.kind}（${inter.values}），帶出合作或條件磨合`);
    }
  }

  // 3. 西洋占星行運訊號（長期外行星優先，次看短期觸發）
  const westTargetTheme = (hit) => {
    const name = hit.target.name;
    if (name === "天頂" || name === "MC" || name === "土星") return "career";
    if (name === "天底" || name === "IC" || name === "月亮") return "home";
    if (name === "下降" || name === "DSC" || name === "金星") return "relation";
    if (name === "木星") return "wealth";
    return "change";
  };
  const westHouseTheme = { 1:"change", 2:"wealth", 4:"home", 7:"relation", 8:"wealth", 10:"career" };
  for (const hit of (west?.hits || []).slice(0, 12)) {
    const th = westTargetTheme(hit) || westHouseTheme[hit.from.house] || "change";
    const scale = hit.from.long ? "長期行運" : "短期行運";
    add(th, "west", `${scale}${hit.from.name}（第${hit.from.house}宮）${hit.name}${hit.target.angle ? hit.target.name : "本命" + hit.target.name}`);
  }

  // 彙整跨系統共鳴分數（出現系統數越多排名越前）
  const ranked = Object.entries(buckets)
    .map(([key, sys]) => {
      const systems = ["ziwei", "bazi", "west"].filter((k) => sys[k].length > 0);
      return {
        key,
        ...THEMES[key],
        systemCount: systems.length,
        totalSignals: sys.ziwei.length + sys.bazi.length + sys.west.length,
        ziwei: sys.ziwei.slice(0, 2),
        bazi: sys.bazi.slice(0, 2),
        west: sys.west.slice(0, 2),
      };
    })
    .filter((item) => item.systemCount >= 2)
    .sort((a, b) => b.systemCount - a.systemCount || b.totalSignals - a.totalSignals)
    .slice(0, 3);

  return ranked;
}
