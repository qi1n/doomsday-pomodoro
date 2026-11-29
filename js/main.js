'use strict';
(function (G) {
  const T = {};
  const tm = () => G.S.timer;
  const run = () => G.S.run;

  T.remaining = function () {
    const t = tm();
    if (!t.mode) return 0;
    return t.paused ? t.remain : Math.max(0, (t.endAt - Date.now()) / 1000);
  };

  T.startFocus = function (min, goal) {
    const r = run();
    if (!r || r.phase !== 'camp') return;
    G.S.timer = { mode: 'focus', endAt: Date.now() + min * 60000, total: min * 60, paused: false, remain: min * 60, pausedOnce: false, distractions: 0, subjectId: G.S.meta.lastSubject, goal: goal || '' };
    r.phase = 'focus';
    G.Run.log('开始 ' + min + ' 分钟专注');
    G.SFX.play('click');
    G.UI.render();
  };
  T.pause = function () {
    const t = tm(); if (t.mode !== 'focus' || t.paused) return;
    t.remain = T.remaining(); t.paused = true; t.pausedOnce = true;
  };
  T.resume = function () {
    const t = tm(); if (!t.paused) return;
    t.endAt = Date.now() + t.remain * 1000; t.paused = false;
  };
  T.abandon = function () {
    G.S.timer = { mode: null };
    const r = run();
    if (r && r.phase === 'focus') { r.phase = 'camp'; G.Run.log('放弃了一个番茄钟'); }
    G.UI.render();
  };
  T.finishFocus = function (skipped) {
    const t = tm();
    const info = { minutes: t.total / 60, honorMinutes: skipped ? 0 : t.total / 60, subjectId: t.subjectId, goal: t.goal, distractions: t.distractions, paused: t.pausedOnce };
    G.S.timer = { mode: null };
    G.SFX.play('chime');
    G.SFX.speak('学习结束，加点成功');
    notify('🍅 专注完成！', '回来领取奖励吧。');
    G.Run.focusDone(info);
  };
  T.startBreak = function (min) {
    G.S.timer = { mode: 'break', endAt: Date.now() + min * 60000, total: min * 60, paused: false };
  };
  T.clearBreak = function () { if (tm().mode === 'break') G.S.timer = { mode: null }; };
  T.endBreakNow = function () { T.clearBreak(); G.Run.breakEnded(); };
  T.stop = function () { G.S.timer = { mode: null }; };
  T.skip = function () {
    const t = tm();
    if (t.mode === 'focus') T.finishFocus(true);
    else if (t.mode === 'break') T.endBreakNow();
  };

  function notify(title, body) {
    const s = G.S.meta.settings;
    if (!s.notify || !('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
    try { new Notification(title, { body }); } catch (e) { /* 部分环境不支持 */ }
  }

  function tick() {
    const t = tm();
    if (!t.mode) return;
    G.UI.updateTimer();
    if (t.paused || T.remaining() > 0) return;
    if (t.mode === 'focus') T.finishFocus(false);
    else {
      G.S.timer = { mode: null };
      G.SFX.play('chime');
      notify('☀ 休息结束', '回到书桌前吧。');
      G.Run.breakEnded();
    }
  }

  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    const t = tm();
    if (!G.S.meta.settings.strict || t.mode !== 'focus' || t.paused) return;
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt) {
      const sec = Math.round((Date.now() - hiddenAt) / 1000);
      hiddenAt = 0;
      if (sec > 10) { t.distractions++; G.UI.toast('你离开了 ' + sec + ' 秒，围墙外的丧尸被屏幕光吸引过来了……'); G.S.save(); }
    }
  });

  G.Timer = T;

  // ---------- 启动 ----------
  function boot() {
    G.S.load();
    G.Scene.init(document.getElementById('stage'));
    G.UI.init();
    const r = run();
    if (r) {
      if (r.phase === 'battle') {
        if (r.battleCfg) { G.UI.render(); G.Run.startBattle(r.battleCfg); }
        else r.phase = 'camp';
      }
      if (r.phase === 'focus' && tm().mode !== 'focus') r.phase = 'camp';
    }
    G.UI.render();
    setInterval(tick, 250);
    window.addEventListener('beforeunload', () => G.S.saveNow());
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.G);
