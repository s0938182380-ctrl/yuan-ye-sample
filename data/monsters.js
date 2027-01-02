// 怪物表（資料表 3）：所有數值在此，邏輯層只引用、不硬寫。
// 欄位照雪兒五表格式（P1 先行版）：id/name/level/maxHp/defense/baseExp/jobExp/respawnMs/ai/spawns。
// sprite 為紋理鍵；tint/scaleW 為視圖層呈現（缺省＝無染色、寬 88）。
// P1-4.7 戰鬥行為欄位：atk{base,variance}＝怪物打玩家的傷害公式（reducer MONSTER_ATTACK 查表
// 結算：base + floor(roll×variance) − 玩家防禦；玩家尚無防具系統、防禦恆 0）；
// atkRange＝攻擊距離（切比雪夫格）、atkCooldownMs＝攻擊間隔、aggroRange＝主動索敵半徑
// （ai 'passive' 不主動索敵、被擊才反擊）、chaseSpeed＝追擊速度（格/秒）、
// leashRange＝脫戰半徑（玩家離出生點超過此距離 → 放棄追擊回游走）。
// P1-4：風鈴原野擴大為 56×42 並練功分層——近城區（西半）絨團兔、深處（東半）刺殼蟲。
// 刺殼蟲為 B7 定案怪，P1-4 首次入表：數值比照兔子比例定——Lv.3、HP 2 倍（120）、
// defense 3（硬殼，弓手每箭實傷約 11–17、約 8–10 箭）、經驗約 1.75 倍（32/21）、重生 7 秒。
// 刺殼蟲專屬圖已於 P1-4.7 入庫（assets/spikebug.webp，AI 生成＋去背，與兔同管線），
// 取代 P1-4 的 bunny 紋理＋橄欖灰染色代用；染色欄位移除、baseTint 回歸 null。
(function (root) {
  const MONSTERS = {
    fluff_rabbit: {
      id: 'fluff_rabbit', name: '絨團兔', level: 1,
      maxHp: 60, defense: 0,
      baseExp: 18, jobExp: 12,
      respawnMs: 5000, ai: 'passive', sprite: 'bunny', bodyY: 40,
      // 被動型（比照 RO 波利系）：不索敵，被擊後反擊；每擊 4–7（atk 4 + roll 0–3）
      atk: { base: 4, variance: 4 }, atkRange: 1.1, atkCooldownMs: 1100,
      aggroRange: 0, chaseSpeed: 3.0, leashRange: 8,
      // 風鈴原野近城區出生點（格子座標）；同屏常駐 8 隻
      spawns: [
        { gx: 10, gy: 14 }, { gx: 14, gy: 10 }, { gx: 18, gy: 16 }, { gx: 22, gy: 12 },
        { gx: 12, gy: 20 }, { gx: 20, gy: 22 }, { gx: 16, gy: 26 }, { gx: 24, gy: 18 }
      ]
    },
    spike_beetle: {
      id: 'spike_beetle', name: '刺殼蟲', level: 3,
      maxHp: 120, defense: 3,
      baseExp: 32, jobExp: 21,
      respawnMs: 7000, ai: 'aggressive', sprite: 'spikebug', scaleW: 104, bodyY: 40,
      // 主動型：進 3.5 格索敵追擊，貼身每 1.2 秒一擊 8–13（atk 8 + roll 0–5）
      atk: { base: 8, variance: 6 }, atkRange: 1.1, atkCooldownMs: 1200,
      aggroRange: 3.5, chaseSpeed: 3.4, leashRange: 8,
      // 風鈴原野深處出生點（東半）；常駐 7 隻
      spawns: [
        { gx: 38, gy: 12 }, { gx: 44, gy: 20 }, { gx: 40, gy: 30 }, { gx: 48, gy: 26 },
        { gx: 35, gy: 34 }, { gx: 50, gy: 14 }, { gx: 45, gy: 36 }
      ]
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.monsters = MONSTERS;
  if (typeof module !== 'undefined' && module.exports) module.exports = MONSTERS;
})(typeof window !== 'undefined' ? window : globalThis);
