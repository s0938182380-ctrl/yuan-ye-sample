// 地圖表：場景可行走格子範圍（reducer MOVE/ENTER_MAP 驗證用，與客戶端箝制同值）。
// P1-4 擴圖（聖元 2027-01-02 10:22 定案）：新章城 24×18 → 48×36（約 4 倍面積、五分區），
// 風鈴原野 28×20 → 56×42（比主城更大、練功分層：近城絨團兔／深處刺殼蟲）。
//
// 【區域名稱集中管理・命名定版（2027-01-02 聖元核定，拾壹修正版全數通過）】
// 定版名：新章城＝聽鈴廣場／風痕靶場／鑄鐘匠巷／晚風客棧／南門哨站；
// 風鈴原野＝青嵐草坡／迴聲丘／刺殼窪地。程式與圖面文字一律讀本表、不寫死。
// 對照關係（照實）：本包五分區切分（廣場／市集／教堂／靶場／住宅巷）與定版名單非一一對應——
// ・廣場→聽鈴廣場、靶場→風痕靶場：直接對應，已套用。
// ・鑄鐘匠巷：套用於市集區（五區中唯一具工匠／交易機能；派工明言匠巷於五分區有對應區）。
// ・晚風客棧：P1-4.7 實體化——住宅巷內一棟民房改為客棧（招牌＋門前燈籠），
//   以「客棧門前」子區套用定版名（zones.inn；判定矩形在 game.js plazaZoneAt）。
// ・南門哨站：P1-4.7 在南門旁補哨站標牌，以「南門傳送點周邊」子區套用定版名（zones.gate）。
//   → 五個定版名至此在城內皆有實際落點。
// ・教堂、住宅巷：無定版對應名，保留功能暫名。
// 野外三層：近城獵場→青嵐草坡（兔棲草原）、深處獵場→刺殼窪地（刺殼蟲棲地、界碑自洽）；
// ・迴聲丘：本包無獨立丘陵分區（中間地帶併入近城／深處），未套用；入口保留功能名。
(function (root) {
  const MAPS = {
    plaza: {
      id: 'plaza', name: '新章城・聽鈴廣場', gx: [0.15, 47.85], gy: [0.15, 35.85], spawn: { gx: 24, gy: 23 },
      zones: {
        plaza: { id: 'plaza', name: '聽鈴廣場' },
        market: { id: 'market', name: '鑄鐘匠巷' },
        // P1-5：rect＝教堂區範圍（與 game.js plazaZoneAt 判定同值，P1-5 起改由本表供應）；
        // officerSpot＝轉職官・賽門站位「相對錨點」（自 rect 左上角的格子偏移）——
        // 站位只寫本表、game.js 讀表計算（擴圖包重排時只改本表，見 P1-REPORT-5 座標引用清單）
        church: { id: 'church', name: '教堂', rect: { gx: [33, 45], gy: [2, 11] }, officerSpot: { dx: 6.5, dy: 5.5 } },
        range: { id: 'range', name: '風痕靶場' },
        residential: { id: 'residential', name: '住宅巷' },
        inn: { id: 'inn', name: '晚風客棧' },
        gate: { id: 'gate', name: '南門哨站' }
      }
    },
    windbell_field: {
      id: 'windbell_field', name: '風鈴原野', gx: [0.15, 55.85], gy: [0.15, 41.85], spawn: { gx: 3.5, gy: 21 },
      zones: {
        entrance: { id: 'entrance', name: '入口' },
        near: { id: 'near', name: '青嵐草坡' },
        // P1-4.8 併入（源 P1-4.1、照新前提修訂）：分層邊界以深處界碑（gx 29）為準
        // （與 buildFieldGround 深色草地 gx>=28／界碑 29,19.2 同口徑），game.js fieldZone 讀此值；
        // arrowWarnBelow＝進區箭矢低量提醒門檻（P1-4.1 原為 SP 門檻 spWarnBelow，聖元 22:43
        // 裁決普攻不扣 SP 後改箭矢口徑：進刺殼窪地時剩箭 <20 跳提醒、文案帶實際剩量）
        deep: { id: 'deep', name: '刺殼窪地', gxFrom: 29, arrowWarnBelow: 20 }
      }
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.maps = MAPS;
  if (typeof module !== 'undefined' && module.exports) module.exports = MAPS;
})(typeof window !== 'undefined' ? window : globalThis);
