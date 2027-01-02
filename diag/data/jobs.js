// 職業表（資料表 1）：P1 先行只收風射手（創角先行職業）；轉職系統不在本包。
(function (root) {
  const JOBS = {
    wind_archer: {
      id: 'wind_archer', name: '風射手',
      baseStats: { strength: 3, agility: 10, vitality: 5, intelligence: 4, dexterity: 12, luck: 4 },
      startingHp: 100, startingMp: 60, startingArrows: 200
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.jobs = JOBS;
  if (typeof module !== 'undefined' && module.exports) module.exports = JOBS;
})(typeof window !== 'undefined' ? window : globalThis);
