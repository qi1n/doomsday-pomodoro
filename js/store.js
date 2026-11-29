'use strict';
(function (G) {
  const U = G.U;
  const KEY = 'doomsday-pomo-v2';

  function defaultMeta() {
    return {
      version: 2,
      created: Date.now(),
      profile: { name: '你', look: { skin: '#f0c8a0', hair: '#3a2a20', hs: 2, cloth: '#3a6a4a', pants: '#3a3a5a', acc: 4, wpn: 'pistol' } },
      settings: { focus: 25, short: 5, long: 15, sound: true, voice: true, notify: false, strict: false, debug: false, speed: 1,
        ritual: true, calm: true, ambient: 'fire', ambVol: 2, presence: 'soft' },
      focusLog: [], combo: { day: '', n: 0 },
      totalMin: 0,
      sessions: [],
      subjects: [
        { id: 's1', name: '英语', color: G.D.SUBJ_COLORS[1], min: 0 },
        { id: 's2', name: '数学', color: G.D.SUBJ_COLORS[2], min: 0 },
        { id: 's3', name: '专业课', color: G.D.SUBJ_COLORS[0], min: 0 },
        { id: 's4', name: '阅读', color: G.D.SUBJ_COLORS[4], min: 0 },
      ],
      lastSubject: 's1',
      cards: [],
      achievements: {},
      shards: 0,
      talents: {},
      chapterClears: {}, bond: {}, storyRead: {},
      runs: [],
      stats: { reviews: 0, reviewsGood: 0, battlesWon: 0, waves: 0, bosses: 0, kills: 0, skills: 0 },
    };
  }

  const S = { meta: defaultMeta(), run: null, timer: { mode: null }, ui: { tab: 'camp', sub: 'shop', quality: 2 } };

  S.load = function () {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      const m = defaultMeta();
      S.meta = Object.assign(m, d.meta || {});
      S.meta.settings = Object.assign(m.settings, (d.meta || {}).settings || {});
      S.meta.stats = Object.assign(defaultMeta().stats, (d.meta || {}).stats || {});
      S.meta.profile = Object.assign(defaultMeta().profile, (d.meta || {}).profile || {});
      const pal = (G.D && G.D.SUBJ_COLORS) || [], seen = new Set();
      S.meta.subjects.forEach(s => {
        if (seen.has(s.color)) s.color = pal.find(c => !seen.has(c)) || s.color;
        seen.add(s.color);
      });
      S.run = d.run || null;
      S.timer = d.timer || { mode: null };
    } catch (e) { console.warn('读取存档失败', e); }
  };

  let pending = null;
  S.save = function () {
    if (pending) return;
    pending = setTimeout(() => { pending = null; S.saveNow(); }, 50);
  };
  S.saveNow = function () {
    try { localStorage.setItem(KEY, JSON.stringify({ meta: S.meta, run: S.run, timer: S.timer })); }
    catch (e) { console.warn('保存失败', e); }
  };

  S.exportJSON = function () {
    const blob = new Blob([JSON.stringify({ meta: S.meta, run: S.run, timer: S.timer, exported: Date.now() }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '末日番茄钟存档-' + U.dayKey() + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  S.importJSON = function (text) {
    const d = JSON.parse(text);
    if (!d.meta || !Array.isArray(d.meta.sessions)) throw new Error('不是有效的存档文件');
    localStorage.setItem(KEY, JSON.stringify({ meta: d.meta, run: d.run || null, timer: { mode: null } }));
    S.load();
  };
  S.resetAll = function () {
    localStorage.removeItem(KEY);
    S.meta = defaultMeta(); S.run = null; S.timer = { mode: null };
    S.saveNow();
  };

  G.S = S;
})(window.G);
