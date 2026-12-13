# 紫微斗數本命解讀引擎

| 檔案 | 內容 |
| --- | --- |
| `major-stars.mjs` | 十四主星的核心特質、行動、優勢、盲點、亮度差異及財帛、官祿、遷移的專屬表現 |
| `transformations.mjs` | 十四主星 × 四化的 56 條質變，以及實際可化的文昌、文曲、左輔、右弼解讀 |
| `combinations.mjs` | 三方四正的具名星系、同宮和會照條件，以及未命中具名組合時的宮位互動文案 |
| `auxiliaries.mjs` | 六吉、六煞、祿存、天馬的同宮與會照效果，以及特定主輔搭配 |
| `palaces.mjs` | 十二宮的空宮行為、情境與身宮重心 |
| `reading.mjs` | 對宮借星、規則匹配、輔曜和身宮解讀，以及頁面使用的段落資料 |
| `verify.mjs` | 資料完整性、條件反例及指定盤面驗收 |

`ziweiReading(chart)` 直接接受現有 iztro 的本命盤，由主頁在排盤後呼叫。輸入使用 `palaces[].{name,earthlyBranch,majorStars,minorStars,adjectiveStars,isBodyPalace}`，主星保留原始 `name`、`brightness` 和 `mutagen`。輸出含 `summary`、`details`，每張解讀卡可含 `title`、`evidence`、`body` 與帶小標的 `paragraphs`。

- 對宮依地支偏移 6 宮求得。空宮只取對宮原坐十四主星，沿用原坐亮度與生年四化，個別星保留來源與借入宮。對宮也空時仍會解讀此宮的適應特性及落在此宮的輔曜。
- 廟、旺使用順暢發揮段，平、不、陷使用費力段。得、利與缺少亮度時顯示核心與宮位表現。四化段落由排盤實際標示的生年四化觸發。
- 三方四正在命、財、官、遷範圍比對。機月同梁、殺破狼、紫府相以該星系實際進入三方四正、且命宮有星系原坐星為門檻。殺破狼另須分處三宮。日月並明需兩星皆廟旺，日月反背需兩星皆落陷。兩者採用 [iztro 格局說明](https://docs.iztro.com/zh_TW/learn/pattern) 的亮度條件。只有明示允許借曜的互動規則能使用投影，並在命盤依據標示來源。
- 輔曜在十二宮處理同宮，在命、財、官、遷另列三合與對宮會照。每顆輔曜的效果有同宮和會照版本，符合專屬條件時優先使用該搭配的文案。
- 字典、規則及渲染隨原本的 JavaScript 打包進單一 HTML。使用 `node ziwei-reading/verify.mjs` 檢查引擎。

## 重建離線頁面

在 `offline-metaphysics` 目錄使用 Node.js 執行。首次準備打包依賴需要套件來源，產出的 HTML 在斷網時也能直接操作。

```sh
npm install --no-save iztro@2.6.5 lunar-javascript@1.7.9 astronomy-engine@2.1.19 esbuild@0.28.2
npx esbuild entry.mjs --bundle --minify --legal-comments=eof --outfile=/tmp/metaphysics-bundle.js
node build.mjs /tmp/metaphysics-bundle.js ../metaphysics-ziwei-offline.html
node ziwei-reading/verify.mjs
```
