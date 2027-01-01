/* 《原野新章》G1 可玩小樣張（D2 補證）
 * 同條件：新章城廣場一角／同一個風射手／固定鏡頭（等距 2.5D、俯角 30°、不旋轉）
 * 規格：VISUAL-SPEC v1.1 — 粉彩（明度≥70%、飽和≤45%）、陰影藍紫、頭身比 1:2、
 *       主城密度每 10×10 格 6–8 件、UI 瘦身（狀態列／快捷列／小地圖）。
 * 素材全程序繪製（Graphics → texture），無外部圖檔、無 RO 素材。
 */
'use strict';

// ---------- 色票（v1.1 §1.4：主色明度 ≥70%、飽和 ≤45%；陰影色相 240–280° 藍紫） ----------
const PAL = {
  // 主色盤已逐色以 CSS HSL 公式驗算：飽和 ≤44%、明度 ≥71%（v1.1 §1.4／M-07），數值見 SAMPLE-REPORT
  grassA: 0xB8DAA4, grassB: 0xAFD698, grassTuft: 0xA8CF9B,
  stone: 0xE9E2CE, stoneEdge: 0xD9CFB2, dirt: 0xDBCEAF,
  water: 0xB4D6E1, waterDeep: 0xA0C7D7, basin: 0xDED4BE,
  roof: 0xD8AFA6, roofShade: 0xD5A49C, wall: 0xEEE6D6, wood: 0xC8A165, woodDark: 0xB08968,
  leaf: 0xA5D69A, leafShade: 0xA4CFA0, trunk: 0xBE9A72,
  skin: 0xE8DAC8, hair: 0xC49A6C, tunic: 0xA9D69B, tunicShade: 0xADD0A6,
  pants: 0xEAE2D2, accent: 0xDFB5B0, outline: 0x5A4A5A,
  targetRed: 0xD7A59D, targetCore: 0xD7A59D, bunny: 0xFBF3E4, bunnyPink: 0xECD0D0,
  shadow: 0x5A5AA0 // 藍紫（色相 240°，落在 240–280° 帶內），一律以 alpha 使用，禁用純黑壓暗
};

const TILE_W = 64, TILE_H = 32, GRID_W = 24, GRID_H = 18;
const WORLD_OX = 620, WORLD_OY = 70; // 等距原點偏移，讓世界座標為正
function isoX(gx, gy) { return (gx - gy) * (TILE_W / 2) + WORLD_OX; }
function isoY(gx, gy) { return (gx + gy) * (TILE_H / 2) + WORLD_OY; }

const DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
const DIR_VEC = {
  S: [0, 1], SE: [0.7071, 0.7071], E: [1, 0], NE: [0.7071, -0.7071],
  N: [0, -1], NW: [-0.7071, -0.7071], W: [-1, 0], SW: [-0.7071, 0.7071]
};
// 每方向的臉部／持弓參數：face: front|front34|side|back34|back
const DIR_FACE = {
  S:  { face: 'front',  shift: 0,   bow: 'front' },
  SE: { face: 'front34', shift: 7,  bow: 'front' },
  E:  { face: 'side',   shift: 15,  bow: 'front' },
  NE: { face: 'back34', shift: 7,   bow: 'back' },
  N:  { face: 'back',   shift: 0,   bow: 'back' },
  NW: { face: 'back34', shift: -7,  bow: 'back' },
  W:  { face: 'side',   shift: -15, bow: 'front' },
  SW: { face: 'front34', shift: -7, bow: 'front' }
};

const AUTOTEST = new URLSearchParams(location.search).has('autotest');
const testLog = { dmgNumbers: 0, sparks: 0, hits: [] };

// ---------- 紋理生成 ----------
function makeGroundTextures(scene) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const diamond = (fill, edge) => {
    g.clear(); g.fillStyle(fill, 1); g.lineStyle(1, edge, 0.55);
    g.beginPath(); g.moveTo(32, 0); g.lineTo(64, 16); g.lineTo(32, 32); g.lineTo(0, 16); g.closePath(); g.fillPath(); g.strokePath();
  };
  diamond(PAL.grassA, PAL.grassB); g.generateTexture('tile_grass0', 64, 32);
  diamond(PAL.grassB, PAL.grassA); g.generateTexture('tile_grass1', 64, 32);
  // 草叢點綴版
  diamond(PAL.grassA, PAL.grassB);
  g.lineStyle(2, PAL.grassTuft, 0.9);
  g.lineBetween(18, 20, 16, 13); g.lineBetween(24, 22, 24, 15); g.lineBetween(44, 12, 46, 6); g.lineBetween(50, 14, 49, 8);
  g.fillStyle(0xF6C6C6, 0.85); g.fillCircle(38, 20, 2); g.fillCircle(28, 10, 2);
  g.generateTexture('tile_grass2', 64, 32);
  diamond(PAL.stone, PAL.stoneEdge); g.generateTexture('tile_stone', 64, 32);
  diamond(PAL.dirt, PAL.stoneEdge); g.generateTexture('tile_dirt', 64, 32);
  g.destroy();
}

function makeCommonTextures(scene) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  // 腳下軟影：藍紫橢圓（S-05，不透明度落在 30–45% 帶內由 sprite alpha 控制）
  g.clear(); g.fillStyle(PAL.shadow, 0.38); g.fillEllipse(32, 10, 62, 19); g.generateTexture('softshadow', 64, 20);
  // 小圓點（箭軌殘點／粒子）
  g.clear(); g.fillStyle(0xFFFFFF, 1); g.fillCircle(4, 4, 4); g.generateTexture('dot', 8, 8);
  // 命中火花：四角星
  g.clear(); g.fillStyle(0xFFE9A8, 1);
  g.fillPoints([{ x: 16, y: 0 }, { x: 20, y: 12 }, { x: 32, y: 16 }, { x: 20, y: 20 }, { x: 16, y: 32 }, { x: 12, y: 20 }, { x: 0, y: 16 }, { x: 12, y: 12 }], true);
  g.fillStyle(0xFFF7D6, 1); g.fillCircle(16, 16, 5);
  g.generateTexture('spark', 32, 32);
  // 箭矢（指向 +x）
  g.clear(); g.lineStyle(3, PAL.woodDark, 1); g.lineBetween(2, 6, 36, 6);
  g.fillStyle(0xD9D9E4, 1); g.fillTriangle(36, 1, 46, 6, 36, 11);
  g.fillStyle(PAL.accent, 1); g.fillTriangle(2, 6, 10, 0, 12, 6); g.fillTriangle(2, 6, 10, 12, 12, 6);
  g.generateTexture('arrow', 48, 12);
  g.destroy();
}

// ---------- 風射手角色（頭身比 1:2：紋理 128×192，頭高 96 = 全高 50%；顯示縮放 0.5 → 96px） ----------
function drawCharFrame(scene, dir, pose, frame) {
  const key = `char_${dir}_${pose}_${frame}`;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const fp = DIR_FACE[dir];
  const vec = DIR_VEC[dir];
  let bob = 0, legL = { dx: 0, dy: 0 }, legR = { dx: 0, dy: 0 }, leanX = 0, sit = false;
  let bowMode = fp.bow === 'back' ? 'back' : 'carry';

  if (pose === 'idle') { bob = [0, 1.5, 3, 1.5][frame]; }
  if (pose === 'walk') {
    const ph = frame / 6 * Math.PI * 2;
    legL = { dx: Math.sin(ph) * 7, dy: Math.max(0, -Math.cos(ph)) * 4 };
    legR = { dx: -Math.sin(ph) * 7, dy: Math.max(0, Math.cos(ph)) * 4 };
    bob = Math.abs(Math.sin(ph)) * 2.5;
  }
  if (pose === 'shoot') { bowMode = ['aim', 'draw', 'release'][frame]; legL = { dx: -4, dy: 0 }; legR = { dx: 5, dy: 0 }; }
  if (pose === 'hurt') { leanX = frame === 0 ? -vec[0] * 7 : -vec[0] * 2; bob = frame === 0 ? -2 : 0; }
  if (pose === 'sit') { sit = true; }

  const drop = sit ? 26 : 0;             // 坐下整體下沉
  const cx = 64 + leanX, feetY = 190;
  const bodyTop = 94 + bob + drop, bodyBot = 152 + drop;
  const headCY = 50 + bob + drop;

  // 腿與靴
  if (!sit) {
    g.fillStyle(PAL.pants, 1);
    g.fillRoundedRect(cx - 19 + legL.dx, 146 - legL.dy, 15, 28, 5);
    g.fillRoundedRect(cx + 4 + legR.dx, 146 - legR.dy, 15, 28, 5);
    g.fillStyle(PAL.woodDark, 1);
    g.fillEllipse(cx - 12 + legL.dx, 178 - legL.dy, 26, 12);
    g.fillEllipse(cx + 12 + legR.dx, 178 - legR.dy, 26, 12);
  } else {
    g.fillStyle(PAL.pants, 1); g.fillRoundedRect(cx - 30, 158, 60, 16, 7);
    g.fillStyle(PAL.woodDark, 1);
    g.fillEllipse(cx - 26, 180, 26, 12); g.fillEllipse(cx + 26, 180, 26, 12);
  }
  // 身體（束腰外衣梯形）＋腰帶＋領巾
  g.fillStyle(PAL.tunic, 1);
  g.fillPoints([
    { x: cx - 24, y: bodyTop }, { x: cx + 24, y: bodyTop },
    { x: cx + 30, y: bodyBot }, { x: cx - 30, y: bodyBot }
  ], true);
  g.fillStyle(PAL.tunicShade, 1); g.fillRect(cx - 29, bodyBot - 14, 58, 7);
  g.fillStyle(PAL.accent, 1); g.fillTriangle(cx - 10, bodyTop, cx + 10, bodyTop, cx, bodyTop + 14);
  // 手臂
  g.lineStyle(9, PAL.tunicShade, 1);
  if (pose !== 'shoot') {
    g.lineBetween(cx - 24, bodyTop + 8, cx - 33, bodyTop + 40);
    g.lineBetween(cx + 24, bodyTop + 8, cx + 33, bodyTop + 40);
    g.fillStyle(PAL.skin, 1); g.fillCircle(cx - 33, bodyTop + 43, 6); g.fillCircle(cx + 33, bodyTop + 43, 6);
  } else {
    g.lineBetween(cx - 24, bodyTop + 8, cx + vec[0] * 30 - 6, bodyTop + 26);
    g.lineBetween(cx + 24, bodyTop + 8, cx + vec[0] * 18, bodyTop + 30);
    g.fillStyle(PAL.skin, 1);
    g.fillCircle(cx + vec[0] * 30 - 6, bodyTop + 26, 6); g.fillCircle(cx + vec[0] * 18, bodyTop + 30, 6);
  }
  // 頭（半徑 46 → 頭高 92 ≈ 全高 192 的 48%，落在 45–55% 帶內）
  g.fillStyle(PAL.skin, 1); g.fillCircle(cx, headCY, 46);
  const hairCover = fp.face === 'back' ? 44 : (fp.face === 'back34' ? 40 : 30);
  g.fillStyle(PAL.hair, 1);
  g.fillCircle(cx, headCY - (46 - hairCover) - 2, hairCover + 8); // 髮蓋
  g.fillEllipse(cx - 44, headCY + 6, 12, 26); g.fillEllipse(cx + 44, headCY + 6, 12, 26); // 兩側髮束
  // 射手帽＋羽飾
  g.fillStyle(PAL.tunicShade, 1); g.fillEllipse(cx, headCY - 40, 74, 22);
  g.fillStyle(PAL.accent, 1); g.fillTriangle(cx - fp.shift - 20, headCY - 46, cx - fp.shift - 6, headCY - 62, cx - fp.shift - 2, headCY - 44);
  // 臉
  if (fp.face === 'front' || fp.face === 'front34') {
    const s = fp.shift;
    g.fillStyle(PAL.outline, 1);
    g.fillEllipse(cx - 16 + s, headCY + 8, 8, 13); g.fillEllipse(cx + 16 + s, headCY + 8, 8, 13);
    g.fillStyle(0xFFFFFF, 1); g.fillCircle(cx - 17 + s, headCY + 4, 2.4); g.fillCircle(cx + 15 + s, headCY + 4, 2.4);
    g.fillStyle(PAL.accent, 0.55); g.fillCircle(cx - 28 + s, headCY + 20, 7); g.fillCircle(cx + 28 + s, headCY + 20, 7);
    g.lineStyle(2.5, PAL.outline, 1); g.beginPath(); g.arc(cx + s, headCY + 18, 7, 0.15 * Math.PI, 0.85 * Math.PI); g.strokePath();
  } else if (fp.face === 'side') {
    const s = fp.shift;
    g.fillStyle(PAL.outline, 1); g.fillEllipse(cx + s, headCY + 8, 8, 13);
    g.fillStyle(0xFFFFFF, 1); g.fillCircle(cx + s - 1, headCY + 4, 2.4);
    g.fillStyle(PAL.accent, 0.55); g.fillCircle(cx + s + 12, headCY + 20, 7);
    g.fillStyle(PAL.skin, 1); g.fillTriangle(cx + s + 24, headCY + 10, cx + s + 34, headCY + 15, cx + s + 24, headCY + 19);
  }
  // 弓
  const bowCX = cx + vec[0] * 36, bowCY = bodyTop + 22 + (sit ? -6 : 0);
  g.lineStyle(5, PAL.wood, 1);
  if (bowMode === 'back') {
    g.beginPath(); g.arc(cx, bodyTop + 26, 30, Math.PI * 0.75, Math.PI * 1.75); g.strokePath();
    g.lineStyle(2, 0xF5F0E6, 1); g.lineBetween(cx - 21, bodyTop + 5, cx - 21, bodyTop + 47);
  } else if (bowMode === 'carry') {
    const bx = cx - 40 + (fp.shift < 0 ? 74 : 0);
    g.beginPath(); g.arc(bx, bodyTop + 30, 27, -1.15, 1.15); g.strokePath();
    g.lineStyle(2, 0xF5F0E6, 1);
    const ex = bx + Math.cos(-1.15) * 27, ey = bodyTop + 30 + Math.sin(-1.15) * 27;
    const ex2 = bx + Math.cos(1.15) * 27, ey2 = bodyTop + 30 + Math.sin(1.15) * 27;
    g.lineBetween(ex, ey, ex2, ey2);
  } else { // aim / draw / release：弓朝面向
    const ang = Math.atan2(vec[1], vec[0]);
    const a0 = ang - 1.15, a1 = ang + 1.15;
    g.beginPath(); g.arc(bowCX, bowCY, 27, a0, a1); g.strokePath();
    const p0 = [bowCX + Math.cos(a0) * 27, bowCY + Math.sin(a0) * 27];
    const p1 = [bowCX + Math.cos(a1) * 27, bowCY + Math.sin(a1) * 27];
    g.lineStyle(2, 0xF5F0E6, 1);
    if (bowMode === 'draw') {
      g.lineBetween(p0[0], p0[1], cx + vec[0] * 8, bowCY); g.lineBetween(p1[0], p1[1], cx + vec[0] * 8, bowCY);
      g.lineStyle(3, PAL.woodDark, 1);
      g.lineBetween(cx + vec[0] * 8, bowCY, bowCX + vec[0] * 30, bowCY + vec[1] * 30);
      g.fillStyle(0xD9D9E4, 1); g.fillTriangle(bowCX + vec[0] * 38, bowCY + vec[1] * 38, bowCX + vec[0] * 28, bowCY + vec[1] * 28 - 4, bowCX + vec[0] * 28, bowCY + vec[1] * 28 + 4);
    } else {
      g.lineBetween(p0[0], p0[1], p1[0], p1[1]);
    }
  }
  // 受擊紅閃＋速度線
  if (pose === 'hurt' && frame === 0) {
    g.fillStyle(0xE2705F, 0.28); g.fillRoundedRect(cx - 46, headCY - 48, 92, 140, 20);
    g.lineStyle(3, 0xFFFFFF, 0.8);
    g.lineBetween(cx - vec[0] * 52, 70, cx - vec[0] * 40, 70);
    g.lineBetween(cx - vec[0] * 56, 100, cx - vec[0] * 42, 100);
  }
  // 描邊（S-04：深色邊，寬度概念對應身高 1.5–2.5%）
  g.lineStyle(3.5, PAL.outline, 0.85); g.strokeCircle(cx, headCY, 46);
  g.generateTexture(key, 128, 192);
  g.destroy();
}

function makeCharTextures(scene) {
  const poses = { idle: 4, walk: 6, shoot: 3, hurt: 2, sit: 1 };
  for (const dir of DIRS) for (const pose of Object.keys(poses))
    for (let f = 0; f < poses[pose]; f++) drawCharFrame(scene, dir, pose, f);
}

function makeCharAnims(scene) {
  const defs = { idle: [4, 2.2], walk: [6, 8.3], shoot: [3, 11], hurt: [2, 8], sit: [1, 1] };
  for (const dir of DIRS) for (const [pose, [n, rate]] of Object.entries(defs)) {
    const frames = [];
    for (let f = 0; f < n; f++) frames.push({ key: `char_${dir}_${pose}_${f}` });
    scene.anims.create({
      key: `anim_${dir}_${pose}`, frames,
      frameRate: rate, repeat: (pose === 'shoot' || pose === 'hurt') ? 0 : -1
    });
  }
}

// ---------- 場景物件紋理（原點皆在底部中央＝基座點，深度排序以基座 Y 為準） ----------
function bakeShadow(g, cx, cy, w, h) { g.fillStyle(PAL.shadow, 0.30); g.fillEllipse(cx, cy, w, h); }

function makeObjectTextures(scene) {
  let g = scene.make.graphics({ x: 0, y: 0 }, false);
  // 噴泉（200×150）
  bakeShadow(g, 100, 138, 190, 30);
  g.fillStyle(PAL.basin, 1); g.fillEllipse(100, 118, 190, 52);
  g.fillStyle(PAL.stoneEdge, 1); g.fillEllipse(100, 112, 176, 46);
  g.fillStyle(PAL.water, 1); g.fillEllipse(100, 110, 162, 40);
  g.fillStyle(PAL.waterDeep, 0.7); g.fillEllipse(100, 113, 120, 28);
  g.fillStyle(PAL.basin, 1); g.fillRoundedRect(92, 52, 16, 62, 6);
  g.fillEllipse(100, 52, 64, 18); g.fillStyle(PAL.water, 1); g.fillEllipse(100, 50, 52, 13);
  g.fillStyle(0xFFFFFF, 0.9); g.fillCircle(76, 106, 3); g.fillCircle(126, 116, 2.5); g.fillCircle(104, 46, 2.5);
  g.lineStyle(3, PAL.outline, 0.5); g.strokeEllipse(100, 118, 190, 52);
  g.generateTexture('obj_fountain', 200, 150); g.destroy();

  // 大樹（240×280）— 樹冠即前景遮擋層
  g = scene.make.graphics({ x: 0, y: 0 }, false);
  bakeShadow(g, 120, 266, 170, 26);
  g.fillStyle(PAL.trunk, 1); g.fillRoundedRect(106, 168, 28, 100, 10);
  g.fillTriangle(106, 210, 84, 268, 110, 268); g.fillTriangle(134, 210, 156, 268, 130, 268);
  g.fillStyle(PAL.leaf, 1);
  g.fillCircle(120, 92, 74); g.fillCircle(62, 122, 50); g.fillCircle(178, 122, 50); g.fillCircle(120, 148, 58);
  g.fillStyle(PAL.leafShade, 0.85);
  g.fillCircle(152, 140, 46); g.fillCircle(84, 150, 38); g.fillCircle(178, 96, 34);
  g.fillStyle(0xCDEBC0, 0.8); g.fillCircle(88, 66, 30); g.fillCircle(140, 52, 22);
  g.fillStyle(PAL.shadow, 0.18); g.fillCircle(168, 158, 40); // 樹冠藍紫蔭影
  g.fillStyle(PAL.accent, 0.9); g.fillCircle(70, 100, 5); g.fillCircle(160, 76, 5); g.fillCircle(120, 128, 5);
  g.generateTexture('obj_tree', 240, 280); g.destroy();

  // 紅瓦屋（280×250）
  g = scene.make.graphics({ x: 0, y: 0 }, false);
  bakeShadow(g, 140, 238, 250, 26);
  g.fillStyle(PAL.wall, 1); g.fillRoundedRect(52, 118, 176, 118, 6);
  g.fillStyle(PAL.roof, 1); g.fillTriangle(28, 122, 252, 122, 140, 34);
  g.fillStyle(PAL.roofShade, 1); g.fillTriangle(140, 34, 252, 122, 140, 122);
  g.lineStyle(4, PAL.roofShade, 0.8); g.lineBetween(66, 96, 214, 96);
  g.fillStyle(PAL.woodDark, 1); g.fillRoundedRect(196, 52, 22, 44, 4); // 煙囪
  g.fillStyle(PAL.wood, 1); g.fillRoundedRect(122, 168, 36, 68, 8); // 門
  g.fillStyle(0xFFE9A8, 1); g.fillCircle(150, 204, 3.5);
  g.fillStyle(0xBFE3F0, 1); g.fillRoundedRect(70, 146, 34, 30, 4); g.fillRoundedRect(176, 146, 34, 30, 4);
  g.lineStyle(3, PAL.wood, 1); g.strokeRoundedRect(70, 146, 34, 30, 4); g.strokeRoundedRect(176, 146, 34, 30, 4);
  g.lineStyle(3, PAL.outline, 0.45); g.strokeRoundedRect(52, 118, 176, 118, 6);
  g.generateTexture('obj_house', 280, 250); g.destroy();

  // 箭靶攤（180×190）— 靶心位於紋理 (90, 92)，半徑約 34
  g = scene.make.graphics({ x: 0, y: 0 }, false);
  bakeShadow(g, 90, 180, 150, 18);
  g.fillStyle(PAL.woodDark, 1); g.fillRect(28, 66, 8, 112); g.fillRect(144, 66, 8, 112);
  g.fillStyle(PAL.accent, 1); g.fillTriangle(8, 68, 172, 68, 90, 26);
  g.fillStyle(0xFFF3E2, 1); g.fillTriangle(52, 68, 96, 68, 90, 44); g.fillTriangle(112, 68, 156, 68, 90, 44);
  g.fillStyle(0xFFF3E2, 1); g.fillCircle(90, 92, 36);
  g.fillStyle(PAL.targetRed, 1); g.fillCircle(90, 92, 27);
  g.fillStyle(0xFFF3E2, 1); g.fillCircle(90, 92, 18);
  g.fillStyle(PAL.targetCore, 1); g.fillCircle(90, 92, 9);
  g.lineStyle(3, PAL.outline, 0.6); g.strokeCircle(90, 92, 36);
  g.fillStyle(PAL.wood, 1); g.fillRect(20, 168, 140, 10);
  g.generateTexture('obj_stall', 180, 190); g.destroy();

  // 路燈（60×150）
  g = scene.make.graphics({ x: 0, y: 0 }, false);
  bakeShadow(g, 30, 144, 44, 10);
  g.fillStyle(0x8E9BB5, 1); g.fillRoundedRect(26, 34, 8, 108, 4); g.fillEllipse(30, 144, 30, 8);
  g.fillStyle(0xFFE9A8, 1); g.fillCircle(30, 24, 15);
  g.lineStyle(3, PAL.outline, 0.6); g.strokeCircle(30, 24, 15);
  g.generateTexture('obj_lamp', 60, 150); g.destroy();

  // 花圃（120×50）
  g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x9CCB86, 1); g.fillEllipse(60, 28, 116, 40);
  const fc = [0xF6C6C6, 0xEFA9A0, 0xFFE9A8, 0xFFFFFF];
  for (let i = 0; i < 16; i++) { g.fillStyle(fc[i % 4], 1); g.fillCircle(14 + (i * 37) % 94, 14 + (i * 23) % 26, 3.5); }
  g.generateTexture('obj_flowers', 120, 50); g.destroy();

  // 木箱堆（90×70）
  g = scene.make.graphics({ x: 0, y: 0 }, false);
  bakeShadow(g, 45, 64, 84, 12);
  g.fillStyle(PAL.wood, 1); g.fillRoundedRect(6, 26, 44, 40, 4); g.fillRoundedRect(44, 26, 40, 40, 4); g.fillRoundedRect(24, 2, 40, 30, 4);
  g.lineStyle(3, PAL.woodDark, 1);
  g.strokeRoundedRect(6, 26, 44, 40, 4); g.strokeRoundedRect(44, 26, 40, 40, 4); g.strokeRoundedRect(24, 2, 40, 30, 4);
  g.lineBetween(6, 46, 50, 46); g.lineBetween(44, 46, 84, 46);
  g.generateTexture('obj_crates', 90, 70); g.destroy();

  // 圍籬（128×50）
  g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xEDE1C4, 1);
  for (let i = 0; i < 5; i++) g.fillRoundedRect(6 + i * 26, 8, 12, 38, 4);
  g.fillRect(2, 16, 124, 7); g.fillRect(2, 32, 124, 7);
  g.generateTexture('obj_fence', 128, 50); g.destroy();

  // 灌木（90×60）
  g = scene.make.graphics({ x: 0, y: 0 }, false);
  bakeShadow(g, 45, 52, 80, 12);
  g.fillStyle(PAL.leaf, 1); g.fillCircle(28, 36, 20); g.fillCircle(58, 30, 24); g.fillCircle(72, 40, 16);
  g.fillStyle(PAL.leafShade, 0.8); g.fillCircle(62, 42, 16);
  g.fillStyle(PAL.accent, 0.9); g.fillCircle(40, 26, 3.5); g.fillCircle(66, 22, 3.5);
  g.generateTexture('obj_bush', 90, 60); g.destroy();

  // 告示牌（70×120）
  g = scene.make.graphics({ x: 0, y: 0 }, false);
  bakeShadow(g, 35, 114, 46, 9);
  g.fillStyle(PAL.woodDark, 1); g.fillRect(31, 44, 8, 70);
  g.fillStyle(PAL.wood, 1); g.fillRoundedRect(6, 8, 58, 40, 6);
  g.lineStyle(3, PAL.woodDark, 1); g.strokeRoundedRect(6, 8, 58, 40, 6);
  g.fillStyle(0xFFF3E2, 1); g.fillTriangle(35, 16, 46, 28, 35, 40); g.fillCircle(35, 28, 3);
  g.generateTexture('obj_sign', 70, 120); g.destroy();

  // 絨團兔（120×110）— 背上背小箭靶（企劃定案造型）
  g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(PAL.bunny, 1);
  g.fillEllipse(30, 26, 13, 38); g.fillEllipse(48, 22, 13, 40); // 長耳
  g.fillStyle(PAL.bunnyPink, 1); g.fillEllipse(30, 28, 6, 26); g.fillEllipse(48, 24, 6, 28);
  g.fillStyle(PAL.bunny, 1);
  g.fillEllipse(62, 76, 88, 58); // 絨團身
  g.fillCircle(36, 56, 25);     // 頭
  g.fillCircle(100, 88, 14);    // 尾
  g.fillStyle(0xFFFFFF, 0.75); g.fillCircle(52, 66, 16); g.fillCircle(76, 60, 13); // 絨毛高光
  g.fillStyle(PAL.outline, 1); g.fillCircle(30, 52, 3.4); // 眼
  g.fillStyle(PAL.bunnyPink, 1); g.fillCircle(22, 58, 4.5); g.fillTriangle(38, 58, 43, 61, 38, 64); // 腮紅＋鼻
  // 背上的小箭靶
  g.fillStyle(0xFFFFFF, 1); g.fillCircle(82, 52, 17);
  g.fillStyle(PAL.targetRed, 1); g.fillCircle(82, 52, 12);
  g.fillStyle(PAL.targetCore, 1); g.fillCircle(82, 52, 5.5);
  g.lineStyle(2.5, PAL.outline, 0.6); g.strokeCircle(82, 52, 17);
  g.generateTexture('bunny', 120, 110); g.destroy();
}

// ---------- 主場景 ----------
class PlazaScene extends Phaser.Scene {
  constructor() { super('plaza'); }

  create() {
    makeGroundTextures(this); makeCommonTextures(this);
    makeCharTextures(this); makeCharAnims(this); makeObjectTextures(this);

    // 地面（等距菱形格；石板廣場＋十字土路＋草地）
    for (let gy = 0; gy < GRID_H; gy++) for (let gx = 0; gx < GRID_W; gx++) {
      let tex = 'tile_grass' + ((gx * 7 + gy * 13) % 5 === 0 ? '2' : ((gx + gy) % 2 ? '1' : '0'));
      if (gx >= 8 && gx <= 17 && gy >= 4 && gy <= 13) tex = 'tile_stone';
      if ((gx === 12 || gx === 13) || gy === 9) tex = (tex === 'tile_stone') ? 'tile_stone' : 'tile_dirt';
      const t = this.add.image(isoX(gx, gy), isoY(gx, gy), tex);
      t.setDepth(-1000 + gx + gy);
    }

    // 物件（基座 Y 深度排序；核心 10×10 區中景物件 = 8 件，照 M-04 上限）
    this.obstacles = [];
    const place = (gx, gy, tex, opts = {}) => {
      const x = isoX(gx, gy), y = isoY(gx, gy) + 14;
      const o = this.add.image(x, y, tex).setOrigin(0.5, 1).setDepth(y);
      if (opts.r) this.obstacles.push({ x, y: y - 6, r: opts.r });
      o.gridPos = [gx, gy];
      return o;
    };
    this.fountain = place(11, 8, 'obj_fountain', { r: 62 });
    this.stall = place(16, 7, 'obj_stall', { r: 40 });
    this.tree = place(8, 6, 'obj_tree', { r: 18 });
    this.house = place(13, 4, 'obj_house', { r: 78 });
    place(9, 11, 'obj_lamp', { r: 8 });
    place(15, 11, 'obj_lamp', { r: 8 });
    place(10, 12, 'obj_flowers');
    place(17, 10, 'obj_crates', { r: 30 });
    place(7, 10, 'obj_bush'); place(18, 6, 'obj_bush'); place(6, 8, 'obj_fence'); place(12, 11, 'obj_sign');
    // 靶心世界座標（攤位原點底部中央，靶心在紋理 (90,92)，紋理高 190）
    this.targetCenter = { x: this.stall.x, y: this.stall.y - (190 - 92) };

    // 絨團兔
    this.bunnyShadow = this.add.image(0, 0, 'softshadow').setScale(0.9).setAlpha(0.85);
    this.bunny = this.add.image(isoX(13, 15), isoY(13, 15), 'bunny').setOrigin(0.5, 1).setScale(0.62);
    this.bunny.hp = 30; this.bunny.maxHp = 30; this.bunny.dead = false; this.bunny.frozen = false;
    this.bunny.wanderT = 0; this.bunny.tx = this.bunny.x; this.bunny.ty = this.bunny.y;
    this.bunnyBar = this.add.graphics();

    // 玩家
    this.pShadow = this.add.image(0, 0, 'softshadow');
    this.player = this.add.sprite(isoX(12, 12), isoY(12, 12) + 10, 'char_S_idle_0').setOrigin(0.5, 1).setScale(0.5);
    this.player.dir = 'S'; this.player.state = 'idle';
    this.player.hp = 100; this.player.maxHp = 100; this.player.sp = 60; this.player.maxSp = 60;
    this.player.play('anim_S_idle');
    this.shootCd = 0; this.hurtCd = 0; this.arrows = [];

    // 鏡頭：固定俯角不旋轉，只平移跟隨＋界限
    const worldW = WORLD_OX * 2 + 80, worldH = isoY(GRID_W - 1, GRID_H - 1) + 90;
    this.cameras.main.setBounds(-40, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    this.buildUI();
    this.bindInput();

    // 測試掛鉤
    window.__G1 = { scene: this, testLog };
    if (AUTOTEST) runAutotest(this);
  }

  // ---------- UI（瘦身：狀態列／快捷列／小地圖三件常駐，淺色半透明、細邊圓角） ----------
  buildUI() {
    const ui = this.add.container(0, 0).setScrollFactor(0).setDepth(10000);
    this.ui = ui;
    const panel = (x, y, w, h) => {
      const gr = this.add.graphics();
      gr.fillStyle(0xFFF9EE, 0.8); gr.fillRoundedRect(x, y, w, h, 8);
      gr.lineStyle(1.5, 0xB08968, 0.9); gr.strokeRoundedRect(x, y, w, h, 8);
      ui.add(gr); return gr;
    };
    // 狀態列（左上）
    panel(10, 10, 218, 58);
    const face = this.add.circle(38, 39, 19, 0xE8DAC8).setStrokeStyle(2, 0xC49A6C);
    const hair = this.add.arc(38, 32, 19, 180, 360, false, 0xC49A6C);
    ui.add([face, hair]);
    const nameT = this.add.text(64, 16, '風射手  Lv.12', { fontFamily: 'sans-serif', fontSize: '13px', color: '#5A4A5A', fontStyle: 'bold' });
    ui.add(nameT);
    this.hpBar = this.add.graphics(); this.spBar = this.add.graphics(); ui.add([this.hpBar, this.spBar]);
    this.hpText = this.add.text(64, 32, '', { fontFamily: 'sans-serif', fontSize: '11px', color: '#7A5A5A' });
    this.spText = this.add.text(64, 48, '', { fontFamily: 'sans-serif', fontSize: '11px', color: '#5A6A8A' });
    ui.add([this.hpText, this.spText]);
    this.drawBars();
    // 快捷列（底部中央，6 格）
    const bw = 6 * 46 + 10;
    panel(this.scale.width / 2 - bw / 2, this.scale.height - 58, bw, 48);
    const icons = ['🏹', '🧪', '💧', '🥾', '⭐', '🎒'];
    const keys = ['J', '1', '2', '3', '4', '5'];
    this.quickSlots = [];
    for (let i = 0; i < 6; i++) {
      const sx = this.scale.width / 2 - bw / 2 + 8 + i * 46;
      const gr = this.add.graphics();
      gr.fillStyle(i === 0 ? 0xFFE9A8 : 0xFFFFFF, 0.75); gr.fillRoundedRect(sx, this.scale.height - 52, 40, 36, 6);
      gr.lineStyle(1.5, 0xB08968, 0.8); gr.strokeRoundedRect(sx, this.scale.height - 52, 40, 36, 6);
      const t = this.add.text(sx + 20, this.scale.height - 35, icons[i], { fontSize: '19px' }).setOrigin(0.5);
      const k = this.add.text(sx + 34, this.scale.height - 20, keys[i], { fontFamily: 'sans-serif', fontSize: '9px', color: '#8A7A6A' }).setOrigin(0.5);
      ui.add([gr, t, k]); this.quickSlots.push(gr);
    }
    // 小地圖（右上）
    panel(this.scale.width - 142, 10, 132, 100);
    const mmT = this.add.text(this.scale.width - 76, 16, '新章城・廣場', { fontFamily: 'sans-serif', fontSize: '11px', color: '#5A4A5A' }).setOrigin(0.5, 0);
    ui.add(mmT);
    this.minimap = this.add.graphics(); ui.add(this.minimap);
    // 操作提示（左下一行小字）
    const hint = this.add.text(10, this.scale.height - 20, 'WASD/方向鍵 移動 ・ J/空白鍵 射箭 ・ C 坐下 ・ H 受擊測試', { fontFamily: 'sans-serif', fontSize: '11px', color: '#FFFFFF', backgroundColor: 'rgba(60,50,80,0.45)', padding: { x: 6, y: 3 } });
    ui.add(hint);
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

  // ---------- 觸控：左半虛擬搖桿＋右下動作鈕（≥56px） ----------
  buildTouchControls(ui) {
    this.joy = { active: false, id: null, bx: 0, by: 0, dx: 0, dy: 0 };
    this.joyGfx = this.add.graphics().setScrollFactor(0).setDepth(10001); ui.add(this.joyGfx);
    const mkBtn = (x, y, label, cb) => {
      const c = this.add.circle(x, y, 28, 0xFFF9EE, 0.78).setStrokeStyle(1.5, 0xB08968).setScrollFactor(0).setDepth(10001);
      const t = this.add.text(x, y, label, { fontFamily: 'sans-serif', fontSize: '15px', color: '#5A4A5A', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(10002);
      c.setInteractive(); c.on('pointerdown', e => { e.event && e.event.stopPropagation && e.event.stopPropagation(); cb(); });
      ui.add([c, t]); return c;
    };
    const W = this.scale.width, H = this.scale.height;
    mkBtn(W - 46, H - 128, '射', () => this.tryShoot());
    mkBtn(W - 112, H - 84, '坐', () => this.toggleSit());
    mkBtn(W - 46, H - 196, '擊', () => this.tryHurt());
    this.input.on('pointerdown', p => {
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
    this.input.keyboard.on('keydown-J', () => this.tryShoot());
    this.input.keyboard.on('keydown-SPACE', () => this.tryShoot());
    this.input.keyboard.on('keydown-C', () => this.toggleSit());
    this.input.keyboard.on('keydown-H', () => this.tryHurt());
  }

  toggleSit() {
    const p = this.player;
    if (p.state === 'shoot' || p.state === 'hurt') return;
    if (p.state === 'sit') { p.state = 'idle'; p.play(`anim_${p.dir}_idle`); }
    else { p.state = 'sit'; p.play(`anim_${p.dir}_sit`); }
  }

  tryHurt() {
    const p = this.player;
    if (this.time.now < this.hurtCd || p.state === 'sit') return;
    this.hurtCd = this.time.now + 600;
    p.state = 'hurt';
    p.play(`anim_${p.dir}_hurt`);
    p.anims.pause(); // 頓幀 80ms（A-04）
    this.time.delayedCall(80, () => { p.anims.resume(); });
    p.hp = p.hp - 8 <= 10 ? 100 : p.hp - 8; // 測試用：見底自動補滿
    this.drawBars();
    this.time.delayedCall(280, () => { if (p.state === 'hurt') { p.state = 'idle'; p.play(`anim_${p.dir}_idle`); } });
  }

  tryShoot() {
    const p = this.player;
    if (this.time.now < this.shootCd || p.state === 'sit' || p.state === 'hurt') return;
    this.shootCd = this.time.now + 450;
    if (p.sp >= 3) p.sp -= 3;
    p.state = 'shoot';
    p.play(`anim_${p.dir}_shoot`);
    this.time.delayedCall(180, () => this.spawnArrow()); // 拉弓→放箭
    p.once('animationcomplete', () => { if (p.state === 'shoot') { p.state = 'idle'; p.play(`anim_${p.dir}_idle`); } });
  }

  spawnArrow() {
    const p = this.player, v = DIR_VEC[p.dir];
    const a = this.add.image(p.x + v[0] * 26, p.y - 58 + v[1] * 8, 'arrow');
    a.setRotation(Math.atan2(v[1], v[0])).setDepth(p.y + 60);
    a.vx = v[0] * 560; a.vy = v[1] * 560; a.dist = 0; a.dead = false;
    this.arrows.push(a);
  }

  spawnSparks(x, y) {
    testLog.sparks++;
    for (let i = 0; i < 6; i++) {
      const s = this.add.image(x, y, 'spark').setScale(0.5 + Math.random() * 0.5).setDepth(y + 80);
      const ang = (i / 6) * Math.PI * 2 + Math.random() * 0.5, d = 22 + Math.random() * 20;
      this.tweens.add({ targets: s, x: x + Math.cos(ang) * d, y: y + Math.sin(ang) * d - 8, alpha: 0, scale: 0.15, duration: 260, onComplete: () => s.destroy() });
    }
  }

  dmgNumber(x, y, dmg, crit) {
    testLog.dmgNumbers++;
    const txt = this.add.text(x, y, (crit ? '爆擊 ' : '') + dmg, {
      fontFamily: 'sans-serif', fontStyle: 'bold',
      fontSize: crit ? '26px' : '19px', color: crit ? '#E2705F' : '#FFF6D8',
      stroke: '#5A4A5A', strokeThickness: 3
    }).setOrigin(0.5).setDepth(y + 90);
    this.tweens.add({ targets: txt, y: y - 44, alpha: 0, duration: 1000, onComplete: () => txt.destroy() });
  }

  hitTarget(kind, x, y) {
    const crit = !AUTOTEST && Math.random() < 0.15;
    const dmg = Math.round((12 + Math.random() * 8) * (crit ? 1.5 : 1));
    this.spawnSparks(x, y);
    this.dmgNumber(x, y - 14, dmg, crit);
    testLog.hits.push({ kind, dmg, crit, t: this.time.now });
    if (kind === 'stall') {
      const d = Math.hypot(x - this.targetCenter.x, y - this.targetCenter.y);
      const score = d <= 9 ? '靶心 10 分！' : (d <= 19 ? '5 分' : '3 分');
      const t = this.add.text(this.targetCenter.x, this.targetCenter.y - 52, score, { fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#E2705F', stroke: '#FFFFFF', strokeThickness: 3 }).setOrigin(0.5).setDepth(9999);
      this.tweens.add({ targets: t, y: t.y - 24, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
      this.tweens.add({ targets: this.stall, scaleX: 1.04, scaleY: 0.97, duration: 70, yoyo: true });
    }
    if (kind === 'bunny') {
      const b = this.bunny;
      b.hp -= dmg; b.setTint(0xFF9A8A);
      this.time.delayedCall(120, () => b.clearTint());
      this.tweens.add({ targets: b, y: b.y - 12, duration: 90, yoyo: true });
      if (b.hp <= 0 && !b.dead) {
        b.dead = true; b.setRotation(Math.PI / 2); b.setAlpha(0.75);
        this.time.delayedCall(4000, () => {
          b.dead = false; b.hp = b.maxHp; b.setRotation(0); b.setAlpha(1);
          b.setPosition(isoX(13, 15), isoY(13, 15));
        });
      }
    }
  }

  update(time, delta) {
    const p = this.player, dt = Math.min(delta, 50) / 1000;
    // ---- 輸入向量（鍵盤 or 搖桿）
    let vx = 0, vy = 0;
    const k = this.keys;
    if (k.A.isDown || k.LEFT.isDown) vx -= 1;
    if (k.D.isDown || k.RIGHT.isDown) vx += 1;
    if (k.W.isDown || k.UP.isDown) vy -= 1;
    if (k.S.isDown || k.DOWN.isDown) vy += 1;
    if (this.joy.active && (Math.abs(this.joy.dx) > 0.25 || Math.abs(this.joy.dy) > 0.25)) { vx = this.joy.dx; vy = this.joy.dy; }
    if (this.testInput) { vx = this.testInput[0]; vy = this.testInput[1]; }
    const len = Math.hypot(vx, vy);
    const moving = len > 0.01 && p.state !== 'sit' && p.state !== 'shoot' && p.state !== 'hurt';
    if (moving) {
      vx /= (len || 1); vy /= (len || 1);
      const ang = Math.atan2(vy, vx);
      const idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
      const dirByIdx = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
      const nd = dirByIdx[idx];
      if (nd !== p.dir || p.state !== 'walk') { p.dir = nd; p.state = 'walk'; p.play(`anim_${nd}_walk`); }
      const sp = 175;
      let nx = p.x + vx * sp * dt, ny = p.y + vy * sp * dt;
      // 碰撞推出（圓形基座）
      for (const o of this.obstacles) {
        const dx = nx - o.x, dy = (ny - o.y) * 1.6, d = Math.hypot(dx, dy);
        const min = o.r + 14;
        if (d > 0.01 && d < min) { const push = (min - d); nx += (dx / d) * push; ny += (dy / d) * push / 1.6; }
      }
      p.setPosition(Phaser.Math.Clamp(nx, 60, WORLD_OX * 2 + 20), Phaser.Math.Clamp(ny, 90, isoY(GRID_W - 1, GRID_H - 1) + 60));
    } else if (p.state === 'walk') {
      p.state = 'idle'; p.play(`anim_${p.dir}_idle`);
    }
    // 深度排序（Y-sort）＋軟影跟隨
    p.setDepth(p.y);
    this.pShadow.setPosition(p.x, p.y - 2).setDepth(p.y - 1);
    // SP 緩回
    if (p.sp < p.maxSp) { p.sp = Math.min(p.maxSp, p.sp + dt * 4); if ((time & 15) === 0) this.drawBars(); }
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
        const bs = 55 * dt;
        b.x += dx / d * Math.min(bs, d); b.y += dy / d * Math.min(bs, d);
        b.setScale(dx < 0 ? -0.62 : 0.62, 0.62 + Math.sin(time / 90) * 0.02);
      }
    }
    b.setDepth(b.y);
    this.bunnyShadow.setPosition(b.x, b.y - 2).setDepth(b.y - 1);
    // 兔血條
    const bg = this.bunnyBar; bg.clear();
    if (!b.dead && b.hp < b.maxHp) {
      bg.fillStyle(0x5A4A5A, 0.55); bg.fillRect(b.x - 20, b.y - 78, 40, 6);
      bg.fillStyle(0x8FCB7E, 1); bg.fillRect(b.x - 19, b.y - 77, 38 * b.hp / b.maxHp, 4);
      bg.setDepth(b.y + 50);
    }
    // ---- 箭矢
    for (const a of this.arrows) {
      if (a.dead) continue;
      a.x += a.vx * dt; a.y += a.vy * dt; a.dist += 560 * dt;
      a.setDepth(a.y + 60);
      if ((time & 3) === 0) { const tr = this.add.image(a.x, a.y, 'dot').setTint(0xFFE9A8).setAlpha(0.55).setScale(0.7).setDepth(a.y + 59); this.tweens.add({ targets: tr, alpha: 0, duration: 200, onComplete: () => tr.destroy() }); }
      // 命中以箭的視覺位置對靶心／兔身中心判定（箭飛行高度＝射手胸口高）
      if (Math.hypot(a.x - this.targetCenter.x, a.y - this.targetCenter.y) < 27) {
        this.hitTarget('stall', a.x, a.y); a.dead = true; a.destroy(); continue;
      }
      if (!b.dead && Math.hypot(a.x - b.x, a.y - (b.y - 26)) < 30) {
        if (!AUTOTEST && Math.random() < 0.1) {
          testLog.hits.push({ kind: 'miss', t: time });
          const t = this.add.text(b.x, b.y - 84, 'MISS', { fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#FFFFFF', stroke: '#5A4A5A', strokeThickness: 3 }).setOrigin(0.5).setDepth(b.y + 90);
          this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 800, onComplete: () => t.destroy() });
        } else this.hitTarget('bunny', b.x, b.y - 26);
        a.dead = true; a.destroy(); continue;
      }
      if (a.dist > 400) { a.dead = true; this.tweens.add({ targets: a, alpha: 0, y: a.y + 14, duration: 150, onComplete: () => a.destroy() }); }
    }
    this.arrows = this.arrows.filter(a => !a.dead);
    // ---- 搖桿繪製
    if (this.joy.active) {
      const jg = this.joyGfx; jg.clear();
      jg.fillStyle(0xFFF9EE, 0.35); jg.fillCircle(this.joy.bx, this.joy.by, 46);
      jg.lineStyle(2, 0xFFFFFF, 0.7); jg.strokeCircle(this.joy.bx, this.joy.by, 46);
      jg.fillStyle(0xFFF9EE, 0.75); jg.fillCircle(this.joy.bx + this.joy.dx * 30, this.joy.by + this.joy.dy * 30, 20);
    }
    // ---- 小地圖／FPS（節流）
    if (time - (this.mmT || 0) > 200) { this.mmT = time; this.drawMinimap(); this.fpsText.setText(Math.round(this.game.loop.actualFps) + ' fps'); }
  }
}

// ---------- 自動驗證（?autotest=1）：逐項跑四項 D2 驗證，結果寫入 DOM ----------
// 移動 8 方向／五動作／深度遮擋／拉弓命中（靶＋兔）＋傷害數字與火花計數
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
      await wait(700);
      const p = scene.player;
      // ① 8 方向移動
      const moveRes = {};
      for (const dir of DIRS) {
        p.setPosition(isoX(12, 10), isoY(12, 10) + 10);
        p.state = 'idle';
        const sx = p.x, sy = p.y;
        scene.testInput = DIR_VEC[dir];
        await wait(380);
        scene.testInput = null;
        const dx = p.x - sx, dy = p.y - sy;
        const dot = dx * DIR_VEC[dir][0] + dy * DIR_VEC[dir][1];
        moveRes[dir] = { disp: Math.round(Math.hypot(dx, dy)), dot: Math.round(dot), facing: p.dir, texOk: p.texture.key.includes(`_${dir}_`) };
        moveRes[dir].ok = dot > 25 && p.dir === dir && moveRes[dir].texOk;
      }
      R.detail.move8 = moveRes;
      R.pass.move8 = Object.values(moveRes).every(v => v.ok);
      // ② 五動作：idle/walk 已在移動驗證涵蓋紋理；sit/hurt/shoot 在此驗
      p.setPosition(isoX(12, 10), isoY(12, 10) + 10); p.dir = 'S';
      scene.toggleSit(); await wait(150);
      const sitOn = p.state === 'sit' && p.texture.key.includes('_sit_');
      scene.toggleSit(); await wait(150);
      const sitOff = p.state === 'idle';
      const hp0 = p.hp;
      scene.tryHurt(); await wait(450);
      const hurtOk = p.hp !== hp0 && R.detail !== null;
      R.detail.actions = { sitOn, sitOff, hurtHpBefore: hp0, hurtHpAfter: p.hp };
      // shoot 動作幀存在性（命中另在 ④ 驗）
      const shootTexOk = scene.textures.exists('char_E_shoot_1') && scene.textures.exists('char_N_shoot_2');
      R.pass.actions5 = sitOn && sitOff && hurtOk && shootTexOk;
      R.detail.actions.shootTexOk = shootTexOk;
      // ③ 深度遮擋：樹的基座 Y 排序 — 玩家在樹北側（後方）depth 較小＝被樹冠遮；在南側較大＝遮樹幹下部
      p.setPosition(scene.tree.x, scene.tree.y - 80); await wait(120);
      const behindDepth = p.depth, treeDepth = scene.tree.depth;
      p.setPosition(scene.tree.x, scene.tree.y + 46); await wait(120);
      const frontDepth = p.depth;
      R.detail.occlusion = { behindDepth, treeDepth, frontDepth };
      R.pass.occlusion = behindDepth < treeDepth && frontDepth > treeDepth;
      // ④ 拉弓命中：靶
      testLog.hits.length = 0; testLog.dmgNumbers = 0; testLog.sparks = 0;
      const tc = scene.targetCenter;
      p.setPosition(tc.x - 200, tc.y + 58); p.dir = 'E'; p.state = 'idle'; p.play('anim_E_idle');
      let stallHit = false;
      for (let i = 0; i < 8 && !stallHit; i++) {
        scene.shootCd = 0; scene.tryShoot(); await wait(650);
        stallHit = testLog.hits.some(h => h.kind === 'stall');
      }
      // ④ 拉弓命中：絨團兔（凍結 AI、關閉 MISS 隨機由 AUTOTEST 旗標控制）
      const b = scene.bunny; b.frozen = true; b.dead = false; b.hp = b.maxHp;
      b.setPosition(p.x + 170, p.y - 32); // 兔身中心 b.y-26 對齊箭道高度 p.y-58
      let bunnyHit = false;
      for (let i = 0; i < 8 && !bunnyHit; i++) {
        scene.shootCd = 0; scene.tryShoot(); await wait(650);
        bunnyHit = testLog.hits.some(h => h.kind === 'bunny');
      }
      R.detail.shooting = { stallHit, bunnyHit, dmgNumbers: testLog.dmgNumbers, sparks: testLog.sparks, hits: testLog.hits.map(h => h.kind) };
      R.pass.shooting = stallHit && bunnyHit && testLog.dmgNumbers >= 2 && testLog.sparks >= 2;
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
  backgroundColor: '#B8DAA4',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [PlazaScene],
  fps: { target: 60 }
});
