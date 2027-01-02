// 道具表（資料表 2）：顯示名與說明；背包只存 itemId -> 數量。
(function (root) {
  const ITEMS = {
    zeny: { id: 'zeny', name: '金幣', kind: 'currency' },
    fluff_ball: { id: 'fluff_ball', name: '絨毛球', kind: 'material' },
    card_fluff_rabbit: { id: 'card_fluff_rabbit', name: '絨團兔卡', kind: 'card' },
    shell_shard: { id: 'shell_shard', name: '硬殼碎片', kind: 'material' },
    card_spike_beetle: { id: 'card_spike_beetle', name: '刺殼蟲卡', kind: 'card' },
    potion_red: { id: 'potion_red', name: '新手藥水', kind: 'consumable' }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.items = ITEMS;
  if (typeof module !== 'undefined' && module.exports) module.exports = ITEMS;
})(typeof window !== 'undefined' ? window : globalThis);
