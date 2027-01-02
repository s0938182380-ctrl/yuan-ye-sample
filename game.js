/* 《原野新章》G1 可玩小樣張 v4（邊界／主角標記／多點觸控／創角流程）
 * v4 依六方試玩回報第一包修復＋聖元指示補創角流程，v3 畫面三洞與手感定案原樣保留：
 *  修1 地圖邊界＋鏡頭限制：玩家以格子座標箝制在廣場菱形內（8 方向久走不出界），鏡頭 bounds 貼合世界不露虛空。
 *  修2 主角標記：頭上名牌（創角姓名）＋腳下金色光圈（呼吸脈動）＋被遮擋時半透明＋▼標記（比照魔寵）。
 *  修3 多點觸控：addPointer 增援多指，左手搖桿＋右手按鈕可同時操作（邊走邊射），單指/鍵盤不退化。
 *  修4 畫面內版本號：右下 FPS 上方常駐小字「v4」（吉兒要求，防混版）。
 *  修5 創角流程：DOM overlay 標題畫面→創角（姓名/性別）→進場，存 localStorage（yuan-ye-profile）；
 *      ?skipintro=1 或 ?autotest=1 自動略過（測試用），細節見 index.html 內 #yy-intro。
 * v3 只攻畫面三洞，手感機制照聖元定案標準原樣保留（加速/摩擦曲線、按住蓄力、頓幀＋震屏）：
 *  洞1 逐幀動畫：骨骼式分件切片幀——把角色圖切成頭身帶＋左右腿帶，腿帶交替升降產生邁步幀
 *      （走路每方向 4 幀、由同一基底圖切片生成，零閃爍零變形）；攻擊＝待弓→半拉→滿弓三段幀
 *      ＋蓄力時箭矢上弦漸顯；NPC 待機 2 幀呼吸、路人/巡邏用走路幀真走動。
 *  洞2 市集與人群：攤位 1→3（紅白棚原攤＋藍白棚藥水攤＋黃棚水果攤）、NPC 3→9
 *      （靜態 7：騎士/治癒師/坐姿弓手/商人/教堂衛兵/賣花女孩/旅人；走動 2：巡邏衛兵/村民）。
 *  洞3 第二地標＋地紋：教堂鐘樓（原創造型、與西側箭塔對角呼應）＋廣場同心圓環地紋（噴泉為心）
 *      ＋十字路徑菱形指向紋。
 * 規格：VISUAL-SPEC v1.1 — 粉彩（明度≥70%、飽和≤45%）、陰影藍紫、頭身比 1:2、俯角 30° 無地平線、
 *       主城核心 10×10 格中景物件 8 件（M-04 上限不破：教堂/新攤位/NPC 皆置於核心外或細節層，見報告）。
 * 素材來源紀錄見 SAMPLE-REPORT-v3.md 附錄（media.image_gen，2027-01-01/02，洋紅色鍵去背）。
 */
'use strict';

const TILE_W = 64, TILE_H = 32, GRID_W = 24, GRID_H = 18;
const WORLD_OX = 620, WORLD_OY = 70;
function isoX(gx, gy) { return (gx - gy) * (TILE_W / 2) + WORLD_OX; }
function isoY(gx, gy) { return (gx + gy) * (TILE_H / 2) + WORLD_OY; }
// 世界座標→格子座標（v4 邊界判定用）：a=gx-gy、b=gx+gy 的逆解
function worldToGrid(x, y) {
  const a = (x - WORLD_OX) / (TILE_W / 2), b = (y - WORLD_OY) / (TILE_H / 2);
  return [(a + b) / 2, (b - a) / 2];
}
// 玩家可行走格子範圍（菱形內縮 0.15 格，避免踩出磚面邊緣）
const WALK_GX = [0.15, GRID_W - 1.15], WALK_GY = [0.15, GRID_H - 1.15];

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
     'fountain', 'tree', 'house', 'stall', 'stall_blue', 'stall_yellow', 'tower', 'church', 'target', 'bunny',
     'char_front', 'char_side', 'char_back', 'char_shoot_front', 'char_shoot_side', 'char_sit',
     'npc_knight', 'npc_healer', 'npc_merchant', 'npc_guard', 'npc_flower',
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
    // v4 修3：多點觸控——預設指標不足以同時追蹤搖桿＋按鈕，增援 2 指（邊走邊射）
    try { this.input.addPointer(2); } catch (e) { /* 舊環境無多指也照常單指運作 */ }
    // v4 修5：創角 profile（overlay 寫入 window.__YY_PROFILE／localStorage），未創角預設「風射手」
    this.profile = window.__YY_PROFILE || null;
    if (!this.profile) { try { this.profile = JSON.parse(localStorage.getItem('yuan-ye-profile')); } catch (e) { /* 無存檔 */ } }
    if (!this.profile || !this.profile.name) this.profile = { name: '風射手', gender: 'F' };
    window.addEventListener('yy-profile', e => this.setProfile(e.detail));
    this.makeFxTextures();
    this.makeCharFrames();
    this.buildGround();
    this.buildBackdrop();
    this.buildObjects();
    this.buildNPCs();
    this.buildBunny();
    this.buildPlayer();
    this.buildAtmosphere();
    this.buildUI();
    this.bindInput();
    // v4 修1：鏡頭 bounds 貼合世界菱形＋北側遠景帶（舊版四周各露 60–190px 虛空）
    this.cameras.main.setBounds(0, -175, 1420, 920);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    window.__G3 = { scene: this, testLog };
    window.__G2 = window.__G3;
    window.__G1 = window.__G3;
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

  // ---------- 逐幀動畫：骨骼式分件切片幀（v3 洞1） ----------
  // 走路幀：基底圖切成「頭身帶（0–70%）＋左腿帶＋右腿帶（70–100%，中線分半）」，
  // 左右腿帶交替升降（±30/12 原圖 px ≈ 顯示 ±3.7/1.5px）產生邁步——同一張基底圖切片，
  // 身份/臉/服裝零變形、不閃爍；幀序 0 中立→1 左邁→2 中立→3 右邁，與 bobPhase 步伐同步。
  sliceWalk(base) {
    const src = this.textures.get(base).getSourceImage();
    const W = src.width, H = src.height;
    const legY = Math.round(H * 0.70), midX = Math.round(W * 0.5);
    const offs = [[0, 0], [-30, 12], [0, 0], [12, -30]];
    const keys = [];
    for (let i = 0; i < 4; i++) {
      const key = `${base}_wf${i}`;
      if (!this.textures.exists(key)) {
        const ct = this.textures.createCanvas(key, W, H);
        const c = ct.getContext();
        c.clearRect(0, 0, W, H);
        c.drawImage(src, 0, 0, W, legY, 0, 0, W, legY);
        const [ld, rd] = offs[i];
        c.drawImage(src, 0, legY, midX, H - legY, 0, legY + ld, midX, H - legY);
        c.drawImage(src, midX, legY, W - midX, H - legY, midX, legY + rd, W - midX, H - legY);
        ct.refresh();
      }
      keys.push(key);
    }
    return keys;
  }
  // 待機幀：f0 原圖、f1 整圖微下壓 0.9%（呼吸沉降），850ms 交替
  sliceIdle(base) {
    const src = this.textures.get(base).getSourceImage();
    const W = src.width, H = src.height;
    const keys = [];
    [['if0', 0], ['if1', Math.max(4, Math.round(H * 0.009))]].forEach(([suf, dy]) => {
      const key = `${base}_${suf}`;
      if (!this.textures.exists(key)) {
        const ct = this.textures.createCanvas(key, W, H);
        const c = ct.getContext();
        c.clearRect(0, 0, W, H);
        c.drawImage(src, 0, 0, W, H, 0, dy, W, H - dy);
        ct.refresh();
      }
      keys.push(key);
    });
    return keys;
  }
  // 攻擊幀：a1 半拉（整圖微壓縮 97%＋下沉）、a2 滿弓（原圖複本，蓄力頂點）
  sliceShoot(base) {
    const src = this.textures.get(base).getSourceImage();
    const W = src.width, H = src.height;
    const out = {};
    const a1 = `${base}_a1`;
    if (!this.textures.exists(a1)) {
      const ct = this.textures.createCanvas(a1, W, H);
      const c = ct.getContext();
      c.clearRect(0, 0, W, H);
      const dw = Math.round(W * 0.97);
      c.drawImage(src, 0, 0, W, H, Math.round((W - dw) / 2), Math.round(H * 0.006), dw, Math.round(H * 0.994));
      ct.refresh();
    }
    const a2 = `${base}_a2`;
    if (!this.textures.exists(a2)) {
      const ct = this.textures.createCanvas(a2, W, H);
      const c = ct.getContext();
      c.clearRect(0, 0, W, H);
      c.drawImage(src, 0, 0);
      ct.refresh();
    }
    out.a1 = a1; out.a2 = a2;
    return out;
  }
  makeCharFrames() {
    this.walkFrames = {}; this.idleFrames = {}; this.shootFrames = {};
    const walkBases = ['char_front', 'char_side', 'char_back', 'npc_knight', 'npc_healer', 'npc_merchant', 'npc_guard', 'npc_flower'];
    for (const b of walkBases) {
      if (this.textures.exists(b)) { this.walkFrames[b] = this.sliceWalk(b); this.idleFrames[b] = this.sliceIdle(b); }
    }
    if (this.textures.exists('char_sit')) this.idleFrames['char_sit'] = this.sliceIdle('char_sit');
    for (const b of ['char_shoot_side', 'char_shoot_front']) {
      if (this.textures.exists(b)) this.shootFrames[b] = this.sliceShoot(b);
    }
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
    // 樹/屋/教堂的藍紫蔭影貼地（模擬烤影氛圍）
    const shade = (gx, gy, w) => {
      const s = this.add.image(isoX(gx, gy) + 18, isoY(gx, gy) + 10, 'shadepatch').setDepth(-930);
      s.setDisplaySize(w, w * 0.31);
    };
    shade(8, 6, 240); shade(14, 4, 260); shade(6, 4, 170); shade(19.5, 3.2, 300);
    this.buildRings();
  }

  // ---------- 廣場圓環地紋（v3 洞3）：噴泉為心的同心圓磚紋＋十字指向菱紋 ----------
  buildRings() {
    const g = this.add.graphics().setDepth(-905);
    const cx = isoX(11.5, 8), cy = isoY(11.5, 8) + 14;
    // 同心圓環（等距投影：高 = 寬 × 0.5）
    for (const [rx, wdt, col, al] of [[168, 13, 0xC4B294, 0.55], [248, 9, 0xC4B294, 0.45], [322, 13, 0xB9A888, 0.40]]) {
      g.lineStyle(wdt, col, al); g.strokeEllipse(cx, cy, rx * 2, rx);
    }
    g.lineStyle(2.5, 0xD9B96A, 0.6); g.strokeEllipse(cx, cy, 336, 168);
    // 中環 8 方位金色菱形鑲嵌
    g.fillStyle(0xD9B96A, 0.55);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, dx = Math.cos(a) * 248, dy = Math.sin(a) * 124;
      g.fillPoints([{ x: cx + dx, y: cy + dy - 9 }, { x: cx + dx + 11, y: cy + dy }, { x: cx + dx, y: cy + dy + 9 }, { x: cx + dx - 11, y: cy + dy }], true);
    }
    // 十字路徑指向菱紋（往四個出口方向）
    g.fillStyle(0xC4B294, 0.5);
    for (const [gx, gy] of [[12.5, 5.3], [12.5, 11.8], [9.3, 8.5], [15.8, 8.5]]) {
      const x = isoX(gx, gy), y = isoY(gx, gy);
      g.fillPoints([{ x, y: y - 10 }, { x: x + 13, y }, { x, y: y + 10 }, { x: x - 13, y }], true);
    }
  }

  buildBackdrop() {
    const bg = this.add.image(640, 104, 'backdrop_far').setOrigin(0.5, 1).setDepth(-2500);
    bg.setDisplaySize(1560, 265);
  }

  // ---------- 物件：中景 8 件（核心 10×10）＋地標/市集（核心外）＋細節層 ----------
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
    // 核心 10×10（gx8–17 × gy4–13）中景 8 件，照 M-04 上限（v3 不動核心配額）
    this.fountain = place(11.5, 8, 'fountain', 232, { r: 62 });
    this.stall = place(16.5, 7, 'stall', 216, { r: 44 });
    this.tree = place(8, 6, 'tree', 228, { r: 20 });
    this.house = place(14, 4, 'house', 252, { r: 80 });
    place(9.5, 11.5, 'prop_lamp', 52, { r: 8 });
    place(15, 11.5, 'prop_lamp', 52, { r: 8 });
    place(10, 12.5, 'prop_flowers', 96);
    place(17, 10.5, 'prop_crates', 82, { r: 28 });
    // 地標層（核心外）：箭塔（西）＋教堂鐘樓（東北）對角呼應——v3 洞3 第二地標
    this.tower = place(4, 6, 'tower', 138, { r: 40 });
    this.church = place(20.8, 3.6, 'church', 300, { r: 95 });
    // 市集層（核心外緣，不計核心中景配額）：藍白棚藥水攤（東）＋黃棚水果攤（西南）——v3 洞2
    this.stallBlue = place(18.6, 9.8, 'stall_blue', 200, { r: 40 });
    this.stallYellow = place(7.6, 12.4, 'stall_yellow', 196, { r: 40 });
    this.stallCount = 3;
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

  // ---------- NPC（細節層）：靜態 7 名（待機 2 幀呼吸）＋走動 2 名（走路幀巡邏/路人）＝9 名（v3 洞2） ----------
  buildNPCs() {
    this.npcs = [];
    this.walkers = [];
    const mkLabel = (x, y, name, depth) => this.add.text(x, y, name, {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#FFF9EE',
      backgroundColor: 'rgba(70,58,90,0.55)', padding: { x: 5, y: 2 }
    }).setOrigin(0.5, 1).setDepth(depth);
    const mk = (gx, gy, tex, dispH, name, opts = {}) => {
      const x = isoX(gx, gy), y = isoY(gx, gy) + 14;
      this.add.image(x, y - 3, 'softshadow').setDepth(y - 2).setDisplaySize(52, 11).setAlpha(0.8);
      const s = this.add.image(x, y, tex).setOrigin(0.5, 1).setDepth(y);
      s.setScale(dispH / s.height);
      if (opts.flip) s.setFlipX(true);
      if (opts.tint) s.setTint(opts.tint);
      const label = mkLabel(x, y - dispH - 14, name, y + 4);
      if (opts.r) this.obstacles.push({ x, y: y - 6, r: opts.r });
      const npc = { sprite: s, label, x, y, name, baseTex: tex, dispH, flip: !!opts.flip, phase: Math.random() * 1700 };
      this.npcs.push(npc);
      return npc;
    };
    // v2 既有 3 名
    this.npcKnight = mk(13.5, 10.5, 'npc_knight', 98, '見習騎士・萊恩', { r: 13 });
    this.npcHealer = mk(13.2, 6.8, 'npc_healer', 98, '治癒師・莉莉亞', { r: 13 });
    mk(7.2, 8.2, 'char_sit', 84, '休息中的弓手');
    // v3 新增靜態 4 名：商人（藍棚攤前）/教堂衛兵/賣花女孩/旅人（騎士圖暖色調變體）
    mk(18.5, 10.9, 'npc_merchant', 96, '商人・柯琳', { r: 13, flip: true });
    mk(18.9, 6.6, 'npc_guard', 100, '衛兵・巴頓', { r: 13 });
    mk(11.6, 13.3, 'npc_flower', 88, '賣花女孩・小葵', { r: 11 });
    mk(15.9, 12.4, 'npc_knight', 98, '旅人・羅安', { r: 13, flip: true, tint: 0xFFE6C4 });
    // 走動 NPC：巡邏衛兵（北側東西巡邏）＋村民（南緣穿越廣場）
    const mkWalker = (tex, dispH, name, gx0, gy, gx1, speed, tint) => {
      const x0 = isoX(gx0, gy), x1 = isoX(gx1, gy), y = isoY(gx0, gy) + 14;
      // 注意：isoY 隨 gx 變，路徑以起訖兩點線性內插（等距斜線）
      const y0 = isoY(gx0, gy) + 14, y1 = isoY(gx1, gy) + 14;
      const shadow = this.add.image(x0, y0 - 2, 'softshadow').setDisplaySize(52, 11).setAlpha(0.8);
      const s = this.add.image(x0, y0, tex).setOrigin(0.5, 1).setDepth(y0);
      s.setScale(dispH / s.height);
      if (tint) s.setTint(tint);
      const label = mkLabel(x0, y0 - dispH - 14, name, y0 + 4);
      const w = { sprite: s, label, shadow, x0, y0, x1, y1, t: Math.random(), speed, baseTex: tex, dispH, phase: Math.random() * 6, x: x0, y: y0, name };
      w.len = Math.hypot(x1 - x0, y1 - y0);
      this.walkers.push(w);
      return w;
    };
    mkWalker('npc_guard', 100, '巡邏衛兵・歐文', 6, 5.0, 18, 52, null);
    mkWalker('npc_merchant', 96, '村民・梅伊', 3, 15.2, 21, 46, 0xFFD9E8);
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

  // NPC 幀更新：靜態待機 2 幀呼吸（850ms 交替）；走動者走路幀＋路徑往返
  updateNPCs(time, dt) {
    for (const n of this.npcs) {
      const frames = this.idleFrames[n.baseTex];
      if (!frames) continue;
      const key = frames[Math.floor((time + n.phase) / 850) % 2];
      if (n.sprite.texture.key !== key) {
        n.sprite.setTexture(key);
        n.sprite.setScale(n.dispH / n.sprite.texture.source[0].height);
        if (n.flip) n.sprite.setFlipX(true);
      }
    }
    for (const w of this.walkers) {
      w.t += dt * w.speed / w.len;
      const ph = w.t % 2, frac = ph < 1 ? ph : 2 - ph, sgn = ph < 1 ? 1 : -1;
      w.x = w.x0 + (w.x1 - w.x0) * frac;
      w.y = w.y0 + (w.y1 - w.y0) * frac;
      w.sprite.setPosition(w.x, w.y); w.sprite.setDepth(w.y);
      w.sprite.setFlipX(sgn < 0);
      w.shadow.setPosition(w.x, w.y - 2).setDepth(w.y - 1);
      w.label.setPosition(w.x, w.y - w.dispH - 14).setDepth(w.y + 4);
      w.phase += dt * 9.5;
      const frames = this.walkFrames[w.baseTex];
      if (frames) {
        const key = frames[Math.floor(w.phase / (Math.PI / 2)) % 4];
        if (w.sprite.texture.key !== key) {
          w.sprite.setTexture(key);
          w.sprite.setScale(w.dispH / w.sprite.texture.source[0].height);
          w.sprite.setFlipX(sgn < 0);
        }
      }
    }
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

  // ---------- 玩家（容器＋圖）：速度曲線/浮動/轉向緩動（v2 定案手感，v3 不動） ----------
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
    // v4 修2：主角標記三件——腳下金色光圈（呼吸脈動）／頭上名牌（創角姓名）／遮擋時▼標記
    this.playerRing = this.add.ellipse(px, py - 2, 58, 21, 0xFFD76A, 0.13).setStrokeStyle(2.5, 0xFFD76A, 0.9);
    this.playerLabel = this.add.text(px, py - 146, this.profile.name, {
      fontFamily: 'sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#FFF6D8',
      backgroundColor: 'rgba(70,58,90,0.62)', padding: { x: 6, y: 2 }
    }).setOrigin(0.5, 1).setDepth(py + 4);
    this.playerMarker = this.add.text(px, py - 168, '▼', {
      fontFamily: 'sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#FFD76A',
      stroke: '#5A4A5A', strokeThickness: 3
    }).setOrigin(0.5, 1).setDepth(py + 5).setVisible(false);
    this.playerOccluded = false;
    this.chargeGfx = this.add.graphics().setDepth(9998);
    // 蓄力上弦箭（v3）：蓄力中在弓前漸顯，放箭/取消即隱藏
    this.chargeArrow = this.add.image(0, 0, 'arrow').setAlpha(0).setDepth(9997).setVisible(false);
  }

  // v4 修5：創角完成/重新創角後由 overlay 事件呼叫，即時換名牌與狀態面板姓名
  setProfile(p) {
    if (!p || !p.name) return;
    this.profile = { name: p.name, gender: p.gender || 'F' };
    window.__YY_PROFILE = this.profile;
    if (this.playerLabel) this.playerLabel.setText(this.profile.name);
    if (this.nameText) this.nameText.setText(this.profile.name + '  Lv.12');
  }

  setPose(kind) {
    const p = this.player, spr = p.sprite;
    let key, flip;
    if (kind === 'sit') { key = 'char_sit'; flip = false; }
    else { const m = POSE_MAP[kind][p.dir]; key = m[0]; flip = !!m[1]; }
    if (spr.texture.key !== key) spr.setTexture(key);
    spr.setFlipX(flip);
    const targetH = POSE_H[key] || 106;
    spr.setScale(targetH / spr.texture.source[0].height);
    p.poseKind = kind;
  }

  // 走路逐幀（v3）：依 bobPhase 步伐相位切換切片幀（4 幀/循環，與落塵步點同步）
  applyWalkFrame() {
    const p = this.player;
    const base = POSE_MAP.idle[p.dir][0];
    const frames = this.walkFrames[base];
    if (!frames) return;
    const key = frames[Math.floor(p.bobPhase / (Math.PI / 2)) % 4];
    const spr = p.sprite;
    if (spr.texture.key !== key) {
      spr.setTexture(key);
      spr.setFlipX(!!POSE_MAP.idle[p.dir][1]);
      spr.setScale((POSE_H[base] || 106) / spr.texture.source[0].height);
    }
  }

  // 蓄力逐幀（v3）：r<0.35 待弓（idle 姿）→ 0.35–0.85 半拉幀 a1 → ≥0.85 滿弓幀 a2；北向無拉弓圖沿用背姿
  applyChargeFrame(r) {
    const p = this.player, spr = p.sprite;
    const shootBase = POSE_MAP.shoot[p.dir][0];
    const fr = this.shootFrames[shootBase];
    let key, flip = !!POSE_MAP.shoot[p.dir][1];
    if (!fr) { key = shootBase; }
    else if (r < 0.35) { key = POSE_MAP.idle[p.dir][0]; flip = !!POSE_MAP.idle[p.dir][1]; }
    else if (r < 0.85) key = fr.a1;
    else key = fr.a2;
    if (spr.texture.key !== key) {
      spr.setTexture(key);
      spr.setScale((POSE_H[shootBase] || 106) / spr.texture.source[0].height);
    }
    spr.setFlipX(flip);
    // 上弦箭：隨蓄力漸顯並微拉回
    const v = DIR_VEC[p.dir];
    const ca = this.chargeArrow;
    ca.setVisible(true);
    ca.setPosition(p.x + v[0] * (34 - 8 * r), p.y - 62 + v[1] * 10);
    ca.setRotation(Math.atan2(v[1], v[0]));
    ca.setAlpha(0.25 + 0.75 * r);
    ca.setScale(0.75 + 0.35 * r);
    ca.setDepth(p.y + 55);
  }
  hideChargeArrow() { if (this.chargeArrow) this.chargeArrow.setVisible(false); }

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
    this.nameText = this.add.text(64, 16, this.profile.name + '  Lv.12', { fontFamily: 'sans-serif', fontSize: '13px', color: '#5A4A5A', fontStyle: 'bold' });
    ui.add(this.nameText);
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
    // v4 修4：畫面內版本號常駐（吉兒要求防混版），小字低調、置 FPS 上方
    this.versionText = this.add.text(this.scale.width - 10, this.scale.height - 38, 'v4', { fontFamily: 'monospace', fontSize: '10px', color: 'rgba(255,255,255,0.75)' }).setOrigin(1, 0);
    ui.add(this.versionText);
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
    m.fillStyle(0xC9A86A, 1); m.fillRect(mx(this.church.x) - 4, my(this.church.y) - 3, 8, 6);
    m.fillStyle(0xEFA9A0, 1); m.fillCircle(mx(this.bunny.x), my(this.bunny.y), 2.6);
    m.fillStyle(0xFFFFFF, 1); m.fillCircle(mx(this.player.x), my(this.player.y), 3.4);
    m.lineStyle(1.5, 0x5A4A5A, 1); m.strokeCircle(mx(this.player.x), my(this.player.y), 3.4);
  }

  // ---------- 觸控：左半虛擬搖桿＋右下動作鈕（射＝按住蓄力） ----------
  buildTouchControls(ui) {
    this.joy = { active: false, id: null, bx: 0, by: 0, dx: 0, dy: 0 };
    this.joyGfx = this.add.graphics().setScrollFactor(0).setDepth(10001); ui.add(this.joyGfx);
    const W = this.scale.width, H = this.scale.height;
    const mkBtn = (x, y, r, label, down, up) => {
      const c = this.add.circle(x, y, r, 0xFFF9EE, 0.82).setStrokeStyle(2, 0xB08968).setScrollFactor(0).setDepth(10001);
      const t = this.add.text(x, y, label, { fontFamily: 'sans-serif', fontSize: '19px', color: '#5A4A5A', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(10002);
      c.setInteractive();
      c.on('pointerdown', () => down());
      if (up) { c.on('pointerup', () => up()); c.on('pointerout', () => up()); }
      ui.add([c, t]); return c;
    };
    // v3.1：按鈕放大、離邊留白（聖元實機回報太小太貼邊）
    mkBtn(W - 76, H - 118, 44, '射', () => { this.ensureAudio(); this.startCharge(); }, () => this.releaseShot());
    mkBtn(W - 168, H - 66, 36, '坐', () => this.toggleSit());
    mkBtn(W - 76, H - 224, 36, '擊', () => this.tryHurt());
    this.input.on('pointerdown', p => {
      this.ensureAudio();
      if (p.x < W * 0.45 && p.y > H * 0.4 && !this.joy.active) {
        this.joy = { active: true, id: p.id, bx: p.x, by: p.y, dx: 0, dy: 0 };
      }
    });
    this.input.on('pointermove', p => {
      if (this.joy.active && p.id === this.joy.id) {
        let dx = (p.x - this.joy.bx) / 54, dy = (p.y - this.joy.by) / 54;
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
    if (this.charge) { this.charge = null; this.chargeGfx.clear(); this.hideChargeArrow(); }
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

  // ---------- 蓄力射箭（v2 定案：按住蓄力/放開擊發/箭速與傷害隨蓄力；v3 加逐幀拉弓） ----------
  startCharge() {
    const p = this.player;
    if (this.time.now < this.shootCd || p.state === 'sit' || p.state === 'hurt' || this.charge) return;
    this.charge = { t: 0, max: 0.65 };
    p.state = 'charge';
    this.applyChargeFrame(0);
  }

  releaseShot() {
    const p = this.player;
    if (!this.charge) return;
    const power = 0.45 + 0.55 * Math.min(1, this.charge.t / this.charge.max);
    testLog.charges.push(Math.round(power * 100) / 100);
    this.charge = null; this.chargeGfx.clear(); this.hideChargeArrow();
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
          if (p.state !== 'charge') this.setPose('idle');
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
      nx = Phaser.Math.Clamp(nx, 60, WORLD_OX * 2 + 20);
      ny = Phaser.Math.Clamp(ny, 90, isoY(GRID_W - 1, GRID_H - 1) + 60);
      // v4 修1：格子座標箝制在廣場菱形內（沿邊滑行、不出界），蓋掉舊矩形箝制的四角溢出
      {
        const [ggx, ggy] = worldToGrid(nx, ny);
        const cx = Phaser.Math.Clamp(ggx, WALK_GX[0], WALK_GX[1]);
        const cy = Phaser.Math.Clamp(ggy, WALK_GY[0], WALK_GY[1]);
        if (cx !== ggx || cy !== ggy) { nx = isoX(cx, cy); ny = isoY(cx, cy); }
      }
      p.setPosition(nx, ny);
      const spd = Math.hypot(p.vx, p.vy);
      const walking = spd > 22 && canMove;
      if (walking && p.state !== 'charge') p.state = 'walk';
      else if (!walking && p.state === 'walk') { p.state = 'idle'; this.setPose('idle'); }
      // ---- 姿勢視覺：走路浮動＋步伐塵土＋轉向傾斜；待機呼吸（v2 手感保留，v3 疊加逐幀）
      const spr = p.sprite;
      if (walking || (p.state === 'charge' && spd > 10)) {
        p.bobPhase += dt * (7 + spd / 22);
        const bob = Math.abs(Math.sin(p.bobPhase)) * 4.2;
        spr.y = -bob;
        spr.rotation = Math.sin(p.bobPhase) * 0.028;
        const stepNow = Math.sin(p.bobPhase) > 0 ? 1 : -1;
        if (stepNow !== p.stepSide) { p.stepSide = stepNow; this.dustPuff(p.x, p.y); if (spd > 90) this.sfxStep(); }
        if (p.state !== 'charge') this.applyWalkFrame();
      } else if (p.state === 'idle') {
        spr.y = -Math.sin(time / 480) * 1.4;
        spr.rotation *= 0.8;
      } else { spr.y *= 0.7; spr.rotation *= 0.8; }
      // 轉向緩動：水平傾斜跟隨 vx
      const targetLean = Phaser.Math.Clamp(p.vx / 2600, -0.05, 0.05);
      p.lean += (targetLean - p.lean) * Math.min(1, dt * 10);
      p.rotation = p.lean;
      // ---- 蓄力（v3：逐幀拉弓＋上弦箭漸顯）
      if (this.charge) {
        this.charge.t += dt;
        const r = Math.min(1, this.charge.t / this.charge.max);
        this.applyChargeFrame(r);
        const cg = this.chargeGfx; cg.clear(); cg.setDepth(p.y + 95);
        cg.fillStyle(0x4A3F55, 0.55); cg.fillRoundedRect(p.x - 23, p.y - 138, 46, 7, 3);
        cg.fillStyle(r >= 1 ? 0xFFC95E : 0x9AD67E, 1); cg.fillRoundedRect(p.x - 22, p.y - 137, 44 * r, 5, 2);
        if (r >= 1 && (time & 7) === 0) {
          const v = DIR_VEC[p.dir];
          const sp2 = this.add.image(p.x + v[0] * 40, p.y - 66 + v[1] * 10, 'spark').setScale(0.3).setDepth(p.y + 70);
          this.tweens.add({ targets: sp2, alpha: 0, scale: 0.05, duration: 220, onComplete: () => sp2.destroy() });
        }
      }
      // ---- NPC 幀動畫
      this.updateNPCs(time, dt);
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
    // v4 修2：主角標記跟隨——光圈脈動、名牌定位、遮擋偵測（前方物件蓋住主角 → 半透明＋▼）
    if (this.playerRing) {
      const pu = 1 + Math.sin(time / 280) * 0.07;
      this.playerRing.setPosition(p.x, p.y - 2).setDepth(p.y - 0.5).setScale(pu);
      this.playerRing.setAlpha(0.7 + 0.3 * Math.sin(time / 280));
      this.playerLabel.setPosition(p.x, p.y - 146).setDepth(p.y + 4);
      let occluded = false;
      for (const o of this.obstacles) {
        const dy = o.y - p.y;
        if (dy > 10 && dy < 150 && Math.abs(p.x - o.x) < o.r * 0.95 + 10) { occluded = true; break; }
      }
      if (occluded !== this.playerOccluded) {
        this.playerOccluded = occluded;
        p.sprite.setAlpha(occluded ? 0.55 : 1);
        this.playerMarker.setVisible(occluded);
      }
      if (occluded) this.playerMarker.setPosition(p.x, p.y - 166 + Math.sin(time / 200) * 3).setDepth(p.y + 5);
    }
    if (this.joy.active) {
      const jg = this.joyGfx; jg.clear();
      jg.fillStyle(0xFFF9EE, 0.35); jg.fillCircle(this.joy.bx, this.joy.by, 58);
      jg.lineStyle(2, 0xFFFFFF, 0.7); jg.strokeCircle(this.joy.bx, this.joy.by, 58);
      jg.fillStyle(0xFFF9EE, 0.75); jg.fillCircle(this.joy.bx + this.joy.dx * 38, this.joy.by + this.joy.dy * 38, 26);
    }
    if (time - (this.mmT || 0) > 200) { this.mmT = time; this.drawMinimap(); this.fpsText.setText(Math.round(this.game.loop.actualFps) + ' fps'); }
  }
}

// ---------- 自動驗證（?autotest=1）：v2 五項 + v3 逐幀/人群/地標 + v4 邊界/標記檢查 ----------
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
      // ① 8 方向移動（加速曲線版：給 460ms；v3 同步收集走路幀鍵）
      const moveRes = {};
      const walkKeys = new Set();
      for (const dir of DIRS) {
        p.setPosition(isoX(12, 12), isoY(12, 12) + 10);
        p.vx = 0; p.vy = 0; p.state = 'idle'; scene.setPose('idle');
        const sx = p.x, sy = p.y;
        scene.testInput = DIR_VEC[dir];
        // v4 註：每方向驅動 7→11 拍（455→715ms）——headless 低幀時 dt 箝制使遊戲時間落後實時，
        // 且 NE 路徑先天擦過噴泉碰撞圈；拉長驅動時間讓位移斷言（dot>28/面向/幀鍵）回到量測本意，不放寬門檻
        for (let s = 0; s < 11; s++) { await wait(65); if (dir === 'S' || dir === 'E') walkKeys.add(p.sprite.texture.key); }
        scene.testInput = null;
        await wait(60);
        const dx = p.x - sx, dy = p.y - sy;
        const dot = dx * DIR_VEC[dir][0] + dy * DIR_VEC[dir][1];
        const tk = p.sprite.texture.key, base = EXPECT_TEX[dir];
        moveRes[dir] = { disp: Math.round(Math.hypot(dx, dy)), dot: Math.round(dot), facing: p.dir, tex: tk };
        moveRes[dir].ok = dot > 28 && p.dir === dir && (tk === base || tk.startsWith(base + '_wf'));
      }
      R.detail.move8 = moveRes;
      R.pass.move8 = Object.values(moveRes).every(v => v.ok);
      R.detail.walkKeys = [...walkKeys];
      // ② 五動作：idle/walk 紋理已於①涵蓋；sit/hurt/shoot 在此驗（v3 加蓄力幀序檢查）
      p.setPosition(isoX(12, 12), isoY(12, 12) + 10); p.dir = 'S'; p.state = 'idle'; scene.setPose('idle');
      scene.toggleSit(); await wait(160);
      const sitOn = p.state === 'sit' && p.sprite.texture.key === 'char_sit';
      scene.toggleSit(); await wait(160);
      const sitOff = p.state === 'idle';
      const hp0 = p.hp;
      scene.tryHurt(); await wait(420);
      const hurtOk = p.hp !== hp0;
      // shoot：蓄力幀序 待弓(char_side)→半拉(a1)＋蓄力計時＋放箭實體
      p.dir = 'E'; scene.setPose('idle');
      scene.startCharge(); await wait(150);
      const chargeKeyEarly = p.sprite.texture.key;
      await wait(330);
      const chargeKeyLate = p.sprite.texture.key;
      const chargeT = scene.charge ? scene.charge.t : -1;
      scene.releaseShot(); await wait(120);
      const arrowFlew = scene.arrows.length > 0 || testLog.charges.length > 0;
      R.detail.actions = { sitOn, sitOff, hurtHpBefore: hp0, hurtHpAfter: p.hp, chargeKeyEarly, chargeKeyLate, chargeT: Math.round(chargeT * 100) / 100, arrowFlew };
      R.pass.actions5 = sitOn && sitOff && hurtOk && chargeKeyEarly === 'char_side' && chargeKeyLate === 'char_shoot_side_a1' && chargeT > 0.25 && arrowFlew;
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
        // v4 註：蓄力等待 720→950ms——同上，低幀環境下蓄力（遊戲時間）累積落後實時，
        // 拉長等待確保滿弓斷言（power>0.8）量的是手感本體而非機器負載，門檻不動
        scene.shootCd = 0; scene.startCharge(); await wait(950); scene.releaseShot(); await wait(620);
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
      // ⑥ v3 逐幀動畫：走路幀鍵 ≥3 種（S/E 兩方向收集）＋NPC 待機幀存在
      const npcIdleOk = scene.npcs.length > 0 && scene.npcs.every(n => !!scene.idleFrames[n.baseTex]);
      R.detail.anim = { walkDistinct: walkKeys.size, walkKeys: [...walkKeys], npcIdleOk };
      R.pass.animFrames = walkKeys.size >= 3 && npcIdleOk;
      // ⑦ v3 人群/市集/地標：NPC 總數（靜態＋走動）、攤位數、教堂存在
      const npcTotal = scene.npcs.length + scene.walkers.length;
      R.detail.crowd = { npcStatic: scene.npcs.length, npcWalkers: scene.walkers.length, npcTotal, stallCount: scene.stallCount, church: !!scene.church, tower: !!scene.tower };
      R.pass.crowd = npcTotal >= 9 && scene.stallCount === 3 && !!scene.church;
      // ⑧ v4 邊界：自中心外緣 150px 處朝 8 方向久推 1.1 秒，格子座標不得越出菱形可行走範圍
      const boundsRes = {};
      let boundsOk = true;
      for (const dir of DIRS) {
        let sxp = isoX(12, 12) + DIR_VEC[dir][0] * 150, syp = isoY(12, 12) + 10 + DIR_VEC[dir][1] * 150;
        const [agx, agy] = worldToGrid(sxp, syp);
        sxp = isoX(Phaser.Math.Clamp(agx, WALK_GX[0], WALK_GX[1]), Phaser.Math.Clamp(agy, WALK_GY[0], WALK_GY[1]));
        syp = isoY(Phaser.Math.Clamp(agx, WALK_GX[0], WALK_GX[1]), Phaser.Math.Clamp(agy, WALK_GY[0], WALK_GY[1]));
        p.setPosition(sxp, syp); p.vx = 0; p.vy = 0; p.state = 'idle'; scene.setPose('idle');
        scene.testInput = DIR_VEC[dir];
        await wait(1100);
        scene.testInput = null;
        await wait(120);
        const [fgx, fgy] = worldToGrid(p.x, p.y);
        const inB = fgx >= 0.05 && fgx <= WALK_GX[1] + 0.05 && fgy >= 0.05 && fgy <= WALK_GY[1] + 0.05;
        boundsRes[dir] = { gx: Math.round(fgx * 100) / 100, gy: Math.round(fgy * 100) / 100, inBounds: inB };
        if (!inB) boundsOk = false;
        p.vx = 0; p.vy = 0;
      }
      R.detail.bounds = boundsRes;
      R.pass.bounds = boundsOk;
      // ⑨ v4 標記/創角/多指：名牌文字＝profile 名、狀態面板同名、光圈/▼/版本字存在、指標已增援
      const ptrTotal = (scene.input.pointersTotal != null) ? scene.input.pointersTotal : scene.input.manager.pointers.length;
      R.detail.profileUI = {
        profileName: scene.profile.name,
        labelText: scene.playerLabel ? scene.playerLabel.text : null,
        panelName: scene.nameText ? scene.nameText.text : null,
        ringExists: !!scene.playerRing, markerExists: !!scene.playerMarker,
        versionText: scene.versionText ? scene.versionText.text : null,
        pointersTotal: ptrTotal
      };
      R.pass.profileUI = R.detail.profileUI.labelText === scene.profile.name
        && (R.detail.profileUI.panelName || '').indexOf(scene.profile.name) === 0
        && R.detail.profileUI.ringExists && R.detail.profileUI.markerExists
        && R.detail.profileUI.versionText === 'v4' && ptrTotal >= 3;
      R.detail.fps = Math.round(scene.game.loop.actualFps);
    } catch (e) {
      R.pass.error = false; R.detail.error = String(e && e.stack || e);
    }
    finish();
  })();
}

const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  width: 960, height: 600,
  backgroundColor: '#A9D19B',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [PlazaScene],
  fps: { target: 60 }
});

// v3.2：iOS 瀏覽器可視區變動時強制重算縮放，避免畫面被切掉（聖元實機回報）
const __refreshScale = () => { try { game.scale.refresh(); } catch (e) {} };
window.addEventListener('resize', __refreshScale);
window.addEventListener('orientationchange', () => setTimeout(__refreshScale, 250));
if (window.visualViewport) window.visualViewport.addEventListener('resize', __refreshScale);
setTimeout(__refreshScale, 300); setTimeout(__refreshScale, 1200);
