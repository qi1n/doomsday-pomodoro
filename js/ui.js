'use strict';
(function (G) {
  const U = G.U, D = G.D, P = G.P;
  const esc = U.esc;
  const $ = id => document.getElementById(id);
  const UI = {};
  const A = {};
  const S = () => G.S;
  const run = () => G.S.run;
  const meta = () => G.S.meta;
  const R = () => G.Run;

  // ---------- 小工具 ----------
  UI.toast = function (msg) {
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    $('toastRoot').appendChild(el);
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 3000);
  };
  UI.modal = function (html, cls) {
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = '<div class="modal ' + (cls || '') + '">' + html + '</div>';
    $('modalRoot').appendChild(back);
    return { el: back, close: () => back.remove() };
  };
  UI.confirm = function (title, text, okText) {
    return new Promise(res => {
      const m = UI.modal('<h3 class="warn-t">' + esc(title) + '</h3><p class="dim">' + esc(text) + '</p><div class="btn-row end"><button data-m="no">取消</button><button class="warn" data-m="ok">' + esc(okText || '确定') + '</button></div>');
      m.el.addEventListener('click', e => {
        const b = e.target.closest('[data-m]');
        if (b) { m.close(); res(b.dataset.m === 'ok'); }
        else if (e.target === m.el) { m.close(); res(false); }
      });
    });
  };
  const img = (src, size, cls) => '<img class="px ' + (cls || '') + '" src="' + src + '" width="' + size + '" height="' + size + '" alt="">';
  const portrait = (look, size) => img(P.portrait(look), size || 32, 'portrait');
  const bar = (v, max, col, label) => '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, max ? v / max * 100 : 0)) + '%;background:' + (col || 'var(--green)') + '"></i>' + (label ? '<span>' + label + '</span>' : '') + '</div>';
  const subjName = id => { const s = G.Meta.subject(id); return s ? s.name : '未分类'; };

  // 复习 SP：大约 5 张 = 3 分，到期卡整场最多再 +1（避免连点刷分）
  function reviewSp(n, dueN) { return Math.round((n || 0) * 3 / 5) + (dueN ? 1 : 0); }

  // ---------- 答题 ----------
  UI.quiz = function (opts) {
    return new Promise(res => {
      const card = G.Cards.next(opts.subjectId, opts.exclude);
      UI.lastCard = card;
      const due = G.Cards.isDue(card);
      const subj = card.builtin ? '系统常识题（去「知识卡」页添加你自己的卡片）' : subjName(card.subj) + ' · 第 ' + card.box + ' 盒' + (due ? ' · 📅 到期复习' : '');
      const streak = opts.streak || 0;
      const m = UI.modal(
        '<h3>' + esc(opts.title || '⚡ 知识技能') + '</h3>' +
        '<div class="q-subj">' + esc(subj) + (streak >= 2 ? ' · 🔥 连对 ' + streak : '') + '</div>' +
        '<div class="q-text">' + esc(card.q) + '</div>' +
        '<div class="q-think">先在脑子里答一遍…… <b class="js-think">3</b></div>' +
        '<div class="q-ans hidden">' + esc(card.a) + '</div>' +
        '<div class="btn-row center q-show"><button class="primary" data-q="show" disabled>翻开答案</button>' + (opts.cancel ? '<button data-q="cancel">先不答</button>' : '') + '</div>' +
        '<div class="btn-row center q-grade hidden"><button data-q="bad">😵 没想起来 <kbd>1</kbd></button><button data-q="ok">🤔 有点模糊 <kbd>2</kbd></button><button class="primary" data-q="good">💡 记得 <kbd>3</kbd></button></div>' +
        '<p class="tiny dim">先想再翻。记得越牢效果越强；没想起来这张卡会更快再出现。</p>', 'quiz');
      const showBtn = m.el.querySelector('[data-q=show]');
      let left = 3, thinkIv = setInterval(() => {
        left--;
        const el = m.el.querySelector('.js-think');
        if (left <= 0) {
          clearInterval(thinkIv);
          const th = m.el.querySelector('.q-think'); if (th) th.textContent = '想好了就可以翻开';
          showBtn.disabled = false;
        } else if (el) el.textContent = left;
      }, 1000);
      const finish = q => {
        clearInterval(thinkIv);
        if (q === 'cancel') { m.close(); res(null); return; }
        UI.lastGrade = G.Cards.grade(card, q);
        if (UI.lastGrade.star) UI.toast('⭐ 「' + card.q.slice(0, 16) + '」成了五星卡' + (G.Meta.stars() % 3 === 0 ? '，知识战力 +1' : '（每 3 张五星卡 +1 知识战力）'));
        G.Meta.checkAch().forEach(a => UI.toast('🏆 成就解锁：' + a.name));
        S().save();
        G.SFX.play(q === 'good' ? 'coin' : 'click');
        m.close(); res(q);
      };
      m.el.addEventListener('click', e => {
        const b = e.target.closest('[data-q]'); if (!b || b.disabled) return;
        const q = b.dataset.q;
        if (q === 'show') {
          clearInterval(thinkIv);
          m.el.querySelector('.q-think').classList.add('hidden');
          m.el.querySelector('.q-ans').classList.remove('hidden');
          m.el.querySelector('.q-show').classList.add('hidden');
          m.el.querySelector('.q-grade').classList.remove('hidden');
          G.SFX.play('click');
          return;
        }
        finish(q);
      });
      const onKey = e => {
        if (e.key === 'Escape' && opts.cancel) { document.removeEventListener('keydown', onKey); finish('cancel'); return; }
        if (m.el.querySelector('.q-grade').classList.contains('hidden')) {
          if ((e.key === ' ' || e.key === 'Enter') && !showBtn.disabled) { e.preventDefault(); showBtn.click(); }
          return;
        }
        if (e.key === '1') finish('bad');
        if (e.key === '2') finish('ok');
        if (e.key === '3') finish('good');
      };
      document.addEventListener('keydown', onKey);
      const _close = m.close;
      m.close = () => { document.removeEventListener('keydown', onKey); clearInterval(thinkIv); _close(); };
    });
  };

  // ---------- 荣誉庆祝 ----------
  UI.celebrate = function (h) {
    let html = '<div class="celebrate">';
    if (h.rankUp) {
      html += '<div class="medal-big">' + img(P.medal(h.rankUp.i), 96) + '</div><h2>军衔晋升 · ' + esc(h.rankUp.name) + '</h2><p>' + esc(h.rankUp.desc) + '</p>';
      if (h.rankUp.hero) html += '<div class="unlock">' + portrait(h.rankUp.hero.look, 40) + '<div>新的幸存者愿意追随你：<b>' + esc(h.rankUp.hero.name) + '</b>（' + esc(h.rankUp.hero.title) + '）<br><small>' + esc(h.rankUp.hero.perkName + '：' + h.rankUp.hero.perkDesc) + '</small></div></div>';
    }
    if (h.lvUp) {
      html += '<h3 class="lvup">📚 ' + esc(h.lvUp.name) + ' 升到 Lv.' + h.lvUp.lv + ' · ' + esc(h.lvUp.title) + '</h3><p class="dim">知识战力提升，主角变得更强了。</p>';
      if (h.lvUp.post) html += '<p class="amber">' + h.lvUp.post.icon + ' ' + (h.lvUp.post.opened ? '岗位开张：' : '岗位升级：') + esc(h.lvUp.post.name) + ' Lv.' + h.lvUp.post.lv + '——' + esc(h.lvUp.post.flavor) + '</p>';
    }
    if (h.album) html += '<h3 class="lvup">📕 纪念册 · 累计 ' + h.album + ' 小时</h3><p class="dim">你从废墟里又救回了一整册人话。</p>';
    if (h.ach && h.ach.length) html += '<div class="ach-got">' + h.ach.map(a => '<div class="ach on"><span>' + a.icon + '</span><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small></div>').join('') + '</div>';
    html += '<button class="primary" data-m="ok">继续</button></div>';
    const m = UI.modal(html, 'cele');
    m.el.addEventListener('click', e => { if (e.target.closest('[data-m]')) m.close(); });
    G.SFX.play('fanfare');
    if (h.rankUp) G.SFX.speak('军衔晋升，' + h.rankUp.name);
  };

  // ---------- 顶栏 ----------
  function topbar() {
    const r = run(), rk = G.Meta.rank(), ui = S().ui;
    let html = '<button class="hud-rank" data-a="tab" data-v="honor" title="军衔 · 打开荣誉殿堂">' + img(P.medal(rk.i), 22) + '<span><b>' + esc(rk.name) + '</b><small>知识战力 ' + G.Meta.knowledgePower() + '</small></span></button>';
    if (r) {
      const pill = (icon, v, tip, extra) => '<span class="pill' + (extra ? ' pill-extra' : '') + '" title="' + tip + '">' + icon + '<b>' + v + '</b></span>';
      const hearts = '❤'.repeat(Math.max(0, r.hope)) + '<i>' + '♡'.repeat(Math.max(0, R().hopeMax() - r.hope)) + '</i>';
      const open = !!ui.pillsOpen;
      html += '<div class="pills' + (open ? ' expanded' : '') + '">' +
        pill('🍅', Math.min(r.pomo + 1, r.length) + '/' + r.length, '远征进度') +
        '<span class="pill hope" title="希望">' + hearts + '</span>' +
        pill('💠', r.sp, '生存点 SP') +
        pill('🥫', r.food, '食物') +
        pill('🪵', r.fuel || 0, '燃料') +
        pill('💧', r.water || 0, '水', true) +
        pill('🔫', r.ammo, '子弹', true) +
        pill('🔩', r.scrap, '材料', true) +
        pill('💊', r.meds || 0, '药品', true) +
        ((r.guilt || 0) > 0 ? pill('😔', r.guilt, '愧疚', true) : '') +
        (G.Meta.combo() >= 2 ? pill('🔥', G.Meta.combo(), '今日连击', true) : '') +
        '<button class="pill-more" data-a="togglePills" title="展开或收起物资">' + (open ? '«' : '···') + '</button></div>';
    }
    return html;
  }
  function tabs() {
    const ui = S().ui, t = ui.tab, due = G.Cards.dueReal().length;
    const z = Number((meta().settings && meta().settings.zoom) || 1);
    const btn = (a, v, icon, name, on, badge) => '<button class="hud-btn' + (on ? ' on' : '') + '" data-a="' + a + '" data-v="' + v + '" title="' + name + '">' + icon + '<span>' + name + '</span>' + (badge ? '<em>' + badge + '</em>' : '') + '</button>';
    return '<div class="zoom-bar" title="画面缩放 · Ctrl+滚轮">' +
      '<button data-a="zoomBy" data-v="-1" title="缩小">−</button>' +
      '<span class="zoom-lbl">' + Math.round(z * 100) + '%</span>' +
      '<button data-a="zoomBy" data-v="1" title="放大">+</button></div>' +
      btn('drawer', '', '⛺', run() ? '小队·营地' : '纪录', ui.drawer && t === 'camp') +
      btn('tab', 'cards', '🃏', '知识卡', t === 'cards', due) + btn('tab', 'honor', '🎖', '荣誉', t === 'honor') + btn('tab', 'settings', '⚙', '设置', t === 'settings') +
      btn('fullscreen', '', '⛶', document.fullscreenElement ? '退出全屏' : '全屏') + btn('zen', '', '👁', '只看画面');
  }

  // ---------- 侧栏 ----------
  function side() {
    const r = run(); if (!r) return '';
    R().ensureShape();
    const team = r.team.map(h => {
      const s = R().heroStats(h), d = R().heroDef(h.id);
      const mood = G.Meta.heroMood(h, r), line = U.pick(mood.lines);
      const tip = (h.id === 'you' ? '你的属性由「知识战力」决定：学得越多越强' : d.perkName + '：' + d.perkDesc) + '\n' + mood.name + '：' + line;
      return '<div class="member' + (h.injured ? ' injured' : '') + '" title="' + esc(tip) + '">' + portrait(s.look, 34) +
        '<div class="m-info"><div><b>' + esc(s.name) + '</b> <small>' + mood.icon + ' ' + esc(mood.name) + ' · ' + esc(s.title) + (h.id === 'you' ? '' : ' · Lv.' + h.lv) + '</small></div>' +
        bar(h.hp, s.maxHp, h.injured ? 'var(--red)' : 'var(--green)', h.injured ? '重伤' : h.hp + '/' + s.maxHp) +
        '<small class="dim mood-line">' + esc(line) + '</small></div></div>';
    }).join('') + (r.abducted ? '<div class="member abducted"><div class="m-info"><div><b>失踪 · ' + esc(r.abducted.name) + '</b></div><small class="dim">远征里追踪拖行痕迹，才有机会救回</small></div></div>' : '');
    const relics = r.relics.length ? r.relics.map(k => { const x = D.RELICS[k]; return '<span class="relic r-' + x.rar + '" title="' + esc(x.name + '：' + x.desc) + '">' + x.icon + '</span>'; }).join('') : '<span class="dim tiny">还没有遗物。专注完成后的系统奖励里可以拿到。</span>';
    const b = r.buildings;
    const builds = Object.keys(D.BUILDINGS).map(k => '<span class="bld' + (b[k] ? '' : ' off') + '" title="' + esc(D.BUILDINGS[k].name + ' Lv.' + (b[k] || 0)) + '">' + D.BUILDINGS[k].icon + (b[k] || 0) + '</span>').join('');
    const posts = G.Meta.activePosts().map(x => '<span class="post-pill" title="' + esc(x.p.flavor) + '">' + x.p.icon + ' ' + esc(x.s.name) + '·' + x.p.name + ' L' + x.lv + '</span>').join('');
    return '<section class="panel"><h3>小队 ' + (r.team.length - 1) + '/' + R().capacity() + '</h3>' + team + '</section>' + (r.phase === 'camp' ? campShop(r) : '<p class="tiny dim">商城和建设在营地待命时可用。</p>') +
      '<section class="panel"><h3>遗物</h3><div class="relics">' + relics + '</div></section>' +
      '<section class="panel"><h3>营地</h3><div class="tiny">围墙 ' + bar(r.wallHp, R().wallMax(), '#c0c0a0', r.wallHp + '/' + R().wallMax()) + '</div><div class="blds">' + builds + '</div>' +
      (r.lights ? '<p class="tiny">🔦 本局微光 ' + r.lights + ' · 残页 ' + (r.pages || 0) + '</p>' : '') +
      (posts ? '<div class="posts">' + posts + '</div>' : '') + '</section>' +
      '<section class="panel"><h3>🔥 火种柜 · 科技</h3><p class="tiny dim">火种是学过的东西留下的。点营地右侧火种柜，用分钟和材料点亮下一件器材。柜里现有 ' + (meta().sparks || []).length + ' 枚。</p>' + techLadder() + '</section>' +
      '<section class="panel"><h3>生存记录</h3><div class="log">' + (r.log.map(x => '<div>' + esc(x) + '</div>').join('') || '<div>暂无记录</div>') + '</div></section>';
  }

  // ---------- 各阶段 ----------
  function head(title, tag) { return '<div class="story-head"><h2>' + title + '</h2><small>' + (tag || '') + '</small></div>'; }

  function setupView() {
    const ui = S().ui;
    if (!ui.setup) {
      const top = D.CHAPTERS.filter(c => R().chapterUnlocked(c.id)).pop();
      const fresh = top && !meta().chapterClears[top.id] ? top.id : (ui.chapter || 1);
      ui.setup = { length: 10, picks: R().setupPicks(), pick: null, chapter: R().chapterUnlocked(fresh) ? fresh : 1, shelter: meta().settings.shelter || 'city' };
    }
    const st = ui.setup;
    if (!st.pick) st.pick = st.picks[0];
    if (!st.shelter) st.shelter = meta().settings.shelter || 'city';
    ui.chapter = st.chapter;
    const lens = [[6, '短途', '约 3 小时 · 2 次尸潮'], [10, '标准', '约 5 小时 · 3 次尸潮'], [16, '远征', '约 8 小时 · 5 次尸潮']];
    const first = !meta().sessions.length && !meta().runs.length;
    const ch = D.CHAPTERS.find(c => c.id === st.chapter);
    const intro = first ? D.STORY[0].text : ch.diary ? ch.diary[0].text : '你又一次在废墟里醒来。上一次的记忆还在——你学过的一切，都还在。\n\n系统：「知识战力已继承。选择这次远征的长度和第一位同伴。」';
    const chaps = D.CHAPTERS.map(c => {
      const ok = R().chapterUnlocked(c.id), clr = meta().chapterClears[c.id] || 0;
      return '<button class="chap' + (st.chapter === c.id ? ' on' : '') + (ok ? '' : ' lock') + '" data-a="setupChap" data-v="' + c.id + '"' + (ok ? '' : ' disabled') + '>' +
        img(P.zombieURL(c.boss, 3), 44, 'body') + '<div><small>' + c.sub + (clr ? ' · 通关 ×' + clr : '') + '</small><b>' + (ok ? esc(c.name) : '🔒 ' + esc(c.name)) + '</b>' +
        '<span>' + (ok ? esc(c.desc) : '通关' + D.CHAPTERS[c.id - 2].sub + '后解锁') + '</span></div></button>';
    }).join('');
    const shelters = (D.SHELTERS || []).map(s =>
      '<button class="chip-btn' + (st.shelter === s.id ? ' on' : '') + '" data-a="setupShelter" data-v="' + s.id + '" title="' + esc(s.desc) + '">' + s.icon + ' ' + esc(s.name) + '</button>'
    ).join('');
    return '<section class="card"><div class="brand">末日生存：<span>系统觉醒</span> <small>POMODORO ROGUELIKE</small></div>' + head(first ? '序章 · 醒来' : ch.sub + ' · ' + esc(ch.name), 'NEW RUN') +
      '<p class="story-text clamp">' + esc(intro) + '</p>' +
      '<h3 class="sub">主线章节</h3><div class="chaps">' + chaps + '</div>' +
      '<h3 class="sub">落脚营地</h3><div class="chips">' + shelters + '</div><p class="tiny dim">换天空、门前街景、墙面与地板；不影响章节敌人与剧情。</p>' +
      '<h3 class="sub">远征长度（一次远征 = 若干个番茄钟）</h3><div class="seg">' +
      lens.map(l => '<button class="' + (st.length === l[0] ? 'on' : '') + '" data-a="setupLen" data-v="' + l[0] + '"><b>' + l[1] + ' · ' + l[0] + ' 钟</b><small>' + l[2] + '</small></button>').join('') + '</div>' +
      '<h3 class="sub">选择第一位同伴</h3><div class="cards3">' + st.picks.map(id => heroCard(R().heroDef(id), 'setupPick', st.pick === id)).join('') + '</div>' +
      '<div class="btn-row"><button class="primary big" data-a="startRun">出发 →</button></div></section>';
  }
  function heroCard(d, act, on) {
    return '<button class="hero-card' + (on ? ' on' : '') + '" data-a="' + act + '" data-v="' + d.id + '">' +
      '<div class="hc-top">' + portrait(d.look, 44) + img(P.charURL(d.look, 'idle', 0, 3), 66, 'body') + '</div>' +
      '<div class="hn">' + esc(d.name) + '</div><div class="ht">' + esc(d.title) + ' · ' + D.ROLE_NAMES[d.role] + '</div>' +
      '<div class="hp">生命 ' + d.hp + ' · 攻击 ' + d.atk + ' · 速度 ' + d.spd + '</div>' +
      '<div class="hk">' + esc(d.perkName) + '：' + esc(d.perkDesc) + '</div><div class="hq">' + esc(d.quote) + '</div></button>';
  }
  function idleDrawer() {
    const m = meta(), rk = G.Meta.rank();
    return '<section class="card">' + head('纪录', 'META') +
      '<p class="tiny">累计专注 <b class="amber">' + (m.totalMin || 0) + '</b> 分钟 · 军衔「' + esc(rk.name) + '」</p>' +
      '<p class="tiny dim">学习时点家具安排岗位：水房滤水、书桌攀科技、围墙维修、炉边做简略食物。结束后按岗位发奖励。</p></section>';
  }

  function campText() {
    const st = R().diary();
    return { title: st.title, text: R().storyText(st.text) };
  }

  // 篝火夜谈：羁绊达到门槛的队员会讲自己的故事
  function storyChips(ids) {
    return '<div class="chips">' + ids.map(id => { const d = R().heroDef(id); return '<button class="chip-btn story-btn" data-a="story" data-v="' + id + '" title="听一个故事：SP +10，队员经验 +8">' + portrait(d.look, 22) + ' 听' + esc(d.name) + '讲（' + (R().storiesRead(id) + 1) + '/3）</button>'; }).join('') + '</div>';
  }
  function storyPanel() {
    const ids = R().storyPending();
    if (!ids.length) return '';
    return '<section class="card fireside">' + head('💬 篝火夜谈', 'STORIES') + storyChips(ids) + '</section>';
  }

  // 营地日记：浮在画面左上，可收起；新的一钟会自动展开
  function storyBox() {
    const r = run(); if (!r || r.phase !== 'camp') return '';
    const st = campText(), key = r.chapter + ':' + r.pomo, ids = R().storyPending();
    const open = S().ui.storyOpen === key;
    if (!open) return '<button class="story-chip book" data-a="storyFold" title="书柜">📚</button>';
    const goals = R().dayGoals();
    const morn = r.morning;
    return '<section class="story-box"><div class="sb-head"><h2>📚 书柜</h2><small>' + R().chapter().sub + '</small><button class="ghost" data-a="storyFold" title="合上书柜">合上</button></div>' +
      '<h3 class="shelf-title">' + esc(st.title) + '</h3><p class="story-text">' + esc(st.text) + '</p>' +
      (morn && !morn.dismissed && morn.id !== 'skip' ? '<p class="story-text">' + morn.icon + ' ' + esc(morn.title) + ' — ' + esc(morn.text) + '</p>' : '') +
      techLadder() +
      shelfNotes(r) +
      '<p class="tiny dim">' + esc(R().planHint()) + '</p>' +
      (goals.length ? '<div class="day-goals">' + goals.map(g => '<span class="goal-chip" title="' + esc(g.how || '') + '">' + g.icon + ' ' + esc(g.title || g.text) + '</span>').join('') + '</div>' : '') +
      (ids.length ? '<div class="fireside-line"><span class="tiny amber">💬 篝火夜谈</span>' + storyChips(ids) + '</div>' : '') + '</section>';
  }
  function showStory(id, st, idx) {
    const d = R().heroDef(id);
    const m = UI.modal('<div class="story-modal"><div class="sm-head">' + portrait(d.look, 56) + img(P.charURL(d.look, 'read', 0, 3), 66, 'body') +
      '<div><small class="dim">' + esc(d.name) + ' 的故事 · ' + (idx + 1) + '/3</small><h3>' + esc(st.title) + '</h3></div></div>' +
      '<p class="story-text">' + esc(st.text) + '</p><div class="btn-row end"><button class="primary" data-m="ok">火堆噼啪作响</button></div></div>');
    m.el.addEventListener('click', e => { if (e.target.closest('[data-m]') || e.target === m.el) m.close(); });
  }

  function nowHint() {
    const r = run();
    const board = R().missionBoard();
    const top = board.find(m => m.kind === 'quest' || m.kind === 'daily') || board[0];
    if (top) {
      if (top.done) return (top.kind === 'quest' ? '委托完成——点「领取」。' : '广播完成——点「领空投」。') + (top.how ? ' ' + top.how : '');
      return (top.how || top.line || top.title);
    }
    const nxt = R().nextTech();
    if ((r.fuel || 0) <= 0) return '点炉子。没有柴，夜里会先冻着。';
    if ((r.water || 0) <= 0) return '学习时点水房做雨水过滤。没水就会多吃一份食物。';
    if (r.wallHp < R().wallMax() * 0.5) return '墙破了。休息时点墙，今晚只补一件。';
    if (nxt && nxt.left <= 0) return '点右侧火种柜，可以装上' + nxt.def.name + '。';
    if (nxt) return '去书桌学习。火种柜下一件是' + nxt.def.name + '，还差 ' + nxt.left + ' 分钟。';
    return '去书桌学习。学完再决定加固、外出或休息。';
  }

  function missionBoardHtml() {
    const items = R().missionBoard();
    if (!items.length) return '';
    return '<div class="mission-board"><div class="mb-head">当前任务</div>' + items.map((m, i) => {
      const cls = 'mb-item' + (i === 0 ? ' primary' : '') + (m.done ? ' done' : '');
      return '<div class="' + cls + '"><div class="mb-top"><span class="mb-icon">' + m.icon + '</span><b>' + esc(m.title) + '</b>' +
        (m.progress ? '<span class="mb-prog">' + esc(m.progress) + '</span>' : '') +
        (m.done ? '<span class="mb-tag">可领</span>' : '') + '</div>' +
        (m.how ? '<p class="mb-how">' + esc(m.how) + '</p>' : (m.line ? '<p class="mb-how">' + esc(m.line) + '</p>' : '')) +
        '</div>';
    }).join('') + '</div>';
  }

  function shelfNotes(r) {
    const daily = G.Meta.dailyProgress(), w = r.weather;
    const qd = R().questDef(), q = r.quest;
    let html = '';
    if (w) html += '<p class="tiny dim">' + w.icon + ' ' + esc(w.name) + ' — ' + esc(w.flavor || '') + '</p>';
    if (!daily.d.claimed) {
      html += '<p class="tiny">' + daily.def.icon + ' <b>' + esc(daily.def.title || '今日广播') + '</b> · ' + esc(daily.def.text) +
        (daily.def.progress ? '（' + esc(daily.def.progress(daily.st)) + '）' : '') +
        (daily.ok ? ' · 可以领空投' : '') + '</p>';
      if (daily.def.how) html += '<p class="tiny dim">怎么做：' + esc(daily.def.how) + '</p>';
    }
    if (qd && q && !q.claimed) {
      html += '<p class="tiny">' + qd.icon + ' <b>委托 · ' + esc(qd.title) + '</b> ' + esc(R().questProgress()) + '</p>';
      html += '<p class="tiny dim">' + esc(qd.text) + '</p>';
      if (qd.how) html += '<p class="tiny dim">怎么做：' + esc(qd.how) + '</p>';
    }
    return html;
  }

  function campView() {
    const r = run(), set = meta().settings, ui = S().ui;
    const subj = meta().subjects.map(s => {
      const lv = G.Meta.subjLv(s.min).lv;
      return '<button class="chip-btn' + (meta().lastSubject === s.id ? ' on' : '') + '" data-a="subject" data-v="' + s.id + '" style="--c:' + s.color + '">' + esc(s.name) + ' <small>Lv.' + lv + '</small></button>';
    }).join('') + '<button class="chip-btn add" data-a="newSubject" title="添加学科">＋</button>';
    const cur = ui.focusOnce || set.focus;
    const lens = [15, 25, 30, 45, 50].map(m => '<option value="' + m + '"' + (cur === m ? ' selected' : '') + '>' + m + '</option>').join('');
    const daily = G.Meta.dailyProgress();
    let html = '';
    R().rollEncounter();
    R().rollMorning();
    R().ensureQuest();
    syncEncounter();
    const acts = [];
    const morn = r.morning;
    if (morn && !morn.dismissed && morn.id !== 'skip') acts.push('<button data-a="dismissMorning" title="' + esc(morn.text) + '">' + morn.icon + ' ' + esc(morn.title) + '</button>');
    if (r.abducted) acts.push('<span class="immersive-note" title="休息远征时可以追踪踪迹">🔦 ' + esc(r.abducted.name) + '</span>');
    if (daily.ok && !daily.d.claimed) acts.push('<button data-a="claimDaily">📦 领空投</button>');
    if (meta().crates) acts.push('<button data-a="openCrate">📦 ×' + meta().crates + '</button>');
    const qd = R().questDef(), q = r.quest;
    if (qd && q && q.done && !q.claimed) acts.push('<button class="primary" data-a="claimQuest">' + qd.icon + ' 领取委托</button>');
    else if (!q) acts.push('<button data-a="pickQuest" title="听电台/队友的委托">📡 接委托</button>');
    if (r.recruit) html += '<section class="card">' + head('招募幸存者', 'RECRUIT') + '<p class="dim tiny">傍晚，三个人站在营地门口。你手里的食物只够留下一个人。</p><div class="cards3">' + r.recruit.map(id => heroCard(R().heroDef(id), 'recruitPick', false)).join('') + '</div></section>';
    if (acts.length) html += '<div class="immersive-acts">' + acts.join('') + '</div>';
    html += missionBoardHtml();
    const sub = meta().subjects.find(s => s.id === meta().lastSubject) || meta().subjects[0];
    const needGoal = !!set.requireGoal;
    const expanded = !!ui.studyOpen || (needGoal && !(ui.goal || '').trim());
    if (!expanded) {
      return html + '<div class="study-pill"><button data-a="studyOpen" title="选学科和小目标">' + esc(sub ? sub.name : '学习') + '</button>' +
        '<button class="primary" data-a="startFocus" title="' + esc(R().focusPreview()) + '">▶ ' + cur + '</button></div>' +
        '<p class="now-hint">' + esc(nowHint()) + '</p>';
    }
    return html + '<section class="study-sheet"><div class="fb-row"><div class="chips">' + subj + '</div><button class="ghost" data-a="studyOpen" title="收起">✕</button></div>' +
      '<div class="fb-row"><input id="goalInput" maxlength="60" placeholder="' + (needGoal ? '这一钟的小目标' : '小目标，可空') + '" value="' + esc(ui.goal || '') + '">' +
      '<select data-c="focusLen" title="分钟">' + lens + '</select><button class="primary" data-a="startFocus" title="' + esc(R().focusPreview()) + '">▶</button></div>' +
      '<p class="now-hint">' + esc(nowHint()) + '</p></section>';
  }

  function planView() {
    const r = run(), hint = R().planHint(), goals = R().dayGoals();
    return '<section class="card">' + head('休息 · 怎么过？', 'PLAN') + breakBar('休息时间') +
      '<p class="story-text">专注告一段落。战争里没有白来的物资——你要决定这一段休息拿去干什么。</p>' +
      '<p class="amber tiny">' + esc(hint) + '</p>' +
      (goals.length ? '<div class="day-goals">' + goals.map(g => '<span class="goal-chip" title="' + esc(g.how || '') + '">' + g.icon + ' ' + esc(g.title || g.text) + '</span>').join('') + '</div>' : '') +
      '<div class="plan-grid">' +
      '<button class="plan-card" data-a="choosePlan" data-v="fortify"><span class="nd-icon">🧱</span><b>加固阵地</b><small>用装好的器材干一件</small><p>补墙、炖汤、压弹、放哨。这一段休息只干得了一件。</p></button>' +
      '<button class="plan-card primary-ish" data-a="choosePlan" data-v="scavenge"><span class="nd-icon">🔦</span><b>外出搜刮</b><small>分区探索 · 可能战斗</small><p>食物、材料、药品都在废墟里。风险自担。</p></button>' +
      '<button class="plan-card" data-a="choosePlan" data-v="rest"><span class="nd-icon">🛏</span><b>营地休整</b><small>回血 · 几乎无物资</small><p>有时候活下去的节奏，就是老实睡觉。</p></button>' +
      '</div>' +
      '<div class="btn-row"><button class="ghost" data-a="endBreak">提前结束休息</button></div></section>';
  }

  // 营地经营（放在侧栏）
  function campShop(r) {
    const sub = S().ui.sub || 'shop';
    const st2 = k => sub === k ? ' on' : '';
    let html = '<section class="panel shop-panel"><div class="subtabs"><button class="' + st2('shop') + '" data-a="sub" data-v="shop">商城</button><button class="' + st2('build') + '" data-a="sub" data-v="build">建设</button><button class="' + st2('tech') + '" data-a="sub" data-v="tech">科技·学习</button><button class="' + st2('team') + '" data-a="sub" data-v="team">招募</button></div>';
    if (sub === 'shop') {
      html += D.SHOP.map(it => {
        const p = R().shopPrice(it);
        let dis = r.sp < p || (it.key === 'hope' && r.hope >= R().hopeMax());
        if (it.key === 'medkit' && (r.meds || 0) < 2) dis = true;
        return '<div class="row"><div>' + esc(it.name) + '<small>' + esc(it.desc) + '</small></div><span class="price">' + p + ' SP</span><button data-a="buy" data-v="' + it.key + '"' + (dis ? ' disabled' : '') + '>买</button></div>';
      }).join('');
    } else if (sub === 'build') {
      html += '<p class="tiny dim">加固阵地：有前置的建筑要先解锁。学习换不来罐头，但能让你少浪费材料。</p>';
      html += Object.keys(D.BUILDINGS).map(k => {
        const b = D.BUILDINGS[k], lv = r.buildings[k] || 0, c = R().buildCost(k), ok = R().buildReqOk(k);
        const req = !ok ? '需要 ' + R().buildReqText(k) : esc(b.desc(lv + 1));
        return '<div class="row' + (ok ? '' : ' lock') + '"><div>' + b.icon + ' ' + esc(b.name) + ' <small class="dim">Lv.' + lv + '/3</small><small>' + req + '</small></div><span class="price">' + (c ? R().costText(c) : '已满级') + '</span><button data-a="build" data-v="' + k + '"' + (!c || !ok || !R().canPay(c) ? ' disabled' : '') + '>' + (lv ? '升' : '建') + '</button></div>';
      }).join('');
      html += '<div class="row"><div>🔨 修补围墙<small>围墙 ' + r.wallHp + '/' + R().wallMax() + '，回满</small></div><span class="price">' + (R().hasTech('tools') ? 8 : 10) + ' 材料</span><button data-a="repair"' + (r.scrap < (R().hasTech('tools') ? 8 : 10) || r.wallHp >= R().wallMax() ? ' disabled' : '') + '>修</button></div>';
    } else if (sub === 'tech') {
      const mins = meta().totalMin || 0;
      html += '<p class="tiny dim">累计专注 <b>' + mins + '</b> 分钟。点亮一件要花材料和 1 枚火种。营地右侧火种柜是同一棵科技树。</p>';
      html += D.SHELTER_TECH.map(t => {
        const on = R().hasTech(t.id);
        const ready = mins >= t.min;
        const payOk = R().canPay(t.cost);
        const sparkOk = (meta().sparks || []).length > 0;
        const cost = R().costText(t.cost) + ' · 1 火种';
        const need = ready ? cost : ('还需 ' + (t.min - mins) + ' 分钟 · ' + cost);
        return '<div class="row' + (on ? '' : ready ? '' : ' lock') + '"><div>' + t.icon + ' ' + esc(t.name) + ' <small class="dim">' + esc(t.floor || '') + '</small><small>' + esc(t.desc) + (t.craft ? ' 学习时可以做「' + esc(t.craft.name) + '」。' : '') + '</small></div><span class="price">' + (on ? '已装上' : esc(need)) + '</span><button data-a="tech" data-v="' + t.id + '"' + (on || !ready || !payOk || !sparkOk ? ' disabled' : '') + '>' + (on ? '✓' : '装') + '</button></div>';
      }).join('');
    } else {
      const full = r.team.length - 1 >= R().capacity();
      html += '<div class="row"><div>招募幸存者<small>' + (full ? '营地住满了，先在建设里加帐篷' : '三个人来到营地门口，三选一——多一张嘴') + '</small></div><span class="price">32 食物</span><button data-a="recruit"' + (r.food < 32 || full || r.recruit ? ' disabled' : '') + '>抽</button></div>';
      if (r.recruit) html += '<p class="tiny amber">← 在左边选一个人留下</p>';
      const locked = D.HEROES.filter(h => h.rank > G.Meta.rank().i);
      if (locked.length) html += '<p class="tiny dim">还有 ' + locked.length + ' 位幸存者没出现。下一位在军衔「' + esc(D.RANKS[locked[0].rank].name) + '」时加入（多专注就能晋升）。</p>';
    }
    return html + '</section>';
  }

  function techLadder() {
    const n = D.SHELTER_TECH.filter(t => R().hasTech(t.id)).length;
    const nxt = R().nextTech();
    if (!nxt) return '<p class="tiny amber">器材齐了（' + n + '/' + D.SHELTER_TECH.length + '）。学习时可以同时安排几件活。</p>';
    const ready = nxt.left <= 0;
    return '<p class="tiny dim">上下拖画面看楼层 · 器材 ' + n + '/' + D.SHELTER_TECH.length + ' · 下一件 ' + nxt.def.icon + ' ' + esc(nxt.def.name) + '（' + esc(nxt.def.floor || '') + '）' +
      (ready ? ' · 分钟够了，点右侧火种柜，花 1 枚火种装上' : ' · 再学 ' + nxt.left + ' 分钟') + '</p>';
  }

  function workshopView() {
    const r = run();
    const jobs = R().workshopJobs();
    const rows = jobs.map(j => {
      const cost = j.cost && Object.keys(j.cost).length ? R().costText(j.cost) : '不花材料';
      return '<button class="choice" data-a="workshop" data-v="' + j.id + '"' + (j.ready ? '' : ' disabled') + '><b>' + j.icon + ' ' + esc(j.name) + '</b><small>' + esc(j.desc) + ' · ' + esc(cost) + (j.ready ? '' : ' · ' + esc(j.why || '现在做不了')) + '</small></button>';
    }).join('');
    return '<section class="card">' + head('加固阵地', 'WORKSHOP') + breakBar('休息时间') +
      '<p class="story-text">小队没有出门。这一段休息只干得了一件事——用已经装上的东西，把家撑到下一夜。</p>' +
      '<p class="tiny dim">围墙 ' + r.wallHp + '/' + R().wallMax() + ' · 食物 ' + r.food + ' · 燃料 ' + (r.fuel || 0) + ' · 材料 ' + r.scrap + ' · 弹药 ' + r.ammo + ' · 药品 ' + (r.meds || 0) + '</p>' +
      techLadder() + rows +
      '<div class="btn-row"><button class="ghost" data-a="backPlan">← 换一件事做</button></div></section>';
  }

  function craftBar() {
    const t = S().timer;
    const slots = R().choreSlots();
    const picked = t.chores || [];
    const left = Math.max(0, slots - picked.length);
    return '<div class="chore-line"><span class="tiny dim">边学边干活 · 还能安排 ' + left + '/' + slots + ' 件，再点一次取消</span><div class="chips">' +
      R().choreList().map(c => {
        const on = picked.indexOf(c.id) >= 0;
        const cost = c.cost && Object.keys(c.cost).length ? ' · ' + R().costText(c.cost) : '';
        return '<button class="chip-btn' + (on ? ' on' : '') + '" data-a="chore" data-v="' + c.id + '" title="' + esc(c.desc) + '">' + c.icon + ' ' + esc(c.name) + cost + '</button>';
      }).join('') + '</div></div>';
  }

  function focusView() {
    const t = S().timer, line = U.pick(D.FOCUS_LINES);
    return '<section class="card focus-card"><div class="fc-row"><span class="fc-subj">📚 ' + esc(subjName(t.subjectId)) + (t.goal ? ' · ' + esc(t.goal) : '') + (meta().settings.strict ? ' · 严格' : '') + '</span>' +
      '<div class="progress"><i class="js-progress"></i></div>' +
      (t.paused ? '<button class="primary" data-a="resume">继续</button>' : '<button data-a="pause">暂停</button>') +
      '<button class="ghost" data-a="ambient" title="切换专注环境音">' + G.Ambient.KINDS[meta().settings.ambient || 'off'] + '</button>' +
      '<button class="ghost" data-a="abandon">放弃</button>' + (meta().settings.debug ? '<button class="ghost" data-a="skip">快进 →</button>' : '') + '</div>' +
      craftBar() +
      '<p class="focus-line" id="focusLine">' + (t.paused ? '⏸ 已暂停：暂停累计超过 30 分钟，这一钟会作废' : esc(line)) + '</p></section>';
  }

  function reflectView() {
    const r = run(), info = r.focusInfo || {}, q = S().ui.quality || 2;
    const qb = (v, t) => '<button class="' + (q === v ? 'on' : '') + '" data-a="quality" data-v="' + v + '">' + t + '</button>';
    return '<section class="card">' + head('✓ 专注完成', 'REFLECT') +
      '<p class="dim">📚 ' + esc(subjName(info.subjectId)) + (info.goal ? ' · 目标：' + esc(info.goal) : '') + (info.distractions ? ' · 分心 ' + info.distractions + ' 次' : '') + (info.combo >= 2 ? ' · 🔥 今日 ' + info.combo + ' 连击' : '') + '</p>' +
      (info.chores && info.chores.length ? '<p class="tiny amber">这一钟还做了：' + info.chores.map(esc).join(' · ') + '</p>' : '') +
      (info.missed || info.awayMin ? '<p class="warn-line">⚠ ' + (info.missed ? '抽查 ' + info.missed + '/' + info.checks + ' 次没有应答' : '') + (info.missed && info.awayMin ? '，' : '') + (info.awayMin ? '离开页面约 ' + info.awayMin + ' 分钟' : '') +
        '：这一钟只计入 <b>' + info.honorMinutes + '</b> / ' + info.minutes + ' 分钟学习记录' + (info.missed ? '，今日连击中断' : '') + '。</p>' : '') +
      '<label class="label">这一钟学到了什么？<small>会记进「学习日志」，写下来有额外 SP</small></label>' +
      '<textarea id="rfNote" rows="3" maxlength="1500" placeholder="一句话也行，例如：搞懂了二次函数顶点式的推导"></textarea>' +
      '<div class="ai-line"><button class="ai-btn" data-a="aiReflect">🤖 让 AI 把这段笔记变成知识卡</button><span class="tiny dim" id="aiRfInfo">' + (info.aiCards ? '已加入 ' + info.aiCards + ' 张 AI 知识卡' : G.AI.ready() ? '笔记写得越具体，卡片越好' : '还没配置 AI，会先用离线规则拆分') + '</span></div>' +
      (info.goal ? '<label class="label">🎯 小目标「' + esc(info.goal) + '」完成了吗？<small>完成 +' + R().GOAL_SP[2] + ' SP，完成一部分 +' + R().GOAL_SP[1] + ' SP</small></label><div class="seg g-seg">' +
        [[0, '❌ 没完成'], [1, '🔸 完成一部分'], [2, '✅ 完成了']].map(([v, t]) => '<button class="' + ((S().ui.goalDone || 0) === v ? 'on' : '') + '" data-a="goalDone" data-v="' + v + '">' + t + '</button>').join('') + '</div>' : '') +
      '<label class="label">专注状态如何？</label><div class="seg q-seg">' + qb(1, '😵 走神较多') + qb(2, '🙂 还不错') + qb(3, '🔥 心流') + '</div>' +
      '<details class="mk-card"><summary>＋ 顺手做一张知识卡（之后会在战斗里考你）</summary><input id="rfQ" maxlength="200" placeholder="问题，例如：persevere 是什么意思？"><input id="rfA" maxlength="200" placeholder="答案，例如：坚持不懈"></details>' +
      '<div class="btn-row"><button class="primary big" data-a="submitReflect">领取奖励 →</button></div></section>';
  }

  function rewardView() {
    const r = run(), rw = r.reward;
    const gains = rw.gains.map(g => '<div class="gain"><span>' + esc(g[0]) + '</span><b>+' + g[1] + '</b></div>').join('');
    const h = rw.honor;
    let honor = h.min ? '<div class="honor-line">📚 ' + esc(h.subj) + ' +' + h.min + ' 分钟学习经验' + (h.full && h.min < h.full ? '<span class="dim">（应得 ' + h.full + '，在岗存疑的部分不计）</span>' : '') + '</div>'
      : '<div class="honor-line dim">' + (h.missed && h.missed >= h.checks && h.full ? '抽查全部没有应答，这一钟不计入学习记录' : '试玩快进不计入荣誉') + '</div>';
    if (h.lvUp) honor += '<div class="honor-line up">⬆ ' + esc(h.lvUp.name) + ' Lv.' + h.lvUp.lv + ' · ' + esc(h.lvUp.title) + (h.lvUp.post ? ' · ' + h.lvUp.post.icon + h.lvUp.post.name : '') + '</div>';
    if (h.kpGain) honor += '<div class="honor-line up">⚔ 知识战力 +' + h.kpGain + '</div>';
    if (h.rankUp) honor += '<div class="honor-line up">🎖 军衔晋升：' + esc(h.rankUp.name) + '</div>';
    if (h.nohit) honor += '<div class="honor-line up">🛡 完美守夜' + (h.nohitN >= 2 ? ' ×' + h.nohitN : '') + ' · 未损坏残页收入火种柜</div>';
    if (h.album) honor += '<div class="honor-line up">📕 纪念册解锁：累计 ' + h.album + ' 小时</div>';
    (h.ach || []).forEach(a => { honor += '<div class="honor-line up">🏆 ' + esc(a.name) + '</div>'; });
    const opts = rw.options.map((o, i) => {
      let icon, name, desc, cls = '';
      if (o.type === 'relic') { const x = D.RELICS[o.key]; icon = x.icon; name = x.name; desc = x.desc; cls = 'r-' + x.rar; }
      else { icon = o.icon; name = o.name; desc = o.desc; }
      return '<button class="reward ' + cls + '" data-a="pickReward" data-v="' + i + '"><div class="rw-icon">' + icon + '</div><b>' + esc(name) + '</b><small>' + esc(desc) + '</small>' + (o.type === 'relic' ? '<em>' + D.RAR_NAMES[D.RELICS[o.key].rar] + '遗物</em>' : '') + '</button>';
    }).join('');
    return '<section class="card">' + head('系统结算', 'REWARD') +
      '<div class="two"><div><h3 class="sub">生存点</h3>' + gains + '<div class="gain total"><span>合计</span><b>+' + rw.total + ' SP</b></div></div>' +
      '<div><h3 class="sub">荣誉</h3>' + honor + '<h3 class="sub">营地运转</h3>' + rw.upkeep.map(u => '<div class="tiny">' + esc(u) + '</div>').join('') + '</div></div>' +
      '<h3 class="sub">选择一项系统奖励</h3><div class="rewards">' + opts + '</div>' +
      (rw.teaser ? '<div class="teaser">📖 下一钟的日记 ·《' + esc(rw.teaser.title) + '》<span>' + esc(rw.teaser.line.slice(0, 34).replace(/[。！？…，、,.!?」]+$/, '')) + '……</span></div>' : '') + '</section>';
  }

  function breakBar(title) {
    const t = S().timer;
    return '<div class="break-bar"><span>☀ ' + title + '</span>' + (t.mode === 'break' ? '<b class="js-timer">' + U.fmt(G.Timer.remaining()) + '</b>' : '<b class="dim">休息已结束</b>') + '</div>';
  }

  function mapView() {
    const r = run();
    const nodes = (r.map || []).map((n, i) => '<button class="node n-' + n.type + (n.zoneRisk >= 3 ? ' danger' : '') + (n.type === 'rescue' ? ' rescue' : '') + '" data-a="node" data-v="' + i + '"><div class="nd-icon">' + n.icon + '</div><b>' + esc(n.place) + '</b><small>' + esc(n.name) + ' · ' + esc(n.risk) + '</small><p>' + esc(n.desc) + '</p></button>').join('');
    return '<section class="card">' + head('外出搜刮', 'EXPEDITION') + breakBar('休息时间') +
      '<p class="dim">选一个分区出发。风险越高，东西越好，也越容易打起来。</p>' +
      '<div class="nodes">' + nodes + '</div>' +
      '<div class="btn-row"><button data-a="stay">⛺ 改留营地（回复较低）</button><button class="ghost" data-a="endBreak">提前结束休息</button></div></section>';
  }

  function nodeView() {
    const r = run(), n = r.node;
    let html = '<section class="card">' + head(esc(n.title), n.type === 'merchant' ? 'TRADE' : n.type === 'survivor' ? 'SURVIVOR' : n.type === 'library' ? 'LIBRARY' : n.type === 'class' ? 'CLASS' : 'EVENT') + breakBar('远征中');
    html += '<p class="story-text">' + esc(n.type === 'event' ? R().eventText(n.text) : n.text) + '</p>';
    if (n.type === 'event') {
      const ev = R().EVENTS.find(e => e.id === n.ev);
      html += ev.opts.map((o, i) => '<button class="choice' + (o.quiz ? ' quiz-c' : '') + '" data-a="evOpt" data-v="' + i + '"' + (o.can && !o.can(r) ? ' disabled' : '') + '>' + esc(o.t) + '</button>').join('');
    } else if (n.type === 'survivor') {
      html += '<div class="cards3">' + n.picks.map(id => heroCard(R().heroDef(id), 'survivor', false)).join('') + '</div><button class="choice" data-a="survivor" data-v="">各自珍重，不带人走</button>';
    } else if (n.type === 'merchant') {
      html += n.items.map((it, i) => '<div class="row' + (it.sold ? ' locked' : '') + '"><div>' + esc(it.name) + (it.desc ? '<small>' + esc(it.desc) + '</small>' : '') + '</div><span class="price">' + R().costText(it.cost) + '</span><button data-a="mBuy" data-v="' + i + '"' + (it.sold || !R().canPay(it.cost) ? ' disabled' : '') + '>' + (it.sold ? '已售' : '换') + '</button></div>').join('') +
        '<div class="btn-row"><button class="primary" data-a="continue">离开</button></div>';
    } else if (n.type === 'library') {
      html += '<div class="btn-row"><button class="primary" data-a="libraryQuiz">📖 回答知识卡</button><button class="ghost" data-a="continue">离开</button></div>';
    } else if (n.type === 'class') {
      html += '<div class="btn-row"><button class="primary" data-a="classReview">🎓 复习 3 张</button><button class="ghost" data-a="continue">离开</button></div>';
    } else html += '<button class="choice" data-a="continue">继续</button>';
    return html + '</section>';
  }

  function battleView() {
    const r = run(), b = R().battle, cfg = r.battleCfg || {};
    const g = b ? b.gauge : 0;
    return '<section class="card battle-card"><div class="battle-hud"><b class="bt-title">⚔ ' + esc(cfg.title || '战斗') + '</b><span>🔫 <b id="bAmmo">' + r.ammo + '</b></span>' +
      '<div class="gauge" title="队友每次行动都会充能。满了以后答对知识卡：全体伤害并治疗队友"><i id="bGauge" style="width:' + g + '%"></i><span>知识技能</span></div>' +
      '<button id="bSkill" class="primary" data-a="skill"' + (g < 100 ? ' disabled' : '') + '>⚡ 释放（答一张知识卡）</button>' +
      '<button data-a="speed">速度 ×' + (meta().settings.speed || 1) + '</button>' +
      (cfg.type === 'fight' ? '<button class="ghost" data-a="retreat">撤退</button>' : '') + '</div>' +
      '<div class="blog" id="bLog"></div></section>';
  }

  function restView() {
    return '<section class="card rest-card"><div class="fc-row">' + breakBar('休息') +
      '<button class="ghost" data-a="restReview" title="大约 5 张 = 3 SP">🃏</button><button class="primary" data-a="endBreak">回到书桌</button></div></section>';
  }

  function threatView() {
    const r = run(), t = r.threat;
    const kinds = [...new Set(t.enemies)];
    return '<section class="card threat">' + head('⚠ ' + esc(t.title), t.type === 'boss' ? 'FINAL' : 'WARNING') + breakBar('长休息') +
      '<p class="story-text">' + esc(t.text) + '</p>' +
      '<div class="enemy-row">' + kinds.map(k => '<div class="enemy">' + img(P.zombieURL(k, 3), G.Combat.isBoss(k) ? 72 : 54, 'body') + '<small>' + D.ENEMIES[k].name + ' ×' + t.enemies.filter(x => x === k).length + '</small></div>').join('') + '</div>' +
      (t.type === 'wave' ? '<p class="dim">围墙 ' + r.wallHp + '/' + R().wallMax() + ' · 子弹 ' + r.ammo + '</p>' : '<p class="dim">子弹 ' + r.ammo + ' · 希望 ' + r.hope + '</p>') +
      '<div class="btn-row"><button class="warn big" data-a="fightThreat">' + (t.type === 'boss' ? '决战！' : '守住营地！') + '</button>' +
      (t.type === 'wave' ? '<button data-a="fortify"' + (r.scrap < 10 || r.wallHp >= R().wallMax() ? ' disabled' : '') + '>加固围墙（10 材料，回满）</button>' : '') + '</div></section>';
  }

  function overView() {
    const r = run(), res = r.result, ch = R().chapter();
    return '<section class="card">' + head(res.win ? ch.sub + '完成 · ' + esc(ch.name) : '这次生存结束了', res.win ? 'VICTORY' : 'GAME OVER') +
      '<p class="story-text">' + esc(res.win ? (res.ending || R().storyText(ch.ending)) : '希望耗尽了。小队散落在城市各处。\n\n但系统没有关闭。你学过的每一分钟都被记录了下来——下一次醒来，你会更强。') + '</p>' +
      (res.unlocked ? '<div class="unlock-line">🔓 新章节解锁：<b>' + esc(res.unlocked) + '</b></div>' : '') +
      '<div class="stat-grid"><div><b>' + r.pomo + '</b><small>完成番茄钟</small></div><div><b>' + r.stats.focusMin + '</b><small>专注分钟</small></div><div><b>' + r.stats.kills + '</b><small>击杀</small></div><div><b>+' + res.shards + '</b><small>记忆碎片</small></div></div>' +
      '<div class="btn-row"><button class="primary big" data-a="newRun">开始新的生存</button><button data-a="tab" data-v="honor">去荣誉殿堂看看</button></div></section>';
  }

  function campTab() {
    const r = run();
    if (!r) return '<div class="col-main">' + setupView() + '</div>';
    const views = { camp: campView, focus: focusView, reflect: reflectView, reward: rewardView, plan: planView, workshop: workshopView, map: mapView, node: nodeView, battle: battleView, resting: restView, threat: threatView, over: overView };
    return '<div class="col-main">' + (views[r.phase] || campView)() + '</div>';
  }

  // ---------- 知识卡 ----------
  function cardsTab() {
    const ui = S().ui, st = G.Cards.stats();
    const sid = ui.cardSubj || meta().lastSubject;
    const opts = meta().subjects.map(s => '<option value="' + s.id + '"' + (s.id === sid ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('');
    const filter = ui.cardFilter || '';
    const list = G.Cards.list(filter).slice().reverse();
    const stars = n => '★'.repeat(n) + '<span class="dim">' + '☆'.repeat(5 - n) + '</span>';
    return '<div class="layout cols"><section class="card">' + head('🃏 知识卡 · 边学边打', 'FLASHCARDS') +
      '<p class="dim">战斗里的「知识技能」和远征里的「系统抽查」，都会从这里抽题。卡片按记忆程度分为 5 盒：答对升一盒，复习间隔变长；答错回到第 1 盒。</p>' +
      '<div class="stat-grid"><div><b>' + st.total + '</b><small>卡片总数</small></div><div><b class="amber">' + st.due + '</b><small>今天该复习</small></div>' + st.boxes.map((n, i) => '<div><b>' + n + '</b><small>第 ' + (i + 1) + ' 盒</small></div>').join('') + '</div>' +
      '<div class="btn-row"><button class="primary" data-a="review"' + (st.total ? '' : ' disabled') + '>开始复习' + (st.due ? '（' + st.due + ' 张到期）' : '') + '</button></div></section>' +
      '<section class="card"><h3 class="sub">添加卡片</h3><div class="form-row"><select id="cSubj" data-c="cardSubj">' + opts + '</select></div>' +
      '<input id="cQ" maxlength="200" placeholder="问题 / 正面"><input id="cA" maxlength="200" placeholder="答案 / 背面">' +
      '<div class="btn-row"><button class="primary" data-a="addCard">添加</button></div>' +
      '<details><summary>批量导入（每行一张：问题 | 答案）</summary><textarea id="cBulk" rows="6" placeholder="abandon | 放弃\npersevere | 坚持不懈\n勾股定理 | a²+b²=c²"></textarea><button data-a="bulkCard">导入到当前学科</button></details></section>' +
      '<section class="card ai-card">' + head('🤖 AI 出题 · 笔记变卡片', 'AI') +
      '<p class="tiny dim">把课堂笔记、课本段落、单词表贴进来，AI 会整理成问答卡，加入前你可以逐张修改。' + (G.AI.ready() ? '当前模型：' + esc(G.AI.cfg().model) : '还没配置 AI 接口（去<a href="#" data-a="tab" data-v="settings">设置</a>里填），现在会用离线规则拆分「术语：解释」格式的内容。') + '</p>' +
      '<textarea id="aiText" rows="6" maxlength="6000" placeholder="例如：\n光合作用：植物利用光能把二氧化碳和水合成有机物，并释放氧气。\n叶绿体是光合作用的场所……">' + esc(ui.aiText || '') + '</textarea>' +
      '<div class="btn-row"><button data-a="aiNotes">📓 用最近的学习笔记</button><select id="aiN">' + [5, 10, 15].map(n => '<option value="' + n + '"' + ((ui.aiN || 10) === n ? ' selected' : '') + '>' + n + ' 张</option>').join('') + '</select>' +
      '<button class="primary" data-a="aiGen">生成知识卡（加入上面选的学科）</button></div></section>' +
      '<section class="card"><div class="row-head"><h3 class="sub">全部卡片</h3><select data-c="cardFilter"><option value="">全部学科</option>' + meta().subjects.map(s => '<option value="' + s.id + '"' + (filter === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></div>' +
      (list.length ? list.map(c => '<div class="row card-row"><div><b>' + esc(c.q) + '</b><small>' + esc(c.a) + '</small></div><span class="tiny">' + esc(subjName(c.subj)) + '<br>' + stars(c.box) + '</span><button class="ghost" data-a="delCard" data-v="' + c.id + '">删</button></div>').join('') : '<p class="dim">还没有卡片。专注结束时也可以顺手做一张。</p>') +
      '</section></div>';
  }

  // ---------- 荣誉殿堂 ----------
  function honorTab() {
    const m = meta(), rk = G.Meta.rank(), td = G.Meta.today();
    const h = Math.floor(m.totalMin / 60), mm = m.totalMin % 60;
    const days = G.Meta.heatmap(17);
    const lvl = v => v <= 0 ? 0 : v < 30 ? 1 : v < 75 ? 2 : v < 150 ? 3 : 4;
    const heat = days.map(d => '<i class="h' + lvl(d.min) + '" title="' + d.k + '：' + d.min + ' 分钟"></i>').join('');
    const subj = m.subjects.map(s => {
      const L = G.Meta.subjLv(s.min), po = G.Meta.post(s);
      return '<div class="subj-row"><span class="dot" style="background:' + s.color + '"></span><input class="subj-name" data-c="subjName" data-v="' + s.id + '" value="' + esc(s.name) + '" maxlength="12">' +
        '<b>Lv.' + L.lv + '</b><small>' + G.Meta.subjTitle(L.lv) + (po.lv ? ' · ' + po.p.icon + po.p.name + po.lv : '') + '</small>' + bar(L.into, L.span, s.color) + '<span class="subj-h">' + U.fmtMin(s.min) + '</span>' +
        '<button class="ghost" data-a="delSubject" data-v="' + s.id + '" title="删除学科">×</button></div>';
    }).join('');
    const ach = G.Meta.ACH.map(a => { const got = m.achievements[a.id]; return '<div class="ach' + (got ? ' on' : '') + '" title="' + esc(a.desc) + '"><span>' + (got ? a.icon : '🔒') + '</span><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small></div>'; }).join('');
    const sub = S().ui.hsub || 'study';
    const tabs = '<div class="subtabs honor-tabs">' + [['study', '📖 学习记录'], ['ach', '🏆 成就 ' + Object.keys(m.achievements).length + '/' + G.Meta.ACH.length], ['camp', '⛺ 营地档案']]
      .map(([k, n]) => '<button class="' + (sub === k ? 'on' : '') + '" data-a="hsub" data-v="' + k + '">' + n + '</button>').join('') + '</div>';
    if (sub === 'ach') return tabs + '<section class="card"><div class="ach-grid">' + ach + '</div></section>';
    if (sub === 'camp') return tabs + campArchive();

    const notes = m.sessions.slice().sort((a, b) => b.t - a.t).slice(0, 60);
    const dayMin = {};
    notes.forEach(s => { const k = U.dateLabel(s.t); dayMin[k] = (dayMin[k] || 0) + s.min; });
    const color = id => { const s = G.Meta.subject(id); return s ? s.color : '#888'; };
    let lastDay = '';
    const journal = notes.map(s => {
      const day = U.dateLabel(s.t), dh = day !== lastDay ? '<div class="j-day"><span>' + day + '</span><small>' + U.fmtMin(dayMin[day]) + '</small></div>' : '';
      lastDay = day;
      return dh + '<div class="j-row"><span class="tiny dim">' + U.hhmm(s.t) + '</span><span class="tag" style="--c:' + color(s.subj) + '">' + esc(subjName(s.subj)) + '</span><span class="j-note">' + (s.note ? esc(s.note) : '<span class="dim">' + (s.goal ? '🎯 ' + esc(s.goal) : '（没有写笔记）') + '</span>') + (s.goal && s.note ? ' <span class="dim">· 🎯 ' + esc(s.goal) + '</span>' : '') + (s.gd === 2 ? ' ✅' : s.gd === 1 ? ' 🔸' : '') + '</span><span class="j-min">' + ['', '😵', '🙂', '🔥'][s.q] + ' ' + s.min + "'</span></div>";
    }).join('') || '<p class="dim">完成第一次专注后，这里会开始记录你的学习轨迹。</p>';
    const week = days.slice(-7), wMax = Math.max(60, ...week.map(d => d.min)), wSum = week.reduce((a, d) => a + d.min, 0);
    const WD = ['一', '二', '三', '四', '五', '六', '日'];
    const bars = week.map(d => '<div class="wk-col" title="' + d.k + '：' + d.min + ' 分钟"><small>' + (d.min ? d.min : '') + '</small><i style="height:' + Math.round(d.min / wMax * 100) + '%"></i><span>' + WD[d.dow] + '</span></div>').join('');
    return tabs +
      '<section class="card honor-top"><div class="medal-big">' + img(P.medal(rk.i), 64) + '</div><div class="hh-info"><small class="dim">当前军衔</small><h2>' + esc(rk.name) + '</h2>' +
      (rk.next ? bar(rk.pct, 1, 'var(--amber)', '距「' + esc(rk.next.name) + '」还差 ' + rk.toNext + ' 分钟') : '<p class="amber">已达最高军衔</p>') + '</div>' +
      '<div class="stat-grid"><div><b>' + h + '<small>h</small>' + mm + '<small>m</small></b><small>累计专注</small></div><div><b>' + U.fmtMin(td.min) + '</b><small>今日 · ' + td.count + ' 钟</small></div><div><b>' + U.fmtMin(wSum) + '</b><small>近 7 天</small></div><div><b>' + G.Meta.streak() + '</b><small>连续打卡（天）</small></div><div><b class="amber">' + G.Meta.knowledgePower() + '</b><small>知识战力</small></div></div></section>' +
      '<div class="honor-cols"><div class="mcol">' +
      '<section class="card"><h3 class="sub">学科</h3>' + subj + '<div class="form-row"><input id="newSubj" maxlength="12" placeholder="新学科，例如：德语 / 日语"><button data-a="addSubject">＋ 添加</button></div>' +
      '<p class="tiny dim">知识战力 = 各学科（等级 − 1）之和 + 军衔 × 2，决定主角在末日里有多强。</p></section>' +
      '<section class="card"><h3 class="sub">近 7 天 · 每天专注分钟</h3><div class="wk">' + bars + '</div></section>' +
      '<section class="card"><h3 class="sub">学习热力图 · 近 17 周</h3><div class="heat">' + heat + '</div><div class="heat-legend tiny dim">少 <i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i> 多</div></section>' +
      '</div><div class="mcol"><section class="card"><h3 class="sub">学习日志 · ' + m.sessions.length + ' 次专注</h3><div class="journal">' + journal + '</div></section></div></div>';
  }

  function campArchive() {
    const m = meta(), rk = G.Meta.rank();
    const runs = m.runs.slice(0, 10).map(x => '<div class="row"><div>' + (x.win ? '👑 通关' : '💀 失败') + ' · ' + (x.chapter ? D.CHAPTERS[x.chapter - 1].sub + ' · ' : '') + x.length + ' 钟远征<small>' + U.dateLabel(x.t) + ' · 完成 ' + x.pomo + ' 钟 · 击杀 ' + x.kills + '</small></div><span>' + x.team.map(id => id === 'you' ? '' : img(P.portrait(R().heroDef(id).look), 20, 'portrait')).join('') + '</span></div>').join('') || '<p class="dim">还没有完成过一局。</p>';
    const heroes = D.HEROES.map(d => {
      const ok = d.rank <= rk.i, read = R().storiesRead(d.id);
      return '<button class="hero-mini' + (ok ? '' : ' lock') + '"' + (ok ? ' data-a="heroInfo" data-v="' + d.id + '"' : ' disabled') + ' title="' + esc(ok ? d.name + ' · 点击查看档案' : '军衔「' + D.RANKS[d.rank].name + '」解锁') + '">' +
        (ok ? portrait(d.look, 32) : '<span class="q">?</span>') + '<small>' + (ok ? esc(d.name) : D.RANKS[d.rank].name) + '</small>' + (ok ? '<i class="bond-dots">' + '●'.repeat(read) + '○'.repeat(3 - read) + '</i>' : '') + '</button>';
    }).join('');
    const chaps = D.CHAPTERS.map(c => {
      const ok = R().chapterUnlocked(c.id), clr = m.chapterClears[c.id] || 0;
      return '<div class="chap-row' + (ok ? '' : ' lock') + '">' + img(P.zombieURL(c.boss, 3), 40, 'body') + '<div><b>' + c.sub + ' · ' + esc(c.name) + '</b><small>' + (clr ? '✔ 已通关 ' + clr + ' 次' : ok ? '进行中' : '🔒 未解锁') + ' · BOSS：' + D.ENEMIES[c.boss].name + '</small></div></div>';
    }).join('');
    return '<div class="honor-cols"><div class="mcol">' +
      '<section class="card"><h3 class="sub">主线进度</h3><div class="chap-list">' + chaps + '</div></section>' +
      '<section class="card"><h3 class="sub">幸存者名册（晋升军衔解锁 · 点头像看个人故事）</h3><div class="hero-grid">' + heroes + '</div></section>' +
      '<section class="card"><h3 class="sub">远征记录</h3>' + runs + '</section></div></div>';
  }

  // ---------- 设置 ----------
  function settingsTab() {
    const m = meta(), s = m.settings, L = m.profile.look;
    const sel = (k, arr, unit) => '<select data-c="set" data-v="' + k + '">' + arr.map(v => '<option value="' + v + '"' + (s[k] === v ? ' selected' : '') + '>' + v + ' ' + unit + '</option>').join('') + '</select>';
    const tog = (k, label) => '<label class="tog"><input type="checkbox" data-c="tog" data-v="' + k + '"' + (s[k] ? ' checked' : '') + '> ' + label + '</label>';
    const sw = (key, arr) => '<div class="swatches">' + arr.map(c => '<button class="sw' + (L[key] === c ? ' on' : '') + '" style="background:' + c + '" data-a="look" data-v="' + key + ':' + c + '"></button>').join('') + '</div>';
    const opt = (key, names) => '<div class="chips">' + names.map((n, i) => '<button class="chip-btn' + (L[key] === i ? ' on' : '') + '" data-a="look" data-v="' + key + ':' + i + '">' + n + '</button>').join('') + '</div>';
    return '<div class="layout cols">' +
      '<section class="card">' + head('角色 · 捏一个你', 'PROFILE') + '<div class="profile">' +
      '<div class="pf-preview">' + img(P.portrait(L), 72, 'portrait') + img(P.charURL(Object.assign({}, L, { wpn: 'pistol' }), 'idle', 0, 4), 88, 'body') + img(P.charURL(Object.assign({}, L, { wpn: 'pistol' }), 'study', 0, 4), 88, 'body') + img(P.charURL(Object.assign({}, L, { wpn: 'pistol' }), 'cheer', 1, 4), 88, 'body') + '</div>' +
      '<div class="pf-form"><label class="label">名字</label><input data-c="profileName" maxlength="8" value="' + esc(m.profile.name) + '">' +
      '<label class="label">发型</label>' + opt('hs', D.HAIR_STYLES) + '<label class="label">发色</label>' + sw('hair', D.HAIRS) +
      '<label class="label">肤色</label>' + sw('skin', D.SKINS) + '<label class="label">上衣</label>' + sw('cloth', D.CLOTHS) +
      '<label class="label">裤子</label>' + sw('pants', ['#3a3a5a', '#2a2a2a', '#4a5a7a', '#5a4a3a', '#6a6a6a', '#3a5a4a']) +
      '<label class="label">配饰</label>' + opt('acc', D.ACCS) + '</div></div>' +
      '<h3 class="sub">衣柜 · 用学习换来的服装</h3><div class="wardrobe">' + D.OUTFITS.map(o => {
        const ok = o.ok(m), on = (L.outfit || '') === o.id;
        return '<button class="outfit' + (on ? ' on' : '') + (ok ? '' : ' lock') + '" data-a="outfit" data-v="' + o.id + '" title="' + esc(ok ? o.name : '解锁条件：' + o.hint) + '">' +
          img(P.charURL(Object.assign({}, L, { outfit: o.id, wpn: '' }), 'idle', 0, 3), 54, 'body') + '<b>' + (ok ? '' : '🔒 ') + esc(o.name) + '</b><small>' + esc(o.hint) + '</small></button>';
      }).join('') + '</div></section>' +
      aiSettings() +
      '<section class="card">' + head('营地外观', 'SHELTER') +
      '<p class="tiny dim">十二种落脚：大楼、学校、工厂、医院、雾港、军垒、密林、星落、地铁、礼拜堂、市集、图书馆；「跟随章节」跟主线走。局内改了立刻换景。</p>' +
      '<div class="chips">' + (D.SHELTERS || []).map(sh =>
        '<button class="chip-btn' + ((s.shelter || 'city') === sh.id ? ' on' : '') + '" data-a="setShelter" data-v="' + sh.id + '" title="' + esc(sh.desc) + '">' + sh.icon + ' ' + esc(sh.name) + '</button>'
      ).join('') + '</div></section>' +
      '<section class="card">' + head('番茄钟', 'TIMER') +
      '<div class="form-grid"><span>专注时长</span>' + sel('focus', [15, 25, 30, 45, 50], '分钟') + '<span>短休息</span>' + sel('short', [3, 5, 10], '分钟') + '<span>长休息（尸潮/决战前）</span>' + sel('long', [10, 15, 20, 30], '分钟') +
      '<span>专注环境音</span><select data-c="setStr" data-v="ambient">' + Object.keys(G.Ambient.KINDS).map(k => '<option value="' + k + '"' + (s.ambient === k ? ' selected' : '') + '>' + G.Ambient.KINDS[k] + '</option>').join('') + '</select>' +
      '<span>环境音音量</span><select data-c="set" data-v="ambVol">' + [[1, '小'], [2, '中'], [3, '大']].map(v => '<option value="' + v[0] + '"' + (s.ambVol === v[0] ? ' selected' : '') + '>' + v[1] + '</option>').join('') + '</select>' +
      '<span>在岗抽查</span><select data-c="setStr" data-v="presence">' + [['off', '关闭'], ['soft', '温和：每 25 分钟 1 次'], ['strict', '严格：每 12 分钟 1 次']].map(v => '<option value="' + v[0] + '"' + (s.presence === v[0] ? ' selected' : '') + '>' + v[1] + '</option>').join('') + '</select></div>' +
      '<p class="tiny dim">在岗抽查：专注中途会随机亮起一个「我在」按钮（有提示音和桌面通知），5 分钟内点一下就行。没应答的那部分时间不计入学习记录，今日连击也会中断。暂停累计超过 30 分钟，这一钟作废。</p>' +
      '<p class="tiny dim">全屏奇遇会按「距上次学习隔了多久」触发：勤学多好运，荒废多坏运。日后可能加入摄像头姿势检测，判断你是否真的在学——现在先用专注记录与抽查。</p>' +
      tog('ritual', '开始前的 3 秒仪式（倒数、坐下、点灯）') + tog('calm', '专注时自动隐藏界面（动一下鼠标就会出现）') +
      tog('requireGoal', '开始专注前必须写小目标') +
      tog('recall', '有到期知识卡时，开钟前先提示复习') +
      tog('sound', '音效') + tog('voice', '语音播报「学习结束，加点成功」') + tog('notify', '桌面通知（切到别的窗口时提醒，抽查时也会用到）') +
      tog('strict', '严格模式：专注时离开页面超过 10 秒记为分心，离开的时间不计入学习记录（如果要用别的软件学习就别开）') +
      tog('debug', '试玩模式：显示「快进」按钮（快进的专注不计入荣誉）') + '</section>' +
      '<section class="card">' + head('存档', 'DATA') +
      '<p class="dim tiny">存档版本 ' + S().SCHEMA + '。进度保存在这个浏览器里，旧档缺的字段会在打开时补上，不会换掉这一局。换电脑前先导出。导入会补齐缺项，并停掉正在走的计时。</p>' +
      '<div class="btn-row"><button data-a="export">导出存档</button><label class="btn">导入存档<input type="file" accept=".json" data-c="import" hidden></label>' +
      (run() ? '<button class="ghost" data-a="abandonRun">放弃当前这局</button>' : '') + '<button class="ghost danger" data-a="resetAll">清空全部数据</button></div></section>' +
      '<section class="card">' + head('原版', 'LEGACY') + '<p class="dim tiny">女朋友最初做的单文件版本保存在 legacy 文件夹里，<a href="legacy/末日生存系统.html" target="_blank">点这里打开原版</a>。</p></section></div>';
  }

  function aiSettings() {
    const c = G.AI.cfg(), pre = G.AI.PRESETS.find(p => p.id === c.preset) || G.AI.PRESETS[0];
    const served = /^https?:/.test(location.protocol);
    return '<section class="card">' + head('🤖 AI 学习助手', 'AI') +
      '<p class="dim tiny">填好以后，可以在「知识卡」页和专注结束时，让 AI 把笔记整理成知识卡。支持所有 OpenAI 兼容接口。' +
      'API Key 只保存在这台电脑的浏览器里，<b>不会</b>跟着存档导出。</p>' +
      (served ? '' : '<p class="tiny amber">⚠ 现在是直接双击打开的网页，很多 AI 服务会拦截这种请求。建议用「启动游戏.bat」打开（它会帮你转发请求）。</p>') +
      '<div class="form-grid ai-form"><span>服务商</span><select data-c="aiPreset">' + G.AI.PRESETS.map(p => '<option value="' + p.id + '"' + (p.id === c.preset ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select>' +
      '<span>接口地址</span><input data-c="aiField" data-v="base" value="' + esc(c.base) + '" placeholder="https://.../v1">' +
      '<span>模型</span><input data-c="aiField" data-v="model" value="' + esc(c.model) + '" placeholder="模型名称">' +
      '<span>API Key</span><input type="password" data-c="aiField" data-v="key" value="' + esc(c.key) + '" placeholder="' + (c.preset === 'ollama' ? '本地 Ollama 不需要' : 'sk-...') + '" autocomplete="off"></div>' +
      '<div class="btn-row"><button data-a="aiTest">测试连接</button>' + (pre.site ? '<a class="btn ghost" href="' + pre.site + '" target="_blank" rel="noopener">去申请 Key ↗</a>' : '') + '<span class="tiny dim" id="aiTestOut"></span></div></section>';
  }

  // AI 生成的卡片先预览，可改可删，确认后再加入
  UI.cardPreview = function (cards, subjectId, note) {
    return new Promise(res => {
      const rows = cards.map((c, i) => '<div class="pv-row"><input type="checkbox" checked data-i="' + i + '"><div><input class="pv-q" value="' + esc(c.q) + '"><input class="pv-a" value="' + esc(c.a) + '"></div></div>').join('');
      const m = UI.modal('<h3>🤖 生成了 ' + cards.length + ' 张卡片 · ' + esc(subjName(subjectId)) + '</h3>' + (note ? '<p class="tiny amber">' + esc(note) + '</p>' : '') +
        '<p class="tiny dim">AI 也会出错，加入前看一眼：可以直接改文字，取消勾选的不会加入。</p><div class="pv-list">' + rows + '</div>' +
        '<div class="btn-row end"><button data-m="no">不要了</button><button class="primary" data-m="ok">加入选中的卡片</button></div>', 'wide');
      m.el.addEventListener('click', e => {
        const b = e.target.closest('[data-m]'); if (!b) return;
        let n = 0;
        if (b.dataset.m === 'ok') {
          m.el.querySelectorAll('.pv-row').forEach(row => {
            if (!row.querySelector('input[type=checkbox]').checked) return;
            if (G.Cards.add(subjectId, row.querySelector('.pv-q').value, row.querySelector('.pv-a').value)) n++;
          });
          if (n) { meta().stats.aiCards = (meta().stats.aiCards || 0) + n; G.Meta.checkAch().forEach(a => UI.toast('🏆 成就解锁：' + a.name)); S().save(); }
        }
        m.close(); res(n);
      });
    });
  };
  async function makeCards(text, subjectId, n) {
    text = (text || '').trim();
    if (text.length < 4) { UI.toast('先写点笔记内容吧'); return 0; }
    let cards, note = '';
    if (G.AI.ready()) {
      const wait = UI.modal('<div class="center"><h3>🤖 AI 正在出题……</h3><p class="dim">通常需要 5～20 秒</p><div class="spinner"></div></div>');
      try { cards = await G.AI.genCards({ text, subject: subjName(subjectId), n }); }
      catch (e) { cards = G.AI.offlineSplit(text, n); note = 'AI 出错了：' + e.message + (cards.length ? '。下面是离线规则拆出来的卡片。' : ''); }
      wait.close();
    } else {
      cards = G.AI.offlineSplit(text, n);
      note = '还没配置 AI，下面是按「术语：解释」规则拆出来的。去设置里填上 AI 接口，效果会好很多。';
    }
    if (!cards.length) { UI.toast(note || '没拆出卡片：试试「术语：解释」这种一行一条的格式'); return 0; }
    const added = await UI.cardPreview(cards, subjectId, note);
    if (added) UI.toast('加入了 ' + added + ' 张知识卡');
    return added;
  }

  // 两栏瀑布流：每张卡片放进当前较矮的一栏
  function masonry(el) {
    if (el.clientWidth < 900) return;
    const cards = [...el.children];
    el.classList.add('masonry');
    const cols = [0, 1].map(() => { const d = document.createElement('div'); d.className = 'mcol'; el.appendChild(d); return d; });
    cards.forEach(c => (cols[0].offsetHeight <= cols[1].offsetHeight ? cols[0] : cols[1]).appendChild(c));
  }

  // ---------- 渲染 ----------
  const SHEETS = { cards: ['🃏 知识卡', cardsTab], honor: ['🎖 荣誉殿堂', honorTab], settings: ['⚙ 设置', settingsTab] };
  function keepScroll(el, key, fn) {
    const top = el.dataset.view === key ? el.scrollTop : 0;
    fn(); el.dataset.view = key; el.scrollTop = top;
  }

  UI.render = function () {
    const ui = S().ui, r = run();
    if (!SHEETS[ui.tab]) ui.tab = 'camp';
    $('topbar').innerHTML = topbar();
    $('tabs').innerHTML = tabs();
    const keepGoal = $('goalInput') ? $('goalInput').value : null;
    if (keepGoal != null) ui.goal = keepGoal;
    const phase = r ? r.phase : 'setup';
    const main = $('main');
    main.className = 'dock dock-' + phase;
    keepScroll(main, phase, () => { main.innerHTML = campTab(); });
    $('story').innerHTML = storyBox();
    const sh = SHEETS[ui.tab], sheet = $('sheet'), body = $('sheetBody');
    sheet.classList.toggle('hidden', !sh);
    if (sh) {
      $('sheetTitle').textContent = sh[0];
      keepScroll(sheet, ui.tab, () => { body.innerHTML = sh[1](); body.querySelectorAll('.layout.cols').forEach(masonry); });
    } else body.innerHTML = '';
    $('side').innerHTML = '<div class="drawer-head"><b>' + (r ? '⛺ 小队 · 营地' : '📒 纪录') + '</b><button class="ghost" data-a="drawer" title="收起（Esc）">✕</button></div>' + (r ? side() : idleDrawer());
    const open = !!ui.drawer && !sh;
    $('side').classList.toggle('open', open);
    document.body.classList.toggle('drawer-open', open);
    document.body.classList.toggle('sheet-open', !!sh);
    document.body.classList.toggle('calm', phase === 'focus' && !!meta().settings.calm && !sh);
    G.Scene.sync();
    if (G.Scene.fit) G.Scene.fit();
    UI.updateTimer();
    UI.stageHud();
    UI.presence();
    syncEncounter();
    S().save();
  };

  UI.presence = function () {
    const el = $('presence'); if (!el) return;
    const c = G.Timer.pendingCheck();
    el.classList.toggle('hidden', !c);
    if (c) el.innerHTML = '🔔 系统抽查<b>我在，继续学习</b><small>5 分钟内没有应答，这段时间不计入学习记录</small>';
  };
  UI.notice = function (title, text) {
    const m = UI.modal('<h3 class="warn-t">' + esc(title) + '</h3><p class="story-text">' + esc(text) + '</p><div class="btn-row end"><button class="primary" data-m="ok">知道了</button></div>');
    m.el.addEventListener('click', e => { if (e.target.closest('[data-m]')) m.close(); });
  };

  UI.stageHud = function () {
    const r = run(), el = $('stageHud'); if (!el) return;
    if (!r) { el.className = 'hud-center'; el.textContent = ''; return; }
    const label = { camp: '营地', focus: '专注中', reflect: '结算中', reward: '结算中', map: '远征', node: '远征', battle: '战斗', resting: '休息', threat: '警报', over: r.result && r.result.win ? '黎明' : '结束' }[r.phase] || '';
    el.className = 'hud-center' + (r.phase === 'focus' ? ' focus' : '');
    el.innerHTML = (r.phase === 'camp' ? '' : '<span>' + label + '</span>') + '<b class="js-timer-hud"></b>';
  };

  UI.updateTimer = function () {
    const t = S().timer, rem = G.Timer.remaining();
    const txt = t.mode ? U.fmt(rem) : '';
    document.querySelectorAll('.js-timer').forEach(e => { e.textContent = txt || '00:00'; });
    document.querySelectorAll('.js-timer-hud').forEach(e => { e.textContent = txt; });
    document.querySelectorAll('.js-progress').forEach(e => { e.style.width = (t.total ? (1 - rem / t.total) * 100 : 0) + '%'; });
    document.title = t.mode === 'focus' ? '🍅 ' + txt + ' · 专注中' : t.mode === 'break' ? '☀ ' + txt + ' · 休息' : '末日生存：系统觉醒';
  };

  UI.battleEvent = function (ev) {
    const b = R().battle; if (!b) return;
    const ammo = $('bAmmo'); if (ammo) ammo.textContent = run().ammo;
    const g = $('bGauge'); if (g) { g.style.width = b.gauge + '%'; g.parentElement.classList.toggle('ready', b.gauge >= 100 && !b.over); }
    const sk = $('bSkill'); if (sk) { sk.disabled = b.gauge < 100 || b.over; sk.classList.toggle('pulse', b.gauge >= 100 && !b.over); }
    if (b.gaugeReady) { b.gaugeReady = false; UI.toast('⚡ 知识技能就绪——答一张卡，立刻出手'); G.SFX.play('bell'); }
    const name = uid => { const u = b.units.find(x => x.uid === uid); return u ? u.name : '?'; };
    let line = '';
    if (ev.t === 'atk') line = name(ev.src) + ' → ' + name(ev.tgt) + '：' + ev.hits.map(h => h.dmg + (h.crit ? '（暴击）' : '')).join(' + ') + (ev.hits.some(h => h.kill) ? ' ✝' : '') + (ev.boom ? ' 💥 爆炸！' : '');
    if (ev.t === 'atk' && ev.drain) line += ' 🩸 吸血 +' + ev.drain.amt;
    if (ev.t === 'heal') line = name(ev.src) + (ev.src === ev.hits[0].uid ? ' 给自己注射药剂 +' : ' 治疗 ' + name(ev.hits[0].uid) + ' +') + ev.hits[0].amt;
    if (ev.t === 'aoe') line = name(ev.src) + ' 猛击全场！';
    if (ev.t === 'summon') line = name(ev.src) + ' 召唤了援军！';
    if (ev.t === 'skill') line = '⚡ 知识技能（' + { good: '完美', ok: '一般', bad: '勉强' }[ev.grade] + '）：全体 ' + (ev.hits[0] ? ev.hits[0].dmg : 0) + ' 伤害' + (ev.heals.length ? '，全队治疗' : '');
    if (!line) return;
    const log = $('bLog');
    if (log) { const d = document.createElement('div'); d.textContent = line; log.prepend(d); while (log.children.length > 2) log.lastChild.remove(); }
  };

  // ---------- 操作 ----------
  A.tab = v => { const ui = S().ui; ui.tab = ui.tab === v ? 'camp' : v; G.SFX.play('click'); UI.render(); };
  A.drawer = () => { const ui = S().ui; ui.drawer = ui.tab !== 'camp' ? true : !ui.drawer; ui.tab = 'camp'; G.SFX.play('click'); UI.render(); };
  A.storyFold = () => { const r = run(), ui = S().ui, key = r ? r.chapter + ':' + r.pomo : ''; ui.storyOpen = ui.storyOpen === key ? '' : key; UI.render(); };
  A.studyOpen = () => { S().ui.studyOpen = !S().ui.studyOpen; UI.render(); };
  A.fullscreen = () => {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    if (p && p.catch) p.catch(() => UI.toast('浏览器不允许全屏，可以按 F11'));
  };
  A.zen = () => { document.body.classList.add('zen'); UI.toast('点击任意位置或按 Esc 恢复界面'); };
  A.sub = v => { S().ui.sub = v; UI.render(); };
  A.hsub = v => { S().ui.hsub = v; UI.render(); $('sheet').scrollTop = 0; };
  A.subject = v => { meta().lastSubject = v; UI.render(); };
  // 进入仪式：3 秒倒数，主角走到书桌前坐下、点灯，然后才开始计时
  let ritual = null;
  A.startFocus = async () => {
    if (ritual) return;
    const g = $('goalInput'), ui = S().ui, goal = g ? g.value.trim() : (ui.goal || '').trim();
    if (meta().settings.requireGoal && !goal) {
      UI.toast('先写一个小目标，再开始专注');
      if (g) g.focus();
      return;
    }
    // B: 到期复习门闩
    if (meta().settings.recall !== false) {
      const due = G.Cards.dueReal();
      if (due.length) {
        const ok = await UI.confirm('先复习到期卡？', '有 ' + due.length + ' 张按记忆曲线该复习的卡。先复习最多 3 张再开钟，学过的才记得住。', '先复习');
        if (ok) {
          const seen = []; let streak = 0;
          for (let i = 0; i < Math.min(3, due.length); i++) {
            const gr = await UI.quiz({ title: '到期复习 ' + (i + 1) + '/' + Math.min(3, due.length), subjectId: meta().lastSubject, cancel: true, exclude: seen, streak });
            if (!gr) break;
            seen.push(UI.lastCard.id);
            streak = gr === 'good' ? streak + 1 : 0;
            meta().stats.reviewsToday = (meta().stats.reviewsToday || 0) + 1;
            R().tickQuest({ card: 1 });
          }
          UI.toast('到期复习完毕，可以开始专注了');
          UI.render();
          return;
        }
      }
    }
    const min = ui.focusOnce || meta().settings.focus;
    ui.goal = ''; ui.focusOnce = 0;
    G.SFX.play('click');
    if (!meta().settings.ritual) { G.Timer.startFocus(min, goal); return; }
    const el = $('ritual'), steps = ['3', '2', '1'];
    const sub = '📚 ' + esc(subjName(meta().lastSubject)) + (goal ? ' · ' + esc(goal) : '') + ' · ' + min + ' 分钟';
    const show = (n, cls) => { el.innerHTML = '<div class="rt-num ' + (cls || '') + '">' + n + '</div><div class="rt-sub">' + sub + '</div><div class="rt-tip">点击跳过</div>'; };
    document.body.classList.add('ritual-on');
    el.classList.remove('hidden');
    G.Scene.ritual = performance.now(); G.Scene.litOnce = false;
    const go = () => {
      clearInterval(ritual.iv); ritual = null;
      el.classList.add('hidden'); document.body.classList.remove('ritual-on');
      G.Scene.ritual = null;
      G.Timer.startFocus(min, goal);
    };
    let k = 0;
    show(steps[0]); G.SFX.play('tick');
    ritual = { go, iv: setInterval(() => {
      k++;
      if (k < 3) { show(steps[k]); G.SFX.play('tick'); }
      else if (k === 3) { show('开始', 'go'); G.SFX.play('lamp'); }
      else go();
    }, 900) };
  };
  A.ritualSkip = () => { if (ritual) ritual.go(); };
  A.confirm = () => G.Timer.confirm();
  A.claimDaily = () => {
    const got = G.Meta.claimDaily();
    if (!got) return UI.toast('还没完成或已经领过了');
    UI.toast(got.def.icon + ' 广播任务完成！空投箱 +' + got.crates);
    G.SFX.play('coin'); UI.render();
  };
  A.openCrate = () => {
    const got = G.Meta.openCrate();
    if (!got) return UI.toast('没有可开的箱子');
    const r = run();
    if (r) G.Meta.applyPostGive(got.give, r);
    else {
      // 无远征时把 SP 记入碎片感：直接忽略资源，只收火种
    }
    const lines = Object.keys(got.give).map(k => (D.RES_NAMES[k] || k) + ' +' + got.give[k]).join(' · ');
    UI.notice(got.box.icon + ' 打开了' + got.box.name, (r ? lines : '物资需要在远征中开箱才能入库') + '\n火种柜收入：' + (D.SPARK_KINDS[got.spark.kind] || {}).icon + ' ' + got.spark.label);
    G.SFX.play('coin'); UI.render();
  };
  A.pickQuest = () => {
    const c = R().pickQuest();
    if (!c) return UI.toast('现在没有新委托');
    UI.toast(c.icon + ' 接到委托：' + c.title);
    UI.render();
  };
  A.claimQuest = () => {
    const got = R().claimQuest();
    if (!got) return;
    let msg = got.def.icon + ' ' + got.def.title + ' · ' + got.lines.join(' · ');
    if (got.next) msg += ' · 新委托：' + got.next.title;
    UI.toast(msg);
    G.SFX.play('fanfare'); UI.render();
  };
  A.libraryQuiz = () => R().libraryQuiz();
  A.classReview = () => R().classReview();
  A.useLen = (v, el) => {
    const n = Number(v);
    if (el.dataset.once) S().ui.focusOnce = n; else { meta().settings.focus = n; S().ui.focusOnce = 0; }
    G.SFX.play('click'); UI.render();
  };
  A.ambient = () => {
    const s = meta().settings, ks = Object.keys(G.Ambient.KINDS);
    s.ambient = ks[(ks.indexOf(s.ambient) + 1) % ks.length];
    G.Timer.ambient(true); UI.render();
  };
  A.pause = () => { G.Timer.pause(); UI.render(); };
  A.resume = () => { G.Timer.resume(); UI.render(); };
  A.abandon = async () => { if (await UI.confirm('放弃这一钟？', '这一钟不会有任何奖励，也不会计入学习记录。', '放弃')) G.Timer.abandon(); };
  A.skip = () => G.Timer.skip();
  A.quality = v => { S().ui.quality = Number(v); document.querySelectorAll('.q-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); };
  A.goalDone = v => { S().ui.goalDone = Number(v); document.querySelectorAll('.g-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); };
  A.submitReflect = () => R().submitReflect(($('rfNote') || {}).value, S().ui.quality || 2, (($('rfQ') || {}).value || '').trim(), (($('rfA') || {}).value || '').trim(), S().ui.goalDone || 0);
  A.pickReward = v => R().pickReward(Number(v));
  A.node = v => R().chooseNode(Number(v));
  A.stay = () => R().stay();
  A.choosePlan = v => R().choosePlan(v);
  A.workshop = v => R().doWorkshop(v);
  A.backPlan = () => { const r = run(); if (r && r.phase === 'workshop') { r.phase = 'plan'; UI.render(); } };
  A.evOpt = v => R().eventOpt(Number(v));
  A.mBuy = v => R().merchantBuy(Number(v));
  A.survivor = v => R().survivorPick(v);
  A.continue = () => R().continueNode();
  A.endBreak = () => G.Timer.endBreakNow();
  A.fightThreat = () => R().fightThreat();
  A.fortify = () => R().fortify();
  A.retreat = () => R().retreat();
  A.speed = (v, el) => { const s = meta().settings; s.speed = s.speed >= 3 ? 1 : s.speed + 1; el.textContent = '速度 ×' + s.speed; S().save(); };
  A.skill = async () => {
    const b = R().battle; if (!b || b.gauge < 100 || b.over) return;
    G.Scene.pauseBattle(true);
    const grade = await UI.quiz({ title: '⚡ 知识技能 · 答对就释放', subjectId: meta().lastSubject });
    G.Scene.pauseBattle(false);
    if (!grade || R().battle !== b || b.over) return;
    G.Scene.queueSkill(G.Combat.skill(b, grade));
    const sk = $('bSkill'); if (sk) sk.disabled = true;
    const g = $('bGauge'); if (g) g.style.width = '0%';
  };
  A.restReview = async () => {
    let n = 0, dueN = 0, streak = 0, best = 0;
    const r = run();
    const seen = [];
    for (let i = 0; i < 5; i++) {
      const g = await UI.quiz({ title: '休息复习 ' + (i + 1) + '/5', subjectId: meta().lastSubject, cancel: true, exclude: seen, streak });
      if (!g || !run() || run() !== r) break;
      seen.push(UI.lastCard.id);
      if (UI.lastGrade && UI.lastGrade.due) dueN++;
      streak = g === 'good' ? streak + 1 : 0;
      best = Math.max(best, streak);
      n++;
    }
    const sp = reviewSp(n, dueN);
    if (sp) r.sp += sp;
    if (n) UI.toast('复习 ' + n + ' 张，SP +' + sp + (best >= 3 ? ' · 连对 ' + best + ' 🔥' : '') + '（约 5 张 = 3 分）');
    UI.render();
  };
  A.buy = v => R().buy(v);
  A.build = v => R().build(v);
  A.tech = v => R().unlockTech(v);
  A.craft = v => R().craft(v);
  A.chore = v => R().toggleChore(v);
  A.repair = () => R().repairWall();
  A.dismissMorning = () => R().dismissMorning();
  A.dismissEncounter = () => R().dismissEncounter();

  function syncEncounter() {
    const el = $('encounter'), r = run();
    if (!el) return;
    const enc = r && r.encounter && !r.encounter.dismissed ? r.encounter : null;
    if (!enc) {
      el.classList.add('hidden');
      document.body.classList.remove('encounter-on');
      return;
    }
    el.classList.remove('hidden');
    document.body.classList.add('encounter-on');
    const bg = $('encBg');
    if (bg) bg.style.backgroundImage = 'url("' + enc.img + '?v=1")';
    const tag = $('encTag');
    if (tag) { tag.textContent = enc.tone === 'good' ? '难得的好运' : '不好的一天'; tag.className = 'enc-tag ' + (enc.tone || 'bad'); }
    if ($('encTitle')) $('encTitle').textContent = enc.title;
    if ($('encText')) $('encText').textContent = enc.text;
    if ($('encResult')) $('encResult').textContent = enc.result || '';
  }
  A.recruit = () => R().recruit();
  A.recruitPick = v => R().recruitPick(v);
  A.setupLen = v => { S().ui.setup.length = Number(v); UI.render(); };
  A.setupPick = v => { S().ui.setup.pick = v; UI.render(); };
  A.setupChap = v => { const id = Number(v); if (!R().chapterUnlocked(id)) return; S().ui.setup.chapter = id; S().ui.chapter = id; G.SFX.play('click'); UI.render(); };
  A.setupShelter = v => {
    if (!(D.SHELTERS || []).some(s => s.id === v)) return;
    S().ui.setup.shelter = v; meta().settings.shelter = v; G.SFX.play('click'); S().save(); UI.render();
  };
  A.togglePills = () => { S().ui.pillsOpen = !S().ui.pillsOpen; $('topbar').innerHTML = topbar(); };
  A.zoomBy = dir => {
    const steps = [0.75, 1, 1.25, 1.5, 2];
    const cur = Number((meta().settings && meta().settings.zoom) || 1);
    let i = steps.findIndex(z => Math.abs(z - cur) < 0.01);
    if (i < 0) i = 1;
    i = Math.max(0, Math.min(steps.length - 1, i + Number(dir)));
    meta().settings.zoom = steps[i];
    S().save();
    if (G.Scene && G.Scene.fit) G.Scene.fit();
    $('tabs').innerHTML = tabs();
    G.SFX.play('click');
  };
  A.setShelter = v => {
    if (!(D.SHELTERS || []).some(s => s.id === v)) return;
    meta().settings.shelter = v;
    if (run()) run().shelter = v;
    G.SFX.play('click'); S().save(); UI.render();
  };
  A.startRun = () => { const st = S().ui.setup; R().startRun(st.length, st.pick, st.chapter, st.shelter); };
  A.story = v => {
    const idx = R().storiesRead(v), st = R().readStory(v);
    if (!st) return;
    G.SFX.play('chime');
    UI.render();
    showStory(v, st, idx);
  };
  A.heroInfo = v => {
    const d = R().heroDef(v); if (!d) return;
    const bond = R().bond(v), read = R().storiesRead(v), steps = D.BOND_STEPS, next = steps.find(s => s > bond);
    const stories = (D.HERO_STORIES[v] || []).map((st, i) => i < read
      ? '<details class="hs-story"><summary>📖 ' + esc(st.title) + '</summary><p class="story-text">' + esc(st.text) + '</p></details>'
      : '<div class="hs-story lock">' + (bond >= steps[i] ? '💬 已解锁，带 ' + esc(d.name) + ' 出征时在营地篝火边听' : '🔒 羁绊 ' + steps[i] + ' 解锁') + '</div>').join('');
    const m = UI.modal('<div class="story-modal"><div class="sm-head">' + portrait(d.look, 56) + img(P.charURL(d.look, 'idle', 0, 3), 66, 'body') +
      '<div><h3>' + esc(d.name) + ' <small class="dim">' + esc(d.title) + ' · ' + D.ROLE_NAMES[d.role] + '</small></h3><p class="tiny">' + esc(d.perkName + '：' + d.perkDesc) + '</p><p class="tiny dim">' + esc(d.quote) + '</p></div></div>' +
      '<label class="label">羁绊 ' + bond + (next ? ' · 下一个故事在 ' + next : ' · 已满') + '<small>带着 TA 每完成一个番茄钟 +1</small></label>' + bar(next ? bond : 1, next || 1, 'var(--amber)') +
      stories + '<div class="btn-row end"><button class="primary" data-m="ok">关闭</button></div></div>');
    m.el.addEventListener('click', e => { if (e.target.closest('[data-m]') || e.target === m.el) m.close(); });
  };
  A.outfit = v => {
    const o = D.OUTFITS.find(x => x.id === v); if (!o) return;
    if (!o.ok(meta())) { UI.toast('🔒 ' + o.name + '：' + o.hint); return; }
    meta().profile.look.outfit = v; G.SFX.play('pick'); UI.render();
  };
  A.aiReflect = async () => {
    const r = run(), info = r && r.focusInfo; if (!info) return;
    const el = $('rfNote'), n = await makeCards(el ? el.value : '', info.subjectId || meta().lastSubject, 5);
    if (!n || run() !== r) return;
    info.aiCards = (info.aiCards || 0) + n;
    const out = $('aiRfInfo'); if (out) out.textContent = '已加入 ' + info.aiCards + ' 张 AI 知识卡（领取奖励时有 SP 加成）';
  };
  A.aiNotes = () => {
    const sid = ($('cSubj') || {}).value;
    const notes = meta().sessions.filter(s => s.note && (!sid || s.subj === sid)).sort((a, b) => b.t - a.t).slice(0, 8).map(s => s.note.trim());
    if (!notes.length) { UI.toast('这个学科还没有学习笔记'); return; }
    const t = $('aiText'); if (t) t.value = notes.join('\n');
  };
  A.aiGen = async (v, el) => {
    const t = $('aiText'), sid = $('cSubj').value, n = Number(($('aiN') || {}).value || 10);
    S().ui.aiText = t.value; S().ui.aiN = n; S().ui.cardSubj = sid;
    el.disabled = true;
    const added = await makeCards(t.value, sid, n);
    el.disabled = false;
    if (added) { S().ui.aiText = ''; UI.render(); }
  };
  A.aiTest = async (v, el) => {
    const out = $('aiTestOut'); if (out) out.textContent = '连接中……';
    el.disabled = true;
    try { const t = await G.AI.test(); if (out) out.textContent = '✔ 连接成功：' + t; }
    catch (e) { if (out) out.textContent = '✘ ' + e.message; }
    el.disabled = false;
  };
  A.newRun = () => R().newRun();
  A.talent = () => {};
  A.abandonRun = async () => { if (await UI.confirm('放弃当前这局？', '本局按当前进度结算记忆碎片，学习记录不受影响。', '放弃')) { R().abandon(); S().ui.tab = 'camp'; UI.render(); } };

  A.addCard = () => {
    const c = G.Cards.add($('cSubj').value, $('cQ').value, $('cA').value);
    if (!c) { UI.toast('问题和答案都要填哦'); return; }
    S().ui.cardSubj = $('cSubj').value;
    G.Meta.checkAch().forEach(a => UI.toast('🏆 成就解锁：' + a.name));
    UI.toast('已添加'); UI.render();
    const q = $('cQ'); if (q) q.focus();
  };
  A.bulkCard = () => {
    const n = G.Cards.bulk($('cSubj').value, $('cBulk').value);
    G.Meta.checkAch().forEach(a => UI.toast('🏆 成就解锁：' + a.name));
    UI.toast(n ? '导入了 ' + n + ' 张卡片' : '没识别到卡片，格式：问题 | 答案'); UI.render();
  };
  A.delCard = v => { G.Cards.remove(v); UI.render(); };
  A.review = async () => {
    const seen = [];
    let n = 0, good = 0, dueN = 0, streak = 0, best = 0;
    const total = Math.min(20, Math.max(5, meta().cards.length || 5));
    for (let i = 0; i < total; i++) {
      const g = await UI.quiz({ title: '复习 ' + (i + 1) + '/' + total, subjectId: S().ui.cardFilter || meta().lastSubject, cancel: true, exclude: seen, streak });
      if (!g) break;
      n++; if (g === 'good') good++;
      if (UI.lastGrade && UI.lastGrade.due) dueN++;
      streak = g === 'good' ? streak + 1 : 0;
      best = Math.max(best, streak);
      seen.push(UI.lastCard.id);
    }
    const sp = (run() && run().phase !== 'over') ? reviewSp(n, dueN) : 0;
    if (sp) run().sp += sp;
    if (n) UI.toast('复习 ' + n + ' 张，记得 ' + good + ' 张' + (sp ? '，SP +' + sp : '') + (best >= 3 ? ' · 连对 ' + best : ''));
    UI.render();
  };
  function addSubject(v) {
    v = (v || '').trim(); if (!v) return false;
    const m = meta();
    if (m.subjects.some(s => s.name === v)) { UI.toast('已经有「' + v + '」了'); return false; }
    const used = m.subjects.map(x => x.color);
    const color = D.SUBJ_COLORS.find(c => !used.includes(c)) || D.SUBJ_COLORS[m.subjects.length % D.SUBJ_COLORS.length];
    const s = { id: 's' + U.uid(), name: v, color, min: 0 };
    m.subjects.push(s);
    UI.toast('已添加学科「' + v + '」');
    return s;
  }
  A.addSubject = () => { if (addSubject($('newSubj').value)) UI.render(); };
  A.newSubject = () => {
    const m = UI.modal('<h3>添加学科</h3><div class="form-row"><input id="newSubjM" maxlength="12" placeholder="例如：德语 / 日语 / 考研政治"><button class="primary" data-m="ok">添加</button></div>' +
      '<div class="btn-row end"><button class="ghost" data-m="x">取消</button></div>');
    const inp = m.el.querySelector('#newSubjM');
    const ok = () => { const s = addSubject(inp.value); if (s) { meta().lastSubject = s.id; m.close(); UI.render(); } };
    m.el.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) b.dataset.m === 'ok' ? ok() : m.close(); else if (e.target === m.el) m.close(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) ok(); });
    setTimeout(() => inp.focus(), 30);
  };
  A.delSubject = async v => {
    const m = meta(), s = G.Meta.subject(v);
    if (m.subjects.length <= 1) { UI.toast('至少保留一个学科'); return; }
    if (s.min > 0 && !(await UI.confirm('删除「' + s.name + '」？', '这个学科已有 ' + s.min + ' 分钟的学习记录，删除后它的等级会消失（累计时长和日志保留）。', '删除'))) return;
    m.subjects = m.subjects.filter(x => x.id !== v);
    if (m.lastSubject === v) m.lastSubject = m.subjects[0].id;
    UI.render();
  };
  A.look = v => { const [k, val] = v.split(':'); meta().profile.look[k] = (k === 'hs' || k === 'acc') ? Number(val) : val; UI.render(); };
  A.export = () => S().exportJSON();
  A.resetAll = async () => {
    if (!(await UI.confirm('清空全部数据？', '所有学习记录、军衔、成就、知识卡和当前进度都会被删除，无法恢复。建议先导出存档。', '我确定'))) return;
    if (!(await UI.confirm('真的要清空吗？', '最后一次确认。', '清空'))) return;
    G.Timer.stop(); S().resetAll(); S().ui.tab = 'camp'; UI.render();
  };

  let previewTimer = null;
  function previewAmbient() {
    const s = meta().settings, focusing = S().timer.mode === 'focus';
    clearTimeout(previewTimer);
    G.Ambient.play(s.ambient, s.ambVol);
    if (!focusing) previewTimer = setTimeout(() => { if (S().timer.mode !== 'focus') G.Ambient.stop(); }, 5000);
    else G.Timer.ambient(true);
  }

  const C = {
    focusLen: v => { meta().settings.focus = Number(v); S().ui.focusOnce = 0; UI.render(); },
    set: (v, el) => { meta().settings[el.dataset.v] = Number(v); if (el.dataset.v === 'focus') S().ui.focusOnce = 0; if (el.dataset.v === 'ambVol') previewAmbient(); S().save(); },
    setStr: (v, el) => { meta().settings[el.dataset.v] = v; if (el.dataset.v === 'ambient') previewAmbient(); S().save(); },
    tog: (v, el) => {
      const k = el.dataset.v; meta().settings[k] = el.checked;
      if (k === 'notify' && el.checked && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
      if (k === 'sound' && el.checked) G.SFX.play('chime');
      UI.render();
    },
    cardSubj: v => { S().ui.cardSubj = v; },
    aiPreset: v => { G.AI.usePreset(v); UI.render(); },
    aiField: (v, el) => { G.AI.setCfg({ [el.dataset.v]: v.trim() }); },
    cardFilter: v => { S().ui.cardFilter = v; UI.render(); },
    subjName: (v, el) => { const s = G.Meta.subject(el.dataset.v); if (s && v.trim()) { s.name = v.trim(); S().save(); } },
    profileName: v => { meta().profile.name = v.trim() || '你'; S().save(); $('topbar').innerHTML = topbar(); },
    import: (v, el) => {
      const f = el.files[0]; if (!f) return;
      f.text().then(t => { try { G.Timer.stop(); S().importJSON(t); UI.toast('存档已导入'); UI.render(); } catch (e) { UI.toast('导入失败：' + e.message); } });
    },
  };

  UI.init = function () {
    document.addEventListener('click', e => {
      if (document.body.classList.contains('zen')) { document.body.classList.remove('zen'); e.preventDefault(); return; }
      const el = e.target.closest('[data-a]');
      if (!el || el.disabled) return;
      const fn = A[el.dataset.a];
      if (fn) { e.preventDefault(); fn(el.dataset.v, el, e); }
    });
    document.addEventListener('change', e => {
      const el = e.target.closest('[data-c]');
      if (!el) return;
      const fn = C[el.dataset.c];
      if (fn) fn(el.type === 'checkbox' ? el.checked : el.value, el);
    });
    document.addEventListener('keydown', e => {
      const ime = e.isComposing || e.keyCode === 229;
      if (e.key === 'Enter' && !ime && e.target.id === 'cA') A.addCard();
      if (e.key === 'Enter' && !ime && e.target.id === 'newSubj') A.addSubject();
      if (e.key === 'Escape') {
        const ui = S().ui;
        if (document.body.classList.contains('zen')) document.body.classList.remove('zen');
        else if ($('modalRoot').children.length) return;
        else if (ui.tab !== 'camp') { ui.tab = 'camp'; UI.render(); }
        else if (ui.drawer) { ui.drawer = false; UI.render(); }
      }
    });
    document.addEventListener('fullscreenchange', () => { $('tabs').innerHTML = tabs(); });
    // 专注时界面自动淡出；动一下鼠标或键盘就暂时显示
    let wakeT = 0;
    const wake = e => {
      document.body.classList.add('wake');
      clearTimeout(wakeT); wakeT = setTimeout(() => document.body.classList.remove('wake'), 3500);
      // 刷新页面后浏览器不允许自动出声，等第一次点击或按键再恢复环境音
      if (e.type !== 'mousemove' && S().timer.mode === 'focus' && !S().timer.paused && !G.Ambient.kind && meta().settings.ambient !== 'off') G.Timer.ambient(true);
    };
    ['mousemove', 'keydown', 'pointerdown', 'touchstart'].forEach(ev => document.addEventListener(ev, wake, { passive: true }));
  };

  G.UI = UI;
  G.A = A;
})(window.G);
