// 地圖表：場景可行走格子範圍（reducer MOVE/ENTER_MAP 驗證用，與客戶端箝制同值）。
(function (root) {
  const MAPS = {
    plaza: { id: 'plaza', name: '新章城・廣場', gx: [0.15, 22.85], gy: [0.15, 16.85], spawn: { gx: 12, gy: 12 } },
    windbell_field: { id: 'windbell_field', name: '風鈴原野', gx: [0.15, 26.85], gy: [0.15, 18.85], spawn: { gx: 3, gy: 10 } }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.maps = MAPS;
  if (typeof module !== 'undefined' && module.exports) module.exports = MAPS;
})(typeof window !== 'undefined' ? window : globalThis);
