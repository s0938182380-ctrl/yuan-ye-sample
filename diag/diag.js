/* 《原野新章》P1-4-DIAG 診斷層（僅診斷版，2027-01-02）
 * 目的：iPhone 主畫面（standalone）橫向全面無反應，headless 模擬重現不了 iOS 的早期幾何，
 *       改在真機上取證：即時幾何量測 + refresh 留痕 + 觸控落點記錄。
 * 原則：唯讀觀察——所有監聽皆 passive、不 preventDefault、不改遊戲狀態；面板 pointer-events:none。
 * 例外：只「包」game.scale.refresh 做計數（原函式照常執行、回傳值照傳），不改其行為。
 */
(function () {
  'use strict';
  var T0 = Date.now();
  function ts() { return ((Date.now() - T0) / 1000).toFixed(1) + 's'; }
  function ri(n) { return Math.round(n); }

  /* ---------- DOM：面板 + 切換鈕 ---------- */
  var panel = document.createElement('div');
  panel.id = 'yy-diag';
  panel.textContent = 'YY-DIAG boot…';
  var btn = document.createElement('button');
  btn.id = 'yy-diag-btn';
  btn.textContent = '診';
  btn.title = '切換診斷面板顯示/隱藏';
  function mount() {
    if (!document.body) return;
    if (!panel.parentNode) document.body.appendChild(panel);
    if (!btn.parentNode) document.body.appendChild(btn);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  btn.addEventListener('click', function () {
    panel.style.display = (panel.style.display === 'none') ? '' : 'none';
  });

  /* ---------- refresh 追蹤（既有程式未留痕 → 包 scale.refresh 計數） ---------- */
  var refreshCount = 0, lastRefreshAt = '—', lastEvent = '—', wrapped = false;
  function gameRef() {
    try { return (typeof game !== 'undefined' && game) ? game : null; } catch (e) { return null; }
  }
  function tryWrap() {
    if (wrapped) return;
    var g = gameRef();
    try {
      if (g && g.scale && typeof g.scale.refresh === 'function' && !g.scale.refresh.__yyDiag) {
        var orig = g.scale.refresh;
        var wrappedFn = function () {
          refreshCount++;
          lastRefreshAt = ts();
          return orig.apply(this, arguments);
        };
        wrappedFn.__yyDiag = true;
        g.scale.refresh = wrappedFn;
        wrapped = true;
      }
    } catch (e) { /* 觀察失敗不影響遊戲 */ }
  }
  ['resize', 'orientationchange', 'pageshow', 'focus'].forEach(function (t) {
    window.addEventListener(t, function () { lastEvent = t + '@' + ts(); }, true);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () { lastEvent = 'vv.resize@' + ts(); });
    window.visualViewport.addEventListener('scroll', function () { lastEvent = 'vv.scroll@' + ts(); });
  }

  /* ---------- 觸控記錄（最近 5 筆） ---------- */
  var logs = [];
  var lastTouch = null; // {x, y, at} 去重：同一 tap 的 touchstart+pointerdown 只記一筆
  function canvasEl() { return document.querySelector('#game canvas'); }

  function objName(o, sc) {
    var key = (sc && sc.scene && sc.scene.key) || '';
    var n = '';
    try {
      // 觸控鈕在遊戲裡沒命名（皆為 Arc），用 touchBtns 註冊表反查身分
      var tb = sc && sc.touchBtns;
      if (tb) {
        for (var k in tb) if (tb[k] === o) { n = 'btn-' + k; break; }
      }
      if (!n) {
        if (o.name) n = o.name;
        else if (o.texture && o.texture.key && o.texture.key !== '__DEFAULT') n = o.texture.key;
        else if (o.type) n = o.type;
        else n = 'obj';
      }
    } catch (e) { n = 'obj'; }
    return (key ? key + ':' : '') + n;
  }
  /* 命中判定：不用假 pointer 自算世界座標（scrollFactor=0 的 UI 物件會被相機捲動帶偏）。
   * 改延後 120ms，等 Phaser 自己把 activePointer 更新到這次 tap 的真實位置後，
   * 走官方 sc.input.hitTestPointer —— 與遊戲實際收到的命中判定同一條路。 */
  function hitTestDeferred(cb) {
    setTimeout(function () {
      var name = 'none';
      try {
        var g = gameRef();
        if (g && g.scene) {
          var scenes = g.scene.getScenes(true);
          for (var i = scenes.length - 1; i >= 0; i--) {
            var sc = scenes[i];
            if (!sc || !sc.input || typeof sc.input.hitTestPointer !== 'function' || !sc.input.activePointer) continue;
            var hits = sc.input.hitTestPointer(sc.input.activePointer);
            if (hits && hits.length) { name = objName(hits[0], sc); break; }
          }
        }
      } catch (e) { /* 觀察失敗回 none */ }
      cb(name);
    }, 120);
  }
  function logTouch(kind, cx, cy, target) {
    var nowMs = Date.now();
    if (lastTouch && nowMs - lastTouch.at < 350 &&
        Math.abs(cx - lastTouch.x) <= 4 && Math.abs(cy - lastTouch.y) <= 4) return; // 同一 tap 的另一事件別名
    lastTouch = { x: cx, y: cy, at: nowMs };
    var c = canvasEl();
    if (!c) return;
    var r = c.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var gx = (cx - r.left) / r.width * 960;
    var gy = (cy - r.top) / r.height * 600;
    var entry = { s: ts() + ' ' + kind + ' c(' + ri(cx) + ',' + ri(cy) + ') g(' + ri(gx) + ',' + ri(gy) + ') → ' };
    if (target === c) {
      entry.s += '…';
      logs.push(entry);
      hitTestDeferred(function (name) { entry.s = entry.s.replace(/…$/, name); });
    } else if (target && target.nodeType === 1) {
      entry.s += 'DOM:' + (target.id ? '#' + target.id : target.tagName);
      logs.push(entry);
    } else {
      entry.s += 'DOM:?';
      logs.push(entry);
    }
    if (logs.length > 5) logs.shift();
  }
  window.addEventListener('pointerdown', function (e) {
    logTouch('pd', e.clientX, e.clientY, e.target);
  }, { capture: true, passive: true });
  window.addEventListener('touchstart', function (e) {
    var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
    if (t) logTouch('ts', t.clientX, t.clientY, e.target);
  }, { capture: true, passive: true });

  /* ---------- 幾何時間序列（每 300ms 一筆、留最近 20 筆＝i.e. 最近 6 秒） ----------
   * 目的：轉向後 vv / inner 到底有沒有跟著變、慢多久——單點量測看不出來，要看序列。 */
  var series = [];
  function sample() {
    var vv = window.visualViewport;
    var ori = '?';
    if (typeof window.orientation === 'number') ori = String(window.orientation);
    else if (window.screen && screen.orientation && typeof screen.orientation.angle === 'number') ori = String(screen.orientation.angle);
    series.push({
      t: ts(),
      vv: vv ? (ri(vv.width) + 'x' + ri(vv.height)) : 'n/a',
      inw: window.innerWidth + 'x' + window.innerHeight,
      ori: ori
    });
    if (series.length > 20) series.shift();
  }
  setInterval(sample, 300);
  sample();

  /* ---------- 面板渲染（每 250ms） ---------- */
  function render() {
    tryWrap();
    var vv = window.visualViewport;
    var vvStr = vv ? (ri(vv.width) + 'x' + ri(vv.height) + ' s=' + vv.scale.toFixed(2) +
      ' off=' + ri(vv.offsetLeft || 0) + ',' + ri(vv.offsetTop || 0)) : 'n/a';
    var ori = '?';
    if (typeof window.orientation === 'number') ori = String(window.orientation);
    else if (window.screen && screen.orientation && typeof screen.orientation.angle === 'number') ori = String(screen.orientation.angle);
    var oriType = (window.screen && screen.orientation && screen.orientation.type) ? screen.orientation.type : '';
    var c = canvasEl();
    var rectStr = '—';
    if (c) {
      var r = c.getBoundingClientRect();
      rectStr = ri(r.left) + ',' + ri(r.top) + ' ' + ri(r.width) + 'x' + ri(r.height);
    }
    var lines = [];
    lines.push('YY-DIAG P1-4-DIAG  t=' + ts());
    lines.push('vv : ' + vvStr);
    lines.push('win: ' + window.innerWidth + 'x' + window.innerHeight +
      '  scr: ' + screen.width + 'x' + screen.height);
    lines.push('dpr: ' + (window.devicePixelRatio || 1) + '  ori: ' + ori + (oriType ? ' ' + oriType : ''));
    lines.push('rect: ' + rectStr + '  (canvas)');
    lines.push('rfr: #' + refreshCount + ' last ' + lastRefreshAt + '  evt ' + lastEvent);
    if (logs.length) {
      lines.push('— touches —');
      for (var i = 0; i < logs.length; i++) lines.push(logs[i].s);
    }
    if (series.length) {
      lines.push('— series (newest first) —');
      for (var j = series.length - 1; j >= 0; j--) {
        var s = series[j];
        lines.push(s.t + ' vv ' + s.vv + ' in ' + s.inw + ' o' + s.ori);
      }
    }
    panel.textContent = lines.join('\n');
  }
  setInterval(render, 250);
  render();
})();
