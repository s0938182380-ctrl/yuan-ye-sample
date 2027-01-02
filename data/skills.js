// 技能表（資料表 2 姊妹表，沿 G0）：射程/最小距離/冷卻/消耗/傷害公式全在此，reducer 只查表。
// tick = 50ms（客戶端以 floor(now/50) 傳入），cooldownTicks 2 ≈ 100ms（客戶端另有 380ms 射擊間隔手感鎖）。
// P1-5 轉職包（2027-01-02）：每職業一條「普攻」條目（jobId 綁定，reducer ATTACK 以
// JOB_MISMATCH 拒絕跨職業普攻）。數值口徑（聖元定案）：冷卻 ms＝cooldownTicks×50；
// dmgMul 套在「扣防後」傷害（與蓄力倍率同層、風射手 dmgMul 恆 1 不疊加）；
// 普攻一律不扣 SP（22:43 裁決）、只有弓系耗箭（cost.arrows）。
// 傷害帶（對絨團兔・防 0；六圍沿創角值——轉職不改六圍，配點 P1-6 才開放）：
//   新芽射擊 14–19（同改前 wind_shot）／疾風射擊 14–19＋蓄力三階／鋒衛斬擊 18–24（450ms）
//   星塵法彈 18–23（700ms）／影襲 11–14（300ms，快攻低傷、DPS 與鋒衛接近）
//   聖杖擊 14–18（550ms）／短棍敲擊 14–19（500ms，另有金幣 ×1.2 在 jobs 表）
(function (root) {
  const SKILLS = {
    // 新芽旅人普攻：數值與 wind_shot 完全相同（P1 迄今練功迴圈不變），差別只有「無蓄力」
    // ——蓄力三階為風射手專屬，本條目無 chargeTiers，reducer 一律階 0 結算。
    sprout_shot: {
      id: 'sprout_shot', jobId: 'novice', name: '新芽射擊',
      range: 5, minRange: 0, cooldownTicks: 2,
      // P1-4.9（P1-5 併入）：rangePx 與 wind_shot 同路徑同值——新芽箭與疾風箭共用視圖飛行
      // （同箭迴圈、同存活距離），reducer 像素度量驗證讀本條目自己的欄位。說明見 wind_shot。
      rangePx: 430,
      cost: { arrows: 1, mp: 0 },
      critRate_bp: 1500, critMultiplier: 1.5,
      damage: { base: 12, attackStat: 'agility', attackMultiplier: 0.2, variance: 6 }
    },
    wind_shot: {
      id: 'wind_shot', jobId: 'wind_archer', name: '疾風射擊',
      range: 5, minRange: 0, cooldownTicks: 2, // P1-2：minRange 1→0（比照 RO 弓手無最小射程）——原值使玩家最自然的貼身站位（<1 格）箭矢視覺命中卻全被 TOO_CLOSE 拒絕、感知為「無法攻擊」；reducer 的 TOO_CLOSE 機制保留給未來技能用
      // P1-4.9：rangePx＝箭的實際飛行距離上限（px，視圖層箭矢存活距離與 reducer 驗證共用本欄、單一來源）。
      // range（格）只供「無視圖回報欄位」的 legacy 指令（單元測試/直接呼叫）判定；實機 ATTACK 一律
      // 攜帶 playerPos＋shotDistPx 走像素度量驗證——舊制以切比雪夫格距 5 格判射程，在等距投影下
      // 只等於螢幕北/南向 160px、東/西向約 283px，視圖箭 430px 內的合法命中大量被 OUT_OF_RANGE
      // 誤拒（實測 49 發視圖命中 24 發被拒），即聖元回報的「打中沒有反應」。詳 P1-REPORT-4.9。
      rangePx: 430,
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
    },
    // 鋒衛：劍・近戰（range 1.3 格、冷卻 450ms＝9 ticks、dmgMul 1.15、不耗箭）
    sword_slash: {
      id: 'sword_slash', jobId: 'swordsman', name: '鋒衛斬擊',
      range: 1.3, minRange: 0, cooldownTicks: 9,
      cost: { arrows: 0, mp: 0 }, dmgMul: 1.15,
      critRate_bp: 1000, critMultiplier: 1.5,
      damage: { base: 13, attackStat: 'strength', attackMultiplier: 1.0, variance: 6 }
    },
    // 星術師：法彈・遠程（range 5、冷卻 700ms＝14 ticks、dmgMul 1.05、不耗箭不耗 SP
    // ——比照 RO 法師杖擊的「普通攻擊」定位，SP 留給 P1-7 技能）
    star_bolt: {
      id: 'star_bolt', jobId: 'magician', name: '星塵法彈',
      range: 5, minRange: 0, cooldownTicks: 14,
      // P1-4.9（P1-5 併入）：法彈的 rangePx——法彈與箭共用視圖投射物迴圈、現行存活距離同為 430px，
      // 但驗證與視圖死亡距離一律讀「本條目」的欄位（單一來源在法彈自己身上），不讀 wind_shot 的值：
      // 日後法彈要改飛行距離只改本欄、視圖與 reducer 同步，不會被弓箭值誤殺或放行超距。
      rangePx: 430,
      cost: { arrows: 0, mp: 0 }, dmgMul: 1.05,
      critRate_bp: 1000, critMultiplier: 1.5,
      damage: { base: 13, attackStat: 'intelligence', attackMultiplier: 1.0, variance: 6 }
    },
    // 影行者：匕首・近戰（range 1.2、冷卻 300ms＝6 ticks、dmgMul 0.8——快攻低傷）
    dagger_stab: {
      id: 'dagger_stab', jobId: 'thief', name: '影襲',
      range: 1.2, minRange: 0, cooldownTicks: 6,
      cost: { arrows: 0, mp: 0 }, dmgMul: 0.8,
      critRate_bp: 2000, critMultiplier: 1.5,
      damage: { base: 9, attackStat: 'agility', attackMultiplier: 0.5, variance: 4 }
    },
    // 祝癒師：權杖・近戰（range 1.3、冷卻 550ms＝11 ticks、dmgMul 0.9）
    mace_smash: {
      id: 'mace_smash', jobId: 'acolyte', name: '聖杖擊',
      range: 1.3, minRange: 0, cooldownTicks: 11,
      cost: { arrows: 0, mp: 0 }, dmgMul: 0.9,
      critRate_bp: 1000, critMultiplier: 1.5,
      damage: { base: 12, attackStat: 'strength', attackMultiplier: 1.0, variance: 6 }
    },
    // 行商：短棍・近戰（range 1.3、冷卻 500ms＝10 ticks、dmgMul 0.95；被動金幣 ×1.2 在 jobs 表 goldMul）
    club_bash: {
      id: 'club_bash', jobId: 'merchant', name: '短棍敲擊',
      range: 1.3, minRange: 0, cooldownTicks: 10,
      cost: { arrows: 0, mp: 0 }, dmgMul: 0.95,
      critRate_bp: 1000, critMultiplier: 1.5,
      damage: { base: 12, attackStat: 'strength', attackMultiplier: 1.0, variance: 6 }
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.skills = SKILLS;
  if (typeof module !== 'undefined' && module.exports) module.exports = SKILLS;
})(typeof window !== 'undefined' ? window : globalThis);
