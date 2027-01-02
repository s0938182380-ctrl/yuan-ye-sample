// 地圖表：場景可行走格子範圍（reducer MOVE/ENTER_MAP 驗證用，與客戶端箝制同值）。
// 【P1-6 擴圖包（聖元 2027-01-02 23:47 裁決：逼近 RO 原版比例）】
// 查證基準：普隆德拉 312×392 格、普隆德拉野外 400×400 格（RO Atlas）。
// 本包：新章城 48×36 → 200×260、風鈴原野 56×42 → 320×320。
// 【座標單一出處】自本包起，全遊戲座標只寫本表：地圖範圍/出生點/傳送點/回城落點/
// 分區 rect/NPC 站位/巡邏路徑/路牌/地標/怪物叢集（monsters 表）/散布參數，
// game.js 與 reducer 一律讀表、不寫死座標（quests.js 的 windbell trigger 與本表
// landmarks.windbell 同值、由 reducer 讀 quests 表，兩處異動必須同步）。
//
// 【區域名稱集中管理・命名定版（2027-01-02 聖元核定）】
// 新章城＝聽鈴廣場／風痕靶場／鑄鐘匠巷／晚風客棧／南門哨站＋教堂（功能暫名）；
// 風鈴原野＝青嵐草坡／迴聲丘／刺殼窪地（P1-6 起迴聲丘為獨立中層分區、正式套用）。
// 城內相對關係（P1-6 版式）：聽鈴廣場＝城中心偏南；教堂＝北端；風痕靶場＝西側；
// 鑄鐘匠巷＝東側市集街；住宅巷＋晚風客棧＝東南；南門哨站＝南端城門。
// 野外分層（P1-6 版式）：南端入場，由南向北 青嵐草坡（近）→迴聲丘（中）→刺殼窪地（北・深）。
(function (root) {
  const MAPS = {
    plaza: {
      id: 'plaza', name: '新章城・聽鈴廣場', gx: [0.15, 199.85], gy: [0.15, 259.85],
      spawn: { gx: 100, gy: 180 },              // 聽鈴廣場南緣（噴泉正南）
      portal: { gx: 100, gy: 255.5 },           // 南門出城傳送點
      portalLanding: { gx: 100, gy: 251 },      // 野外回城落點（傳送點北側 4.5 格、穩在觸發外）
      zones: {
        plaza: { id: 'plaza', name: '聽鈴廣場', rect: { gx: [80, 120], gy: [150, 195] } },
        // officerSpot＝轉職官・賽門站位「相對錨點」（自 rect 左上角的格子偏移），game.js 讀表計算
        church: { id: 'church', name: '教堂', rect: { gx: [140, 185], gy: [10, 55] }, officerSpot: { dx: 22.5, dy: 26 } },
        range: { id: 'range', name: '風痕靶場', rect: { gx: [15, 55], gy: [95, 145] } },
        market: { id: 'market', name: '鑄鐘匠巷', rect: { gx: [140, 185], gy: [115, 165] } },
        residential: { id: 'residential', name: '住宅巷', rect: { gx: [125, 175], gy: [195, 240] } },
        inn: { id: 'inn', name: '晚風客棧', rect: { gx: [156, 168], gy: [233, 240] } },   // 客棧門前子區（優先於住宅巷判定）
        gate: { id: 'gate', name: '南門哨站', rect: { gx: [91, 109], gy: [245, 259] } }    // 南門傳送點周邊子區（優先判定）
      },
      // NPC 站位（格子座標）：game.js buildNPCs 讀本表擺人，人物外觀/名字/對話仍在 game.js＋dialogues.js
      npcs: {
        knight: { gx: 24, gy: 128 },          // 見習騎士・萊恩（靶場・箭靶旁）
        sitting_archer: { gx: 29, gy: 131 },  // 休息中的弓手（靶場）
        healer: { gx: 150, gy: 42 },          // 治癒師・莉莉亞（教堂）
        guard: { gx: 143, gy: 58 },           // 衛兵・巴頓（教堂南口）
        merchant: { gx: 158, gy: 140 },       // 商人・柯琳（匠巷攤位群）
        flower: { gx: 146, gy: 224 },         // 賣花女孩・小葵（住宅巷花圃邊）
        traveler: { gx: 112, gy: 166 }        // 旅人・羅安（廣場東緣）
      },
      // 走動 NPC 路徑（起訖同 gy 直線往返；speed 與舊版同節奏按路徑長度比例調整）
      walkers: {
        patrol: { gx0: 58, gy: 171, gx1: 142, speed: 250 },   // 巡邏衛兵・歐文（橫大道東西巡邏）
        villager: { gx0: 132, gy: 218, gx1: 168, speed: 125 } // 村民・梅伊（住宅巷土巷往返）
      },
      // 路牌（大道出口/分區入口）：zone 指 zones 表 id，浮標文字＝「往 」＋該區定版名
      signposts: [
        { gx: 76, gy: 169, zone: 'range' },
        { gx: 124, gy: 169, zone: 'market' },
        { gx: 104, gy: 116, zone: 'church' },
        { gx: 123, gy: 198, zone: 'residential' },
        { gx: 104, gy: 240, zone: 'gate' }
      ],
      landmarks: {
        fountain: { gx: 100, gy: 172 },       // 噴泉（廣場中心地標、圓環地紋中心）
        windbell: { gx: 126, gy: 176, radius: 1.4 } // 風鈴柱（任務觸發點；與 quests.js trigger 同值）
      },
      // 程序散布參數（種子 RNG、同種子可重現；實作在 game.js 地面烘焙/散布層）
      scatter: {
        trees: { count: 56, seed: 20260102 },
        specks: { count: 1500, seed: 12345 }
      }
    },
    windbell_field: {
      id: 'windbell_field', name: '風鈴原野', gx: [0.15, 319.85], gy: [0.15, 319.85],
      spawn: { gx: 160, gy: 302 },            // 南端入場落點（回城傳送點北側）
      portal: { gx: 160, gy: 309 },           // 回城傳送點（南端）
      roadGx: [159, 160],                     // 南北主道（土路）格子範圍
      aiRadius: 20,                           // 怪物 AI 啟用半徑（切比雪夫格；玩家距離外不跑 AI）
      zones: {
        near: { id: 'near', name: '青嵐草坡', gyFrom: 215 },
        mid: { id: 'mid', name: '迴聲丘', gyFrom: 110 },
        // arrowWarnBelow＝進區箭矢低量提醒門檻（P1-4.8：普攻不扣 SP 後改箭矢口徑）
        deep: { id: 'deep', name: '刺殼窪地', gyTo: 110, arrowWarnBelow: 20 }
      },
      scatter: {
        trees: { count: 280, seed: 777001 },
        bushes: { count: 130, seed: 777002 },
        flowers: { count: 70, seed: 777003 },
        specks: { count: 2600, seed: 777 }
      }
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.maps = MAPS;
  if (typeof module !== 'undefined' && module.exports) module.exports = MAPS;
})(typeof window !== 'undefined' ? window : globalThis);
