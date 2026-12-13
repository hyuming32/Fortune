import { readFile, writeFile } from "node:fs/promises";
import { portraits } from "./ziwei-reading/portraits.mjs";
const template = await readFile(new URL("./page.html", import.meta.url), "utf8");
const [input, output, notices] = process.argv.slice(2);
if (!input || !output) throw new Error("Expected bundle path and output HTML path.");
const bundle = (await readFile(input, "utf8")).replace(/<\/script/gi,"<\\/script");
const licenses = notices ? (await readFile(notices,"utf8")).replaceAll("--","—") : "";
const imageData = async (path) => {
  const bytes = await readFile(new URL(path, import.meta.url));
  return "data:image/webp;base64," + bytes.toString("base64");
};
const art = await Promise.all(Array.from({length:12}, (_, index) => {
  const filename = String(index + 1).padStart(2, "0");
  return imageData("./zodiac-art/" + filename + ".webp");
}));
const ziweiArt = Object.fromEntries(await Promise.all(
  Object.entries(portraits).map(async ([name, [file]]) => [
    name, await imageData("./ziwei-art/" + file + ".webp"),
  ]),
));
const elementArt = Object.fromEntries(await Promise.all(
  Object.entries({木:"wood", 火:"fire", 土:"earth", 金:"metal", 水:"water"}).map(async ([element, file]) =>
    [element, await imageData("./bazi-art/" + file + ".webp")]),
));
await writeFile(output,template.replace("/*ZODIAC_ART*/",()=>JSON.stringify(art))
  .replace("/*ZIWEI_ART*/",()=>JSON.stringify(ziweiArt))
  .replace("/*ELEMENT_ART*/",()=>JSON.stringify(elementArt))
  .replace("/*APP_BUNDLE*/",()=>bundle).replace("</html>",()=>"</html>\n<!--\n"+licenses+"\n-->\n"));
