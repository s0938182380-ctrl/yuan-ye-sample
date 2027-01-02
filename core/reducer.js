// reducer：全遊戲唯一的邏輯路徑（沿 G0「指令 → 邏輯 → 改 state」）。
// 純函數：不修改輸入 state；成功回傳新 state＋events，非法指令回傳 { rejected, state: 原 state }。
// 戰鬥/經驗/掉落/任務結算全走這裡，客戶端只呈現 events。所有數值查 data/*.js 資料表。
(function (root) {
  let TABLES, nextRandom;
  if (typeof module !== 'undefined' && module.exports) {
    TABLES = {
      skills: require('../data/skills.js'),
      monsters: require('../data/monsters.js'),
      drops: require('../data/drops.js'),
      exp: require('../data/exp.js'),
      quests: require('../data/quests.js'),
      maps: require('../data/maps.js'),
      jobs: require('../data/jobs.js')
    };
    nextRandom = require('./rng.js').nextRandom;
  } else {
    TABLES = root.YY_TABLES;
    nextRandom = root.YY_RNG.nextRandom;
  }

  const reject = (state, command, reason, detail = {}) => ({
    state,
    events: [],
    rejected: { commandId: command.commandId, type: command.type, reason, ...detail }
  });

  const chebyshev = (a, b) => Math.max(Math.abs(a.gx - b.gx), Math.abs(a.gy - b.gy));
  const inMap = (map, gx, gy) => gx >= map.gx[0] && gx <= map.gx[1] && gy >= map.gy[0] && gy <= map.gy[1];

  function roll(state) {
    const r = nextRandom(state.rngState);
    state.rngState = r.nextState;
    return r.value;
  }

  // P1-4.1（P1-4.8 併入）：箭矢上限——優先 state.maxArrows（新存檔）；舊存檔缺欄時查 jobs 表 startingArrows 兜底
  function arrowCap(state) {
    const p = state.player;
    if (Number.isFinite(p.maxArrows)) return p.maxArrows;
    const job = TABLES.jobs && TABLES.jobs[p.jobId];
    return job && job.startingArrows ? job.startingArrows : 200;
  }

  // ---- MOVE：更新玩家格子座標（場景內、範圍內才准） ----
  function handleMove(state, command) {
    const map = TABLES.maps[command.scene];
    if (!map) return reject(state, command, 'UNKNOWN_MAP');
    if (state.player.pos.scene !== command.scene) return reject(state, command, 'WRONG_SCENE');
    if (!inMap(map, command.gx, command.gy)) return reject(state, command, 'OUT_OF_BOUNDS');
    const next = structuredClone(state);
    next.player.pos = { scene: command.scene, gx: command.gx, gy: command.gy };
    next.tick = Math.max(next.tick, command.tick || 0);
    next.processedCommandIds.push(command.commandId);
    return { state: next, events: [] };
  }

  // ---- ENTER_MAP：換場景（傳送點） ----
  function handleEnterMap(state, command) {
    const map = TABLES.maps[command.scene];
    if (!map) return reject(state, command, 'UNKNOWN_MAP');
    const gx = command.gx !== undefined ? command.gx : map.spawn.gx;
    const gy = command.gy !== undefined ? command.gy : map.spawn.gy;
    if (!inMap(map, gx, gy)) return reject(state, command, 'OUT_OF_BOUNDS');
    const next = structuredClone(state);
    next.player.pos = { scene: command.scene, gx, gy };
    // P1-4.1（P1-4.8 併入）：換場景一律站起（坐下狀態不跨場景延續，錨點清除）
    next.player.sitting = false;
    next.player.restAnchorAt = null;
    const events = [{ type: 'MAP_CHANGED', commandId: command.commandId, scene: command.scene, gx, gy }];
    // P1-4.1 補給定案（橋接房）：回新章城（plaza）免費補箭至上限——P1 暫定機制，
    // 明示文字由客戶端照 ARROWS_REFILLED 事件顯示（「P1 暫定：回城免費補箭」）。
    if (command.scene === 'plaza') {
      const cap = arrowCap(next);
      const from = next.player.arrows;
      if (from < cap) {
        next.player.arrows = cap;
        events.push({ type: 'ARROWS_REFILLED', commandId: command.commandId, from, to: cap });
      }
    }
    next.tick = Math.max(next.tick, command.tick || 0);
    next.processedCommandIds.push(command.commandId);
    return { state: next, events };
  }

  // ---- SET_SITTING（P1-4.1，P1-4.8 併入）：坐下/站起（視圖層姿勢的邏輯面；坐下當下以指令 now 定回復錨點） ----
  function handleSetSitting(state, command) {
    const next = structuredClone(state);
    const p = next.player;
    if (command.sitting) {
      p.sitting = true;
      p.restAnchorAt = command.now || 0; // 每次坐下重新定錨（防舊錨點跨場景/重登入被一次結清）
    } else {
      p.sitting = false;
      p.restAnchorAt = null;
    }
    next.tick = Math.max(next.tick, command.tick || 0);
    next.processedCommandIds.push(command.commandId);
    return { state: next, events: [{ type: 'SITTING_CHANGED', commandId: command.commandId, sitting: p.sitting }] };
  }

  // ---- REST_TICK（P1-4.1，P1-4.8 併入）：坐下 SP 回復結算（客戶端坐下期間週期呼叫；now 由指令帶入保持確定性） ----
  // 間隔/比例查 jobs 表（restTickMs/restSpPct）；每跳量 = max(RO 公式量, ⌈MaxSP × restSpPct⌉)，
  // RO 公式量 = 1 + ⌊INT/6⌋ + ⌊MaxSP/100⌋（原版自然 SP 回復公式，坐下速率加倍的量面）。
  // 單次結算上限 20 跳（分頁切背景回來不一次跳滿，剩餘由後續呼叫逐步結清、錨點只前進已結算量）。
  // 定位（P1-4.8 前提）：SP 只供未來技能消耗，坐下回復＝技能回復手段；普攻不扣 SP（P1-4.7 裁決）。
  function handleRestTick(state, command) {
    if (!state.player.sitting) return reject(state, command, 'NOT_SITTING');
    const job = (TABLES.jobs && TABLES.jobs[state.player.jobId]) || {};
    const tickMs = job.restTickMs || 3000;
    const pct = job.restSpPct !== undefined ? job.restSpPct : 0.05;
    const now = command.now || 0;
    const anchor = state.player.restAnchorAt;
    const next = structuredClone(state);
    const p = next.player;
    if (anchor === null || anchor === undefined) { // 坐下卻無錨點（舊存檔）：只定錨、本次不回復
      p.restAnchorAt = now;
      next.processedCommandIds.push(command.commandId);
      return { state: next, events: [] };
    }
    const ticks = Math.min(20, Math.floor((now - anchor) / tickMs));
    if (ticks <= 0) {
      next.processedCommandIds.push(command.commandId);
      return { state: next, events: [] };
    }
    const roAmount = 1 + Math.floor((p.stats.intelligence || 0) / 6) + Math.floor(p.maxSp / 100);
    const perTick = Math.max(roAmount, Math.ceil(p.maxSp * pct));
    const before = p.sp;
    p.sp = Math.min(p.maxSp, p.sp + ticks * perTick);
    p.restAnchorAt = anchor + ticks * tickMs;
    next.tick = Math.max(next.tick, command.tick || 0);
    next.processedCommandIds.push(command.commandId);
    const gained = p.sp - before;
    return {
      state: next,
      events: gained > 0 ? [{ type: 'SP_REGEN', commandId: command.commandId, ticks, perTick, amount: gained, sp: p.sp }] : []
    };
  }

  // ---- ATTACK：射程/冷卻/資源判定 → 傷害（含爆擊擲骰）→ 擊殺產生 pendingReward ----
  // monsterPos：單機階段怪物游走位置由客戶端回報（P3 多人化時改伺服器權威，屆時拿掉此欄）。
  function handleAttack(state, command) {
    const skill = TABLES.skills[command.skillId];
    if (!skill) return reject(state, command, 'UNKNOWN_SKILL');
    const target = state.monsters[command.targetId];
    if (!target) return reject(state, command, 'UNKNOWN_TARGET');
    if (!target.alive) return reject(state, command, 'TARGET_DEAD');
    if (target.scene !== state.player.pos.scene) return reject(state, command, 'WRONG_SCENE');

    const targetPos = command.monsterPos && isFinite(command.monsterPos.gx) && isFinite(command.monsterPos.gy)
      ? command.monsterPos : target;
    const distance = chebyshev(state.player.pos, targetPos);
    if (distance > skill.range) return reject(state, command, 'OUT_OF_RANGE', { distance, range: skill.range });
    if (distance < skill.minRange) return reject(state, command, 'TOO_CLOSE', { distance, minRange: skill.minRange });

    const lastUsed = state.player.lastSkillTick[command.skillId];
    if (lastUsed !== undefined && command.tick - lastUsed < skill.cooldownTicks) {
      return reject(state, command, 'COOLDOWN_NOT_READY', { readyAtTick: lastUsed + skill.cooldownTicks, tick: command.tick });
    }
    // P1-4.7 規則變更（聖元裁決）：普攻 wind_shot 的 SP 成本經資料表定為 0——SP=0 也能射、
    // 只看箭數；判定式保留查表形式，未來技能填 mp>0 即自動恢復 SP 門檻（不需改邏輯）。
    if (state.player.arrows < skill.cost.arrows || state.player.sp < skill.cost.mp) {
      return reject(state, command, 'INSUFFICIENT_RESOURCE', {
        need: { ...skill.cost },
        have: { arrows: state.player.arrows, sp: state.player.sp }
      });
    }

    const next = structuredClone(state);
    const p = next.player;
    const t = next.monsters[command.targetId];
    const def = TABLES.monsters[t.monsterId];
    t.gx = targetPos.gx; t.gy = targetPos.gy; // 同步游走位置（單機信任客戶端，見檔頭註）
    p.arrows -= skill.cost.arrows;
    p.sp -= skill.cost.mp;
    p.lastSkillTick[command.skillId] = command.tick;

    const dmgRoll = roll(next);
    const statBonus = Math.floor(p.stats[skill.damage.attackStat] * skill.damage.attackMultiplier);
    let damage = Math.max(1, skill.damage.base + statBonus + Math.floor(dmgRoll * skill.damage.variance) - def.defense);
    // P1-4.6 蓄力三階：倍率查 skills 表 chargeTiers、套扣防後傷害；非法/缺值一律階 0（與改前等價）。
    // 不額外擲骰——同種子下階梯關係確定（tierN 傷害 = round(階0傷害 × 倍率)，爆擊再乘）。
    const tiers = skill.chargeTiers || [{ multiplier: 1 }];
    let chargeTier = (command.chargeTier === 1 || command.chargeTier === 2) ? command.chargeTier : 0;
    if (chargeTier >= tiers.length) chargeTier = tiers.length - 1;
    const chargeMult = tiers[chargeTier].multiplier || 1;
    if (chargeMult !== 1) damage = Math.max(1, Math.round(damage * chargeMult));
    const crit = roll(next) * 10000 < skill.critRate_bp;
    if (crit) damage = Math.round(damage * skill.critMultiplier);
    t.hp = Math.max(0, t.hp - damage);

    const events = [{
      type: 'ATTACK_HIT', commandId: command.commandId,
      targetId: t.instanceId, skillId: skill.id, damage, crit, chargeTier, targetHpAfter: t.hp
    }];

    if (t.hp === 0 && t.alive) {
      t.alive = false;
      t.respawnAt = (command.now || 0) + def.respawnMs;
      // 掉落擲骰：rate_bp 萬分比，逐項獨立判定（雙端同種子同結果）
      let gold = 0;
      const drops = [];
      for (const entry of TABLES.drops[t.monsterId] || []) {
        const r = roll(next);
        if (r * 10000 < entry.rate_bp) {
          const qty = entry.qtyMin + Math.floor(roll(next) * (entry.qtyMax - entry.qtyMin + 1));
          if (entry.itemId === 'zeny') gold += qty;
          else drops.push({ itemId: entry.itemId, qty });
        }
      }
      const rewardId = `reward-${t.instanceId}-${command.commandId}`;
      next.pendingRewards[rewardId] = {
        rewardId, playerId: p.id, source: `kill:${t.monsterId}`,
        baseExp: def.baseExp, jobExp: def.jobExp, gold, drops
      };
      events.push({ type: 'MONSTER_KILLED', commandId: command.commandId, targetId: t.instanceId, rewardId });
      events.push({ type: 'REWARD_PENDING', commandId: command.commandId, rewardId, gold, drops });
    }

    next.tick = Math.max(next.tick, command.tick || 0);
    next.processedCommandIds.push(command.commandId);
    return { state: next, events };
  }

  // ---- CLAIM_REWARD：結算經驗（逐級升級）/金幣/道具；同 rewardId 只能領一次 ----
  function handleClaimReward(state, command) {
    if (state.claimedRewardIds.includes(command.rewardId)) {
      return reject(state, command, 'REWARD_ALREADY_CLAIMED', { rewardId: command.rewardId });
    }
    const reward = state.pendingRewards[command.rewardId];
    if (!reward) return reject(state, command, 'REWARD_NOT_FOUND', { rewardId: command.rewardId });

    const next = structuredClone(state);
    const p = next.player;
    p.baseExp += reward.baseExp;
    p.jobExp += reward.jobExp;
    p.gold += reward.gold || 0;
    for (const d of reward.drops || []) {
      p.inventory[d.itemId] = (p.inventory[d.itemId] ?? 0) + d.qty;
    }
    const events = [{
      type: 'REWARD_GRANTED', commandId: command.commandId, rewardId: command.rewardId,
      baseExp: reward.baseExp, jobExp: reward.jobExp, gold: reward.gold || 0, drops: reward.drops || []
    }];
    // 升級（Base/Job 分開逐級扣減；升級回滿 HP/SP，比照 RO 升級回復慣例）
    // P0 兜底：exp 表缺失時不升級也不崩潰（缺檔由 boot 檢查導向錯誤頁）
    const EXP = TABLES.exp || { maxLevel: 1 };
    let leveled = false;
    while (p.baseLevel < EXP.maxLevel) {
      const need = EXP[p.baseLevel] && EXP[p.baseLevel].baseNext;
      if (need === undefined || p.baseExp < need) break;
      p.baseExp -= need; p.baseLevel++; leveled = true;
      events.push({ type: 'LEVEL_UP_BASE', commandId: command.commandId, level: p.baseLevel });
    }
    while (p.jobLevel < EXP.maxLevel) {
      const need = EXP[p.jobLevel] && EXP[p.jobLevel].jobNext;
      if (need === undefined || p.jobExp < need) break;
      p.jobExp -= need; p.jobLevel++; leveled = true;
      events.push({ type: 'LEVEL_UP_JOB', commandId: command.commandId, level: p.jobLevel });
    }
    if (leveled) { p.hp = p.maxHp; p.sp = p.maxSp; }

    delete next.pendingRewards[command.rewardId];
    next.claimedRewardIds.push(command.rewardId);
    next.tick = Math.max(next.tick, command.tick || 0);
    next.processedCommandIds.push(command.commandId);
    return { state: next, events };
  }

  // ---- QUEST_ACCEPT：接任務（對話結束時） ----
  function handleQuestAccept(state, command) {
    const quest = TABLES.quests[command.questId];
    if (!quest) return reject(state, command, 'UNKNOWN_QUEST');
    if (state.player.quests[command.questId] !== 'not_started') {
      return reject(state, command, 'QUEST_NOT_AVAILABLE', { status: state.player.quests[command.questId] });
    }
    const next = structuredClone(state);
    next.player.quests[command.questId] = 'active';
    next.tick = Math.max(next.tick, command.tick || 0);
    next.processedCommandIds.push(command.commandId);
    return { state: next, events: [{ type: 'QUEST_ACCEPTED', commandId: command.commandId, questId: command.questId }] };
  }

  // ---- QUEST_TRIGGER：走到觸發點完成任務（驗距離＋狀態），獎勵走 pendingRewards ----
  function handleQuestTrigger(state, command) {
    const quest = TABLES.quests[command.questId];
    if (!quest) return reject(state, command, 'UNKNOWN_QUEST');
    if (state.player.quests[command.questId] !== 'active') {
      return reject(state, command, 'QUEST_NOT_ACTIVE', { status: state.player.quests[command.questId] });
    }
    if (state.player.pos.scene !== quest.scene) return reject(state, command, 'WRONG_SCENE');
    const distance = chebyshev(state.player.pos, quest.trigger);
    if (distance > quest.trigger.radius) {
      return reject(state, command, 'TOO_FAR_FROM_TRIGGER', { distance, radius: quest.trigger.radius });
    }
    const next = structuredClone(state);
    next.player.quests[command.questId] = 'done';
    const rewardId = `reward-quest-${command.questId}`;
    next.pendingRewards[rewardId] = {
      rewardId, playerId: next.player.id, source: `quest:${command.questId}`,
      baseExp: quest.reward.baseExp, jobExp: quest.reward.jobExp,
      gold: 0, drops: quest.reward.items.map(i => ({ ...i }))
    };
    next.tick = Math.max(next.tick, command.tick || 0);
    next.processedCommandIds.push(command.commandId);
    return {
      state: next,
      events: [
        { type: 'QUEST_COMPLETED', commandId: command.commandId, questId: command.questId, rewardId },
        { type: 'REWARD_PENDING', commandId: command.commandId, rewardId, gold: 0, drops: quest.reward.items }
      ]
    };
  }

  // ---- MONSTER_ATTACK（P1-4.7）：怪物打玩家——AI/索敵/前搖在視圖層，傷害擲骰與扣血在此結算 ----
  // monsterPos 同 ATTACK：單機階段怪物位置由客戶端回報（P3 改伺服器權威）。
  // 距離容差 +0.6 格：玩家位置以 MOVE 節流（200ms）同步，移動中會有落差；真正的貼身
  // 判定在視圖層以即時座標把關，此處只做合理性上限檢查。
  // 玩家防禦：尚無防具/防禦系統，恆 0（數值平衡以 HP 100、零防為基準，見 monsters 表註）。
  function handleMonsterAttack(state, command) {
    const target = state.monsters[command.targetId];
    if (!target) return reject(state, command, 'UNKNOWN_TARGET');
    if (!target.alive) return reject(state, command, 'TARGET_DEAD');
    if (target.scene !== state.player.pos.scene) return reject(state, command, 'WRONG_SCENE');
    if (state.player.hp <= 0) return reject(state, command, 'PLAYER_DEAD');
    const def = TABLES.monsters[target.monsterId];
    if (!def || !def.atk) return reject(state, command, 'MONSTER_CANNOT_ATTACK');
    const mPos = command.monsterPos && isFinite(command.monsterPos.gx) && isFinite(command.monsterPos.gy)
      ? command.monsterPos : target;
    const distance = chebyshev(state.player.pos, mPos);
    const range = def.atkRange || 1.1;
    if (distance > range + 0.6) return reject(state, command, 'OUT_OF_RANGE', { distance, range });

    const next = structuredClone(state);
    const dmgRoll = roll(next);
    const damage = Math.max(1, def.atk.base + Math.floor(dmgRoll * def.atk.variance));
    next.player.hp = Math.max(0, next.player.hp - damage);
    const events = [{
      type: 'MONSTER_ATTACK_HIT', commandId: command.commandId,
      targetId: target.instanceId, damage, playerHpAfter: next.player.hp
    }];
    if (next.player.hp === 0) {
      // B6 定案：死亡不扣經驗、回廣場復活（REVIVE 指令執行）；durabilityLossPct 僅供
      // 顯示層帶出「耐久 −5%」系統訊息——裝備耐久系統未實作，state 不存耐久、不扣任何物品。
      events.push({ type: 'PLAYER_DIED', commandId: command.commandId, targetId: target.instanceId, durabilityLossPct: 5 });
    }
    next.tick = Math.max(next.tick, command.tick || 0);
    next.processedCommandIds.push(command.commandId);
    return { state: next, events };
  }

  // ---- REVIVE（P1-4.7，B6 定案）：死亡後回聽鈴廣場復活點、HP 滿血；不扣經驗/金幣/物品 ----
  function handleRevive(state, command) {
    if (state.player.hp > 0) return reject(state, command, 'NOT_DEAD');
    const spawn = TABLES.maps.plaza.spawn;
    const next = structuredClone(state);
    next.player.pos = { scene: 'plaza', gx: spawn.gx, gy: spawn.gy };
    next.player.hp = next.player.maxHp;
    // P1-4.8 併入註記：復活一律站起——sitting 是 P1-4.1 新欄位（P1-4.7 時不存在），
    // 若坐下中被怪打死而不在此清除，復活後 store 仍 sitting=true、REST_TICK 會在
    // 站立狀態下繼續結算 SP，與視圖姿勢脫節。清除語意同 ENTER_MAP 換場景站起。
    next.player.sitting = false;
    next.player.restAnchorAt = null;
    next.tick = Math.max(next.tick, command.tick || 0);
    next.processedCommandIds.push(command.commandId);
    return {
      state: next,
      events: [{ type: 'PLAYER_REVIVED', commandId: command.commandId, scene: 'plaza', gx: spawn.gx, gy: spawn.gy, durabilityLossPct: 5 }]
    };
  }

  // ---- RESPAWN：時間到把死亡怪物復活（客戶端定時呼叫；now 由指令帶入保持確定性） ----
  function handleRespawn(state, command) {
    const due = Object.values(state.monsters).filter(m => !m.alive && command.now >= m.respawnAt);
    if (!due.length) {
      const next = structuredClone(state);
      next.processedCommandIds.push(command.commandId);
      return { state: next, events: [] };
    }
    const next = structuredClone(state);
    const events = [];
    for (const m of due) {
      const t = next.monsters[m.instanceId];
      const def = TABLES.monsters[t.monsterId];
      t.alive = true; t.hp = def.maxHp; t.gx = t.homeGx; t.gy = t.homeGy; t.respawnAt = 0;
      events.push({ type: 'MONSTER_RESPAWNED', commandId: command.commandId, targetId: t.instanceId });
    }
    next.processedCommandIds.push(command.commandId);
    return { state: next, events };
  }

  function reducer(state, command) {
    if (!command || typeof command.commandId !== 'string' || !command.commandId) {
      return reject(state, command ?? {}, 'MISSING_COMMAND_ID');
    }
    if (state.processedCommandIds.includes(command.commandId)) {
      return reject(state, command, 'DUPLICATE_COMMAND');
    }
    switch (command.type) {
      case 'MOVE': return handleMove(state, command);
      case 'ENTER_MAP': return handleEnterMap(state, command);
      case 'SET_SITTING': return handleSetSitting(state, command);
      case 'REST_TICK': return handleRestTick(state, command);
      case 'ATTACK': return handleAttack(state, command);
      case 'CLAIM_REWARD': return handleClaimReward(state, command);
      case 'QUEST_ACCEPT': return handleQuestAccept(state, command);
      case 'QUEST_TRIGGER': return handleQuestTrigger(state, command);
      case 'RESPAWN': return handleRespawn(state, command);
      case 'MONSTER_ATTACK': return handleMonsterAttack(state, command);
      case 'REVIVE': return handleRevive(state, command);
      default: return reject(state, command, 'UNKNOWN_COMMAND_TYPE');
    }
  }

  function runCommands(initialState, commands) {
    let state = initialState;
    const events = [];
    const rejections = [];
    for (const cmd of commands) {
      const r = reducer(state, cmd);
      state = r.state;
      events.push(...r.events);
      if (r.rejected) rejections.push(r.rejected);
    }
    return { state, events, rejections };
  }

  const api = { reducer, runCommands };
  root.YY_CORE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
