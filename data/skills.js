// 技能表（資料表 2 姊妹表，沿 G0）：射程/最小距離/冷卻/消耗/傷害公式全在此，reducer 只查表。
// tick = 50ms（客戶端以 floor(now/50) 傳入），cooldownTicks 2 ≈ 100ms（客戶端另有 380ms 射擊間隔手感鎖）。
(function (root) {
  const SKILLS = {
    wind_shot: {
      id: 'wind_shot', jobId: 'wind_archer', name: '疾風射擊',
      range: 5, minRange: 0, cooldownTicks: 2, // P1-2：minRange 1→0（比照 RO 弓手無最小射程）——原值使玩家最自然的貼身站位（<1 格）箭矢視覺命中卻全被 TOO_CLOSE 拒絕、感知為「無法攻擊」；reducer 的 TOO_CLOSE 機制保留給未來技能用
      cost: { arrows: 1, mp: 2 },
      critRate_bp: 1500, critMultiplier: 1.5,
      damage: { base: 12, attackStat: 'agility', attackMultiplier: 0.2, variance: 6 }
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.skills = SKILLS;
  if (typeof module !== 'undefined' && module.exports) module.exports = SKILLS;
})(typeof window !== 'undefined' ? window : globalThis);
