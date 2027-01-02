// 職業表（資料表 1）：
// P1 先行版只收風射手為創角先行職業（jobId 'wind_archer' 直接入 state）。
// P1-5 轉職包（2027-01-02）：初心者正名「新芽旅人」（id 'novice'）為創角起始職業，
// Job Lv.10 後經轉職官・賽門 CHANGE_JOB 轉入六個一轉（firstJob: true）：
// 鋒衛／星術師／風射手／影行者／祝癒師／行商。轉職不改六圍/HP/SP（配點系統 P1-6 才做），
// 只換 jobId 與普攻型態（attack 欄位：skillId 對應 data/skills.js、type 攻擊型態、
// btnLabel 攻擊鈕字、resource 主要消耗資源——reducer 結算數值以 skills 表為準，本欄為
// 客戶端呈現/分流依據）。行商另有 goldMul（擊殺金幣倍率，reducer 掉落結算讀取）。
// restTickMs/restSpPct：P1-4.1 坐下回復查表欄位（RO 原版自然 SP 回復量
// ＝ 1 + ⌊INT/6⌋ + ⌊MaxSP/100⌋、站立 8 秒一跳／坐下 4 秒一跳；本作 MaxSP 基數小（60），
// RO 公式量僅 1、坐下回滿要 4 分鐘——故採派工口徑：坐下 3 秒一跳、每跳量取
// max(RO 公式量, ⌈MaxSP × restSpPct⌉)，滿條約 60 秒），全職業同值（reducer 另有預設兜底）。
(function (root) {
  const REST = { restTickMs: 3000, restSpPct: 0.05 };
  const BASE = { startingHp: 100, startingMp: 60, startingArrows: 200 };
  const JOBS = {
    novice: {
      id: 'novice', name: '新芽旅人', firstJob: false,
      desc: '剛踏上旅途的新芽，拿著練習弓，什麼都還來得及。',
      baseStats: { strength: 3, agility: 10, vitality: 5, intelligence: 4, dexterity: 12, luck: 4 },
      ...BASE, ...REST,
      // 新芽旅人沿用弓（P1 迄今的練功迴圈即練習弓）；無蓄力——蓄力三階為風射手專屬（skills 表 sprout_shot 無 chargeTiers）
      attack: { skillId: 'sprout_shot', type: 'ranged', btnLabel: '射', resource: 'arrows' }
    },
    swordsman: {
      id: 'swordsman', name: '鋒衛', firstJob: true,
      desc: '站在最前線的劍士，攻守沉穩，一劍一劍踏實地開路。',
      baseStats: { strength: 10, agility: 6, vitality: 9, intelligence: 3, dexterity: 7, luck: 4 },
      ...BASE, ...REST,
      attack: { skillId: 'sword_slash', type: 'melee', btnLabel: '劍', resource: 'none' }
    },
    magician: {
      id: 'magician', name: '星術師', firstJob: true,
      desc: '引星塵為彈的術師，隔著距離把敵人化作光屑。',
      baseStats: { strength: 3, agility: 5, vitality: 4, intelligence: 11, dexterity: 6, luck: 5 },
      ...BASE, ...REST,
      attack: { skillId: 'star_bolt', type: 'ranged', btnLabel: '法', resource: 'none' }
    },
    wind_archer: {
      id: 'wind_archer', name: '風射手', firstJob: true,
      desc: '聽風辨位的射手，蓄力一箭，千里取敵——蓄力三階是他的招牌。',
      baseStats: { strength: 3, agility: 10, vitality: 5, intelligence: 4, dexterity: 12, luck: 4 },
      ...BASE, ...REST,
      attack: { skillId: 'wind_shot', type: 'ranged', btnLabel: '射', resource: 'arrows' }
    },
    thief: {
      id: 'thief', name: '影行者', firstJob: true,
      desc: '來去如影的匕首手，單下不重，快到只剩殘影。',
      baseStats: { strength: 6, agility: 11, vitality: 5, intelligence: 3, dexterity: 9, luck: 6 },
      ...BASE, ...REST,
      attack: { skillId: 'dagger_stab', type: 'melee', btnLabel: '匕', resource: 'none' }
    },
    acolyte: {
      id: 'acolyte', name: '祝癒師', firstJob: true,
      desc: '一手權杖一手祝福，平時溫和，敲起人來也不手軟。',
      baseStats: { strength: 7, agility: 5, vitality: 7, intelligence: 8, dexterity: 5, luck: 5 },
      ...BASE, ...REST,
      attack: { skillId: 'mace_smash', type: 'melee', btnLabel: '杖', resource: 'none' }
    },
    merchant: {
      id: 'merchant', name: '行商', firstJob: true,
      desc: '揹著貨走天下的行商，棍法平實，但撿錢的手腳特別快。（金幣掉落 ×1.2）',
      baseStats: { strength: 8, agility: 6, vitality: 8, intelligence: 5, dexterity: 7, luck: 8 },
      ...BASE, ...REST,
      goldMul: 1.2, // 擊殺金幣倍率（reducer 掉落結算讀欄位；其餘職業無此欄＝×1）
      attack: { skillId: 'club_bash', type: 'melee', btnLabel: '棍', resource: 'none' }
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.jobs = JOBS;
  if (typeof module !== 'undefined' && module.exports) module.exports = JOBS;
})(typeof window !== 'undefined' ? window : globalThis);
