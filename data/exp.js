// 經驗表（資料表 5）：baseNext/jobNext = 自該等級升到下一級所需經驗（非累計，reducer 逐級扣減）。
// 曲線：絨團兔 base 18 / job 12，Lv.1→2 約 3 隻兔子；Job 10 為一轉門檻（轉職系統下一包）。
(function (root) {
  const BASE_NEXT = [45, 70, 105, 150, 205, 275, 360, 460, 580, 720, 890, 1090, 1330, 1610, 1940, 2320, 2760, 3260, 3830, 4470, 5190, 5990, 6880, 7870, 8950, 10130, 11420, 12830, 14370];
  const JOB_NEXT = [30, 48, 72, 102, 140, 186, 240, 304, 378, 464, 562, 674, 800, 942, 1100, 1276, 1470, 1684, 1920, 2178, 2460, 2766, 3098, 3458, 3848, 4268, 4720, 5206, 5728];
  const EXP = {};
  for (let lv = 1; lv <= 29; lv++) EXP[lv] = { level: lv, baseNext: BASE_NEXT[lv - 1], jobNext: JOB_NEXT[lv - 1] };
  EXP.maxLevel = 30;
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.exp = EXP;
  if (typeof module !== 'undefined' && module.exports) module.exports = EXP;
})(typeof window !== 'undefined' ? window : globalThis);
