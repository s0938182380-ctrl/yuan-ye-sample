// 經驗表（資料表 5）：baseNext/jobNext = 自該等級升到下一級所需經驗（非累計，reducer 逐級扣減）。
// 曲線：絨團兔 base 18 / job 12，Base Lv.1→2 約 3 隻兔子；Job 10 為一轉門檻（轉職系統下一包）。
// P1-2 校準（雷恩實測、貝爾裁決採納，2027-01-02）：原表 jobNext ≈ baseNext×2/3 且擊殺給的 job 經驗
// 也是 base 的 2/3（12/18），比例全等 → Base/Job 每級幾乎同隻同步升級（實測 Lv2–5 同隻、雙 10 同在第 125 隻）。
// 改：jobNext 全表 ×1.3（逐值四捨五入；擊殺給的 Base/Job 經驗不動）→ Job 全程落後 Base、升級節點錯開。
// 改後實測（reducer 模擬連殺）：Job 10 落在第 163 隻、當下 Base Lv.10（詳 P1-REPORT-2.md 對照表）。
(function (root) {
  const BASE_NEXT = [45, 70, 105, 150, 205, 275, 360, 460, 580, 720, 890, 1090, 1330, 1610, 1940, 2320, 2760, 3260, 3830, 4470, 5190, 5990, 6880, 7870, 8950, 10130, 11420, 12830, 14370];
  const JOB_NEXT = [39, 62, 94, 133, 182, 242, 312, 395, 491, 603, 731, 876, 1040, 1225, 1430, 1659, 1911, 2189, 2496, 2831, 3198, 3596, 4027, 4495, 5002, 5548, 6136, 6768, 7446];
  const EXP = {};
  for (let lv = 1; lv <= 29; lv++) EXP[lv] = { level: lv, baseNext: BASE_NEXT[lv - 1], jobNext: JOB_NEXT[lv - 1] };
  EXP.maxLevel = 30;
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.exp = EXP;
  if (typeof module !== 'undefined' && module.exports) module.exports = EXP;
})(typeof window !== 'undefined' ? window : globalThis);
