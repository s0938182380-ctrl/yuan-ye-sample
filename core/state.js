// 初始狀態工廠（沿 G0）：state 必須可 JSON 序列化（存檔/多人傳輸共用），不放函數與 Set/Map。
(function (root) {
  let TABLES, nextRandom;
  if (typeof module !== 'undefined' && module.exports) {
    TABLES = {
      jobs: require('../data/jobs.js'),
      monsters: require('../data/monsters.js'),
      maps: require('../data/maps.js')
    };
    nextRandom = require('./rng.js').nextRandom;
  } else {
    TABLES = root.YY_TABLES || {};
    nextRandom = root.YY_RNG ? root.YY_RNG.nextRandom : null;
  }

  // P0 兜底（2027-01-02 波綠驗收退回）：資料表缺失（快取混用/載入失敗）不得整頁崩潰。
  // 原寫法 TABLES.jobs.wind_archer 在 jobs 未載入時直接 TypeError → 純綠底死頁。
  // 改：缺表用內建預設值建 state，真正的「缺檔」由 game.js boot 檢查導向友善錯誤頁。
  const FALLBACK_JOB = {
    baseStats: { strength: 3, agility: 10, vitality: 5, intelligence: 4, dexterity: 12, luck: 4 },
    startingHp: 100, startingMp: 60, startingArrows: 200
  };
  // P1-6：怪物實例展開——叢集制（monsters 表 clusters：中心＋半徑＋數量）以種子 RNG
  // 在半徑圓盤內取點（同 seed＋同表 → 同佈局，可重現）；舊 spawns 陣列格式仍相容。
  // 取點種子與玩家 rngState 分流（seed ⊕ 怪 id/叢集序雜湊），不擾動 reducer 擲骰序列。
  function expandMonsters(seed) {
    const T = TABLES || {};
    const field = (T.maps && T.maps.windbell_field) || { gx: [0.15, 319.85], gy: [0.15, 319.85], portal: { gx: 160, gy: 309 } };
    const lo = { gx: field.gx[0] + 0.6, gy: field.gy[0] + 0.6 }, hi = { gx: field.gx[1] - 0.6, gy: field.gy[1] - 0.6 };
    const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const monsters = {};
    for (const [mid, def] of Object.entries(T.monsters || {})) {
      let n = 0;
      const put = (gx, gy) => {
        const instanceId = `${mid}#${++n}`;
        monsters[instanceId] = {
          instanceId, monsterId: mid, scene: 'windbell_field',
          gx, gy, homeGx: gx, homeGy: gy,
          hp: def.maxHp, alive: true, respawnAt: 0
        };
      };
      if (Array.isArray(def.clusters) && nextRandom) {
        def.clusters.forEach((c, ci) => {
          let rngState = (seed ^ hash(mid + ':' + ci)) >>> 0;
          const draw = () => { const r = nextRandom(rngState); rngState = r.nextState; return r.value; };
          for (let i = 0; i < c.count; i++) {
            let gx = c.gx, gy = c.gy;
            for (let tries = 0; tries < 8; tries++) {
              const ang = draw() * Math.PI * 2, dist = Math.sqrt(draw()) * c.radius;
              gx = Math.round((c.gx + Math.cos(ang) * dist) * 100) / 100;
              gy = Math.round((c.gy + Math.sin(ang) * dist) * 100) / 100;
              gx = Math.min(hi.gx, Math.max(lo.gx, gx)); gy = Math.min(hi.gy, Math.max(lo.gy, gy));
              // 入場傳送點 4 格內不放怪（入場即被圍毆的佈局直接重取）
              if (Math.max(Math.abs(gx - field.portal.gx), Math.abs(gy - field.portal.gy)) > 4) break;
            }
            put(gx, gy);
          }
        });
      } else {
        (def.spawns || []).forEach(s => put(s.gx, s.gy));
      }
    }
    return monsters;
  }

  function createGameState({ seed = 1, name = '風射手', gender = 'F' } = {}) {
    const T = TABLES || {};
    // P1-5：起始職業改新芽旅人（novice）；P1 先行版為 wind_archer 先行入 state，數值同值不變
    const job = (T.jobs && T.jobs.novice) || (T.jobs && T.jobs.wind_archer) || FALLBACK_JOB;
    const spawn = (T.maps && T.maps.plaza && T.maps.plaza.spawn) || { gx: 100, gy: 180 }; // P1-6：兜底值同步新廣場出生點
    const monsters = expandMonsters(seed);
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

  const api = { createGameState, expandMonsters };
  root.YY_STATE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
