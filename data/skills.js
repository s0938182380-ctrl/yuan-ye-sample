// 技能表（資料表 2 姊妹表，沿 G0）：射程/最小距離/冷卻/消耗/傷害公式全在此，reducer 只查表。
// tick = 50ms（客戶端以 floor(now/50) 傳入），cooldownTicks 2 ≈ 100ms（客戶端另有 380ms 射擊間隔手感鎖）。
(function (root) {
  const SKILLS = {
    wind_shot: {
      id: 'wind_shot', jobId: 'wind_archer', name: '疾風射擊',
      range: 5, minRange: 0, cooldownTicks: 2, // P1-2：minRange 1→0（比照 RO 弓手無最小射程）——原值使玩家最自然的貼身站位（<1 格）箭矢視覺命中卻全被 TOO_CLOSE 拒絕、感知為「無法攻擊」；reducer 的 TOO_CLOSE 機制保留給未來技能用
      // P1-4.7 規則變更（聖元 2027-01-02 22:43 裁決）：普攻改 RO 式——射箭不扣 SP、只耗箭矢。
      // mp 欄位保留給未來技能（屆時填正值即恢復 SP 消耗/判定），普攻恆 0。
      cost: { arrows: 1, mp: 0 },
      // P1-4.6 蓄力三階：chargeTier 由客戶端依按住秒數帶入（0=點放/1=蓄力/2=滿蓄），
      // 倍率套在「扣防後」傷害上（防禦不吃蓄力紅利，階梯差距完整可見）；三階耗用相同（0 SP／1 箭）。
      chargeTiers: [
        { minSeconds: 0, multiplier: 1.0 },
        { minSeconds: 0.25, multiplier: 1.6 },
        { minSeconds: 0.8, multiplier: 2.5 }
      ],
      critRate_bp: 1500, critMultiplier: 1.5,
      damage: { base: 12, attackStat: 'agility', attackMultiplier: 0.2, variance: 6 }
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.skills = SKILLS;
  if (typeof module !== 'undefined' && module.exports) module.exports = SKILLS;
})(typeof window !== 'undefined' ? window : globalThis);
