import { readFile, writeFile } from "node:fs/promises";
const template = await readFile(new URL("./page.html", import.meta.url), "utf8");
const [input, output, notices] = process.argv.slice(2);
if (!input || !output) throw new Error("Expected bundle path and output HTML path.");
const bundle = (await readFile(input, "utf8")).replace(/<\/script/gi,"<\\/script");
const licenses = notices ? (await readFile(notices,"utf8")).replaceAll("--","—") : "";
await writeFile(output,template.replace("/*APP_BUNDLE*/",()=>bundle).replace("</html>",()=>"</html>\n<!--\n"+licenses+"\n-->\n"));
