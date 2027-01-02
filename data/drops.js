// 掉落表（資料表 4）：機率一律 rate_bp 萬分比整數（10000 = 100%），避免浮點誤差（雪兒格式）。
// 卡片掉率依 B4 定案：一般怪 0.3% = 30 bp、同種 300 隻保底（保底計數為 P1 後續包，本包先上機率）。
// itemId 'zeny' 為金幣（入帳金幣欄），其餘入背包計數。
(function (root) {
  const DROPS = {
    fluff_rabbit: [
      { itemId: 'zeny', rate_bp: 10000, qtyMin: 5, qtyMax: 12 },
      { itemId: 'fluff_ball', rate_bp: 8000, qtyMin: 1, qtyMax: 1 },
      { itemId: 'card_fluff_rabbit', rate_bp: 30, qtyMin: 1, qtyMax: 1 }
    ],
    // P1-4 刺殼蟲掉落：金幣較兔子厚、硬殼碎片 60%、卡片照 B4 一般怪 0.3%
    spike_beetle: [
      { itemId: 'zeny', rate_bp: 10000, qtyMin: 12, qtyMax: 25 },
      { itemId: 'shell_shard', rate_bp: 6000, qtyMin: 1, qtyMax: 1 },
      { itemId: 'card_spike_beetle', rate_bp: 30, qtyMin: 1, qtyMax: 1 }
    ]
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.drops = DROPS;
  if (typeof module !== 'undefined' && module.exports) module.exports = DROPS;
})(typeof window !== 'undefined' ? window : globalThis);
