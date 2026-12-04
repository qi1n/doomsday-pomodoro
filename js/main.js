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

  // ---------- 在岗抽查 ----------
  // 温和：每 25 分钟抽查 1 次（15 分钟的不查）；严格：每 12 分钟 1 次。
  // 抽查出现在专注的 15%～70% 之间，应答窗口 5 分钟（短专注按 25% 时长），保证在结束前判定完。
  const PRESENCE_GAP = { soft: 25, strict: 12 };
  function makeChecks(min) {
    const gap = PRESENCE_GAP[G.S.meta.settings.presence];
    const n = gap ? Math.floor(min / gap) : 0, out = [];
    for (let i = 0; i < n; i++) {
      const a = 0.15 + 0.55 * i / n, b = 0.15 + 0.55 * (i + 1) / n;
      out.push({ at: Math.round(min * 60 * (a + Math.random() * (b - a))) });
    }
    return out;
  }
  const checkWindow = t => Math.min(5 * 60000, t.total * 1000 * 0.25);
  T.pendingCheck = () => { const t = tm(); return t.mode === 'focus' && (t.checks || []).find(c => c.shownAt && !c.done && !c.missed); };
  T.confirm = function (silent) {
    const c = T.pendingCheck(); if (!c) return;
    c.done = true;
    G.UI.presence();
    if (!silent) { G.SFX.play('pick'); G.UI.toast('✔ 已确认在岗，继续加油'); }
    G.S.save();
  };
  function checkPresence(t) {
    const c = (t.checks || []).find(x => !x.done && !x.missed);
    if (!c) return;
    if (!c.shownAt) {
      if (t.total - T.remaining() < c.at) return;
      c.shownAt = Date.now();
      G.UI.presence();
      G.SFX.play('bell');
      notify('🔔 系统抽查', '点一下「我在」，确认你还在学习。');
      G.S.save();
    } else if (Date.now() - c.shownAt > checkWindow(t)) {
      c.missed = true;
      t.distractions++;
      G.Scene.addPressure(0.7);
      G.UI.presence();
      G.Run.log('系统抽查没有应答');
      G.UI.toast('⚠ 系统抽查没有应答，丧尸被吸引到了围墙边');
      G.S.save();
    }
  }

  function logFocus(ok, min) {
    const m = G.S.meta;
    m.focusLog.push({ t: Date.now(), min, ok });
    if (m.focusLog.length > 40) m.focusLog.splice(0, m.focusLog.length - 40);
  }

  T.startFocus = function (min, goal) {
    const r = run();
    if (!r || r.phase !== 'camp') return;
    G.S.timer = { mode: 'focus', endAt: Date.now() + min * 60000, total: min * 60, paused: false, remain: min * 60, pausedOnce: false, distractions: 0, subjectId: G.S.meta.lastSubject, goal: goal || '',
      checks: makeChecks(min), pausedTotal: 0, awaySec: 0 };
    r.phase = 'focus';
    G.Run.log('开始 ' + min + ' 分钟专注');
    T.ambient(true);
    G.UI.render();
  };
  T.ambient = function (on) {
    const s = G.S.meta.settings;
    const w = G.S.run && G.S.run.weather;
    const kind = (w && w.ambient) || s.ambient;
    if (on && tm().mode === 'focus' && !tm().paused) G.Ambient.play(kind, s.ambVol); else G.Ambient.stop();
  };
  T.pause = function () {
    const t = tm(); if (t.mode !== 'focus' || t.paused) return;
    T.confirm(true);
    t.remain = T.remaining(); t.paused = true; t.pausedOnce = true; t.pausedAt = Date.now(); t.pauseWarned = false;
    T.ambient(false);
  };
  T.resume = function () {
    const t = tm(); if (!t.paused) return;
    t.pausedTotal = (t.pausedTotal || 0) + (Date.now() - t.pausedAt);
    t.endAt = Date.now() + t.remain * 1000; t.paused = false; t.pausedAt = null;
    T.ambient(true);
  };
  T.abandon = function () {
    const t = tm();
    if (t.mode === 'focus') { logFocus(false, t.total / 60); G.Meta.comboReset(); G.S.meta.nohitN = 0; }
    G.S.timer = { mode: null };
    G.Ambient.stop();
    const r = run();
    if (r && r.phase === 'focus') { r.phase = 'camp'; G.Run.log('放弃了一个番茄钟'); }
    G.UI.render();
  };
  // 暂停太久：这一钟作废，营地受罚
  T.voidFocus = function () {
    const t = tm(), r = run();
    logFocus(false, t.total / 60);
    G.Meta.comboReset(); G.S.meta.nohitN = 0;
    G.S.timer = { mode: null };
    G.Ambient.stop();
    if (!r || r.phase !== 'focus') { G.UI.render(); return; }
    r.phase = 'camp';
    const lostWall = Math.min(r.wallHp, Math.round(G.Run.wallMax() * 0.3)), lostFood = Math.min(r.food, 8);
    r.wallHp -= lostWall; r.food -= lostFood;
    G.Run.log('暂停超过 30 分钟，这一钟作废');
    G.Scene.addPressure(1);
    G.UI.render();
    G.UI.notice('营地的灯熄了一整夜', '你暂停了超过 30 分钟，这一钟作废，不计入学习记录，今日连击中断。\n\n没人守夜，丧尸撞坏了围墙（-' + lostWall + '），还叼走了 ' + lostFood + ' 份食物。');
  };
  T.finishFocus = function (skipped) {
    const t = tm();
    const checks = t.checks || [], missed = checks.filter(c => c.missed).length;
    const strictAway = G.S.meta.settings.strict ? (t.awaySec || 0) / 60 : 0;
    const factor = checks.length ? (checks.length - missed) / checks.length : 1;
    const honor = skipped ? 0 : Math.max(0, Math.floor(t.total / 60 * factor - strictAway));
    const info = { minutes: t.total / 60, honorMinutes: honor, subjectId: t.subjectId, goal: t.goal, distractions: t.distractions, paused: t.pausedOnce,
      checks: checks.length, missed, awayMin: Math.round(strictAway) };
    if (!skipped) logFocus(true, t.total / 60);
    info.combo = missed ? G.Meta.comboReset() : G.Meta.comboBump();
    // 无伤：没暂停、没分心、抽查全答、没离开
    info.nohit = !skipped && !t.pausedOnce && !t.distractions && !missed && !strictAway;
    G.S.meta.nohitN = info.nohit ? (G.S.meta.nohitN || 0) + 1 : 0;
    info.nohitN = G.S.meta.nohitN;
    info.chores = G.Run.resolveChores(t.chores || []);
    G.S.timer = { mode: null };
    G.Ambient.stop();
    G.UI.presence();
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
    if (t.mode === 'focus' && t.paused) {
      const p = (t.pausedTotal || 0) + (Date.now() - (t.pausedAt || Date.now()));
      if (p > 30 * 60000) { T.voidFocus(); return; }
      if (p > 10 * 60000 && !t.pauseWarned) {
        t.pauseWarned = true;
        notify('⏸ 已经暂停 10 分钟了', '暂停累计超过 30 分钟，这一钟会作废。');
        G.UI.toast('已经暂停 10 分钟了。暂停累计超过 30 分钟，这一钟会作废');
      }
      return;
    }
    if (t.mode === 'focus') checkPresence(t);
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
  // 离开页面：严格模式下记为分心、从学习记录里扣掉离开的时间；普通模式只在离开很久时让丧尸逼近
  document.addEventListener('visibilitychange', () => {
    const t = tm();
    if (t.mode !== 'focus' || t.paused) { hiddenAt = 0; return; }
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (!hiddenAt) return;
    const sec = Math.round((Date.now() - hiddenAt) / 1000);
    hiddenAt = 0;
    if (G.S.meta.settings.strict) {
      if (sec <= 10) return;
      t.distractions++; t.awaySec = (t.awaySec || 0) + sec;
      G.Scene.addPressure(Math.min(1, 0.2 + sec / 300));
      G.UI.toast('你离开了 ' + G.U.fmt(sec) + '，围墙外的丧尸被屏幕光吸引过来了……（这段时间不计入学习记录）');
      G.S.save();
    } else if (sec > 300) G.Scene.addPressure(Math.min(0.6, sec / 1200));
  });

  G.Timer = T;

  // ---------- 启动 ----------
  function boot() {
    G.S.load();
    if (G.S.migrate) G.S.migrate();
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
