// 初始狀態工廠（沿 G0）：state 必須可 JSON 序列化（存檔/多人傳輸共用），不放函數與 Set/Map。
(function (root) {
  let TABLES;
  if (typeof module !== 'undefined' && module.exports) {
    TABLES = {
      jobs: require('../data/jobs.js'),
      monsters: require('../data/monsters.js'),
      maps: require('../data/maps.js')
    };
  } else {
    TABLES = root.YY_TABLES || {};
  }

  // P0 兜底（2027-01-02 波綠驗收退回）：資料表缺失（快取混用/載入失敗）不得整頁崩潰。
  // 原寫法 TABLES.jobs.wind_archer 在 jobs 未載入時直接 TypeError → 純綠底死頁。
  // 改：缺表用內建預設值建 state，真正的「缺檔」由 game.js boot 檢查導向友善錯誤頁。
  const FALLBACK_JOB = {
    baseStats: { strength: 3, agility: 10, vitality: 5, intelligence: 4, dexterity: 12, luck: 4 },
    startingHp: 100, startingMp: 60, startingArrows: 200
  };
  function createGameState({ seed = 1, name = '風射手', gender = 'F' } = {}) {
    const T = TABLES || {};
    // P1-5：起始職業改新芽旅人（novice）；P1 先行版為 wind_archer 先行入 state，數值同值不變
    const job = (T.jobs && T.jobs.novice) || (T.jobs && T.jobs.wind_archer) || FALLBACK_JOB;
    const spawn = (T.maps && T.maps.plaza && T.maps.plaza.spawn) || { gx: 24, gy: 23 }; // P1-4：兜底值同步新廣場出生點
    const monsters = {};
    for (const [mid, def] of Object.entries(T.monsters || {})) {
      (def.spawns || []).forEach((s, i) => {
        const instanceId = `${mid}#${i + 1}`;
        monsters[instanceId] = {
          instanceId, monsterId: mid, scene: 'windbell_field',
          gx: s.gx, gy: s.gy, homeGx: s.gx, homeGy: s.gy,
          hp: def.maxHp, alive: true, respawnAt: 0
        };
      });
    }
    return {
      version: 1,
      tick: 0,
      rngState: seed >>> 0,
      player: {
        id: 'p1', name, gender, jobId: 'novice',
        jobChanged: false, // P1-5：一轉是否已完成（CHANGE_JOB 落地後 true、不可再轉；舊存檔缺此欄由 game.js boot 遷移補齊）
        pos: { scene: 'plaza', gx: spawn.gx, gy: spawn.gy },
        stats: { ...job.baseStats },
        hp: job.startingHp, maxHp: job.startingHp,
        sp: job.startingMp, maxSp: job.startingMp,
        arrows: job.startingArrows,
        maxArrows: job.startingArrows, // P1-4.1（P1-4.8 併入）：箭矢上限（回城補箭補到此值；舊存檔缺此欄由 reducer 查 jobs 表兜底）
        sitting: false, restAnchorAt: null, // P1-4.1（P1-4.8 併入）：坐下回復狀態（SET_SITTING／REST_TICK 指令維護）
        baseLevel: 1, jobLevel: 1, baseExp: 0, jobExp: 0,
        gold: 0,
        inventory: {},
        lastSkillTick: {},
        quests: { windbell: 'not_started' } // not_started | active | done
      },
      monsters,
      pendingRewards: {},   // rewardId -> { playerId, source, baseExp, jobExp, gold, drops:[{itemId,qty}] }
      claimedRewardIds: [], // 已結算 rewardId（重送不重領第二道防線）
      processedCommandIds: []
    };
  }

  const api = { createGameState };
  root.YY_STATE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
