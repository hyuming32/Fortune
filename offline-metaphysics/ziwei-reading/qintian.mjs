const BRANCHES = [..."子丑寅卯辰巳午未申酉戌亥"];
const SELF_PALACES = new Set(["命宮", "財帛", "疾厄", "官祿", "田宅", "福德"]);

const SIHUA_BASE = {
  甲: ["廉貞", "破軍", "武曲", "太陽"],
  乙: ["天機", "天梁", "紫微", "太陰"],
  丙: ["天同", "天機", "文昌", "廉貞"],
  丁: ["太陰", "天同", "天機", "巨門"],
  戊: ["貪狼", "太陰", "右弼", "天機"],
  己: ["武曲", "貪狼", "天梁", "文曲"],
  庚: ["太陽", "武曲", "太陰", "天同"], // 欽天正統：陽武陰同
  辛: ["巨門", "太陽", "文曲", "文昌"],
  壬: ["天梁", "紫微", "左輔", "武曲"],
  癸: ["破軍", "巨門", "太陰", "貪狼"],
};

const SIHUA_TAGS = [
  { key: "A", label: "祿", full: "化祿" },
  { key: "B", label: "權", full: "化權" },
  { key: "C", label: "科", full: "化科" },
  { key: "D", label: "忌", full: "化忌" },
];

export function sihuaTable(gengMode = "qintian") {
  if (gengMode === "fu") {
    return { ...SIHUA_BASE, 庚: ["太陽", "武曲", "天府", "天同"] };
  }
  return SIHUA_BASE;
}

const palaceStarNames = (palace) => [
  ...(palace.majorStars || []).map((s) => s.name),
  ...(palace.minorStars || []).map((s) => s.name),
];

export function analyzeQintian(ziwei, yearStem, gengMode = "qintian") {
  const table = sihuaTable(gengMode);
  const palaces = ziwei.palaces;
  const byBranch = new Map(palaces.map((p) => [p.earthlyBranch, p]));
  const starToPalace = new Map();
  for (const p of palaces) {
    for (const star of palaceStarNames(p)) {
      if (!starToPalace.has(star)) starToPalace.set(star, p);
    }
  }

  // 1. 來因宮（與生年天干相同，且不在子丑宮）
  const laiyinPalace =
    palaces.find((p) => p.heavenlyStem === yearStem && p.earthlyBranch !== "子" && p.earthlyBranch !== "丑") ||
    palaces.find((p) => p.heavenlyStem === yearStem);

  const laiyin = laiyinPalace
    ? {
        name: laiyinPalace.name,
        branch: laiyinPalace.earthlyBranch,
        stem: laiyinPalace.heavenlyStem,
        isSelf: SELF_PALACES.has(laiyinPalace.name),
        note: SELF_PALACES.has(laiyinPalace.name)
          ? "落我宮（自立格）：今生核心資源與因果舞台偏向靠自身努力、專業與主導權開創。"
          : "落他宮（借力格）：今生核心舞台與人際合作、伴侶、外部環境或平台高度連動，善用借力更能成局。",
      }
    : null;

  // 2. 生年四化（依選定庚干流派重新精準標註）
  const birthStars = table[yearStem] || [];
  const birthSihua = SIHUA_TAGS.map((tag, idx) => {
    const star = birthStars[idx];
    const p = starToPalace.get(star);
    return {
      ...tag,
      star,
      palace: p?.name ?? "—",
      branch: p?.earthlyBranch ?? "—",
      isSelf: p ? SELF_PALACES.has(p.name) : false,
    };
  });

  // 3. 離心自化（出）與向心自化（入）
  const centrifugal = new Map(palaces.map((p) => [p.earthlyBranch, []]));
  const centripetal = new Map(palaces.map((p) => [p.earthlyBranch, []]));
  const allSelfTransforms = [];

  for (const p of palaces) {
    const stars = table[p.heavenlyStem] || [];
    const ownStars = new Set(palaceStarNames(p));
    const oppBranch = BRANCHES[(BRANCHES.indexOf(p.earthlyBranch) + 6) % 12];
    const oppPalace = byBranch.get(oppBranch);
    const oppStars = new Set(oppPalace ? palaceStarNames(oppPalace) : []);

    stars.forEach((star, idx) => {
      const tag = SIHUA_TAGS[idx];
      if (ownStars.has(star)) {
        const item = { type: "離心", code: `${tag.key}出`, star, tag: tag.label, palace: p.name, branch: p.earthlyBranch };
        centrifugal.get(p.earthlyBranch).push(item);
        allSelfTransforms.push(item);
      }
      if (oppPalace && oppStars.has(star)) {
        const item = {
          type: "向心",
          code: `${tag.key}入`,
          star,
          tag: tag.label,
          fromPalace: p.name,
          fromBranch: p.earthlyBranch,
          palace: oppPalace.name,
          branch: oppPalace.earthlyBranch,
        };
        centripetal.get(oppPalace.earthlyBranch).push(item);
        allSelfTransforms.push(item);
      }
    });
  }

  // 4. 宮干飛星函式（點擊任一宮位即算）
  const flyFrom = (branch) => {
    const src = byBranch.get(branch);
    if (!src) return null;
    const stars = table[src.heavenlyStem] || [];
    const oppBranch = BRANCHES[(BRANCHES.indexOf(branch) + 6) % 12];
    const targets = SIHUA_TAGS.map((tag, idx) => {
      const star = stars[idx];
      const dst = starToPalace.get(star);
      let relation = "飛入他宮";
      if (!dst) relation = "—";
      else if (dst.earthlyBranch === branch) relation = "離心自化（出）";
      else if (dst.earthlyBranch === oppBranch) relation = "向心自化（入對宮）";
      else if (SELF_PALACES.has(dst.name)) relation = "飛入我宮";
      return {
        ...tag,
        star,
        palace: dst?.name ?? "—",
        branch: dst?.earthlyBranch ?? "—",
        relation,
      };
    });
    return {
      source: { name: src.name, stem: src.heavenlyStem, branch: src.earthlyBranch },
      targets,
    };
  };

  return {
    gengMode,
    laiyin,
    birthSihua,
    centrifugal,
    centripetal,
    allSelfTransforms,
    flyFrom,
  };
}
