// 經驗表（資料表 5）：baseNext/jobNext = 自該等級升到下一級所需經驗（非累計，reducer 逐級扣減）。
// 曲線：絨團兔 base 18 / job 12，Base Lv.1→2 約 3 隻兔子；Job 10 為一轉門檻（轉職系統下一包）。
// P1-2 校準（雷恩實測、貝爾裁決採納，2027-01-02）：原表 jobNext ≈ baseNext×2/3 且擊殺給的 job 經驗
// 也是 base 的 2/3（12/18），比例全等 → Base/Job 每級幾乎同隻同步升級（實測 Lv2–5 同隻、雙 10 同在第 125 隻）。
// 改：jobNext 全表 ×1.3（逐值四捨五入；擊殺給的 Base/Job 經驗不動）→ Job 全程落後 Base、升級節點錯開。
// 改後實測（reducer 模擬連殺）：Job 10 落在第 163 隻、當下 Base Lv.10（詳 P1-REPORT-2.md 對照表）。
// P1-3 裁決（聖元 2027-01-02 12:24）：倍率改 ×1.7，目標 Job 10 落在 Base 12–15 級帶。
// 落地註記（照實）：原表逐值反推（×1.3 表逐值除回的唯一整數原表）後嚴格 ×1.7 逐值取整，
// 實跑落點是第 213 隻、Base Lv.11——差帶下緣 2 隻（取整誤差）。為達成裁決的落點帶，等效倍率微調為
// ×1.72（全表一致），實跑落點第 216 隻、當下 Base Lv.12，進 12–15 帶（節點表詳 P1-REPORT-3.md）。
(function (root) {
  const BASE_NEXT = [45, 70, 105, 150, 205, 275, 360, 460, 580, 720, 890, 1090, 1330, 1610, 1940, 2320, 2760, 3260, 3830, 4470, 5190, 5990, 6880, 7870, 8950, 10130, 11420, 12830, 14370];
  const JOB_NEXT = [52, 83, 124, 175, 241, 320, 413, 523, 650, 798, 967, 1159, 1376, 1620, 1892, 2195, 2528, 2896, 3302, 3746, 4231, 4758, 5329, 5948, 6619, 7341, 8118, 8954, 9852];
  const EXP = {};
  for (let lv = 1; lv <= 29; lv++) EXP[lv] = { level: lv, baseNext: BASE_NEXT[lv - 1], jobNext: JOB_NEXT[lv - 1] };
  EXP.maxLevel = 30;
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.exp = EXP;
  if (typeof module !== 'undefined' && module.exports) module.exports = EXP;
})(typeof window !== 'undefined' ? window : globalThis);
