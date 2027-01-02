// 任務表：P1 先行只收新手引導「第一步，聽風鈴」（拾壹 #1187 定稿要點）。
// trigger = 觸發點格子座標＋半徑（格）；reward 經 pendingRewards 結算（重送不重領）。
(function (root) {
  const QUESTS = {
    windbell: {
      id: 'windbell', name: '第一步，聽風鈴',
      scene: 'plaza', giverNpc: '萊恩',
      // P1-6：風鈴柱隨擴圖移到新廣場東緣大道旁（126, 176）；與 maps.js landmarks.windbell 同值
      // （座標單一出處在 maps 表，本表為 reducer QUEST_TRIGGER 的讀取來源，兩處必須同步）
      trigger: { gx: 126, gy: 176, radius: 1.4 },
      reward: { baseExp: 10, jobExp: 10, items: [{ itemId: 'potion_red', qty: 3 }] },
      objectiveText: '走到廣場邊的風鈴柱旁（跟著地上的光圈走）',
      progressText: '前往風鈴柱 0/1'
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.quests = QUESTS;
  if (typeof module !== 'undefined' && module.exports) module.exports = QUESTS;
})(typeof window !== 'undefined' ? window : globalThis);
