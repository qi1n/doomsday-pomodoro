'use strict';
(function (G) {
  const U = G.U;
  const P = {};
  const cache = new Map();
  const OUT = '#0a0f0b';

  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function outline(src) {
    const w = src.width + 2, h = src.height + 2;
    const tmp = mk(src.width, src.height), tx = tmp.getContext('2d');
    tx.drawImage(src, 0, 0);
    tx.globalCompositeOperation = 'source-in';
    tx.fillStyle = OUT; tx.fillRect(0, 0, tmp.width, tmp.height);
    const out = mk(w, h), o = out.getContext('2d');
    [[0, 1], [2, 1], [1, 0], [1, 2]].forEach(([dx, dy]) => o.drawImage(tmp, dx, dy));
    o.drawImage(src, 1, 1);
    return out;
  }

  // ---------- 人形精灵（幸存者 + 丧尸共用骨架） ----------
  // 设计坐标：面朝右，脚底在 y=19；画布 22x20，整体右移 OX
  const CW = 22, CH = 20, OX = 2;

  const ZLOOK = {
    walker: [{ skin: '#8aa070', hair: '#3a3a2a', hs: 0, cloth: '#5a5a6a', pants: '#3a3a4a' },
      { skin: '#8aa070', hair: '#5a4a30', hs: 1, cloth: '#7a8aa0', pants: '#4a4a5a' },
      { skin: '#94a878', hair: '#2a2a20', hs: 5, cloth: '#6a4a3a', pants: '#3a3a3a' }],
    runner: [{ skin: '#90a878', hair: '#2a2a20', hs: 5, cloth: '#4a4a5a', pants: '#2a2a3a' }],
    spitter: [{ skin: '#9ab060', hair: '#3a3a2a', hs: 5, cloth: '#5a6a3a', pants: '#3a3a2a' }],
    bloater: [{ skin: '#7a9060', hair: '#3a3a2a', hs: 5, cloth: '#8a8a6a', pants: '#4a4a3a' }],
    brute: [{ skin: '#6a8050', hair: '#2a2a20', hs: 5, cloth: '#b0a090', pants: '#3a2a2a' }],
  };
  P.zlook = (kind, i) => { const arr = ZLOOK[kind] || ZLOOK.walker; return arr[(i || 0) % arr.length]; };

  function drawHuman(x, L, pose, f, Z) {
    const r = (px, py, w, h, c) => { x.fillStyle = c; x.fillRect(px + OX, py, w, h); };
    const p = (px, py, c) => r(px, py, 1, 1, c);
    const skin = L.skin, hair = L.hair, cl = L.cloth, pa = L.pants || '#3a3a4a', shoe = '#1a1a1a';
    const clD = U.shade(cl, -0.3), skD = U.shade(skin, -0.2);
    const kind = Z || '';
    let by = 0, hx = 0;
    const sit = pose === 'study';
    if ((pose === 'idle' || pose === 'walk') && f % 2) by = 1;
    if (sit) by = 2;
    if (pose === 'hurt') hx = -1;
    if (kind === 'runner') hx += 1;
    if (pose === 'work' && f % 2) by = 1;

    // 腿
    if (sit) { r(6, 16, 6, 2, pa); r(11, 17, 2, 2, pa); r(11, 19, 3, 1, shoe); }
    else if (pose === 'walk' && f % 4 === 0) { r(5, 15, 2, 4, pa); r(5, 19, 2, 1, shoe); r(9, 15, 2, 4, pa); r(9, 19, 3, 1, shoe); }
    else if (pose === 'walk' && f % 4 === 2) { r(6, 15, 2, 4, pa); r(6, 19, 2, 1, shoe); r(8, 15, 2, 3, pa); r(8, 18, 3, 1, shoe); }
    else if (pose === 'attack') { r(5, 15, 2, 4, pa); r(5, 19, 2, 1, shoe); r(9, 15, 2, 4, pa); r(9, 19, 3, 1, shoe); }
    else { r(6, 15, 2, 4, pa); r(6, 19, 2, 1, shoe); r(8, 15, 2, 4, pa); r(8, 19, 3, 1, shoe); }

    const ay = 9 + by;
    let tx = 5, tw = 6, ty = ay, th = 6;
    if (kind === 'bloater') { tx = 3; tw = 10; ty = ay - 1; th = 7; }
    if (kind === 'runner') { tx = 6; tw = 5; }

    // 后臂
    if (Z) r(10, ay + 2, 5, 1, skD);
    else if (pose === 'walk') { const s = f % 4 === 0 ? -1 : f % 4 === 2 ? 1 : 0; r(4 + s, ay, 1, 4, clD); p(4 + s, ay + 4, skD); }
    else { r(4, ay, 1, 4, clD); p(4, ay + 4, skD); }

    // 躯干
    r(tx, ty, tw, th, cl); r(tx, ty, 1, th, clD); r(tx, ty + th - 1, tw, 1, clD);
    if (Z) { p(tx + 2, ty + 2, skin); p(tx + 4, ty + 4, skin); p(tx + 1, ty + 4, '#6a2020'); }
    if (kind === 'bloater') { r(tx + 3, ty + 2, 5, 3, U.shade(skin, 0.1)); p(tx + 5, ty + 3, '#5a7040'); }
    if (kind === 'brute') { r(tx + 1, ty + 1, tw - 2, th - 2, '#c0b0a0'); p(tx + 3, ty + 2, '#8a2020'); p(tx + 2, ty + 3, '#8a2020'); }
    if (!Z && L.wpn === 'med') { p(tx + 3, ty + 1, '#d03030'); p(tx + 2, ty + 2, '#d03030'); p(tx + 3, ty + 2, '#d03030'); p(tx + 4, ty + 2, '#d03030'); p(tx + 3, ty + 3, '#d03030'); }

    // 头
    const hy = 2 + by, H = 5 + hx;
    r(H, hy, 6, 7, skin);
    const hs = L.hs || 0;
    if (hs === 5) { r(H, hy - 1, 6, 1, hair); r(H, hy, 1, 2, hair); }
    else {
      r(H, hy - 1, 6, 2, hair); r(H, hy + 1, 1, 3, hair); r(H + 1, hy + 1, 2, 1, hair);
      if (hs === 1) r(H - 1, hy, 2, 8, hair);
      if (hs === 2) { r(H - 2, hy + 1, 2, 2, hair); r(H - 3, hy + 3, 2, 3, hair); }
      if (hs === 3) r(H - 1, hy - 2, 3, 2, hair);
      if (hs === 4) { p(H, hy - 2, hair); p(H + 2, hy - 2, hair); p(H + 4, hy - 2, hair); }
    }
    if (kind === 'spitter') { r(H - 1, hy - 2, 8, 3, '#90b050'); p(H + 1, hy - 1, '#c8e070'); p(H + 4, hy - 2, '#c8e070'); }
    if (Z) {
      p(H + 4, hy + 3, '#ff4030'); p(H + 2, hy + 3, '#601010');
      r(H + 3, hy + 5, 3, 1, '#3a1010');
      if (pose === 'attack') r(H + 3, hy + 5, 3, 2, '#3a1010');
    } else {
      p(H + 2, hy + 3, '#101010'); p(H + 4, hy + 3, '#101010');
      p(H + 4, hy + 5, skD);
      if (pose === 'hurt') { p(H + 2, hy + 3, skD); r(H + 3, hy + 5, 2, 1, '#6a3030'); }
      const ac = L.accColor;
      if (L.acc === 1) { r(H + 1, hy + 3, 5, 1, '#202020'); p(H + 2, hy + 3, '#a0d0f0'); p(H + 4, hy + 3, '#a0d0f0'); }
      if (L.acc === 2) { r(H, hy + 1, 6, 1, ac || '#c03030'); p(H - 1, hy + 2, ac || '#c03030'); }
      if (L.acc === 3) { r(H, hy - 2, 6, 2, ac || clD); r(H + 5, hy - 1, 3, 1, ac || clD); }
      if (L.acc === 4) { p(H + 1, hy - 2, '#f8a0c0'); p(H, hy - 1, '#f8a0c0'); p(H + 2, hy - 1, '#f8a0c0'); p(H + 1, hy - 1, '#ffe060'); }
      if (L.acc === 5) { r(H + 2, hy + 5, 4, 2, hair); p(H + 4, hy + 5, '#3a2a20'); }
    }

    // 前臂与武器
    if (Z) {
      if (pose === 'attack') r(11, ay, 6, 2, skin); else r(11, ay + 1, 4, 1, skin);
      p(pose === 'attack' ? 16 : 14, ay + 1, skD);
      if (kind === 'brute') { r(15, ay - 2, 1, 3, '#7a6a5a'); r(15, ay - 4, 3, 2, '#c0c8d0'); }
    } else if (pose === 'attack') {
      r(11, ay + 1, 3, 1, cl); p(14, ay + 1, skin); weapon(r, p, L.wpn, 14, ay + 1, true);
    } else if (sit) {
      r(11, ay + 2, 2, 1, cl); p(13, ay + 2 - (f % 2), skin); p(14, ay + 1 - (f % 2), '#e0c040');
    } else if (pose === 'work') {
      if (f % 2) { r(11, ay - 2, 1, 3, cl); p(11, ay - 3, skin); weapon(r, p, L.wpn, 11, ay - 3, true); }
      else { r(11, ay + 1, 3, 1, cl); p(14, ay + 1, skin); weapon(r, p, L.wpn, 14, ay + 1, true); }
    } else {
      const s = pose === 'walk' ? (f % 4 === 0 ? 1 : f % 4 === 2 ? -1 : 0) : 0;
      r(11 + Math.max(0, s), ay, 1, 4, cl); p(11 + s, ay + 4, skin);
      weapon(r, p, L.wpn, 11 + s, ay + 4, false);
    }
  }

  function weapon(r, p, w, hx, hy, atk) {
    switch (w) {
      case 'pistol': if (atk) { r(hx + 1, hy - 1, 3, 1, '#303030'); p(hx + 1, hy, '#303030'); } else r(hx, hy + 1, 1, 2, '#303030'); break;
      case 'rifle': if (atk) { r(hx - 3, hy, 8, 1, '#4a3a2a'); p(hx + 2, hy - 1, '#303030'); r(hx - 4, hy + 1, 2, 1, '#4a3a2a'); }
        else for (let i = 0; i < 6; i++) p(hx - 5 + i, hy - 5 + i, '#4a3a2a'); break;
      case 'bow': if (atk) { r(hx + 1, hy - 4, 1, 9, '#8a5a2a'); r(hx, hy - 3, 1, 7, '#d0d0c0'); } else r(hx + 1, hy - 5, 1, 7, '#8a5a2a'); break;
      case 'fist': if (atk) r(hx, hy - 1, 2, 2, '#d03030'); else p(hx, hy, '#d03030'); break;
      case 'pan': if (atk) { r(hx + 1, hy - 2, 3, 3, '#303030'); p(hx, hy, '#6a4a2a'); } else r(hx, hy + 1, 2, 2, '#303030'); break;
      case 'wrench': if (atk) { r(hx + 1, hy - 3, 1, 4, '#9098a8'); r(hx, hy - 4, 3, 1, '#9098a8'); } else r(hx, hy + 1, 1, 3, '#9098a8'); break;
      case 'bat': if (atk) r(hx + 1, hy - 4, 1, 5, '#8a6a3a'); else r(hx, hy + 1, 1, 4, '#8a6a3a'); break;
      case 'med': if (atk) { r(hx + 1, hy - 1, 3, 3, '#f0f0f0'); p(hx + 2, hy, '#d03030'); } else { r(hx, hy + 1, 2, 2, '#f0f0f0'); p(hx, hy + 1, '#d03030'); } break;
      case 'book': if (atk) { r(hx + 1, hy - 2, 3, 3, '#e0c080'); r(hx + 2, hy - 2, 1, 3, '#8a4a2a'); } else r(hx, hy, 2, 3, '#a04040'); break;
      case 'knife': if (atk) r(hx + 1, hy, 3, 1, '#d0d0d0'); else r(hx, hy + 1, 1, 2, '#d0d0d0'); break;
      default: break;
    }
  }

  function lookKey(L) { return [L.skin, L.hair, L.hs, L.cloth, L.pants, L.acc, L.accColor, L.wpn].join('|'); }

  // 返回 {c, ax, ay}：ax/ay 为脚底中心在画布里的坐标
  P.char = function (L, pose, f, zkind) {
    const key = 'h:' + lookKey(L) + ':' + pose + ':' + f + ':' + (zkind || '');
    let s = cache.get(key);
    if (!s) {
      const c = mk(CW, CH), x = c.getContext('2d');
      drawHuman(x, L, pose, f, zkind);
      s = { c: outline(c), ax: 8 + OX + 1, ay: CH + 1 };
      cache.set(key, s);
    }
    return s;
  };

  // ---------- BOSS：变异母体 ----------
  P.boss = function (f) {
    const key = 'boss:' + f;
    let s = cache.get(key);
    if (s) return s;
    const W = 46, H = 42, c = mk(W, H), x = c.getContext('2d');
    const p = (px, py, col) => { x.fillStyle = col; x.fillRect(px, py, 1, 1); };
    const pulse = f % 2;
    // 触手
    for (let t = 0; t < 5; t++) {
      const bx = 8 + t * 7;
      for (let i = 0; i < 9; i++) {
        const wx = Math.round(Math.sin((i + f * 1.5 + t) * 0.7) * 2);
        p(bx + wx, 32 + i, i > 6 ? '#3a1a2a' : '#6a2a3a');
        p(bx + wx + 1, 32 + i, '#4a1a2a');
      }
    }
    // 身体
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      const dx = (xx - 23) / (17 + pulse), dy = (yy - 24) / (13 + pulse);
      const d = dx * dx + dy * dy;
      if (d < 1) {
        let col = d > 0.8 ? '#4a1a2a' : '#6a2a3a';
        if (((xx * 7 + yy * 13) % 11) === 0) col = '#8a3a4a';
        if (((xx * 5 + yy * 3) % 17) === 0) col = '#3a1020';
        p(xx, yy, col);
      }
    }
    // 半张人脸
    for (let yy = 0; yy < 14; yy++) for (let xx = 0; xx < 12; xx++) {
      const dx = (xx - 6) / 6, dy = (yy - 7) / 7;
      if (dx * dx + dy * dy < 1) p(10 + xx, 6 + yy, xx < 6 ? '#8aa070' : '#8a3040');
    }
    p(13, 11, '#ff4030'); p(14, 11, '#ff4030');
    p(18, 10, '#ffe040'); p(19, 10, '#ffe040'); p(18, 11, '#ffe040');
    for (let i = 0; i < 7; i++) p(12 + i, 16 + (i % 2), '#200810');
    // 额外的眼睛
    [[30, 16], [34, 22], [27, 26], [36, 14]].forEach(([ex, ey], i) => {
      const open = (f + i) % 4 !== 0;
      p(ex, ey, open ? '#ffe040' : '#3a1020'); p(ex + 1, ey, open ? '#ffb020' : '#3a1020');
    });
    s = { c: outline(c), ax: 24, ay: H + 1 };
    cache.set(key, s);
    return s;
  };

  // ---------- 小狗 豆包 ----------
  P.dog = function (f, pose) {
    const key = 'dog:' + f + ':' + pose;
    let s = cache.get(key);
    if (s) return s;
    const c = mk(15, 10), x = c.getContext('2d');
    const r = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    const body = '#d8a060', dark = '#8a5a30', cream = '#f0d8b0';
    const lift = pose === 'attack' ? -1 : 0;
    r(3, 4 + lift, 8, 3, body); r(4, 6 + lift, 6, 1, cream);
    r(9, 1 + lift, 4, 4, body); r(12, 3 + lift, 2, 2, cream);
    r(9, 0 + lift, 1, 2, dark); r(13, 3 + lift, 1, 1, '#101010'); r(11, 2 + lift, 1, 1, '#101010');
    const leg = f % 2;
    r(4 + leg, 7, 1, 2, body); r(9 - leg, 7, 1, 2, body);
    r(1, f % 2 ? 2 : 3, 2, 1, body); r(2, 4, 1, 1, body);
    s = { c: outline(c), ax: 8, ay: 11 };
    cache.set(key, s);
    return s;
  };

  // ---------- DOM 用的图片 ----------
  const urlCache = new Map();
  function toURL(key, fn) {
    if (urlCache.has(key)) return urlCache.get(key);
    const u = fn(); urlCache.set(key, u); return u;
  }
  function scaled(src, scale) {
    const c = mk(src.width * scale, src.height * scale), x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  P.portrait = function (L) {
    return toURL('pt:' + lookKey(L), () => {
      const c = mk(12, 12), x = c.getContext('2d');
      const r = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
      const p = (px, py, col) => r(px, py, 1, 1, col);
      r(0, 0, 12, 12, '#0a0f0b');
      const hs = L.hs || 0, hair = L.hair, skin = L.skin;
      if (hs === 1) { r(2, 3, 1, 7, hair); r(9, 3, 1, 7, hair); }
      if (hs === 2) { r(9, 3, 2, 2, hair); r(10, 5, 1, 3, hair); }
      r(3, 3, 6, 6, skin);
      if (hs === 5) r(3, 2, 6, 1, hair);
      else { r(3, 1, 6, 3, hair); r(3, 4, 1, 1, hair); r(8, 4, 1, 1, hair); }
      if (hs === 3) r(5, 0, 2, 1, hair);
      if (hs === 4) { p(3, 0, hair); p(5, 0, hair); p(7, 0, hair); }
      p(4, 5, '#101010'); p(7, 5, '#101010');
      p(5, 7, '#8a4040'); p(6, 7, '#8a4040');
      r(2, 9, 8, 3, L.cloth); r(5, 9, 2, 1, U.shade(skin, -0.15));
      if (L.acc === 1) { r(3, 5, 6, 1, '#202020'); p(4, 5, '#c0e0f0'); p(7, 5, '#c0e0f0'); }
      if (L.acc === 2) r(3, 3, 6, 1, L.accColor || '#c03030');
      if (L.acc === 3) { r(2, 1, 8, 2, L.accColor || U.shade(L.cloth, -0.3)); }
      if (L.acc === 4) { p(8, 2, '#f8a0c0'); p(9, 1, '#f8a0c0'); p(9, 2, '#ffe060'); }
      if (L.acc === 5) { r(3, 7, 6, 2, hair); p(5, 7, '#3a2020'); p(6, 7, '#3a2020'); }
      return c.toDataURL();
    });
  };

  P.charURL = function (L, pose, f, scale) {
    return toURL('cu:' + lookKey(L) + pose + f + scale, () => scaled(P.char(L, pose || 'idle', f || 0).c, scale || 4).toDataURL());
  };
  P.zombieURL = function (kind, scale) {
    return toURL('zu:' + kind + scale, () => {
      if (kind === 'boss') return scaled(P.boss(0).c, Math.max(1, (scale || 3) - 2)).toDataURL();
      return scaled(P.char(P.zlook(kind, 0), 'idle', 0, kind).c, scale || 3).toDataURL();
    });
  };

  P.medal = function (tier) {
    return toURL('medal:' + tier, () => {
      const c = mk(16, 18), x = c.getContext('2d');
      const r = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
      const col = G.D.MEDAL_COLORS[tier % G.D.MEDAL_COLORS.length];
      r(4, 0, 3, 6, '#a03838'); r(9, 0, 3, 6, '#3a6aa0'); r(7, 0, 2, 6, '#e0e0d0');
      for (let yy = 0; yy < 12; yy++) for (let xx = 0; xx < 12; xx++) {
        const dx = xx - 5.5, dy = yy - 5.5, d = dx * dx + dy * dy;
        if (d < 30) r(2 + xx, 6 + yy, 1, 1, d > 20 ? U.shade(col, -0.35) : col);
      }
      r(5, 8, 2, 2, U.shade(col, 0.5));
      if (tier >= 3) { r(7, 9, 2, 6, U.shade(col, -0.45)); r(5, 11, 6, 2, U.shade(col, -0.45)); }
      if (tier >= 6) { r(4, 10, 1, 1, '#fff8d0'); r(11, 14, 1, 1, '#fff8d0'); }
      return scaled(outline(c), 1).toDataURL();
    });
  };

  P.zombieKinds = Object.keys(ZLOOK);
  G.P = P;
})(window.G);
