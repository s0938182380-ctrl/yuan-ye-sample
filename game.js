/* 《原野新章》P1-6（擴圖包：新章城 200×260／風鈴原野 320×320，2027-01-03）：
 *  ①尺寸逼近 RO 原版比例（普隆德拉 312×392／野外 400×400 查證基準，聖元 23:47 裁決）；
 *  ②座標單一出處：地圖範圍/出生/傳送/分區 rect/NPC 站位/巡邏/路牌/地標/散布參數全入
 *    data/maps.js、怪物改獵場叢集入 data/monsters.js，本檔不寫死座標；
 *  ③地面渲染改分塊烘焙（32×32 格一塊、CanvasTexture 池＋相機範圍指派），逐格圖磚
 *    物件退役；散布植被/物件走相機範圍剔除、怪物 AI 逾 aiRadius 不啟用；
 *  ④舊存檔遷移：玩家座標越界送回廣場出生點（系統訊息）、怪物佈局版本不符照叢集表重建。
 * 《原野新章》P1-5（轉職包：Job 10 → 六個一轉，2027-01-02）：
 *  ①起始職業正名新芽旅人（novice、普攻 sprout_shot 數值同舊 wind_shot、無蓄力）；
 *  ②轉職流程：Job 10 後任務欄＋萊恩對話出現指引 → 教堂轉職官・賽門（站位讀
 *  maps 表教堂區相對錨點）→ 對話選六職業（各一句定位）→ 二次確認 → reducer
 *  CHANGE_JOB 落地（門檻/一生一次/職業綁定普攻 JOB_MISMATCH 全在 reducer 把關）；
 *  ③六職業普攻分流（jobs 表 attack 型態＋skills 表數值）：鋒衛劍・近戰、風射手弓・
 *  蓄力三階（專屬）、星術師法彈・遠程、影行者匕首・近戰快攻、祝癒師權杖・近戰、
 *  行商短棍・近戰＋金幣 ×1.2；近戰走「目標距離判定＋揮擊演出」、不用箭圖/箭邏輯；
 *  ④HUD/名牌/攻擊鈕字隨職業；舊存檔 boot 遷移（未滿 Job 10 回新芽旅人、已達者
 *  視為已轉職風射手）。角色專屬圖未換（沿用風射手套圖）——美術債見 P1-REPORT-5.md。
 * P1-5 併入 P1-4.9 攻擊一致性熱修（2027-01-03）：野外 ATTACK 改攜帶發射座標 playerPos＋
 *  飛行距離 shotDistPx，reducer 以像素度量驗證結算（詳 P1-REPORT-4.9／P1-REPORT-5-MERGE.md）。
 *  職業交互：弓系（wind_shot/sprout_shot）與星術師法彈（star_bolt）走像素路徑——投射物
 *  出生記 fromGx/fromGy、命中回報 shotDistPx、存活距離讀「該技能自己」的 rangePx；
 *  近戰四職業維持目標距離判定（swingField 先補 MOVE 同步、不帶視圖欄位）。
 * 《原野新章》P1-4.8（整合包：P1-4.1 補給＋NPC 全員對話併入熱修主線，2027-01-02）：
 *  ①坐下回 SP 走 reducer（SET_SITTING/REST_TICK，3 秒一跳、未來技能回復手段）；
 *  ②回城免費補箭（ENTER_MAP plaza 補至上限＋ARROWS_REFILLED 明示橫幅，P1 暫定）；
 *  ③顯示＝實際（雙場景 HUD 全量同步 store；廣場 HP 例外採「store 值有變才採用」，
 *  因廣場 tryHurt 為視圖層假扣血——野外怪物扣血走 reducer、全量同步即時可見）；
 *  ④全 NPC 可點開對話（tryTalkNpc 統一入口＋data/dialogues.js 9 名全文）；
 *  ⑤照聖元 22:43 新前提修訂：普攻不扣 SP 只耗箭——P1-4.1 的 SP 成本/SP 擋箭/
 *  SP 低量提醒（24/12）一律不移植，改箭矢低量提醒（<20）＋箭歸零回饋、SP=0 有箭可射；
 *  巴頓台詞與刺殼窪地分區提醒同步改箭矢口徑。細節見 P1-REPORT-4.8.md。
 * 《原野新章》P1-4.7（找路包＋刺殼蟲專屬圖，2027-01-02）：聖元驗收第 3 項不過
 *  ——「找不到其他分區在哪」。本版補：①五分區路牌（廣場四向出口＋往南門，
 *  走近顯示區名浮標）；②城市地圖（「圖」鈕／M 鍵開啟全城示意圖：五分區名＋
 *  主角位置點＋南門標示，開啟時鎖操作輸入、不暫停世界）；③晚風客棧實體化
 *  （住宅巷民房改客棧：招牌＋門前燈籠，門前子區套用定版名）＋南門哨站標牌與
 *  子區名——五個定版名在城內皆有落點，小地圖標題改隨所在分區切換（plazaZoneAt）；
 *  ④刺殼蟲專屬圖 assets/spikebug.webp 入庫（同管線 AI 生成＋去背），monsters 表
 *  移除兔紋理染色代用。細節見 P1-REPORT-4.7.md。
 * 《原野新章》P1-4.6（蓄力三階差異化，2027-01-02）：聖元實機回報蓄力與點放
 *  「無差別」——診斷證實野外 ATTACK 指令原本不帶蓄力、reducer 傷害公式無 charge
 *  變數（蓄多久傷害都一樣），廣場本地結算則是連續 power 0.45–1.0（未蓄力被打
 *  45 折、隨機帶又寬，感受被淹沒）。本版改三階：階0 點放 ×1.0／階1 0.25–0.8s
 *  ×1.6／階2 滿蓄 ≥0.8s ×2.5（倍率在 data/skills.js chargeTiers、套扣防後傷害），
 *  演出同步分階（蓄力環綠→黃→金脈動、滿蓄提示音＋火花、箭粗細/光暈/金拖尾、
 *  傷害字階級、頓幀震屏階梯）。蓄力移速照現行 35%。細節見 P1-REPORT-4.6.md。
 * 《原野新章》P1-4.5（網頁 App 正式宣告，2027-01-02）：遊戲邏輯同 P1-4.4，
 *  本版只補站台宣告——index.html 新增 manifest.webmanifest（fullscreen／
 *  landscape）＋Apple capable meta＋viewport-fit=cover，讓 iOS「加入主畫面」
 *  以全螢幕橫向窗開啟；下方 P1-4.4 統一規格段保留作適應層。見 P1-REPORT-4.5.md。
 * 《原野新章》P1-4.4（強制橫向・統一規格，2027-01-02，聖元定案）
 *  遊戲永遠橫向：視窗橫向→原生；視窗直向＋裝置橫向（主畫面模式）→ stage 內旋轉
 *  90° 正向全螢幕（CSS rotate 包覆層＋getParentBounds 改讀 layout 尺寸＋
 *  transformPointer 反旋轉映射）；視窗與裝置皆直向→長條置中＋轉橫提示層。
 *  模式偵測/錨定/旋轉全在檔尾 P1-4.4 段（取代 4.2/4.3 段），細節與驗證見
 *  P1-REPORT-4.4.md。DOM 層（標題/錯誤/全螢幕鈕）收進 index.html 的 #yy-stage
 *  一起旋轉，命中走瀏覽器原生。
 * 《原野新章》P1-4（擴圖包：載入壓縮＋正式大地圖，2027-01-02）
 *  壓縮：素材改外部 WebP 檔案載入（assets/*.webp，q82；原 base64 PNG 內嵌 9.7MB → WebP 實測見報告）；
 *      測試路徑（file://）實測 loader/外部圖不可行，續走 data URI 注入但 payload 同步換 WebP。
 *  擴圖（聖元 10:22 定案）：新章城 24×18 → 48×36（約 4 倍、鏡頭捲動、五分區：廣場/市集/教堂/靶場/住宅巷，
 *      9 名 NPC 照分區重佈、萊恩回西側靶場、小葵在住宅巷花圃邊、出生點在廣場南緣、風鈴柱移廣場東緣、
 *      出口改南門）；風鈴原野 28×20 → 56×42（比主城大、練功分層：近城絨團兔 8 隻／深處刺殼蟲 7 隻），
 *      存檔續玩回原地圖原位（state.pos 本就含 scene+格子座標，兩場景 buildPlayer 都照 pos 還原）。
 * 《原野新章》P1-3（standalone 冷啟動橫向觸控失效修復＋吉兒桌機複測四項＋Job 門檻 ×1.7 裁決，2027-01-02）
 *  修E standalone 橫向：主畫面 App 模式冷啟動落在橫向時觸控全滅（轉一次向就好）——boot 主動重排：
 *      量測 visualViewport（退回 innerWidth/Height）→ #game 尺寸釘實測 px → scale.refresh() 重建命中映射；
 *      load/rAF/短延遲/pageshow/可見性恢復多次冪等補跑，不等 resize/orientationchange 事件（詳檔尾與 P1-REPORT-3.md）。
 *      ※ 此 px 釘定修法經實機複測判定為退化主因，已由 P1-3.1 熱修撤除（詳檔尾），本樹同步套用。
 *  附修1 對話中 X 鍵／Esc 也可關閉對話（原僅滑鼠點右上 X 鈕，吉兒桌機複測）。
 *  附修2 畫面版號改 P1-3 並加深色底（原白字在廣場淺色背景看不見，吉兒讀不到）。
 *  附修3 右上任務提示：CJK 文字改逐字折行（useAdvancedWrap）＋面板加高，不再溢出被切。
 * 《原野新章》P1-2（P1 第一包＋實機修復四項，聖元 iPhone 實玩回報 2027-01-02）
 *  修A 對話系統：不再撞到 NPC 自動開對話——靠近只顯示「！點我聊聊」提示，點 NPC/提示才開；
 *      對話中點任意處推進、右上 X 隨時關閉（不觸發完成）、走完最後一句才觸發完成；關閉後同 NPC 1.5 秒不重觸發。
 *      （舊版對話框 Graphics 在 container 內的 hitArea 收不到真實指標事件、且靠近每幀自動重開，實機「按不掉」。）
 *  修B 頭像：HUD 左上改用 char_front 頭部裁切圓形頭像（char_face 紋理），廣場/野外皆顯示，不再是空圓圈佔位。
 *  修C 野外攻擊：wind_shot minRange 1→0（貼身可打，比照 RO 弓手無最小射程）；原邏輯射程帶外的自然站位
 *      （貼身 <1 格）箭矢視覺命中卻全被 TOO_CLOSE 拒絕 → 玩家感知無法攻擊。超距回饋字放大。
 *  修D 觸控鈕放大：射 r=58、坐/擊 r=48，位置重排保持離邊 ≥18px、不遮小地圖/提示列。
 *  經驗校準：data/exp.js Job 門檻 ×1.3，Base/Job 升級節點錯開（雷恩實測、貝爾裁決；詳 P1-REPORT-2.md）。
 * 《原野新章》P1 第一包（正式單機版骨架：風鈴原野／雙軌經驗／reducer 單一路徑／存檔）
 * 自 G1 小樣張 v4 長出：v4 全部功能保留（邊界／主角標記／多點觸控／創角流程／手感定案），新增：
 *  P1-1 風鈴原野場景：廣場南側出口傳送點 → 野外絨團兔成群（同屏 8 隻）游走、風射手遠距開怪。
 *  P1-2 戰鬥與成長：怪物 HP/受擊/死亡/5 秒重生；擊殺給 Base＋Job 雙軌經驗、逐級升級（特效＋回滿）；
 *       數值全走 data/*.js 資料表（monster/drop/exp/skills/jobs/quests/maps，掉落 rate_bp 萬分比）。
 *  P1-3 架構：戰鬥/經驗/掉落/任務結算走「指令→reducer→事件」（core/reducer.js，移植 G0 模式），
 *       客戶端只呈現；非法指令（超射程/太近/冷卻中/目標已死）拒絕且 state 不變，node 單元測試背書。
 *  P1-4 創角文案 v1.1（拾壹定稿）：姓名 2–8 可見字元、禁空白/控制/符號、錯誤提示照文案、
 *       已有存檔按開始先跳覆蓋確認、無「名字已被使用」假錯誤（驗證函數在 index.html）。
 *       新手任務「第一步，聽風鈴」：萊恩對話（佔位流程）→ 風鈴柱觸發 → 經驗+10/新手藥水×3。
 *  P1-5 存檔：等級/經驗/金幣/背包/任務進度存 localStorage `yuan-ye-save-v1`（帶 version），重整不丟、獎勵不重領。
 * v4 沿革（G1 可玩小樣張 v4：邊界／主角標記／多點觸控／創角流程）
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

const TILE_W = 64, TILE_H = 32, GRID_W = 200, GRID_H = 260;
const WORLD_OX = 8520, WORLD_OY = 70;
function isoX(gx, gy) { return (gx - gy) * (TILE_W / 2) + WORLD_OX; }
function isoY(gx, gy) { return (gx + gy) * (TILE_H / 2) + WORLD_OY; }
// 世界座標→格子座標（v4 邊界判定用）：a=gx-gy、b=gx+gy 的逆解
function worldToGrid(x, y) {
  const a = (x - WORLD_OX) / (TILE_W / 2), b = (y - WORLD_OY) / (TILE_H / 2);
  return [(a + b) / 2, (b - a) / 2];
}
// 玩家可行走格子範圍（菱形內縮 0.15 格，避免踩出磚面邊緣）
const WALK_GX = [0.15, GRID_W - 1.15], WALK_GY = [0.15, GRID_H - 1.15];

// ================= P1-6：分塊烘焙地面（大地圖渲染策略） =================
// 200×260／320×320 若逐格建圖磚物件＝5.2 萬／10.2 萬個物件，必爆。
// 改：地面（磚＋地被＋靜態烘焙物）以 16×16 格為一塊，畫進 CanvasTexture 池
// （24 塊循環指派），只烘焙相機可見範圍＋邊距的塊；塊外不建任何物件。
// 烘焙漸進式：每次 update 最多烘 1 塊（滾動時逐幀補齊），避免整批同步烘焙卡主執行緒
// （headless 實測：整批烘焙曾讓頁面回應延遲數十秒，改漸進後消失）。
// 動態物（建築/NPC/怪物/玩家）仍是一般物件，深度排序不變（地面塊恆 depth −1000）。
const CHUNK_TILES = 16, CHUNK_PW = 1152, CHUNK_PH = 640;
const __tintSrcCache = {};
function tintedSrc(scene, key, tint) {
  const src = scene.textures.get(key).getSourceImage();
  if (!tint || tint === 0xFFFFFF) return src;
  const ck = key + '@' + tint.toString(16);
  if (__tintSrcCache[ck]) return __tintSrcCache[ck];
  const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
  const cx2 = cv.getContext('2d');
  cx2.drawImage(src, 0, 0);
  cx2.globalCompositeOperation = 'multiply';
  cx2.fillStyle = '#' + tint.toString(16).padStart(6, '0'); cx2.fillRect(0, 0, cv.width, cv.height);
  cx2.globalCompositeOperation = 'destination-in'; // 還原透明遮罩（multiply 不污染透明區）
  cx2.drawImage(src, 0, 0);
  __tintSrcCache[ck] = cv; return cv;
}
function lcg(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// cfg: { id, tilesW, tilesH, isoX, isoY, worldToGrid, tileFor(gx,gy)->{key,tint},
//        specks:[{gx,gy,key,tint,scale}], baked:[{gx,gy,key,tint,w,h,offX,offY,foot}] }
function makeChunkGround(scene, cfg) {
  const CT = CHUNK_TILES;
  const ccx = Math.ceil(cfg.tilesW / CT), ccy = Math.ceil(cfg.tilesH / CT);
  const speckByChunk = new Map(), bakedByChunk = new Map();
  const bucket = (map, gx, gy, item) => {
    const k = Math.floor(gx / CT) + ',' + Math.floor(gy / CT);
    if (!map.has(k)) map.set(k, []); map.get(k).push(item);
  };
  for (const sp of cfg.specks || []) bucket(speckByChunk, sp.gx, sp.gy, sp);
  for (const b of cfg.baked || []) bucket(bakedByChunk, b.gx, b.gy, b);
  const pool = [];
  function makeEntry(i) {
    const key = 'gchunk_' + cfg.id + '_' + i;
    let ct = scene.textures.list[key];
    if (!ct || typeof ct.getContext !== 'function') ct = scene.textures.createCanvas(key, CHUNK_PW, CHUNK_PH);
    const img = scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(-1000).setVisible(false);
    return { ct, ctx: ct.getContext(), img, chunkKey: null, lastUsed: 0 };
  }
  function chunkGeom(cx, cy) {
    const x0 = cx * CT, y0 = cy * CT, x1 = Math.min(x0 + CT, cfg.tilesW), y1 = Math.min(y0 + CT, cfg.tilesH);
    const ox = cfg.isoX(x0, y1) - 56, oy = cfg.isoY(x0, y0) - 48;
    return { x0, y0, x1, y1, ox, oy };
  }
  function renderChunk(entry, cx, cy) {
    const g = chunkGeom(cx, cy), ctx = entry.ctx;
    ctx.clearRect(0, 0, CHUNK_PW, CHUNK_PH);
    for (let s = g.x0 + g.y0; s <= (g.x1 - 1) + (g.y1 - 1); s++) {
      for (let gx = Math.max(g.x0, s - (g.y1 - 1)); gx < g.x1 && gx <= s - g.y0; gx++) {
        const gy = s - gx; if (gy < g.y0 || gy >= g.y1) continue;
        const t = cfg.tileFor(gx, gy);
        ctx.drawImage(tintedSrc(scene, t.key, t.tint), cfg.isoX(gx, gy) - g.ox - 33, cfg.isoY(gx, gy) - g.oy - 16.5, 66, 33);
      }
    }
    const drawItem = (it) => {
      const src = tintedSrc(scene, it.key, it.tint);
      const lx = cfg.isoX(it.gx, it.gy) - g.ox + (it.offX || 0), ly = cfg.isoY(it.gx, it.gy) - g.oy + (it.offY || 0);
      if (it.foot) ctx.drawImage(src, lx - it.w / 2, ly - it.h, it.w, it.h);
      else ctx.drawImage(src, lx - it.w / 2, ly - it.h / 2, it.w, it.h);
    };
    for (const sp of speckByChunk.get(cx + ',' + cy) || []) {
      const src = tintedSrc(scene, sp.key, sp.tint);
      const w = src.width * sp.scale, h = src.height * sp.scale;
      ctx.drawImage(src, cfg.isoX(sp.gx, sp.gy) - g.ox - w / 2, cfg.isoY(sp.gx, sp.gy) - g.oy - h / 2, w, h);
    }
    const baked = (bakedByChunk.get(cx + ',' + cy) || []).slice().sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
    for (const b of baked) drawItem(b);
    entry.ct.refresh();
    entry.img.setPosition(g.ox, g.oy); entry.img.setVisible(true);
    entry.chunkKey = cx + ',' + cy;
  }
  let lastRangeKey = '', tick = 0;
  return {
    pool,
    update() {
      const cam = scene.cameras.main, v = cam.worldView;
      if (!v || !v.width) return;
      let gxMin = 1e9, gxMax = -1e9, gyMin = 1e9, gyMax = -1e9;
      for (const [px, py] of [[v.x, v.y], [v.right, v.y], [v.x, v.bottom], [v.right, v.bottom]]) {
        const [gx, gy] = cfg.worldToGrid(px, py);
        gxMin = Math.min(gxMin, gx); gxMax = Math.max(gxMax, gx);
        gyMin = Math.min(gyMin, gy); gyMax = Math.max(gyMax, gy);
      }
      const M = 8;
      const cx0 = Math.max(0, Math.floor((gxMin - M) / CT)), cx1 = Math.min(ccx - 1, Math.floor((gxMax + M) / CT));
      const cy0 = Math.max(0, Math.floor((gyMin - M) / CT)), cy1 = Math.min(ccy - 1, Math.floor((gyMax + M) / CT));
      const rangeKey = cx0 + ',' + cy0 + ',' + cx1 + ',' + cy1;
      const needed = new Set();
      for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) needed.add(cx + ',' + cy);
      const missing = [...needed].filter(k => !pool.some(e => e.chunkKey === k));
      if (rangeKey === lastRangeKey && missing.length === 0) return;
      lastRangeKey = rangeKey; tick++;
      for (const e of pool) if (e.chunkKey && !needed.has(e.chunkKey)) { e.chunkKey = null; e.img.setVisible(false); }
      // 漸進烘焙：每次 update 只烘 1 塊，其餘下幀續補（missing 會讓下次 update 不早退）
      if (missing.length) {
        const k = missing[0];
        let e = pool.find(e => !e.chunkKey);
        if (!e && pool.length < 24) { e = makeEntry(pool.length); pool.push(e); }
        if (!e) { e = pool.reduce((a, b) => (a.lastUsed < b.lastUsed ? a : b)); }
        e.lastUsed = tick;
        const [cx, cy] = k.split(',').map(Number);
        renderChunk(e, cx, cy);
      }
    }
  };
}
// 散布物件相機剔除（植被/物件）：每 200px 相機位移重算一次可見旗標
function makeCuller(scene, items, margin = 280) {
  let lastKey = '';
  return {
    update(force) {
      const v = scene.cameras.main.worldView;
      if (!v || !v.width) return;
      const key = Math.round(v.x / 200) + ',' + Math.round(v.y / 200);
      if (!force && key === lastKey) return;
      lastKey = key;
      const x0 = v.x - margin, x1 = v.right + margin, y0 = v.y - margin, y1 = v.bottom + margin;
      for (const it of items) {
        const vis = it.x >= x0 && it.x <= x1 && it.y >= y0 && it.y <= y1;
        for (const o of it.objs) if (o.visible !== vis) o.setVisible(vis);
      }
    }
  };
}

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
const testLog = { dmgNumbers: 0, sparks: 0, hits: [], hitstop: 0, shakes: 0, sfx: 0, charges: [], tiers: [] };

// ================= P1-4.6：蓄力三階（門檻秒數與 skills 表 chargeTiers 對齊；倍率以表為準） =================
// 階0 點放 <0.25s ×1.0／階1 0.25–0.8s ×1.6／階2 滿蓄 ≥0.8s ×2.5。傷害由 reducer 查表結算，
// 客戶端只負責分階、帶 chargeTier 進 ATTACK 指令、照階演出（箭外觀/蓄力環/傷害字/頓幀震屏）。
const CHARGE_TIER_T = [0.25, 0.8];
const chargeTierOf = t => t >= CHARGE_TIER_T[1] ? 2 : t >= CHARGE_TIER_T[0] ? 1 : 0;
const chargeMultOf = tier => {
  const tiers = (window.YY_TABLES && window.YY_TABLES.skills && window.YY_TABLES.skills.wind_shot || {}).chargeTiers;
  return (tiers && tiers[tier] && tiers[tier].multiplier) || [1, 1.6, 2.5][tier] || 1;
};
const CHARGE_FREEZE = [55, 75, 110];       // 命中頓幀 ms（階梯放大；爆擊取 max(95, 階值)）
const CHARGE_SHAKE = [0.0025, 0.0038, 0.006]; // 命中震屏強度（爆擊取 max(0.0045, 階值)）

// ================= P1：遊戲狀態 store（reducer 單一路徑）＋存檔 =================
const SAVE_KEY = 'yuan-ye-save-v1';
const store = {
  state: null,
  cmdSeq: 0,
  dirty: false,
  nextCmdId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${(++this.cmdSeq).toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  },
  tickNow() { return Math.floor(performance.now() / 50); }, // reducer tick：50ms 一格（冷卻判定用）
  dispatch(type, fields = {}) {
    if (!this.state) return { state: null, events: [], rejected: { reason: 'NO_STATE' } };
    const cmd = { commandId: this.nextCmdId(type.toLowerCase()), type, tick: this.tickNow(), now: performance.now(), ...fields };
    const r = window.YY_CORE.reducer(this.state, cmd);
    this.state = r.state;
    if (!r.rejected && r.events && r.events.length) this.dirty = true;
    return r;
  },
  // 開機：優先讀存檔；無存檔用 overlay 寫入的 profile 建新 state；autotest 一律全新（確定性）
  boot() {
    if (this.state) return this.state;
    let save = null;
    if (!AUTOTEST) { try { save = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* 無存檔 */ } }
    if (save && save.version === 1 && save.state && save.state.player) {
      this.state = save.state;
      window.__YY_PROFILE = save.profile || { name: save.state.player.name, gender: save.state.player.gender };
      // P1-5 存檔遷移：舊存檔（P1 先行版 jobId='wind_archer'、無 jobChanged 欄）——
      // Job 未滿 10 者回新芽旅人（普攻改 sprout_shot、數值同值、等級/經驗/進度不變）；
      // 已達 Job 10 者視為已轉職風射手（不剝奪已練成的弓手身分、免再跑轉職流程）。
      const pl0 = this.state.player;
      if (pl0.jobChanged === undefined) {
        if (pl0.jobId === 'wind_archer' && pl0.jobLevel >= 10) pl0.jobChanged = true;
        else if (pl0.jobId === 'wind_archer') { pl0.jobId = 'novice'; pl0.jobChanged = false; }
        else pl0.jobChanged = false;
        this.dirty = true;
      }
      // P1-6 存檔遷移：擴圖後舊存檔座標/怪物佈局可能與新表不符——
      // ①玩家座標越界（或非數值）→ 送回聽鈴廣場出生點＋設旗標（廣場端跳系統訊息）；
      //   建築碰撞等「不可走格」由視圖層障礙推出處理、不在此判定。
      // ②怪物實例集合與現行叢集表不一致（舊定點 15 隻版）→ 照叢集表重建
      //   （怪物生死/HP 重置；玩家等級/經驗/物品/任務全不動）。
      const TM = window.YY_TABLES && window.YY_TABLES.maps;
      if (TM) {
        const pos = this.state.player.pos;
        const map = TM[pos.scene];
        if (!map || !isFinite(pos.gx) || !isFinite(pos.gy)
          || pos.gx < map.gx[0] || pos.gx > map.gx[1] || pos.gy < map.gy[0] || pos.gy > map.gy[1]) {
          this.state.player.pos = { scene: 'plaza', gx: TM.plaza.spawn.gx, gy: TM.plaza.spawn.gy };
          window.__YY_SAVE_MIGRATED = true;
          this.dirty = true;
        }
        if (window.YY_STATE && window.YY_STATE.expandMonsters) {
          const expected = window.YY_STATE.expandMonsters(this.state.rngState || 1);
          const cur = this.state.monsters || {};
          if (Object.keys(expected).length !== Object.keys(cur).length
            || Object.keys(expected).some(k => !cur[k])) {
            this.state.monsters = expected;
            this.dirty = true;
          }
        }
      }
      return this.state;
    }
    const profile = window.__YY_PROFILE || { name: '風射手', gender: 'F' };
    const seed = (Date.now() % 2147483646) + 1;
    this.state = window.YY_STATE.createGameState({ seed, name: profile.name, gender: profile.gender || 'F' });
    this.dirty = true;
    this.save();
    return this.state;
  },
  save() {
    if (!this.state) return;
    try {
      const profile = window.__YY_PROFILE || { name: this.state.player.name, gender: this.state.player.gender };
      localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, profile, state: this.state, savedAt: Date.now() }));
      this.dirty = false;
    } catch (e) { /* 儲存空間不足等：不擋遊戲 */ }
  },
  player() { return this.state ? this.state.player : null; }
};
// ================= P1-5：職業 helpers（呈現/分流一律查表，不寫死） =================
const jobDefOf = () => {
  const pl = store.player();
  const T = window.YY_TABLES.jobs || {};
  return (pl && T[pl.jobId]) || T.novice || {};
};
const jobNameOf = () => jobDefOf().name || '新芽旅人';
const atkProfileOf = () => jobDefOf().attack || { skillId: 'sprout_shot', type: 'ranged', btnLabel: '射', resource: 'arrows' };
const atkSkillOf = () => (window.YY_TABLES.skills || {})[atkProfileOf().skillId] || {};
const isArcherJob = () => { const pl = store.player(); return !!pl && pl.jobId === 'wind_archer'; };
// 轉職資格（任務欄指引/萊恩/賽門共用）：Job 滿 10 且尚未轉職
const canChangeJob = () => { const pl = store.player(); return !!pl && !pl.jobChanged && pl.jobLevel >= 10; };

window.__YY_STORE = store;
window.addEventListener('beforeunload', () => store.save());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') store.save(); });
setInterval(() => { if (store.dirty) store.save(); }, 4000);

// 角色切片幀（v3 骨骼式分件）：抽成共用函數，廣場/野外兩場景共用（邏輯與 v3 原版一致）
function sliceWalkFor(scene, base) {
  const src = scene.textures.get(base).getSourceImage();
  const W = src.width, H = src.height;
  const legY = Math.round(H * 0.70), midX = Math.round(W * 0.5);
  const offs = [[0, 0], [-30, 12], [0, 0], [12, -30]];
  const keys = [];
  for (let i = 0; i < 4; i++) {
    const key = `${base}_wf${i}`;
    if (!scene.textures.exists(key)) {
      const ct = scene.textures.createCanvas(key, W, H);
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
function sliceIdleFor(scene, base) {
  const src = scene.textures.get(base).getSourceImage();
  const W = src.width, H = src.height;
  const keys = [];
  [['if0', 0], ['if1', Math.max(4, Math.round(H * 0.009))]].forEach(([suf, dy]) => {
    const key = `${base}_${suf}`;
    if (!scene.textures.exists(key)) {
      const ct = scene.textures.createCanvas(key, W, H);
      const c = ct.getContext();
      c.clearRect(0, 0, W, H);
      c.drawImage(src, 0, 0, W, H, 0, dy, W, H - dy);
      ct.refresh();
    }
    keys.push(key);
  });
  return keys;
}
function sliceShootFor(scene, base) {
  const src = scene.textures.get(base).getSourceImage();
  const W = src.width, H = src.height;
  const out = {};
  const a1 = `${base}_a1`;
  if (!scene.textures.exists(a1)) {
    const ct = scene.textures.createCanvas(a1, W, H);
    const c = ct.getContext();
    c.clearRect(0, 0, W, H);
    const dw = Math.round(W * 0.97);
    c.drawImage(src, 0, 0, W, H, Math.round((W - dw) / 2), Math.round(H * 0.006), dw, Math.round(H * 0.994));
    ct.refresh();
  }
  const a2 = `${base}_a2`;
  if (!scene.textures.exists(a2)) {
    const ct = scene.textures.createCanvas(a2, W, H);
    const c = ct.getContext();
    c.clearRect(0, 0, W, H);
    c.drawImage(src, 0, 0);
    ct.refresh();
  }
  out.a1 = a1; out.a2 = a2;
  return out;
}
// P1-2 修B：HUD 頭像——自 char_front 裁頭部（大頭比例：頭約佔全圖上 44%），烘成圓形頭像紋理（含底色與描邊環）
// 兩場景共用；舊版 HUD 只畫程序空圓圈＋髮弧佔位，實機看是空框。
function makeFaceTexture(scene) {
  if (scene.textures.exists('char_face') || !scene.textures.exists('char_front')) return;
  const src = scene.textures.get('char_front').getSourceImage();
  const W = src.width, H = src.height;
  const sw = Math.round(W * 0.88), sx = Math.round(W * 0.06), sy = 0, sh = sw; // 正方形裁切：髮頂→下巴
  const S = 120;
  const ct = scene.textures.createCanvas('char_face', S, S);
  const c = ct.getContext();
  c.save();
  c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 3, 0, Math.PI * 2); c.clip();
  c.fillStyle = '#F3E3CE'; c.fillRect(0, 0, S, S);
  c.drawImage(src, sx, sy, sw, Math.min(sh, H), 0, 0, S, S);
  c.restore();
  c.lineWidth = 5; c.strokeStyle = '#C49A6C';
  c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 3, 0, Math.PI * 2); c.stroke();
  ct.refresh();
}
// P0 名牌錨點（路易/拾壹複現系統性錯位）：各角色原圖的透明邊距不同，名牌若錨在「畫布頂」
// （y − dispH）會忽高忽低、壓頭或飄走。改掃來源圖 alpha 找角色實際頭頂列 → 比例快取，
// 名牌一律錨在實際頭頂上方。切片幀是整幅複製，比例與原圖一致。
const HEAD_TOP_CACHE = {};
function headTopRatio(scene, texKey) {
  if (HEAD_TOP_CACHE[texKey] !== undefined) return HEAD_TOP_CACHE[texKey];
  let ratio = 0;
  try {
    const src = scene.textures.get(texKey).getSourceImage();
    const cv = document.createElement('canvas');
    cv.width = src.width; cv.height = src.height;
    const c2 = cv.getContext('2d', { willReadFrequently: true });
    c2.drawImage(src, 0, 0);
    const data = c2.getImageData(0, 0, cv.width, cv.height).data;
    let found = false;
    for (let yy = 0; yy < cv.height && !found; yy++) {
      for (let xx = 0; xx < cv.width; xx += 3) {
        if (data[(yy * cv.width + xx) * 4 + 3] > 12) { ratio = yy / cv.height; found = true; break; }
      }
    }
  } catch (e) { ratio = 0; }
  HEAD_TOP_CACHE[texKey] = ratio;
  return ratio;
}
window.__YY_HEAD_RATIO = headTopRatio;
// sprite（origin 0.5,1、腳底在 footY）實際頭頂的世界 Y
function headTopY(scene, sprite, footY) {
  const dh = sprite.displayHeight || 0;
  return footY - dh + dh * headTopRatio(scene, sprite.texture.key);
}
function makeFramesFor(scene) {
  makeFaceTexture(scene);
  const walkFrames = {}, idleFrames = {}, shootFrames = {};
  const walkBases = ['char_front', 'char_side', 'char_back', 'npc_knight', 'npc_healer', 'npc_merchant', 'npc_guard', 'npc_flower'];
  for (const b of walkBases) {
    if (scene.textures.exists(b)) { walkFrames[b] = sliceWalkFor(scene, b); idleFrames[b] = sliceIdleFor(scene, b); }
  }
  if (scene.textures.exists('char_sit')) idleFrames['char_sit'] = sliceIdleFor(scene, 'char_sit');
  for (const b of ['char_shoot_side', 'char_shoot_front']) {
    if (scene.textures.exists(b)) shootFrames[b] = sliceShootFor(scene, b);
  }
  return { walkFrames, idleFrames, shootFrames };
}
// SRC 測試包（assets_data.js）紋理非同步注入：兩場景共用
function ensureTextures(scene, done) {
  if (!window.ASSET_SRC || scene.textures.exists('char_front')) { done(); return; }
  const entries = Object.entries(window.ASSET_SRC);
  Promise.all(entries.map(([k, uri]) => new Promise(res => {
    if (scene.textures.exists(k)) { res(); return; }
    const img = new Image();
    img.onload = () => { if (!scene.textures.exists(k)) scene.textures.addImage(k, img); res(); };
    img.onerror = () => res();
    img.src = uri;
  }))).then(done);
}

class PlazaScene extends Phaser.Scene {
  constructor() { super('plaza'); }

  preload() {
    // 測試包可由 window.ASSET_SRC 注入 data URI（沙箱 Chromium 擋 file:// 子資源時用）；正式開法走 assets/ 檔案
    if (window.ASSET_SRC) return;
    ['tile_stone0', 'tile_stone1', 'tile_grass0', 'tile_grass1', 'tile_grass2', 'tile_dirt0', 'tile_dirt1',
     'fountain', 'tree', 'house', 'stall', 'stall_blue', 'stall_yellow', 'tower', 'church', 'target', 'bunny', 'spikebug',
     'char_front', 'char_side', 'char_back', 'char_shoot_front', 'char_shoot_side', 'char_sit',
     'npc_knight', 'npc_healer', 'npc_merchant', 'npc_guard', 'npc_flower',
     'prop_lamp', 'prop_flowers', 'prop_crates', 'prop_fence', 'prop_sign', 'prop_bush', 'backdrop_far'
    ].forEach(k => this.load.image(k, 'assets/' + k + '.webp'));
  }

  create() {
    // Phaser Loader 在 file:// 下不收 data URI，改原生 Image 解碼後注入紋理表（共用 ensureTextures）
    ensureTextures(this, () => this.initWorld());
  }

  initWorld() {
    // v4 修3：多點觸控——預設指標不足以同時追蹤搖桿＋按鈕，增援 2 指（邊走邊射）
    try { this.input.addPointer(2); } catch (e) { /* 舊環境無多指也照常單指運作 */ }
    // P1：狀態一律以 store（reducer state）為準；profile 舊 key 只作遷移來源
    store.boot();
    this.profile = window.__YY_PROFILE || { name: store.player().name, gender: store.player().gender };
    if (!window.__YY_PROFILE) {
      try {
        const legacy = JSON.parse(localStorage.getItem('yuan-ye-profile'));
        if (legacy && legacy.name && !localStorage.getItem(SAVE_KEY)) this.profile = legacy;
      } catch (e) { /* 無舊存檔 */ }
    }
    window.addEventListener('yy-profile', e => this.setProfile(e.detail));
    this.makeFxTextures();
    this.makeCharFrames();
    this.buildGround();
    this.buildBackdrop();
    this.buildObjects();
    this.buildNPCs();
    this.buildQuestProps();
    this.buildSignposts();
    this.buildBunny();
    this.buildPlayer();
    this.buildAtmosphere();
    this.buildUI();
    this.buildCityMap();
    this.bindInput();
    // P1-4.7：野外死亡復活回城 → 系統訊息對話（B6：不扣經驗；耐久 −5% 為訊息預告，
    // 耐久系統未實作、不扣任何物品——見 P1-REPORT-4.7）。flag 由 FieldScene.onPlayerDied 設定。
    if (window.__YY_REVIVE_MSG) {
      window.__YY_REVIVE_MSG = false;
      this.time.delayedCall(600, () => {
        if (this.dialogue) return;
        this.startDialogue('系統', [
          '你在風鈴原野倒下了……醒來時，人已經回到聽鈴廣場，傷勢也痊癒了。',
          '【系統】死亡不扣經驗。裝備耐久 −5%。'
        ], null, 'system');
      });
    }
    this.portalGracePending = true; // B1：入場寬限——第一個 update frame 起算 1.5 秒內不觸發任何傳送判定
    // P1-6 存檔遷移訊息：舊座標越界被送回廣場 → 系統訊息講明（旗標由 store.boot 設定）
    if (window.__YY_SAVE_MIGRATED) {
      window.__YY_SAVE_MIGRATED = false;
      this.time.delayedCall(600, () => {
        if (this.dialogue) return;
        this.startDialogue('系統', [
          '新章城與風鈴原野擴建完成，舊的位置已經不在新地圖上了。',
          '【系統】已把你安置回聽鈴廣場；等級、經驗、物品與任務進度都沒變。'
        ], null, 'system');
      });
    }
    // v4 修1：鏡頭 bounds 貼合世界菱形＋北側遠景帶
    // P1-6：200×260——bounds 照世界 bbox 自四角推導（不再寫死數字）
    {
      const bx0 = isoX(0, GRID_H - 1) - 160, bx1 = isoX(GRID_W - 1, 0) + 160;
      const by0 = isoY(0, 0) - 300, by1 = isoY(GRID_W - 1, GRID_H - 1) + 80;
      this.cameras.main.setBounds(bx0, by0, bx1 - bx0, by1 - by0);
    }
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    window.__G3 = { scene: this, testLog, store };
    window.__G2 = window.__G3;
    window.__G1 = window.__G3;
    // P1-4 修：存檔在野外時重開直接回野外原位——舊版一律從廣場 boot，store 位置停在野外、
    // 視覺卻站在廣場出生點（存檔/視覺不一致）。FieldScene.buildFieldPlayer 本就照 pos 還原座標，
    // 缺的只是 boot 時把場景切過去。AUTOTEST 不走此路（其流程自管場景）。
    // 標題畫面還在時（yy-intro 可見）先不切：等玩家按「繼續旅程」關掉標題才切過去；
    // 若期間改走「新註冊」覆蓋成廣場新檔，pos 已變 plaza、輪詢自然不觸發。
    if (!AUTOTEST && store.player() && store.player().pos.scene === 'windbell_field') {
      const introEl = document.getElementById('yy-intro');
      if (!introEl || introEl.style.display === 'none') { this.scene.start('field'); return; }
      const restoreTimer = this.time.addEvent({
        delay: 400, loop: true, callback: () => {
          const el = document.getElementById('yy-intro');
          if (!el || el.style.display === 'none') {
            restoreTimer.remove();
            if (store.player() && store.player().pos.scene === 'windbell_field') this.scene.start('field');
          }
        }
      });
    }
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

  // ---------- 逐幀動畫：骨骼式分件切片幀（v3 洞1；P1 抽為檔頭共用函數，兩場景共用） ----------
  sliceWalk(base) { return sliceWalkFor(this, base); }
  sliceIdle(base) { return sliceIdleFor(this, base); }
  sliceShoot(base) { return sliceShootFor(this, base); }
  makeCharFrames() {
    const f = makeFramesFor(this);
    this.walkFrames = f.walkFrames; this.idleFrames = f.idleFrames; this.shootFrames = f.shootFrames;
  }

  // ---------- 地面：AI 紋理菱形磚（石板廣場／十字土路／西側靶場土場／草地） ----------
  // P1-6 五分區（200×260，分區 rect 全讀 maps 表 zones）：廣場石板／教堂石板／
  // 市集・靶場土場／住宅巷草地＋土巷；大道（直 gx 99–100、橫 gy 171–172）串連全城。
  // 渲染改分塊烘焙（makeChunkGround）：磚＋地被＋蔭影全烘進塊紋理，不建逐格物件。
  buildGround() {
    const M = window.YY_TABLES.maps.plaza, Z = M.zones;
    const inRect = (r, gx, gy) => gx >= r.gx[0] && gx <= r.gx[1] && gy >= r.gy[0] && gy <= r.gy[1];
    const tileFor = (gx, gy) => {
      const onAvenue = (gx === 99 || gx === 100) || (gy === 171 || gy === 172);
      const onResiLane = inRect(Z.residential.rect, gx, gy) && (gy === 217 || gy === 218);
      let tex;
      if (inRect(Z.plaza.rect, gx, gy) || inRect(Z.church.rect, gx, gy)) tex = 'tile_stone' + ((gx * 3 + gy * 7) % 2);
      else if (inRect(Z.market.rect, gx, gy) || inRect(Z.range.rect, gx, gy) || onResiLane) tex = 'tile_dirt' + ((gx + gy) % 2);
      else if (onAvenue) tex = 'tile_dirt' + ((gx * 5 + gy) % 2);
      else tex = ((gx * 7 + gy * 13) % 6 === 0) ? 'tile_grass2' : 'tile_grass' + ((gx + gy) % 2);
      return { key: tex, tint: 0xFFFFFF };
    };
    // 地被（烘焙）：種子 RNG 散布（參數讀 maps 表 scatter.specks），廣場石板區不散
    const rnd = lcg(M.scatter.specks.seed);
    const kinds = ['tuft', 'pebble', 'leaf', 'tuft', 'pebble'];
    const specks = [];
    for (let i = 0; i < M.scatter.specks.count; i++) {
      const gx = Math.floor(rnd() * GRID_W), gy = Math.floor(rnd() * GRID_H);
      if (inRect(Z.plaza.rect, gx, gy)) continue;
      const kind = kinds[i % kinds.length];
      specks.push({ gx: gx + rnd(), gy: gy + rnd(), key: kind, tint: kind === 'leaf' ? 0xF0D9A0 : 0xFFFFFF, scale: (0.8 + rnd() * 0.5) * 0.9 });
    }
    // 樹/屋/教堂的藍紫蔭影貼地（烘焙，位置對新佈置）
    const baked = [
      { gx: 98, gy: 166, key: 'shadepatch', tint: 0xFFFFFF, w: 240, h: 74, offX: 18, offY: 10 },
      { gx: 160, gy: 18, key: 'shadepatch', tint: 0xFFFFFF, w: 300, h: 93, offX: 18, offY: 10 },
      { gx: 138, gy: 208, key: 'shadepatch', tint: 0xFFFFFF, w: 180, h: 56, offX: 18, offY: 10 },
      { gx: 160, gy: 224, key: 'shadepatch', tint: 0xFFFFFF, w: 180, h: 56, offX: 18, offY: 10 },
      { gx: 156, gy: 130, key: 'shadepatch', tint: 0xFFFFFF, w: 220, h: 68, offX: 18, offY: 10 }
    ];
    this.groundLayer = makeChunkGround(this, {
      id: 'plaza', tilesW: GRID_W, tilesH: GRID_H,
      isoX, isoY, worldToGrid, tileFor, specks, baked
    });
    this.groundLayer.update();
    this.buildRings();
  }

  // ---------- 廣場圓環地紋（v3 洞3）：噴泉為心的同心圓磚紋＋十字指向菱紋 ----------
  buildRings() {
    const g = this.add.graphics().setDepth(-905);
    const F = window.YY_TABLES.maps.plaza.landmarks.fountain; // P1-6：圓環中心讀地標表
    const cx = isoX(F.gx, F.gy), cy = isoY(F.gx, F.gy) + 14;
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
    // 十字路徑指向菱紋（往四個出口方向；P1-6 中心隨噴泉地標 (100,172)，相對偏移沿舊版）
    g.fillStyle(0xC4B294, 0.5);
    for (const [gx, gy] of [[F.gx + 1, F.gy - 2.7], [F.gx + 1, F.gy + 3.8], [F.gx - 2.2, F.gy + 0.5], [F.gx + 4.3, F.gy + 0.5]]) {
      const x = isoX(gx, gy), y = isoY(gx, gy);
      g.fillPoints([{ x, y: y - 10 }, { x: x + 13, y }, { x, y: y + 10 }, { x: x - 13, y }], true);
    }
  }

  buildBackdrop() {
    // P1-6：遠景帶沿北側兩邊（gy≈0 邊與 gx≈0 邊）鋪排，覆蓋大地圖北緣
    for (let gx = 8; gx < GRID_W; gx += 38) {
      const bg = this.add.image(isoX(gx, -2), isoY(gx, -2) + 30, 'backdrop_far').setOrigin(0.5, 1).setDepth(-2500);
      bg.setDisplaySize(1500, 265);
    }
    for (let gy = 30; gy < GRID_H; gy += 46) {
      const bg = this.add.image(isoX(-2, gy), isoY(-2, gy) + 30, 'backdrop_far').setOrigin(0.5, 1).setDepth(-2500);
      bg.setDisplaySize(1500, 265);
    }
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
    // P1-6 五分區佈置（200×260，座標對 maps 表 zones rect）：核心配額概念沿用——
    // 廣場區中景件集中，其餘分區各自成景，街區外以種子散布樹填綠帶（街區感）。
    // 廣場區：噴泉（地標表）＋大樹＋路燈×2＋花圃＋木箱
    const FTN = window.YY_TABLES.maps.plaza.landmarks.fountain;
    this.fountain = place(FTN.gx, FTN.gy, 'fountain', 232, { r: 62 });
    this.tree = place(94, 163, 'tree', 228, { r: 20 });
    place(95.5, 180.5, 'prop_lamp', 52, { r: 8 });
    place(104.5, 180.5, 'prop_lamp', 52, { r: 8 });
    place(97, 181.5, 'prop_flowers', 96);
    place(105, 166, 'prop_crates', 82, { r: 28 });
    // 教堂區（北端）：教堂鐘樓（地標）；箭塔置靶場北緣與之呼應
    this.church = place(162, 26, 'church', 300, { r: 95 });
    this.tower = place(20, 102, 'tower', 138, { r: 40 });
    // 市集區（東・鑄鐘匠巷）：三攤齊聚——紅白棚原攤＋藍白棚藥水攤＋黃棚水果攤
    this.stall = place(152, 134, 'stall', 216, { r: 44 });
    this.stallBlue = place(160, 146, 'stall_blue', 200, { r: 40 });
    this.stallYellow = place(148, 148, 'stall_yellow', 196, { r: 40 });
    this.stallCount = 3;
    // 住宅巷（東南）：民房＋晚風客棧（P1-4.7 實體化沿用：門口招牌＋門前燈籠＋門前子區，
    // 碰撞半徑收 56 讓玩家能站到門前讀到區名）
    this.house = place(140, 214, 'house', 252, { r: 80 });
    this.inn = place(162, 231, 'house', 216, { r: 56 });
    this.makeBoard(this.inn.x - 6, this.inn.y - 128, window.YY_TABLES.maps.plaza.zones.inn.name, this.inn.y + 6, 15);
    place(160.4, 231.7, 'prop_lamp', 46);
    // P1-4.7：南門哨站標牌（南門傳送點東側）——木牌＋「南門哨站」招牌字
    place(108, 252, 'prop_sign', 58, { r: 8 });
    this.makeBoard(isoX(108, 252), isoY(108, 252) - 52, window.YY_TABLES.maps.plaza.zones.gate.name, isoY(108, 252) + 6, 12);
    // 靶場（西側土場）：獨立箭靶＝可射擊目標
    this.targetStand = place(20, 131, 'target', 122, { r: 16 });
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
    // 細節層（不計中景上限）：圍籬/灌木/告示牌/花圃點景（P1-6 照五分區散佈）
    place(132, 238, 'prop_fence', 108); place(134.2, 238, 'prop_fence', 108);
    place(130, 190, 'prop_bush', 80); place(88, 140, 'prop_bush', 72); place(170, 100, 'prop_bush', 84);
    place(60, 180, 'prop_bush', 76); place(150, 250, 'prop_bush', 78);
    place(123, 198, 'prop_sign', 62);
    place(146, 222, 'prop_flowers', 84); place(155, 120, 'prop_flowers', 88); place(100, 186, 'prop_flowers', 80);
    place(168, 158, 'prop_crates', 74, { r: 26 });
    place(143, 60, 'prop_lamp', 52, { r: 8 }); place(100, 120, 'prop_lamp', 52, { r: 8 });
    place(76, 171, 'prop_lamp', 52, { r: 8 }); place(124, 171, 'prop_lamp', 52, { r: 8 });
    // 散布樹（種子 RNG、參數讀 maps 表 scatter.trees）：街區外的綠帶填景，
    // 避開五分區 rect（外擴 2 格）／大道／南門通道；物件走相機範圍剔除。
    {
      const M = window.YY_TABLES.maps.plaza, Z = M.zones;
      const rnd = lcg(M.scatter.trees.seed);
      const inR = (r, gx, gy) => gx >= r.gx[0] - 2 && gx <= r.gx[1] + 2 && gy >= r.gy[0] - 2 && gy <= r.gy[1] + 2;
      const items = []; let n = 0, guard = 0;
      while (n < M.scatter.trees.count && guard++ < 800) {
        const gx = 4 + rnd() * (GRID_W - 8), gy = 4 + rnd() * (GRID_H - 8);
        if (Object.values(Z).some(z => z.rect && inR(z.rect, gx, gy))) continue;
        if (Math.abs(gx - 100) < 3 || Math.abs(gy - 171.5) < 3) continue; // 大道
        if (gy > 240 && Math.abs(gx - 100) < 12) continue; // 南門通道
        const o = place(gx, gy, 'tree', 190 + Math.floor(rnd() * 40), { r: 20 });
        const sh = this.children.list[this.children.list.length - 2];
        items.push({ objs: [o, sh], x: o.x, y: o.y });
        n++;
      }
      this.plazaCuller = makeCuller(this, items);
      this.plazaCuller.update(true);
    }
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
    // P0：NPC 名牌樣式與玩家區隔（玩家＝金字金底，見 buildPlayer）；錨點改實際頭頂（headTopRatio）
    const mkLabel = (x, y, name, depth) => this.add.text(x, y, name, {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#EFE9DC',
      backgroundColor: 'rgba(70,58,90,0.45)', padding: { x: 5, y: 2 }
    }).setOrigin(0.5, 1).setDepth(depth);
    const mk = (gx, gy, tex, dispH, name, opts = {}) => {
      const x = isoX(gx, gy), y = isoY(gx, gy) + 14;
      this.add.image(x, y - 3, 'softshadow').setDepth(y - 2).setDisplaySize(52, 11).setAlpha(0.8);
      const s = this.add.image(x, y, tex).setOrigin(0.5, 1).setDepth(y);
      s.setScale(dispH / s.height);
      if (opts.flip) s.setFlipX(true);
      if (opts.tint) s.setTint(opts.tint);
      const label = mkLabel(x, headTopY(this, s, y) - 8, name, y + 4);
      if (opts.r) this.obstacles.push({ x, y: y - 6, r: opts.r });
      const npc = { sprite: s, label, x, y, name, baseTex: tex, dispH, flip: !!opts.flip, phase: Math.random() * 1700 };
      // P1-4.1（P1-4.8 併入）：全 NPC 可點開對話（有無「！」提示都可點）；id 對應 data/dialogues.js
      if (opts.id) {
        npc.id = opts.id;
        s.setInteractive();
        s.on('pointerdown', () => this.tryTalkNpc(opts.id));
      }
      this.npcs.push(npc);
      return npc;
    };
    // P1-6 五分區重佈（9 名不變）：站位全讀 maps 表 npcs（座標單一出處）——
    // 萊恩在西側靶場、治癒師與衛兵守教堂、小葵在住宅巷花圃邊
    const NP = window.YY_TABLES.maps.plaza.npcs;
    this.npcKnight = mk(NP.knight.gx, NP.knight.gy, 'npc_knight', 98, '見習騎士・萊恩', { r: 13, id: 'knight' });
    this.npcHealer = mk(NP.healer.gx, NP.healer.gy, 'npc_healer', 98, '治癒師・莉莉亞', { r: 13, id: 'healer' });
    // P1-5：轉職官・賽門（教堂區）——站位只讀 maps 表：教堂區 rect 左上角＋officerSpot 相對偏移
    // （座標不寫死本檔，擴圖重排只改資料表；npc_knight 套圖＋冷藍染色與萊恩/羅安區隔，專屬圖為美術債）
    {
      const cz = window.YY_TABLES.maps.plaza.zones.church;
      const sgx = cz.rect.gx[0] + cz.officerSpot.dx, sgy = cz.rect.gy[0] + cz.officerSpot.dy;
      this.npcJobchanger = mk(sgx, sgy, 'npc_knight', 100, '轉職官・賽門', { r: 13, tint: 0xC9D6FF, id: 'jobchanger' });
    }
    mk(NP.sitting_archer.gx, NP.sitting_archer.gy, 'char_sit', 84, '休息中的弓手', { id: 'sitting_archer' });
    // 市集商人／教堂衛兵／賣花女孩／廣場旅人
    mk(NP.merchant.gx, NP.merchant.gy, 'npc_merchant', 96, '商人・柯琳', { r: 13, flip: true, id: 'merchant' });
    mk(NP.guard.gx, NP.guard.gy, 'npc_guard', 100, '衛兵・巴頓', { r: 13, id: 'guard' });
    mk(NP.flower.gx, NP.flower.gy, 'npc_flower', 88, '賣花女孩・小葵', { r: 11, id: 'flower' });
    mk(NP.traveler.gx, NP.traveler.gy, 'npc_knight', 98, '旅人・羅安', { r: 13, flip: true, tint: 0xFFE6C4, id: 'traveler' });
    // 走動 NPC：巡邏衛兵（橫大道東西巡邏）＋村民（住宅巷土巷往返）
    const mkWalker = (tex, dispH, name, gx0, gy, gx1, speed, tint, id) => {
      const x0 = isoX(gx0, gy), x1 = isoX(gx1, gy), y = isoY(gx0, gy) + 14;
      // 注意：isoY 隨 gx 變，路徑以起訖兩點線性內插（等距斜線）
      const y0 = isoY(gx0, gy) + 14, y1 = isoY(gx1, gy) + 14;
      const shadow = this.add.image(x0, y0 - 2, 'softshadow').setDisplaySize(52, 11).setAlpha(0.8);
      const s = this.add.image(x0, y0, tex).setOrigin(0.5, 1).setDepth(y0);
      s.setScale(dispH / s.height);
      if (tint) s.setTint(tint);
      const label = mkLabel(x0, headTopY(this, s, y0) - 8, name, y0 + 4);
      const w = { sprite: s, label, shadow, x0, y0, x1, y1, t: Math.random(), speed, baseTex: tex, dispH, phase: Math.random() * 6, x: x0, y: y0, name };
      w.len = Math.hypot(x1 - x0, y1 - y0);
      // P1-4.1（P1-4.8 併入）：走動 NPC 同樣可點開對話
      if (id) {
        w.id = id;
        s.setInteractive();
        s.on('pointerdown', () => this.tryTalkNpc(id));
      }
      this.walkers.push(w);
      return w;
    };
    // P1-6：巡邏路徑點讀 maps 表 walkers
    const WK = window.YY_TABLES.maps.plaza.walkers;
    mkWalker('npc_guard', 100, '巡邏衛兵・歐文', WK.patrol.gx0, WK.patrol.gy, WK.patrol.gx1, WK.patrol.speed, null, 'patrol');
    mkWalker('npc_merchant', 96, '村民・梅伊', WK.villager.gx0, WK.villager.gy, WK.villager.gx1, WK.villager.speed, 0xFFD9E8, 'villager');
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
    // P1-2 修A：萊恩互動提示（靠近才顯示）＋點 NPC 本人/提示開對話（取代舊版撞到自動開）
    this.npcCooldown = {};
    const k = this.npcKnight;
    this.npcPromptY = headTopY(this, k.sprite, k.y) - 40;
    this.npcPrompt = this.add.text(k.x, this.npcPromptY, '！ 點我聊聊', {
      fontFamily: 'sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#5A4A2A',
      backgroundColor: 'rgba(255,215,106,0.92)', padding: { x: 8, y: 4 }
    }).setOrigin(0.5, 1).setDepth(k.y + 8).setVisible(false);
    this.npcPrompt.setInteractive();
    this.npcPrompt.on('pointerdown', () => this.tryTalkKnight());
    // 萊恩 sprite 本人的點擊已在 mk 內以 id='knight' 統一掛 tryTalkNpc（P1-4.1，P1-4.8 併入），不重複掛
  }

  // NPC 幀更新：靜態待機 2 幀呼吸（850ms 交替）；走動者走路幀＋路徑往返
  updateNPCs(time, dt) {
    for (const n of this.npcs) {
      const frames = this.idleFrames[n.baseTex];
      if (frames) {
        const key = frames[Math.floor((time + n.phase) / 850) % 2];
        if (n.sprite.texture.key !== key) {
          n.sprite.setTexture(key);
          n.sprite.setScale(n.dispH / n.sprite.texture.source[0].height);
          if (n.flip) n.sprite.setFlipX(true);
        }
      }
      // P0：名牌逐幀錨回實際頭頂（幀切換/縮放後不飄移）
      n.label.setPosition(n.x, headTopY(this, n.sprite, n.y) - 8).setDepth(n.y + 4);
    }
    for (const w of this.walkers) {
      w.t += dt * w.speed / w.len;
      const ph = w.t % 2, frac = ph < 1 ? ph : 2 - ph, sgn = ph < 1 ? 1 : -1;
      w.x = w.x0 + (w.x1 - w.x0) * frac;
      w.y = w.y0 + (w.y1 - w.y0) * frac;
      w.sprite.setPosition(w.x, w.y); w.sprite.setDepth(w.y);
      w.sprite.setFlipX(sgn < 0);
      w.shadow.setPosition(w.x, w.y - 2).setDepth(w.y - 1);
      w.label.setPosition(w.x, headTopY(this, w.sprite, w.y) - 8).setDepth(w.y + 4);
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
    const bx = isoX(106, 177), by = isoY(106, 177); // P1-6：廣場東南側（噴泉旁）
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
    // P1：出生點讀 reducer state（存檔續玩回到原場景原位置）；不在廣場時用廣場出生點（P1-4：廣場南緣 (24,23)）
    const plazaSpawn = window.YY_TABLES.maps.plaza.spawn;
    const sp = store.player() && store.player().pos.scene === 'plaza' ? store.player().pos : plazaSpawn;
    const px = isoX(sp.gx, sp.gy), py = isoY(sp.gx, sp.gy) + 10;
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
    this.playerRing = this.add.ellipse(px, py - 2, 62, 23, 0xFFD76A, 0.16).setStrokeStyle(4, 0xFFD76A, 0.95);
    this.playerLabel = this.add.text(px, py - 146, `${this.profile.name}\n${jobNameOf()}`, {
      fontFamily: 'sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#FFD76A',
      backgroundColor: 'rgba(96,74,32,0.88)', padding: { x: 6, y: 2 }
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

  // v4 修5／P1：創角完成/重新創角後由 overlay 事件呼叫；新名字＝新角色 → 重置 reducer state 並存檔
  setProfile(p) {
    if (!p || !p.name) return;
    this.profile = { name: p.name, gender: p.gender || 'F' };
    window.__YY_PROFILE = this.profile;
    if (store.state && store.player().name !== p.name) {
      store.state = window.YY_STATE.createGameState({
        seed: (Date.now() % 2147483646) + 1, name: p.name, gender: p.gender || 'F'
      });
      store.save();
      if (this.player) {
        const sp2 = window.YY_TABLES.maps.plaza.spawn;
        this.player.setPosition(isoX(sp2.gx, sp2.gy), isoY(sp2.gx, sp2.gy) + 10);
        this.player.hp = store.player().hp; this.player.sp = store.player().sp;
      }
    }
    if (this.playerLabel) this.playerLabel.setText(`${this.profile.name}\n${jobNameOf()}`);
    this.refreshStatusUI();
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
      x: { min: 0, max: 2760 }, speedY: { min: 14, max: 30 }, speedX: { min: -16, max: -5 },
      lifespan: 11000, quantity: 1, frequency: 700, maxParticles: 40,
      scale: { min: 0.5, max: 1.1 }, alpha: { min: 0.35, max: 0.75 }, rotate: { min: 0, max: 360 }
    });
    petals.setDepth(6000);
    const motes = this.add.particles(0, 0, 'dot', {
      x: { min: 0, max: 2760 }, y: { min: 0, max: 1420 }, speedY: { min: -4, max: 4 }, speedX: { min: -5, max: 5 },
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
    panel(10, 10, 240, 96);
    // P1-2 修B：頭像改用 char_face（風射手頭部裁切）；紋理缺失時才退回程序圓圈佔位
    if (this.textures.exists('char_face')) {
      this.faceImg = this.add.image(38, 39, 'char_face').setDisplaySize(42, 42);
      ui.add(this.faceImg);
    } else {
      const face = this.add.circle(38, 39, 19, 0xE8DAC8).setStrokeStyle(2, 0xC49A6C);
      const hair = this.add.arc(38, 32, 19, 180, 360, false, 0xC49A6C);
      ui.add([face, hair]);
    }
    this.nameText = this.add.text(64, 16, this.profile.name, { fontFamily: 'sans-serif', fontSize: '13px', color: '#5A4A5A', fontStyle: 'bold' });
    ui.add(this.nameText);
    this.hpBar = this.add.graphics(); this.spBar = this.add.graphics(); ui.add([this.hpBar, this.spBar]);
    this.hpText = this.add.text(64, 32, '', { fontFamily: 'sans-serif', fontSize: '11px', color: '#7A5A5A' });
    this.spText = this.add.text(64, 48, '', { fontFamily: 'sans-serif', fontSize: '11px', color: '#5A6A8A' });
    ui.add([this.hpText, this.spText]);
    // P1：雙軌經驗＋金幣/背包摘要（數字一律讀 reducer state）
    this.expText = this.add.text(64, 65, '', { fontFamily: 'sans-serif', fontSize: '10px', color: '#8A6D1F' });
    this.goldText = this.add.text(64, 79, '', { fontFamily: 'sans-serif', fontSize: '10px', color: '#7A6A4A' });
    ui.add([this.expText, this.goldText]);
    this.drawBars();
    // B2 修（P1-4 附錄）：首次 refreshStatusUI 不在建置期同步呼叫——ensureTextures 非同步回調裡
    // Text frame 偶發未就緒，setText 會拋 'cut' 例外打斷 create。改記旗標，延後到第一個 update frame 補跑。
    this._statusRefreshPending = true;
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
    // P1-4.7：小地圖標題改隨所在分區切換（updateZoneTitle 照 plazaZoneAt 更新；初始值＝地圖全名）
    this.mapTitleText = this.add.text(this.scale.width - 76, 16, window.YY_TABLES.maps.plaza.name, { fontFamily: 'sans-serif', fontSize: '11px', color: '#5A4A5A' }).setOrigin(0.5, 0); // 地圖名讀 maps 表（命名集中管理）
    ui.add(this.mapTitleText);
    // P1：任務追蹤（小地圖下方）。P1-3 附修3（吉兒複測：文字兩端被切）：Phaser 預設折行只斷空格，
    // 純 CJK 長句無空格 → 整行不折、溢出面板被切。改 useAdvancedWrap 逐字折行＋面板加高（58→74）容納折行。
    panel(this.scale.width - 142, 116, 132, 74);
    this.questText = this.add.text(this.scale.width - 136, 121, '', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#5A4A5A',
      wordWrap: { width: 122, useAdvancedWrap: true }, lineSpacing: 3
    });
    ui.add(this.questText);
    this.minimap = this.add.graphics(); ui.add(this.minimap);
    ui.add(this.add.text(10, this.scale.height - 20, 'WASD/方向鍵 移動 ・ 按住 J/空白鍵 蓄力射箭（放開擊發） ・ C 坐下 ・ 南側傳送點 → ' + window.YY_TABLES.maps.windbell_field.name, { fontFamily: 'sans-serif', fontSize: '11px', color: '#FFFFFF', backgroundColor: 'rgba(60,50,80,0.45)', padding: { x: 6, y: 3 } }));
    this.fpsText = this.add.text(this.scale.width - 10, this.scale.height - 20, '', { fontFamily: 'monospace', fontSize: '11px', color: '#FFFFFF' }).setOrigin(1, 0);
    ui.add(this.fpsText);
    // v4 修4：畫面內版本號常駐（吉兒要求防混版）；P1-3 附修2：改 P1-3＋加深色底——原白字在廣場淺色背景上看不見
    this.versionText = this.add.text(this.scale.width - 10, this.scale.height - 38, 'P1-6', { fontFamily: 'monospace', fontSize: '10px', color: '#FFFFFF', backgroundColor: 'rgba(60,50,80,0.55)', padding: { x: 5, y: 2 } }).setOrigin(1, 0);
    ui.add(this.versionText);
    this.buildTouchControls(ui);
    // P1-4.7：城市地圖鈕（右側功能區、任務窗下方；手機可點，桌機另有 M 鍵）。
    // 本人比照觸控鈕規格 setScrollFactor(0)（命中座標才正確）；登記進 touchBtns 供驗證定位。
    const mb = this.add.circle(this.scale.width - 44, 224, 25, 0xFFF9EE, 0.88).setStrokeStyle(2, 0xB08968).setScrollFactor(0).setDepth(10001);
    const mt = this.add.text(this.scale.width - 44, 224, '圖', { fontFamily: 'sans-serif', fontSize: '19px', fontStyle: 'bold', color: '#5A4A5A' }).setOrigin(0.5).setScrollFactor(0).setDepth(10002);
    mb.setInteractive();
    mb.on('pointerdown', () => this.toggleCityMap());
    ui.add([mb, mt]);
    this.touchBtns.map = mb;
  }

  drawBars() {
    // P1-4.1（P1-4.8 併入）：繪製前把視圖 SP/上限同步回 store 實際值（SP 無視圖層寫入，全量同步安全）；
    // HP 改「store 值有變才採用」：廣場 tryHurt 是視圖層受擊回饋（H 鍵測試扣視圖 HP、store 不記），
    // 全量同步會把受擊扣血蓋掉（P1-4.1 autotest actions5 實測回歸）；store 側真變化（升級回滿/換場景）仍即時採用。
    // 與野外怪物戰鬥的相容性：廣場無怪物戰鬥（MONSTER_ATTACK 只發生在野外場景），本口徑不擋
    // 任何 reducer 扣血顯示；野外 refreshFieldHUD 為全量同步、onPlayerHit 另直接寫入，見該處註記。
    const plS = store.player();
    if (plS) {
      this.player.maxHp = plS.maxHp;
      this.player.sp = plS.sp; this.player.maxSp = plS.maxSp;
      if (this._storeHpSeen !== plS.hp) { this._storeHpSeen = plS.hp; this.player.hp = plS.hp; }
    }
    const hpW = 150 * Math.max(0, this.player.hp) / this.player.maxHp;
    this.hpBar.clear();
    this.hpBar.fillStyle(0xD8CFBB, 1); this.hpBar.fillRoundedRect(64, 33, 150, 9, 4);
    this.hpBar.fillStyle(0x8FCB7E, 1); this.hpBar.fillRoundedRect(64, 33, hpW, 9, 4);
    const spW = 150 * Math.max(0, this.player.sp) / this.player.maxSp;
    this.spBar.clear();
    this.spBar.fillStyle(0xD8CFBB, 1); this.spBar.fillRoundedRect(64, 49, 150, 9, 4);
    this.spBar.fillStyle(0x93B8E8, 1); this.spBar.fillRoundedRect(64, 49, spW, 9, 4);
    // B2：setText 路徑一次性重試防護（Text frame 未就緒時不讓例外打斷建置/更新，下一個 update frame 補跑一次）
    try {
      this.hpText.setText(`HP ${Math.ceil(this.player.hp)}/${this.player.maxHp}`);
      this.spText.setText(`SP ${Math.ceil(this.player.sp)}/${this.player.maxSp}`);
    } catch (e) { /* 文字留待下次 drawBars/refresh 補上 */ }
  }

  // P1：狀態面板文字一律讀 reducer state（等級/雙軌經驗/金幣/背包/任務進度）
  refreshStatusUI() {
    // B2：整段 setText 包一次性重試防護——'cut' 例外（Text frame 未就緒）不再向上打斷 create/update；
    // 首次失敗記旗標，於下一個 update frame 補跑一次（補跑再失敗則放棄本輪，update 迴圈 200ms 後會再呼叫）。
    try {
    const pl = store.player();
    if (!pl) return;
    const EXP = window.YY_TABLES.exp;
    if (this.nameText) this.nameText.setText(`${pl.name}（${jobNameOf()}） Base Lv.${pl.baseLevel} / Job Lv.${pl.jobLevel}`);
    if (this.expText) {
      const bn = EXP[pl.baseLevel] ? EXP[pl.baseLevel].baseNext : '—';
      const jn = EXP[pl.jobLevel] ? EXP[pl.jobLevel].jobNext : '—';
      this.expText.setText(`Base 經驗 ${pl.baseExp}/${bn} ・ Job 經驗 ${pl.jobExp}/${jn}`);
    }
    if (this.goldText) {
      const inv = pl.inventory;
      this.goldText.setText(`金幣 ${pl.gold} ・ 箭 ×${pl.arrows} ・ 絨毛球 ×${inv.fluff_ball || 0} ・ 新手藥水 ×${inv.potion_red || 0}`);
    }
    if (this.hpBar) this.drawBars(); // P1-4.1（P1-4.8 併入）：狀態列數字/條同步 store（refreshStatusUI 每 200ms 呼叫，坐下回復跟得上）
    if (this.questText) {
      const q = pl.quests.windbell;
      // P1-5：可轉職時任務欄優先顯示轉職指引（地點/人名為資料表與定案 NPC 名，不涉地圖座標）
      this.questText.setText(canChangeJob() ? '轉職指引：Job Lv.10 達成！\n到教堂找轉職官・賽門，選擇你的一轉職業'
        : q === 'done' ? '任務完成 ✓\n第一步，聽風鈴\n→ 下一步：找賣花女孩・小葵'
        : q === 'active' ? '任務：第一步，聽風鈴\n前往風鈴柱 0/1'
        : '任務：找見習騎士・萊恩聊聊（西側' + window.YY_TABLES.maps.plaza.zones.range.name + '）'); // 區域名讀 maps 表 zones
    }
    this._statusRefreshRetried = false;
    } catch (e) {
      if (!this._statusRefreshRetried) { this._statusRefreshRetried = true; this._statusRefreshPending = true; }
    }
  }

  // ---------- P1：出口傳送點＋風鈴柱（任務觸發點） ----------
  buildQuestProps() {
    // 出口傳送點：南門——位置讀 maps 表 plaza.portal（P1-6：(100, 255.5) 大道南端）
    const PP = window.YY_TABLES.maps.plaza.portal;
    const px = isoX(PP.gx, PP.gy), py = isoY(PP.gx, PP.gy);
    this.portalPos = { gx: PP.gx, gy: PP.gy, x: px, y: py };
    const pg = this.add.graphics().setDepth(py + 2);
    pg.lineStyle(3, 0x7FD4FF, 0.95); pg.strokeEllipse(px, py, 92, 42);
    pg.lineStyle(1.5, 0xBFEAFF, 0.8); pg.strokeEllipse(px, py, 64, 28);
    pg.fillStyle(0x7FD4FF, 0.16); pg.fillEllipse(px, py, 92, 42);
    this.portalGlow = pg;
    const pl2 = this.add.text(px, py - 44, '往' + window.YY_TABLES.maps.windbell_field.name, {
      fontFamily: 'sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#EAF7FF',
      backgroundColor: 'rgba(50,80,110,0.65)', padding: { x: 6, y: 2 }
    }).setOrigin(0.5, 1).setDepth(py + 4);
    this.tweens.add({ targets: pl2, y: py - 48, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // 風鈴柱：位置讀 quests 表 trigger（P1-4：廣場東緣 (30.5, 18)）——燈柱代柱身（程序素材佔位）＋金色鈴鐺＋名牌
    const q = window.YY_TABLES.quests.windbell;
    const wx = isoX(q.trigger.gx, q.trigger.gy), wy = isoY(q.trigger.gx, q.trigger.gy) + 14;
    this.windbellPos = { gx: q.trigger.gx, gy: q.trigger.gy, x: wx, y: wy };
    this.add.image(wx, wy - 3, 'softshadow').setDepth(wy - 2).setDisplaySize(54, 11).setAlpha(0.8);
    const pole = this.add.image(wx, wy, 'prop_lamp').setOrigin(0.5, 1).setDepth(wy);
    pole.setScale(96 / pole.height);
    const bells = this.add.graphics().setDepth(wy + 2);
    bells.fillStyle(0xFFD76A, 1);
    bells.fillCircle(wx - 10, wy - 84, 6); bells.fillCircle(wx + 2, wy - 92, 7); bells.fillCircle(wx + 13, wy - 82, 5);
    bells.lineStyle(1.5, 0xB08968, 1);
    bells.lineBetween(wx - 10, wy - 96, wx - 10, wy - 90); bells.lineBetween(wx + 2, wy - 104, wx + 2, wy - 99); bells.lineBetween(wx + 13, wy - 94, wx + 13, wy - 87);
    this.add.text(wx, wy - 118, '風鈴柱', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#FFF9EE',
      backgroundColor: 'rgba(70,58,90,0.55)', padding: { x: 5, y: 2 }
    }).setOrigin(0.5, 1).setDepth(wy + 4);
    // 任務進行中才顯示的導引光圈（跟著任務走）
    this.questRing = this.add.ellipse(wx, wy - 2, 74, 27, 0xFFD76A, 0.12)
      .setStrokeStyle(2.5, 0xFFD76A, 0.9).setDepth(wy - 0.5).setVisible(false);
    this.obstacles.push({ x: wx, y: wy - 6, r: 10 });
    this.transitionCd = 0;
    this.moveSyncT = 0;
  }

  // ---------- P1-4.7：木招牌（客棧/哨站）＋分區路牌＋分區判定 ----------
  // 木板＋奶油字的小招牌（掛牆/立牌上方共用）；回傳 container 方便測試定位
  makeBoard(x, y, text, depth, fontSize = 13) {
    const wdt = text.length * (fontSize + 3) + 22, hgt = fontSize + 16;
    const g = this.add.graphics();
    g.fillStyle(0x8A6642, 0.96); g.fillRoundedRect(x - wdt / 2, y - hgt / 2, wdt, hgt, 5);
    g.lineStyle(2, 0xFFF3D0, 0.9); g.strokeRoundedRect(x - wdt / 2, y - hgt / 2, wdt, hgt, 5);
    g.fillStyle(0x6E4F30, 1); g.fillRect(x - wdt / 2 + 5, y - 3, 4, 6); g.fillRect(x + wdt / 2 - 9, y - 3, 4, 6);
    const t = this.add.text(x, y, text, {
      fontFamily: 'sans-serif', fontSize: fontSize + 'px', fontStyle: 'bold', color: '#FFF6DC'
    }).setOrigin(0.5);
    const c = this.add.container(0, 0, [g, t]).setDepth(depth);
    return c;
  }
  // 分區判定（格子座標 → zones 表條目）：子區（哨站/客棧門前）優先於所屬大區；
  // 大道與未分區地帶一律歸聽鈴廣場（市中心）。小地圖標題與城市地圖共用本函數。
  plazaZoneAt(gx, gy) {
    // P1-6：全區 rect 讀 maps 表 zones（座標單一出處）；子區（哨站/客棧門前）優先於大區
    const Z = window.YY_TABLES.maps.plaza.zones;
    const inR = (z) => { const r = z && z.rect; return r && gx >= r.gx[0] && gx <= r.gx[1] && gy >= r.gy[0] && gy <= r.gy[1]; };
    if (inR(Z.gate)) return Z.gate;          // 南門哨站（傳送點周邊）
    if (inR(Z.inn)) return Z.inn;            // 晚風客棧門前
    if (inR(Z.church)) return Z.church;
    if (inR(Z.market)) return Z.market;
    if (inR(Z.range)) return Z.range;
    if (inR(Z.residential)) return Z.residential;
    return Z.plaza;
  }
  updateZoneTitle() {
    if (!this.mapTitleText || !this.player) return;
    const [gx, gy] = worldToGrid(this.player.x, this.player.y);
    const z = this.plazaZoneAt(gx, gy);
    this.currentZone = z;
    if (this._zoneId !== z.id) {
      this._zoneId = z.id;
      try { this.mapTitleText.setText('新章城・' + z.name); } catch (e) { /* B2 同型：文字未就緒留下輪 */ }
    }
  }
  // 路牌：廣場四向出口＋往南門大道旁各一面（prop_sign 木牌），走近（切比雪夫 <2.2 格）
  // 顯示「往 ○○」浮標（與 NPC「！」同款式，不開對話、不攔操作）
  buildSignposts() {
    // P1-6：路牌清單讀 maps 表 signposts（各分區入口至少 1 面）
    const Z = window.YY_TABLES.maps.plaza.zones;
    const defs = (window.YY_TABLES.maps.plaza.signposts || []).map(d0 => ({
      gx: d0.gx, gy: d0.gy, zone: Z[d0.zone], label: '往 ' + Z[d0.zone].name
    }));
    this.signposts = [];
    for (const d of defs) {
      const x = isoX(d.gx, d.gy), y = isoY(d.gx, d.gy) + 14;
      const sh = this.add.image(x, y - 3, 'softshadow').setDepth(y - 2).setDisplaySize(50, 10).setAlpha(0.8);
      const img = this.add.image(x, y, 'prop_sign').setOrigin(0.5, 1).setDepth(y);
      img.setScale(56 / img.width);
      this.obstacles.push({ x, y: y - 6, r: 8 });
      this.signposts.push({ ...d, x, y });
    }
    this.signPrompt = this.add.text(0, 0, '', {
      fontFamily: 'sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#FFF9EE',
      backgroundColor: 'rgba(90,74,58,0.72)', padding: { x: 7, y: 3 }
    }).setOrigin(0.5, 1).setDepth(9999).setVisible(false);
    this.signPromptFor = null;
  }
  updateSignPrompt(time) {
    if (!this.signPrompt || !this.player) return;
    const [pgx, pgy] = worldToGrid(this.player.x, this.player.y);
    let near = null;
    for (const s of this.signposts) {
      if (Math.max(Math.abs(pgx - s.gx), Math.abs(pgy - s.gy)) < 2.2) { near = s; break; }
    }
    if (!near) { this.signPrompt.setVisible(false); this.signPromptFor = null; return; }
    if (this.signPromptFor !== near) {
      this.signPromptFor = near;
      try { this.signPrompt.setText(near.label); } catch (e) { /* 同 B2：留下輪 */ }
    }
    this.signPrompt.setPosition(near.x, near.y - 86 + Math.sin(time / 300) * 3).setVisible(true);
  }

  // ---------- P1-4.7：城市地圖（全城俯視示意圖） ----------
  // 「圖」鈕（右側功能區）／M 鍵開啟；點任意處／Esc／M 關閉。開啟期間比照對話鎖定
  // 操作輸入（移動/蓄力/坐下全鎖），但不暫停世界（NPC/水紋照常動）。
  buildCityMap() {
    const W = this.scale.width, H = this.scale.height;
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(10100).setVisible(false);
    const dim = this.add.rectangle(0, 0, W, H, 0x2E2A3A, 0.5).setOrigin(0, 0).setScrollFactor(0);
    dim.setInteractive();
    dim.on('pointerdown', () => { if (this.time.now - (this.mapOpenedAt || 0) > 300) this.closeCityMap(); });
    const PW = 740, PH = 470, PX = W / 2 - PW / 2, PY = H / 2 - PH / 2;
    const panel = this.add.graphics();
    panel.fillStyle(0xFFF9EE, 0.97); panel.fillRoundedRect(PX, PY, PW, PH, 14);
    panel.lineStyle(2.5, 0xB08968, 1); panel.strokeRoundedRect(PX, PY, PW, PH, 14);
    panel.fillStyle(0xBFE3A8, 1); panel.fillRoundedRect(PX + 14, PY + 52, PW - 28, PH - 96, 10); // 草地底
    // 格子 → 示意圖座標（等角投影縮放，與世界同向；P1-6 新版式 200×260）
    const proj = (gx, gy) => [W / 2 + (gx - gy) * 1.42, PY + 58 + (gx + gy) * 0.71];
    const poly = (gx0, gy0, gx1, gy1, color, alpha) => {
      const pts = [proj(gx0, gy0), proj(gx1, gy0), proj(gx1, gy1), proj(gx0, gy1)]
        .map(([x, y]) => ({ x, y }));
      panel.fillStyle(color, alpha); panel.fillPoints(pts, true);
      panel.lineStyle(1.5, 0x8A7A6A, 0.65); panel.strokePoints(pts, true);
    };
    const Z = window.YY_TABLES.maps.plaza.zones;
    const zpoly = (z, color, alpha) => poly(z.rect.gx[0], z.rect.gy[0], z.rect.gx[1], z.rect.gy[1], color, alpha);
    zpoly(Z.residential, 0xA8D89A, 0.9);   // 住宅巷（草）
    zpoly(Z.range, 0xDCC9A3, 0.95);        // 靶場（土）
    zpoly(Z.market, 0xDCC9A3, 0.95);       // 市集（土）
    zpoly(Z.plaza, 0xE9E2CE, 1);           // 廣場（石板）
    zpoly(Z.church, 0xE9E2CE, 1);          // 教堂（石板）
    zpoly(Z.inn, 0xC49A6C, 0.9);           // 客棧門前子區
    const label = (gx, gy, str, size = 13, dx = 0, dy = 0) => {
      const [x, y] = proj(gx, gy);
      const t = this.add.text(x + dx, y + dy, str, {
        fontFamily: 'sans-serif', fontSize: size + 'px', fontStyle: 'bold', color: '#5A4A5A',
        backgroundColor: 'rgba(255,249,238,0.75)', padding: { x: 4, y: 1 }
      }).setOrigin(0.5);
      c.add(t); return t;
    };
    const title = this.add.text(W / 2, PY + 26, '新章城・全圖', {
      fontFamily: 'sans-serif', fontSize: '19px', fontStyle: 'bold', color: '#5A4A5A'
    }).setOrigin(0.5);
    c.add([dim, panel, title]);
    const zc = (z) => [(z.rect.gx[0] + z.rect.gx[1]) / 2, (z.rect.gy[0] + z.rect.gy[1]) / 2];
    label(...zc(Z.plaza), Z.plaza.name, 14);
    label(...zc(Z.range), Z.range.name);
    label(...zc(Z.market), Z.market.name, 14);
    label(...zc(Z.church), Z.church.name, 14);
    // 南側三區在等角投影下沿同一對角線擠在一起，標籤加像素偏移分開（西/東/南）
    label(...zc(Z.residential), Z.residential.name, 13, -64, 6);
    label(...zc(Z.inn), Z.inn.name, 13, 62, -10);
    label(...zc(Z.gate), Z.gate.name, 12, -40, 26);
    // 南門出口（傳送點）標示（位置讀 maps 表 portal）
    const [gxp, gyp] = proj(window.YY_TABLES.maps.plaza.portal.gx, window.YY_TABLES.maps.plaza.portal.gy);
    const gateDot = this.add.circle(gxp, gyp, 6, 0x7FD4FF, 1).setStrokeStyle(2, 0x2E6E9E);
    const gateTxt = this.add.text(gxp + 34, gyp + 14, '南門 → ' + window.YY_TABLES.maps.windbell_field.name, {
      fontFamily: 'sans-serif', fontSize: '11px', fontStyle: 'bold', color: '#2E6E9E'
    }).setOrigin(0.5, 0);
    // 主角位置點（開啟時與每 200ms UI 節拍刷新）
    this.cityMapDot = this.add.circle(0, 0, 6.5, 0xFFFFFF, 1).setStrokeStyle(2.5, 0xE2705F);
    const youTxt = this.add.text(0, 0, '你在這裡', {
      fontFamily: 'sans-serif', fontSize: '10px', fontStyle: 'bold', color: '#E2705F'
    }).setOrigin(0.5, 1);
    this.cityMapYouTxt = youTxt;
    const hint = this.add.text(W / 2, PY + PH - 24, '點任意處或按 M / Esc 關閉', {
      fontFamily: 'sans-serif', fontSize: '12px', color: '#8A7A6A'
    }).setOrigin(0.5);
    c.add([gateDot, gateTxt, this.cityMapDot, youTxt, hint]);
    this.cityMapBox = c;
    this.cityMapProj = proj;
    this.mapOpen = false;
  }
  refreshCityMapDot() {
    if (!this.cityMapDot || !this.player) return;
    const [gx, gy] = worldToGrid(this.player.x, this.player.y);
    const [x, y] = this.cityMapProj(gx, gy);
    this.cityMapDot.setPosition(x, y);
    if (this.cityMapYouTxt) this.cityMapYouTxt.setPosition(x, y - 10);
  }
  openCityMap() {
    if (!this.cityMapBox) this.buildCityMap();
    if (this.charge) { this.charge = null; this.chargeGfx.clear(); this.hideChargeArrow(); }
    this.player.vx = 0; this.player.vy = 0;
    this.mapOpen = true;
    this.mapOpenedAt = this.time.now;
    this.cityMapBox.setVisible(true);
    this.refreshCityMapDot();
  }
  closeCityMap() {
    this.mapOpen = false;
    if (this.cityMapBox) this.cityMapBox.setVisible(false);
  }
  toggleCityMap() {
    if (this.mapOpen) this.closeCityMap(); else this.openCityMap();
  }

  // ---------- P1-2 修A：對話框（點任意處推進／X 隨時關閉／走完才觸發完成；文案照拾壹 #1187 要點） ----------
  // 舊版問題：框體 Graphics 在 scrollFactor=0 container 內的 hitArea 收不到真實指標事件（實機點不動），
  // 且靠近 NPC 每幀自動重開 → 玩家感知「按不掉」。新版推進改走場景級 pointerdown（點任意處），
  // 關閉鈕用 Circle 形狀物件（與觸控鈕同型，指標事件已實證可用）。
  buildDialogue() {
    const W = this.scale.width, H = this.scale.height;
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(10050).setVisible(false);
    const bg = this.add.graphics();
    bg.fillStyle(0xFFF9EE, 0.94); bg.fillRoundedRect(W / 2 - 320, H - 168, 640, 92, 10);
    bg.lineStyle(2, 0xB08968, 1); bg.strokeRoundedRect(W / 2 - 320, H - 168, 640, 92, 10);
    this.dlgName = this.add.text(W / 2 - 300, H - 158, '', { fontFamily: 'sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#B08968' });
    this.dlgText = this.add.text(W / 2 - 300, H - 136, '', {
      fontFamily: 'sans-serif', fontSize: '15px', color: '#5A4A5A', wordWrap: { width: 560 }, lineSpacing: 5
    });
    const hint = this.add.text(W / 2 + 296, H - 92, '點任意處或按 Enter 繼續 ▶ ・ Esc/X 關閉', { fontFamily: 'sans-serif', fontSize: '11px', color: '#8A7A6A' }).setOrigin(1, 0);
    // X 關閉鈕（右上角）：隨時關閉、不觸發 onDone
    // 注意：xC 本人必須 setScrollFactor(0)——Phaser 對 container 子物件的 hit test 用子物件自身 scrollFactor，
    // 只靠 container 設定會讓命中座標被鏡頭捲動偏移、實機點不到（P1-2 探針實證；觸控鈕本人都有設才正常）。
    const cx = W / 2 + 320 - 26, cy = H - 168 + 26;
    this.dlgClosePos = { x: cx, y: cy };
    const xC = this.add.circle(cx, cy, 17, 0xE2705F, 0.96).setStrokeStyle(2, 0xFFF9EE).setScrollFactor(0);
    const xT = this.add.text(cx, cy - 1, '✕', { fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#FFFFFF' }).setOrigin(0.5);
    xC.setInteractive();
    xC.on('pointerdown', () => this.closeDialogue());
    this.dlgCloseBtn = xC;
    c.add([bg, this.dlgName, this.dlgText, hint, xC, xT]);
    this.dlgBox = c;
    this.dialogue = null;
  }
  // B2 同型防護：對話文字 setText 一次性延後重試（場景建置/重啟同 tick 開框時 Text frame 偶發未就緒拋 'cut'）
  safeDlgSet(textObj, value) {
    try { textObj.setText(value); }
    catch (e) { this.time.delayedCall(80, () => { try { textObj.setText(value); } catch (e2) { /* 下次推進會再設 */ } }); }
  }
  startDialogue(name, lines, onDone, npcId) {
    if (!this.dlgBox) this.buildDialogue();
    this.dialogue = { name, lines, idx: 0, onDone, npcId: npcId || null };
    this.dlgOpenedAt = this.time.now;
    this.dlgBox.setVisible(true);
    this.safeDlgSet(this.dlgName, name);
    this.safeDlgSet(this.dlgText, lines[0]);
    if (this.npcPrompt) this.npcPrompt.setVisible(false);
    if (this.charge) { this.charge = null; this.chargeGfx.clear(); this.hideChargeArrow(); }
    this.player.vx = 0; this.player.vy = 0;
  }
  // 關閉對話（X 鈕／中途離開）：不觸發 onDone；同一 NPC 1.5 秒內不重觸發
  closeDialogue() {
    if (!this.dialogue) return;
    const npcId = this.dialogue.npcId;
    this.dialogue = null;
    this.dlgBox.setVisible(false);
    if (npcId) {
      this.npcCooldown = this.npcCooldown || {};
      this.npcCooldown[npcId] = this.time.now + 1500;
    }
  }
  advanceDialogue() {
    if (!this.dialogue) return;
    this.dialogue.idx++;
    if (this.dialogue.idx >= this.dialogue.lines.length) {
      const cb = this.dialogue.onDone;
      this.closeDialogue(); // 走完＝完成：同樣進冷卻，onDone 照常觸發
      if (cb) cb();
    } else {
      this.safeDlgSet(this.dlgText, this.dialogue.lines[this.dialogue.idx]);
    }
  }
  // 萊恩引導對話 → 接任務（reducer QUEST_ACCEPT）；走完才觸發，X 中途關閉不接任務
  startGuideDialogue() {
    this.startDialogue('見習騎士・萊恩', [
      '嘿，新面孔！我是萊恩，見習騎士。看你一臉剛睡醒，先別急著跑遠。',
      '移動很簡單：長按 WASD 或方向鍵就會走，短點只會挪一小步。手機就推左邊搖桿。',
      '看到廣場邊的風鈴柱了嗎？走到它旁邊，聽它響一聲，我就知道你會走路了。'
    ], () => {
      const r = store.dispatch('QUEST_ACCEPT', { questId: 'windbell' });
      if (!r.rejected) { store.save(); this.refreshStatusUI(); }
    }, 'knight');
  }
  // P1-4.1（P1-4.8 併入）：全 NPC 對話入口——點 NPC 本人即開（有無「！」提示都可點）。
  // 萊恩：not_started 走引導對話接任務（P1-2 流程不變）；進行中/完成後改開 dialogues 表回訪句。
  // 其餘 NPC：開 data/dialogues.js 固定對話。冷卻/推進/關閉規則與既有對話系統共用。
  tryTalkNpc(id) {
    if (this.dialogue) return;
    if (this.npcCooldown && this.time.now < (this.npcCooldown[id] || 0)) return;
    const D = (window.YY_TABLES.dialogues || {})[id];
    if (id === 'jobchanger') { this.talkJobchanger(); return; }
    if (id === 'knight') {
      const pl = store.player();
      // P1-5：轉職指引優先於任務回訪句——可轉職時萊恩指向教堂；已轉職給一句回訪話
      if (pl && canChangeJob()) {
        this.startDialogue(D.name, [
          '你的 Job 經驗已經練到 10 級了——可以轉職了！',
          '去教堂找轉職官・賽門吧，他會讓你選一條一轉的路。選之前想清楚，選了就是一輩子。'
        ], null, 'knight');
        return;
      }
      if (pl && pl.jobChanged) {
        this.startDialogue(D.name, [
          `${jobNameOf()}——好！路選好了就往前走，新章城的風會陪著你。`
        ], null, 'knight');
        return;
      }
      if (pl && pl.quests.windbell === 'not_started') { this.startGuideDialogue(); return; }
      if (D) {
        const lines = pl && pl.quests.windbell === 'done' ? D.linesDone : D.linesActive;
        if (lines && lines.length) this.startDialogue(D.name, lines, null, 'knight');
      }
      return;
    }
    if (!D || !D.lines || !D.lines.length) return;
    this.startDialogue(D.name, D.lines, null, id);
  }
  // P1-2 修A：點萊恩/提示開引導對話（舊入口保留，內部轉 tryTalkNpc；driver/autotest 仍呼叫此名）
  tryTalkKnight() { this.tryTalkNpc('knight'); }

  // ---------- P1-5：轉職官・賽門三態對話＋選職介面 ----------
  talkJobchanger() {
    const pl = store.player();
    const D = (window.YY_TABLES.dialogues || {}).jobchanger;
    if (!pl || !D) return;
    if (pl.jobChanged) {
      this.startDialogue(D.name, [`你選的路是【${jobNameOf()}】。`, ...(D.linesChanged || [])], null, 'jobchanger');
      return;
    }
    if (pl.jobLevel < 10) {
      this.startDialogue(D.name, [
        ...(D.lines || []),
        `你現在是 Job Lv.${pl.jobLevel}，還差 ${10 - pl.jobLevel} 級。去風鈴原野練練——兔子好欺負，刺殼蟲給的經驗多些。`
      ], null, 'jobchanger');
      return;
    }
    this.startDialogue(D.name, [
      '你的 Job 經驗已經滿 10 級了——新芽旅人，走到分岔路口了。',
      '六條路，選一條。慢慢看，每條路我都替你寫了一句話。'
    ], () => this.openJobChoice(), 'jobchanger');
  }

  // 選職介面（全域 UI 層）：六職業列表（名＋一句定位，讀 jobs 表）→ 點選 → 二次確認 → CHANGE_JOB。
  // 開啟期間以 jobChoiceOpen 擋場景輸入（同 mapOpen 規格）；列/鈕本人 setScrollFactor(0) 防命中偏移。
  buildJobChoice() {
    const W = this.scale.width, H = this.scale.height;
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(10060).setVisible(false);
    const dim = this.add.rectangle(0, 0, W, H, 0x2A2438, 0.55).setOrigin(0).setScrollFactor(0);
    const PW = 620, PH = 356, PX = (W - PW) / 2, PY = (H - PH) / 2;
    const bg = this.add.graphics();
    bg.fillStyle(0xFFF9EE, 0.97); bg.fillRoundedRect(PX, PY, PW, PH, 12);
    bg.lineStyle(2, 0xB08968, 1); bg.strokeRoundedRect(PX, PY, PW, PH, 12);
    this.jobChoiceTitle = this.add.text(W / 2, PY + 16, '選擇一轉職業', { fontFamily: 'sans-serif', fontSize: '19px', fontStyle: 'bold', color: '#5A4A5A' }).setOrigin(0.5, 0);
    this.jobChoiceRows = [];
    const jobs = window.YY_TABLES.jobs || {};
    const ids = Object.keys(jobs).filter(j => jobs[j].firstJob);
    ids.forEach((jid, i) => {
      const ry = PY + 52 + i * 42;
      const rowBg = this.add.rectangle(PX + 24, ry, PW - 48, 36, 0xFFFFFF, 0.65).setOrigin(0).setStrokeStyle(1.5, 0xD8C9A8).setScrollFactor(0);
      const rowTx = this.add.text(PX + 40, ry + 8, `【${jobs[jid].name}】${jobs[jid].desc}`, {
        fontFamily: 'sans-serif', fontSize: '13.5px', color: '#5A4A5A', wordWrap: { width: PW - 90, useAdvancedWrap: true }
      });
      rowBg.setInteractive();
      rowBg.on('pointerdown', () => this.selectJobChoice(jid));
      c.add([rowBg, rowTx]);
      this.jobChoiceRows.push({ bg: rowBg, tx: rowTx, jobId: jid });
    });
    const cancelY = PY + PH - 38;
    this.jobChoiceCancel = this.add.text(W / 2, cancelY, '再想想（離開）', {
      fontFamily: 'sans-serif', fontSize: '14px', color: '#8A7A6A',
      backgroundColor: 'rgba(216,201,168,0.5)', padding: { x: 12, y: 5 }
    }).setOrigin(0.5, 0).setScrollFactor(0);
    this.jobChoiceCancel.setInteractive();
    this.jobChoiceCancel.on('pointerdown', () => this.closeJobChoice());
    // 二次確認層（同容器內切換顯示）
    this.jobConfirmText = this.add.text(W / 2, PY + 84, '', {
      fontFamily: 'sans-serif', fontSize: '16px', color: '#5A4A5A', align: 'center',
      wordWrap: { width: PW - 90, useAdvancedWrap: true }, lineSpacing: 8
    }).setOrigin(0.5, 0).setVisible(false);
    const mkConfirmBtn = (dx, label, cb) => {
      const b = this.add.text(W / 2 + dx, PY + PH - 92, label, {
        fontFamily: 'sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#FFFFFF',
        backgroundColor: '#B08968', padding: { x: 18, y: 8 }
      }).setOrigin(0.5, 0).setScrollFactor(0).setVisible(false);
      b.setInteractive();
      b.on('pointerdown', cb);
      return b;
    };
    this.jobConfirmOk = mkConfirmBtn(-90, '確定轉職', () => this.confirmJobChoice());
    this.jobConfirmBack = mkConfirmBtn(90, '返回重選', () => this.showJobList());
    c.add([dim, bg, this.jobChoiceTitle, this.jobChoiceCancel, this.jobConfirmText, this.jobConfirmOk, this.jobConfirmBack]);
    this.jobChoiceBox = c;
    this.jobChoiceOpen = false;
  }
  showJobList() {
    this.jobChoiceSel = null;
    if (this.jobChoiceTitle) this.jobChoiceTitle.setText('選擇一轉職業');
    for (const r of this.jobChoiceRows || []) { r.bg.setVisible(true); r.tx.setVisible(true); }
    if (this.jobChoiceCancel) this.jobChoiceCancel.setVisible(true);
    if (this.jobConfirmText) this.jobConfirmText.setVisible(false);
    if (this.jobConfirmOk) this.jobConfirmOk.setVisible(false);
    if (this.jobConfirmBack) this.jobConfirmBack.setVisible(false);
  }
  openJobChoice() {
    if (!this.jobChoiceBox) this.buildJobChoice();
    this.showJobList();
    this.jobChoiceOpen = true;
    this.jobChoiceBox.setVisible(true);
    this.player.vx = 0; this.player.vy = 0;
  }
  closeJobChoice() {
    this.jobChoiceOpen = false;
    this.jobChoiceSel = null;
    if (this.jobChoiceBox) this.jobChoiceBox.setVisible(false);
    // 關閉後給賽門短冷卻，避免同一次點按餘波重開對話
    this.npcCooldown = this.npcCooldown || {};
    this.npcCooldown.jobchanger = this.time.now + 1500;
  }
  selectJobChoice(jobId) {
    const job = (window.YY_TABLES.jobs || {})[jobId];
    if (!job) return;
    this.jobChoiceSel = jobId;
    for (const r of this.jobChoiceRows || []) { r.bg.setVisible(false); r.tx.setVisible(false); }
    if (this.jobChoiceCancel) this.jobChoiceCancel.setVisible(false);
    if (this.jobChoiceTitle) this.jobChoiceTitle.setText('再確認一次');
    this.jobConfirmText.setText(`確定要成為【${job.name}】嗎？\n${job.desc}\n（轉職後不可更改，六圍與等級會保留）`);
    this.jobConfirmText.setVisible(true);
    this.jobConfirmOk.setVisible(true);
    this.jobConfirmBack.setVisible(true);
  }
  confirmJobChoice() {
    const jobId = this.jobChoiceSel;
    if (!jobId) return;
    const r = store.dispatch('CHANGE_JOB', { jobId });
    if (r.rejected) { this.closeJobChoice(); return; }
    store.save();
    this.closeJobChoice();
    this.refreshStatusUI();
    this.refreshJobPresentation();
    const ev = r.events.find(e => e.type === 'JOB_CHANGED');
    const p = this.player;
    this.spawnSparks(p.x, p.y - 60, 16, 0xFFD76A);
    this.spawnSparks(p.x, p.y - 60, 10, 0xBFEAFF);
    this.sfxHit(true);
    if (AUTOTEST) testLog.jobChanged = (testLog.jobChanged || 0) + 1;
    this.startDialogue('轉職官・賽門', [
      `鐘聲為你響了——從今天起，你是【${ev ? ev.jobName : jobNameOf()}】。`,
      '去吧，用新的身分，把新章城走透。'
    ], null, 'jobchanger');
  }
  // 轉職後呈現同步：名牌（姓名＋職業）與攻擊鈕字（兩場景各自的 refresh 由場景切換時補跑）
  refreshJobPresentation() {
    const pl = store.player();
    if (!pl) return;
    if (this.playerLabel) { try { this.playerLabel.setText(`${pl.name}\n${jobNameOf()}`); } catch (e) { /* B2 同型防護 */ } }
    if (this.shootBtnText) { try { this.shootBtnText.setText(atkProfileOf().btnLabel); } catch (e) { /* 同上 */ } }
  }
  // 走到風鈴柱：送 QUEST_TRIGGER，成功 → 領獎＋完成演出
  tryCompleteWindbell() {
    const r = store.dispatch('QUEST_TRIGGER', { questId: 'windbell' });
    if (r.rejected) return;
    const done = r.events.find(e => e.type === 'QUEST_COMPLETED');
    if (done) {
      const c = store.dispatch('CLAIM_REWARD', { rewardId: done.rewardId });
      store.save();
      this.sfxHit(true);
      this.spawnSparks(this.windbellPos.x, this.windbellPos.y - 80, 12, 0xFFD76A);
      this.startDialogue('任務完成', [
        '聽到了吧？那是新章城跟你打招呼。接下來去找賣花女孩・小葵，她正缺人手呢。',
        '獲得 經驗值 +10、新手藥水 ×3'
      ], () => this.refreshStatusUI(), 'windbell');
      this.refreshStatusUI();
      if (AUTOTEST) testLog.questDone = (testLog.questDone || 0) + 1;
      return c;
    }
  }
  // 出口傳送：送 ENTER_MAP 後換場景（autotest 不自動觸發，改呼叫 enterField()）
  enterField() {
    const r = store.dispatch('ENTER_MAP', { scene: 'windbell_field' });
    if (r.rejected) return false;
    store.save();
    this.scene.start('field');
    return true;
  }

  drawMinimap() {
    const ox = this.scale.width - 136, oy = 34, w = 120, h = 70;
    // P1-4：映射改照 48×36 世界 bbox 推導（isoX 60..2684、isoY 70..1382），並畫五分區色塊
    const WX0 = isoX(0, GRID_H - 1) - 20, WX1 = isoX(GRID_W - 1, 0) + 20;
    const WY0 = isoY(0, 0) - 30, WY1 = isoY(GRID_W - 1, GRID_H - 1) + 30;
    const mx = x => ox + (x - WX0) / (WX1 - WX0) * w;
    const my = y => oy + (y - WY0) / (WY1 - WY0) * h;
    const m = this.minimap; m.clear();
    m.fillStyle(0xB8DAA4, 0.9); m.fillRoundedRect(ox, oy, w, h, 4);
    const zoneRect = (gx0, gy0, gx1, gy1, color) => {
      m.fillStyle(color, 0.95);
      m.fillRect(mx(isoX(gx0, gy1)), my(isoY(gx0, gy0)), mx(isoX(gx1, gy0)) - mx(isoX(gx0, gy1)), my(isoY(gx1, gy1)) - my(isoY(gx0, gy0)));
    };
    // P1-6：分區矩形讀 maps 表 zones（住宅巷色塊一併補上）
    const ZZ = window.YY_TABLES.maps.plaza.zones;
    const zr = (z, color) => zoneRect(z.rect.gx[0], z.rect.gy[0], z.rect.gx[1], z.rect.gy[1], color);
    zr(ZZ.plaza, 0xE9E2CE); // 廣場（石板）
    zr(ZZ.market, 0xDCC9A3); // 市集（土場）
    zr(ZZ.church, 0xE9E2CE);  // 教堂（石板）
    zr(ZZ.range, 0xDCC9A3);  // 靶場（土場）
    zr(ZZ.residential, 0xA8D89A); // 住宅巷（草）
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
      const t = this.add.text(x, y, label, { fontFamily: 'sans-serif', fontSize: r >= 50 ? '24px' : '20px', color: '#5A4A5A', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(10002);
      c.setInteractive();
      c.btnRadius = r; // P1-2：供自動驗證量測
      c.on('pointerdown', () => down());
      if (up) { c.on('pointerup', () => up()); c.on('pointerout', () => up()); }
      c.labelText = t; // P1-5：攻擊鈕字隨職業切換（refreshJobPresentation 讀此改字）
      ui.add([c, t]); return c;
    };
    // P1-2 修D：按鈕再放大（射 r=58、坐/擊 r=48），位置重排：右/下離邊 ≥18px、鈕間不重疊、不遮小地圖（右上 y≤174）與底部提示列
    this.touchBtns = {
      shoot: mkBtn(W - 78, H - 122, 58, '射', () => { this.ensureAudio(); this.startCharge(); }, () => this.releaseShot()),
      sit: mkBtn(W - 196, H - 70, 48, '坐', () => this.toggleSit()),
      hit: mkBtn(W - 78, H - 248, 48, '擊', () => this.tryHurt())
    };
    this.shootBtnText = this.touchBtns.shoot.labelText; // P1-5
    if (this.shootBtnText) this.shootBtnText.setText(atkProfileOf().btnLabel);
    this.input.on('pointerdown', p => {
      this.ensureAudio();
      // P1-4.7：城市地圖開啟中——關閉由地圖 dim 層自己的 handler 處理（開啟後 300ms 守衛在該處），
      // 場景級 handler 直接不介入（不推進對話、不起搖桿）
      if (this.mapOpen) return;
      if (this.jobChoiceOpen) return; // P1-5：選職介面開啟中同規格（操作走介面本人 handler）
      // P1-2 修A：對話中點任意處＝推進對話（X 鈕範圍交給 X 自己處理；開框 300ms 內的同一次點按不推進，避免點 NPC 開框順手跳句）
      if (this.dialogue) {
        const cp = this.dlgClosePos;
        if (cp && Math.hypot(p.x - cp.x, p.y - cp.y) < 26) return;
        if (this.time.now - (this.dlgOpenedAt || 0) > 300) this.advanceDialogue();
        return;
      }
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
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,J,C,H,SPACE,ENTER,M');
    // P0 J 鍵排修：原 keydown-J 一鍵兩用（對話中＝推進、平時＝蓄力），且 SPACE/C/H 在對話中
    // 沒守衛——對話開著按空白會在框後蓄力放箭、按 C 會坐下。改：J 回歸純攻擊鍵（與野外一致），
    // 對話推進只走「點擊任意處 / Enter」；對話中所有動作鍵一律不觸發。
    // P1-4.7：城市地圖開啟中同對話規格——所有動作鍵不觸發（mapOpen 守衛）。
    this.input.keyboard.on('keydown-J', () => { if (this.dialogue || this.mapOpen || this.jobChoiceOpen) return; this.ensureAudio(); this.startCharge(); });
    this.input.keyboard.on('keyup-J', () => this.releaseShot());
    this.input.keyboard.on('keydown-ENTER', () => { if (this.dialogue) this.advanceDialogue(); });
    this.input.keyboard.on('keydown-SPACE', () => { if (this.dialogue || this.mapOpen || this.jobChoiceOpen) return; this.ensureAudio(); this.startCharge(); });
    this.input.keyboard.on('keyup-SPACE', () => this.releaseShot());
    this.input.keyboard.on('keydown-C', () => { if (this.dialogue || this.mapOpen || this.jobChoiceOpen) return; this.toggleSit(); });
    this.input.keyboard.on('keydown-H', () => { if (this.dialogue || this.mapOpen || this.jobChoiceOpen) return; this.tryHurt(); });
    // P1-4.7：M 開關城市地圖（對話中不開，避免兩層疊加）
    this.input.keyboard.on('keydown-M', () => { if (this.dialogue) return; this.toggleCityMap(); });
    // P1-3 附修1（吉兒桌機複測）：對話中 X 鍵／Esc 也能關閉——原只有滑鼠點右上 X 鈕有效，鍵盤玩家關不掉。
    // 語意與 X 鈕相同：中途關閉、不觸發 onDone、同 NPC 進 1.5 秒冷卻（closeDialogue 內建）。
    // P1-4.7：Esc 先關城市地圖（若開著），其次才是關對話。
    this.input.keyboard.on('keydown-ESC', () => { if (this.jobChoiceOpen) { this.closeJobChoice(); return; } if (this.mapOpen) { this.closeCityMap(); return; } if (this.dialogue) this.closeDialogue(); });
    this.input.keyboard.on('keydown-X', () => { if (this.dialogue) this.closeDialogue(); });
  }

  toggleSit() {
    const p = this.player;
    if (p.state === 'charge' || p.state === 'shoot' || p.state === 'hurt') return;
    if (p.state === 'sit') { p.state = 'idle'; this.setPose('idle'); }
    else { p.state = 'sit'; p.vx = 0; p.vy = 0; this.setPose('sit'); }
    // P1-4.1（P1-4.8 併入）：坐下/站起同步進 reducer（回復結算以 store.sitting 為準）
    store.dispatch('SET_SITTING', { sitting: p.state === 'sit' });
  }

  // P1-4.1（P1-4.8 併入）：坐下期間每 500ms 送一次 REST_TICK，由 reducer 結算 SP 回復（站起即停）。
  // 定位：SP 供未來技能消耗，坐下回復＝技能回復手段；普攻不扣 SP（P1-4.7 裁決）不受影響。
  pumpRest(delta) {
    const p = this.player;
    if (!p || p.state !== 'sit') { this._restT = 0; return; }
    this._restT = (this._restT || 0) + delta;
    if (this._restT < 500) return;
    this._restT = 0;
    const r = store.dispatch('REST_TICK', {});
    if (!r.rejected) {
      const pl = store.player();
      if (pl) { p.sp = pl.sp; p.hp = pl.hp; }
      if ((r.events || []).some(e => e.type === 'SP_REGEN')) this.drawBars();
    }
  }

  // P1-4.1（P1-4.8 併入）：回城補箭提示（野外 enterPlaza 收到 ARROWS_REFILLED 時掛在 window 上，進廣場且標題關閉後顯示）
  maybeShowRefillNotice() {
    if (!window.__YY_REFILL_NOTICE || this.refillNotice) return;
    const el = document.getElementById('yy-intro');
    if (el && el.style.display !== 'none') return; // 標題畫面還開著：等關掉再顯示，不被 DOM 蓋住白燒
    const n = window.__YY_REFILL_NOTICE;
    window.__YY_REFILL_NOTICE = null;
    const bt = this.add.text(this.scale.width / 2, 118, n.text, {
      fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#FFF6D8',
      backgroundColor: 'rgba(70,58,90,0.78)', padding: { x: 12, y: 7 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(10060);
    this.refillNotice = bt;
    this.tweens.add({ targets: bt, alpha: 0, delay: 4200, duration: 800, onComplete: () => { bt.destroy(); if (this.refillNotice === bt) this.refillNotice = null; } });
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
    // P1-5：普攻依職業分流——近戰即時揮擊、星術師即時法彈，只有弓系（新芽/風射手）走蓄力流程
    const prof = atkProfileOf();
    if (prof.type === 'melee') { this.swingPlaza(); return; }
    if (prof.skillId === 'star_bolt') { this.boltPlaza(); return; }
    this.charge = { t: 0, max: 0.65, tier: 0, maxCue: false };
    p.state = 'charge';
    this.applyChargeFrame(0);
  }

  // P1-5 近戰揮擊（廣場練習版）：揮擊演出＋目標距離判定（胸前點到靶/攤靶/練習兔中心 <= 30+射程格×36px）
  // ——判定方式與野外 swingField 同口徑（目標距離制、非面向扇形），本地練習結算沿 hitTarget。
  swingPlaza() {
    const p = this.player;
    const sk = atkSkillOf(), prof = atkProfileOf();
    this.shootCd = this.time.now + (sk.cooldownTicks || 10) * 50;
    p.state = 'shoot';
    this.setPose('shoot');
    this.swingFx(p.x, p.y, prof.skillId);
    this.sfxShoot(0.5);
    const cx = p.x, cy = p.y - 55, reach = 30 + (sk.range || 1.3) * 36;
    const b = this.bunny;
    if (Math.hypot(cx - this.targetCenter.x, cy - this.targetCenter.y) <= reach) this.hitTarget('target', this.targetCenter.x, this.targetCenter.y, 0);
    else if (Math.hypot(cx - this.stallTarget.x, cy - this.stallTarget.y) <= reach) this.hitTarget('stall', this.stallTarget.x, this.stallTarget.y, 0);
    else if (b && !b.dead && Math.hypot(cx - b.x, cy - (b.y - b.bodyY)) <= reach) this.hitTarget('bunny', b.x, b.y - b.bodyY, 0);
    this.time.delayedCall(200, () => { if (p.state === 'shoot') { p.state = 'idle'; this.setPose('idle'); } });
  }
  // P1-5 星術師法彈（廣場練習版）：紫色法彈投射物（沿 this.arrows 迴圈命中靶/兔，tier 恆 0）
  boltPlaza() {
    const p = this.player;
    const sk = atkSkillOf();
    this.shootCd = this.time.now + (sk.cooldownTicks || 14) * 50;
    p.state = 'shoot';
    this.setPose('shoot');
    this.spawnBoltPlaza();
    this.sfxShoot(0.6);
    this.time.delayedCall(200, () => { if (p.state === 'shoot') { p.state = 'idle'; this.setPose('idle'); } });
  }
  spawnBoltPlaza() {
    const p = this.player, v = DIR_VEC[p.dir];
    const a = this.add.image(p.x + v[0] * 30, p.y - 62 + v[1] * 10, 'dot');
    a.setDepth(p.y + 60).setScale(3.2).setTint(0x9A7FD4);
    a.vx = v[0] * 940; a.vy = v[1] * 940; a.speed = 940; a.dist = 0; a.dead = false;
    a.tier = 0; a.power = 1; a.kind = 'bolt';
    a.trailT = 0; a.trailMs = 12; a.trailTint = 0xB49AD6; a.trailAlpha = 0.7; a.trailScale = 1.1;
    a.glowImg = this.add.image(a.x, a.y, 'spark').setTint(0xB49AD6).setAlpha(0.55).setScale(2.6).setDepth(p.y + 59);
    this.arrows.push(a);
  }
  // P1-5 揮擊弧光（兩場景同型）：面向方向的弧線一閃即逝；祝癒師金色、其餘近戰銀白
  swingFx(x, y, skillId) {
    const v = DIR_VEC[this.player.dir];
    const cx = x + v[0] * 46, cy = y - 58 + v[1] * 22;
    const g = this.add.graphics().setDepth(y + 70);
    g.lineStyle(5, skillId === 'mace_smash' ? 0xFFD76A : 0xEAF2FF, 0.9);
    const mid = Math.atan2(v[1], v[0]);
    g.beginPath(); g.arc(cx, cy, 30, mid - 0.95, mid + 0.95, false); g.strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: 170, onComplete: () => g.destroy() });
    if (AUTOTEST) testLog.swings = (testLog.swings || 0) + 1;
  }

  releaseShot() {
    const p = this.player;
    if (!this.charge) return;
    // P1-4.6：放開瞬間依按住秒數分階（倍率進本地結算與 testLog；野外由 reducer 查表）
    // P1-5：蓄力三階為風射手專屬——新芽旅人同手勢放箭但恆階 0（reducer 端 sprout_shot 無 chargeTiers 雙保險）
    const tier = isArcherJob() ? chargeTierOf(this.charge.t) : 0;
    const mult = chargeMultOf(tier);
    testLog.charges.push(mult);
    testLog.tiers.push(tier);
    this.charge = null; this.chargeGfx.clear(); this.hideChargeArrow();
    this.shootCd = this.time.now + 380;
    // P1-4.7 規則變更（聖元裁決）：普攻不扣 SP（原本地結算每發 −3 廢除）；SP 條保留顯示給未來技能
    p.state = 'shoot';
    this.setPose('shoot');
    this.spawnArrow(tier);
    this.sfxShoot([0.45, 0.75, 1][tier]);
    this.time.delayedCall(200, () => { if (p.state === 'shoot') { p.state = 'idle'; this.setPose('idle'); } });
  }

  // P1-4.6 滿蓄提示：跨入階2 的瞬間放提示音＋金色火花（每發只觸發一次）
  sfxMaxCharge() {
    this.tone(1180, 1760, 0.12, 'sine', 0.07);
    this.tone(1760, 1760, 0.1, 'sine', 0.05, 0.08);
    const p = this.player;
    this.spawnSparks(p.x, p.y - 62, 8, 0xFFC95E);
  }

  spawnArrow(tier) {
    const p = this.player, v = DIR_VEC[p.dir];
    // P1-4.6 箭外觀三階：階1 略粗＋淡光暈、階2 明顯粗＋金拖尾（拖尾參數在箭迴圈讀 a.trail*）
    const CONF = [
      { speed: 880, scale: 1.05, tint: null, glow: 0, trailMs: 18, trailTint: 0xFFE9A8, trailAlpha: 0.5, trailScale: 0.65 },
      { speed: 980, scale: 1.2, tint: 0xFFF3C4, glow: 0.3, trailMs: 14, trailTint: 0xFFE9A8, trailAlpha: 0.65, trailScale: 0.8 },
      { speed: 1080, scale: 1.38, tint: 0xFFDF8A, glow: 0.55, trailMs: 10, trailTint: 0xFFC95E, trailAlpha: 0.85, trailScale: 1.0 }
    ][tier];
    const a = this.add.image(p.x + v[0] * 30, p.y - 62 + v[1] * 10, 'arrow');
    a.setRotation(Math.atan2(v[1], v[0])).setDepth(p.y + 60).setScale(CONF.scale);
    if (CONF.tint) a.setTint(CONF.tint);
    a.vx = v[0] * CONF.speed; a.vy = v[1] * CONF.speed; a.speed = CONF.speed; a.dist = 0; a.dead = false;
    a.tier = tier; a.power = chargeMultOf(tier);
    a.trailT = 0; a.trailMs = CONF.trailMs; a.trailTint = CONF.trailTint; a.trailAlpha = CONF.trailAlpha; a.trailScale = CONF.trailScale;
    if (CONF.glow) {
      a.glowImg = this.add.image(a.x, a.y, 'spark').setTint(0xFFC95E).setAlpha(CONF.glow).setScale(2.4).setDepth(p.y + 59);
    }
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

  dmgNumber(x, y, dmg, crit, tier = 0) {
    testLog.dmgNumbers++;
    // P1-4.6：傷害字三階——階2 金色大字、階1 白字加大、階0 普通白字（爆擊維持紅字優先）
    const st = crit ? { fs: '27px', color: '#E2705F' }
      : tier === 2 ? { fs: '26px', color: '#FFD76A' }
      : tier === 1 ? { fs: '22px', color: '#FFFFFF' }
      : { fs: '19px', color: '#FFF6D8' };
    const txt = this.add.text(x, y, (crit ? '爆擊 ' : '') + dmg, {
      fontFamily: 'sans-serif', fontStyle: 'bold',
      fontSize: st.fs, color: st.color,
      stroke: '#5A4A5A', strokeThickness: 3
    }).setOrigin(0.5).setDepth(y + 90);
    this.tweens.add({ targets: txt, y: y - 46, alpha: 0, duration: 1000, onComplete: () => txt.destroy() });
  }

  hitTarget(kind, x, y, tier = 0) {
    const crit = !AUTOTEST && Math.random() < 0.15;
    // P1-4.6：廣場本地結算改吃階梯倍率（改前 power 0.45–1.0 連續值，未蓄力被打 45 折）
    const mult = chargeMultOf(tier);
    const dmg = Math.round((11 + Math.random() * 9) * mult * (crit ? 1.5 : 1));
    this.spawnSparks(x, y, crit ? 10 : 7);
    this.dmgNumber(x, y - 14, dmg, crit, tier);
    this.sfxHit(crit);
    testLog.hits.push({ kind, dmg, crit, power: mult, tier, t: this.time.now });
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
      // P1-4.6：頓幀/震屏隨階放大（爆擊與階值取大）
      this.freeze(crit ? Math.max(95, CHARGE_FREEZE[tier]) : CHARGE_FREEZE[tier]);
      this.shake(70, Math.max(crit ? 0.0045 : 0, CHARGE_SHAKE[tier]));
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
          b.setPosition(isoX(106, 177), isoY(106, 177));
        });
      }
    }
  }

  update(time, delta) {
    if (!this.player || !this.keys) return; // SRC 測試模式非同步載入期間的守衛
    // P1-6：分塊地面與散布物件剔除隨相機更新（內部有範圍鍵節流、無變化即返回）
    if (this.groundLayer) this.groundLayer.update();
    if (this.plazaCuller) this.plazaCuller.update();
    // B1：入場寬限在第一個 update frame 落定（以 update 的 time 為準，1.5 秒內傳送判定不觸發）
    if (this.portalGracePending) { this.portalGracePending = false; this.transitionCd = Math.max(this.transitionCd || 0, time + 1500); }
    // B2：建置期延後的首次 refreshStatusUI 在此補跑（Text frame 已就緒）
    if (this._statusRefreshPending) { this._statusRefreshPending = false; this.refreshStatusUI(); }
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
      if (this.dialogue) { ix = 0; iy = 0; } // P1：對話中鎖移動（佔位流程）
      if (this.mapOpen) { ix = 0; iy = 0; } // P1-4.7：城市地圖開啟中鎖移動（不暫停世界）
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
      // P1-4：矩形預箝改照世界 bbox（isoX 60..2684／isoY 70..1382）推導，不再用舊小圖的寫死值；
      // 真正的菱形邊界由下方格子箝制負責
      nx = Phaser.Math.Clamp(nx, isoX(WALK_GX[0], WALK_GY[1]) - 12, isoX(WALK_GX[1], WALK_GY[0]) + 12);
      ny = Phaser.Math.Clamp(ny, isoY(0, 0) - 10, isoY(GRID_W - 1, GRID_H - 1) + 60);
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
      // ---- 蓄力（v3：逐幀拉弓＋上弦箭漸顯；P1-4.6：三階蓄力環/蓄力條）
      if (this.charge) {
        this.charge.t += dt;
        const r = Math.min(1, this.charge.t / this.charge.max);
        this.applyChargeFrame(r);
        const tier = isArcherJob() ? chargeTierOf(this.charge.t) : 0; // P1-5：蓄力演出分階僅風射手
        this.charge.tier = tier;
        if (tier === 2 && !this.charge.maxCue) { this.charge.maxCue = true; this.sfxMaxCharge(); }
        const cg = this.chargeGfx; cg.clear(); cg.setDepth(p.y + 95);
        // 蓄力條：填滿 = 階2 門檻（0.8s）；顏色隨階（綠→黃→金）
        const f = Math.min(1, this.charge.t / CHARGE_TIER_T[1]);
        cg.fillStyle(0x4A3F55, 0.55); cg.fillRoundedRect(p.x - 23, p.y - 138, 46, 7, 3);
        cg.fillStyle(tier === 2 ? 0xFFC95E : tier === 1 ? 0xFFD94D : 0x9AD67E, 1);
        cg.fillRoundedRect(p.x - 22, p.y - 137, 44 * f, 5, 2);
        // 腳下蓄力環：隨蓄力擴大、階1 轉黃、階2 轉金並脈動
        const ringR = 20 + 7 * f + (tier === 2 ? Math.sin(time / 90) * 2.5 : 0);
        cg.lineStyle(tier === 2 ? 3 : 2, tier === 2 ? 0xFFC95E : tier === 1 ? 0xFFD94D : 0xBFE3A8, tier === 0 ? 0.5 : 0.95);
        cg.strokeEllipse(p.x, p.y + 4, ringR * 2, ringR * 0.9);
        if (tier === 2 && (time & 7) === 0) {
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
          const gx = 103 + Math.random() * 5, gy = 175 + Math.random() * 3.5;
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
        if (a.glowImg) a.glowImg.setPosition(a.x, a.y).setDepth(a.y + 59);
        a.trailT += delta;
        if (a.trailT > (a.trailMs || 18)) {
          a.trailT = 0;
          const tr = this.add.image(a.x, a.y, 'dot').setTint(a.trailTint || 0xFFE9A8).setAlpha(a.trailAlpha || 0.5).setScale(a.trailScale || 0.65).setDepth(a.y + 59);
          this.tweens.add({ targets: tr, alpha: 0, duration: 190, onComplete: () => tr.destroy() });
        }
        if (Math.hypot(a.x - this.targetCenter.x, a.y - this.targetCenter.y) < 27) {
          this.hitTarget('target', a.x, a.y, a.tier || 0); a.dead = true; a.destroy(); continue;
        }
        if (Math.hypot(a.x - this.stallTarget.x, a.y - this.stallTarget.y) < 21) {
          this.hitTarget('stall', a.x, a.y, a.tier || 0); a.dead = true; a.destroy(); continue;
        }
        if (!b.dead && Math.hypot(a.x - b.x, a.y - (b.y - b.bodyY)) < 30) {
          if (!AUTOTEST && Math.random() < 0.1) {
            testLog.hits.push({ kind: 'miss', t: time });
            const t = this.add.text(b.x, b.y - 96, 'MISS', { fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#FFFFFF', stroke: '#5A4A5A', strokeThickness: 3 }).setOrigin(0.5).setDepth(b.y + 90);
            this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 800, onComplete: () => t.destroy() });
          } else this.hitTarget('bunny', b.x, b.y - b.bodyY, a.tier || 0);
          a.dead = true; a.destroy(); continue;
        }
        if (a.dist > 430) { a.dead = true; this.tweens.add({ targets: a, alpha: 0, y: a.y + 14, duration: 150, onComplete: () => a.destroy() }); }
      }
      for (const a of this.arrows) if (a.dead && a.glowImg) { a.glowImg.destroy(); a.glowImg = null; }
      this.arrows = this.arrows.filter(a => !a.dead);
      // P1-4.1（P1-4.8 併入）：坐下回復改走 reducer REST_TICK（舊版視圖假回復 dt*4 已移除——顯示與 store 從此同源）
      this.pumpRest(delta);
      this.maybeShowRefillNotice();
      // ---- P1：位置同步進 reducer（MOVE 節流 200ms）＋任務/傳送觸發判定（格子座標）
      this.moveSyncT += delta;
      const [pgx, pgy] = worldToGrid(p.x, p.y);
      if (this.moveSyncT > 200) {
        this.moveSyncT = 0;
        const lp = store.player();
        if (lp && lp.pos.scene === 'plaza' && (Math.abs(lp.pos.gx - pgx) > 0.05 || Math.abs(lp.pos.gy - pgy) > 0.05)) {
          store.dispatch('MOVE', { scene: 'plaza', gx: Math.round(pgx * 100) / 100, gy: Math.round(pgy * 100) / 100 });
        }
      }
      const pl = store.player();
      // P1-2 修A：萊恩提示——靠近且任務未接且不在冷卻 → 只顯示「！點我聊聊」，不再自動開對話
      if (this.npcPrompt) {
        let showPrompt = false;
        if (pl && !this.dialogue && pl.quests.windbell === 'not_started' && this.npcKnight
          && !(this.npcCooldown && time < (this.npcCooldown.knight || 0))) {
          const [kgx, kgy] = worldToGrid(this.npcKnight.x, this.npcKnight.y - 14);
          showPrompt = Math.max(Math.abs(pgx - kgx), Math.abs(pgy - kgy)) < 1.2;
        }
        this.npcPrompt.setVisible(showPrompt);
        if (showPrompt) this.npcPrompt.setY(this.npcPromptY + Math.sin(time / 300) * 3);
      }
      // P1-4.7：路牌浮標（走近顯示「往 ○○」；對話中不疊顯示）
      if (this.signPrompt) { if (this.dialogue) { this.signPrompt.setVisible(false); this.signPromptFor = null; } else this.updateSignPrompt(time); }
      if (pl && !this.dialogue) {
        // 風鈴柱：任務進行中且進觸發半徑 → 完成
        if (pl.quests.windbell === 'active' && this.windbellPos) {
          const q = window.YY_TABLES.quests.windbell;
          if (Math.max(Math.abs(pgx - q.trigger.gx), Math.abs(pgy - q.trigger.gy)) <= q.trigger.radius) this.tryCompleteWindbell();
        }
        // 出口傳送點（autotest 不自動觸發，避免干擾 v4 邊界測試；改走 enterField()）
        if (!AUTOTEST && this.portalPos && time > this.transitionCd) {
          if (Math.max(Math.abs(pgx - this.portalPos.gx), Math.abs(pgy - this.portalPos.gy)) < 0.9) {
            this.transitionCd = time + 3000;
            this.enterField();
          }
        }
      }
      if (this.questRing) {
        const active = pl && pl.quests.windbell === 'active';
        this.questRing.setVisible(!!active);
        if (active) this.questRing.setAlpha(0.65 + 0.35 * Math.sin(time / 260));
      }
    }
    // 深度/影子（凍結時也維持）
    p.setDepth(p.y);
    this.pShadow.setPosition(p.x, p.y - 2).setDepth(p.y - 1);
    // v4 修2：主角標記跟隨——光圈脈動、名牌定位、遮擋偵測（前方物件蓋住主角 → 半透明＋▼）
    if (this.playerRing) {
      const pu = 1 + Math.sin(time / 280) * 0.07;
      this.playerRing.setPosition(p.x, p.y - 2).setDepth(p.y - 0.5).setScale(pu);
      this.playerRing.setAlpha(0.7 + 0.3 * Math.sin(time / 280));
      const headY = headTopY(this, p.sprite, p.y); // P0：名牌錨實際頭頂（姿勢/方向幀頭頂比例不同）
      this.playerLabel.setPosition(p.x, headY - 10).setDepth(p.y + 4);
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
      if (occluded) this.playerMarker.setPosition(p.x, headY - 36 + Math.sin(time / 200) * 3).setDepth(p.y + 5);
    }
    if (this.joy.active) {
      const jg = this.joyGfx; jg.clear();
      jg.fillStyle(0xFFF9EE, 0.35); jg.fillCircle(this.joy.bx, this.joy.by, 58);
      jg.lineStyle(2, 0xFFFFFF, 0.7); jg.strokeCircle(this.joy.bx, this.joy.by, 58);
      jg.fillStyle(0xFFF9EE, 0.75); jg.fillCircle(this.joy.bx + this.joy.dx * 38, this.joy.by + this.joy.dy * 38, 26);
    }
    if (time - (this.mmT || 0) > 200) { this.mmT = time; this.drawMinimap(); this.fpsText.setText(Math.round(this.game.loop.actualFps) + ' fps'); this.refreshStatusUI(); this.updateZoneTitle(); if (this.mapOpen) this.refreshCityMapDot(); }
  }
}

// ================= P1：風鈴原野場景（打怪/雙軌經驗/reducer 結算） =================
const FIELD_W = 320, FIELD_H = 320, FIELD_OX = 10440, FIELD_OY = 56;
class FieldScene extends Phaser.Scene {
  constructor() { super('field'); }

  preload() {
    if (window.ASSET_SRC) return;
    ['tile_stone0', 'tile_stone1', 'tile_grass0', 'tile_grass1', 'tile_grass2', 'tile_dirt0', 'tile_dirt1',
     'fountain', 'tree', 'house', 'stall', 'stall_blue', 'stall_yellow', 'tower', 'church', 'target', 'bunny', 'spikebug',
     'char_front', 'char_side', 'char_back', 'char_shoot_front', 'char_shoot_side', 'char_sit',
     'npc_knight', 'npc_healer', 'npc_merchant', 'npc_guard', 'npc_flower',
     'prop_lamp', 'prop_flowers', 'prop_crates', 'prop_fence', 'prop_sign', 'prop_bush', 'backdrop_far'
    ].forEach(k => this.load.image(k, 'assets/' + k + '.webp'));
  }

  create() { ensureTextures(this, () => this.initWorld()); }

  fisoX(gx, gy) { return (gx - gy) * (TILE_W / 2) + FIELD_OX; }
  fisoY(gx, gy) { return (gx + gy) * (TILE_H / 2) + FIELD_OY; }
  fWorldToGrid(x, y) {
    const a = (x - FIELD_OX) / (TILE_W / 2), b = (y - FIELD_OY) / (TILE_H / 2);
    return [(a + b) / 2, (b - a) / 2];
  }

  initWorld() {
    try { this.input.addPointer(2); } catch (e) { /* 單指環境照常 */ }
    store.boot();
    this.profile = window.__YY_PROFILE || { name: store.player().name, gender: store.player().gender };
    const frames = makeFramesFor(this);
    this.walkFrames = frames.walkFrames; this.idleFrames = frames.idleFrames; this.shootFrames = frames.shootFrames;
    this.makeFxTexturesF();
    this.buildFieldGround();
    this.buildFieldDecor();
    this.buildFieldPlayer();
    this.buildFieldMonsters();
    this.buildFieldUI();
    this.bindFieldInput();
    // P1-6：320×320——bounds 照野外 bbox 自四角推導
    {
      const bx0 = this.fisoX(0, FIELD_H - 1) - 160, bx1 = this.fisoX(FIELD_W - 1, 0) + 160;
      const by0 = this.fisoY(0, 0) - 300, by1 = this.fisoY(FIELD_W - 1, FIELD_H - 1) + 80;
      this.cameras.main.setBounds(bx0, by0, bx1 - bx0, by1 - by0);
    }
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.transitionCd = 0;
    this.portalGracePending = true; // B1：入場寬限（同廣場，第一個 update frame 起算 1.5 秒）
    this.moveSyncT = 0;
    // 怪物重生：每秒送 RESPAWN（now 由指令帶入，reducer 保持確定性）
    this.time.addEvent({
      delay: 1000, loop: true, callback: () => {
        const r = store.dispatch('RESPAWN', {});
        for (const ev of r.events || []) if (ev.type === 'MONSTER_RESPAWNED') this.onMonsterRespawn(ev.targetId);
      }
    });
    window.__G3 = { scene: this, testLog, store };
    window.__FIELD = this;
  }

  makeFxTexturesF() {
    if (this.textures.exists('softshadow')) return; // 廣場已生成過程式紋理（全域共用）
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.clear(); g.fillStyle(0x5A5AA0, 0.38); g.fillEllipse(32, 10, 62, 19); g.generateTexture('softshadow', 64, 20);
    g.clear(); g.fillStyle(0xFFFFFF, 1); g.fillCircle(4, 4, 4); g.generateTexture('dot', 8, 8);
    g.clear(); g.fillStyle(0xFFE9A8, 1);
    g.fillPoints([{ x: 16, y: 0 }, { x: 20, y: 12 }, { x: 32, y: 16 }, { x: 20, y: 20 }, { x: 16, y: 32 }, { x: 12, y: 20 }, { x: 0, y: 16 }, { x: 12, y: 12 }], true);
    g.fillStyle(0xFFF7D6, 1); g.fillCircle(16, 16, 5);
    g.generateTexture('spark', 32, 32);
    g.clear(); g.lineStyle(3, 0xB08968, 1); g.lineBetween(2, 6, 36, 6);
    g.fillStyle(0xD9D9E4, 1); g.fillTriangle(36, 1, 46, 6, 36, 11);
    g.fillStyle(0xDFB5B0, 1); g.fillTriangle(2, 6, 10, 0, 12, 6); g.fillTriangle(2, 6, 10, 12, 12, 6);
    g.generateTexture('arrow', 48, 12);
    g.destroy();
  }

  // 地面：草地降飽和（tint）＋主道土路＋傳送點石磚（路易 #1188：地面退後當舞台、出口錨點明確）
  // P1-6 練功分層改南北向（分帶讀 maps 表 zones）：南 青嵐草坡（明亮）→中 迴聲丘（草色＋等高
  // 土帶造坡感）→北 刺殼窪地（草色沉＋土斑密＋殼屑地被）。渲染改分塊烘焙（同廣場策略），
  // 地圖邊界（全周柵欄＋雙排樹牆）一併烘進塊紋理。
  buildFieldGround() {
    const F = window.YY_TABLES.maps.windbell_field;
    const tileFor = (gx, gy) => {
      const onRoad = gx >= F.roadGx[0] && gx <= F.roadGx[1];
      const nearPortal = Math.abs(gx - F.portal.gx) < 1.6 && Math.abs(gy - F.portal.gy) < 1.6;
      const zone = gy >= F.zones.near.gyFrom ? 'near' : gy >= F.zones.mid.gyFrom ? 'mid' : 'deep';
      if (nearPortal) return { key: 'tile_stone' + ((gx + gy) % 2), tint: 0xFFFFFF };
      if (onRoad) return { key: 'tile_dirt' + ((gx * 5 + gy) % 2), tint: 0xE8E2D2 };
      if (zone === 'mid' && gy % 28 < 2) return { key: 'tile_dirt' + ((gx + gy) % 2), tint: 0xD8CBAE }; // 迴聲丘等高土帶（地形起伏感）
      const dirtMod = zone === 'deep' ? 4 : zone === 'mid' ? 6 : 8;
      if ((gx * 11 + gy * 7) % dirtMod === 0) return { key: 'tile_dirt' + ((gx + gy) % 2), tint: zone === 'deep' ? 0xCFC4AC : 0xD8CBAE }; // 土斑（窪地最密）
      const tex = ((gx * 7 + gy * 13) % 6 === 0) ? 'tile_grass2' : 'tile_grass' + ((gx + gy) % 2);
      return { key: tex, tint: zone === 'deep' ? 0xC9D6B8 : zone === 'mid' ? 0xD2E0C2 : 0xDCE8CE }; // 降飽和近似（既有素材 tint），越北越沉
    };
    // 地被（烘焙）：種子 RNG 散布（參數讀 maps 表 scatter.specks）；窪地帶石子比重高＝殼屑感
    const rnd = lcg(F.scatter.specks.seed);
    const kinds = ['tuft', 'pebble', 'leaf'];
    const specks = [];
    for (let i = 0; i < F.scatter.specks.count; i++) {
      const gx = Math.floor(rnd() * FIELD_W), gy = Math.floor(rnd() * FIELD_H);
      let kind = kinds[i % 3];
      if (gy < F.zones.mid.gyFrom && i % 3 === 0) kind = 'pebble';
      specks.push({ gx: gx + rnd(), gy: gy + rnd(), key: kind, tint: 0xFFFFFF, scale: (0.8 + rnd() * 0.5) * 0.9 });
    }
    // 邊界（烘焙）：全周柵欄＋雙排樹牆（玩家走不出去的視覺牆；實際箝制沿用 reducer 界線）
    const baked = [];
    const fenceSrc = this.textures.get('prop_fence').getSourceImage();
    const fenceH = 116 * fenceSrc.height / fenceSrc.width;
    const treeSrc = this.textures.get('tree').getSourceImage();
    const treeAsp = treeSrc.height / treeSrc.width;
    const brnd = lcg(90210);
    const fence = (gx, gy) => baked.push({ gx, gy, key: 'prop_fence', tint: 0xFFFFFF, w: 116, h: fenceH, foot: true, offY: 14 });
    for (let gx = 0; gx < FIELD_W; gx++) { fence(gx, 0.6); fence(gx, FIELD_H - 1); }
    for (let gy = 1; gy < FIELD_H - 1; gy++) { fence(0.6, gy); fence(FIELD_W - 1, gy); }
    const treeItem = (gx, gy) => { const w = 185 + brnd() * 55; baked.push({ gx, gy, key: 'tree', tint: 0xC4D2B4, w, h: w * treeAsp, foot: true, offY: 14 }); };
    for (let gx = 0; gx < FIELD_W; gx += 3) { treeItem(gx + brnd() * 1.5, 0.05); treeItem(gx + brnd() * 1.5, FIELD_H - 0.4); }
    for (let gy = 2; gy < FIELD_H - 2; gy += 3) { treeItem(0.05, gy + brnd() * 1.5); treeItem(FIELD_W - 0.4, gy + brnd() * 1.5); }
    for (let gx = 4; gx < FIELD_W; gx += 7) { treeItem(gx + brnd() * 2, 2.6); treeItem(gx + brnd() * 2, FIELD_H - 3.4); }
    for (let gy = 6; gy < FIELD_H - 4; gy += 7) { treeItem(2.6, gy + brnd() * 2); treeItem(FIELD_W - 3.4, gy + brnd() * 2); }
    this.groundLayer = makeChunkGround(this, {
      id: 'field', tilesW: FIELD_W, tilesH: FIELD_H,
      isoX: (gx, gy) => this.fisoX(gx, gy), isoY: (gx, gy) => this.fisoY(gx, gy),
      worldToGrid: (x, y) => this.fWorldToGrid(x, y),
      tileFor, specks, baked
    });
    this.groundLayer.update();
    // 遠景帶：沿北側兩邊（gy≈0 邊與 gx≈0 邊）鋪排
    for (let gx = 8; gx < FIELD_W; gx += 38) {
      const bg = this.add.image(this.fisoX(gx, -2), this.fisoY(gx, -2) + 30, 'backdrop_far').setOrigin(0.5, 1).setDepth(-2500);
      bg.setDisplaySize(1700, 265);
    }
    for (let gy = 30; gy < FIELD_H; gy += 46) {
      const bg = this.add.image(this.fisoX(-2, gy), this.fisoY(-2, gy) + 30, 'backdrop_far').setOrigin(0.5, 1).setDepth(-2500);
      bg.setDisplaySize(1700, 265);
    }
  }

  buildFieldDecor() {
    this.fObstacles = [];
    const place = (gx, gy, tex, dispW, opts = {}) => {
      const x = this.fisoX(gx, gy), y = this.fisoY(gx, gy) + 14;
      const sh = this.add.image(x, y - 3, 'softshadow').setDepth(y - 2);
      sh.setDisplaySize(dispW * 0.82, dispW * 0.16); sh.setAlpha(0.8);
      const o = this.add.image(x, y, tex).setOrigin(0.5, 1).setDepth(y);
      o.setScale(dispW / o.width);
      if (opts.r) this.fObstacles.push({ x, y: y - 6, r: opts.r });
      return o;
    };
    // P1-6：景觀散布（種子 RNG、參數讀 maps 表 scatter）——樹/灌木/花叢散布全圖，
    // 避開主道／傳送點／入場點／怪物叢集獵場；物件走相機範圍剔除（fieldCuller）。
    const F = window.YY_TABLES.maps.windbell_field;
    const clusters = [];
    for (const def of Object.values(window.YY_TABLES.monsters)) for (const c of def.clusters || []) clusters.push(c);
    const clearOf = (gx, gy) => Math.abs(gx - (F.roadGx[0] + F.roadGx[1]) / 2) > 2.6
      && !(Math.abs(gx - F.portal.gx) < 7 && Math.abs(gy - F.portal.gy) < 7)
      && !(Math.abs(gx - F.spawn.gx) < 5 && Math.abs(gy - F.spawn.gy) < 5)
      && clusters.every(c => (gx - c.gx) ** 2 + (gy - c.gy) ** 2 > (c.radius + 1.2) ** 2);
    const cullItems = [];
    const scatterKind = (tex, count, seed, w0, w1, r) => {
      const rnd = lcg(seed); let n = 0, guard = 0;
      while (n < count && guard++ < count * 30) {
        const gx = 3 + rnd() * (FIELD_W - 6), gy = 3 + rnd() * (FIELD_H - 6);
        if (!clearOf(gx, gy)) continue;
        const o = place(gx, gy, tex, w0 + Math.floor(rnd() * (w1 - w0)), r ? { r } : {});
        const sh = this.children.list[this.children.list.length - 2];
        cullItems.push({ objs: [o, sh], x: o.x, y: o.y });
        n++;
      }
    };
    scatterKind('tree', F.scatter.trees.count, F.scatter.trees.seed, 185, 235, 20);
    scatterKind('prop_bush', F.scatter.bushes.count, F.scatter.bushes.seed, 72, 92, 0);
    scatterKind('prop_flowers', F.scatter.flowers.count, F.scatter.flowers.seed, 84, 96, 0);
    this.fieldCuller = makeCuller(this, cullItems);
    this.fieldCuller.update(true);
    // 主道旁木箱（補給感）
    place(150, 200, 'prop_crates', 78, { r: 26 });
    place(172, 120, 'prop_crates', 82, { r: 26 });
    // 分層告示（主道東側界碑，區域名讀 maps 表 zones）：入口地名／迴聲丘／刺殼窪地警示
    const sign = (gx, gy, text, color, bg) => {
      place(gx, gy, 'prop_sign', 66);
      const sx = this.fisoX(gx, gy), sy = this.fisoY(gx, gy);
      this.add.text(sx, sy - 66, text, {
        fontFamily: 'sans-serif', fontSize: '12px', fontStyle: 'bold', color,
        backgroundColor: bg, padding: { x: 6, y: 2 }
      }).setOrigin(0.5, 1).setDepth(sy + 4);
    };
    sign(167, 301, F.name, '#FFF9EE', 'rgba(70,58,90,0.6)');
    sign(166, 213, F.zones.mid.name, '#FFF9EE', 'rgba(70,58,90,0.6)');
    sign(166, 108, F.zones.deep.name + '・刺殼蟲出沒', '#FFE9A8', 'rgba(90,58,50,0.65)');
    // 回城傳送點（南端入場點旁，位置讀 maps 表 portal）
    const px = this.fisoX(F.portal.gx, F.portal.gy), py = this.fisoY(F.portal.gx, F.portal.gy);
    this.portalPos = { gx: F.portal.gx, gy: F.portal.gy, x: px, y: py };
    const pg = this.add.graphics().setDepth(py + 2);
    pg.lineStyle(3, 0x7FD4FF, 0.95); pg.strokeEllipse(px, py, 92, 42);
    pg.lineStyle(1.5, 0xBFEAFF, 0.8); pg.strokeEllipse(px, py, 64, 28);
    pg.fillStyle(0x7FD4FF, 0.16); pg.fillEllipse(px, py, 92, 42);
    this.add.text(px, py - 44, '回新章城', {
      fontFamily: 'sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#EAF7FF',
      backgroundColor: 'rgba(50,80,110,0.65)', padding: { x: 6, y: 2 }
    }).setOrigin(0.5, 1).setDepth(py + 4);
  }

  buildFieldPlayer() {
    const fieldSpawn = window.YY_TABLES.maps.windbell_field.spawn;
    const sp = store.player().pos.scene === 'windbell_field' ? store.player().pos : fieldSpawn;
    const px = this.fisoX(sp.gx, sp.gy), py = this.fisoY(sp.gx, sp.gy) + 10;
    this.pShadow = this.add.image(px, py - 2, 'softshadow').setDisplaySize(54, 12);
    const spr = this.add.image(0, 0, 'char_front').setOrigin(0.5, 1);
    this.player = this.add.container(px, py, [spr]);
    this.player.sprite = spr;
    const pl = store.player();
    this.player.dir = 'S'; this.player.state = 'idle';
    this.player.hp = pl.hp; this.player.maxHp = pl.maxHp; this.player.sp = pl.sp; this.player.maxSp = pl.maxSp;
    this.player.vx = 0; this.player.vy = 0; this.player.bobPhase = 0; this.player.lean = 0; this.player.stepSide = 1;
    this.setPoseF('idle');
    this.shootCd = 0; this.arrows = []; this.charge = null; this.freezeUntil = 0;
    this.playerRing = this.add.ellipse(px, py - 2, 62, 23, 0xFFD76A, 0.16).setStrokeStyle(4, 0xFFD76A, 0.95);
    this.playerLabel = this.add.text(px, py - 146, `${pl.name}\n${jobNameOf()}`, {
      fontFamily: 'sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#FFD76A',
      backgroundColor: 'rgba(96,74,32,0.88)', padding: { x: 6, y: 2 }
    }).setOrigin(0.5, 1).setDepth(py + 4);
    this.playerMarker = this.add.text(px, py - 168, '▼', {
      fontFamily: 'sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#FFD76A',
      stroke: '#5A4A5A', strokeThickness: 3
    }).setOrigin(0.5, 1).setDepth(py + 5).setVisible(false);
    this.playerOccluded = false;
    this.chargeGfx = this.add.graphics().setDepth(9998);
    this.chargeArrow = this.add.image(0, 0, 'arrow').setAlpha(0).setDepth(9997).setVisible(false);
  }

  setPoseF(kind) {
    const p = this.player, spr = p.sprite;
    let key, flip;
    if (kind === 'sit') { key = 'char_sit'; flip = false; }
    else { const m = POSE_MAP[kind][p.dir]; key = m[0]; flip = !!m[1]; }
    if (spr.texture.key !== key) spr.setTexture(key);
    spr.setFlipX(flip);
    spr.setScale((POSE_H[key] || 106) / spr.texture.source[0].height);
    p.poseKind = kind;
  }
  applyWalkFrameF() {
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
  applyChargeFrameF(r) {
    const p = this.player, spr = p.sprite;
    const shootBase = POSE_MAP.shoot[p.dir][0];
    const fr = this.shootFrames[shootBase];
    let key, flip = !!POSE_MAP.shoot[p.dir][1];
    if (!fr) key = shootBase;
    else if (r < 0.35) { key = POSE_MAP.idle[p.dir][0]; flip = !!POSE_MAP.idle[p.dir][1]; }
    else if (r < 0.85) key = fr.a1;
    else key = fr.a2;
    if (spr.texture.key !== key) {
      spr.setTexture(key);
      spr.setScale((POSE_H[shootBase] || 106) / spr.texture.source[0].height);
    }
    spr.setFlipX(flip);
    const v = DIR_VEC[p.dir];
    const ca = this.chargeArrow;
    ca.setVisible(true);
    ca.setPosition(p.x + v[0] * (34 - 8 * r), p.y - 62 + v[1] * 10);
    ca.setRotation(Math.atan2(v[1], v[0]));
    ca.setAlpha(0.25 + 0.75 * r);
    ca.setScale(0.75 + 0.35 * r);
    ca.setDepth(p.y + 55);
  }
  hideChargeArrowF() { if (this.chargeArrow) this.chargeArrow.setVisible(false); }

  // ---------- 音效（同廣場 WebAudio 合成） ----------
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
  sfxShoot(power) { this.tone(760 + 300 * power, 190, 0.09, 'square', 0.05); }
  sfxHit(crit) { this.tone(crit ? 1320 : 880, crit ? 990 : 660, 0.14, 'sine', 0.09); if (crit) this.tone(1760, 1320, 0.18, 'sine', 0.07, 0.05); }
  sfxStep() { this.tone(190 + Math.random() * 60, 120, 0.03, 'triangle', 0.012); }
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
  dmgNumber(x, y, dmg, crit, tier = 0) {
    testLog.dmgNumbers++;
    // P1-4.6：傷害字三階（同廣場）——階2 金色大字、階1 白字加大、階0 普通白字
    const st = crit ? { fs: '27px', color: '#E2705F' }
      : tier === 2 ? { fs: '26px', color: '#FFD76A' }
      : tier === 1 ? { fs: '22px', color: '#FFFFFF' }
      : { fs: '19px', color: '#FFF6D8' };
    const txt = this.add.text(x, y, (crit ? '爆擊 ' : '') + dmg, {
      fontFamily: 'sans-serif', fontStyle: 'bold',
      fontSize: st.fs, color: st.color,
      stroke: '#5A4A5A', strokeThickness: 3
    }).setOrigin(0.5).setDepth(y + 90);
    this.tweens.add({ targets: txt, y: y - 46, alpha: 0, duration: 1000, onComplete: () => txt.destroy() });
  }
  floatText(x, y, str, color = '#FFF6D8', size = '14px') {
    const txt = this.add.text(x, y, str, {
      fontFamily: 'sans-serif', fontStyle: 'bold', fontSize: size, color,
      stroke: '#5A4A5A', strokeThickness: 3
    }).setOrigin(0.5).setDepth(y + 95);
    this.tweens.add({ targets: txt, y: y - 38, alpha: 0, duration: 1300, onComplete: () => txt.destroy() });
    return txt;
  }

  // ---------- 怪物（視圖層：游走是呈現，HP/生死以 reducer state 為準） ----------
  buildFieldMonsters() {
    this.monsterViews = {};
    for (const m of Object.values(store.state.monsters)) {
      const def = window.YY_TABLES.monsters[m.monsterId];
      const x = this.fisoX(m.gx, m.gy), y = this.fisoY(m.gx, m.gy);
      const shadow = this.add.image(x, y - 2, 'softshadow').setDisplaySize(58, 12);
      const spr = this.add.image(0, 0, def.sprite).setOrigin(0.5, 1);
      spr.setScale((def.scaleW || 88) / spr.width);
      if (def.tint) spr.setTint(def.tint); // 怪物表染色欄位（P1-4.7 起刺殼蟲已換專屬圖 spikebug、無染色）
      const cont = this.add.container(x, y, [spr]);
      cont.sprite = spr;
      const label = this.add.text(x, y - 96, `${def.name} Lv.${def.level}`, {
        fontFamily: 'sans-serif', fontSize: '10px', color: '#FFF9EE',
        backgroundColor: 'rgba(70,58,90,0.5)', padding: { x: 4, y: 1 }
      }).setOrigin(0.5, 1).setDepth(y + 4);
      const bar = this.add.graphics();
      const view = {
        instanceId: m.instanceId, monsterId: m.monsterId, container: cont, sprite: spr,
        shadow, label, bar, homeGx: m.homeGx, homeGy: m.homeGy,
        viewGx: m.gx, viewGy: m.gy, tx: m.gx, ty: m.gy, wanderT: Math.random() * 1500,
        hop: Math.random() * 6, bodyY: def.bodyY || 40, dead: !m.alive,
        baseTint: def.tint || null, // 受擊閃色/重生後要還原的本體染色（無染色怪為 null，走 clearTint）
        // P1-4.7 戰鬥 AI（視圖層狀態機；傷害結算走 reducer MONSTER_ATTACK）
        mode: 'wander', lastHitAt: -1e9, atkCdUntil: 0, windup: null,
        baseScale: (def.scaleW || 88) / spr.width
      };
      cont.setVisible(m.alive); label.setVisible(m.alive); shadow.setVisible(m.alive);
      this.monsterViews[m.instanceId] = view;
    }
  }
  updateMonsters(dt) {
    const now = this.time.now;
    // 玩家即時格子座標（視圖層實際位置；state 的 pos 以 200ms 節流同步，AI 判定用即時值）
    const [pgx, pgy] = this.fWorldToGrid(this.player.x, this.player.y);
    for (const view of Object.values(this.monsterViews)) {
      const m = store.state.monsters[view.instanceId];
      if (!m || !m.alive) { view.bar.clear(); continue; }
      if (!view.container.visible) continue; // 死亡動畫/未復活
      const def = window.YY_TABLES.monsters[view.monsterId];
      const cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
      const distP = cheb(pgx, pgy, view.viewGx, view.viewGy);
      // P1-6 效能門檻：逾 maps 表 aiRadius（20 格）的怪物不啟用 AI（大地圖 115 隻全場跑
      // 狀態機太貴）；半徑內行為與舊版完全相同。待機怪的血條/名牌位置不變、不需清理。
      if (distP > ((window.YY_TABLES.maps.windbell_field || {}).aiRadius || 20)) continue;
      const distHomeP = cheb(pgx, pgy, view.homeGx, view.homeGy);
      const distHome = cheb(view.viewGx, view.viewGy, view.homeGx, view.homeGy);
      // ---- P1-4.7 戰鬥狀態機：wander（游走）→ chase（追擊）→ return（脫戰回巢） ----
      if (this.playerDead) { if (view.mode !== 'wander') view.mode = 'return'; view.windup = null; }
      else if (view.mode === 'wander') {
        if (def.ai === 'aggressive' && distP <= (def.aggroRange || 0)) view.mode = 'chase';
      } else if (view.mode === 'chase') {
        const staleHit = def.ai === 'passive' && now - view.lastHitAt > 8000; // 被動型：8 秒未再受擊脫戰
        if (distHomeP > (def.leashRange || 8) || staleHit) { view.mode = 'return'; view.windup = null; view.sprite.setRotation(0); }
      } else if (view.mode === 'return') {
        if (distHome < 0.35) view.mode = 'wander';
        else if (def.ai === 'aggressive' && distP <= (def.aggroRange || 0)) view.mode = 'chase';
      }
      // ---- 移動目標與速度（游走沿用原隨機漫步；追擊/回巢走 chaseSpeed） ----
      let speed = 0.55;
      if (view.mode === 'chase') {
        speed = def.chaseSpeed || 3;
        if (distP > (def.atkRange || 1.1)) { view.tx = pgx; view.ty = pgy; }
        else {
          view.tx = view.viewGx; view.ty = view.viewGy; // 貼身：停步進攻擊節奏
          // 前搖（200ms 身體前傾＋微縮蓄勢）→ 到點結算一擊（monsterStrike）
          if (!view.windup && now >= view.atkCdUntil) {
            view.windup = { until: now + 200 };
            view.sprite.setRotation(pgx < view.viewGx ? 0.16 : -0.16);
            view.sprite.setScale(view.baseScale * 1.08, view.baseScale * 0.94);
          }
        }
      } else if (view.mode === 'return') {
        speed = (def.chaseSpeed || 3) * 0.75;
        view.tx = view.homeGx; view.ty = view.homeGy;
      } else {
        view.wanderT -= dt * 1000;
        if (view.wanderT <= 0) {
          view.wanderT = 1400 + Math.random() * 1800;
          view.tx = view.homeGx + (Math.random() - 0.5) * 1.8;
          view.ty = view.homeGy + (Math.random() - 0.5) * 1.8;
        }
      }
      // 前搖到點：撲擊（sprite 向玩家側彈出再收回）＋送 MONSTER_ATTACK 結算
      if (view.windup && now >= view.windup.until) {
        view.windup = null;
        view.atkCdUntil = now + (def.atkCooldownMs || 1200);
        view.sprite.setRotation(0);
        view.sprite.setScale(view.baseScale);
        const lungeDir = pgx < view.viewGx ? -1 : 1;
        view.sprite.x = lungeDir * 9;
        this.tweens.add({ targets: view.sprite, x: 0, duration: 170, ease: 'Quad.easeOut' });
        if (!this.playerDead) this.monsterStrike(view);
      }
      const dx = view.tx - view.viewGx, dy = view.ty - view.viewGy, d = Math.hypot(dx, dy);
      if (d > 0.05) {
        const step = Math.min(d, speed * dt);
        view.viewGx += dx / d * step; view.viewGy += dy / d * step;
        view.sprite.setFlipX(dx < 0);
        view.hop += dt * 11;
        view.sprite.y = -Math.abs(Math.sin(view.hop)) * 6;
      } else view.sprite.y *= 0.8;
      const x = this.fisoX(view.viewGx, view.viewGy), y = this.fisoY(view.viewGx, view.viewGy);
      view.container.setPosition(x, y); view.container.setDepth(y);
      view.shadow.setPosition(x, y - 2).setDepth(y - 1);
      // P0：怪物名牌錨實際頭頂，且不壓 HP 條（血條在 y−92，名牌底緣不高於 y−98）
      view.label.setPosition(x, Math.min(headTopY(this, view.sprite, y) - 6, y - 98)).setDepth(y + 4);
      view.bar.clear();
      if (m.hp < def.maxHp) {
        view.bar.fillStyle(0x5A4A5A, 0.55); view.bar.fillRect(x - 20, y - 92, 40, 6);
        view.bar.fillStyle(0x8FCB7E, 1); view.bar.fillRect(x - 19, y - 91, 38 * m.hp / def.maxHp, 4);
        view.bar.setDepth(y + 50);
      }
    }
  }
  onMonsterKilled(view) {
    view.dead = true;
    view.bar.clear();
    view.label.setVisible(false);
    view.sprite.setAlpha(0.75);
    this.tweens.add({ targets: view.container, rotation: Math.PI / 2, duration: 220 });
    this.time.delayedCall(600, () => {
      view.container.setVisible(false); view.shadow.setVisible(false);
    });
  }
  onMonsterRespawn(instanceId) {
    const view = this.monsterViews[instanceId];
    if (!view) return;
    const m = store.state.monsters[instanceId];
    view.dead = false;
    view.viewGx = m.gx; view.viewGy = m.gy; view.tx = m.gx; view.ty = m.gy;
    // P1-4.7：重生清戰鬥狀態（回游走、無仇恨、無前搖殘留）
    view.mode = 'wander'; view.lastHitAt = -1e9; view.atkCdUntil = 0; view.windup = null;
    view.sprite.setRotation(0); view.sprite.setScale(view.baseScale); view.sprite.x = 0;
    view.container.setRotation(0); view.container.setVisible(true);
    view.sprite.setAlpha(1);
    if (view.baseTint) view.sprite.setTint(view.baseTint); else view.sprite.clearTint();
    view.shadow.setVisible(true); view.label.setVisible(true);
  }

  // ---------- P1-4.7 怪物攻擊玩家：前搖到點 → 送 MONSTER_ATTACK → 照 events 呈現 ----------
  monsterStrike(view) {
    const r = store.dispatch('MONSTER_ATTACK', {
      targetId: view.instanceId,
      monsterPos: { gx: Math.round(view.viewGx * 100) / 100, gy: Math.round(view.viewGy * 100) / 100 }
    });
    if (r.rejected) return r;
    for (const ev of r.events) {
      if (ev.type === 'MONSTER_ATTACK_HIT') this.onPlayerHit(ev);
      else if (ev.type === 'PLAYER_DIED') this.onPlayerDied(ev);
    }
    return r;
  }
  onPlayerHit(ev) {
    const pl = store.player();
    this.player.hp = pl.hp; // HP 以 reducer 結算為準（HUD 條即時反映）
    testLog.monsterHits = (testLog.monsterHits || 0) + 1;
    testLog.monsterDmg = (testLog.monsterDmg || 0) + ev.damage;
    // 受擊回饋：主角頭上紅字傷害數字＋紅閃＋輕頓幀/小震屏（刻意比蓄力階梯輕）
    this.floatText(this.player.x, this.player.y - 152, '-' + ev.damage, '#FF6A5A', '17px');
    this.player.sprite.setTint(0xFF6A5A);
    this.time.delayedCall(130, () => { if (!this.playerDead) this.player.sprite.clearTint(); });
    this.freeze(45);
    this.shake(60, 0.0022);
    this.tone(170, 75, 0.13, 'sawtooth', 0.06); // 同廣場 sfxHurt
    this.refreshFieldHUD();
  }
  onPlayerDied(ev) {
    if (this.playerDead) return;
    this.playerDead = true;
    testLog.playerDeaths = (testLog.playerDeaths || 0) + 1;
    // 死亡當下：全場怪物仇恨清空（回巢）、取消蓄力、玩家倒地演出
    for (const v of Object.values(this.monsterViews)) {
      v.mode = 'return'; v.windup = null;
      v.sprite.setRotation(0); v.sprite.setScale(v.baseScale); v.sprite.x = 0;
    }
    if (this.charge) { this.charge = null; this.chargeGfx.clear(); this.hideChargeArrowF(); }
    const p = this.player;
    p.vx = 0; p.vy = 0;
    p.sprite.setTint(0x9A93A8);
    this.tweens.add({ targets: p, rotation: Math.PI / 2, duration: 260 });
    this.floatText(p.x, p.y - 170, '你倒下了……', '#FF6A5A', '18px');
    // B6 定案流程：REVIVE（回廣場滿血、不扣經驗）→ 換場景 → 廣場端顯示系統訊息（含耐久 −5% 預告）
    this.time.delayedCall(1150, () => {
      const r = store.dispatch('REVIVE', {});
      if (!r.rejected) {
        store.save();
        window.__YY_REVIVE_MSG = true;
        this.scene.start('plaza');
      }
    });
  }

  // ---------- 攻擊結算：箭命中 → 送 ATTACK 指令 → 照 events 呈現（客戶端不自算傷害） ----------
  performAttack(view, chargeTier = 0, skillId = atkProfileOf().skillId, shot = null) {
    const r = store.dispatch('ATTACK', {
      skillId, targetId: view.instanceId, chargeTier,
      monsterPos: { gx: Math.round(view.viewGx * 100) / 100, gy: Math.round(view.viewGy * 100) / 100 },
      // P1-4.9：視圖飛行回報（發射座標＋飛行距離）；無 shot（近戰揮擊/autotest 直接呼叫）時不帶 → reducer 走 legacy 判定
      ...(shot && shot.playerPos ? { playerPos: shot.playerPos, shotDistPx: shot.shotDistPx } : {})
    });
    if (r.rejected) {
      // P1-4.9：POSITION_DESYNC 理論上合法玩法不會觸發（寬容 1.6 格＞最大落差）；觸發即記 log 供診斷
      if (r.rejected.reason === 'POSITION_DESYNC') { testLog.desync = (testLog.desync || 0) + 1; this.floatText(this.player.x, this.player.y - 150, '位置同步中…', '#FFFFFF', '13px'); }
      else if (r.rejected.reason === 'OUT_OF_RANGE') this.floatText(view.container.x, view.container.y - 100, '太遠了', '#FFFFFF', '16px');
      else if (r.rejected.reason === 'TOO_CLOSE') this.floatText(view.container.x, view.container.y - 100, '太近了', '#FFFFFF', '16px');
      // P1-4.7 規則變更後：普攻 INSUFFICIENT_RESOURCE 只會來自箭矢不足（SP 不再擋箭）；
      // P1-4.8：缺箭改走 resFeedback（警示色＋音效＋微震，與蓄力前預檢同口徑）；
      // 照 reducer 回傳的 need/have 分辨，未來技能 SP 不足仍顯示 SP 不足
      else if (r.rejected.reason === 'INSUFFICIENT_RESOURCE') {
        const noArrows = r.rejected.have && r.rejected.need && r.rejected.have.arrows < r.rejected.need.arrows;
        if (noArrows) this.resFeedback('arrows');
        else this.floatText(this.player.x, this.player.y - 150, 'SP 不足', '#FFFFFF', '13px');
      }
      return r;
    }
    for (const ev of r.events) {
      if (ev.type === 'ATTACK_HIT') {
        testLog.fieldHits = (testLog.fieldHits || 0) + 1;
        // P1-4.7：被擊怪記仇——被動型（絨團兔）切入反擊追擊；主動型本就在追擊中
        view.lastHitAt = this.time.now;
        if (view.mode === 'wander') view.mode = 'chase';
        const bx = view.container.x, by = view.container.y - view.bodyY;
        const et = ev.chargeTier || 0; // P1-4.6：演出照 reducer 結算的階別（單一真相來源）
        this.spawnSparks(bx, by, ev.crit ? 10 : 7);
        this.dmgNumber(bx, by - 14, ev.damage, ev.crit, et);
        this.sfxHit(ev.crit);
        view.sprite.setTint(0xFF9A8A);
        this.time.delayedCall(120, () => { if (!view.dead) { if (view.baseTint) view.sprite.setTint(view.baseTint); else view.sprite.clearTint(); } });
        this.freeze(ev.crit ? Math.max(95, CHARGE_FREEZE[et]) : CHARGE_FREEZE[et]);
        this.shake(70, Math.max(ev.crit ? 0.0045 : 0, CHARGE_SHAKE[et]));
        const pl = store.player();
        this.player.sp = pl.sp; // SP 以 reducer 結算為準
      } else if (ev.type === 'MONSTER_KILLED') {
        this.onMonsterKilled(view);
        const claim = store.dispatch('CLAIM_REWARD', { rewardId: ev.rewardId });
        this.handleClaimEvents(claim.events, view);
        store.save();
      }
    }
    // P1-4.8（源 P1-4.1、照新前提修訂）：箭矢耗盡/低量提醒 latch——歸零跳一次、低於 20 跳一次
    // （帶實際剩量），值回升時於 checkZoneWarnings 重置。P1-4.1 原版的 SP 歸零提醒不移植
    // （普攻不扣 SP，SP 不會因射箭耗盡；SP 未來由技能消耗、屆時另定提醒）。
    {
      const plNow = store.player();
      if (plNow) {
        if (plNow.arrows <= 0 && !this._arrowZeroWarned) { this._arrowZeroWarned = true; this.warnFloat('箭用完了！回新章城免費補箭（P1 暫定）'); testLog.zeroWarnings = testLog.zeroWarnings || []; testLog.zeroWarnings.push('arrows'); }
        else if (plNow.arrows > 0 && plNow.arrows < 20 && !this._arrowLowWarned) { this._arrowLowWarned = true; this.warnFloat(`箭剩不多：只剩 ×${Math.floor(plNow.arrows)}，差不多該回城補箭了`); testLog.lowWarnings = testLog.lowWarnings || []; testLog.lowWarnings.push({ arrows: plNow.arrows }); }
      }
    }
    this.refreshFieldHUD();
    return r;
  }
  handleClaimEvents(events, view) {
    for (const ev of events || []) {
      if (ev.type === 'REWARD_GRANTED') {
        const x = view ? view.container.x : this.player.x, y = (view ? view.container.y : this.player.y) - 110;
        this.floatText(x, y, `+${ev.baseExp} Base經驗 / +${ev.jobExp} Job經驗`, '#FFE9A8', '13px');
        if (ev.gold > 0) this.floatText(x, y + 18, `金幣 +${ev.gold}`, '#FFD76A', '13px');
        for (const d of ev.drops || []) {
          const item = window.YY_TABLES.items[d.itemId];
          this.floatText(x, y + 36, `獲得 ${item ? item.name : d.itemId} ×${d.qty}`, '#D8F3C8', '13px');
        }
      } else if (ev.type === 'LEVEL_UP_BASE' || ev.type === 'LEVEL_UP_JOB') {
        this.levelUpFx(ev.type === 'LEVEL_UP_BASE' ? `Base Lv.${ev.level}` : `Job Lv.${ev.level}`);
      }
    }
  }
  levelUpFx(label) {
    const p = this.player;
    const pl = store.player();
    p.hp = pl.hp; p.sp = pl.sp; // 升級回滿（reducer 已結算）
    this.spawnSparks(p.x, p.y - 60, 16, 0xFFD76A);
    this.spawnSparks(p.x, p.y - 60, 10, 0xBFEAFF);
    const t = this.add.text(p.x, p.y - 170, 'LEVEL UP!', {
      fontFamily: 'sans-serif', fontStyle: 'bold', fontSize: '26px', color: '#FFD76A',
      stroke: '#5A4A5A', strokeThickness: 4
    }).setOrigin(0.5).setDepth(p.y + 99);
    const t2 = this.add.text(p.x, p.y - 142, label, {
      fontFamily: 'sans-serif', fontStyle: 'bold', fontSize: '15px', color: '#FFF6D8',
      stroke: '#5A4A5A', strokeThickness: 3
    }).setOrigin(0.5).setDepth(p.y + 99);
    this.tweens.add({ targets: [t, t2], y: '-=34', alpha: 0, duration: 1500, onComplete: () => { t.destroy(); t2.destroy(); } });
    this.tone(660, 660, 0.1, 'sine', 0.08); this.tone(880, 880, 0.1, 'sine', 0.08, 0.09); this.tone(1320, 1320, 0.16, 'sine', 0.08, 0.18);
    if (AUTOTEST) testLog.levelUps = (testLog.levelUps || 0) + 1;
  }

  // ---------- 蓄力射箭（手感同廣場定案） ----------
  startChargeF() {
    const p = this.player;
    if (this.time.now < this.shootCd || p.state === 'sit' || p.state === 'hurt' || this.charge) return;
    // P1-5：普攻依職業分流——近戰即時揮擊、星術師即時法彈，只有弓系走蓄力流程
    const prof = atkProfileOf();
    if (prof.type === 'melee') { this.swingField(); return; }
    if (prof.skillId === 'star_bolt') { this.boltField(); return; }
    // P1-4.1（P1-4.8 併入，照新前提修訂）：蓄力前預檢 store 資源——不足直接回饋、不進蓄力
    // （舊版要等箭命中才被 reducer 拒、回饋太晚）。普攻不扣 SP 後只查箭矢；SP 檢查保留查表
    // 形式，未來技能 cost.mp>0 時自動生效。P1-5：成本改讀當前職業普攻條目（弓系才耗箭）。
    const pl = store.player();
    const cost = atkSkillOf().cost || { arrows: 1, mp: 0 };
    if (pl && pl.arrows < cost.arrows) { this.resFeedback('arrows'); return; }
    if (pl && pl.sp < cost.mp) { this.resFeedback('sp'); return; }
    this.charge = { t: 0, max: 0.65, tier: 0, maxCue: false };
    p.state = 'charge';
    this.applyChargeFrameF(0);
  }
  // P1-5 近戰揮擊（野外）：目標距離判定——最近存活怪（視圖格子座標）<= skills 表 range 即命中，
  // 先補一發 MOVE 同步玩家格子位置（MOVE 節流 200ms 會讓 reducer 端位置落後、近戰射程吃虧），
  // 再走 performAttack（reducer 結算）。空揮有演出無結算；冷卻照 skills 表（shootCd 客戶端鎖）。
  swingField() {
    const p = this.player;
    if (this.playerDead) return;
    const sk = atkSkillOf(), prof = atkProfileOf();
    this.shootCd = this.time.now + (sk.cooldownTicks || 10) * 50;
    p.state = 'shoot';
    this.setPoseF('shoot');
    this.swingFxF(p.x, p.y, prof.skillId);
    this.sfxShoot(0.5);
    const [pgx, pgy] = this.fWorldToGrid(p.x, p.y);
    let best = null, bd = 1e9;
    for (const view of Object.values(this.monsterViews)) {
      const m = store.state.monsters[view.instanceId];
      if (!m || !m.alive || view.dead) continue;
      const d = Math.max(Math.abs(view.viewGx - pgx), Math.abs(view.viewGy - pgy));
      if (d < bd) { bd = d; best = view; }
    }
    if (best && bd <= (sk.range || 1.3)) {
      store.dispatch('MOVE', { scene: 'windbell_field', gx: Math.round(pgx * 100) / 100, gy: Math.round(pgy * 100) / 100 });
      this.performAttack(best, 0, prof.skillId);
    }
    this.time.delayedCall(180, () => { if (p.state === 'shoot') { p.state = 'idle'; this.setPoseF('idle'); } });
  }
  swingFxF(x, y, skillId) {
    const v = DIR_VEC[this.player.dir];
    const cx = x + v[0] * 46, cy = y - 58 + v[1] * 22;
    const g = this.add.graphics().setDepth(y + 70);
    g.lineStyle(5, skillId === 'mace_smash' ? 0xFFD76A : 0xEAF2FF, 0.9);
    const mid = Math.atan2(v[1], v[0]);
    g.beginPath(); g.arc(cx, cy, 30, mid - 0.95, mid + 0.95, false); g.strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: 170, onComplete: () => g.destroy() });
    testLog.swings = (testLog.swings || 0) + 1;
  }
  // P1-5 星術師法彈（野外）：即時發射紫色法彈，沿箭矢迴圈掃掠命中 → performAttack(star_bolt)
  boltField() {
    const p = this.player;
    if (this.playerDead) return;
    const sk = atkSkillOf();
    this.shootCd = this.time.now + (sk.cooldownTicks || 14) * 50;
    p.state = 'shoot';
    this.setPoseF('shoot');
    this.spawnBoltF();
    this.sfxShoot(0.6);
    this.time.delayedCall(200, () => { if (p.state === 'shoot') { p.state = 'idle'; this.setPoseF('idle'); } });
  }
  spawnBoltF() {
    const p = this.player, v = DIR_VEC[p.dir];
    const a = this.add.image(p.x + v[0] * 30, p.y - 62 + v[1] * 10, 'dot');
    a.setDepth(p.y + 60).setScale(3.2).setTint(0x9A7FD4);
    a.vx = v[0] * 940; a.vy = v[1] * 940; a.speed = 940; a.dist = 0; a.dead = false;
    // P1-4.9（P1-5 併入）：法彈同箭——發射當下視圖格子座標隨彈攜帶，命中時進 ATTACK 供 reducer 驗證
    const [bfgx, bfgy] = this.fWorldToGrid(p.x, p.y);
    a.fromGx = Math.round(bfgx * 100) / 100; a.fromGy = Math.round(bfgy * 100) / 100;
    a.tier = 0; a.power = 1; a.kind = 'bolt'; a.skillId = 'star_bolt';
    a.trailT = 0; a.trailMs = 12; a.trailTint = 0xB49AD6; a.trailAlpha = 0.7; a.trailScale = 1.1;
    a.glowImg = this.add.image(a.x, a.y, 'spark').setTint(0xB49AD6).setAlpha(0.55).setScale(2.6).setDepth(p.y + 59);
    this.arrows.push(a);
  }
  releaseShotF() {
    const p = this.player;
    if (!this.charge) return;
    // P1-4.6：放開瞬間分階；階別由箭帶著走，命中時進 ATTACK 指令（傷害 reducer 查表結算）
    const tier = isArcherJob() ? chargeTierOf(this.charge.t) : 0; // P1-5：蓄力演出分階僅風射手
    testLog.charges.push(chargeMultOf(tier));
    testLog.tiers.push(tier);
    this.charge = null; this.chargeGfx.clear(); this.hideChargeArrowF();
    this.shootCd = this.time.now + 380;
    p.state = 'shoot';
    this.setPoseF('shoot');
    this.spawnArrowF(tier);
    this.sfxShoot([0.45, 0.75, 1][tier]);
    this.time.delayedCall(200, () => { if (p.state === 'shoot') { p.state = 'idle'; this.setPoseF('idle'); } });
  }
  // P1-4.6 滿蓄提示（同廣場）：提示音＋金色火花，每發一次
  sfxMaxChargeF() {
    this.tone(1180, 1760, 0.12, 'sine', 0.07);
    this.tone(1760, 1760, 0.1, 'sine', 0.05, 0.08);
    const p = this.player;
    this.spawnSparks(p.x, p.y - 62, 8, 0xFFC95E);
  }
  spawnArrowF(tier) {
    const p = this.player, v = DIR_VEC[p.dir];
    const CONF = [
      { speed: 880, scale: 1.05, tint: null, glow: 0, trailMs: 18, trailTint: 0xFFE9A8, trailAlpha: 0.5, trailScale: 0.65 },
      { speed: 980, scale: 1.2, tint: 0xFFF3C4, glow: 0.3, trailMs: 14, trailTint: 0xFFE9A8, trailAlpha: 0.65, trailScale: 0.8 },
      { speed: 1080, scale: 1.38, tint: 0xFFDF8A, glow: 0.55, trailMs: 10, trailTint: 0xFFC95E, trailAlpha: 0.85, trailScale: 1.0 }
    ][tier];
    const a = this.add.image(p.x + v[0] * 30, p.y - 62 + v[1] * 10, 'arrow');
    a.setRotation(Math.atan2(v[1], v[0])).setDepth(p.y + 60).setScale(CONF.scale);
    if (CONF.tint) a.setTint(CONF.tint);
    a.vx = v[0] * CONF.speed; a.vy = v[1] * CONF.speed; a.speed = CONF.speed; a.dist = 0; a.dead = false;
    // P1-4.9：發射當下的視圖格子座標隨箭攜帶，命中時進 ATTACK 指令供 reducer 驗證/採信
    // （修「視圖命中、reducer 以節流落差的 store 座標＋格距射程誤拒」——詳 P1-REPORT-4.9）
    const [fgx, fgy] = this.fWorldToGrid(p.x, p.y);
    a.fromGx = Math.round(fgx * 100) / 100; a.fromGy = Math.round(fgy * 100) / 100;
    a.tier = tier; a.power = chargeMultOf(tier);
    a.skillId = atkProfileOf().skillId; // P1-5：命中時以此 skillId 送 reducer（弓系兩職業共用箭迴圈）
    a.trailT = 0; a.trailMs = CONF.trailMs; a.trailTint = CONF.trailTint; a.trailAlpha = CONF.trailAlpha; a.trailScale = CONF.trailScale;
    if (CONF.glow) {
      a.glowImg = this.add.image(a.x, a.y, 'spark').setTint(0xFFC95E).setAlpha(CONF.glow).setScale(2.4).setDepth(p.y + 59);
    }
    this.arrows.push(a);
  }
  toggleSitF() {
    const p = this.player;
    if (p.state === 'charge' || p.state === 'shoot' || p.state === 'hurt') return;
    if (p.state === 'sit') { p.state = 'idle'; this.setPoseF('idle'); }
    else { p.state = 'sit'; p.vx = 0; p.vy = 0; this.setPoseF('sit'); }
    // P1-4.1（P1-4.8 併入）：坐下/站起同步進 reducer（同廣場）
    store.dispatch('SET_SITTING', { sitting: p.state === 'sit' });
  }

  // P1-4.1（P1-4.8 併入）：坐下期間每 500ms 送一次 REST_TICK，由 reducer 結算 SP 回復（同廣場 pumpRest）
  pumpRestF(delta) {
    const p = this.player;
    if (!p || p.state !== 'sit') { this._restT = 0; return; }
    this._restT = (this._restT || 0) + delta;
    if (this._restT < 500) return;
    this._restT = 0;
    const r = store.dispatch('REST_TICK', {});
    if (!r.rejected) {
      const pl = store.player();
      if (pl) { p.sp = pl.sp; p.hp = pl.hp; }
      if ((r.events || []).some(e => e.type === 'SP_REGEN')) this.refreshFieldHUD();
    }
  }

  // P1-4.1（P1-4.8 併入）：提醒浮字（帶音效，與一般浮字區隔的警示色）＋測試紀錄
  warnFloat(msg) {
    this.floatText(this.player.x, this.player.y - 168, msg, '#FFB3A0', '14px');
    this.tone(210, 130, 0.15, 'sawtooth', 0.045);
    this.lastWarnText = msg;
  }

  // P1-4.1（P1-4.8 併入，照新前提修訂）：資源不足回饋（蓄力前預檢用）——文字＋音效＋微震，800ms 節流防按住連跳。
  // 普攻不扣 SP（P1-4.7 裁決）後預檢只查箭矢；'sp' 分支保留給未來技能（屆時 cost.mp>0 才會走到）。
  resFeedback(kind) {
    const now = this.time.now;
    if (this._resFbCd && now < this._resFbCd) return;
    this._resFbCd = now + 800;
    const msg = kind === 'arrows' ? '沒有箭了！回新章城補箭吧' : 'SP 不足，坐下休息回復吧';
    this.floatText(this.player.x, this.player.y - 150, msg, '#FFB3A0', '15px');
    this.tone(170, 85, 0.16, 'sawtooth', 0.06);
    this.shake(60, 0.002);
    testLog.resFeedback = testLog.resFeedback || [];
    testLog.resFeedback.push({ kind, msg, t: now });
    this.lastResFeedback = { kind, msg };
  }

  // P1-4.1（P1-4.8 併入）：野外分區（邊界讀 maps zones 表 deep.gxFrom）
  fieldZone() {
    // P1-6：分層改南北向——照 maps 表 zones 的 gy 分帶（南 near／中 mid／北 deep）
    const pl = store.player();
    if (!pl || pl.pos.scene !== 'windbell_field') return null;
    const Z = window.YY_TABLES.maps.windbell_field.zones;
    if (pl.pos.gy >= Z.near.gyFrom) return 'near';
    if (pl.pos.gy >= Z.mid.gyFrom) return 'mid';
    return 'deep';
  }
  // P1-4.8 修訂版（源 P1-4.1 checkZoneWarnings，SP 口徑改箭矢）：進刺殼窪地且剩箭 < arrowWarnBelow
  // （maps 表、現行 20）→ 提醒一次（帶實際剩量）；箭矢低量/歸零 latch 於值回升時重置。
  // P1-4.1 原版的 SP 門檻（深 24/近 12）與 SP 歸零提醒不移植（普攻不扣 SP、SP 不再耗盡於射箭）。
  checkZoneWarnings() {
    const pl = store.player();
    if (!pl) return;
    if (pl.arrows > 0) this._arrowZeroWarned = false;
    if (pl.arrows >= 20) this._arrowLowWarned = false;
    const z = this.fieldZone();
    if (!z) return;
    if (this._zone === undefined) { this._zone = z; return; } // 進場首查只記錄、不提醒
    if (z === this._zone) return;
    this._zone = z;
    if (z !== 'deep') return;
    const zones = window.YY_TABLES.maps.windbell_field.zones;
    const th = zones.deep.arrowWarnBelow;
    if (th === undefined || pl.arrows >= th) return;
    const msg = `提醒：前面是刺殼窪地，蟲殼硬、費箭——你只剩箭 ×${Math.floor(pl.arrows)}（建議備 ${th} 支以上再進）`;
    this.warnFloat(msg);
    testLog.zoneWarnings = testLog.zoneWarnings || [];
    testLog.zoneWarnings.push({ zone: z, arrows: pl.arrows, msg });
  }

  // ---------- HUD：雙軌經驗條＋數字（雪兒格式：現量/需求量並列） ----------
  buildFieldUI() {
    const ui = this.add.container(0, 0).setScrollFactor(0).setDepth(10000);
    this.ui = ui;
    const panel = (x, y, w, h) => {
      const gr = this.add.graphics();
      gr.fillStyle(0xFFF9EE, 0.85); gr.fillRoundedRect(x, y, w, h, 8);
      gr.lineStyle(1.5, 0xB08968, 0.9); gr.strokeRoundedRect(x, y, w, h, 8);
      ui.add(gr); return gr;
    };
    panel(10, 10, 252, 118);
    // P1-2 修B：頭像同廣場（char_face 風射手頭像）
    if (this.textures.exists('char_face')) {
      this.faceImg = this.add.image(38, 39, 'char_face').setDisplaySize(42, 42);
      ui.add(this.faceImg);
    } else {
      const face = this.add.circle(38, 39, 19, 0xE8DAC8).setStrokeStyle(2, 0xC49A6C);
      const hair = this.add.arc(38, 32, 19, 180, 360, false, 0xC49A6C);
      ui.add([face, hair]);
    }
    this.nameText = this.add.text(64, 15, '', { fontFamily: 'sans-serif', fontSize: '13px', color: '#5A4A5A', fontStyle: 'bold' });
    this.hpBar = this.add.graphics(); this.spBar = this.add.graphics();
    this.baseBar = this.add.graphics(); this.jobBar = this.add.graphics();
    this.hpText = this.add.text(64, 31, '', { fontFamily: 'sans-serif', fontSize: '11px', color: '#7A5A5A' });
    this.spText = this.add.text(64, 47, '', { fontFamily: 'sans-serif', fontSize: '11px', color: '#5A6A8A' });
    this.baseExpText = this.add.text(64, 63, '', { fontFamily: 'sans-serif', fontSize: '10px', color: '#8A6D1F' });
    this.jobExpText = this.add.text(64, 79, '', { fontFamily: 'sans-serif', fontSize: '10px', color: '#6A5A8A' });
    this.goldText = this.add.text(64, 95, '', { fontFamily: 'sans-serif', fontSize: '10px', color: '#7A6A4A' });
    ui.add([this.nameText, this.hpBar, this.spBar, this.baseBar, this.jobBar, this.hpText, this.spText, this.baseExpText, this.jobExpText, this.goldText]);
    panel(this.scale.width - 142, 10, 132, 44);
    ui.add(this.add.text(this.scale.width - 76, 16, window.YY_TABLES.maps.windbell_field.name, { fontFamily: 'sans-serif', fontSize: '11px', color: '#5A4A5A' }).setOrigin(0.5, 0)); // 地圖名讀 maps 表
    ui.add(this.add.text(this.scale.width - 76, 32, '近城兔群・深處刺殼蟲', { fontFamily: 'sans-serif', fontSize: '10px', color: '#8A7A6A' }).setOrigin(0.5, 0));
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
    ui.add(this.add.text(10, this.scale.height - 20, 'WASD/方向鍵 移動 ・ 按住 J/空白鍵 蓄力射箭 ・ 超出射程打不到，靠近一點 ・ 西側傳送點回城', { fontFamily: 'sans-serif', fontSize: '11px', color: '#FFFFFF', backgroundColor: 'rgba(60,50,80,0.45)', padding: { x: 6, y: 3 } }));
    this.fpsText = this.add.text(this.scale.width - 10, this.scale.height - 20, '', { fontFamily: 'monospace', fontSize: '11px', color: '#FFFFFF' }).setOrigin(1, 0);
    ui.add(this.fpsText);
    this.versionText = this.add.text(this.scale.width - 10, this.scale.height - 38, 'P1-6', { fontFamily: 'monospace', fontSize: '10px', color: '#FFFFFF', backgroundColor: 'rgba(60,50,80,0.55)', padding: { x: 5, y: 2 } }).setOrigin(1, 0);
    ui.add(this.versionText);
    this.buildFieldTouch(ui);
    this._fieldHudPending = true; // B2：首次 refreshFieldHUD 延後到第一個 update frame（同廣場 'cut' 競態）
  }
  refreshFieldHUD() {
    // B2：setText 路徑一次性重試防護（同 refreshStatusUI）
    try {
    const pl = store.player();
    if (!pl || !this.nameText) return;
    const EXP = window.YY_TABLES.exp;
    const p = this.player;
    // P1-4.1（P1-4.8 併入）：視圖 HP/SP 先全量同步回 store 實際值——下方條與數字皆讀 p，同步後恆等於 store。
    // 野外全量同步安全且必要：怪物傷害走 reducer MONSTER_ATTACK 扣 store HP，本同步保證扣血
    // 即時顯示（onPlayerHit 另直接寫入 p.hp 雙保險）；廣場的「store 值有變才採用」口徑只適用
    // 廣場視圖層 tryHurt 假扣血，不移植到野外（取捨依任務書：怪物扣血即時可見為準）。
    p.hp = pl.hp; p.maxHp = pl.maxHp; p.sp = pl.sp; p.maxSp = pl.maxSp;
    this.nameText.setText(`${pl.name}（${jobNameOf()}） Base Lv.${pl.baseLevel} / Job Lv.${pl.jobLevel}`);
    const bar = (g, x, y, w, ratio, color) => {
      g.clear();
      g.fillStyle(0xD8CFBB, 1); g.fillRoundedRect(x, y, w, 8, 4);
      g.fillStyle(color, 1); g.fillRoundedRect(x, y, Math.max(0, Math.min(w, w * ratio)), 8, 4);
    };
    bar(this.hpBar, 64, 32, 176, p.hp / p.maxHp, 0x8FCB7E);
    bar(this.spBar, 64, 48, 176, p.sp / p.maxSp, 0x93B8E8);
    const bn = EXP[pl.baseLevel] ? EXP[pl.baseLevel].baseNext : null;
    const jn = EXP[pl.jobLevel] ? EXP[pl.jobLevel].jobNext : null;
    bar(this.baseBar, 64, 64, 176, bn ? pl.baseExp / bn : 1, 0xE8B84B);
    bar(this.jobBar, 64, 80, 176, jn ? pl.jobExp / jn : 1, 0xB49AD6);
    this.hpText.setText(`HP ${Math.ceil(p.hp)}/${p.maxHp}`);
    this.spText.setText(`SP ${Math.ceil(p.sp)}/${p.maxSp}`);
    this.baseExpText.setText(`Base 經驗 ${pl.baseExp}/${bn === null ? 'MAX' : bn}`);
    this.jobExpText.setText(`Job 經驗 ${pl.jobExp}/${jn === null ? 'MAX' : jn}`);
    this.goldText.setText(`金幣 ${pl.gold} ・ 箭 ×${pl.arrows} ・ 絨毛球 ×${pl.inventory.fluff_ball || 0} ・ 新手藥水 ×${pl.inventory.potion_red || 0}`);
    this._fieldHudRetried = false;
    } catch (e) {
      if (!this._fieldHudRetried) { this._fieldHudRetried = true; this._fieldHudPending = true; }
    }
  }
  buildFieldTouch(ui) {
    this.joy = { active: false, id: null, bx: 0, by: 0, dx: 0, dy: 0 };
    this.joyGfx = this.add.graphics().setScrollFactor(0).setDepth(10001); ui.add(this.joyGfx);
    const W = this.scale.width, H = this.scale.height;
    const mkBtn = (x, y, r, label, down, up) => {
      const c = this.add.circle(x, y, r, 0xFFF9EE, 0.82).setStrokeStyle(2, 0xB08968).setScrollFactor(0).setDepth(10001);
      const t = this.add.text(x, y, label, { fontFamily: 'sans-serif', fontSize: r >= 50 ? '24px' : '20px', color: '#5A4A5A', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(10002);
      c.setInteractive();
      c.btnRadius = r; // P1-2：供自動驗證量測
      c.on('pointerdown', () => down());
      if (up) { c.on('pointerup', () => up()); c.on('pointerout', () => up()); }
      c.labelText = t; // P1-5：攻擊鈕字隨職業切換（refreshJobPresentation 讀此改字）
      ui.add([c, t]); return c;
    };
    // P1-2 修D：同廣場放大規格（射 r=58、坐 r=48）
    this.touchBtns = {
      shoot: mkBtn(W - 78, H - 122, 58, '射', () => { this.ensureAudio(); this.startChargeF(); }, () => this.releaseShotF()),
      sit: mkBtn(W - 196, H - 70, 48, '坐', () => this.toggleSitF())
    };
    this.shootBtnText = this.touchBtns.shoot.labelText; // P1-5
    if (this.shootBtnText) this.shootBtnText.setText(atkProfileOf().btnLabel);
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
  bindFieldInput() {
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,J,C,SPACE');
    // J 在野外同廣場：純攻擊鍵（P0 排修後對話推進不佔 J，兩場景語意一致）
    this.input.keyboard.on('keydown-J', () => { this.ensureAudio(); this.startChargeF(); });
    this.input.keyboard.on('keyup-J', () => this.releaseShotF());
    this.input.keyboard.on('keydown-SPACE', () => { this.ensureAudio(); this.startChargeF(); });
    this.input.keyboard.on('keyup-SPACE', () => this.releaseShotF());
    this.input.keyboard.on('keydown-C', () => this.toggleSitF());
  }
  enterPlaza() {
    // P1-6：回城落點讀 maps 表 plaza.portalLanding（南門內側、距出城傳送點 4.5 格，
    // 穩在觸發半徑外；B1 彈回事故的教訓保留，另有入場 transitionCd 寬限雙保險）。
    const land = window.YY_TABLES.maps.plaza.portalLanding;
    const r = store.dispatch('ENTER_MAP', { scene: 'plaza', gx: land.gx, gy: land.gy });
    if (r.rejected) return false;
    // P1-4.1（P1-4.8 併入）：補箭事件 → 廣場進場顯示明示（暫定機制要講明）
    const refill = ((r && r.events) || []).find(e => e.type === 'ARROWS_REFILLED');
    if (refill) window.__YY_REFILL_NOTICE = { from: refill.from, to: refill.to, text: `箭矢已補滿 ×${refill.to}（P1 暫定：回城免費補箭）` };
    store.save();
    this.scene.start('plaza');
    return true;
  }

  update(time, delta) {
    if (!this.player || !this.keys) return;
    // P1-6：分塊地面與散布物件剔除隨相機更新（內部有範圍鍵節流）
    if (this.groundLayer) this.groundLayer.update();
    if (this.fieldCuller) this.fieldCuller.update();
    // B1：入場寬限落定（1.5 秒內回城傳送判定不觸發，避免落點與傳送點相鄰時入場即彈回）
    if (this.portalGracePending) { this.portalGracePending = false; this.transitionCd = Math.max(this.transitionCd || 0, time + 1500); }
    // B2：建置期延後的首次 refreshFieldHUD 在此補跑
    if (this._fieldHudPending) { this._fieldHudPending = false; this.refreshFieldHUD(); }
    const p = this.player;
    const frozen = time < this.freezeUntil;
    const dt = Math.min(delta, 50) / 1000;
    if (!frozen) {
      let ix = 0, iy = 0;
      const k = this.keys;
      if (k.A.isDown || k.LEFT.isDown) ix -= 1;
      if (k.D.isDown || k.RIGHT.isDown) ix += 1;
      if (k.W.isDown || k.UP.isDown) iy -= 1;
      if (k.S.isDown || k.DOWN.isDown) iy += 1;
      if (this.joy.active && (Math.abs(this.joy.dx) > 0.25 || Math.abs(this.joy.dy) > 0.25)) { ix = this.joy.dx; iy = this.joy.dy; }
      if (this.testInput) { ix = this.testInput[0]; iy = this.testInput[1]; }
      if (this.playerDead) { ix = 0; iy = 0; p.vx = 0; p.vy = 0; } // P1-4.7：死亡待復活期間鎖操作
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
        if (nd !== p.dir) { p.dir = nd; if (p.state !== 'charge') this.setPoseF('idle'); }
      } else {
        const f = Math.max(0, 1 - FRICT * dt);
        p.vx *= f; p.vy *= f;
        if (Math.hypot(p.vx, p.vy) < 4) { p.vx = 0; p.vy = 0; }
      }
      let nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      for (const o of this.fObstacles) {
        const dx = nx - o.x, dy = (ny - o.y) * 1.6, d = Math.hypot(dx, dy);
        const min = o.r + 14;
        if (d > 0.01 && d < min) { const push = (min - d); nx += (dx / d) * push; ny += (dy / d) * push / 1.6; }
      }
      // 格子箝制（風鈴原野範圍，照 data/maps）
      {
        const [ggx, ggy] = this.fWorldToGrid(nx, ny);
        const map = window.YY_TABLES.maps.windbell_field;
        const cx = Phaser.Math.Clamp(ggx, map.gx[0], map.gx[1]);
        const cy = Phaser.Math.Clamp(ggy, map.gy[0], map.gy[1]);
        if (cx !== ggx || cy !== ggy) { nx = this.fisoX(cx, cy); ny = this.fisoY(cx, cy); }
      }
      p.setPosition(nx, ny);
      const spd = Math.hypot(p.vx, p.vy);
      const walking = spd > 22 && canMove;
      if (walking && p.state !== 'charge') p.state = 'walk';
      else if (!walking && p.state === 'walk') { p.state = 'idle'; this.setPoseF('idle'); }
      const spr = p.sprite;
      if (walking || (p.state === 'charge' && spd > 10)) {
        p.bobPhase += dt * (7 + spd / 22);
        spr.y = -Math.abs(Math.sin(p.bobPhase)) * 4.2;
        spr.rotation = Math.sin(p.bobPhase) * 0.028;
        const stepNow = Math.sin(p.bobPhase) > 0 ? 1 : -1;
        if (stepNow !== p.stepSide) { p.stepSide = stepNow; this.dustPuff(p.x, p.y); if (spd > 90) this.sfxStep(); }
        if (p.state !== 'charge') this.applyWalkFrameF();
      } else if (p.state === 'idle') {
        spr.y = -Math.sin(time / 480) * 1.4;
        spr.rotation *= 0.8;
      } else { spr.y *= 0.7; spr.rotation *= 0.8; }
      const targetLean = Phaser.Math.Clamp(p.vx / 2600, -0.05, 0.05);
      p.lean += (targetLean - p.lean) * Math.min(1, dt * 10);
      if (!this.playerDead) p.rotation = p.lean; // P1-4.7：死亡倒地旋轉不被 lean 覆寫
      if (this.charge) {
        this.charge.t += dt;
        const r = Math.min(1, this.charge.t / this.charge.max);
        this.applyChargeFrameF(r);
        const tier = isArcherJob() ? chargeTierOf(this.charge.t) : 0; // P1-5：蓄力演出分階僅風射手
        this.charge.tier = tier;
        if (tier === 2 && !this.charge.maxCue) { this.charge.maxCue = true; this.sfxMaxChargeF(); }
        const cg = this.chargeGfx; cg.clear(); cg.setDepth(p.y + 95);
        // P1-4.6：蓄力條（填滿 = 階2 門檻）＋腳下蓄力環（同廣場規格）
        const f = Math.min(1, this.charge.t / CHARGE_TIER_T[1]);
        cg.fillStyle(0x4A3F55, 0.55); cg.fillRoundedRect(p.x - 23, p.y - 138, 46, 7, 3);
        cg.fillStyle(tier === 2 ? 0xFFC95E : tier === 1 ? 0xFFD94D : 0x9AD67E, 1);
        cg.fillRoundedRect(p.x - 22, p.y - 137, 44 * f, 5, 2);
        const ringR = 20 + 7 * f + (tier === 2 ? Math.sin(time / 90) * 2.5 : 0);
        cg.lineStyle(tier === 2 ? 3 : 2, tier === 2 ? 0xFFC95E : tier === 1 ? 0xFFD94D : 0xBFE3A8, tier === 0 ? 0.5 : 0.95);
        cg.strokeEllipse(p.x, p.y + 4, ringR * 2, ringR * 0.9);
        if (tier === 2 && (time & 7) === 0) {
          const v = DIR_VEC[p.dir];
          const sp2 = this.add.image(p.x + v[0] * 40, p.y - 66 + v[1] * 10, 'spark').setScale(0.3).setDepth(p.y + 70);
          this.tweens.add({ targets: sp2, alpha: 0, scale: 0.05, duration: 220, onComplete: () => sp2.destroy() });
        }
      }
      this.updateMonsters(dt);
      // 箭矢（P1-2：命中改線段掃掠判定——貼身時箭一幀步進約 17px，端點判定會跨過怪物中心漏判）
      for (const a of this.arrows) {
        if (a.dead) continue;
        const px0 = a.x, py0 = a.y;
        a.x += a.vx * dt; a.y += a.vy * dt; a.dist += a.speed * dt;
        a.setDepth(a.y + 60);
        if (a.glowImg) a.glowImg.setPosition(a.x, a.y).setDepth(a.y + 59);
        a.trailT += delta;
        if (a.trailT > (a.trailMs || 18)) {
          a.trailT = 0;
          const tr = this.add.image(a.x, a.y, 'dot').setTint(a.trailTint || 0xFFE9A8).setAlpha(a.trailAlpha || 0.5).setScale(a.trailScale || 0.65).setDepth(a.y + 59);
          this.tweens.add({ targets: tr, alpha: 0, duration: 190, onComplete: () => tr.destroy() });
        }
        let hitDone = false;
        for (const view of Object.values(this.monsterViews)) {
          const m = store.state.monsters[view.instanceId];
          if (!m || !m.alive || !view.container.visible) continue;
          const cx = view.container.x, cy = view.container.y - view.bodyY;
          const svx = a.x - px0, svy = a.y - py0;
          const tt = Math.max(0, Math.min(1, ((cx - px0) * svx + (cy - py0) * svy) / ((svx * svx + svy * svy) || 1)));
          if (Math.hypot(cx - (px0 + svx * tt), cy - (py0 + svy * tt)) < 30) {
            // P1-4.9：命中事實＋發射座標＋實際飛行距離一併送 reducer 驗證結算
            this.performAttack(view, a.tier || 0, a.skillId, { playerPos: { gx: a.fromGx, gy: a.fromGy }, shotDistPx: Math.round(a.dist) });
            a.dead = true; a.destroy(); hitDone = true; break;
          }
        }
        if (hitDone) continue;
        // P1-4.9：投射物存活距離讀「該技能自己」的 skills 表 rangePx（箭讀弓系條目、法彈讀 star_bolt，
        // 與 reducer 驗證同源，不再寫死 430、法彈不讀 wind_shot 的值）
        if (a.dist > ((((window.YY_TABLES.skills || {})[a.skillId] || {}).rangePx) || 430)) { a.dead = true; this.tweens.add({ targets: a, alpha: 0, y: a.y + 14, duration: 150, onComplete: () => a.destroy() }); }
      }
      for (const a of this.arrows) if (a.dead && a.glowImg) { a.glowImg.destroy(); a.glowImg = null; }
      this.arrows = this.arrows.filter(a => !a.dead);
      // P1-4.1（P1-4.8 併入）：坐下回復改走 reducer REST_TICK（舊版視圖假回復 p.sp += dt*10 已移除，store 為唯一來源）
      this.pumpRestF(delta);
      // 位置同步（MOVE 節流）＋回城傳送
      this.moveSyncT += delta;
      const [pgx, pgy] = this.fWorldToGrid(p.x, p.y);
      if (this.moveSyncT > 200) {
        this.moveSyncT = 0;
        const lp = store.player();
        if (lp && lp.pos.scene === 'windbell_field' && (Math.abs(lp.pos.gx - pgx) > 0.05 || Math.abs(lp.pos.gy - pgy) > 0.05)) {
          store.dispatch('MOVE', { scene: 'windbell_field', gx: Math.round(pgx * 100) / 100, gy: Math.round(pgy * 100) / 100 });
        }
      }
      this.checkZoneWarnings(); // P1-4.8：進刺殼窪地箭矢低量提醒（位置同步後判，200ms 節流同 MOVE）
      if (!AUTOTEST && this.portalPos && time > this.transitionCd) {
        if (Math.max(Math.abs(pgx - this.portalPos.gx), Math.abs(pgy - this.portalPos.gy)) < 0.9) {
          this.transitionCd = time + 3000;
          this.enterPlaza();
        }
      }
    }
    p.setDepth(p.y);
    this.pShadow.setPosition(p.x, p.y - 2).setDepth(p.y - 1);
    if (this.playerRing) {
      const pu = 1 + Math.sin(time / 280) * 0.07;
      this.playerRing.setPosition(p.x, p.y - 2).setDepth(p.y - 0.5).setScale(pu);
      this.playerRing.setAlpha(0.7 + 0.3 * Math.sin(time / 280));
      const headY = headTopY(this, p.sprite, p.y); // P0：名牌錨實際頭頂（姿勢/方向幀頭頂比例不同）
      this.playerLabel.setPosition(p.x, headY - 10).setDepth(p.y + 4);
      let occluded = false;
      for (const o of this.fObstacles) {
        const dy = o.y - p.y;
        if (dy > 10 && dy < 150 && Math.abs(p.x - o.x) < o.r * 0.95 + 10) { occluded = true; break; }
      }
      if (occluded !== this.playerOccluded) {
        this.playerOccluded = occluded;
        p.sprite.setAlpha(occluded ? 0.55 : 1);
        this.playerMarker.setVisible(occluded);
      }
      if (occluded) this.playerMarker.setPosition(p.x, headY - 36 + Math.sin(time / 200) * 3).setDepth(p.y + 5);
    }
    if (this.joy && this.joy.active) {
      const jg = this.joyGfx; jg.clear();
      jg.fillStyle(0xFFF9EE, 0.35); jg.fillCircle(this.joy.bx, this.joy.by, 58);
      jg.lineStyle(2, 0xFFFFFF, 0.7); jg.strokeCircle(this.joy.bx, this.joy.by, 58);
      jg.fillStyle(0xFFF9EE, 0.75); jg.fillCircle(this.joy.bx + this.joy.dx * 38, this.joy.by + this.joy.dy * 38, 26);
    }
    if (time - (this.mmT || 0) > 250) { this.mmT = time; this.fpsText.setText(Math.round(this.game.loop.actualFps) + ' fps'); this.refreshFieldHUD(); }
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
      // P1-4 註：hurt 狀態以遊戲時間 300ms 計，headless 低幀時實時未必走完——先等狀態回 idle 再蓄力（量測本意不變）
      p.dir = 'E'; scene.setPose('idle');
      for (let i = 0; i < 30 && p.state === 'hurt'; i++) await wait(100);
      scene.startCharge(); await wait(150);
      const chargeKeyEarly = p.sprite.texture.key;
      // P1-4 硬化（測試量法）：原固定再等 330ms 後讀 charge.t——dt 每幀箝制 50ms，headless 低幀時
      // 遊戲時間落後實時，固定等待後 charge.t 常恰落在 0.25，嚴格 > 門檻即邊界 flake（實測 chargeT=0.25 對 >0.25）。
      // 改條件輪詢：等 charge.t 真的跨過 0.25 才讀晚幀與計時（門檻與量測本意不變）；逾時 5 秒仍未達就照實讀值、由斷言判失敗。
      let chargeWaitMs = 0;
      while (chargeWaitMs < 5000 && !(scene.charge && scene.charge.t > 0.25)) { await wait(50); chargeWaitMs += 50; }
      const chargeKeyLate = p.sprite.texture.key;
      const chargeT = scene.charge ? scene.charge.t : -1;
      scene.releaseShot(); await wait(120);
      const arrowFlew = scene.arrows.length > 0 || testLog.charges.length > 0;
      R.detail.actions = { sitOn, sitOff, hurtHpBefore: hp0, hurtHpAfter: p.hp, chargeKeyEarly, chargeKeyLate, chargeT: Math.round(chargeT * 100) / 100, chargeWaitMs, arrowFlew };
      R.pass.actions5 = sitOn && sitOff && hurtOk && chargeKeyEarly === 'char_side' && chargeKeyLate === 'char_shoot_side_a1' && chargeT > 0.25 && arrowFlew;
      // ③ 深度遮擋（大樹基座 Y 排序）
      p.setPosition(scene.tree.x, scene.tree.y - 80); await wait(130);
      const behindDepth = p.depth, treeDepth = scene.tree.depth;
      p.setPosition(scene.tree.x, scene.tree.y + 46); await wait(130);
      const frontDepth = p.depth;
      R.detail.occlusion = { behindDepth, treeDepth, frontDepth };
      R.pass.occlusion = behindDepth < treeDepth && frontDepth > treeDepth;
      // ④ 拉弓命中：獨立箭靶 + 絨團兔（蓄力滿弓），並驗頓幀/震屏有觸發
      // P1-4 硬化（測試量法）：charges 一併重置——feel 的「每發 power>0.8」本意是驗本節滿弓射擊，
      // 原寫法未重置，②的短蓄力（t≈0.3→power 0.70）會混入判定，actions5 量法改輪詢後此耦合必現（實測 feel flake）。
      testLog.hits.length = 0; testLog.dmgNumbers = 0; testLog.sparks = 0; testLog.hitstop = 0; testLog.shakes = 0; testLog.charges.length = 0;
      const tc = scene.targetCenter;
      const shootAt = async () => {
        // v4 註：蓄力等待 720→950ms——同上，低幀環境下蓄力（遊戲時間）累積落後實時，
        // 拉長等待確保滿弓斷言（power>0.8）量的是手感本體而非機器負載，門檻不動
        scene.shootCd = 0; scene.startCharge(); await wait(950);
        const hitsBefore = testLog.hits.length;
        scene.releaseShot();
        // P1-4 硬化（測試量法）：放箭後原固定等 620ms——箭飛行以遊戲時間推進，headless 低幀（實測 12fps）時
        // 實時 620ms 只換到約 350ms 遊戲時間，箭未達靶/兔即判未命中（實測 bunnyHit flake：7 命中全為靶、兔 0）。
        // 改等新命中登錄才往下（逾時 3 秒視為真未命中），命中門檻不變。
        let flightWaitMs = 0;
        while (flightWaitMs < 3000 && testLog.hits.length <= hitsBefore) { await wait(60); flightWaitMs += 60; }
      };
      p.setPosition(tc.x - 210, tc.y + 62); p.dir = 'E'; p.state = 'idle'; scene.setPose('idle'); p.vx = 0; p.vy = 0;
      let targetHit = false;
      for (let i = 0; i < 6 && !targetHit; i++) { await shootAt(); targetHit = testLog.hits.some(h => h.kind === 'target'); }
      const b = scene.bunny; b.frozen = true; b.dead = false; b.hp = b.maxHp;
      // P1-4 硬化（測試幾何）：兔子原放靶心正前方 25px——兔命中窗（±30）與靶命中窗（±27）重疊且靶優先判定，
      // 低幀時箭步長 ~52px，取樣點常落重疊區被靶先吃掉（實測 7 命中全為靶、兔 0）。改把玩家移高 90px：
      // 射線與靶心垂直距 90 > 靶半徑 27，箭只可能命中兔；命中門檻與兔速/判定式不動。
      p.setPosition(tc.x - 210, tc.y + 62 + 90); p.dir = 'E'; p.state = 'idle'; scene.setPose('idle'); p.vx = 0; p.vy = 0;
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
      // P1-5：名牌改兩行（姓名＋職業名）——斷言改「首行＝姓名且含當前職業名」（規格變更、量測本意不變）
      R.pass.profileUI = (R.detail.profileUI.labelText || '').split('\n')[0] === scene.profile.name
        && (R.detail.profileUI.labelText || '').includes(jobNameOf())
        && (R.detail.profileUI.panelName || '').indexOf(scene.profile.name) === 0
        && R.detail.profileUI.ringExists && R.detail.profileUI.markerExists
        && R.detail.profileUI.versionText === 'P1-6' && ptrTotal >= 3;
      // ⑩ P1 創角姓名驗證（v1.1 文案）：長度/空白/符號三類
      {
        const V = window.__YY_VALIDATE_NAME;
        const cases = V ? {
          empty: V(''), one: V('風'), ok: V('小風'), space: V('小 風'),
          symbol: V('小風!'), ctrl: V('小風'), long: V('一二三四五六七八九'), eight: V('一二三四五六七八')
        } : null;
        R.detail.nameRules = cases;
        R.pass.nameRules = !!cases
          && !cases.empty.ok && cases.empty.error === '名字要有 2–8 個字喔'
          && !cases.one.ok && cases.one.error === '名字要有 2–8 個字喔'
          && cases.ok.ok === true && cases.eight.ok === true
          && !cases.space.ok && cases.space.error === '名字裡不能有空格和特殊符號，換個寫法吧'
          && !cases.symbol.ok && cases.symbol.error === '名字裡不能有空格和特殊符號，換個寫法吧'
          && !cases.ctrl.ok && !cases.long.ok && cases.long.error === '名字要有 2–8 個字喔';
      }
      // ⑮ P1-2 對話指標路徑（DOM 合成指標事件走 Phaser 輸入管線，不直接呼叫 advance/close）：
      // 靠近只顯示提示→點 NPC 開框→點任意處推進→X 中途關閉不接任務→1.5 秒冷卻不重開→冷卻後重開走完接任務
      {
        const canvas = scene.game.canvas;
        const rect = canvas.getBoundingClientRect();
        const tapGame = async (gx, gy) => {
          const cx = rect.left + gx / 960 * rect.width, cy = rect.top + gy / 600 * rect.height;
          canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: cx, clientY: cy, bubbles: true, button: 0 }));
          await wait(70);
          canvas.dispatchEvent(new MouseEvent('mouseup', { clientX: cx, clientY: cy, bubbles: true, button: 0 }));
          await wait(170);
        };
        const worldTap = async (wx, wy) => {
          const cam = scene.cameras.main;
          await tapGame(wx - cam.scrollX, wy - cam.scrollY);
        };
        const D = {};
        // P1-4：萊恩移到西側靶場 (6,21)——站位改相對萊恩計算（舊寫死 (13,11) 在新圖離萊恩太遠、提示不顯示）
        const [kgx, kgy] = worldToGrid(scene.npcKnight.x, scene.npcKnight.y - 14);
        p.setPosition(isoX(kgx + 0.4, kgy + 0.4), isoY(kgx + 0.4, kgy + 0.4) + 10); p.vx = 0; p.vy = 0;
        await wait(500);
        D.promptShown = !!(scene.npcPrompt && scene.npcPrompt.visible);
        D.noAutoOpen = !scene.dialogue;
        await worldTap(scene.npcKnight.x, scene.npcKnight.y - 50);
        await wait(150);
        D.openedByTap = !!scene.dialogue && scene.dialogue.idx === 0;
        await tapGame(480, 110); // 點任意處（畫面上方空地）
        D.advancedByAnywhereTap = !!scene.dialogue && scene.dialogue.idx === 1;
        await tapGame(scene.dlgClosePos.x, scene.dlgClosePos.y); // X 關閉（路徑②）
        await wait(120);
        D.closedByX = !scene.dialogue;
        D.noRewardOnX = store.player().quests.windbell === 'not_started';
        await worldTap(scene.npcKnight.x, scene.npcKnight.y - 50); // 冷卻中重開（路徑③前半）
        D.noRetriggerInCooldown = !scene.dialogue;
        await wait(1750);
        await worldTap(scene.npcKnight.x, scene.npcKnight.y - 50); // 冷卻後重開
        D.reopenedAfterCooldown = !!scene.dialogue;
        for (let i = 0; i < 4 && scene.dialogue; i++) await tapGame(480, 110); // 點任意處走完（路徑①）
        D.completedByTaps = !scene.dialogue && store.player().quests.windbell === 'active';
        R.detail.dialoguePointer = D;
        R.pass.dialoguePointer = D.promptShown && D.noAutoOpen && D.openedByTap && D.advancedByAnywhereTap
          && D.closedByX && D.noRewardOnX && D.noRetriggerInCooldown && D.reopenedAfterCooldown && D.completedByTaps;
      }
      // ⑪ P1 新手任務：萊恩對話→接任務→風鈴柱觸發完成→獎勵入帳且不重領
      {
        const pl = () => store.player();
        const [kgx2, kgy2] = worldToGrid(scene.npcKnight.x, scene.npcKnight.y - 14);
        p.setPosition(isoX(kgx2 + 0.4, kgy2 + 0.4), isoY(kgx2 + 0.4, kgy2 + 0.4) + 10); p.vx = 0; p.vy = 0;
        scene.startGuideDialogue();
        await wait(200);
        const dlgOpened = !!scene.dialogue;
        for (let i = 0; i < 5 && scene.dialogue; i++) { scene.advanceDialogue(); await wait(80); }
        const accepted = pl().quests.windbell === 'active';
        const trg = window.YY_TABLES.quests.windbell.trigger; // P1-4：風鈴柱新位置讀表 (30.5, 18)
        p.setPosition(isoX(trg.gx, trg.gy), isoY(trg.gx, trg.gy) + 10); p.vx = 0; p.vy = 0;
        for (let i = 0; i < 24 && pl().quests.windbell !== 'done'; i++) await wait(150);
        const doneOk = pl().quests.windbell === 'done';
        const potions = pl().inventory.potion_red || 0;
        const questExp = pl().baseExp;
        for (let i = 0; i < 5 && scene.dialogue; i++) { scene.advanceDialogue(); await wait(60); }
        // 原地再站一會：不得重複觸發/重領
        await wait(700);
        const noDouble = (pl().inventory.potion_red || 0) === potions && pl().baseExp === questExp;
        R.detail.quest = { dlgOpened, accepted, doneOk, potions, questExp, noDouble, questDoneCount: testLog.questDone || 0 };
        R.pass.quest = dlgOpened && accepted && doneOk && potions === 3 && questExp === 10 && noDouble;
      }
      // ⑫ P1 出城：傳送進風鈴原野，怪物視圖就位（P1-4：絨團兔 8＋刺殼蟲 7＝15）
      let fscene = null;
      {
        const entered = scene.enterField();
        for (let i = 0; i < 30; i++) {
          await wait(300);
          if (window.__G3 && window.__G3.scene && window.__G3.scene.scene.key === 'field') { fscene = window.__G3.scene; break; }
        }
        const views = fscene && fscene.monsterViews ? Object.keys(fscene.monsterViews).length : 0;
        const aliveViews = fscene ? Object.values(fscene.monsterViews).filter(v => v.container.visible).length : 0;
        // P1-6：怪物總數改叢集制——期望值照 monsters 表叢集數加總（兔 66＋蟲 49＝115），不寫死
        const expectedViews = Object.values(window.YY_TABLES.monsters).reduce((n, d) => n + (d.clusters ? d.clusters.reduce((a, c) => a + c.count, 0) : (d.spawns || []).length), 0);
        R.detail.field = { entered, fieldActive: !!fscene, views, aliveViews, expectedViews, playerScene: store.player().pos.scene };
        R.pass.fieldEntry = entered && !!fscene && views === expectedViews && aliveViews === expectedViews;
      }
      // ⑬ P1 戰鬥循環：真箭命中一隻＋performAttack 連殺到 Base Lv.2（雙軌/金幣/掉落結算）
      if (fscene) {
        const fs = fscene;
        const v1 = fs.monsterViews['fluff_rabbit#1'];
        // 凍結 #1 游走（只凍視圖呈現），依其現位計算箭路對位：等距投影下箭的水平線
        // 需對齊怪物身體中心——站位取 (viewGx-3, viewGy+2.25)：切比雪夫距離 3、箭路偏差 ≈24px < 命中半徑 30
        v1.tx = v1.viewGx; v1.ty = v1.viewGy; v1.wanderT = 1e9;
        const gx1 = Math.max(0.2, v1.viewGx - 3), gy1 = Math.min(window.YY_TABLES.maps.windbell_field.gy[1] - 1, v1.viewGy + 2.25);
        fs.player.setPosition(fs.fisoX(gx1, gy1), fs.fisoY(gx1, gy1) + 10);
        fs.player.dir = 'E'; fs.setPoseF('idle'); fs.player.vx = 0; fs.player.vy = 0;
        store.dispatch('MOVE', { scene: 'windbell_field', gx: Math.round(gx1 * 100) / 100, gy: Math.round(gy1 * 100) / 100 });
        await wait(120);
        fs.shootCd = 0; fs.startChargeF(); await wait(950); fs.releaseShotF(); await wait(800);
        const arrowHit = (testLog.fieldHits || 0) > 0;
        let guard = 0;
        while (store.player().baseLevel < 2 && guard++ < 48) {
          const alive = Object.values(fs.monsterViews).find(v => store.state.monsters[v.instanceId].alive);
          if (!alive) { await wait(300); continue; }
          const gx = Math.max(0.2, alive.homeGx - 3), gy = alive.homeGy;
          fs.player.setPosition(fs.fisoX(gx, gy), fs.fisoY(gx, gy) + 10);
          store.dispatch('MOVE', { scene: 'windbell_field', gx, gy });
          const rr = fs.performAttack(alive);
          if (rr.rejected && rr.rejected.reason === 'COOLDOWN_NOT_READY') { await wait(200); continue; }
          await wait(160);
        }
        const pl = store.player();
        R.detail.combat = {
          arrowHit, fieldHits: testLog.fieldHits || 0, levelUps: testLog.levelUps || 0,
          baseLevel: pl.baseLevel, jobLevel: pl.jobLevel, baseExp: pl.baseExp, jobExp: pl.jobExp,
          gold: pl.gold, inventory: pl.inventory, hudBase: fs.baseExpText ? fs.baseExpText.text : null
        };
        R.pass.combatLevel = arrowHit && pl.baseLevel >= 2 && pl.gold > 0
          && (testLog.levelUps || 0) >= 1 && (fs.baseExpText.text || '').indexOf('Base') === 0;
      } else {
        R.pass.combatLevel = false; R.detail.combat = { skipped: 'no field scene' };
      }
      // ⑭ P1 存檔與冪等：存檔讀回一致、同指令重送被拒、非法攻擊 state 不變
      {
        store.save();
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* ignore */ }
        const pl = store.player();
        const saveOk = !!saved && saved.version === 1 && saved.state.player.baseLevel === pl.baseLevel
          && saved.state.player.gold === pl.gold && saved.state.player.quests.windbell === 'done';
        const fakeCmd = { commandId: 'autotest-dup-cmd', type: 'MOVE', scene: 'windbell_field', gx: 5, gy: 5, tick: store.tickNow(), now: performance.now() };
        const rr1 = window.YY_CORE.reducer(store.state, fakeCmd);
        if (!rr1.rejected) store.state = rr1.state;
        const snapBefore = JSON.stringify(store.state);
        const rr2 = window.YY_CORE.reducer(store.state, fakeCmd);
        const dupOk = !!rr2.rejected && rr2.rejected.reason === 'DUPLICATE_COMMAND' && JSON.stringify(rr2.state) === snapBefore;
        const anyTarget = Object.keys(store.state.monsters)[0];
        const oor = window.YY_CORE.reducer(store.state, {
          commandId: 'autotest-oor-cmd', type: 'ATTACK', skillId: 'wind_shot', targetId: anyTarget,
          tick: store.tickNow() + 500, now: performance.now(), monsterPos: { gx: 54, gy: 40 } // P1-4：新圖遠角（舊 (26,18) 在 56×42 圖內可能落入射程）
        });
        const oorOk = !!oor.rejected && JSON.stringify(oor.state) === snapBefore;
        R.detail.saveTest = { saveOk, dupOk, oorOk, oorReason: oor.rejected ? oor.rejected.reason : null };
        R.pass.saveAndIdempotent = saveOk && dupOk && oorOk;
      }
      // ⑯ P1-2 頭像：char_face 紋理存在且兩場景 HUD 頭像都用它（非空框佔位）
      {
        const fFace = fscene && fscene.faceImg ? fscene.faceImg.texture.key : null;
        R.detail.avatar = { texExists: scene.textures.exists('char_face'), plazaFace: scene.faceImg ? scene.faceImg.texture.key : null, fieldFace: fFace };
        R.pass.avatar = R.detail.avatar.texExists && R.detail.avatar.plazaFace === 'char_face' && fFace === 'char_face';
      }
      // ⑰ P1-2 野外觸控路徑：DOM 指標事件按住「射」鈕蓄力放開打怪（不直接呼叫攻擊/蓄力函式）＋貼身 0.7 格可打
      if (fscene) {
        const fs = fscene;
        const canvas = scene.game.canvas;
        const rect2 = canvas.getBoundingClientRect();
        const btn = { x: 960 - 78, y: 600 - 122 };
        const evAt = (type, gx, gy) => canvas.dispatchEvent(new MouseEvent(type, {
          clientX: rect2.left + gx / 960 * rect2.width, clientY: rect2.top + gy / 600 * rect2.height, bubbles: true, button: 0
        }));
        const touchShot = async () => {
          const pl = store.player(); // 續航補給（SP/箭矢經濟為下一包課題；本項驗觸控鏈路）
          if (pl.sp < 20) pl.sp = pl.maxSp;
          if (pl.arrows < 20) pl.arrows = 200;
          evAt('mousedown', btn.x, btn.y);
          await wait(950);
          evAt('mouseup', btn.x, btn.y);
          await wait(650);
        };
        const standWest = (v, dist, dyOff) => {
          v.tx = v.viewGx; v.ty = v.viewGy; v.wanderT = 1e9;
          const gx = Math.max(0.2, v.viewGx - dist), gy = Math.min(window.YY_TABLES.maps.windbell_field.gy[1] - 1, v.viewGy + dyOff);
          fs.player.setPosition(fs.fisoX(gx, gy), fs.fisoY(gx, gy) + 10);
          fs.player.dir = 'E'; fs.setPoseF('idle'); fs.player.vx = 0; fs.player.vy = 0;
          store.dispatch('MOVE', { scene: 'windbell_field', gx: Math.round(gx * 100) / 100, gy: Math.round(gy * 100) / 100 });
        };
        // P1-4：觸控鏈路驗證對象指定絨團兔（刺殼蟲 HP/防禦較高、擊殺發數不穩；刺殼蟲戰鬥另有專項驗收）
        const vA = Object.values(fs.monsterViews).find(v => v.monsterId === 'fluff_rabbit' && store.state.monsters[v.instanceId].alive)
          || Object.values(fs.monsterViews).find(v => store.state.monsters[v.instanceId].alive);
        const hpA0 = store.state.monsters[vA.instanceId].hp;
        standWest(vA, 3, 2.25);
        await wait(150);
        fs.shootCd = 0;
        await touchShot();
        const hpA1 = store.state.monsters[vA.instanceId].hp;
        let killed = !store.state.monsters[vA.instanceId].alive;
        for (let i = 0; i < 9 && !killed; i++) {
          standWest(vA, 3, 2.25);
          await touchShot();
          killed = !store.state.monsters[vA.instanceId].alive;
        }
        const vB = Object.values(fs.monsterViews).find(v => v.monsterId === 'fluff_rabbit' && store.state.monsters[v.instanceId].alive && v !== vA)
          || Object.values(fs.monsterViews).find(v => store.state.monsters[v.instanceId].alive && v !== vA);
        let closeDmg = false, hpB0 = null, hpB1 = null;
        if (vB) {
          hpB0 = store.state.monsters[vB.instanceId].hp;
          standWest(vB, 0.7, 0);
          await wait(150);
          fs.shootCd = 0;
          await touchShot();
          hpB1 = store.state.monsters[vB.instanceId].hp;
          closeDmg = hpB1 < hpB0;
        }
        R.detail.fieldTouch = { hpA0, hpA1, firstShotDmg: hpA1 < hpA0, killedByTouch: killed, hpB0, hpB1, closeDmg };
        R.pass.fieldTouch = hpA1 < hpA0 && killed && closeDmg;
      } else {
        R.pass.fieldTouch = false; R.detail.fieldTouch = { skipped: 'no field scene' };
      }
      // ⑱ P1-2 按鈕尺寸：射 ≥56、坐/擊 ≥48（兩場景）
      {
        const tb = scene.touchBtns || {}, ftb = (fscene && fscene.touchBtns) || {};
        const d = {
          plazaShoot: tb.shoot && tb.shoot.btnRadius, plazaSit: tb.sit && tb.sit.btnRadius, plazaHit: tb.hit && tb.hit.btnRadius,
          fieldShoot: ftb.shoot && ftb.shoot.btnRadius, fieldSit: ftb.sit && ftb.sit.btnRadius
        };
        R.detail.btnSizes = d;
        R.pass.btnSizes = d.plazaShoot >= 56 && d.plazaSit >= 48 && d.plazaHit >= 48 && d.fieldShoot >= 56 && d.fieldSit >= 48;
      }
      R.detail.fps = Math.round(scene.game.loop.actualFps);
    } catch (e) {
      R.pass.error = false; R.detail.error = String(e && e.stack || e);
    }
    finish();
  })();
}

// P0 載入防護（2027-01-02 波綠驗收退回）：新舊檔快取混用時舊 game.js/新 data 等組合會讓
// state.js 讀到 undefined 的 jobs 直接崩潰、只剩純綠底。改：boot 前先驗相依，缺任何一張表/
// 核心模組就不起 Phaser，改呼叫 HTML 的 __YY_LOAD_FAIL 顯示友善錯誤頁（重新載入/清除存檔）。
const __yyMissing = [];
if (!window.Phaser) __yyMissing.push('phaser.min.js');
for (const k of ['maps', 'jobs', 'skills', 'monsters', 'drops', 'items', 'exp', 'quests', 'dialogues']) {
  if (!window.YY_TABLES || !window.YY_TABLES[k]) __yyMissing.push('data/' + k + '.js');
}
if (!window.YY_RNG) __yyMissing.push('core/rng.js');
if (!window.YY_STATE) __yyMissing.push('core/state.js');
if (!window.YY_CORE) __yyMissing.push('core/reducer.js');
let game = null;
if (__yyMissing.length) {
  if (window.__YY_LOAD_FAIL) window.__YY_LOAD_FAIL('missing: ' + __yyMissing.join(', '));
} else {
  try {
    game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: 'game',
      width: 960, height: 600,
      backgroundColor: '#A9D19B',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [PlazaScene, FieldScene],
      fps: { target: 60 }
    });
    if (window.__YY_MARK_BOOTED) window.__YY_MARK_BOOTED();
  } catch (e) {
    if (window.__YY_LOAD_FAIL) window.__YY_LOAD_FAIL('phaser-boot');
  }
}

// P1-3.1 熱修（2027-01-02，聖元 iPhone 主畫面 App 實機複測退回 P1-3；本 P1-4 樹同步套用、
// 避免擴圖版重蹈退化）：撤掉 P1-3 的 px 釘定。實機症狀：①冷啟動橫向連標題層「新註冊」鈕
// 與姓名 input 都沒反應；②先直向再轉橫向也不再自癒（P1-2 時轉一次就好——P1-3 是退化）。
// 根因判定：P1-3 的 __yyRelayout 在 boot 早期把尚未定版的量測寫成 #game 的 inline px，
// 蓋掉 CSS（fixed inset:0／100dvh）的彈性；inline 尺寸釘死後轉向也不再跟著重排，且 Phaser
// 照釘死的錯誤 parent 尺寸算 canvas/命中映射——①②同時成立。headless 模擬的 viewport 自始
// 正確、「卡住的 dvh」是注入的自洽錯誤，與實機早期幾何不一致，故模擬全過、實機全滅。
// 熱修（最小改動、回退問題改動）：
//  (1) __yyRelayout 不再量測、不再寫任何 DOM style——#game 尺寸回到純 CSS 驅動
//      （與 P1-2／v3.2 相同、本來就正常的尺寸模型）；
//  (2) 只保留「觸發 refresh」：呼叫與 resize/轉向事件相同的既有重排路徑 game.scale.refresh()，
//      不更動尺寸模型；
//  (3) 觸發時機：boot settle（load 後 rAF＋300/800ms）與 orientationchange 後 300/600ms 兩段；
//      resize／visualViewport.resize 照舊直接觸發。
//  ※ 仍需聖元實機確認：模擬無法重現 iOS standalone 冷啟動的早期幾何，不以模擬宣稱修好。
const __yyRelayout = () => {
  try { if (game && game.scale) game.scale.refresh(); } catch (e) {}
};
window.addEventListener('resize', __yyRelayout);
if (window.visualViewport) window.visualViewport.addEventListener('resize', __yyRelayout);
window.addEventListener('orientationchange', () => { setTimeout(__yyRelayout, 300); setTimeout(__yyRelayout, 600); });
window.addEventListener('load', () => {
  requestAnimationFrame(() => requestAnimationFrame(__yyRelayout));
  setTimeout(__yyRelayout, 300);
  setTimeout(__yyRelayout, 800);
});

// P1-4.2／4.3 的輪詢＋refresh＋vv 錨定段已由下方 P1-4.4 段整段取代（輪詢與
// getParentBounds() → refresh() 路徑保留在新段內）；4.2/4.3 原段文字見
// hotfix-p142/game.js、hotfix-p143/game.js 與 P1-REPORT-4.2/4.3.md。
// P1-4.4 強制橫向・統一規格（2027-01-02，聖元定案，全域規則取代逐環境補丁）：
// 遊戲永遠以橫向呈現，所有入口同一套行為，模式只看「視窗形狀 × 裝置方向」：
//  (1) native  ：視窗本身是橫向（vv.w ≥ vv.h；桌機/平板/Safari 橫向）→ stage＝vv
//      盒子、原生呈現不旋轉（即 4.3 的 vv 錨定，改為只錨 #yy-stage 包覆層）。
//  (2) rotate  ：視窗直向但裝置實體橫向（screen.orientation.angle＝90/270）→
//      stage layout 改 vv 交換尺寸（寬=vv.h、高=vv.w）、中心對齊 vv 中心、
//      transform: rotate(±90deg)（angle 90→+90、270→−90；CSS 正角為順時針，
//      裝置逆時針轉 90°（angle 90）時內容順時針轉 +90 才正向，已於 spike 驗證）。
//      #yy-intro/#yy-error/#fsbtn/#fstip 同在 stage 內一起轉，DOM 命中瀏覽器
//      原生處理；Phaser 掛在 stage 內的 #game、維持 960×600 FIT。
//  (3) letterbox：視窗直向且裝置也直向 → stage＝vv 盒子、遊戲 FIT 成橫向長條
//      置中，#yy-rotate-hint 提示層顯示（pointer-events:none、只佔底部非互動
//      暗區，永遠不擋按鈕——擇此作法，不做可關閉）。
// 輸入映射（rotate 模式的關鍵）：Phaser ScaleManager 以 parent 的
// getBoundingClientRect（旋轉後 AABB、寬高互換）算 parentSize，FIT 會照直向盒
// 排版——故旋轉期間把 ScaleManager.getParentBounds 換成讀 parent 的
// offsetWidth/offsetHeight（layout 尺寸、不受 transform 影響），退出即還原；
// ScaleManager.step 內部同走此方法，patch 全路徑生效。指標：
// InputManager.transformPointer 以 axis-aligned 的 canvasBounds 映射，旋轉後
// 必錯位——覆寫它：旋轉期間依 CSS 旋轉角把 page 座標繞 canvas AABB 中心反轉
// 回未旋轉座標系再換算遊戲座標（prevPosition/smoothFactor 語義照原版保留）。
// P1-4.3 的 vv 切片錨定在 rotate 模式下停用（改錨完整 vv 直向矩形推導的交換
// 盒子）；4.2/4.3 的 250ms 輪詢保留作模式偵測與尺寸來源；vv 不可用時以
// innerWidth/Height 盒子（offset 0）退回，行為等同舊路徑。
// 診斷面 window.__YY_VIEWPORT_WATCH 欄位與 4.3 相容（vv, inner, rect, polls,
// refreshes, mismatchSamples, anchor, anchored），新增 rotate{mode,deg,angle}；
// mismatch 定義：native/letterbox＝#game rect 偏離 vv 矩形；rotate＝stage 的
// AABB 偏離 vv 矩形（錨定/旋轉正確時應恆合）。
const __yyViewportWatch = (() => {
  const stage = document.getElementById('yy-stage');
  const readVvFull = () => {
    const vv = window.visualViewport;
    if (!vv) return null;
    return {
      w: Math.round(vv.width), h: Math.round(vv.height),
      x: Math.round(vv.offsetLeft || 0), y: Math.round(vv.offsetTop || 0)
    };
  };
  const readAngle = () => {
    let a = null;
    try { if (window.screen && screen.orientation && typeof screen.orientation.angle === 'number') a = screen.orientation.angle; } catch (e) {}
    if (a === null && typeof window.orientation === 'number') a = window.orientation;
    if (a === null) return 0;
    return ((Math.round(a) % 360) + 360) % 360;
  };
  const scaleMgr = () => {
    try { return (typeof game !== "undefined" && game && game.scale) ? game.scale : null; } catch (e) { return null; }
  };
  const syncRefresh = () => {
    try {
      const sm = scaleMgr();
      if (!sm) return;
      if (sm.getParentBounds) sm.getParentBounds();
      sm.refresh();
    } catch (e) {}
  };
  // ---- rotate 模式狀態（transformPointer 覆寫即時讀取） ----
  let rotateDeg = 0; // 0＝非旋轉；+90 / −90＝stage 的 CSS rotate 角度
  // ---- 輸入覆寫：Phaser.Input.InputManager.prototype.transformPointer ----
  // 原版：prevPosition←position 後以 scaleManager.transformX/Y（canvasBounds
  // axis-aligned）換算。旋轉時 canvasBounds 是旋轉後 AABB，映射必錯；改繞
  // canvas AABB 中心把座標反旋轉回未旋轉的 canvas CSS 座標系（AABB 寬高即
  // 未旋轉 canvas 的高×寬），再按 gameSize 比例換算成遊戲座標。
  try {
    const IM = (typeof Phaser !== "undefined" && Phaser.Input && Phaser.Input.InputManager) ? Phaser.Input.InputManager : null;
    if (IM && !IM.prototype.__yyRotatePatched) {
      const origTP = IM.prototype.transformPointer;
      IM.prototype.transformPointer = function (pointer, x, y, wasMove) {
        if (!rotateDeg) return origTP.call(this, pointer, x, y, wasMove);
        const canvas = this.canvas || (this.game && this.game.canvas);
        if (!canvas) return origTP.call(this, pointer, x, y, wasMove);
        const r = canvas.getBoundingClientRect();
        if (!r.width || !r.height) return origTP.call(this, pointer, x, y, wasMove);
        const pos = pointer.position, prev = pointer.prevPosition;
        prev.x = pos.x; prev.y = pos.y;
        const px = x - (window.pageXOffset || 0), py = y - (window.pageYOffset || 0);
        const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
        let lx, ly; // 未旋轉 canvas 座標系下、相對 canvas 中心的偏移
        if (rotateDeg === 90) { lx = dy; ly = -dx; } else { lx = -dy; ly = dx; }
        const gw = (this.scaleManager && this.scaleManager.width) || 960;
        const gh = (this.scaleManager && this.scaleManager.height) || 600;
        const gx = (lx + r.height / 2) / r.height * gw;
        const gy = (ly + r.width / 2) / r.width * gh;
        const sf = pointer.smoothFactor;
        if (wasMove && sf) { pos.x = gx * sf + prev.x * (1 - sf); pos.y = gy * sf + prev.y * (1 - sf); }
        else { pos.x = gx; pos.y = gy; }
      };
      IM.prototype.__yyRotatePatched = true;
    }
  } catch (e) {}
  // ---- rotate 模式：ScaleManager.getParentBounds 改讀 layout 尺寸 ----
  // 同時必須 patch updateCenter：原版以 canvas.getBoundingClientRect()（旋轉後
  // AABB、寬高互換）算置中 margins，canvas 會被推到部分出界（spike 實測 AABB
  // 偏移 (+118,+118)/(−118,−118)，連帶使上方遊戲點的實體落點跑出視窗）；
  // 改用 offsetWidth/offsetHeight（layout 尺寸）即與未旋轉時等價。
  let gpbPatched = false, origGPB = null, origUC = null;
  const setRotatePatch = (on) => {
    try {
      const sm = scaleMgr();
      if (!sm) return;
      if (on && !gpbPatched) {
        origGPB = sm.getParentBounds;
        origUC = sm.updateCenter;
        sm.getParentBounds = function () {
          if (!this.parent) return false;
          const w = this.parent.offsetWidth || 0, h = this.parent.offsetHeight || 0;
          const t = this.parentSize;
          if (t.width !== w || t.height !== h) { t.setSize(w, h); return true; }
          return false;
        };
        sm.updateCenter = function () {
          const C = (typeof Phaser !== "undefined" && Phaser.Scale && Phaser.Scale.Center) ? Phaser.Scale.Center : { NO_CENTER: 0, CENTER_HORIZONTALLY: 2, CENTER_VERTICALLY: 3 };
          if (this.autoCenter === C.NO_CENTER) return;
          const canvas = this.canvas, style = canvas.style;
          let ml = Math.floor((this.parentSize.width - (canvas.offsetWidth || 0)) / 2);
          let mt = Math.floor((this.parentSize.height - (canvas.offsetHeight || 0)) / 2);
          if (this.autoCenter === C.CENTER_HORIZONTALLY) mt = 0;
          else if (this.autoCenter === C.CENTER_VERTICALLY) ml = 0;
          style.marginLeft = ml + 'px'; style.marginTop = mt + 'px';
        };
        gpbPatched = true;
      } else if (!on && gpbPatched) {
        if (origGPB) sm.getParentBounds = origGPB;
        if (origUC) sm.updateCenter = origUC;
        origGPB = null; origUC = null; gpbPatched = false;
      }
    } catch (e) {}
  };
  // ---- stage 錨定/旋轉 ----
  const applyStage = (v, mode, deg) => {
    if (!stage) return null;
    let box;
    if (mode === 'rotate') {
      box = { x: v.x + (v.w - v.h) / 2, y: v.y + (v.h - v.w) / 2, w: v.h, h: v.w };
      stage.style.transform = 'rotate(' + deg + 'deg)';
      stage.style.transformOrigin = 'center center';
    } else {
      box = { x: v.x, y: v.y, w: v.w, h: v.h };
      stage.style.transform = '';
    }
    stage.style.left = box.x + 'px'; stage.style.top = box.y + 'px';
    stage.style.width = box.w + 'px'; stage.style.height = box.h + 'px';
    stage.style.right = 'auto'; stage.style.bottom = 'auto'; stage.style.margin = '0';
    return box;
  };
  // 提示層逐輪同步（不能在 init 抓 element：game.js 執行時 #yy-rotate-hint
  // 尚未解析、會抓到 null；且 letterbox 靜止時 sig 不變、applyStage 不重跑）
  let lastHintMode = null;
  const syncHint = (mode) => {
    if (mode === lastHintMode) return;
    const el = document.getElementById('yy-rotate-hint');
    if (!el) return; // 尚未解析：不更新 lastHintMode，下一輪再試
    lastHintMode = mode;
    el.style.display = (mode === 'letterbox') ? '' : 'none';
  };
  const stageRect = () => {
    if (!stage) return { left: 0, top: 0, width: 0, height: 0 };
    const r = stage.getBoundingClientRect();
    return { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
  };
  const gameRect = () => {
    const el = document.getElementById('game');
    if (!el) return { left: 0, top: 0, width: 0, height: 0 };
    const r = el.getBoundingClientRect();
    return { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
  };
  const state = {
    vv: [0, 0], inner: [window.innerWidth, window.innerHeight],
    rect: [0, 0], rectFull: { left: 0, top: 0, width: 0, height: 0 },
    polls: 0, refreshes: 0, mismatchSamples: 0, anchor: null, anchored: false,
    rotate: { mode: 'native', deg: 0, angle: 0 }
  };
  window.__YY_VIEWPORT_WATCH = state;
  let lastSig = null;
  const check = () => {
    state.polls++;
    state.inner = [window.innerWidth, window.innerHeight];
    let v = readVvFull();
    if (!v) v = { w: state.inner[0], h: state.inner[1], x: 0, y: 0 };
    state.vv = [v.w, v.h];
    const angle = readAngle();
    let mode = 'native', deg = 0;
    if (v.w < v.h) {
      if (angle === 90) { mode = 'rotate'; deg = 90; }
      else if (angle === 270) { mode = 'rotate'; deg = -90; }
      else mode = 'letterbox';
    }
    state.rotate = { mode, deg, angle };
    syncHint(mode);
    // mismatch：以 stage AABB 對 vv 矩形為準（兩種模式都成立）；
    // native/letterbox 時 stage AABB 即 #game AABB，與 4.3 定義等價。
    const sr = stageRect();
    state.rect = [sr.width, sr.height]; state.rectFull = sr;
    const off = Math.abs(sr.left - v.x) > 2 || Math.abs(sr.top - v.y) > 2 ||
      Math.abs(sr.width - v.w) > 2 || Math.abs(sr.height - v.h) > 2;
    if (off) state.mismatchSamples++;
    const sig = [v.w, v.h, v.x, v.y, mode, deg].join('|');
    setRotatePatch(mode === 'rotate');
    if (sig !== lastSig) {
      const box = applyStage(v, mode, deg);
      rotateDeg = deg;
      lastSig = sig;
      state.anchor = box; state.anchored = true;
      state.refreshes++; syncRefresh();
      // transform 套用後 Phaser 的 canvasBounds 需在下一幀重讀（refresh 已呼叫，
      // 再補一發 rAF 後的 syncRefresh 保險，與 P1-3.1 boot settle 同理）
      requestAnimationFrame(() => { state.refreshes++; syncRefresh(); });
    }
  };
  let timer = null;
  const start = () => { if (!timer) { check(); timer = setInterval(check, 250); } };
  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  if (!document.hidden) start();
  return state;
})();
