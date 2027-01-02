// 確定性 RNG（mulberry32 純函數版，沿 G0）：輸入 rngState → { value: 0~1, nextState }。
// reducer 保持純函數：同種子＋同指令序列必然同結果（多人化雙端一致的根基）。
(function (root) {
  function nextRandom(rngState) {
    let a = (rngState + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return { value, nextState: a };
  }
  const api = { nextRandom };
  root.YY_RNG = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
