// 職業表（資料表 1）：P1 先行只收風射手（創角先行職業）；轉職系統不在本包。
(function (root) {
  const JOBS = {
    wind_archer: {
      id: 'wind_archer', name: '風射手',
      baseStats: { strength: 3, agility: 10, vitality: 5, intelligence: 4, dexterity: 12, luck: 4 },
      startingHp: 100, startingMp: 60, startingArrows: 200,
      // P1-4.1 坐下回復（P1-4.8 併入；reducer REST_TICK 查表）：RO 原版自然 SP 回復量
      // ＝ 1 + ⌊INT/6⌋ + ⌊MaxSP/100⌋、站立 8 秒一跳／坐下 4 秒一跳（坐下速率加倍）。
      // 本作 MaxSP 基數小（60），RO 公式量僅 1、坐下回滿要 4 分鐘——故採派工口徑：
      // 坐下 3 秒一跳、每跳量取 max(RO 公式量, ⌈MaxSP × restSpPct⌉)，滿條約 60 秒。
      restTickMs: 3000, restSpPct: 0.05
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.jobs = JOBS;
  if (typeof module !== 'undefined' && module.exports) module.exports = JOBS;
})(typeof window !== 'undefined' ? window : globalThis);
