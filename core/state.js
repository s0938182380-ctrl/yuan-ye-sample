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
    TABLES = root.YY_TABLES;
  }

  function createGameState({ seed = 1, name = '風射手', gender = 'F' } = {}) {
    const job = TABLES.jobs.wind_archer;
    const spawn = TABLES.maps.plaza.spawn;
    const monsters = {};
    for (const [mid, def] of Object.entries(TABLES.monsters)) {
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
        id: 'p1', name, gender, jobId: 'wind_archer',
        pos: { scene: 'plaza', gx: spawn.gx, gy: spawn.gy },
        stats: { ...job.baseStats },
        hp: job.startingHp, maxHp: job.startingHp,
        sp: job.startingMp, maxSp: job.startingMp,
        arrows: job.startingArrows,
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
