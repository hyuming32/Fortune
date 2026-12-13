# 西洋占星解讀

本命頁面先呈現上升守護星、日月與天頂、最具影響力的格局和相位，再展開守護鏈、關鍵舞台及十星分項。行運表格以行運天體所在的本命宮位決定事件場景，再依本命目標、五種主要相位和入出相階段改變內文。

| 檔案 | 內容 |
| --- | --- |
| `signs.mjs` | 十二星座的行動氣質、思維慣性、優點、盲點與傳統守護星 |
| `placements.mjs` | 十星逐一對應十二宮的 120 則文案，宮位一律從第 1 宮開始 |
| `sect.mjs` | 七曜日夜偏性及得時、失時修正，水星依相對太陽的位置歸隊 |
| `aspect-data.mjs` | 45 組不分先後的行星配對，以及本命相位與角點反應 |
| `aspects.mjs` | 主要相位解讀，調停三角、T 三角與大三角的偵測 |
| `transits.mjs` | 十星各自的十二宮事件、應對機會、雷區與入出相文案 |
| `reading.mjs` | 排列本命深度解讀與出生時間敏感度 |
| `verify.mjs` | 示例命盤、資料完整性、相位幾何、行運表格和階段驗收 |

本命主相位和角點接近度採 5°。格局的每一條邊都須各自符合本命容許度。日夜盤以出生地的幾何地平線判斷。出生時間敏感度由實際前後各重排 5 分鐘得出，顯示抽樣時刻出現的跨宮、上升和天頂星座改變，以及日夜盤改變。行運容許度在畫面選擇 2–3°，入出相依行運天體速度與距精確相位的方向判定。

西洋本命盤下方的星線圖預設顯示本命太陽星座，可切換瀏覽十二星座。`zodiac-art/01.webp` 至 `12.webp` 按牡羊座到雙魚座排序，建置時嵌入離線 HTML。

## 重建與驗收

在 `offline-metaphysics` 目錄執行。安裝依賴只用於開發與重建，產出的 HTML 以單一檔案離線執行。

```sh
npm install --no-save --no-package-lock iztro@2.6.5 lunar-javascript@1.7.9 astronomy-engine@2.1.19 esbuild@0.28.2
npx esbuild entry.mjs --bundle --legal-comments=inline --outfile=/tmp/metaphysics-western-bundle.js
node build.mjs /tmp/metaphysics-western-bundle.js ../metaphysics-western-offline.html western-reading/THIRD-PARTY-NOTICES.txt
npx esbuild western-reading/verify.mjs --bundle --platform=node --outfile=/tmp/metaphysics-western-verify.cjs
node /tmp/metaphysics-western-verify.cjs
```
