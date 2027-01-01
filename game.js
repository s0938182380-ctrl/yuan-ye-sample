/* 《原野新章》G1 可玩小樣張 v2（精緻化迭代）
 * 對照 v1 的三軸升級：畫面（AI 生成 A 管線風格素材取代程序幾何圖）、
 * 密度（細節層/背景層/NPC/粒子氛圍拉向概念圖）、手感（加速曲線/蓄力射箭/頓幀震屏/音效/塵土）。
 * 機制沿用 v1：8 方向／五動作／深度遮擋／拉弓命中，自動驗證逐項重跑。
 * 規格：VISUAL-SPEC v1.1 — 粉彩（明度≥70%、飽和≤45%）、陰影藍紫、頭身比 1:2、俯角 30°、
 *       主城核心 10×10 格中景物件 8 件（M-04 上限），細節層不計入中景上限。
 * 素材來源紀錄見 SAMPLE-REPORT-v2.md 附錄（media.image_gen，2027-01-01，洋紅色鍵去背）。
 */
'use strict';

const TILE_W = 64, TILE_H = 32, GRID_W = 24, GRID_H = 18;
const WORLD_OX = 620, WORLD_OY = 70;
function isoX(gx, gy) { return (gx - gy) * (TILE_W / 2) + WORLD_OX; }
function isoY(gx, gy) { return (gx + gy) * (TILE_H / 2) + WORLD_OY; }

const DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
const DIR_VEC = {
  S: [0, 1], SE: [0.7071, 0.7071], E: [1, 0], NE: [0.7071, -0.7071],
  N: [0, -1], NW: [-0.7071, -0.7071], W: [-1, 0], SW: [-0.7071, 0.7071]
};
// 方向→姿勢貼圖映射（8 方向以 4 張主視角＋鏡像涵蓋；射箭北向無專屬拉弓圖，為已知差距）
const POSE_MAP = {
  idle:  { S: ['char_front', 0], SE: ['char_front', 0], E: ['char_side', 0], NE: ['char_back', 0], N: ['char_back', 0], NW: ['char_back', 1], W: ['char_side', 1], SW: ['char_front', 1] },
  shoot: { S: ['char_shoot_front', 0], SE: ['char_shoot_front', 0], E: ['char_shoot_side', 0], NE: ['char_back', 0], N: ['char_back', 0], NW: ['char_back', 1], W: ['char_shoot_side', 1], SW: ['char_shoot_front', 1] }
};
const POSE_H = { char_front: 106, char_side: 106, char_back: 106, char_shoot_front: 106, char_shoot_side: 106, char_sit: 92 };

const AUTOTEST = new URLSearchParams(location.search).has('autotest');
const testLog = { dmgNumbers: 0, sparks: 0, hits: [], hitstop: 0, shakes: 0, sfx: 0, charges: [] };

class PlazaScene extends Phaser.Scene {
  constructor() { super('plaza'); }

  preload() {
    // 測試包可由 window.ASSET_SRC 注入 data URI（沙箱 Chromium 擋 file:// 子資源時用）；正式開法走 assets/ 檔案
    if (window.ASSET_SRC) return;
    ['tile_stone0', 'tile_stone1', 'tile_grass0', 'tile_grass1', 'tile_grass2', 'tile_dirt0', 'tile_dirt1',
     'fountain', 'tree', 'house', 'stall', 'tower', 'target', 'bunny',
     'char_front', 'char_side', 'char_back', 'char_shoot_front', 'char_shoot_side', 'char_sit',
     'npc_knight', 'npc_healer',
     'prop_lamp', 'prop_flowers', 'prop_crates', 'prop_fence', 'prop_sign', 'prop_bush', 'backdrop_far'
    ].forEach(k => this.load.image(k, 'assets/' + k + '.png'));
  }

  create() {
    if (window.ASSET_SRC) {
      // Phaser Loader 在 file:// 下不收 data URI，改原生 Image 解碼後注入紋理表
      const entries = Object.entries(window.ASSET_SRC);
      Promise.all(entries.map(([k, uri]) => new Promise(res => {
        const img = new Image();
        img.onload = () => { this.textures.addImage(k, img); res(); };
        img.onerror = () => res();
        img.src = uri;
      }))).then(() => this.initWorld());
      return;
    }
    this.initWorld();
  }

  initWorld() {
    this.makeFxTextures();
    this.buildGround();
    this.buildBackdrop();
    this.buildObjects();
    this.buildNPCs();
    this.buildBunny();
    this.buildPlayer();
    this.buildAtmosphere();
    this.buildUI();
    this.bindInput();
    const worldW = WORLD_OX * 2 + 80, worldH = isoY(GRID_W - 1, GRID_H - 1) + 90;
    this.cameras.main.setBounds(-60, -190, worldW + 120, worldH + 280);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    window.__G2 = { scene: this, testLog };
    window.__G1 = window.__G2;
    if (AUTOTEST) runAutotest(this);
  }

  // ---------- 程序小紋理（僅微細節/特效，不做主素材） ----------
  makeFxTextures() {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.clear(); g.fillStyle(0x5A5AA0, 0.38); g.fillEllipse(32, 10, 62, 19); g.generateTexture('softshadow', 64, 20);
    g.clear(); g.fillStyle(0x5A5AA0, 0.16); g.fillEllipse(64, 20, 126, 38); g.generateTexture('shadepatch', 128, 40);
    g.clear(); g.fillStyle(0xFFFFFF, 1); g.fillCircle(4, 4, 4); g.generateTexture('dot', 8, 8);
    g.clear(); g.fillStyle(0xFFE9A8, 1);
    g.fillPoints([{ x: 16, y: 0 }, { x: 20, y: 12 }, { x: 32, y: 16 }, { x: 20, y: 20 }, { x: 16, y: 32 }, { x: 12, y: 20 }, { x: 0, y: 16 }, { x: 12, y: 12 }], true);
    g.fillStyle(0xFFF7D6, 1); g.fillCircle(16, 16, 5);
    g.generateTexture('spark', 32, 32);
    // 花瓣（粉色小橢圓）
    g.clear(); g.fillStyle(0xF6C6C6, 1); g.fillEllipse(8, 5, 15, 9); g.generateTexture('petal', 16, 10);
    // 草叢微細節
    g.clear(); g.lineStyle(2.5, 0x8FC48A, 1);
    g.lineBetween(6, 16, 4, 4); g.lineBetween(12, 16, 12, 2); g.lineBetween(18, 16, 21, 5); g.lineBetween(9, 16, 8, 7); g.lineBetween(15, 16, 17, 8);
    g.generateTexture('tuft', 24, 18);
    // 小石子
    g.clear(); g.fillStyle(0xCFC4AC, 1); g.fillEllipse(7, 5, 12, 8); g.fillStyle(0xE2D8C2, 1); g.fillEllipse(6, 4, 8, 5);
    g.generateTexture('pebble', 14, 10);
    // 落葉
    g.clear(); g.fillStyle(0xE8C98A, 1); g.fillEllipse(8, 5, 14, 8); g.generateTexture('leaf', 16, 10);
    // 箭矢（指向 +x）
    g.clear(); g.lineStyle(3, 0xB08968, 1); g.lineBetween(2, 6, 36, 6);
    g.fillStyle(0xD9D9E4, 1); g.fillTriangle(36, 1, 46, 6, 36, 11);
    g.fillStyle(0xDFB5B0, 1); g.fillTriangle(2, 6, 10, 0, 12, 6); g.fillTriangle(2, 6, 10, 12, 12, 6);
    g.generateTexture('arrow', 48, 12);
    g.destroy();
  }

  // ---------- 地面：AI 紋理菱形磚（石板廣場／十字土路／西側靶場土場／草地） ----------
  buildGround() {
    let seed = 12345;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    this.groundTiles = [];
    for (let gy = 0; gy < GRID_H; gy++) for (let gx = 0; gx < GRID_W; gx++) {
      const inPlaza = gx >= 8 && gx <= 17 && gy >= 4 && gy <= 13;
      const onPath = (gx === 12 || gx === 13) || gy === 9;
      const inRange = gx >= 3 && gx <= 7 && gy >= 9 && gy <= 14;
      let tex;
      if (inPlaza) tex = 'tile_stone' + ((gx * 3 + gy * 7) % 2);
      else if (inRange) tex = 'tile_dirt' + ((gx + gy) % 2);
      else if (onPath) tex = 'tile_dirt' + ((gx * 5 + gy) % 2);
      else tex = ((gx * 7 + gy * 13) % 6 === 0) ? 'tile_grass2' : 'tile_grass' + ((gx + gy) % 2);
      const t = this.add.image(isoX(gx, gy), isoY(gx, gy), tex).setDisplaySize(66, 33);
      t.setDepth(-1000 + gx + gy);
      this.groundTiles.push({ gx, gy, tex });
    }
    // 細節層地被（不計中景上限）：草叢/石子/落葉/小花點，散布草地與土路格
    const kinds = ['tuft', 'pebble', 'leaf', 'tuft', 'pebble'];
    for (let i = 0; i < 52; i++) {
      const gx = Math.floor(rnd() * GRID_W), gy = Math.floor(rnd() * GRID_H);
      if (gx >= 8 && gx <= 17 && gy >= 4 && gy <= 13) continue; // 廣場石板不散
      const x = isoX(gx, gy) + (rnd() - 0.5) * 40, y = isoY(gx, gy) + (rnd() - 0.5) * 18;
      const d = this.add.image(x, y, kinds[i % kinds.length]).setDepth(-940 + gx + gy).setAlpha(0.9);
      if (kinds[i % kinds.length] === 'leaf') d.setTint(0xF0D9A0);
      d.setScale(0.8 + rnd() * 0.5);
    }
    // 樹/屋的藍紫蔭影貼地（模擬烤影氛圍）
    const shade = (gx, gy, w) => {
      const s = this.add.image(isoX(gx, gy) + 18, isoY(gx, gy) + 10, 'shadepatch').setDepth(-930);
      s.setDisplaySize(w, w * 0.31);
    };
    shade(8, 6, 240); shade(14, 4, 260); shade(6, 4, 170);
  }

  buildBackdrop() {
    const bg = this.add.image(640, 104, 'backdrop_far').setOrigin(0.5, 1).setDepth(-2500);
    bg.setDisplaySize(1560, 265);
  }

  // ---------- 物件：中景 8 件（核心 10×10）＋地標/靶場（核心外）＋細節層 ----------
  buildObjects() {
    this.obstacles = [];
    const place = (gx, gy, tex, dispW, opts = {}) => {
      const x = isoX(gx, gy), y = isoY(gx, gy) + 14;
      const sh = this.add.image(x, y - 3, 'softshadow').setDepth(y - 2);
      sh.setDisplaySize(dispW * 0.82, dispW * 0.16); sh.setAlpha(0.8);
      const o = this.add.image(x, y, tex).setOrigin(0.5, 1).setDepth(y);
      o.setScale(dispW / o.width);
      if (opts.r) this.obstacles.push({ x, y: y - 6, r: opts.r });
      o.gridPos = [gx, gy];
      return o;
    };
    // 核心 10×10（gx8–17 × gy4–13）中景 8 件，照 M-04 上限
    this.fountain = place(11.5, 8, 'fountain', 232, { r: 62 });
    this.stall = place(16.5, 7, 'stall', 216, { r: 44 });
    this.tree = place(8, 6, 'tree', 228, { r: 20 });
    this.house = place(14, 4, 'house', 252, { r: 80 });
    place(9.5, 11.5, 'prop_lamp', 52, { r: 8 });
    place(15, 11.5, 'prop_lamp', 52, { r: 8 });
    place(10, 12.5, 'prop_flowers', 96);
    place(17, 10.5, 'prop_crates', 82, { r: 28 });
    // 地標層（核心外）：箭塔——概念圖主地標
    this.tower = place(4, 6, 'tower', 138, { r: 40 });
    // 靶場（西側土場）：獨立箭靶＝可射擊目標
    this.targetStand = place(5, 11, 'target', 122, { r: 16 });
    // 靶心座標經像素連通域分析校正（target 靶盤中心 ≈ 圖面 (0.46, 0.325)；stall 靶盤 ≈ (0.737, 0.527)）
    this.targetCenter = {
      x: this.targetStand.x - 5,
      y: this.targetStand.y - (1 - 0.325) * (122 * this.targetStand.height / this.targetStand.width)
    };
    // 攤位上的靶（裝飾＋可命中）
    this.stallTarget = {
      x: this.stall.x + 0.237 * 216,
      y: this.stall.y - (1 - 0.527) * (216 * this.stall.height / this.stall.width)
    };
    // 細節層（不計中景上限）：圍籬/灌木/告示牌/花圃點景
    place(4, 13.5, 'prop_fence', 108); place(6.2, 13.5, 'prop_fence', 108);
    place(18.5, 6, 'prop_bush', 80); place(7, 9.5, 'prop_bush', 72); place(19, 12, 'prop_bush', 84);
    place(13, 12.8, 'prop_sign', 62);
    place(9, 5.2, 'prop_flowers', 84); place(18, 13, 'prop_flowers', 88);
    place(20, 8, 'prop_crates', 74, { r: 26 });
    // 噴泉水紋漣漪（氛圍動態）
    this.ripples = [];
    for (let i = 0; i < 2; i++) {
      const rp = this.add.graphics().setDepth(this.fountain.y + 3);
      rp.lineStyle(2, 0xFFFFFF, 0.55); rp.strokeEllipse(0, 0, 120, 34);
      rp.setPosition(this.fountain.x, this.fountain.y - 52);
      this.tweens.add({ targets: rp, scaleX: 1.25, scaleY: 1.25, alpha: 0, duration: 2400, delay: i * 1200, repeat: -1, onRepeat: () => rp.setScale(0.75).setAlpha(1) });
      rp.setScale(0.75);
      this.ripples.push(rp);
    }
  }

  // ---------- NPC（細節層）：騎士/治癒師待機浮動＋名牌；樹下坐姿弓手 ----------
  buildNPCs() {
    this.npcs = [];
    const mk = (gx, gy, tex, dispH, name, opts = {}) => {
      const x = isoX(gx, gy), y = isoY(gx, gy) + 14;
      const sh = this.add.image(x, y - 3, 'softshadow').setDepth(y - 2).setDisplaySize(52, 11).setAlpha(0.8);
      const s = this.add.image(x, y, tex).setOrigin(0.5, 1).setDepth(y);
      s.setScale(dispH / s.height);
      if (opts.flip) s.setFlipX(true);
      const label = this.add.text(x, y - dispH - 14, name, {
        fontFamily: 'sans-serif', fontSize: '11px', color: '#FFF9EE',
        backgroundColor: 'rgba(70,58,90,0.55)', padding: { x: 5, y: 2 }
      }).setOrigin(0.5, 1).setDepth(y + 4);
      if (!opts.noBob) {
        this.tweens.add({ targets: s, y: y - 3, duration: 1500 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: label, y: label.y - 3, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      if (opts.r) this.obstacles.push({ x, y: y - 6, r: opts.r });
      const npc = { sprite: s, label, x, y, name };
      this.npcs.push(npc);
      return npc;
    };
    this.npcKnight = mk(13.5, 10.5, 'npc_knight', 98, '見習騎士・萊恩', { r: 13 });
    this.npcHealer = mk(13.2, 6.8, 'npc_healer', 98, '治癒師・莉莉亞', { r: 13 });
    mk(7.2, 8.2, 'char_sit', 84, '休息中的弓手', { noBob: true });
    // 治癒師法杖微光
    this.time.addEvent({
      delay: 2600, loop: true, callback: () => {
        const hx = this.npcHealer.x + 26, hy = this.npcHealer.y - 92;
        for (let i = 0; i < 5; i++) {
          const sp = this.add.image(hx + (Math.random() - 0.5) * 22, hy + (Math.random() - 0.5) * 14, 'spark')
            .setScale(0.35).setDepth(this.npcHealer.y + 6).setTint(0xCFE8FF);
          this.tweens.add({ targets: sp, y: sp.y - 16 - Math.random() * 10, alpha: 0, duration: 900, onComplete: () => sp.destroy() });
        }
      }
    });
  }

  // ---------- 絨團兔（容器＋圖，跳躍移動） ----------
  buildBunny() {
    const bx = isoX(13, 15), by = isoY(13, 15);
    this.bunnyShadow = this.add.image(bx, by - 2, 'softshadow').setDisplaySize(58, 12);
    const spr = this.add.image(0, 0, 'bunny').setOrigin(0.5, 1);
    spr.setScale(88 / spr.width);
    this.bunny = this.add.container(bx, by, [spr]);
    this.bunny.sprite = spr;
    this.bunny.hp = 30; this.bunny.maxHp = 30; this.bunny.dead = false; this.bunny.frozen = false;
    this.bunny.wanderT = 0; this.bunny.tx = bx; this.bunny.ty = by; this.bunny.hop = 0;
    this.bunnyBar = this.add.graphics();
    this.bunny.bodyY = 40; // 身體中心距基座高度（命中判定用）
  }

  // ---------- 玩家（容器＋圖）：速度曲線/浮動/轉向緩動 ----------
  buildPlayer() {
    const px = isoX(12, 12), py = isoY(12, 12) + 10;
    this.pShadow = this.add.image(px, py - 2, 'softshadow').setDisplaySize(54, 12);
    const spr = this.add.image(0, 0, 'char_front').setOrigin(0.5, 1);
    this.player = this.add.container(px, py, [spr]);
    this.player.sprite = spr;
    this.player.dir = 'S'; this.player.state = 'idle';
    this.player.hp = 100; this.player.maxHp = 100; this.player.sp = 60; this.player.maxSp = 60;
    this.player.vx = 0; this.player.vy = 0; this.player.bobPhase = 0; this.player.lean = 0;
    this.setPose('idle');
    this.shootCd = 0; this.hurtCd = 0; this.arrows = [];
    this.charge = null; this.freezeUntil = 0; this.stepSide = 1;
    this.chargeGfx = this.add.graphics().setDepth(9998);
  }

  setPose(kind) {
    const p = this.player, spr = p.sprite;
    let key, flip;
    if (kind === 'sit') { key = 'char_sit'; flip = false; }
    else { const m = POSE_MAP[kind][p.dir]; key = m[0]; flip = !!m[1]; }
    if (spr.texture.key !== key) spr.setTexture(key);
    spr.setFlipX(flip);
    spr.setScale(POSE_H[key] / spr.texture.source[0].height);
    p.poseKind = kind;
  }

  // ---------- 氛圍粒子：飄落花瓣＋光塵 ----------
  buildAtmosphere() {
    const petals = this.add.particles(0, -30, 'petal', {
      x: { min: 0, max: 1400 }, speedY: { min: 14, max: 30 }, speedX: { min: -16, max: -5 },
      lifespan: 11000, quantity: 1, frequency: 700, maxParticles: 40,
      scale: { min: 0.5, max: 1.1 }, alpha: { min: 0.35, max: 0.75 }, rotate: { min: 0, max: 360 }
    });
    petals.setDepth(6000);
    const motes = this.add.particles(0, 0, 'dot', {
      x: { min: 0, max: 1400 }, y: { min: 0, max: 760 }, speedY: { min: -4, max: 4 }, speedX: { min: -5, max: 5 },
      lifespan: 8000, quantity: 1, frequency: 900, maxParticles: 24,
      scale: { min: 0.25, max: 0.6 }, alpha: { min: 0.1, max: 0.3 }
    });
    motes.setDepth(5500);
    // 噴泉水花
    const splash = this.add.particles(this.fountain.x, this.fountain.y - 118, 'dot', {
      speedY: { min: 20, max: 55 }, speedX: { min: -13, max: 13 }, lifespan: 620, quantity: 1, frequency: 130,
      scale: { min: 0.3, max: 0.7 }, alpha: { min: 0.35, max: 0.7 }, tint: 0xDFF2FA, maxParticles: 26
    });
    splash.setDepth(this.fountain.y + 4);
  }

  // ---------- 音效（WebAudio 合成，無外部檔） ----------
  ensureAudio() {
    if (this.actx) { if (this.actx.state === 'suspended') this.actx.resume(); return; }
    try { this.actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* 無音訊環境 */ }
  }
  tone(f0, f1, dur, type, gain, delay = 0) {
    if (!this.actx) return;
    try {
      const t = this.actx.currentTime + delay;
      const o = this.actx.createOscillator(), gn = this.actx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
      gn.gain.setValueAtTime(gain, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(gn).connect(this.actx.destination); o.start(t); o.stop(t + dur + 0.02);
      testLog.sfx++;
    } catch (e) { /* ignore */ }
  }
  sfxShoot(power) { this.tone(760 + 300 * power, 190, 0.09, 'square', 0.05); this.tone(1500, 700, 0.05, 'sine', 0.03); }
  sfxHit(crit) { this.tone(crit ? 1320 : 880, crit ? 990 : 660, 0.14, 'sine', 0.09); if (crit) this.tone(1760, 1320, 0.18, 'sine', 0.07, 0.05); }
  sfxHurt() { this.tone(170, 75, 0.13, 'sawtooth', 0.06); }
  sfxStep() { this.tone(190 + Math.random() * 60, 120, 0.03, 'triangle', 0.012); }

  // ---------- UI（沿用 v1 瘦身版式：狀態列／快捷列／小地圖） ----------
  buildUI() {
    const ui = this.add.container(0, 0).setScrollFactor(0).setDepth(10000);
    this.ui = ui;
    const panel = (x, y, w, h) => {
      const gr = this.add.graphics();
      gr.fillStyle(0xFFF9EE, 0.8); gr.fillRoundedRect(x, y, w, h, 8);
      gr.lineStyle(1.5, 0xB08968, 0.9); gr.strokeRoundedRect(x, y, w, h, 8);
      ui.add(gr); return gr;
    };
    panel(10, 10, 218, 58);
    const face = this.add.circle(38, 39, 19, 0xE8DAC8).setStrokeStyle(2, 0xC49A6C);
    const hair = this.add.arc(38, 32, 19, 180, 360, false, 0xC49A6C);
    ui.add([face, hair]);
    ui.add(this.add.text(64, 16, '風射手  Lv.12', { fontFamily: 'sans-serif', fontSize: '13px', color: '#5A4A5A', fontStyle: 'bold' }));
    this.hpBar = this.add.graphics(); this.spBar = this.add.graphics(); ui.add([this.hpBar, this.spBar]);
    this.hpText = this.add.text(64, 32, '', { fontFamily: 'sans-serif', fontSize: '11px', color: '#7A5A5A' });
    this.spText = this.add.text(64, 48, '', { fontFamily: 'sans-serif', fontSize: '11px', color: '#5A6A8A' });
    ui.add([this.hpText, this.spText]);
    this.drawBars();
    const bw = 6 * 46 + 10;
    panel(this.scale.width / 2 - bw / 2, this.scale.height - 58, bw, 48);
    const icons = ['🏹', '🧪', '💧', '🥾', '⭐', '🎒'];
    const keys = ['J', '1', '2', '3', '4', '5'];
    for (let i = 0; i < 6; i++) {
      const sx = this.scale.width / 2 - bw / 2 + 8 + i * 46;
      const gr = this.add.graphics();
      gr.fillStyle(i === 0 ? 0xFFE9A8 : 0xFFFFFF, 0.75); gr.fillRoundedRect(sx, this.scale.height - 52, 40, 36, 6);
      gr.lineStyle(1.5, 0xB08968, 0.8); gr.strokeRoundedRect(sx, this.scale.height - 52, 40, 36, 6);
      const t = this.add.text(sx + 20, this.scale.height - 35, icons[i], { fontSize: '19px' }).setOrigin(0.5);
      const k = this.add.text(sx + 34, this.scale.height - 20, keys[i], { fontFamily: 'sans-serif', fontSize: '9px', color: '#8A7A6A' }).setOrigin(0.5);
      ui.add([gr, t, k]);
    }
    panel(this.scale.width - 142, 10, 132, 100);
    ui.add(this.add.text(this.scale.width - 76, 16, '新章城・廣場', { fontFamily: 'sans-serif', fontSize: '11px', color: '#5A4A5A' }).setOrigin(0.5, 0));
    this.minimap = this.add.graphics(); ui.add(this.minimap);
    ui.add(this.add.text(10, this.scale.height - 20, 'WASD/方向鍵 移動 ・ 按住 J/空白鍵 蓄力射箭（放開擊發） ・ C 坐下 ・ H 受擊測試', { fontFamily: 'sans-serif', fontSize: '11px', color: '#FFFFFF', backgroundColor: 'rgba(60,50,80,0.45)', padding: { x: 6, y: 3 } }));
    this.fpsText = this.add.text(this.scale.width - 10, this.scale.height - 20, '', { fontFamily: 'monospace', fontSize: '11px', color: '#FFFFFF' }).setOrigin(1, 0);
    ui.add(this.fpsText);
    this.buildTouchControls(ui);
  }

  drawBars() {
    const hpW = 150 * Math.max(0, this.player.hp) / this.player.maxHp;
    this.hpBar.clear();
    this.hpBar.fillStyle(0xD8CFBB, 1); this.hpBar.fillRoundedRect(64, 33, 150, 9, 4);
    this.hpBar.fillStyle(0x8FCB7E, 1); this.hpBar.fillRoundedRect(64, 33, hpW, 9, 4);
    const spW = 150 * Math.max(0, this.player.sp) / this.player.maxSp;
    this.spBar.clear();
    this.spBar.fillStyle(0xD8CFBB, 1); this.spBar.fillRoundedRect(64, 49, 150, 9, 4);
    this.spBar.fillStyle(0x93B8E8, 1); this.spBar.fillRoundedRect(64, 49, spW, 9, 4);
    this.hpText.setText(`HP ${Math.ceil(this.player.hp)}/${this.player.maxHp}`);
    this.spText.setText(`SP ${Math.ceil(this.player.sp)}/${this.player.maxSp}`);
  }

  drawMinimap() {
    const ox = this.scale.width - 136, oy = 34, w = 120, h = 70;
    const mx = x => ox + (x / (WORLD_OX * 2 + 80)) * w;
    const my = y => oy + (y / (isoY(GRID_W - 1, GRID_H - 1) + 90)) * h;
    const m = this.minimap; m.clear();
    m.fillStyle(0xB8DAA4, 0.9); m.fillRoundedRect(ox, oy, w, h, 4);
    m.fillStyle(0xE9E2CE, 0.95); m.fillRect(mx(isoX(8, 13)), my(isoY(8, 4)), mx(isoX(17, 4)) - mx(isoX(8, 13)), my(isoY(17, 13)) - my(isoY(8, 4)));
    m.fillStyle(0x8FC48A, 1); m.fillCircle(mx(this.tree.x), my(this.tree.y), 3.5); m.fillCircle(mx(this.fountain.x), my(this.fountain.y), 3);
    m.fillStyle(0xD5A49C, 1); m.fillRect(mx(this.house.x) - 4, my(this.house.y) - 3, 8, 6); m.fillCircle(mx(this.targetCenter.x), my(this.targetCenter.y), 3);
    m.fillStyle(0xEFA9A0, 1); m.fillCircle(mx(this.bunny.x), my(this.bunny.y), 2.6);
    m.fillStyle(0xFFFFFF, 1); m.fillCircle(mx(this.player.x), my(this.player.y), 3.4);
    m.lineStyle(1.5, 0x5A4A5A, 1); m.strokeCircle(mx(this.player.x), my(this.player.y), 3.4);
  }

  // ---------- 觸控：左半虛擬搖桿＋右下動作鈕（射＝按住蓄力） ----------
  buildTouchControls(ui) {
    this.joy = { active: false, id: null, bx: 0, by: 0, dx: 0, dy: 0 };
    this.joyGfx = this.add.graphics().setScrollFactor(0).setDepth(10001); ui.add(this.joyGfx);
    const W = this.scale.width, H = this.scale.height;
    const mkBtn = (x, y, label, down, up) => {
      const c = this.add.circle(x, y, 28, 0xFFF9EE, 0.78).setStrokeStyle(1.5, 0xB08968).setScrollFactor(0).setDepth(10001);
      const t = this.add.text(x, y, label, { fontFamily: 'sans-serif', fontSize: '15px', color: '#5A4A5A', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(10002);
      c.setInteractive();
      c.on('pointerdown', () => down());
      if (up) { c.on('pointerup', () => up()); c.on('pointerout', () => up()); }
      ui.add([c, t]); return c;
    };
    mkBtn(W - 46, H - 128, '射', () => { this.ensureAudio(); this.startCharge(); }, () => this.releaseShot());
    mkBtn(W - 112, H - 84, '坐', () => this.toggleSit());
    mkBtn(W - 46, H - 196, '擊', () => this.tryHurt());
    this.input.on('pointerdown', p => {
      this.ensureAudio();
      if (p.x < W * 0.45 && p.y > H * 0.4 && !this.joy.active) {
        this.joy = { active: true, id: p.id, bx: p.x, by: p.y, dx: 0, dy: 0 };
      }
    });
    this.input.on('pointermove', p => {
      if (this.joy.active && p.id === this.joy.id) {
        let dx = (p.x - this.joy.bx) / 42, dy = (p.y - this.joy.by) / 42;
        const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
        this.joy.dx = dx; this.joy.dy = dy;
      }
    });
    const endJoy = p => { if (this.joy.active && p.id === this.joy.id) { this.joy.active = false; this.joy.dx = this.joy.dy = 0; this.joyGfx.clear(); } };
    this.input.on('pointerup', endJoy); this.input.on('pointerupoutside', endJoy);
  }

  bindInput() {
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,J,C,H,SPACE');
    this.input.keyboard.on('keydown-J', () => { this.ensureAudio(); this.startCharge(); });
    this.input.keyboard.on('keyup-J', () => this.releaseShot());
    this.input.keyboard.on('keydown-SPACE', () => { this.ensureAudio(); this.startCharge(); });
    this.input.keyboard.on('keyup-SPACE', () => this.releaseShot());
    this.input.keyboard.on('keydown-C', () => this.toggleSit());
    this.input.keyboard.on('keydown-H', () => this.tryHurt());
  }

  toggleSit() {
    const p = this.player;
    if (p.state === 'charge' || p.state === 'shoot' || p.state === 'hurt') return;
    if (p.state === 'sit') { p.state = 'idle'; this.setPose('idle'); }
    else { p.state = 'sit'; p.vx = 0; p.vy = 0; this.setPose('sit'); }
  }

  tryHurt() {
    const p = this.player;
    if (this.time.now < this.hurtCd || p.state === 'sit') return;
    this.ensureAudio();
    this.hurtCd = this.time.now + 600;
    if (this.charge) { this.charge = null; this.chargeGfx.clear(); }
    p.state = 'hurt';
    p.sprite.setTint(0xFF9A8A);
    this.sfxHurt();
    this.freeze(70);
    p.hp = p.hp - 8 <= 10 ? 100 : p.hp - 8;
    this.drawBars();
    this.time.delayedCall(300, () => {
      p.sprite.clearTint();
      if (p.state === 'hurt') { p.state = 'idle'; this.setPose('idle'); }
    });
  }

  // ---------- 蓄力射箭 ----------
  startCharge() {
    const p = this.player;
    if (this.time.now < this.shootCd || p.state === 'sit' || p.state === 'hurt' || this.charge) return;
    this.charge = { t: 0, max: 0.65 };
    p.state = 'charge';
    this.setPose('shoot');
  }

  releaseShot() {
    const p = this.player;
    if (!this.charge) return;
    const power = 0.45 + 0.55 * Math.min(1, this.charge.t / this.charge.max);
    testLog.charges.push(Math.round(power * 100) / 100);
    this.charge = null; this.chargeGfx.clear();
    this.shootCd = this.time.now + 380;
    if (p.sp >= 3) p.sp -= 3;
    p.state = 'shoot';
    this.setPose('shoot');
    this.spawnArrow(power);
    this.sfxShoot(power);
    this.time.delayedCall(200, () => { if (p.state === 'shoot') { p.state = 'idle'; this.setPose('idle'); } });
  }

  spawnArrow(power) {
    const p = this.player, v = DIR_VEC[p.dir];
    const speed = 640 + 400 * power;
    const a = this.add.image(p.x + v[0] * 30, p.y - 62 + v[1] * 10, 'arrow');
    a.setRotation(Math.atan2(v[1], v[0])).setDepth(p.y + 60).setScale(0.9 + 0.3 * power);
    a.vx = v[0] * speed; a.vy = v[1] * speed; a.speed = speed; a.dist = 0; a.dead = false; a.power = power; a.trailT = 0;
    this.arrows.push(a);
  }

  freeze(ms) { this.freezeUntil = Math.max(this.freezeUntil, this.time.now + ms); testLog.hitstop++; }
  shake(dur, inten) { this.cameras.main.shake(dur, inten); testLog.shakes++; }

  spawnSparks(x, y, n = 7, tint) {
    testLog.sparks++;
    for (let i = 0; i < n; i++) {
      const s = this.add.image(x, y, 'spark').setScale(0.5 + Math.random() * 0.55).setDepth(y + 80);
      if (tint) s.setTint(tint);
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = 24 + Math.random() * 22;
      this.tweens.add({ targets: s, x: x + Math.cos(ang) * d, y: y + Math.sin(ang) * d - 8, alpha: 0, scale: 0.15, duration: 270, onComplete: () => s.destroy() });
    }
  }

  dustPuff(x, y) {
    const d = this.add.image(x + (Math.random() - 0.5) * 8, y - 2, 'dot').setTint(0xD8C9A8).setAlpha(0.5).setScale(0.8).setDepth(y - 1);
    this.tweens.add({ targets: d, y: y - 9, scale: 1.7, alpha: 0, duration: 330, onComplete: () => d.destroy() });
  }

  dmgNumber(x, y, dmg, crit) {
    testLog.dmgNumbers++;
    const txt = this.add.text(x, y, (crit ? '爆擊 ' : '') + dmg, {
      fontFamily: 'sans-serif', fontStyle: 'bold',
      fontSize: crit ? '27px' : '19px', color: crit ? '#E2705F' : '#FFF6D8',
      stroke: '#5A4A5A', strokeThickness: 3
    }).setOrigin(0.5).setDepth(y + 90);
    this.tweens.add({ targets: txt, y: y - 46, alpha: 0, duration: 1000, onComplete: () => txt.destroy() });
  }

  hitTarget(kind, x, y, power) {
    const crit = !AUTOTEST && Math.random() < 0.15;
    const dmg = Math.round((11 + Math.random() * 9) * power * (crit ? 1.5 : 1));
    this.spawnSparks(x, y, crit ? 10 : 7);
    this.dmgNumber(x, y - 14, dmg, crit);
    this.sfxHit(crit);
    testLog.hits.push({ kind, dmg, crit, power: Math.round(power * 100) / 100, t: this.time.now });
    if (kind === 'target' || kind === 'stall') {
      const c = kind === 'target' ? this.targetCenter : this.stallTarget;
      const d = Math.hypot(x - c.x, y - c.y);
      const bull = d <= 10;
      const score = bull ? '靶心 10 分！' : (d <= 20 ? '5 分' : '3 分');
      const t = this.add.text(c.x, c.y - 54, score, { fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#E2705F', stroke: '#FFFFFF', strokeThickness: 3 }).setOrigin(0.5).setDepth(9999);
      this.tweens.add({ targets: t, y: t.y - 24, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
      const obj = kind === 'target' ? this.targetStand : this.stall;
      this.tweens.add({ targets: obj, scaleX: obj.scaleX * 1.03, duration: 60, yoyo: true });
      this.freeze(bull || crit ? 105 : 65);
      this.shake(bull || crit ? 130 : 80, bull || crit ? 0.006 : 0.0032);
    } else {
      this.freeze(crit ? 95 : 55);
      this.shake(70, crit ? 0.0045 : 0.0025);
    }
    if (kind === 'bunny') {
      const b = this.bunny;
      b.hp -= dmg; b.sprite.setTint(0xFF9A8A);
      this.time.delayedCall(120, () => b.sprite.clearTint());
      if (b.hp <= 0 && !b.dead) {
        b.dead = true; b.sprite.setAlpha(0.75);
        this.tweens.add({ targets: b, rotation: Math.PI / 2, duration: 220 });
        this.time.delayedCall(4000, () => {
          b.dead = false; b.hp = b.maxHp; b.setRotation(0); b.sprite.setAlpha(1);
          b.setPosition(isoX(13, 15), isoY(13, 15));
        });
      }
    }
  }

  update(time, delta) {
    if (!this.player || !this.keys) return; // SRC 測試模式非同步載入期間的守衛
    const p = this.player;
    const frozen = time < this.freezeUntil;
    const dt = Math.min(delta, 50) / 1000;
    if (!frozen) {
      // ---- 輸入向量
      let ix = 0, iy = 0;
      const k = this.keys;
      if (k.A.isDown || k.LEFT.isDown) ix -= 1;
      if (k.D.isDown || k.RIGHT.isDown) ix += 1;
      if (k.W.isDown || k.UP.isDown) iy -= 1;
      if (k.S.isDown || k.DOWN.isDown) iy += 1;
      if (this.joy.active && (Math.abs(this.joy.dx) > 0.25 || Math.abs(this.joy.dy) > 0.25)) { ix = this.joy.dx; iy = this.joy.dy; }
      if (this.testInput) { ix = this.testInput[0]; iy = this.testInput[1]; }
      const ilen = Math.hypot(ix, iy);
      const canMove = p.state !== 'sit' && p.state !== 'hurt' && p.state !== 'shoot';
      const speedMul = p.state === 'charge' ? 0.35 : 1;
      const MAXS = 188 * speedMul, ACCEL = 1500, FRICT = 7.5;
      if (canMove && ilen > 0.01) {
        ix /= (ilen || 1); iy /= (ilen || 1);
        p.vx += ix * ACCEL * dt; p.vy += iy * ACCEL * dt;
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > MAXS) { p.vx *= MAXS / sp; p.vy *= MAXS / sp; }
        const ang = Math.atan2(iy, ix);
        const idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
        const nd = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][idx];
        if (nd !== p.dir) {
          p.dir = nd;
          if (p.state === 'charge') this.setPose('shoot');
          else if (p.poseKind !== 'idle') this.setPose('idle');
          else this.setPose('idle'); // 方向變了也要換貼圖/鏡像
        }
      } else {
        const f = Math.max(0, 1 - FRICT * dt);
        p.vx *= f; p.vy *= f;
        if (Math.hypot(p.vx, p.vy) < 4) { p.vx = 0; p.vy = 0; }
      }
      let nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      for (const o of this.obstacles) {
        const dx = nx - o.x, dy = (ny - o.y) * 1.6, d = Math.hypot(dx, dy);
        const min = o.r + 14;
        if (d > 0.01 && d < min) { const push = (min - d); nx += (dx / d) * push; ny += (dy / d) * push / 1.6; }
      }
      p.setPosition(Phaser.Math.Clamp(nx, 60, WORLD_OX * 2 + 20), Phaser.Math.Clamp(ny, 90, isoY(GRID_W - 1, GRID_H - 1) + 60));
      const spd = Math.hypot(p.vx, p.vy);
      const walking = spd > 22 && canMove;
      if (walking && p.state !== 'charge') p.state = 'walk';
      else if (!walking && p.state === 'walk') p.state = 'idle';
      // ---- 姿勢視覺：走路浮動＋步伐塵土＋轉向傾斜；待機呼吸
      const spr = p.sprite;
      if (walking || (p.state === 'charge' && spd > 10)) {
        p.bobPhase += dt * (7 + spd / 22);
        const bob = Math.abs(Math.sin(p.bobPhase)) * 4.2;
        spr.y = -bob;
        spr.rotation = Math.sin(p.bobPhase) * 0.028;
        const stepNow = Math.sin(p.bobPhase) > 0 ? 1 : -1;
        if (stepNow !== p.stepSide) { p.stepSide = stepNow; this.dustPuff(p.x, p.y); if (spd > 90) this.sfxStep(); }
      } else if (p.state === 'idle') {
        spr.y = -Math.sin(time / 480) * 1.4;
        spr.rotation *= 0.8;
      } else { spr.y *= 0.7; spr.rotation *= 0.8; }
      // 轉向緩動：水平傾斜跟隨 vx
      const targetLean = Phaser.Math.Clamp(p.vx / 2600, -0.05, 0.05);
      p.lean += (targetLean - p.lean) * Math.min(1, dt * 10);
      p.rotation = p.lean;
      // ---- 蓄力
      if (this.charge) {
        this.charge.t += dt;
        const r = Math.min(1, this.charge.t / this.charge.max);
        const cg = this.chargeGfx; cg.clear(); cg.setDepth(p.y + 95);
        cg.fillStyle(0x4A3F55, 0.55); cg.fillRoundedRect(p.x - 23, p.y - 138, 46, 7, 3);
        cg.fillStyle(r >= 1 ? 0xFFC95E : 0x9AD67E, 1); cg.fillRoundedRect(p.x - 22, p.y - 137, 44 * r, 5, 2);
        if (r >= 1 && (time & 7) === 0) {
          const v = DIR_VEC[p.dir];
          const sp2 = this.add.image(p.x + v[0] * 40, p.y - 66 + v[1] * 10, 'spark').setScale(0.3).setDepth(p.y + 70);
          this.tweens.add({ targets: sp2, alpha: 0, scale: 0.05, duration: 220, onComplete: () => sp2.destroy() });
        }
      }
      // ---- 絨團兔 AI
      const b = this.bunny;
      if (!b.dead && !b.frozen) {
        b.wanderT -= delta;
        if (b.wanderT <= 0) {
          b.wanderT = 1400 + Math.random() * 1800;
          const gx = 9 + Math.random() * 7, gy = 13.5 + Math.random() * 3;
          b.tx = isoX(gx, gy); b.ty = isoY(gx, gy);
        }
        const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
        if (d > 4) {
          const bs = 58 * dt;
          b.x += dx / d * Math.min(bs, d); b.y += dy / d * Math.min(bs, d);
          b.sprite.setFlipX(dx < 0);
          b.hop += dt * 11;
          b.sprite.y = -Math.abs(Math.sin(b.hop)) * 6;
        } else b.sprite.y *= 0.8;
      }
      b.setDepth(b.y);
      this.bunnyShadow.setPosition(b.x, b.y - 2).setDepth(b.y - 1);
      const bg2 = this.bunnyBar; bg2.clear();
      if (!b.dead && b.hp < b.maxHp) {
        bg2.fillStyle(0x5A4A5A, 0.55); bg2.fillRect(b.x - 20, b.y - 92, 40, 6);
        bg2.fillStyle(0x8FCB7E, 1); bg2.fillRect(b.x - 19, b.y - 91, 38 * b.hp / b.maxHp, 4);
        bg2.setDepth(b.y + 50);
      }
      // ---- 箭矢
      for (const a of this.arrows) {
        if (a.dead) continue;
        a.x += a.vx * dt; a.y += a.vy * dt; a.dist += a.speed * dt;
        a.setDepth(a.y + 60);
        a.trailT += delta;
        if (a.trailT > 18) {
          a.trailT = 0;
          const tr = this.add.image(a.x, a.y, 'dot').setTint(0xFFE9A8).setAlpha(0.5).setScale(0.65).setDepth(a.y + 59);
          this.tweens.add({ targets: tr, alpha: 0, duration: 190, onComplete: () => tr.destroy() });
        }
        if (Math.hypot(a.x - this.targetCenter.x, a.y - this.targetCenter.y) < 27) {
          this.hitTarget('target', a.x, a.y, a.power); a.dead = true; a.destroy(); continue;
        }
        if (Math.hypot(a.x - this.stallTarget.x, a.y - this.stallTarget.y) < 21) {
          this.hitTarget('stall', a.x, a.y, a.power); a.dead = true; a.destroy(); continue;
        }
        if (!b.dead && Math.hypot(a.x - b.x, a.y - (b.y - b.bodyY)) < 30) {
          if (!AUTOTEST && Math.random() < 0.1) {
            testLog.hits.push({ kind: 'miss', t: time });
            const t = this.add.text(b.x, b.y - 96, 'MISS', { fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#FFFFFF', stroke: '#5A4A5A', strokeThickness: 3 }).setOrigin(0.5).setDepth(b.y + 90);
            this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 800, onComplete: () => t.destroy() });
          } else this.hitTarget('bunny', b.x, b.y - b.bodyY, a.power);
          a.dead = true; a.destroy(); continue;
        }
        if (a.dist > 430) { a.dead = true; this.tweens.add({ targets: a, alpha: 0, y: a.y + 14, duration: 150, onComplete: () => a.destroy() }); }
      }
      this.arrows = this.arrows.filter(a => !a.dead);
      // SP 緩回
      if (p.sp < p.maxSp) { p.sp = Math.min(p.maxSp, p.sp + dt * 4); if ((time & 15) === 0) this.drawBars(); }
    }
    // 深度/影子（凍結時也維持）
    p.setDepth(p.y);
    this.pShadow.setPosition(p.x, p.y - 2).setDepth(p.y - 1);
    if (this.joy.active) {
      const jg = this.joyGfx; jg.clear();
      jg.fillStyle(0xFFF9EE, 0.35); jg.fillCircle(this.joy.bx, this.joy.by, 46);
      jg.lineStyle(2, 0xFFFFFF, 0.7); jg.strokeCircle(this.joy.bx, this.joy.by, 46);
      jg.fillStyle(0xFFF9EE, 0.75); jg.fillCircle(this.joy.bx + this.joy.dx * 30, this.joy.by + this.joy.dy * 30, 20);
    }
    if (time - (this.mmT || 0) > 200) { this.mmT = time; this.drawMinimap(); this.fpsText.setText(Math.round(this.game.loop.actualFps) + ' fps'); }
  }
}

// ---------- 自動驗證（?autotest=1）：四項機制 + 蓄力/頓幀/震屏儀器化檢查 ----------
function runAutotest(scene) {
  const R = { pass: {}, detail: {} };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const finish = () => {
    R.allPass = Object.values(R.pass).every(Boolean);
    const div = document.createElement('div');
    div.id = 'autotest-results';
    div.textContent = 'AUTOTEST_JSON:' + JSON.stringify(R);
    document.body.appendChild(div);
    document.title = R.allPass ? 'AUTOTEST_DONE_PASS' : 'AUTOTEST_DONE_FAIL';
  };
  (async () => {
    try {
      await wait(900);
      const p = scene.player;
      const EXPECT_TEX = { S: 'char_front', SE: 'char_front', SW: 'char_front', E: 'char_side', W: 'char_side', N: 'char_back', NE: 'char_back', NW: 'char_back' };
      // ① 8 方向移動（加速曲線版：給 460ms）
      const moveRes = {};
      for (const dir of DIRS) {
        p.setPosition(isoX(12, 12), isoY(12, 12) + 10);
        p.vx = 0; p.vy = 0; p.state = 'idle';
        const sx = p.x, sy = p.y;
        scene.testInput = DIR_VEC[dir];
        await wait(460);
        scene.testInput = null;
        await wait(60);
        const dx = p.x - sx, dy = p.y - sy;
        const dot = dx * DIR_VEC[dir][0] + dy * DIR_VEC[dir][1];
        moveRes[dir] = { disp: Math.round(Math.hypot(dx, dy)), dot: Math.round(dot), facing: p.dir, tex: p.sprite.texture.key };
        moveRes[dir].ok = dot > 28 && p.dir === dir && p.sprite.texture.key === EXPECT_TEX[dir];
      }
      R.detail.move8 = moveRes;
      R.pass.move8 = Object.values(moveRes).every(v => v.ok);
      // ② 五動作：idle/walk 紋理已於①涵蓋；sit/hurt/shoot 在此驗
      p.setPosition(isoX(12, 12), isoY(12, 12) + 10); p.dir = 'S'; p.state = 'idle'; scene.setPose('idle');
      scene.toggleSit(); await wait(160);
      const sitOn = p.state === 'sit' && p.sprite.texture.key === 'char_sit';
      scene.toggleSit(); await wait(160);
      const sitOff = p.state === 'idle';
      const hp0 = p.hp;
      scene.tryHurt(); await wait(420);
      const hurtOk = p.hp !== hp0;
      // shoot：蓄力姿勢 + 放箭實體
      p.dir = 'E'; scene.setPose('idle');
      scene.startCharge(); await wait(120);
      const chargeTex = p.sprite.texture.key;
      await wait(300);
      const chargeT = scene.charge ? scene.charge.t : -1;
      scene.releaseShot(); await wait(120);
      const arrowFlew = scene.arrows.length > 0 || testLog.charges.length > 0;
      R.detail.actions = { sitOn, sitOff, hurtHpBefore: hp0, hurtHpAfter: p.hp, chargeTex, chargeT: Math.round(chargeT * 100) / 100, arrowFlew };
      R.pass.actions5 = sitOn && sitOff && hurtOk && chargeTex === 'char_shoot_side' && chargeT > 0.25 && arrowFlew;
      // ③ 深度遮擋（大樹基座 Y 排序）
      p.setPosition(scene.tree.x, scene.tree.y - 80); await wait(130);
      const behindDepth = p.depth, treeDepth = scene.tree.depth;
      p.setPosition(scene.tree.x, scene.tree.y + 46); await wait(130);
      const frontDepth = p.depth;
      R.detail.occlusion = { behindDepth, treeDepth, frontDepth };
      R.pass.occlusion = behindDepth < treeDepth && frontDepth > treeDepth;
      // ④ 拉弓命中：獨立箭靶 + 絨團兔（蓄力滿弓），並驗頓幀/震屏有觸發
      testLog.hits.length = 0; testLog.dmgNumbers = 0; testLog.sparks = 0; testLog.hitstop = 0; testLog.shakes = 0;
      const tc = scene.targetCenter;
      const shootAt = async () => {
        scene.shootCd = 0; scene.startCharge(); await wait(720); scene.releaseShot(); await wait(620);
      };
      p.setPosition(tc.x - 210, tc.y + 62); p.dir = 'E'; p.state = 'idle'; scene.setPose('idle'); p.vx = 0; p.vy = 0;
      let targetHit = false;
      for (let i = 0; i < 6 && !targetHit; i++) { await shootAt(); targetHit = testLog.hits.some(h => h.kind === 'target'); }
      const b = scene.bunny; b.frozen = true; b.dead = false; b.hp = b.maxHp;
      b.setPosition(p.x + 185, p.y - 62 + b.bodyY);
      let bunnyHit = false;
      for (let i = 0; i < 6 && !bunnyHit; i++) { await shootAt(); bunnyHit = testLog.hits.some(h => h.kind === 'bunny'); }
      R.detail.shooting = { targetHit, bunnyHit, dmgNumbers: testLog.dmgNumbers, sparks: testLog.sparks, hitstop: testLog.hitstop, shakes: testLog.shakes, hits: testLog.hits.map(h => h.kind), charges: testLog.charges };
      R.pass.shooting = targetHit && bunnyHit && testLog.dmgNumbers >= 2 && testLog.sparks >= 2;
      R.pass.feel = testLog.hitstop >= 2 && testLog.shakes >= 2 && testLog.charges.every(c => c > 0.8);
    } catch (e) {
      R.pass.error = false; R.detail.error = String(e && e.stack || e);
    }
    finish();
  })();
}

new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  width: 960, height: 600,
  backgroundColor: '#A9D19B',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [PlazaScene],
  fps: { target: 60 }
});
