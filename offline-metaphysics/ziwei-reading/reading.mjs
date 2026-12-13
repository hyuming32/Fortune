import { majorStars } from "./major-stars.mjs";
import { transformations, auxiliaryTransformations } from "./transformations.mjs";
import { combinations, roleInteractions } from "./combinations.mjs";
import { auxiliaries, auxiliaryCombinations, auxiliaryEffects, workFocus } from "./auxiliaries.mjs";
import { palaces } from "./palaces.mjs";

const branches = "子丑寅卯辰巳午未申酉戌亥";
const mainGroup = ["命宮", "財帛", "官祿", "遷移"];
const has = (object, key) => Object.hasOwn(object, key);
const line = (text) => text ? text + "。" : "";
const at = (index, offset) => (index + offset) % 12;
const showPalace = (palace) => palace.name + palace.earthlyBranch;
const showStar = ({ name, mutagen, brightness }) =>
  name + (mutagen ? "化" + mutagen : "") + (brightness ? "（" + brightness + "）" : "");

function indexOf(branch) {
  return branch ? branches.indexOf(branch) : -1;
}

function brightnessTier(brightness) {
  if (["廟", "旺"].includes(brightness)) return "strong";
  if (["平", "不", "陷"].includes(brightness)) return "effort";
  return null;
}

const actualMajors = (palace) => (palace?.majorStars ?? []).filter(({ name }) => has(majorStars, name));

export function resolvePalaces(chart) {
  const byBranch = new Map(chart.palaces.map(palace => [palace.earthlyBranch, palace]));
  return chart.palaces.map(palace => {
    const index = indexOf(palace.earthlyBranch);
    const opposite = index < 0 ? undefined : byBranch.get(branches[at(index, 6)]);
    const native = actualMajors(palace);
    // Borrow the opposite's actual stars directly, with their natal brightness
    // and mutagen. Never borrow mutable interpretation state or recurse.
    const source = native.length ? palace : opposite;
    return {
      palace,
      opposite,
      empty: !native.length,
      stars: actualMajors(source).map(star => ({
        ...star, palace, source, borrowed: source !== palace,
      })),
    };
  });
}

function matches(star, filter = {}) {
  if (filter.palace && star.palace.name !== filter.palace) return false;
  if (filter.brightness === "fallen") return star.brightness === "陷";
  return !filter.brightness || brightnessTier(star.brightness) === filter.brightness;
}

function findCombination(rule, stars) {
  const candidates = rule.stars.map(name => stars.filter(star =>
    star.name === name && (rule.allowBorrowed || !star.borrowed) &&
    (!rule.palace || star.palace.name === rule.palace) && matches(star, rule.when?.[name])));

  function select(index, chosen) {
    if (index === candidates.length) {
      return !rule.anchor || chosen.some(star => star.palace.name === "命宮" && rule.anchor.includes(star.name))
        ? chosen : null;
    }
    for (const star of candidates[index]) {
      if (chosen.some(other => other.source === star.source && other.name === star.name)) continue;
      if (rule.distinctPalaces && chosen.some(other => other.palace === star.palace)) continue;
      if (rule.samePalace && chosen.length && chosen[0].palace !== star.palace) continue;
      const result = select(index + 1, [...chosen, star]);
      if (result) return result;
    }
    return null;
  }

  return select(0, []);
}

export function matchCombinations(resolved) {
  const stars = mainGroup.flatMap(name => resolved.find(view => view.palace.name === name)?.stars ?? [])
    .sort((a, b) => Number(a.borrowed) - Number(b.borrowed));
  const result = [];
  for (const rule of combinations) {
    if (rule.excludes?.some(id => result.some(match => match.id === id))) continue;
    const matched = findCombination(rule, stars);
    if (!matched) continue;
    const variant = rule.variants?.find(({ when }) =>
      matched.every(star => matches(star, when[star.name])));
    result.push({ id: rule.id, title: rule.title, stars: matched, body: variant?.body ?? rule.body });
  }
  return result;
}

function starEvidence(star) {
  const label = showPalace(star.palace) + " " + showStar(star);
  return star.borrowed ? label + "（借自" + showPalace(star.source) + "）" : label;
}

function starReading(star, topic) {
  const { core, action, strength, blindSpot, brightness, contexts } = majorStars[star.name];
  const effect = brightness[brightnessTier(star.brightness)];
  const change = transformations[star.name][star.mutagen];
  const reading = star.palace.name === "命宮"
    ? `你${core}，${action}。${strength}。你${blindSpot}`
    : contexts[star.palace.name] ?? `${topic.context}，你${action}。${strength}。你${blindSpot}`;
  return line(reading) + line(effect && "你" + effect) + line(change);
}

function palaceReading(view) {
  const { palace, opposite, empty, stars } = view;
  const topic = palaces[palace.name];
  const evidence = empty
    ? `${showPalace(palace)} 無主星${stars.length ? `｜借${showPalace(opposite)} ${stars.map(showStar).join("、")}` : ""}`
    : `${showPalace(palace)} ${stars.map(showStar).join("、")}`;
  return {
    title: topic.title,
    evidence,
    body: line(empty && topic.borrowing) + stars.map(star => starReading(star, topic)).join(""),
  };
}

function relatedAuxiliaries(view, relation, resolved) {
  const start = indexOf(view.palace.earthlyBranch);
  return resolved.flatMap(({ palace }) => {
    const end = indexOf(palace.earthlyBranch);
    const offset = start < 0 || end < 0 ? -1 : (end - start + 12) % 12;
    const geometry = offset === 6 ? "對宮" : "三合";
    const same = palace === view.palace;
    if (relation === "same" ? !same : ![4, 6, 8].includes(offset)) return [];
    const stars = [...(palace.minorStars ?? []), ...(palace.adjectiveStars ?? [])];
    const unique = new Map();
    for (const star of stars) {
      if (!has(auxiliaries, star.name)) continue;
      if (!unique.has(star.name) || star.mutagen) unique.set(star.name, star);
    }
    return [...unique.values()].map(star => ({ star, palace, geometry }));
  });
}

function auxiliaryReading(view, relation, resolved) {
  const related = relatedAuxiliaries(view, relation, resolved);
  if (!related.length) return null;
  const { palace, stars } = view;
  const focus = stars.map(star => workFocus[star.name]).join("、");
  const effects = related.map(({ star, palace: source }) => {
    const special = auxiliaryCombinations.find(rule =>
      stars.some(main => main.name === rule.main) && rule.auxiliary === star.name &&
      rule.relation === relation && (!rule.palace || rule.palace === palace.name));
    const change = relation === "same" && auxiliaryTransformations[star.name]?.[star.mutagen];
    const effect = special?.body ??
      line(focus && auxiliaryEffects[star.name](focus)) + auxiliaries[star.name][relation];
    return {
      label: source.name + showStar(star),
      body: line(effect) + line(change),
    };
  });
  return {
    title: palace.name + (relation === "same" ? "同宮輔曜" : "會照與外部協作"),
    evidence: [...stars.map(starEvidence), ...related.map(({ star, palace: source, geometry }) =>
      showPalace(source) + " " + showStar(star) + (relation === "aspect" ? "（" + geometry + "）" : ""))].join("｜"),
    paragraphs: effects,
  };
}

const sameSource = (a, b) => a.source === b.source && a.name === b.name;

export function ziweiReading(chart) {
  const resolved = resolvePalaces(chart).filter(view => has(palaces, view.palace.name));
  const primary = mainGroup.map(name => resolved.find(view => view.palace.name === name)).filter(Boolean);
  const matched = matchCombinations(resolved);
  const patterns = matched.map(({ title, stars, body }) => ({
    title, evidence: stars.map(starEvidence).join("｜"), body: line(body),
  }));

  const main = primary.find(view => view.palace.name === "命宮");
  const interactions = main?.stars.flatMap(lead => primary.flatMap(view => {
    const role = roleInteractions[view.palace.name];
    if (!role) return [];
    const [partner] = view.stars.filter(star => !sameSource(lead, star) &&
      !matched.some(({ stars }) => stars.some(member => sameSource(member, lead)) &&
        stars.some(member => sameSource(member, star) && member.palace === view.palace)));
    if (!partner) return [];
    return [{
      title: lead.name + "與" + partner.name + "在" + view.palace.name + "的互動",
      evidence: [lead, partner].map(starEvidence).join("｜"),
      body: line(role(majorStars[lead.name], majorStars[partner.name])),
    }];
  })) ?? [];

  const bodyPalace = resolved.find(({ palace }) => palace.isBodyPalace)?.palace;
  const bodyFocus = bodyPalace ? [{
    title: "身宮與成熟後的重心",
    evidence: "身宮在" + showPalace(bodyPalace),
    body: line(palaces[bodyPalace.name].bodyFocus),
  }] : [];
  const same = resolved.map(view => auxiliaryReading(view, "same", resolved)).filter(Boolean);
  const aspects = primary.map(view => auxiliaryReading(view, "aspect", resolved)).filter(Boolean);
  const remaining = resolved.filter(view => !primary.includes(view)).map(palaceReading);
  return {
    summary: [...primary.map(palaceReading), ...patterns, ...interactions, ...bodyFocus],
    details: [...remaining, ...same, ...aspects],
  };
}
