'use strict';
(function (G) {
  const U = G.U, D = G.D;
  const C = {};

  function makeEnemy(kind, scale, i, hpMul) {
    const e = D.ENEMIES[kind];
    const hp = Math.max(1, Math.round(e.hp * scale * hpMul));
    return {
      uid: 'e' + i + U.uid().slice(-4), side: 'E', kind, name: e.name, hp, maxHp: hp,
      atk: Math.round(e.atk * (0.6 + scale * 0.4)), def: e.def, spd: e.spd, crit: 0.05,
      ranged: !!e.ranged, explode: e.explode ? Math.round(e.explode * scale) : 0,
      isBoss: !!e.boss, fly: !!e.fly, healer: !!e.healer, drain: e.drain || 0,
      act: Math.random() * 60, alive: true, zi: U.ri(0, 2),
    };
  }
  C.isBoss = k => !!(D.ENEMIES[k] && D.ENEMIES[k].boss);

  C.create = function (cfg) {
    const R = G.Run, run = G.S.run;
    const units = [];
    run.team.filter(h => !h.injured && h.hp > 0).forEach(h => {
      const s = R.heroStats(h);
      units.push({
        uid: h.uid, side: 'A', ref: h.uid, id: h.id, name: s.name, role: s.role, look: s.look,
        hp: Math.min(h.hp, s.maxHp), maxHp: s.maxHp, atk: s.atk, def: s.def, spd: s.spd, crit: s.crit,
        ranged: s.ranged, act: Math.random() * 50, alive: true,
      });
    });
    if (R.hasRelic('dog')) units.push({ uid: 'dog', side: 'A', id: 'dog', name: '豆包', role: 'dog', pet: true, hp: 24, maxHp: 24, atk: 5, def: 0, spd: 13, crit: 0.1, act: 40, alive: true });
    if (cfg.type === 'wave') units.push({ uid: 'wall', side: 'A', isWall: true, name: '围墙', hp: run.wallHp, maxHp: R.wallMax(), def: 2, spd: 0, act: 0, alive: run.wallHp > 0 });
    let hpMul = 1;
    if (cfg.type === 'wave') hpMul *= 1 - 0.08 * (run.buildings.tower || 0) - (R.hasRelic('radio') ? 0.15 : 0);
    cfg.enemies.forEach((k, i) => units.push(makeEnemy(k, C.isBoss(k) ? (cfg.bossScale || 1) : cfg.scale, i, hpMul)));
    const b = { type: cfg.type, title: cfg.title, units, gauge: R.hasRelic('battery') ? 40 : 0, turn: 0, over: false, win: null, bossActs: 0, summoned: false, kills: 0, ammoUsed: 0 };
    return b;
  };

  const alive = (b, side) => b.units.filter(u => u.alive && !u.isWall && (!side || u.side === side));

  function dmgCalc(b, src, tgt, mult) {
    let base = src.atk * (mult || 1) * U.rnd(0.85, 1.15);
    if (src.side === 'A' && tgt.isBoss) base *= 1 + G.Run.perk('bossDmg');
    const crit = Math.random() < src.crit;
    if (crit) base *= 1.8;
    let d = Math.max(1, Math.round(base - tgt.def));
    if (tgt.side === 'A' && b.type === 'wave') d = Math.max(1, Math.round(d * (1 - G.Run.perk('waveDef'))));
    return { d, crit };
  }

  function hit(b, tgt, d, crit) {
    tgt.hp = Math.max(0, tgt.hp - d);
    const e = { uid: tgt.uid, dmg: d, hp: tgt.hp, crit: !!crit, kill: false };
    if (tgt.hp <= 0) {
      tgt.alive = false; e.kill = true;
      if (tgt.side === 'E') b.kills++;
    }
    return e;
  }

  C.step = function (b) {
    if (b.over) return null;
    if (!alive(b, 'E').length) return end(b, true);
    if (!alive(b, 'A').some(u => !u.pet)) return end(b, false);
    if (b.turn > 500) return end(b, false);
    const list = alive(b);
    let actor = null, guard = 0;
    while (!actor && guard++ < 2000) {
      const ready = list.filter(u => u.act >= 100).sort((x, y) => y.act - x.act);
      if (ready.length) actor = ready[0];
      else list.forEach(u => { u.act += u.spd; });
    }
    actor.act -= 100;
    b.turn++;
    const ev = actor.side === 'A' ? allyAct(b, actor) : enemyAct(b, actor);
    // 队友出手攒能量：大约 5～7 次行动就能满，知识技能会更常出现
    if (actor.side === 'A' && !actor.pet) {
      const before = b.gauge;
      b.gauge = Math.min(100, b.gauge + 14 + (actor.role === 'support' ? 6 : 0) + G.Run.perk('spBonus'));
      if (before < 100 && b.gauge >= 100) b.gaugeReady = true;
    }
    return ev;
  };

  function end(b, win) { b.over = true; b.win = win; return { t: 'end', win }; }

  function allyAct(b, u) {
    const run = G.S.run;
    const foes = alive(b, 'E');
    const friends = alive(b, 'A');
    const wall = b.units.find(x => x.isWall && x.alive);

    if (u.role === 'medic') {
      const low = friends.filter(x => !x.pet).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
      if (low && low.hp / low.maxHp < 0.7) {
        const amt = Math.round(u.atk * 1.6 + 4);
        low.hp = Math.min(low.maxHp, low.hp + amt);
        return { t: 'heal', src: u.uid, hits: [{ uid: low.uid, amt, hp: low.hp }] };
      }
    }
    if (u.role === 'engineer' && wall && wall.hp < wall.maxHp * 0.85) {
      const amt = Math.round(u.atk * 2 + 4);
      wall.hp = Math.min(wall.maxHp, wall.hp + amt);
      return { t: 'heal', src: u.uid, hits: [{ uid: wall.uid, amt, hp: wall.hp }] };
    }

    let kind = 'melee', mult = 1;
    if (u.ranged && u.role !== 'hunter') {
      if (run.ammo > 0) {
        kind = 'bullet';
        const save = G.Run.perk('ammoSave') + (G.Run.hasRelic('silencer') ? 0.2 : 0);
        if (Math.random() >= save) { run.ammo--; b.ammoUsed++; }
      } else { kind = 'melee'; mult = 0.5; }
    } else if (u.role === 'hunter') kind = 'arrow';
    if (u.role === 'medic' || u.role === 'support') mult *= 0.8;
    if (u.pet) kind = 'bite';

    const tgt = kind === 'bullet' || kind === 'arrow'
      ? foes.slice().sort((x, y) => x.hp - y.hp)[0]
      : foes[0];
    const hits = [];
    const r1 = dmgCalc(b, u, tgt, mult);
    hits.push(hit(b, tgt, r1.d, r1.crit));
    if (u.role === 'brawler' && tgt.alive && Math.random() < 0.3 + G.Run.perk('combo')) {
      const r2 = dmgCalc(b, u, tgt, mult * 0.7);
      hits.push(hit(b, tgt, r2.d, r2.crit));
    }
    const ev = { t: 'atk', src: u.uid, tgt: tgt.uid, kind, hits };
    if (!tgt.alive && tgt.explode) ev.boom = explode(b, tgt);
    return ev;
  }

  function explode(b, src) {
    return b.units.filter(x => x.side === 'A' && x.alive).map(x => hit(b, x, Math.max(1, src.explode - (x.def || 0)), false));
  }

  function enemyAct(b, u) {
    const allies = b.units.filter(x => x.side === 'A' && x.alive && !x.isWall);
    const wall = b.units.find(x => x.isWall && x.alive);
    const bc = u.isBoss && D.ENEMIES[u.kind].boss;
    if (bc) {
      b.bossActs++;
      if (!b.summoned && u.hp < u.maxHp * 0.5) {
        b.summoned = true;
        const add = bc.summon.map((k, i) => makeEnemy(k, 1.3, 90 + i, 1));
        add.forEach(e => b.units.push(e));
        return { t: 'summon', src: u.uid, units: add.map(e => e.uid) };
      }
      if (b.bossActs % bc.every === 0) {
        const targets = b.units.filter(x => x.side === 'A' && x.alive);
        const hits = targets.map(x => { const r = dmgCalc(b, u, x, bc.aoe); return hit(b, x, r.d, false); });
        return { t: 'aoe', src: u.uid, hits };
      }
      if (bc.selfHeal && u.hp < u.maxHp * 0.7 && Math.random() < 0.35) {
        const amt = Math.round(u.maxHp * bc.selfHeal);
        u.hp = Math.min(u.maxHp, u.hp + amt);
        return { t: 'heal', src: u.uid, hits: [{ uid: u.uid, amt, hp: u.hp }] };
      }
    }
    if (u.healer) {
      const hurt = alive(b, 'E').filter(x => x !== u && x.hp < x.maxHp * 0.6).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
      if (hurt) {
        const amt = Math.round(u.atk * 2 + 5);
        hurt.hp = Math.min(hurt.maxHp, hurt.hp + amt);
        return { t: 'heal', src: u.uid, hits: [{ uid: hurt.uid, amt, hp: hurt.hp }] };
      }
    }
    let tgt;
    if (u.ranged || u.fly) tgt = U.pick(allies);
    else if (wall) tgt = wall;
    else {
      const tanks = allies.filter(x => x.role === 'tank');
      tgt = tanks.length && Math.random() < 0.6 ? U.pick(tanks) : U.pick(allies);
    }
    if (!tgt) return { t: 'wait', src: u.uid };
    const r = dmgCalc(b, u, tgt, 1);
    const ev = { t: 'atk', src: u.uid, tgt: tgt.uid, kind: u.kind === 'color' ? 'color' : u.ranged ? 'acid' : 'claw', hits: [hit(b, tgt, r.d, r.crit)] };
    if (u.drain && !tgt.isWall) {
      const amt = Math.max(1, Math.round(r.d * u.drain));
      u.hp = Math.min(u.maxHp, u.hp + amt);
      ev.drain = { uid: u.uid, amt, hp: u.hp };
    }
    return ev;
  }

  // 知识技能：答题结果决定威力
  C.skill = function (b, grade) {
    const mult = { good: 1, ok: 0.6, bad: 0.3 }[grade] || 0.3;
    const kp = G.Meta.knowledgePower();
    const pow = (14 + kp * 1.5) * mult * (1 + G.Run.skillPowerBonus());
    const hits = [], heals = [];
    alive(b, 'E').forEach(e => {
      const ev = hit(b, e, Math.max(1, Math.round(pow * U.rnd(0.9, 1.1))), grade === 'good');
      hits.push(ev);
    });
    if (grade === 'good') alive(b, 'A').forEach(a => { const amt = Math.round(a.maxHp * 0.15); a.hp = Math.min(a.maxHp, a.hp + amt); heals.push({ uid: a.uid, amt, hp: a.hp }); });
    b.gauge = 0;
    G.S.meta.stats.skills++;
    return { t: 'skill', grade, hits, heals };
  };

  C.alive = alive;
  G.Combat = C;
})(window.G);
