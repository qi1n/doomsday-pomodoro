'use strict';
(function (G) {
  const U = G.U, D = G.D;
  const R = {};
  const run = () => G.S.run;
  const meta = () => G.S.meta;
  const ui = () => G.UI;

  R.RES = { sp: 'SP', food: '食物', ammo: '子弹', scrap: '材料', meds: '药品', fuel: '燃料', water: '水' };
  R.heroDef = id => D.HEROES.find(h => h.id === id);
  R.hasRelic = k => !!run() && run().relics.includes(k);
  R.talent = () => 0;
  R.perk = key => {
    const r = run(); if (!r) return 0;
    return r.team.reduce((s, h) => { const d = R.heroDef(h.id); return d && d.perk.key === key ? s + d.perk.val : s; }, 0);
  };
  R.capacity = () => 2 + (run().buildings.tent || 0) + R.perk('capacity');
  R.wallMax = () => 22 + 36 * (run().buildings.wall || 0) + R.perk('fortify') + (R.hasTech && R.hasTech('door') ? 10 : 0);
  R.skillPowerBonus = () => R.perk('skillPower') + (R.hasRelic('highlighter') ? 0.5 : 0);
  R.hopeMax = () => 3 + (R.hasRelic('photo') ? 1 : 0);
  R.lootMul = k => k === 'food' ? 1 + R.perk('searchFood') + (R.hasRelic('opener') ? 0.5 : 0)
    : k === 'scrap' ? 1 + R.perk('scrapBonus') + (R.hasRelic('toolbox') ? 0.5 : 0) : 1;

  R.youLook = () => Object.assign({}, meta().profile.look, { wpn: 'pistol' });

  // ---------- 章节 ----------
  R.chapter = () => {
    const id = run() ? run().chapter || 1 : G.S.ui.chapter || 1;
    return D.CHAPTERS.find(c => c.id === id) || D.CHAPTERS[0];
  };
  R.chapterUnlocked = id => id === 1 || (meta().chapterClears[id - 1] || 0) > 0;
  R.storyText = t => {
    const r = run();
    const mates = r ? r.team.filter(h => h.id !== 'you').map(h => R.heroDef(h.id).name) : [];
    return t.replace(/\{队1\}|\{name\}/g, mates[0] || '同伴').replace(/\{队2\}/g, mates[1] || mates[0] || '同伴');
  };
  R.diary = function () {
    const r = run(), ch = R.chapter(), list = ch.diary || D.STORY;
    return list[Math.min(r.pomo, list.length - 1)];
  };

  // ---------- 羁绊与篝火夜谈 ----------
  R.bond = id => meta().bond[id] || 0;
  R.storiesUnlocked = id => D.BOND_STEPS.filter(s => R.bond(id) >= s).length;
  R.storiesRead = id => meta().storyRead[id] || 0;
  R.storyPending = () => {
    const r = run(); if (!r) return [];
    return r.team.filter(h => h.id !== 'you' && D.HERO_STORIES[h.id] && R.storiesRead(h.id) < R.storiesUnlocked(h.id)).map(h => h.id);
  };
  R.readStory = function (id) {
    const n = R.storiesRead(id);
    if (n >= R.storiesUnlocked(id)) return null;
    const st = D.HERO_STORIES[id][n];
    meta().storyRead[id] = n + 1;
    const r = run();
    if (r) {
      r.sp += 10;
      const h = r.team.find(x => x.id === id);
      if (h) gainXp(h, 8);
    }
    R.log('篝火夜谈：' + R.heroDef(id).name + '《' + st.title + '》');
    G.Meta.checkAch().forEach(a => ui().toast('🏆 成就解锁：' + a.name));
    G.S.save && G.S.save();
    return st;
  };
  function addBond(r) {
    const news = [];
    r.team.forEach(h => {
      if (h.id === 'you') return;
      const before = R.storiesUnlocked(h.id);
      meta().bond[h.id] = R.bond(h.id) + 1;
      if (R.storiesUnlocked(h.id) > before) news.push(R.heroDef(h.id).name);
    });
    return news;
  }
  R.heroStats = function (h) {
    const r = run();
    let s;
    if (h.id === 'you') {
      const kp = G.Meta.knowledgePower();
      s = { name: meta().profile.name || '你', title: '系统宿主', role: 'you', ranged: true, look: R.youLook(),
        maxHp: 36 + kp * 2, atk: 6 + Math.floor(kp * 0.5), def: 1 + Math.floor(kp / 8), spd: 10, crit: 0.08 };
    } else {
      const d = R.heroDef(h.id), m = 1 + 0.15 * (h.lv - 1);
      s = { name: d.name, title: d.title, role: d.role, ranged: d.role === 'gunner' || d.role === 'hunter', look: d.look,
        maxHp: Math.round(d.hp * m), atk: Math.round(d.atk * m), def: d.def + Math.floor((h.lv - 1) / 2), spd: d.spd, crit: d.crit };
    }
    if (r) {
      s.atk += r.atkBonus + (R.hasRelic('manual') ? 2 : 0);
      s.def += R.hasRelic('vest') ? 1 : 0;
      s.crit += R.hasRelic('goggles') ? 0.1 : 0;
    }
    return s;
  };
  R.newHero = function (id) {
    const h = { uid: U.uid(), id, lv: 1, xp: 0, hp: 1, injured: false };
    h.hp = R.heroStats(h).maxHp;
    return h;
  };
  R.xpNeed = lv => 10 + lv * 8;

  R.log = function (s) {
    const r = run(); if (!r) return;
    r.log.unshift('[' + U.hhmm(Date.now()) + '] ' + s);
    if (r.log.length > 60) r.log.length = 60;
  };
  R.ensureShape = function () {
    const r = run(); if (!r) return;
    if (r.meds == null) r.meds = 0;
    if (r.fuel == null) r.fuel = 0;
    if (r.guilt == null) r.guilt = 0;
    if (r.water == null) r.water = 0;
    if (!r.buildings) r.buildings = {};
    Object.keys(D.BUILDINGS).forEach(k => { if (r.buildings[k] == null) r.buildings[k] = 0; });
    if (r.sp == null) r.sp = 0;
    if (r.food == null) r.food = 0;
    if (r.ammo == null) r.ammo = 0;
    if (r.scrap == null) r.scrap = 0;
    if (r.hope == null) r.hope = 0;
    if (r.pomo == null) r.pomo = 0;
    if (!r.phase) r.phase = 'camp';
    if (!Array.isArray(r.team)) r.team = [];
    if (!Array.isArray(r.log)) r.log = [];
    if (!Array.isArray(r.relics)) r.relics = [];
    if (!r.stats) r.stats = { kills: 0, battles: 0, waves: 0, focusMin: 0 };
  };

  // 愧疚会留在心里：当晚可能掉希望，也不会立刻消掉
  R.addGuilt = function (n, why) {
    const r = run(); if (!r || !n) return;
    r.guilt = Math.min(8, (r.guilt || 0) + n);
    if (why) R.log('😔 ' + why + '（愧疚 ' + r.guilt + '）');
  };
  R.easeGuilt = function (n) {
    const r = run(); if (!r || !n) return;
    r.guilt = Math.max(0, (r.guilt || 0) - n);
  };
  R.hasTech = id => !!(meta().shelterTech && meta().shelterTech[id]);
  R.fuelNeed = function () {
    const r = run(); if (!r) return 1;
    let cold = (r.weather && r.weather.cold) || 0;
    if (R.hasTech('boards')) cold = Math.max(0, cold - 1);
    let stove = r.buildings.stove || 0;
    if (R.hasTech('hearth')) stove += 1;
    // 夜里总要烧一点；炉子只能减，减不到零除非炉火很旺
    return Math.max(stove >= 3 ? 0 : 1, 2 + cold - stove);
  };
  R.unlockTech = function (id) {
    const def = D.SHELTER_TECH.find(t => t.id === id);
    const r = run();
    if (!def || !r || R.hasTech(id)) return;
    const have = meta().totalMin || 0;
    if (have < def.min) { ui().toast('还要再学 ' + (def.min - have) + ' 分钟'); return; }
    if (!R.canPay(def.cost)) { ui().toast('材料不够，先去搜刮'); return; }
    const sparks = meta().sparks || [];
    if (!sparks.length) { ui().toast('火种柜是空的。先学完一钟，才会有火种。'); return; }
    pay(def.cost);
    meta().sparks = sparks.slice(1);
    if (!meta().shelterTech) meta().shelterTech = {};
    meta().shelterTech[id] = 1;
    R.playFx(def.onInstall);
    R.log('收容所科技：' + def.name + '（用掉 1 枚火种）');
    G.SFX.play('pick');
    G.S.save && G.S.save();
    ui().toast(def.icon + ' ' + def.name + ' 点亮了');
    ui().render();
  };
  // 学习时可以同时安排几件活。人手 = 小队人数，至少 2，最多 4。
  R.choreSlots = function () {
    const r = run();
    const n = r && r.team ? r.team.length : 1;
    return Math.min(4, Math.max(2, n));
  };
  R.playFx = function (fx) {
    const o = { wall: 0, hope: 0, sp: 0, n: 0 };
    (fx || []).forEach(step => {
      const r = run();
      if (step.wall) o.wall += mendWall(step.wall[0], step.wall[1]);
      if (step.heal) R.healAll(step.heal);
      if (step.give) give(step.give);
      if (step.giveLv) {
        o.n = step.giveLv.n * ((r.buildings && r.buildings[step.giveLv.build]) || 1);
        give({ [step.giveLv.key]: o.n });
      }
      if (step.wallFlat) {
        r.wallHp = Math.min(R.wallMax(), (r.wallHp || 0) + step.wallFlat);
        o.wall += step.wallFlat;
      }
      if (step.clearInjury) r.team.forEach(h => { if (h.injured) h.injured = false; });
      if (step.pressure && G.Scene) G.Scene.pressure = Math.max(0, (G.Scene.pressure || 0) + step.pressure);
      if (step.hopeOrSp) {
        if (r.hope < R.hopeMax()) { r.hope++; o.hope = step.hopeOrSp[0]; }
        else { r.sp += step.hopeOrSp[1]; o.sp = step.hopeOrSp[1]; }
      }
    });
    return o;
  };
  R.choreList = function () {
    const list = D.CATALOG.filter(a => a.kind === 'chore').map(a => ({
      id: a.id, icon: a.icon, name: a.name, desc: a.desc, hot: a.hot, cost: a.cost, give: a.give,
      heal: a.heal, wall: a.wall, hope: a.hope, studyMin: a.studyMin,
    }));
    D.SHELTER_TECH.forEach(t => {
      if (!t.craft || !R.hasTech(t.id)) return;
      list.push({ id: 'tech:' + t.id, icon: t.icon, name: t.craft.name, desc: t.craft.text || t.desc, cost: t.craft.cost, give: t.craft.give, heal: t.craft.heal, wall: t.craft.wall, hope: t.craft.hope });
    });
    return list;
  };
  R.toggleChore = function (id) {
    const tm = G.S.timer;
    if (!tm || tm.mode !== 'focus') { ui().toast('这些活要在学习的时候安排'); return; }
    if (!tm.chores) tm.chores = [];
    const i = tm.chores.indexOf(id);
    if (i >= 0) { tm.chores.splice(i, 1); G.S.save && G.S.save(); ui().render(); return; }
    if (tm.chores.length >= R.choreSlots()) { ui().toast('这一钟的人手满了，先取消一件'); return; }
    if (!R.choreList().some(c => c.id === id)) return;
    tm.chores.push(id);
    G.SFX.play('click');
    G.S.save && G.S.save();
    ui().render();
  };
  R.resolveChores = function (ids) {
    const notes = [];
    const items = (ids || []).map(id => R.choreList().find(c => c.id === id)).filter(Boolean);
    items.sort((a, b) => ((a.cost && Object.keys(a.cost).length) ? 1 : 0) - ((b.cost && Object.keys(b.cost).length) ? 1 : 0));
    items.forEach(c => {
      if (c.cost && Object.keys(c.cost).length && !R.canPay(c.cost)) {
        notes.push(c.icon + ' ' + c.name + '没做成：材料不够');
        return;
      }
      if (c.cost) pay(c.cost);
      const r = run();
      const gift = Object.assign({}, c.give || {});
      if (c.id === 'water' && (R.hasTech('filter') || (r.buildings && r.buildings.filter))) {
        gift.water = (gift.water || 0) + 1;
      }
      const bits = [];
      const got = give(gift);
      if (got) bits.push(got);
      if (c.heal) { R.healAll(c.heal); bits.push('全队回复 ' + Math.round(c.heal * 100) + '%'); }
      if (c.wall) {
        const before = r.wallHp;
        r.wallHp = Math.min(R.wallMax(), r.wallHp + c.wall);
        bits.push('围墙 +' + (r.wallHp - before));
      }
      if (c.hope) { r.hope = Math.min(R.hopeMax(), r.hope + c.hope); bits.push('希望 +' + c.hope); }
      if (c.studyMin) {
        meta().totalMin = (meta().totalMin || 0) + c.studyMin;
        bits.push('科技进度 +' + c.studyMin + ' 分钟');
      }
      const detail = bits.length ? '（' + bits.join(' · ') + '）' : '';
      notes.push(c.icon + ' ' + c.name + detail);
      R.log('学习时：' + c.name + detail);
      const qMsg = R.tickQuest({ chore: c.id });
      if (qMsg) notes.push(qMsg);
    });
    return notes;
  };
  R.craft = function (id) {
    const def = D.SHELTER_TECH.find(t => t.id === id);
    const c = def && def.craft;
    const tm = G.S.timer;
    const r = run();
    if (!c || !r) return;
    if (!tm || tm.mode !== 'focus') { ui().toast('做东西要在学习的时候'); return; }
    if (tm.crafted) { ui().toast('这一钟已经做过一件了'); return; }
    if (!R.hasTech(id)) { ui().toast('先把' + def.name + '装上'); return; }
    const cost = c.cost || {};
    if (!R.canPay(cost)) { ui().toast('材料不够'); return; }
    pay(cost);
    const got = give(c.give || {});
    if (c.heal) R.healAll(c.heal);
    if (c.wall) r.wallHp = Math.min(R.wallMax(), r.wallHp + c.wall);
    if (c.hope) r.hope = Math.min(R.hopeMax(), r.hope + c.hope);
    tm.crafted = id;
    R.log('制作：' + c.name + (got ? '（' + got + '）' : ''));
    G.SFX.play('pick');
    G.S.save && G.S.save();
    ui().toast(def.icon + ' 做成了' + c.name);
    ui().render();
  };

  function give(g, mul) {
    const r = run(), out = [];
    Object.keys(g).forEach(k => {
      let v = g[k];
      if (mul) v = Math.round(v * R.lootMul(k));
      if (!v) return;
      if (r[k] == null) r[k] = 0;
      r[k] = Math.max(0, r[k] + v);
      out.push((R.RES[k] || k) + (v > 0 ? ' +' : ' ') + v);
    });
    return out.join(' · ');
  }
  R.costText = c => Object.keys(c).map(k => c[k] + ' ' + R.RES[k]).join(' + ');
  R.canPay = c => Object.keys(c).every(k => run()[k] >= c[k]);
  function pay(c) { Object.keys(c).forEach(k => { run()[k] -= c[k]; }); }

  R.healAll = function (pct) {
    run().team.forEach(h => {
      const mx = R.heroStats(h).maxHp;
      h.hp = Math.min(mx, Math.round(h.hp + mx * pct));
      if (h.hp > 0) h.injured = false;
    });
  };
  R.anyHurt = () => run().team.some(h => h.injured || h.hp < R.heroStats(h).maxHp);

  R.addRelic = function (k) {
    const r = run();
    if (r.relics.includes(k)) return;
    r.relics.push(k);
    if (k === 'photo') r.hope = Math.min(R.hopeMax(), r.hope + 1);
    if (k === 'dog') { meta().stats.dog = true; }
    R.log('获得遗物：' + D.RELICS[k].icon + D.RELICS[k].name);
  };

  // ---------- 开局 ----------
  R.setupPicks = () => U.shuffle(G.Meta.unlockedHeroes()).slice(0, 3).map(h => h.id);

  R.startRun = function (length, starter, chapter, shelter) {
    chapter = chapter && R.chapterUnlocked(chapter) ? chapter : 1;
    const skins = (D.SHELTERS || []).map(s => s.id);
    const skin = skins.indexOf(shelter) >= 0 ? shelter : (skins.indexOf(meta().settings.shelter) >= 0 ? meta().settings.shelter : 'city');
    meta().settings.shelter = skin;
    const r = {
      id: U.uid(), started: Date.now(), length, pomo: 0, phase: 'camp', chapter, shelter: skin,
      sp: 8, food: 8, ammo: 5, scrap: 3, meds: 1,
      fuel: 2, water: 1, guilt: 0,
      hope: 0, team: [], relics: [], buildings: { tent: 0, bed: 0, wall: 0, stove: 0, garden: 0, filter: 0, bench: 0, clinic: 0, tower: 0, radio: 0 },
      wallHp: 0, atkBonus: 0, weaponBuys: 0, log: [], stats: { kills: 0, battles: 0, waves: 0, focusMin: 0 },
      morning: null, encounter: null, abducted: null,
      node: null, map: null, threat: null, reward: null, breakOver: false, seen: [], recruit: null,
      lights: 0, pages: 0, weather: null, quest: null,
    };
    G.S.run = r;
    r.hope = R.hopeMax();
    r.team.push(R.newHero('you'));
    if (starter) r.team.push(R.newHero(starter));
    r.wallHp = R.wallMax();
    r.weather = U.weighted(D.WEATHER.map(w => ({ k: w, w: w.w }))).k;
    if (r.weather.pressure) G.Scene && G.Scene.addPressure && G.Scene.addPressure(r.weather.pressure);
    const ch = R.chapter();
    const sh = (D.SHELTERS || []).find(s => s.id === skin);
    R.log(ch.sub + '「' + ch.name + '」开始：' + length + ' 个番茄钟的远征');
    if (sh) R.log(sh.icon + ' 落脚处：' + sh.name);
    R.log(r.weather.icon + ' 今夜天气：' + r.weather.name + '——' + r.weather.flavor);
    G.Meta.ensureDaily();
    R.rollEncounter();
    if (!(r.encounter && !r.encounter.dismissed)) R.rollMorning(true);
    R.pickQuest();
    G.S.ui.setup = null;
    ui().render();
  };

  // ---------- 全屏奇遇（隔很久；学习好坏决定基调） ----------
  R.rollEncounter = function (force) {
    const r = run(); if (!r) return null;
    const day = U.dayKey();
    if (r.encounter && r.encounter.day === day) return r.encounter;
    if (!force && !G.Meta.encounterReady()) return null;
    const pulse = G.Meta.studyPulse();
    const good = pulse.gap <= 1 && (pulse.yMin >= 25 || pulse.streak >= 3);
    let pool = D.ENCOUNTERS.filter(e => (!e.when || e.when(pulse, r)) && (good ? e.tone === 'good' : e.tone === 'bad'));
    if (!pool.length) pool = D.ENCOUNTERS.filter(e => !e.when || e.when(pulse, r));
    if (!pool.length) return null;
    const pick = U.weighted(pool.map(e => ({ k: e, w: e.w }))).k;
    let result = '';
    try { result = pick.apply(r, pulse) || ''; } catch (err) { console.warn('encounter', err); result = '虚惊一场。'; }
    meta().lastEncounter = day;
    r.encounter = {
      day, id: pick.id, tone: pick.tone, img: pick.img,
      title: pick.title, text: R.storyText(pick.text), result, dismissed: false,
    };
    // 有全屏奇遇时，早晨小卡片不再叠一层
    r.morning = { day, id: 'skip', dismissed: true };
    R.log((pick.tone === 'good' ? '✦' : '☠') + ' 奇遇：' + pick.title + (result ? '——' + result : ''));
    G.S.save && G.S.save();
    return r.encounter;
  };
  R.dismissEncounter = function () {
    const r = run(); if (!r || !r.encounter) return;
    r.encounter.dismissed = true;
    ui().render();
  };

  // ---------- 早晨事件（轻量日常；重大事件交给全屏奇遇） ----------
  R.rollMorning = function (force) {
    const r = run(); if (!r) return null;
    const day = U.dayKey();
    if (!force && r.morning && r.morning.day === day) return r.morning;
    if (r.encounter && r.encounter.day === day && !r.encounter.dismissed) {
      r.morning = { day, id: 'skip', dismissed: true };
      return r.morning;
    }
    const pulse = G.Meta.studyPulse();
    const radio = r.buildings.radio || 0;
    const pool = D.MORNING.filter(e => {
      if (e.when && !e.when(pulse, r)) return false;
      if (radio && e.id === 'rust' && U.chance(0.35 * radio)) return false;
      return true;
    });
    const pick = U.weighted((pool.length ? pool : D.MORNING).map(e => ({ k: e, w: e.w }))).k;
    let result = '';
    try { result = pick.apply(r, pulse) || ''; } catch (err) { console.warn('morning', err); result = '虚惊一场。'; }
    r.morning = { day, id: pick.id, icon: pick.icon, title: pick.title, text: pick.text, result, dismissed: false };
    R.log(pick.icon + ' 早晨：' + pick.title + (result ? '——' + result : ''));
    return r.morning;
  };
  R.dismissMorning = function () {
    const r = run(); if (!r || !r.morning) return;
    r.morning.dismissed = true;
    ui().render();
  };

  R.focusPreview = function () {
    const r = run(), n = r.pomo + 1;
    if (n >= r.length) return '⚠ 完成后：最终决战 · ' + D.ENEMIES[R.chapter().boss].name;
    if (n % 3 === 0) return '⚠ 完成后：尸潮来袭（长休息 ' + meta().settings.long + ' 分钟）';
    return '完成后：休息 ' + meta().settings.short + ' 分钟 + 远征';
  };

  // ---------- 专注结算 ----------
  R.focusDone = function (info) {
    const r = run(); if (!r) return;
    r.focusInfo = info;
    r.phase = 'reflect';
    G.S.ui.quality = info.distractions > 2 || info.missed ? 1 : 2;
    R.log('完成一次 ' + info.minutes + ' 分钟专注');
    ui().render();
  };

  R.GOAL_SP = [0, 3, 7];
  // 开始前给玩家看的奖励预估，以及还能再加的项目
  R.focusEstimate = function (min, hasGoal) {
    const sure = Math.round(min * 0.95) + 3 + R.perk('spBonus') + (R.hasRelic('tomato') ? 6 : 0) + (R.hasRelic('alarm') ? 8 : 0);
    const combo = G.Meta.comboBonus(G.Meta.combo() + 1);
    const more = [[hasGoal ? '完成小目标' : '写一个小目标并完成', R.GOAL_SP[2]], ['写笔记', 4 + (R.hasRelic('notebook') ? 8 : 0)], ['做知识卡', 3], ['心流', 5 + (R.hasRelic('coffee') ? 10 : 0)]];
    return { sure: sure + combo, combo, more };
  };

  R.submitReflect = function (note, quality, cq, ca, goalDone) {
    const r = run(), info = r.focusInfo || { minutes: meta().settings.focus };
    note = (note || '').trim();
    if (cq && ca) G.Cards.add(info.subjectId, cq, ca);
    const honor = G.Meta.recordSession({ minutes: info.honorMinutes != null ? info.honorMinutes : info.minutes, subjectId: info.subjectId, goal: info.goal, goalDone, note, quality, distractions: info.distractions, paused: info.paused, nohit: info.nohit });

    const gains = [];
    const base = Math.round(info.minutes * 0.95);
    gains.push(['专注 ' + info.minutes + ' 分钟', base]);
    if (info.goal && goalDone === 2) gains.push(['🎯 完成小目标', R.GOAL_SP[2]]);
    if (info.goal && goalDone === 1) gains.push(['🎯 完成一部分目标', R.GOAL_SP[1]]);
    if (quality === 2) gains.push(['状态不错', 3]);
    if (quality === 3) gains.push(['进入心流', 6]);
    if (note) gains.push(['写下学习笔记', 4]);
    if (cq && ca) gains.push(['制作知识卡', 3]);
    if (info.aiCards) gains.push(['🤖 整理 AI 知识卡 ×' + info.aiCards, Math.min(10, info.aiCards * 2)]);
    if (R.perk('spBonus')) gains.push(['队员 · 快速学习', R.perk('spBonus')]);
    if (R.hasRelic('tomato')) gains.push(['🍅 番茄发条', 6]);
    if (R.hasRelic('notebook') && note) gains.push(['📓 学霸笔记本', 8]);
    if (R.hasRelic('coffee') && quality === 3) gains.push(['☕ 速溶咖啡', 10]);
    if (R.hasRelic('alarm') && !info.paused) gains.push(['⏰ 老式闹钟', 8]);
    if (G.Meta.comboBonus(info.combo || 0)) gains.push(['🔥 今日 ' + info.combo + ' 连击', G.Meta.comboBonus(info.combo)]);
    // A: 完美守夜
    if (info.nohit) {
      const n = info.nohitN || 1;
      gains.push(['🛡 完美守夜' + (n >= 2 ? ' ×' + n : ''), 6 + Math.min(9, (n - 1) * 3)]);
      r.pages = (r.pages || 0) + 1;
      const spark = G.Meta.addSpark(n >= 3 ? 'chip' : 'page', null, n >= 2);
      gains.push([D.SPARK_KINDS[spark.kind].icon + ' 收回「' + spark.label + '」', 0]);
      if (n >= 2 && U.chance(0.35)) { meta().crates = (meta().crates || 0) + 1; gains.push(['📦 系统空投箱 +1', 0]); }
    }

    const total = gains.reduce((s, g) => s + g[1], 0);
    r.sp += total;
    r.pomo++;
    r.stats.focusMin += info.minutes;
    r.lights = Math.min(12, (r.lights || 0) + 1);
    G.Meta.addSpark('tape', null, false);

    // 营地运转（稀缺：口粮 + 燃料/寒冷 + 愧疚）
    const upkeep = [];
    const w = r.weather || D.WEATHER[0];
    if (w && w.id !== 'clear') upkeep.push(w.icon + ' ' + w.name + '：' + w.flavor);
    const b = r.buildings;
    // 人多嘴杂：至少每人 1，再扣一点「营地底耗」
    let eat = Math.max(1, r.team.length + 1 - R.perk('ration') - (b.filter || 0) - (R.hasTech('cabinet') ? 1 : 0));
    if ((r.water || 0) >= 1) { r.water -= 1; upkeep.push('💧 饮水 -1'); }
    else { eat += 1; upkeep.push('💧 没水，多耗 1 份食物'); }
    if (r.food >= eat) { r.food -= eat; upkeep.push('口粮 -' + eat + ' 食物'); }
    else {
      r.food = 0;
      r.team.forEach(h => { if (!h.injured) h.hp = Math.max(1, Math.round(h.hp - R.heroStats(h).maxHp * 0.18)); });
      upkeep.push('⚠ 口粮不足，全队饿肚子 -18% 生命');
    }
    const need = R.fuelNeed();
    if (need > 0) {
      if ((r.fuel || 0) >= need) {
        r.fuel -= need;
        upkeep.push('🔥 取暖 -' + need + ' 燃料');
      } else {
        const had = r.fuel || 0;
        r.fuel = 0;
        const coldHurt = 0.12 + 0.06 * Math.max(0, ((w && w.cold) || 0) - (b.stove || 0));
        r.team.forEach(h => { if (!h.injured) h.hp = Math.max(1, Math.round(h.hp - R.heroStats(h).maxHp * coldHurt)); });
        upkeep.push('❄ 燃料不够（仅有 ' + had + '/' + need + '），全队受冻 -' + Math.round(coldHurt * 100) + '% 生命');
        if (U.chance(0.4 + 0.15 * ((w && w.cold) || 0))) {
          r.hope = Math.max(0, r.hope - 1);
          upkeep.push('希望 -1（寒夜里有人开始发抖）');
        }
      }
    } else if (b.stove) {
      upkeep.push('🔥 铁皮炉撑住了这一夜');
    }
    if ((r.guilt || 0) > 0) {
      if (U.chance(0.28 + 0.1 * Math.min(4, r.guilt))) {
        r.hope = Math.max(0, r.hope - 1);
        upkeep.push('😔 愧疚发作：希望 -1');
      } else {
        upkeep.push('😔 有人夜里睡不着（愧疚 ' + r.guilt + '）');
      }
      if (U.chance(0.22)) R.easeGuilt(1);
    }
    if (b.garden) { r.food += 1 * b.garden; upkeep.push('菜园 +' + 1 * b.garden + ' 食物'); }
    if (b.bench) { r.ammo += 1 * b.bench; upkeep.push('工作台 +' + 1 * b.bench + ' 弹药'); }
    if (R.hasRelic('belt')) { r.ammo += 3; upkeep.push('弹药带 +3 弹药'); }
    if (b.bed) { R.healAll(0.03 * b.bed); upkeep.push('通铺 全队回复 ' + 3 * b.bed + '%'); }
    if (R.hasTech('bunk')) { R.healAll(0.04); upkeep.push('床架 额外回复 4%'); }
    if (R.hasTech('shelf')) { r.sp += 3; upkeep.push('书架 +3 SP'); }
    if (R.hasTech('tools')) { r.scrap += 1; upkeep.push('工具墙 +1 材料'); }
    if (R.hasTech('door')) {
      const add = Math.max(4, Math.round(R.wallMax() * 0.06));
      r.wallHp = Math.min(R.wallMax(), r.wallHp + add);
      upkeep.push('铁门后的墙又稳了 +' + add);
    }
    if (b.clinic) {
      if ((r.meds || 0) > 0) { r.meds--; R.healAll(0.06 * b.clinic); upkeep.push('医务室耗药 1：全队回复 ' + 6 * b.clinic + '%'); }
      else { R.healAll(0.02 * b.clinic); upkeep.push('医务室无药，只能简单包扎 +' + 2 * b.clinic + '%'); }
    }
    // A: 学科岗位产出（本钟学习的学科）
    const subj = G.Meta.subject(info.subjectId);
    if (subj) {
      const po = G.Meta.post(subj);
      if (po.lv) {
        let give = po.p.give(po.lv);
        const mul = (w && w.postMul) || 1;
        if (mul !== 1) give = Object.fromEntries(Object.keys(give).map(k => [k, Math.max(1, Math.round(give[k] * mul))]));
        const lines = G.Meta.applyPostGive(give, r);
        if (lines.length) upkeep.push(po.p.icon + ' ' + po.p.name + ' Lv.' + po.lv + '：' + lines.join(' · '));
      }
    }
    // 学习不会自动把墙修满——只是有人抽空钉了几颗钉子
    r.wallHp = Math.min(R.wallMax(), r.wallHp + Math.round(R.wallMax() * 0.02));
    const bondNews = addBond(r);
    if (bondNews.length) upkeep.push('💬 和 ' + bondNews.join('、') + ' 更熟了，今晚篝火边有新故事');
    upkeep.push('🔦 营地多亮了一盏灯（本局 ' + r.lights + ' 盏）');

    // C/E: 广播任务与队友委托进度
    G.Meta.dailyProgress();
    const qMsg = R.tickQuest({ min: info.honorMinutes || info.minutes, goal: goalDone === 2, note: !!note, card: !!(cq && ca), focus: 1 });
    if (qMsg) upkeep.push(qMsg);

    const nx = r.pomo < r.length ? R.diary() : null;
    const teaser = nx ? { title: nx.title, line: R.storyText(nx.text).split('\n').find(s => s.trim()) || '' } : null;
    r.reward = { gains, total, honor: { min: info.honorMinutes != null ? info.honorMinutes : info.minutes, full: info.minutes, missed: info.missed, checks: info.checks, awayMin: info.awayMin, subj: honor.subj ? honor.subj.name : '', lvUp: honor.lvUp, rankUp: honor.rankUp, ach: honor.ach, kpGain: honor.kpGain, album: honor.album, nohit: info.nohit, nohitN: info.nohitN }, upkeep, options: rewardOptions(quality), picked: false, teaser };
    r.phase = 'reward';
    r.focusInfo = null;
    G.S.ui.quality = 2; G.S.ui.goalDone = 0;
    R.log('结算：+' + total + ' SP');
    G.SFX.play('coin');
    ui().render();
    if (honor.rankUp || honor.lvUp || (honor.ach && honor.ach.length) || honor.album) ui().celebrate(honor);
  };

  // E: 队友委托
  R.pickQuest = function () {
    const r = run(); if (!r || r.quest) return null;
    const mates = r.team.filter(h => h.id !== 'you').map(h => h.id);
    const last = r.lastQuestId || '';
    let pool = D.COMMISSIONS.filter(c => (!c.hero || mates.includes(c.hero)) && c.id !== last);
    if (!pool.length) pool = D.COMMISSIONS.filter(c => !c.hero || mates.includes(c.hero));
    if (!pool.length) pool = D.COMMISSIONS.filter(c => !c.hero);
    const c = U.pick(pool.length ? pool : D.COMMISSIONS);
    r.quest = { id: c.id, cur: 0, done: false, claimed: false };
    r.lastQuestId = c.id;
    return c;
  };
  R.ensureQuest = function () {
    const r = run(); if (!r) return null;
    if (r.quest && !r.quest.claimed) return R.questDef();
    return R.pickQuest();
  };
  R.questDef = () => {
    const r = run(); if (!r || !r.quest) return null;
    return D.COMMISSIONS.find(c => c.id === r.quest.id) || null;
  };
  R.questProgress = function () {
    const q = run() && run().quest, def = R.questDef();
    if (!q || !def) return '';
    if (def.need === 'min') return Math.min(q.cur, def.n) + '/' + def.n + ' 分钟';
    return Math.min(q.cur, def.n) + '/' + def.n;
  };
  R.tickQuest = function (ev) {
    const r = run(), q = r && r.quest, def = R.questDef();
    if (!q || !def || q.done) return '';
    if (def.need === 'min' && ev.min) q.cur += ev.min;
    if (def.need === 'goal' && ev.goal) q.cur += 1;
    if (def.need === 'note' && ev.note) q.cur += 1;
    if (def.need === 'card' && ev.card) q.cur += 1;
    if (def.need === 'focus' && ev.focus) q.cur += 1;
    if (def.need === 'chore' && ev.chore && (!def.chore || def.chore === ev.chore)) q.cur += 1;
    if (def.need === 'scavenge' && ev.scavenge) q.cur += 1;
    if (def.need === 'fortify' && ev.fortify) q.cur += 1;
    if (def.need === 'wave' && ev.wave) q.cur += 1;
    if (q.cur >= def.n) {
      q.done = true;
      return '📡 委托完成：' + def.title + '（去营地领取）';
    }
    return '';
  };
  R.claimQuest = function () {
    const r = run(), q = r && r.quest, def = R.questDef();
    if (!q || !def || !q.done || q.claimed) return null;
    q.claimed = true;
    const lines = G.Meta.applyPostGive(def.reward, r);
    if (def.reward.bond && def.hero) {
      meta().bond[def.hero] = (meta().bond[def.hero] || 0) + def.reward.bond;
      lines.push('羁绊 +' + def.reward.bond);
    }
    G.Meta.addSpark('lamp', def.title, true);
    r.quest = null;
    R.log('完成委托：' + def.title);
    const next = R.pickQuest();
    return { def, lines, next };
  };

  // 当前该做什么：委托 + 广播 + 营地节奏，给码头任务板用
  R.missionBoard = function () {
    const r = run(); if (!r) return [];
    const items = [];
    const qd = R.questDef(), q = r.quest;
    if (qd && q && !q.claimed) {
      items.push({
        kind: 'quest', icon: qd.icon, title: qd.title, line: qd.text,
        how: qd.how || '', progress: R.questProgress(), done: !!q.done, pri: q.done ? 0 : 1,
      });
    }
    const daily = G.Meta.dailyProgress();
    if (daily && daily.def && !daily.d.claimed) {
      items.push({
        kind: 'daily', icon: daily.def.icon, title: daily.def.title || '今日广播', line: daily.def.text,
        how: daily.def.how || '', progress: daily.def.progress ? daily.def.progress(daily.st) : '',
        done: !!daily.ok, pri: daily.ok ? 0 : 2,
      });
    }
    R.dayGoals().slice(0, 2).forEach(g => {
      items.push({
        kind: 'goal', icon: g.icon, title: g.title || g.text, line: g.detail || g.text,
        how: g.how || '', progress: '', done: false, pri: 3 + (g.pri || 0),
      });
    });
    items.sort((a, b) => a.pri - b.pri);
    return items.slice(0, 2);
  };

  function rewardOptions(quality) {
    const r = run();
    const n = 3;
    const coin = R.hasRelic('coin');
    const used = new Set(), out = [];
    const relicPool = Object.keys(D.RELICS).filter(k => !D.RELICS[k].noPool && !r.relics.includes(k));
    const heroes = r.team.filter(h => h.id !== 'you' && h.lv < 6);
    const makers = {
      relic: () => {
        const w = relicPool.filter(k => !used.has(k)).map(k => ({ k, w: { c: 10, r: coin ? 8 : 4, e: coin ? 4 : 1.5 }[D.RELICS[k].rar] }));
        if (!w.length) return null;
        const k = U.weighted(w).k; used.add(k);
        return { type: 'relic', key: k };
      },
      food: () => ({ type: 'res', icon: '🥫', name: '半袋口粮', desc: '食物 +5', give: { food: 5 } }),
      fuel: () => ({ type: 'res', icon: '🔥', name: '干柴', desc: '燃料 +3', give: { fuel: 3 } }),
      ammo: () => ({ type: 'res', icon: '📦', name: '几发复装弹', desc: '弹药 +4', give: { ammo: 4 } }),
      scrap: () => ({ type: 'res', icon: '🔩', name: '一小堆废铁', desc: '材料 +4', give: { scrap: 4 } }),
      sp: () => ({ type: 'res', icon: '💠', name: '系统津贴', desc: 'SP +8', give: { sp: 8 } }),
      heal: () => ({ type: 'heal', icon: '❤️', name: '全员治疗', desc: '全队回复 45%，重伤者归队' }),
      train: () => { const h = U.pick(heroes); return { type: 'train', icon: '🎯', name: '特训 · ' + R.heroDef(h.id).name, desc: '等级 +1（生命、攻击提升）', uid: h.uid }; },
      weapon: () => ({ type: 'weapon', icon: '🔧', name: '武器改良', desc: '全队攻击 +1' }),
    };
    const kinds = [
      { k: 'relic', w: 28 }, { k: 'food', w: 10 }, { k: 'fuel', w: 12 }, { k: 'ammo', w: 9 }, { k: 'scrap', w: 9 }, { k: 'sp', w: 7 },
      { k: 'heal', w: R.anyHurt() ? 10 : 0 }, { k: 'train', w: heroes.length ? 12 : 0 }, { k: 'weapon', w: 8 },
    ].filter(x => x.w > 0);
    if (quality === 3) { const x = makers.relic(); if (x) out.push(x); }
    let guard = 0;
    while (out.length < n && guard++ < 50) {
      const k = U.weighted(kinds).k;
      if (k !== 'relic' && out.some(o => o.kind === k)) continue;
      const o = makers[k](); if (!o) continue;
      o.kind = k; out.push(o);
    }
    return out;
  }

  R.pickReward = function (i) {
    const r = run(), o = r.reward && r.reward.options[i];
    if (!o || r.reward.picked) return;
    r.reward.picked = true;
    let msg = '';
    if (o.type === 'relic') { R.addRelic(o.key); msg = D.RELICS[o.key].icon + ' ' + D.RELICS[o.key].name; }
    if (o.type === 'res') { give(o.give); msg = o.name + ' · ' + o.desc; }
    if (o.type === 'heal') { R.healAll(0.45); msg = '全队状态恢复'; }
    if (o.type === 'weapon') { r.atkBonus++; msg = '全队攻击 +1'; }
    if (o.type === 'train') {
      const h = r.team.find(x => x.uid === o.uid);
      if (h) { h.lv++; h.xp = 0; h.hp = R.heroStats(h).maxHp; msg = R.heroDef(h.id).name + ' 升到 Lv.' + h.lv; }
    }
    G.SFX.play('pick');
    ui().toast('获得：' + msg);
    R.log('系统奖励：' + msg);
    afterReward();
  };

  function afterReward() {
    const r = run(), set = meta().settings;
    r.reward = null;
    if (r.pomo >= r.length) {
      r.threat = makeThreat('boss');
      r.phase = 'threat';
      G.Timer.startBreak(set.long);
      G.SFX.play('alarm');
    } else if (r.pomo % 3 === 0) {
      r.threat = makeThreat('wave');
      r.phase = 'threat';
      G.Timer.startBreak(set.long);
      G.SFX.play('alarm');
    } else {
      // 学习之后：先选怎么度过休息——加固 / 外出 / 休整（This War of Mine 式取舍）
      r.phase = 'plan';
      G.Timer.startBreak(set.short);
    }
    if (R.hasRelic('canteen')) R.healAll(0.15);
    ui().render();
  }

  // 今日节奏与逐渐积累的目标（根据营地状态动态提示）
  R.dayGoals = function () {
    const r = run(); if (!r) return [];
    const g = [];
    const rem = r.pomo % 3, toWave = rem === 0 ? 3 : 3 - rem;
    if (r.pomo < r.length) g.push({ icon: '📚', title: '坐下学习', text: '再完成专注（知识才能换活路）', how: '点底部书桌开始专注。学完才能换物资与科技。', pri: 1 });
    if (toWave === 1) g.push({ icon: '⚠', title: '尸潮将至', text: '下一钟后尸潮——先加固或补弹药', how: '休息时选「加固阵地」补墙压弹，或外出找弹药。', pri: 0 });
    else if (toWave === 2) g.push({ icon: '🧱', title: '防线预警', text: '尸潮将近，检查围墙与口粮', how: '这一钟学完后，优先加固或补口粮。', pri: 2 });
    if (r.wallHp < R.wallMax() * 0.65) g.push({ icon: '🧱', title: '围墙受损', text: '围墙受损，需要修补或升级', how: '学习时点围墙安排维修，或休息时选加固钉补。', pri: 1 });
    if ((r.fuel || 0) < 2) g.push({ icon: '🔥', title: '燃料告急', text: '燃料不够过冬，去工地捡柴', how: '休息外出选工地；或学习时让人拆箱子换材料再劈柴。', pri: 0 });
    if (r.food < r.team.length * 2) g.push({ icon: '🥫', title: '口粮告急', text: '口粮告急，外出找吃的', how: '休息选「外出搜刮」去超市或居民楼。', pri: 0 });
    if ((r.guilt || 0) >= 2) g.push({ icon: '😔', title: '愧疚未散', text: '愧疚还压在胸口', how: '少做亏心事；有机会就救人、分享物资。', pri: 2 });
    if ((r.meds || 0) <= 0 && r.team.some(h => h.injured || h.hp < R.heroStats(h).maxHp * 0.5)) g.push({ icon: '💊', title: '缺药', text: '缺药，诊所/搜刮优先', how: '外出选社区诊所，或学习时点药箱包扎。', pri: 1 });
    if (r.abducted) g.push({ icon: '🔦', title: '救人', text: '救出 ' + r.abducted.name, how: '休息外出时追踪踪迹，准备战斗救人。', pri: 0 });
    if ((r.buildings.wall || 0) < 1) g.push({ icon: '🏗', title: '第一道墙', text: '建起第一道围墙', how: '攒材料后在建设里升级围墙。', pri: 2 });
    else if ((r.buildings.wall || 0) < 2 && r.pomo >= 3) g.push({ icon: '🏗', title: '加高围墙', text: '把围墙升到 Lv.2', how: '继续攒材料，在建设面板升围墙。', pri: 3 });
    if (r.pomo + 1 >= r.length) g.push({ icon: '⚔', title: '决战将近', text: '决战将至，攒满弹药与希望', how: '多学几钟、压弹、补希望，准备最终战。', pri: 0 });
    g.sort((a, b) => a.pri - b.pri);
    return g.slice(0, 4);
  };

  R.planHint = function () {
    const r = run(); if (!r) return '';
    const rem = r.pomo % 3, toWave = rem === 0 ? 3 : 3 - rem;
    if ((r.fuel || 0) < R.fuelNeed() + 1) return '燃料告急，寒夜会先于丧尸带走人。';
    if (r.food < r.team.length * 2) return '口粮不够，建议外出搜刮。';
    if ((r.guilt || 0) >= 3) return '队里气氛压抑——愧疚还没散。';
    if (toWave === 1 || r.wallHp < R.wallMax() * 0.55) return '防线不稳，建议先加固阵地。';
    if (r.abducted) return '有人还在外面——外出时找追踪踪迹。';
    if (R.anyHurt()) return '有人受伤，可休整或建医务室。';
    return '学习换来喘息。接下来：加固、出门，或老实休息。';
  };

  R.choosePlan = function (act) {
    const r = run(); if (!r || r.phase !== 'plan') return;
    G.SFX.play('click');
    if (act === 'scavenge') {
      R.tickQuest({ scavenge: 1 });
      r.map = genMap();
      r.phase = 'map';
      R.log('休息行动：外出搜刮');
      ui().render();
      return;
    }
    if (act === 'fortify') {
      r.phase = 'workshop';
      R.log('休息行动：回屋里加固');
      ui().render();
      return;
    }
    if (act === 'rest') {
      R.healAll(0.18);
      r.node = {
        type: 'result', title: '🛏 营地休整',
        text: '没有搜刮，也没有施工。有人补衣服，有人发呆，有人把昨天的笔记又看了一遍。\n\n全队回复 18% 生命。\n\n——不出门就几乎没有新物资，但这是活下去的节奏。',
      };
      r.phase = 'node';
      R.log('休息行动：营地休整');
      ui().render();
    }
  };

  R.nextTech = function () {
    const have = meta().totalMin || 0;
    const left = D.SHELTER_TECH.filter(t => !R.hasTech(t.id)).slice().sort((a, b) => a.min - b.min);
    if (!left.length) return null;
    return { def: left[0], left: Math.max(0, left[0].min - have), mins: have };
  };

  function mendWall(frac, min) {
    const r = run(), before = r.wallHp;
    const amt = Math.max(min, Math.round(R.wallMax() * frac));
    r.wallHp = Math.min(R.wallMax(), r.wallHp + amt);
    return r.wallHp - before;
  }

  function actCost(a) { return typeof a.cost === 'function' ? (a.cost() || {}) : (a.cost || {}); }
  function actOpen(a, r) {
    if (a.tech && !R.hasTech(a.tech)) return false;
    if (a.build && !((r.buildings && r.buildings[a.build]) > 0)) return false;
    if (a.hideTech && R.hasTech(a.hideTech)) return false;
    return true;
  }

  // 休息时只干一件：用已经学会、已经装上的器材把家撑过下一夜
  R.workshopJobs = function () {
    const r = run(); if (!r) return [];
    return D.CATALOG.filter(a => a.kind === 'job' && actOpen(a, r)).map(a => {
      const cost = actCost(a);
      const wallFull = a.need === 'wall' && r.wallHp >= R.wallMax();
      const paid = R.canPay(cost);
      const ready = !wallFull && paid;
      const why = wallFull ? '墙是满的' : (paid ? '' : (a.broke || '材料不够'));
      return { id: a.id, icon: a.icon, name: a.name, desc: a.desc, hot: a.hot, cost, ready, why };
    });
  };

  R.doWorkshop = function (id) {
    const r = run(); if (!r || r.phase !== 'workshop') return;
    const job = R.workshopJobs().find(j => j.id === id);
    const entry = D.CATALOG.find(a => a.kind === 'job' && a.id === id);
    if (!job || !entry || !job.ready) { ui().toast(job ? (job.why || '现在做不了') : '没有这项'); return; }
    pay(job.cost || {});
    const o = R.playFx(entry.fx);
    const text = typeof entry.text === 'function' ? entry.text(o) : (entry.text || '干完了。');
    r.node = { type: 'result', title: job.icon + ' ' + job.name, text: text || '干完了。' };
    r.phase = 'node';
    R.log('加固：' + job.name);
    const qMsg = R.tickQuest({ fortify: 1 });
    if (qMsg) r.node.text += '\n\n' + qMsg;
    G.SFX.play('pick');
    G.S.save && G.S.save();
    ui().render();
  };

  // ---------- 敌人编组 ----------
  function encounter(budget, maxN, pomo) {
    const pool = R.chapter().pool;
    const kinds = pool.filter(k => D.ENEMIES[k] && !D.ENEMIES[k].boss && D.ENEMIES[k].from <= pomo);
    const list = []; let left = budget;
    while (list.length < maxN) {
      const ranged = list.filter(k => D.ENEMIES[k].ranged).length;
      const opts = kinds.filter(k => D.ENEMIES[k].cost <= left && !(D.ENEMIES[k].ranged && ranged >= 2));
      if (!opts.length) break;
      const k = U.pick(opts); list.push(k); left -= D.ENEMIES[k].cost;
    }
    if (!list.length) list.push('walker');
    const order = { riot: 0, brute: 0, soldier: 0, bloater: 1, walker: 2, diver: 2, plant: 2, runner: 3, crow: 3, wolf: 3, nurse: 4, spitter: 4, color: 4 };
    return list.sort((a, b) => (order[a] || 2) - (order[b] || 2));
  }
  R.enemySummary = list => {
    const c = {};
    list.forEach(k => { c[k] = (c[k] || 0) + 1; });
    return Object.keys(c).map(k => D.ENEMIES[k].name + ' ×' + c[k]).join(' · ');
  };
  const chapBonus = () => 0.22 * (R.chapter().id - 1);
  const scaleNow = () => 1 + 0.12 * run().pomo + chapBonus();
  const waveScale = () => scaleNow() * 1.35 * (1 - 0.035 * (run().buildings.radio || 0));
  const BOSS_ESCORT = {
    boss: ['walker', 'walker'], doctor: ['nurse', 'riot'], maw: ['diver', 'crow'],
    colonel: ['soldier', 'riot'], root: ['plant', 'wolf'], cthulhu: ['color', 'color'],
  };

  function makeThreat(type) {
    const r = run(), ch = R.chapter();
    if (type === 'boss') {
      const enemies = [ch.boss].concat(BOSS_ESCORT[ch.boss] || ['walker', 'walker']);
      if (r.length >= 12) enemies.push('brute');
      return { type, enemies, title: '最终决战 · ' + D.ENEMIES[ch.boss].name, text: R.storyText(ch.bossText) };
    }
    const night = Math.ceil(r.pomo / 3);
    return { type, enemies: encounter(80 + r.pomo * 22, 11, r.pomo), title: '第 ' + night + ' 夜 · 尸潮来袭', text: R.storyText(ch.waveText) };
  }

  // ---------- 远征地图 ----------
  const NODE = {
    loot: { icon: '🔍', name: '搜刮', risk: '安全', places: ['便利店', '社区药房', '五金店', '小区快递站', '学校食堂', '地下停车场', '烘焙店'] },
    fight: { icon: '⚔️', name: '清剿', risk: '战斗', places: ['地铁口', '十字路口', '废弃医院', '加油站后巷', '体育馆', '立交桥下'] },
    event: { icon: '❓', name: '未知信号', risk: '未知', places: ['半塌的大楼', '城郊小路', '河边', '旧书店街', '公交总站'] },
    survivor: { icon: '🧑', name: '幸存者踪迹', risk: '安全', places: ['居民楼天台', '教堂', '图书馆', '小学'] },
    merchant: { icon: '🛒', name: '流浪商人', risk: '交易', places: ['老K的面包车'] },
    rest: { icon: '⛺', name: '安全屋', risk: '安全', places: ['锁着的公寓', '地下室', '消防站'] },
    library: { icon: '📖', name: '废墟图书馆', risk: '考核', places: ['区图书馆', '学校图书室', '旧书店地窖'] },
    class: { icon: '🎓', name: '临时课堂', risk: '复习', places: ['小学教室', '辅导班废墟', '社区活动室'] },
  };
  R.NODE = NODE;
  const CH_PLACES = {
    hospital: {
      loot: ['药房仓库', '住院部储物间', '食堂后厨', '自动售货机走廊', '医护休息室'],
      fight: ['急诊大厅', '住院部三楼', '输液室', '停车场坡道', '太平间外走廊'],
      event: ['护士站', '儿科病房', '院史陈列室', '天台花园'],
      survivor: ['值班室', '放射科铅门后', '锅炉房'],
      rest: ['ICU 隔离间', '档案室', '配电房'],
    },
    harbor: {
      loot: ['集装箱堆场', '鱼市', '船员宿舍', '港务仓库', '渔具店'],
      fight: ['三号泊位', '冷库通道', '吊车下面', '防波堤', '海关检查站'],
      event: ['灯塔', '废弃渔船', '海边小学', '航标站'],
      survivor: ['灯塔顶层', '拖船驾驶室', '海员俱乐部'],
      rest: ['救生艇棚', '港务塔楼', '冷库办公室'],
    },
    war: {
      loot: ['弹药库残壳', '野战厨房', '军用卡车车厢', '被炸的五金站', '指挥部储藏室'],
      fight: ['炸毁的立交桥', '铁丝网缺口', '坦克残骸旁', '中央广场', '拒马巷战区'],
      event: ['临时指挥部', '探照灯塔', '溃兵路标', '军用电台车'],
      survivor: ['防空洞', '被封锁的小学', '野战医院帐篷'],
      rest: ['加固过的地下室', '哨所碉堡', '车库掩体'],
      library: ['军校图书室', '战术手册库'],
      class: ['被征用的教室', '政训室黑板前'],
    },
    forest: {
      loot: ['老村供销社', '猎户小屋', '盘山公路服务站', '林场工具棚', '村小储物间'],
      fight: ['盘山公路急弯', '密林岔路', '祠堂后院', '山林吊桥', '变异稻田'],
      event: ['村口石狮', '空鸡窝', '荧光条小道', '井口白花'],
      survivor: ['复课教室', '护林站', '悬崖观景台'],
      rest: ['锁门的土房', '山洞避雨处', '废弃瞭望亭'],
      library: ['村小图书角', '猎户旧杂志堆'],
      class: ['村小黑板教室', '祠堂夜读角'],
    },
    cosmic: {
      loot: ['变色的补给箱', '几何错位的车库', '冷却陨渣旁的背包', '避难帐篷残骸'],
      fight: ['星之彩陨石坑', '崩坏的盘山公路断口', '横瞳石壁下', '倒影树林'],
      event: ['无名警告刻文', '疯掉的日记帐篷', '光谱狼嚎处', '不可名状的水坑'],
      survivor: ['尚存神智的观测站', '用火守夜的岩棚'],
      rest: ['人间颜色的篝火圈', '屏蔽过的车壳'],
      library: ['被颜色浸透的书箱', '观测站日志架'],
      class: ['锚点复习岩壁', '最后一课石圈'],
    },
  };

  function pickZone() {
    return U.weighted(D.ZONES.map(z => ({ k: z, w: z.w }))).k;
  }
  function zoneLoot(z) {
    const g = {};
    Object.keys(z.loot).forEach(k => {
      const [a, b] = z.loot[k];
      const v = U.ri(a, b);
      if (v) g[k] = v;
    });
    return g;
  }

  function genMap() {
    const r = run();
    const n = 3 + (R.hasRelic('compass') ? 1 : 0) + R.perk('mapPlus');
    const freeSlot = r.team.length - 1 < R.capacity() && G.Meta.unlockedHeroes().some(h => !r.team.some(x => x.id === h.id));
    const weights = [
      { k: 'loot', w: 22 }, { k: 'fight', w: 18 + r.pomo }, { k: 'event', w: 16 },
      { k: 'survivor', w: freeSlot ? 10 : 0 }, { k: 'merchant', w: 7 }, { k: 'rest', w: R.anyHurt() ? 12 : 0 },
      { k: 'library', w: 8 }, { k: 'class', w: 8 },
      { k: 'scavenge', w: 14 },
    ].filter(x => x.w > 0);
    const out = [], count = {};
    if (r.abducted) {
      out.push({
        type: 'rescue', icon: '🔦', place: '拖行痕迹尽头', name: '追踪 ' + r.abducted.name,
        risk: '危险', desc: '把人抢回来——可能会打一场恶仗', zone: 'dark',
      });
    }
    let guard = 0;
    while (out.length < n + (r.abducted ? 1 : 0) && guard++ < 60) {
      const k = U.weighted(weights).k;
      if (k !== 'scavenge' && (count[k] || 0) >= (k === 'loot' || k === 'fight' || k === 'event' ? 2 : 1)) continue;
      if (k === 'scavenge' && (count.scavenge || 0) >= 2) continue;
      count[k] = (count[k] || 0) + 1;
      if (k === 'scavenge') {
        const z = pickZone();
        const risky = U.chance(z.fightChance);
        const node = {
          type: risky ? 'fight' : 'loot', icon: z.icon, place: U.pick(z.places), name: z.name + '·搜刮',
          risk: z.riskName, zone: z.id, zoneRisk: z.risk, loot: zoneLoot(z),
        };
        if (risky) {
          node.enemies = encounter(18 + r.pomo * 8 + z.risk * 8, 4 + Math.min(3, z.risk), r.pomo);
          node.desc = '危险分区 · ' + R.enemySummary(node.enemies);
        } else node.desc = '风险 ' + z.riskName + ' · 可能带回紧缺物资';
        out.push(node);
        continue;
      }
      const t = NODE[k];
      const cp = CH_PLACES[R.chapter().scene];
      const z = (k === 'loot' || k === 'fight') ? pickZone() : null;
      const node = {
        type: k, icon: (z && k === 'loot') ? z.icon : t.icon,
        place: z && !(cp && cp[k]) ? U.pick(z.places) : U.pick((cp && cp[k]) || t.places),
        name: z && k === 'loot' ? z.name : t.name,
        risk: z ? z.riskName : t.risk,
        zone: z && z.id, zoneRisk: z && z.risk,
      };
      if (k === 'fight') {
        const risk = (z && z.risk) || 2;
        node.enemies = encounter(22 + r.pomo * 11 + risk * 6, 5 + Math.min(2, risk), r.pomo);
        node.desc = R.enemySummary(node.enemies);
      } else if (k === 'loot') {
        node.loot = zoneLoot(z || D.ZONES[0]);
        node.desc = '分区搜刮 · 所得有限，别指望发家';
      } else node.desc = {
        event: '可能是机会，也可能是麻烦', survivor: '也许有人愿意加入小队——他们也要吃饭',
        merchant: '物价很高，用 SP 和物资硬换', rest: '全队回复 35% 生命，重伤者归队',
        library: '答对知识卡，换一点补给', class: '连复 3 张卡，攒 SP 与火种',
      }[k];
      out.push(node);
    }
    return out;
  }

  R.doRescue = function () {
    const r = run();
    if (!r.abducted) {
      r.node = { type: 'result', title: '踪迹消失', text: '拖行的痕迹被雨冲掉了。' };
      r.phase = 'node';
      ui().render();
      return;
    }
    const enemies = encounter(40 + r.pomo * 12, 7, r.pomo);
    R.startBattle({ type: 'rescue', title: '营救 · ' + r.abducted.name, enemies, scale: scaleNow() * 1.12 });
  };

  R.stay = function () {
    R.healAll(0.12);
    R.log('留在营地休息，全队回复 12%');
    run().node = { type: 'result', title: '营地里的午后', text: '你没有让小队出门。\n\n大家围着火堆打盹、补衣服、擦枪。有人哼起一首末日前的流行歌，跑调跑得厉害。\n\n全队回复 12% 生命——不出门，就几乎没有新物资。' };
    run().phase = 'node';
    ui().render();
  };

  R.chooseNode = function (i) {
    const r = run(), node = r.map && r.map[i];
    if (!node) return;
    r.map = null;
    G.SFX.play('click');
    if (node.type === 'rescue') {
      return R.doRescue();
    }
    if (node.type === 'loot') {
      const bag = node.loot || { food: U.ri(2, 5), scrap: U.ri(1, 3), ammo: U.ri(0, 2), fuel: U.ri(0, 2) };
      const got = give(bag, true);
      let extra = '';
      if (U.chance(0.12)) {
        const pool = Object.keys(D.RELICS).filter(k => D.RELICS[k].rar === 'c' && !r.relics.includes(k));
        if (pool.length) { const k = U.pick(pool); R.addRelic(k); extra = '\n\n角落里还有一样好东西：' + D.RELICS[k].icon + ' ' + D.RELICS[k].name + '（' + D.RELICS[k].desc + '）'; }
      }
      const flavor = U.pick(['你们撬开了' + node.place + '的卷帘门，里面比想象中完整。', node.place + '的货架倒了一半，但底下压着不少东西。', '在' + node.place + '的仓库里，你们找到几个没拆封的纸箱。']);
      r.node = { type: 'result', title: node.icon + ' ' + node.place, text: flavor + '\n\n' + got + extra };
      r.phase = 'node';
      R.log('搜刮' + node.place + '：' + got);
      G.SFX.play('coin');
    } else if (node.type === 'fight') {
      R.startBattle({ type: 'fight', title: '清剿 · ' + node.place, enemies: node.enemies, scale: scaleNow() });
      return;
    } else if (node.type === 'event') {
      const pool = EVENTS.filter(e => (!e.once || !r.seen.includes(e.id)) && (!e.cond || e.cond(r)));
      const ev = U.pick(pool);
      r.seen.push(ev.id);
      r.node = { type: 'event', ev: ev.id, title: ev.title, text: ev.text };
      r.phase = 'node';
    } else if (node.type === 'survivor') {
      const pool = U.shuffle(G.Meta.unlockedHeroes().filter(h => !r.team.some(x => x.id === h.id))).slice(0, 2);
      r.node = { type: 'survivor', title: node.icon + ' ' + node.place, text: '你们在' + node.place + '发现了生活的痕迹。叫了几声，有人从掩体后面走出来。\n\n营地还能多住一个人。', picks: pool.map(h => h.id) };
      r.phase = 'node';
    } else if (node.type === 'merchant') {
      r.node = { type: 'merchant', title: '🛒 流浪商人老K', text: '一辆改装过的面包车停在路边，车顶焊着铁刺。老K叼着牙签：「SP、罐头、子弹，我都收。看看？」', items: merchantItems() };
      r.phase = 'node';
    } else if (node.type === 'rest') {
      R.healAll(0.35);
      r.node = { type: 'result', title: '⛺ ' + node.place, text: '门锁完好，屋里干燥。大家轮流守夜，难得睡了个整觉。\n\n全队回复 35% 生命，重伤的队员重新站了起来。' };
      r.phase = 'node';
      G.SFX.play('heal');
    } else if (node.type === 'library') {
      r.node = { type: 'library', title: '📖 ' + node.place, text: '书架倒了一半，灰尘里露出还能翻开的书页。系统忽然亮起：「回答一张知识卡，换取废墟里的补给。」' };
      r.phase = 'node';
    } else if (node.type === 'class') {
      r.node = { type: 'class', title: '🎓 ' + node.place, text: '黑板还留着末日前的板书。队友拉来几张椅子：「趁休息，复习三张卡。」' };
      r.phase = 'node';
    }
    ui().render();
  };

  R.libraryQuiz = async function () {
    const r = run(); if (!r || !r.node || r.node.type !== 'library') return;
    const g = await ui().quiz({ title: '📖 废墟图书馆', subjectId: meta().lastSubject });
    if (!g || run() !== r) return;
    let text = '';
    if (g === 'good') {
      const pool = Object.keys(D.RELICS).filter(k => D.RELICS[k].rar === 'c' && !r.relics.includes(k));
      if (pool.length && U.chance(0.55)) {
        const k = U.pick(pool); R.addRelic(k);
        text = '你答得干净利落。书架后面掉出一件东西：' + D.RELICS[k].icon + ' ' + D.RELICS[k].name + '\n' + D.RELICS[k].desc;
      } else {
        const got = give({ sp: 18, scrap: 6 }, true);
        text = '全对。管理员终端吐出一截磁带。\n\n' + got;
      }
      G.Meta.addSpark('page', '图书馆残页', true);
    } else if (g === 'ok') {
      const got = give({ sp: 10, food: 4 }, true);
      text = '大致答上来了。灰尘里翻出一点口粮。\n\n' + got;
      G.Meta.addSpark('tape');
    } else {
      r.sp += 4;
      text = '没想起来……但你把这题记进了脑子。系统安慰奖 SP +4。';
    }
    r.node = { type: 'result', title: '📖 废墟图书馆', text };
    ui().render();
  };

  R.classReview = async function () {
    const r = run(); if (!r || !r.node || r.node.type !== 'class') return;
    let n = 0, good = 0, streak = 0;
    const seen = [];
    for (let i = 0; i < 3; i++) {
      const g = await ui().quiz({ title: '临时课堂 ' + (i + 1) + '/3', subjectId: meta().lastSubject, cancel: true, exclude: seen, streak });
      if (!g || run() !== r) break;
      seen.push((G.UI.lastCard && G.UI.lastCard.id) || ('b' + i));
      n++; if (g === 'good') { good++; streak++; } else streak = 0;
    }
    const sp = Math.round(n * 3 / 5) + good;
    r.sp += sp;
    if (n) G.Meta.addSpark('tape', '课堂笔记');
    if (good >= 2) G.Meta.addSpark('page', '板书抄本', true);
    meta().stats.reviewsToday = (meta().stats.reviewsToday || 0) + n;
    let qExtra = '';
    for (let i = 0; i < n; i++) { const m = R.tickQuest({ card: 1 }); if (m) qExtra = m; }
    r.node = { type: 'result', title: '🎓 临时课堂', text: '复习了 ' + n + ' 张，记得 ' + good + ' 张。\n\nSP +' + sp + (good >= 2 ? '\n火种柜多了一页板书抄本。' : '') + (qExtra ? '\n\n' + qExtra : '') };
    ui().render();
  };

  function merchantItems() {
    const r = run();
    const relics = Object.keys(D.RELICS).filter(k => !D.RELICS[k].noPool && !r.relics.includes(k));
    const items = [
      { name: '弹药 +8', cost: { food: 10 }, give: { ammo: 8 } },
      { name: '食物 +8', cost: { scrap: 8 }, give: { food: 8 } },
      { name: '燃料 +5', cost: { scrap: 6 }, give: { fuel: 5 } },
      { name: '材料 +8', cost: { ammo: 10 }, give: { scrap: 8 } },
      { name: '急救 · 全队回复 50%', cost: { sp: 12 }, heal: 0.5 },
    ];
    if (relics.length) { const k = U.pick(relics); items.unshift({ name: D.RELICS[k].icon + ' ' + D.RELICS[k].name, desc: D.RELICS[k].desc, cost: { sp: D.RELICS[k].rar === 'e' ? 60 : D.RELICS[k].rar === 'r' ? 45 : 32 }, relic: k }); }
    return items;
  }

  R.merchantBuy = function (i) {
    const r = run(), it = r.node && r.node.items && r.node.items[i];
    if (!it || it.sold || !R.canPay(it.cost)) return;
    pay(it.cost); it.sold = true;
    if (it.give) give(it.give);
    if (it.heal) R.healAll(it.heal);
    if (it.relic) R.addRelic(it.relic);
    G.SFX.play('coin');
    R.log('和老K交易：' + it.name);
    ui().render();
  };

  R.survivorPick = function (id) {
    const r = run();
    if (id && r.team.length - 1 < R.capacity()) {
      r.team.push(R.newHero(id));
      const d = R.heroDef(id);
      R.log(d.name + ' 加入小队');
      r.node = { type: 'result', title: '新队员：' + d.name, text: d.title + ' · ' + D.ROLE_NAMES[d.role] + '\n\n' + d.perkName + '：' + d.perkDesc + '\n\n' + d.quote };
      G.SFX.play('pick');
    } else {
      r.node = { type: 'result', title: '各自珍重', text: '你们交换了一些消息，然后各走各的路。' };
    }
    ui().render();
  };

  // ---------- 事件 ----------
  const EVENTS = [
    { id: 'dog', once: true, cond: () => !R.hasRelic('dog'), title: '纸箱里的小狗', text: '路边一个湿透的纸箱在动。掀开一看，是一只瘦巴巴的小土狗，冲你摇尾巴，肚子咕咕叫。\n\n纸箱上用马克笔写着：「它叫豆包，请带它走。」',
      opts: [
        { t: '分它一点吃的，带它回营地（-5 食物）', can: r => r.food >= 5, go: r => { r.food -= 5; R.addRelic('dog'); return '豆包狼吞虎咽吃完，然后一路小跑跟在你脚边。\n\n从今天起，营地多了一个成员。它会在战斗中冲上去咬丧尸——虽然咬不太动。'; } },
        { t: '摸摸它的头，把纸箱挪到屋檐下', go: () => '你把纸箱推到屋檐下，留了半块饼干。走出很远，回头还能看见它在看你。' },
      ] },
    { id: 'library', title: '半塌的图书馆', text: '书架倒了一半，阳光从破掉的天窗照进来，灰尘在光柱里飘。大部分书都还完好。\n\n手机屏幕亮了：「检测到知识储备点。系统考核开启。」',
      opts: [
        { t: '📖 接受系统考核（回答一张知识卡）', quiz: true, go: (r, g) => { const sp = { good: 25, ok: 12, bad: 5 }[g]; r.sp += sp; return { good: '你答得毫不犹豫。', ok: '想了一会儿，大致答上来了。', bad: '没想起来……但现在你记住了。' }[g] + '\n\n系统奖励 ' + sp + ' SP。'; } },
        { t: '拆几个书架当建材（材料 +5，会内疚）', go: r => { R.addGuilt(1, '拆了别人的书当柴火架子'); return '你有点心疼地拆了两个书架。\n\n' + give({ scrap: 5 }, true); } },
      ] },
    { id: 'exam', title: '系统抽查', text: '走到一半，所有人的手机同时震动。\n\n「系统抽查：宿主的学习成果是否扎实？答对有奖。」\n\n{name}叹了口气：「末日了还要考试。」',
      opts: [
        { t: '📖 答题（回答一张知识卡）', quiz: true, go: (r, g) => {
          if (g === 'good') { const pool = Object.keys(D.RELICS).filter(k => D.RELICS[k].rar === 'c' && !r.relics.includes(k)); if (pool.length) { const k = U.pick(pool); R.addRelic(k); return '全对！系统掉落了一件奖励：' + D.RELICS[k].icon + ' ' + D.RELICS[k].name + '\n' + D.RELICS[k].desc; } r.sp += 30; return '全对！SP +30'; }
          const sp = g === 'ok' ? 15 : 5; r.sp += sp; return (g === 'ok' ? '差不多答对了。' : '答错了，不过系统给了个安慰奖。') + ' SP +' + sp;
        } },
        { t: '假装没看见', go: () => '你把手机扣在口袋里。系统沉默了一会儿，没有追究。' },
      ] },
    { id: 'gas', title: '加油站', text: '加油站的玻璃全碎了，便利店里还能看到几箱东西。可是后面的洗车房里传来抓挠声。',
      opts: [
        { t: '仔细搜（更可能惊动丧尸）', go: r => { if (U.chance(0.35)) return '运气不错，洗车房里只是一只被困的猫。\n\n' + give({ ammo: 8, scrap: 4, fuel: 2 }, true); return { text: '洗车房的门被撞开了！', battle: { type: 'fight', title: '加油站遭遇', enemies: encounter(22 + r.pomo * 8, 5, r.pomo), scale: scaleNow() } }; } },
        { t: '拿了门口的就走', go: () => '你们只拿了门口那两箱。\n\n' + give({ scrap: 2, food: 3, fuel: 1 }, true) },
      ] },
    { id: 'radio', title: '微弱的广播', text: '一台被遗弃的收音机还开着，沙沙的电流声里断断续续地传出人声：「……这里是北区避难所……我们还……」',
      opts: [
        { t: '把收音机带走', go: r => { if (!R.hasRelic('radio')) { R.addRelic('radio'); return '你调准了频率。每当尸潮来临前，广播都会提前预警。\n\n获得 📻 收音机：尸潮敌人生命 -15%。'; } r.sp += 15; return '你已经有一台了。把电池拆下来卖给系统，SP +15。'; } },
        { t: '记下频率，继续赶路', go: r => { r.sp += 8; return '你在本子上记下频率。系统奖励 8 SP。'; } },
      ] },
    { id: 'truck', title: '军车残骸', text: '一辆侧翻的军用卡车横在路中间，后厢上着锁，车头的零件看起来还能用。',
      opts: [
        { t: '撬开后厢（弹药）', go: () => '锁很结实，但大壮式的蛮力更结实。\n\n' + give({ ammo: 10, fuel: 2 }) },
        { t: '拆车头零件（材料与燃料）', go: () => '你们拆下了电瓶、钢板和一捆电线。\n\n' + give({ scrap: 8, fuel: 3 }, true) },
      ] },
    { id: 'garden', title: '天台菜园', text: '某栋楼的天台上，有人用泡沫箱种了一片菜。主人不在了，菜还在疯长。',
      opts: [
        { t: '采光带走（食物 +8，别人可能还指望这片菜）', go: r => { R.addGuilt(1, '把天台菜园采空了'); return '番茄、小葱、生菜……不多，但够续一天。\n\n' + give({ food: 8 }, true); } },
        { t: '带走种子和泡沫箱（营地菜园 +1 级）', can: r => (r.buildings.garden || 0) < 3, go: r => { r.buildings.garden++; return '你小心地把种子包好。营地菜园升到了 Lv.' + r.buildings.garden + '。'; } },
      ] },
    { id: 'stranger', title: '受伤的陌生人', text: '一个人靠在墙边，腿上缠着染血的布条。看见你们，他举起双手：「别开枪……我没被咬，只是摔伤了。」',
      opts: [
        { t: '帮他包扎（-6 食物）', can: r => r.food >= 6, go: r => {
          r.food -= 6; R.easeGuilt(1);
          if (U.chance(0.7)) { const gift = give({ ammo: 6, scrap: 4, fuel: 1 }); r.sp += 6; return '他千恩万谢，把背包里能给的都塞给你。\n\n' + gift + ' · SP +6\n\n良心稍安。'; }
          return '包扎完，他一瘸一拐地走了。你没得到什么，但夜里好睡一点。';
        } },
        { t: '给他指条安全的路', go: r => { r.sp += 3; R.easeGuilt(1); return '你告诉他哪条街没有尸群。他点点头，消失在巷子里。SP +3。'; } },
        { t: '拿走他的包就走（弹药 +6）', go: r => { R.addGuilt(2, '抢了伤员的背包'); return '他喊了一声，没力气追。\n\n' + give({ ammo: 6, food: 2 }); } },
      ] },
    { id: 'rain', title: '雨夜', text: '突然下起了大雨。雨声盖住了一切声音——包括丧尸的。',
      opts: [
        { t: '在屋檐下休整（全队回复 30%）', go: () => { R.healAll(0.3); return '大家挤在屋檐下，听着雨声，有人很快就睡着了。\n\n全队回复 30% 生命。'; } },
        { t: '借着雨声赶路搜刮', go: () => '雨水灌进领口，但这一路畅通无阻。\n\n' + give({ food: 4, scrap: 3, fuel: 2 }, true) },
      ] },
    { id: 'mirror', title: '商场的镜子', text: '商场一楼，一面落地镜奇迹般地完好。你在镜子前停下——镜子里的人比末日前瘦了，眼神却坚定了很多。',
      opts: [
        { t: '对镜子里的自己说一句「辛苦了」', go: r => { if (r.hope < R.hopeMax()) { r.hope++; return '你笑了一下。好像真的有力气了一点。\n\n希望 +1。'; } r.sp += 10; return '你笑了一下。系统奖励 10 SP。'; } },
        { t: '整理一下头发，继续走', go: r => { r.sp += 6; return '你把头发扎紧。SP +6。'; } },
      ] },
    { id: 'elders', once: true, title: '还亮着灯的窗户', text: '一扇窗帘后有烛光。推门进去，一对老人缩在沙发上。橱柜里还能看见几罐肉酱。\n\n老人的声音发颤：「求你们……别拿走我们的吃的。」',
      opts: [
        { t: '留下 3 份食物再离开', can: r => r.food >= 3, go: r => { r.food -= 3; R.easeGuilt(2); r.hope = Math.min(R.hopeMax(), r.hope + (r.hope < R.hopeMax() ? 1 : 0)); return '老人把颤抖的手按在你手背上。\n\n食物 -3。希望回了一点。'; } },
        { t: '只拿两罐就走（食物 +4）', go: r => { R.addGuilt(1, '从老人柜里拿走了罐头'); return '你不敢看他们的眼睛。\n\n' + give({ food: 4 }); } },
        { t: '把能拿的都带走（食物 +10）', go: r => { R.addGuilt(3, '几乎掏空了老人的口粮'); return '门外风很大。你听不见他们有没有哭。\n\n' + give({ food: 10 }); } },
        { t: '什么都不拿，关门离开', go: () => '你把门轻轻带上。口袋还是空的——但胸口轻一点。' },
      ] },
    { id: 'kids', title: '涂鸦墙', text: '小学门口的墙上画满了蜡笔画：太阳、房子、一家三口。最新的一幅是一群小人拿着书，打倒了一只大怪物。\n\n旁边写着：「好好学习，打败怪兽！」',
      opts: [
        { t: '拍下来，带回营地给大家看（全队经验 +6）', go: r => { r.team.forEach(h => { if (h.id !== 'you') gainXp(h, 6); }); return '营地里的人看了照片，都安静了一会儿。\n\n队员获得经验。'; } },
        { t: '在旁边也画一个小人', go: r => { r.sp += 8; return '你画了一个拿着番茄钟的小人。SP +8。'; } },
      ] },
  ];
  R.EVENTS = EVENTS;
  R.eventText = t => t.replace('{name}', (() => { const h = run().team.find(x => x.id !== 'you'); return h ? R.heroDef(h.id).name : '你'; })());

  R.eventOpt = async function (i) {
    const r = run(), ev = EVENTS.find(e => e.id === (r.node && r.node.ev));
    if (!ev) return;
    const opt = ev.opts[i];
    if (!opt || (opt.can && !opt.can(r))) return;
    let grade = null;
    if (opt.quiz) {
      grade = await ui().quiz({ title: '系统考核', subjectId: meta().lastSubject });
      if (!grade) return;
    }
    const out = opt.go(r, grade);
    G.SFX.play('pick');
    if (out && out.battle) {
      ui().toast(out.text);
      R.startBattle(out.battle);
      return;
    }
    r.node = { type: 'result', title: ev.title, text: out };
    R.log(ev.title);
    ui().render();
  };

  R.continueNode = function () {
    const r = run();
    r.node = null;
    if (r.breakOver || G.S.timer.mode !== 'break') { r.breakOver = false; r.phase = 'camp'; G.Timer.clearBreak(); }
    else r.phase = 'resting';
    ui().render();
  };

  R.breakEnded = function () {
    const r = run(); if (!r) return;
    if (r.phase === 'map' || r.phase === 'resting') {
      r.phase = 'camp'; r.node = null; r.map = null;
      ui().toast('☀ 休息结束 · 回到书桌前吧');
    } else if (r.phase !== 'camp') r.breakOver = true;
    ui().render();
  };

  // ---------- 战斗 ----------
  R.startBattle = function (cfg) {
    const r = run();
    r.phase = 'battle';
    r.battleCfg = cfg;
    r.stats.battles++;
    const b = G.Combat.create(cfg);
    R.battle = b;
    ui().render();
    G.Scene.playBattle(b, { onEvent: ev => ui().battleEvent(ev), onEnd: win => R.battleEnd(b, win) });
  };

  function gainXp(h, xp) {
    if (h.lv >= 6) return false;
    h.xp += Math.round(xp * (R.hasRelic('guitar') ? 1.5 : 1));
    let up = false;
    while (h.lv < 6 && h.xp >= R.xpNeed(h.lv)) { h.xp -= R.xpNeed(h.lv); h.lv++; up = true; }
    if (up) { h.hp = R.heroStats(h).maxHp; h.injured = false; }
    return up;
  }

  function syncBattle(b) {
    const r = run();
    b.units.forEach(u => {
      if (u.isWall) { r.wallHp = u.hp; return; }
      const h = u.ref && r.team.find(x => x.uid === u.ref);
      if (!h) return;
      h.hp = u.hp;
      if (u.hp <= 0) { if (h.id === 'you') h.hp = 1; else { h.injured = true; h.hp = 0; } }
    });
    r.stats.kills += b.kills;
    meta().stats.kills += b.kills;
  }

  R.battleEnd = function (b, win) {
    const r = run(), cfg = r.battleCfg || { type: 'fight' };
    if (R.battle !== b) return;
    R.battle = null;
    syncBattle(b);
    r.battleCfg = null;
    const ups = [];
    if (win) {
      const xp = 6 + b.units.filter(u => u.side === 'E').length * 2 + (cfg.type !== 'fight' ? 10 : 0);
      b.units.forEach(u => { const h = u.ref && r.team.find(x => x.uid === u.ref); if (h && h.id !== 'you' && gainXp(h, xp)) ups.push(R.heroDef(h.id).name + ' 升到 Lv.' + h.lv); });
      meta().stats.battlesWon++;
      const heal = R.perk('partyHeal') + (R.hasRelic('syringe') ? 0.1 : 0);
      if (heal) R.healAll(heal);
    }
    let title, text;
    if (cfg.type === 'boss') {
      if (win) { meta().stats.bosses++; G.Meta.checkAch(); G.SFX.play('win'); R.end(true); return; }
      r.hope--;
      r.length++;
      const bn = D.ENEMIES[R.chapter().boss].name;
      title = bn + '暂时退去了';
      text = '小队被冲散了，你们狼狈地撤回营地。\n\n希望 -1。' + bn + '也受了伤——再完成一次专注，就能再次发起决战。';
    } else if (cfg.type === 'wave') {
      if (win) {
        meta().stats.waves++; r.stats.waves++;
        const got = give({ sp: 6 + Math.floor(r.pomo * 0.6), scrap: 4, food: 2, ammo: 2 });
        title = '尸潮击退';
        text = '枪声持续了很久。天亮时，围墙外堆满了尸体——搜刮尸体也搜不出多少能用的。\n\n消耗子弹 ' + b.ammoUsed + ' · 击杀 ' + b.kills + '\n勉强捡回：' + got;
        const qWave = R.tickQuest({ wave: 1 });
        if (qWave) text += '\n\n' + qWave;
        const eng = r.team.find(h => h.id !== 'you' && !h.injured && R.heroDef(h.id).role === 'engineer');
        if (eng && r.wallHp < R.wallMax()) {
          const amt = Math.max(8, Math.round(R.wallMax() * (0.18 + 0.04 * (eng.lv || 1))));
          const before = r.wallHp;
          r.wallHp = Math.min(R.wallMax(), r.wallHp + amt);
          const healed = r.wallHp - before;
          if (healed > 0) {
            const name = R.heroDef(eng.id).name;
            text += '\n\n' + name + '趁天亮把围墙补了一截（+' + healed + '）';
            R.log(name + ' 战后修补围墙 +' + healed);
          }
        }
      } else {
        r.hope--;
        const lost = Math.round(r.food * 0.3);
        r.food -= lost; r.wallHp = 0;
        title = '防线失守';
        text = '尸群冲破了围墙。你们退守到楼道里，等到天亮它们才散去。\n\n希望 -1 · 食物 -' + lost + ' · 围墙被摧毁（去营地建设里修）';
      }
    } else {
      if (cfg.type === 'rescue') {
        if (win && r.abducted) {
          const ab = r.abducted;
          const h = { uid: ab.uid || U.uid(), id: ab.id, lv: ab.lv || 1, xp: ab.xp || 0, hp: 1, injured: false };
          h.hp = Math.max(1, Math.round(R.heroStats(h).maxHp * 0.45));
          if (r.team.length - 1 < R.capacity()) r.team.push(h);
          else { h.injured = true; r.team.push(h); }
          title = '救人成功';
          text = '你们把 ' + ab.name + ' 从尸群里抢了回来。' + ab.name + ' 发着抖，说不出完整的句子。\n\n消耗子弹 ' + b.ammoUsed + ' · 击杀 ' + b.kills;
          r.abducted = null;
          R.log('救回 ' + ab.name);
        } else {
          r.hope = Math.max(0, r.hope - 1);
          title = '没能救回';
          text = '踪迹断在更深的黑里。你们不得不撤回营地。\n\n希望 -1。' + (r.abducted ? r.abducted.name + ' 还在外面。' : '');
        }
      } else if (win) {
        const got = give({ sp: 2 + Math.floor(r.pomo / 2), food: U.ri(0, 3), scrap: U.ri(1, 4), ammo: U.ri(0, 2), fuel: U.ri(0, 2) }, true);
        title = '清剿完成';
        text = '最后一只倒下了。小队喘着气——打赢了，也不等于发了财。\n\n消耗子弹 ' + b.ammoUsed + ' · 击杀 ' + b.kills + '\n搜到：' + got;
      } else {
        r.hope--;
        title = '清剿失利';
        text = '尸群比预想的多。你们拖着受伤的人撤了回来。\n\n希望 -1，倒下的队员需要治疗才能再战。';
      }
    }
    if (ups.length) text += '\n\n⬆ ' + ups.join('，');
    G.SFX.play(win ? 'win' : 'lose');
    R.log(title);
    G.Meta.checkAch().forEach(a => ui().toast('🏆 成就解锁：' + a.name));
    if (r.hope <= 0) { R.end(false); return; }
    r.threat = null;
    r.node = { type: 'result', title, text };
    r.phase = 'node';
    ui().render();
  };

  R.retreat = function () {
    const r = run(), b = R.battle;
    if (!b || (r.battleCfg && r.battleCfg.type !== 'fight')) return;
    R.battle = null;
    G.Scene.stopBattle();
    syncBattle(b);
    r.battleCfg = null;
    r.node = { type: 'result', title: '撤退', text: '你吹了声口哨，小队交替掩护着撤了回来。\n\n没有战利品，但也没有更多人受伤。' };
    r.phase = 'node';
    R.log('战斗中撤退');
    ui().render();
  };

  R.fightThreat = function () {
    const r = run(), t = r.threat; if (!t) return;
    if (t.type === 'boss') R.startBattle({ type: 'boss', title: t.title, enemies: t.enemies, scale: scaleNow(), bossScale: 0.9 + 0.09 * r.length + chapBonus() });
    else R.startBattle({ type: 'wave', title: t.title, enemies: t.enemies, scale: waveScale() });
  };
  R.fortify = function () {
    const r = run();
    if (r.scrap < 10 || r.wallHp >= R.wallMax()) return;
    r.scrap -= 10; r.wallHp = R.wallMax();
    G.SFX.play('click');
    R.log('加固围墙，围墙生命回满');
    ui().render();
  };

  // ---------- 营地 ----------
  R.weaponPrice = () => 42 + 18 * run().weaponBuys;
  R.shopPrice = it => it.key === 'weapon' ? R.weaponPrice() : it.price;
  R.buy = function (key) {
    const r = run(), it = D.SHOP.find(x => x.key === key);
    if (!it) return;
    const price = R.shopPrice(it);
    if (r.sp < price) return;
    if (key === 'hope' && r.hope >= R.hopeMax()) return;
    if (key === 'medkit' && (r.meds || 0) < 2) { ui().toast('急救箱需要 2 药品'); return; }
    r.sp -= price;
    if (key === 'food') r.food += 8;
    if (key === 'fuel') r.fuel = (r.fuel || 0) + 5;
    if (key === 'ammo') r.ammo += 6;
    if (key === 'scrap') r.scrap += 6;
    if (key === 'meds') r.meds = (r.meds || 0) + 2;
    if (key === 'medkit') { r.meds -= 2; R.healAll(0.5); }
    if (key === 'weapon') { r.atkBonus++; r.weaponBuys++; }
    if (key === 'hope') r.hope++;
    G.SFX.play('coin');
    R.log('商城：' + it.name + '（-' + price + ' SP）');
    ui().render();
  };
  R.buildReqOk = function (k) {
    const b = D.BUILDINGS[k], r = run();
    if (!b || !b.req) return true;
    return Object.keys(b.req).every(x => (r.buildings[x] || 0) >= b.req[x]);
  };
  R.buildReqText = function (k) {
    const b = D.BUILDINGS[k];
    if (!b || !b.req) return '';
    return Object.keys(b.req).map(x => D.BUILDINGS[x].name + ' Lv.' + b.req[x]).join('、');
  };
  R.buildCost = k => { const lv = run().buildings[k] || 0; return D.BUILDINGS[k].cost[lv] || null; };
  R.build = function (k) {
    const r = run(), c = R.buildCost(k);
    if (!c || !R.canPay(c) || !R.buildReqOk(k)) return;
    pay(c);
    r.buildings[k] = (r.buildings[k] || 0) + 1;
    if (k === 'wall') r.wallHp = Math.min(R.wallMax(), r.wallHp + 40);
    G.SFX.play('pick');
    R.log('建设：' + D.BUILDINGS[k].name + ' 升到 Lv.' + r.buildings[k]);
    ui().render();
  };
  R.repairWall = function () {
    const r = run();
    const cost = R.hasTech('tools') ? 8 : 10;
    if (r.scrap < cost || r.wallHp >= R.wallMax()) return;
    r.scrap -= cost; r.wallHp = R.wallMax();
    R.log('修好了围墙');
    ui().render();
  };
  R.recruit = function () {
    const r = run();
    if (r.food < 32 || r.team.length - 1 >= R.capacity()) return;
    const pool = U.shuffle(G.Meta.unlockedHeroes().filter(h => !r.team.some(x => x.id === h.id))).slice(0, 3);
    if (!pool.length) { ui().toast('附近已经没有新的幸存者了（晋升军衔可以解锁更多队员）'); return; }
    r.food -= 32;
    r.recruit = pool.map(h => h.id);
    G.S.ui.sub = 'team';
    ui().render();
  };
  R.recruitPick = function (id) {
    const r = run();
    if (!r.recruit || !r.recruit.includes(id)) return;
    r.team.push(R.newHero(id));
    r.recruit = null;
    const d = R.heroDef(id);
    R.log(d.name + ' 加入小队');
    ui().toast(d.name + ' 加入了小队！' + d.quote);
    G.SFX.play('pick');
    ui().render();
  };
  R.dismiss = function (uid) {
    const r = run();
    r.team = r.team.filter(h => h.uid !== uid || h.id === 'you');
    ui().render();
  };

  // ---------- 结束 ----------
  R.end = function (win) {
    const r = run();
    const ch = R.chapter();
    const shards = r.pomo * 2 + r.stats.waves * 4 + (win ? 20 + 10 * (ch.id - 1) : 0);
    meta().shards += shards;
    let unlockedNext = null;
    if (win) {
      const first = !meta().chapterClears[ch.id];
      meta().chapterClears[ch.id] = (meta().chapterClears[ch.id] || 0) + 1;
      const nx = D.CHAPTERS.find(c => c.id === ch.id + 1);
      if (first && nx) unlockedNext = nx;
    }
    meta().runs.unshift({ t: Date.now(), length: r.length, pomo: r.pomo, win, kills: r.stats.kills, focusMin: r.stats.focusMin, team: r.team.map(h => h.id), chapter: ch.id });
    if (meta().runs.length > 30) meta().runs.length = 30;
    r.result = { win, shards, ending: win ? R.storyText(ch.ending) : null, unlocked: unlockedNext ? unlockedNext.sub + '「' + unlockedNext.name + '」' : null };
    r.phase = 'over';
    r.threat = null; r.node = null; r.map = null;
    G.Timer.clearBreak();
    R.log(win ? D.ENEMIES[ch.boss].name + '被击败，' + ch.sub + '完成' : '希望耗尽，这次生存结束了');
    G.Meta.checkAch().forEach(a => ui().toast('🏆 成就解锁：' + a.name));
    ui().render();
  };
  R.abandon = function () {
    if (!run()) return;
    G.Timer.stop();
    R.end(false);
  };
  R.newRun = function () {
    G.S.run = null;
    G.S.ui.setup = null;
    ui().render();
  };

  R.buyTalent = function () {};

  G.Run = R;
})(window.G);
