// 怪物表（資料表 3）：所有數值在此，邏輯層只引用、不硬寫。
// 欄位照雪兒五表格式（P1 先行版）：id/name/level/maxHp/defense/baseExp/jobExp/respawnMs/ai/spawns。
(function (root) {
  const MONSTERS = {
    fluff_rabbit: {
      id: 'fluff_rabbit', name: '絨團兔', level: 1,
      maxHp: 60, defense: 0,
      baseExp: 18, jobExp: 12,
      respawnMs: 5000, ai: 'passive', sprite: 'bunny', bodyY: 40,
      // 風鈴原野出生點（格子座標）；同屏常駐 8 隻
      spawns: [
        { gx: 8, gy: 6 }, { gx: 12, gy: 5 }, { gx: 17, gy: 7 }, { gx: 21, gy: 5 },
        { gx: 9, gy: 13 }, { gx: 14, gy: 14 }, { gx: 19, gy: 13 }, { gx: 23, gy: 11 }
      ]
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.monsters = MONSTERS;
  if (typeof module !== 'undefined' && module.exports) module.exports = MONSTERS;
})(typeof window !== 'undefined' ? window : globalThis);
