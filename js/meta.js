'use strict';
(function (G) {
  const U = G.U, D = G.D;
  const M = {};
  const m = () => G.S.meta;

  M.rank = function (min) {
    if (min == null) min = m().totalMin;
    let i = 0;
    D.RANKS.forEach((r, k) => { if (min >= r.min) i = k; });
    const cur = D.RANKS[i], next = D.RANKS[i + 1];
    return { i, name: cur.name, desc: cur.desc, next, pct: next ? (min - cur.min) / (next.min - cur.min) : 1, toNext: next ? next.min - min : 0 };
  };

  // 学科等级：升到 lv+1 累计需要 15*lv*(lv+1) 分钟
  M.subjLv = function (min) {
    let lv = 1;
    while (min >= 15 * lv * (lv + 1)) lv++;
    const base = 15 * (lv - 1) * lv, next = 15 * lv * (lv + 1);
    return { lv, into: min - base, span: next - base, pct: (min - base) / (next - base) };
  };
  M.subjTitle = lv => D.SUBJ_TITLES[Math.min(D.SUBJ_TITLES.length - 1, Math.floor((lv - 1) / 2))];
  M.subject = id => m().subjects.find(s => s.id === id);

  // 知识战力：学得越多，主角越强
  M.knowledgePower = function () {
    const subj = m().subjects.reduce((s, x) => s + (M.subjLv(x.min).lv - 1), 0);
    return subj + M.rank().i * 2 + Math.floor(M.stars() / 3);
  };
  // 升到过第 5 盒的卡（永久计入，之后忘了也不收回）
  M.stars = () => m().cards.filter(c => c.star).length;

  // 学科岗位：返回已开张的岗位和档位
  M.post = function (s) {
    const p = D.SUBJ_POSTS[s.post || 0], lv = M.subjLv(s.min).lv;
    return { p, lv: lv >= D.POST_LV ? Math.min(5, lv - D.POST_LV + 1) : 0 };
  };
  M.activePosts = () => m().subjects.map(s => Object.assign({ s }, M.post(s))).filter(x => x.lv > 0);

  // 把岗位产出写进当前远征
  M.applyPostGive = function (give, r) {
    const lines = [];
    if (!give || !r) return lines;
    if (give.sp) { r.sp += give.sp; lines.push('SP +' + give.sp); }
    if (give.food) { r.food += give.food; lines.push('食物 +' + give.food); }
    if (give.ammo) { r.ammo += give.ammo; lines.push('弹药 +' + give.ammo); }
    if (give.scrap) { r.scrap += give.scrap; lines.push('材料 +' + give.scrap); }
    if (give.meds) { r.meds = (r.meds || 0) + give.meds; lines.push('药品 +' + give.meds); }
    if (give.fuel) { r.fuel = (r.fuel || 0) + give.fuel; lines.push('燃料 +' + give.fuel); }
    if (give.heal && G.Run && G.Run.healAll) { G.Run.healAll(give.heal / 100); lines.push('全队回复 ' + give.heal + '%'); }
    return lines;
  };

  // 学习脉搏：供早晨事件判断「昨天学得怎样 / 隔了多久」
  M.studyPulse = function () {
    const ss = m().sessions || [];
    const today = U.dayKey(), yest = U.dayOffset(-1);
    const y = ss.filter(s => U.dayKey(s.t) === yest);
    const yMin = y.reduce((a, s) => a + s.min, 0);
    const yGoals = y.filter(s => s.gd === 2).length;
    let last = 0;
    ss.forEach(s => { if (s.t > last) last = s.t; });
    let gap = 0;
    if (last) {
      const a = new Date(U.dayKey(last) + 'T12:00:00'), b = new Date(today + 'T12:00:00');
      gap = Math.max(0, Math.round((b - a) / 86400000));
    } else gap = 99;
    return { yMin, yGoals, gap, streak: M.streak(), todayMin: M.todayStats().todayMin };
  };

  M.techOn = function (id) {
    const bag = m().shelterTech;
    return !!(bag && bag[id]);
  };
  M.unlockTech = function (id) {
    const t = D.SHELTER_TECH.find(x => x.id === id);
    const r = G.S.run;
    if (!t || !r || M.techOn(id)) return null;
    if ((m().totalMin || 0) < t.min) return null;
    const scrap = (t.cost && t.cost.scrap) || t.scrap || 0;
    if ((r.scrap || 0) < scrap) return null;
    if (!m().shelterTech) m().shelterTech = {};
    r.scrap -= scrap;
    m().shelterTech[id] = 1;
    (t.onInstall || []).forEach(step => {
      if (step.give) Object.keys(step.give).forEach(k => { r[k] = (r[k] || 0) + step.give[k]; });
      if (step.wallFlat && G.Run) r.wallHp = Math.min(G.Run.wallMax(), (r.wallHp || 0) + step.wallFlat);
    });
    if (G.Run && G.Run.log) G.Run.log('🔧 收容所科技：' + t.name);
    G.S.save && G.S.save();
    return t;
  };

  M.heroMood = function (h, r) {
    if (!h || !r) return D.MOOD.content;
    if (h.injured) return D.MOOD.hurt;
    if (r.abducted) return D.MOOD.grief;
    if ((r.guilt || 0) >= 2) return D.MOOD.guilt;
    if (r.food < Math.max(1, r.team.length)) return D.MOOD.hungry;
    if ((r.fuel || 0) <= 0 && ((r.weather && r.weather.cold) || 0) >= 1) return D.MOOD.cold;
    if (r.hope <= 1) return D.MOOD.fear;
    const pulse = M.studyPulse();
    if (pulse.yMin >= 50 || pulse.streak >= 3) return D.MOOD.hopeful;
    if (pulse.gap >= 2 || pulse.yMin < 15) return D.MOOD.tired;
    return D.MOOD.content;
  };

  // 奇遇：隔较久才触发（至少隔 2 天）；荒废→坏事，勤学→好事（同日判定固定，避免反复刷新赌博）
  M.encounterReady = function () {
    const pulse = M.studyPulse();
    const last = m().lastEncounter || '';
    const day = U.dayKey();
    let since = 99;
    if (last) {
      const a = new Date(last + 'T12:00:00'), b = new Date(day + 'T12:00:00');
      since = Math.max(0, Math.round((b - a) / 86400000));
    }
    if (since < 1) return false;
    const roll = (U.hash(day + '|' + last + '|' + pulse.gap + '|' + pulse.yMin) % 100) / 100;
    if (pulse.gap >= 3) return true;
    if (pulse.gap >= 2) return since >= 1 && roll < 0.88;
    if (pulse.gap >= 1 && pulse.yMin < 20) return since >= 2 && roll < 0.55;
    if (pulse.gap <= 1 && pulse.yMin >= 40 && since >= 2) return roll < 0.5;
    if (pulse.streak >= 3 && since >= 2) return roll < 0.38;
    return since >= 3 && roll < 0.22;
  };

  // 文明火种柜
  M.addSpark = function (kind, label, rare) {
    const meta = m();
    if (!meta.sparks) meta.sparks = [];
    const sp = { id: U.uid(), t: Date.now(), kind: kind || 'tape', label: label || U.pick(D.SPARK_LABELS), rare: !!rare };
    meta.sparks.unshift(sp);
    if (meta.sparks.length > 60) meta.sparks.length = 60;
    return sp;
  };

  // 今日广播
  M.todayStats = function () {
    const k = U.dayKey(), ss = m().sessions.filter(s => U.dayKey(s.t) === k);
    const bySubj = {};
    ss.forEach(s => { bySubj[s.subj] = (bySubj[s.subj] || 0) + s.min; });
    return {
      todayMin: ss.reduce((a, s) => a + s.min, 0), bySubj,
      goals: ss.filter(s => s.gd === 2).length, notes: ss.filter(s => s.note).length,
      nohit: ss.filter(s => s.nh).length, reviews: (m().stats.reviewsToday || 0),
    };
  };
  M.ensureDaily = function () {
    const meta = m(), day = U.dayKey();
    if (meta.daily && meta.daily.day === day) return meta.daily;
    const pool = D.DAILY.slice();
    const pick = pool[(Math.abs(U.hash ? U.hash(day) : day.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % pool.length)];
    meta.daily = { day, id: pick.id, done: false, claimed: false };
    meta.stats.reviewsToday = 0;
    return meta.daily;
  };
  M.dailyDef = () => D.DAILY.find(d => d.id === (M.ensureDaily().id)) || D.DAILY[0];
  M.dailyProgress = function () {
    const d = M.ensureDaily(), def = M.dailyDef(), st = M.todayStats();
    const ok = !!(def.check && def.check(st));
    if (ok && !d.done) d.done = true;
    return { d, def, st, ok };
  };
  M.claimDaily = function () {
    const p = M.dailyProgress();
    if (!p.ok || p.d.claimed) return null;
    p.d.claimed = true;
    m().crates = (m().crates || 0) + 1;
    return { crates: 1, def: p.def };
  };

  // 开物资箱
  M.openCrate = function () {
    const meta = m();
    if (!(meta.crates > 0)) return null;
    meta.crates--;
    const rar = U.weighted([{ k: 'c', w: D.CRATES.c.w }, { k: 'r', w: D.CRATES.r.w }, { k: 'e', w: D.CRATES.e.w }]).k;
    const box = D.CRATES[rar];
    const table = {
      c: [{ food: 8 }, { scrap: 6 }, { ammo: 6 }, { sp: 10 }],
      r: [{ food: 14, scrap: 8 }, { ammo: 12, scrap: 6 }, { sp: 18, food: 6 }],
      e: [{ sp: 30, food: 10, scrap: 10, ammo: 10 }],
    };
    const give = U.pick(table[rar]);
    const spark = M.addSpark(rar === 'e' ? 'chip' : rar === 'r' ? 'page' : 'tape', null, rar !== 'c');
    return { rar, box, give, spark };
  };

  // 周：以周一为起点
  M.weekStart = function (t) {
    const d = new Date(t || Date.now()); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return d;
  };
  M.weekKey = t => U.dayKey(M.weekStart(t));
  M.weekStats = function (t) {
    const a = M.weekStart(t).getTime(), b = a + 7 * 86400000;
    const ss = m().sessions.filter(s => s.t >= a && s.t < b);
    const bySubj = {};
    ss.forEach(s => { bySubj[s.subj] = (bySubj[s.subj] || 0) + s.min; });
    return {
      from: a, to: b - 1, min: ss.reduce((x, s) => x + s.min, 0), count: ss.length,
      days: new Set(ss.map(s => U.dayKey(s.t))).size, bySubj,
      goals: ss.filter(s => s.gd === 2).length, nohit: ss.filter(s => s.nh).length,
      notes: ss.filter(s => s.note).sort((x, y) => (y.gd || 0) - (x.gd || 0) || y.min - x.min).slice(0, 4),
    };
  };

  // 纪念册：按累计时长切成若干册
  M.albumVolumes = function () {
    const ss = m().sessions.slice().sort((a, b) => a.t - b.t), out = [];
    let cum = 0, vi = 0, cur = [];
    ss.forEach(s => {
      cur.push(s); cum += s.min;
      while (vi < D.ALBUM_HOURS.length && cum >= D.ALBUM_HOURS[vi] * 60) { out.push({ h: D.ALBUM_HOURS[vi], list: cur }); cur = []; vi++; }
    });
    return { done: out, cur, next: D.ALBUM_HOURS[vi] || null, cum };
  };

  M.byDay = function () {
    const map = {};
    m().sessions.forEach(s => { const k = U.dayKey(s.t); map[k] = (map[k] || 0) + s.min; });
    return map;
  };
  M.streak = function () {
    const map = M.byDay();
    const d = new Date();
    if (!map[U.dayKey(d)]) d.setDate(d.getDate() - 1);
    let n = 0;
    while (map[U.dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  };
  M.today = function () {
    const k = U.dayKey();
    const list = m().sessions.filter(s => U.dayKey(s.t) === k);
    return { count: list.length, min: list.reduce((a, s) => a + s.min, 0) };
  };
  M.heatmap = function (weeks) {
    const map = M.byDay();
    const end = new Date(); end.setHours(0, 0, 0, 0);
    const start = new Date(end); start.setDate(start.getDate() - (weeks * 7 - 1));
    start.setDate(start.getDate() - (start.getDay() + 6) % 7);
    const days = [];
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) { const k = U.dayKey(d); days.push({ k, min: map[k] || 0, dow: (d.getDay() + 6) % 7 }); }
    return days;
  };

  // 今日连击：当天连续完成的番茄钟，放弃、作废、漏掉抽查都会中断
  M.combo = () => { const c = m().combo; return c && c.day === U.dayKey() ? c.n : 0; };
  M.comboBump = () => { const n = M.combo() + 1; m().combo = { day: U.dayKey(), n }; return n; };
  M.comboReset = () => { m().combo = { day: U.dayKey(), n: 0 }; return 0; };
  M.comboBonus = n => n >= 2 ? Math.min(15, 3 * (n - 1)) : 0;

  // 时长推荐：当天第一钟热身；最近常放弃就缩短，连续完成就加长
  const LENS = [15, 25, 30, 45, 50];
  M.recommendLen = function () {
    const cur = m().settings.focus, i = LENS.indexOf(cur);
    if (!M.today().count && cur > 15) return { min: 15, once: true, why: '今天第一钟，先热身 15 分钟，更容易进入状态' };
    const last = m().focusLog.slice(-5), fails = last.filter(x => !x.ok).length;
    if (fails >= 2 && i > 0) return { min: LENS[i - 1], why: '最近 5 次有 ' + fails + ' 次没坚持完，短一点更容易完成' };
    if (last.length === 5 && !fails && last.every(x => x.min >= cur) && i >= 0 && i < LENS.length - 1) return { min: LENS[i + 1], why: '最近 5 次都完成了，可以挑战更长一点' };
    return null;
  };

  M.recordSession = function (s) {
    const meta = m();
    const before = { rank: M.rank().i, kp: M.knowledgePower() };
    const subj = M.subject(s.subjectId) || meta.subjects[0];
    const lvBefore = subj ? M.subjLv(subj.min).lv : 1;
    const rec = { id: U.uid(), t: Date.now(), min: s.minutes, subj: subj ? subj.id : null, goal: s.goal || '', note: s.note || '', q: s.quality || 2, dis: s.distractions || 0, paused: !!s.paused, gd: s.goal ? s.goalDone || 0 : undefined, nh: s.nohit || undefined };
    if (s.minutes > 0) {
      meta.sessions.push(rec);
      meta.totalMin += s.minutes;
      if (subj) subj.min += s.minutes;
      meta.shards += 1;
    }
    const res = { rankUp: null, lvUp: null, ach: [], kpGain: 0, subj, rec };
    const r = M.rank();
    if (r.i > before.rank) {
      res.rankUp = { i: r.i, name: r.name, desc: r.desc };
      const hero = D.HEROES.find(h => h.rank === r.i);
      if (hero) res.rankUp.hero = hero;
    }
    if (subj) {
      const lv = M.subjLv(subj.min).lv;
      if (lv > lvBefore) {
        res.lvUp = { name: subj.name, lv, title: M.subjTitle(lv) };
        const po = M.post(subj);
        if (po.lv) res.lvUp.post = { icon: po.p.icon, name: po.p.name, flavor: po.p.flavor, lv: po.lv, opened: lv === D.POST_LV };
      }
    }
    D.ALBUM_HOURS.forEach(h => {
      if (meta.totalMin >= h * 60 && !meta.albums.includes(h)) { meta.albums.push(h); res.album = h; }
    });
    res.kpGain = M.knowledgePower() - before.kp;
    res.ach = M.checkAch();
    return res;
  };

  M.unlockedHeroes = () => D.HEROES.filter(h => h.rank <= M.rank().i);

  // ---------- 成就 ----------
  M.ACH = [
    { id: 'first', icon: '🍅', name: '第一钟', desc: '完成第一次专注', ok: c => c.sessions >= 1 },
    { id: 'day4', icon: '🔥', name: '燃起来了', desc: '一天完成 4 次专注', ok: c => c.today >= 4 },
    { id: 'day8', icon: '🌋', name: '学习风暴', desc: '一天完成 8 次专注', ok: c => c.today >= 8 },
    { id: 'streak3', icon: '📅', name: '三日不辍', desc: '连续 3 天学习', ok: c => c.streak >= 3 },
    { id: 'streak7', icon: '🗓️', name: '一周坚持', desc: '连续 7 天学习', ok: c => c.streak >= 7 },
    { id: 'streak30', icon: '🏔️', name: '月度传奇', desc: '连续 30 天学习', ok: c => c.streak >= 30 },
    { id: 'note1', icon: '✏️', name: '落笔', desc: '写下第一条学习笔记', ok: c => c.notes >= 1 },
    { id: 'note30', icon: '📚', name: '日志作者', desc: '累计写 30 条学习笔记', ok: c => c.notes >= 30 },
    { id: 'flow10', icon: '🌊', name: '心流常客', desc: '10 次专注评价为「心流」', ok: c => c.flow >= 10 },
    { id: 'cards10', icon: '🃏', name: '卡牌制作人', desc: '制作 10 张知识卡', ok: c => c.cards >= 10 },
    { id: 'review100', icon: '🧠', name: '记忆宫殿', desc: '复习知识卡 100 次', ok: c => c.reviews >= 100 },
    { id: 'master5', icon: '⭐', name: '五星卡', desc: '有一张知识卡升到第 5 盒', ok: c => c.box5 >= 1 },
    { id: 'early', icon: '🌅', name: '早起的鸟', desc: '早上 8 点前完成一次专注', ok: c => c.early },
    { id: 'night', icon: '🌙', name: '夜读', desc: '晚上 11 点后完成一次专注', ok: c => c.night },
    { id: 'h10', icon: '⏳', name: '十小时', desc: '累计专注 10 小时', ok: c => c.min >= 600 },
    { id: 'h50', icon: '⌛', name: '五十小时', desc: '累计专注 50 小时', ok: c => c.min >= 3000 },
    { id: 'lv5', icon: '🎓', name: '学有所成', desc: '任一学科达到 Lv.5', ok: c => c.maxLv >= 5 },
    { id: 'wave', icon: '🧱', name: '守住了', desc: '击退一次尸潮', ok: c => c.waves >= 1 },
    { id: 'boss', icon: '👑', name: '黎明', desc: '击败一个章节 BOSS', ok: c => c.bosses >= 1 },
    { id: 'skill', icon: '⚡', name: '知识就是力量', desc: '释放 20 次知识技能', ok: c => c.skills >= 20 },
    { id: 'dog', icon: '🐕', name: '豆包', desc: '收养一只小狗', ok: c => c.dog },
    { id: 'ch2', icon: '💉', name: '白色医院', desc: '通关第二章', ok: c => c.ch >= 2 },
    { id: 'ch3', icon: '⛴️', name: '晨星号', desc: '通关第三章 · 全部主线完成', ok: c => c.ch >= 3 },
    { id: 'bond', icon: '💬', name: '篝火夜谈', desc: '听完一位队员的全部故事', ok: c => c.bondFull },
    { id: 'ai', icon: '🤖', name: '学习搭子', desc: '用 AI 从笔记生成知识卡', ok: c => c.ai },
  ];

  M.checkAch = function () {
    const meta = m();
    const ss = meta.sessions;
    const c = {
      sessions: ss.length, today: M.today().count, streak: M.streak(),
      notes: ss.filter(s => s.note && s.note.trim()).length,
      flow: ss.filter(s => s.q === 3).length,
      cards: meta.cards.length, reviews: meta.stats.reviews,
      box5: meta.cards.filter(k => k.box >= 5).length,
      early: ss.some(s => new Date(s.t).getHours() < 8),
      night: ss.some(s => new Date(s.t).getHours() >= 23),
      min: meta.totalMin,
      maxLv: Math.max(1, ...meta.subjects.map(s => M.subjLv(s.min).lv)),
      waves: meta.stats.waves, bosses: meta.stats.bosses, skills: meta.stats.skills,
      dog: !!meta.stats.dog,
      ch: Math.max(0, ...Object.keys(meta.chapterClears || {}).filter(k => meta.chapterClears[k] > 0).map(Number)),
      bondFull: Object.values(meta.storyRead || {}).some(n => n >= 3),
      ai: !!meta.stats.aiCards,
    };
    const got = [];
    M.ACH.forEach(a => {
      if (!meta.achievements[a.id] && a.ok(c)) { meta.achievements[a.id] = Date.now(); got.push(a); }
    });
    return got;
  };

  G.Meta = M;
})(window.G);
