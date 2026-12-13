// Traditional sect affinity. Mercury joins the diurnal team when it precedes the Sun.
const affinity = ["day","night",null,"night","night","day","day"];
const sectEffects = [
  ["你較敢把自己的主張放到檯面上，靠公開承擔目標來確立方向。","你較容易先確定自己和親近的人都能承受，再把個人目標帶到公開場合。"],
  ["你靠熟悉的節奏與彼此照料恢復得較快，也比較願意讓人知道你需要什麼。","情緒需求容易讓位給白天的責任，等到安全的空檔才感受到自己累了。"],
  ["你較容易在當下把線索整理成可說清楚的論點，談判時能切到真正的問題。","需要多一點時間反覆確認措辭或細節，尤其容易在人際壓力下把話留到事後才說。"],
  ["關係裡的善意和美感較容易換成實際支持，你常能讓雙方都感覺有所得。","維持和氣需要更主動地談需求與代價，否則你容易把大部分的協調工作默默做完。"],
  ["遇到衝突時，行動力較容易變成保護、決斷和清楚的界線。","急迫感較容易蓋過耐性，若在火氣最高時拍板，事後補救分工比原先多花力氣。"],
  ["你較容易把學習、人脈與伸展空間累積成實際機會，敢試也較有條件消化結果。","機會一多可能比資源長得快，先用小規模承諾驗證，機會比較容易留下成果。"],
  ["早期的壓力較能轉成自律、抗壓性和可靠的長期聲譽。你反覆把責任做到位，久了便有資格定標準和取得專業權威。","壓力較容易內化成自我懷疑、延遲或過度防守。把責任分段並約定清楚的標準，有助於讓累積建立在可持續的負荷上。"],
];

export function sectReading(chart, point) {
  if (point.i >= affinity.length) return null;
  const sun = chart.points[0];
  const day = chart.dayChart ?? sun.house >= 7;
  const ahead = ((point.lon - sun.lon + 540) % 360) - 180;
  const team = affinity[point.i] ?? (ahead < 0 ? "day" : "night");
  const aligned = team === (day ? "day" : "night");
  const condition = day ? "日盤" : "夜盤";
  return {aligned, evidence:`${condition}${point.name}${aligned ? "得時" : "失時"}`,
    body:sectEffects[point.i][aligned ? 0 : 1]};
}
