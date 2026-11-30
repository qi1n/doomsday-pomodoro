'use strict';
(function (G) {
  const U = G.U, D = G.D;
  const K = {};
  const DAY = 86400000;
  const BOX_DAYS = [0, 0, 1, 3, 7, 16];
  const m = () => G.S.meta;

  K.list = sid => m().cards.filter(c => !sid || c.subj === sid);
  K.due = sid => K.list(sid).filter(c => c.due <= Date.now());

  K.add = function (sid, q, a) {
    q = (q || '').trim(); a = (a || '').trim();
    if (!q || !a) return null;
    const c = { id: U.uid(), subj: sid, q, a, box: 1, due: Date.now(), reviews: 0, good: 0, created: Date.now() };
    m().cards.push(c);
    return c;
  };

  // 每行一张：「问题 | 答案」，也支持 Tab 或「：」分隔
  K.bulk = function (sid, text) {
    let n = 0;
    text.split(/\r?\n/).forEach(line => {
      const parts = line.split(/\s*[|\t]\s*|\s*[：]\s*/);
      if (parts.length >= 2 && K.add(sid, parts[0], parts.slice(1).join(' / '))) n++;
    });
    return n;
  };

  K.remove = id => { m().cards = m().cards.filter(c => c.id !== id); };

  K.next = function (sid, exclude) {
    const ex = new Set(exclude || []);
    const pool = m().cards.filter(c => !ex.has(c.id));
    if (!pool.length) return Object.assign({ builtin: true }, U.pick(D.BUILTIN_CARDS));
    const due = pool.filter(c => c.due <= Date.now());
    const dueSubj = due.filter(c => c.subj === sid);
    if (dueSubj.length) return U.pick(dueSubj);
    if (due.length) return due.sort((a, b) => a.box - b.box || a.due - b.due)[0];
    const minBox = Math.min(...pool.map(c => c.box));
    return U.pick(pool.filter(c => c.box === minBox));
  };

  K.grade = function (card, g) {
    const meta = m();
    meta.stats.reviews++;
    if (g === 'good') meta.stats.reviewsGood++;
    if (card.builtin) return { due: false, star: false };
    const due = K.isDue(card);
    card.reviews++;
    if (g === 'good') { card.good++; card.box = Math.min(5, card.box + 1); card.due = Date.now() + BOX_DAYS[card.box] * DAY; }
    else if (g === 'ok') { card.due = Date.now() + Math.max(10 * 60000, BOX_DAYS[card.box] * DAY / 2); }
    else { card.box = 1; card.due = Date.now() + 5 * 60000; }
    const star = card.box >= 5 && !card.star;
    if (star) card.star = Date.now();
    return { due, star };
  };
  // 按记忆曲线到期的卡：新卡和刚答错的卡（第 1 盒）不算，避免刚做完就翻倍刷分
  K.isDue = c => !c.builtin && c.reviews > 0 && c.box >= 2 && c.due <= Date.now();
  K.dueReal = sid => K.list(sid).filter(K.isDue);

  K.stats = function () {
    const all = m().cards, boxes = [0, 0, 0, 0, 0];
    all.forEach(c => boxes[c.box - 1]++);
    return { total: all.length, due: K.dueReal().length, boxes };
  };

  G.Cards = K;
})(window.G);
