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
    nurse: [{ skin: '#a0b490', hair: '#3a2a20', hs: 3, cloth: '#e8e8f0', pants: '#e8e8f0' }],
    riot: [{ skin: '#7a9068', hair: '#2a2a20', hs: 5, cloth: '#2a3040', pants: '#20242c' }],
    diver: [{ skin: '#8ab0b0', hair: '#203030', hs: 1, cloth: '#304050', pants: '#203040' }],
    doctor: [{ skin: '#9aa890', hair: '#c8c0b0', hs: 0, cloth: '#f0f0f0', pants: '#4a4a5a' }],
    soldier: [{ skin: '#7a9060', hair: '#2a2a20', hs: 5, cloth: '#4a5a30', pants: '#3a4a28' },
      { skin: '#8aa070', hair: '#3a3a2a', hs: 5, cloth: '#5a6a3a', pants: '#2a3a20' }],
    plant: [{ skin: '#6a9050', hair: '#3a6020', hs: 3, cloth: '#4a7030', pants: '#3a5020' },
      { skin: '#80a858', hair: '#2a5018', hs: 5, cloth: '#5a8040', pants: '#2a4018' }],
  };

  // 服装：改底色 + 三个叠加时机（back 在身体之前 / torso 躯干之后 / head 头部之后）
  const OUTFIT = {
    school: { cloth: '#f0f0f0', pants: '#2a3a6a',
      torso: (r, p, o) => { r(o.tx, o.ty, o.tw, 1, '#2a3a6a'); p(o.tx + 3, o.ty + 1, '#d03030'); p(o.tx + 2, o.ty + 2, '#d03030'); p(o.tx + 3, o.ty + 2, '#d03030'); p(o.tx + 3, o.ty + 3, '#b02020'); } },
    hoodie: { cloth: '#7a8aa0',
      torso: (r, p, o) => { r(o.tx + 1, o.ty + 3, o.tw - 2, 1, '#5a6a80'); p(o.tx + 2, o.ty + 1, '#f0f0f0'); p(o.tx + 4, o.ty + 1, '#f0f0f0'); },
      head: (r, p, o) => { r(o.H - 1, o.hy - 2, 7, 2, '#7a8aa0'); r(o.H - 1, o.hy, 2, 6, '#7a8aa0'); r(o.H + 5, o.hy - 1, 1, 2, '#5a6a80'); } },
    raincoat: { cloth: '#f0c830', pants: '#3a3a5a',
      torso: (r, p, o) => { r(o.tx, o.ty + o.th, o.tw, 1, '#f0c830'); p(o.tx + 3, o.ty + 1, '#c09820'); p(o.tx + 3, o.ty + 3, '#c09820'); },
      head: (r, p, o) => { r(o.H - 1, o.hy - 2, 8, 2, '#f0c830'); r(o.H - 1, o.hy, 2, 6, '#f0c830'); r(o.H + 6, o.hy - 1, 1, 2, '#c09820'); } },
    camo: { cloth: '#5a6a3a', pants: '#4a5a30',
      torso: (r, p, o) => { p(o.tx + 1, o.ty + 1, '#3a4a2a'); p(o.tx + 4, o.ty + 2, '#7a7a4a'); p(o.tx + 2, o.ty + 4, '#3a4a2a'); p(o.tx + 5, o.ty + 4, '#3a4a2a'); },
      head: (r, p, o) => { r(o.H, o.hy - 2, 6, 2, '#4a5a30'); r(o.H - 1, o.hy - 1, 8, 1, '#3a4a28'); p(o.H + 2, o.hy - 2, '#6a7a40'); } },
    lab: { cloth: '#f0f0f0',
      torso: (r, p, o) => { r(o.tx, o.ty + o.th, o.tw, 2, '#f0f0f0'); r(o.tx + 2, o.ty, 1, 3, '#b8b8b8'); p(o.tx + 4, o.ty + 1, '#3060c0'); } },
    scholar: { cloth: '#202028', pants: '#202028',
      torso: (r, p, o) => { r(o.tx - 1, o.ty + o.th, o.tw + 2, 3, '#202028'); r(o.tx, o.ty, o.tw, 1, '#c0a030'); },
      head: (r, p, o) => { r(o.H - 1, o.hy - 2, 8, 1, '#151518'); r(o.H + 1, o.hy - 1, 4, 1, '#151518'); p(o.H + 7, o.hy - 1, '#e0c040'); p(o.H + 7, o.hy, '#e0c040'); } },
    hanfu: { cloth: '#f0d8e0', pants: '#c06070',
      torso: (r, p, o) => { p(o.tx + 2, o.ty, '#c06070'); p(o.tx + 3, o.ty + 1, '#c06070'); p(o.tx + 4, o.ty + 2, '#c06070'); r(o.tx, o.ty + 3, o.tw, 1, '#c06070'); r(o.tx - 1, o.ty + o.th, o.tw + 2, 3, '#f0d8e0'); r(o.tx - 1, o.ty + o.th + 2, o.tw + 2, 1, '#c06070'); },
      head: (r, p, o) => { p(o.H, o.hy - 2, '#e0c040'); p(o.H - 1, o.hy - 3, '#e0c040'); p(o.H - 2, o.hy - 3, '#d03050'); } },
    crown: {
      back: (r, p, o) => { r(o.tx - 2, o.ty, 2, 9, '#a02030'); r(o.tx - 3, o.ty + 4, 1, 5, '#801828'); },
      head: (r, p, o) => { r(o.H + 1, o.hy - 2, 4, 1, '#f0c040'); p(o.H + 1, o.hy - 3, '#f0c040'); p(o.H + 3, o.hy - 3, '#f0c040'); p(o.H + 4, o.hy - 3, '#f0c040'); p(o.H + 2, o.hy - 2, '#e03050'); } },
    astro: { cloth: '#e8e8e8', pants: '#e0e0e0',
      torso: (r, p, o) => { p(o.tx + 2, o.ty + 2, '#d03030'); p(o.tx + 3, o.ty + 2, '#30a0d0'); r(o.tx, o.ty + 4, o.tw, 1, '#b0b0b8'); },
      head: (r, p, o) => { r(o.H - 1, o.hy - 2, 8, 1, '#d0d8e0'); r(o.H - 1, o.hy - 1, 1, 9, '#d0d8e0'); r(o.H + 6, o.hy - 1, 1, 9, '#d0d8e0'); r(o.H + 2, o.hy + 1, 4, 4, 'rgba(120,180,255,.45)'); p(o.H + 4, o.hy + 1, '#ffffff'); } },
  };
  P.zlook = (kind, i) => { const arr = ZLOOK[kind] || ZLOOK.walker; return arr[(i || 0) % arr.length]; };

  const SIT = new Set(['study', 'write', 'flip', 'think', 'stretch', 'sip', 'yawn', 'doze']);
  function drawHuman(x, L, pose, f, Z) {
    const r = (px, py, w, h, c) => { x.fillStyle = c; x.fillRect(px + OX, py, w, h); };
    const p = (px, py, c) => r(px, py, 1, 1, c);
    const O = (!Z && L.outfit && OUTFIT[L.outfit]) || null;
    const skin = L.skin, hair = L.hair, shoe = '#1a1a1a';
    const cl = (O && O.cloth) || L.cloth, pa = (O && O.pants) || L.pants || '#3a3a4a';
    const clD = U.shade(cl, -0.3), skD = U.shade(skin, -0.2);
    const kind = Z || '';
    let by = 0, hx = 0;
    const sit = SIT.has(pose);
    if ((pose === 'idle' || pose === 'walk' || pose === 'read') && f % 2) by = 1;
    if (pose === 'cheer' && f % 2) by = -1;
    if (sit) by = pose === 'stretch' ? 1 : pose === 'doze' ? 3 : 2;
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

    if (O && O.back) O.back(r, p, { tx, ty, tw, th });

    // 后臂
    if (kind === 'riot') r(5, ay + 1, 1, 4, clD);
    else if (Z) r(10, ay + 2, 5, 1, skD);
    else if (pose === 'cheer') { r(4, ay - 3, 1, 3, clD); p(4, ay - 4, skD); }
    else if (pose === 'stretch') { r(3, ay - 7, 1, 7, clD); p(3, ay - 8, skD); p(4, ay - 9, skD); }
    else if (pose === 'walk') { const s = f % 4 === 0 ? -1 : f % 4 === 2 ? 1 : 0; r(4 + s, ay, 1, 4, clD); p(4 + s, ay + 4, skD); }
    else { r(4, ay, 1, 4, clD); p(4, ay + 4, skD); }

    // 躯干
    r(tx, ty, tw, th, cl); r(tx, ty, 1, th, clD); r(tx, ty + th - 1, tw, 1, clD);
    if (Z) { p(tx + 2, ty + 2, skin); p(tx + 4, ty + 4, skin); p(tx + 1, ty + 4, '#6a2020'); }
    if (kind === 'bloater') { r(tx + 3, ty + 2, 5, 3, U.shade(skin, 0.1)); p(tx + 5, ty + 3, '#5a7040'); }
    if (kind === 'brute') { r(tx + 1, ty + 1, tw - 2, th - 2, '#c0b0a0'); p(tx + 3, ty + 2, '#8a2020'); p(tx + 2, ty + 3, '#8a2020'); }
    if (!Z && L.wpn === 'med' && !O) { p(tx + 3, ty + 1, '#d03030'); p(tx + 2, ty + 2, '#d03030'); p(tx + 3, ty + 2, '#d03030'); p(tx + 4, ty + 2, '#d03030'); p(tx + 3, ty + 3, '#d03030'); }
    if (O && O.torso) O.torso(r, p, { tx, ty, tw, th });
    if (kind === 'riot') { r(tx + 1, ty, tw - 1, 3, '#4a5468'); r(tx + 1, ty + 3, tw - 1, 1, '#1a1e28'); }
    if (kind === 'nurse') { r(tx, ty + th, tw, 2, '#e8e8f0'); p(tx + 3, ty + 1, '#d06070'); }
    if (kind === 'diver') { r(tx, ty + 2, tw, 1, '#507088'); p(tx + 2, ty + th, '#80b0d0'); }
    if (kind === 'doctor') { r(tx, ty + th, tw, 3, '#f0f0f0'); r(tx + 2, ty, 1, 4, '#b0b0b0'); r(tx + 3, ty + 1, 2, 1, '#303030'); p(tx + 4, ty + 3, '#303030'); p(tx + 1, ty + 4, '#8a2020'); p(tx + 4, ty + 5, '#8a2020'); }
    if (kind === 'soldier') { p(tx + 1, ty + 1, '#3a4a2a'); p(tx + 4, ty + 2, '#7a7a4a'); p(tx + 2, ty + 4, '#3a4a2a'); r(tx + tw - 1, ty + 1, 1, 4, '#5a5a40'); }
    if (kind === 'plant') { r(tx - 1, ty + 1, 1, 5, '#3a7020'); r(tx + tw, ty + 2, 1, 4, '#4a8030'); p(tx + 2, ty + 1, '#c0e070'); p(tx + 4, ty + 3, '#90c050'); p(tx + 1, ty + th, '#5a9030'); }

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
      if (kind === 'riot') { r(H - 1, hy - 2, 8, 4, '#3a4050'); r(H + 2, hy + 2, 5, 2, 'rgba(150,190,210,.55)'); }
      if (kind === 'nurse') { r(H + 1, hy - 2, 4, 1, '#f0f0f0'); p(H + 2, hy - 2, '#d03030'); }
      if (kind === 'diver') { r(H + 1, hy + 2, 5, 2, '#202830'); p(H + 3, hy + 2, '#80c0e0'); p(H + 5, hy + 2, '#80c0e0'); p(H - 1, hy + 8, '#80b0d0'); }
      if (kind === 'doctor') { r(H + 1, hy - 1, 3, 2, '#e8e8e8'); p(H + 2, hy - 1, '#a0c0e0'); r(H + 1, hy + 3, 5, 1, '#303030'); }
      if (kind === 'soldier') { r(H - 1, hy - 2, 8, 3, '#3a4a28'); r(H, hy - 1, 6, 1, '#5a6a40'); p(H + 5, hy + 1, '#2a3020'); }
      if (kind === 'plant') { r(H - 1, hy - 2, 2, 4, '#3a7020'); r(H + 5, hy - 3, 2, 3, '#4a8030'); p(H + 1, hy - 2, '#c8e080'); p(H + 4, hy - 3, '#a0d050'); r(H + 2, hy + 5, 3, 1, '#204010'); }
    } else {
      const up = pose === 'think' || pose === 'stretch' || pose === 'yawn';
      const ey = (pose === 'read' || sit) && !up ? hy + 4 : hy + 3;
      if (pose === 'doze' || (pose === 'yawn' && f % 2)) { p(H + 2, ey, skD); p(H + 4, ey, skD); }
      else { p(H + 2, ey, '#101010'); p(H + 4, ey, '#101010'); }
      if (pose === 'think') { p(H + 3, ey - 1, '#101010'); p(H + 5, ey - 1, '#101010'); p(H + 2, ey, skin); p(H + 4, ey, skin); }
      if (pose === 'yawn') r(H + 3, hy + 5, 2, f % 2 ? 2 : 1, '#3a1010'); else p(H + 4, hy + 5, skD);
      if (pose === 'hurt') { p(H + 2, hy + 3, skD); r(H + 3, hy + 5, 2, 1, '#6a3030'); }
      const ac = L.accColor;
      if (L.acc === 1) { r(H + 1, hy + 3, 5, 1, '#202020'); p(H + 2, hy + 3, '#a0d0f0'); p(H + 4, hy + 3, '#a0d0f0'); }
      if (L.acc === 2) { r(H, hy + 1, 6, 1, ac || '#c03030'); p(H - 1, hy + 2, ac || '#c03030'); }
      if (L.acc === 3) { r(H, hy - 2, 6, 2, ac || clD); r(H + 5, hy - 1, 3, 1, ac || clD); }
      if (L.acc === 4) { p(H + 1, hy - 2, '#f8a0c0'); p(H, hy - 1, '#f8a0c0'); p(H + 2, hy - 1, '#f8a0c0'); p(H + 1, hy - 1, '#ffe060'); }
      if (L.acc === 5) { r(H + 2, hy + 5, 4, 2, hair); p(H + 4, hy + 5, '#3a2a20'); }
      if (O && O.head) O.head(r, p, { H, hy });
    }

    // 前臂与武器
    if (kind === 'riot') {
      const sx = pose === 'attack' ? 13 : 11;
      r(sx, ay - 2, 3, 9, '#5a6878'); r(sx, ay - 2, 1, 9, '#8a98a8'); r(sx + 1, ay + 1, 1, 2, '#2a3040');
    } else if (kind === 'doctor') {
      r(11, ay + 1, 3, 1, skin);
      if (pose === 'attack') { r(14, ay, 5, 2, '#d0e8f0'); r(19, ay, 1, 1, '#c0c0c0'); r(14, ay, 1, 2, '#8a2030'); }
      else { r(13, ay - 3, 2, 5, '#d0e8f0'); p(13, ay - 4, '#c0c0c0'); }
    } else if (Z) {
      if (pose === 'attack') r(11, ay, 6, 2, skin); else r(11, ay + 1, 4, 1, skin);
      p(pose === 'attack' ? 16 : 14, ay + 1, skD);
      if (kind === 'brute') { r(15, ay - 2, 1, 3, '#7a6a5a'); r(15, ay - 4, 3, 2, '#c0c8d0'); }
      if (kind === 'soldier') { r(14, ay - 1, 5, 1, '#4a4a40'); p(19, ay - 1, '#2a2a22'); }
      if (kind === 'plant' && pose === 'attack') { r(12, ay - 2, 1, 5, '#3a7020'); p(12, ay - 3, '#c0e070'); }
    } else if (pose === 'attack') {
      r(11, ay + 1, 3, 1, cl); p(14, ay + 1, skin); weapon(r, p, L.wpn, 14, ay + 1, true);
    } else if (pose === 'write') {
      r(11, ay + 2, 2, 1, cl); p(13 + (f % 2), ay + 2, skin); p(14 + (f % 2), ay + 1, '#e0c040'); p(15 + (f % 2), ay + 3, '#3a3a5a');
    } else if (pose === 'flip') {
      r(11, ay + 1, 3, 1, cl); p(14, ay + 1 - (f % 2), skin); r(14, ay - (f % 2) * 2, 2, 2, '#f0ecd8');
    } else if (pose === 'think') {
      r(11, ay - 1, 1, 3, cl); p(11, hy + 7, skin);
    } else if (pose === 'stretch') {
      r(12, ay - 7, 1, 7, cl); p(12, ay - 8, skin); p(11, ay - 9, skin);
    } else if (pose === 'yawn' && f % 2) {
      r(11, ay - 4, 1, 4, cl); p(11, ay - 5, skin);
    } else if (pose === 'sip') {
      r(11, ay, 1, 2, cl); r(11, hy + 5 + (f % 2), 2, 2, '#e8e8e8'); p(12, hy + 5 + (f % 2), '#6a4a2a'); p(13, hy + 6 + (f % 2), '#c8c8c8');
    } else if (pose === 'doze') {
      r(11, ay + 2, 3, 1, cl); p(14, ay + 2, skin);
    } else if (sit) {
      r(11, ay + 2, 2, 1, cl); p(13, ay + 2 - (f % 2), skin); p(14, ay + 1 - (f % 2), '#e0c040');
    } else if (pose === 'cheer') {
      r(11, ay - 3, 1, 3, cl); p(11, ay - 4, skin);
    } else if (pose === 'wave') {
      if (f % 2) { r(11, ay - 3, 1, 3, cl); p(11, ay - 4, skin); } else { r(12, ay - 3, 1, 3, cl); p(13, ay - 4, skin); }
    } else if (pose === 'read') {
      r(11, ay + 1, 2, 1, cl); r(12, ay - 1, 4, 3, '#e8dcb0'); r(13, ay - 1, 1, 3, '#8a4a2a'); p(f % 2 ? 15 : 12, ay, '#b0a080');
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

  function lookKey(L) { return [L.skin, L.hair, L.hs, L.cloth, L.pants, L.acc, L.accColor, L.wpn, L.outfit || ''].join('|'); }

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

  // ---------- 乌鸦（飞行，ay 为离地前的悬停基准） ----------
  P.crow = function (f) {
    const key = 'crow:' + (f % 2);
    let s = cache.get(key);
    if (s) return s;
    const c = mk(13, 9), x = c.getContext('2d');
    const r = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    r(3, 4, 6, 2, '#1a1a22'); r(8, 3, 3, 2, '#1a1a22'); p2(10, 3, '#ff3020'); r(11, 4, 2, 1, '#d0a030');
    if (f % 2) { r(2, 1, 4, 3, '#2a2a34'); r(1, 0, 2, 1, '#2a2a34'); } else { r(2, 6, 4, 2, '#2a2a34'); r(1, 7, 2, 1, '#2a2a34'); }
    r(0, 4, 3, 1, '#1a1a22');
    function p2(px, py, col) { r(px, py, 1, 1, col); }
    s = { c: outline(c), ax: 7, ay: 10 };
    cache.set(key, s);
    return s;
  };

  // ---------- BOSS：深海巨口 ----------
  P.maw = function (f) {
    const key = 'maw:' + (f % 4);
    let s = cache.get(key);
    if (s) return s;
    const W = 50, H = 40, c = mk(W, H), x = c.getContext('2d');
    const p = (px, py, col) => { x.fillStyle = col; x.fillRect(px, py, 1, 1); };
    const open = f % 4 < 2 ? 1 : 0;
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      const dx = (xx - 26) / 22, dy = (yy - 24) / 14;
      const d = dx * dx + dy * dy;
      if (d < 1) {
        let col = d > 0.75 ? '#1a3040' : '#2a4a5a';
        if (yy > 28) col = '#5a7a80';
        if (((xx * 11 + yy * 7) % 19) === 0) col = '#3a6070';
        p(xx, yy, col);
      }
    }
    // 尾鳍
    for (let i = 0; i < 9; i++) { p(47 + (i % 3), 18 + i, '#1a3040'); p(48, 16 + i, '#2a4a5a'); }
    // 嘴
    const my = 25, mh = 5 + open * 4;
    for (let yy = 0; yy < mh; yy++) for (let xx = 0; xx < 18 - yy; xx++) p(4 + xx + yy, my - (mh >> 1) + yy, '#100810');
    for (let i = 0; i < 8; i++) { p(6 + i * 2, my - (mh >> 1), '#e8e0d0'); p(7 + i * 2, my - (mh >> 1) + mh - 1, '#e8e0d0'); }
    // 眼和灯笼
    p(20, 16, '#ffe040'); p(21, 16, '#ffe040'); p(20, 17, '#a08020');
    const lx = 10 + Math.round(Math.sin(f) * 1);
    for (let i = 0; i < 8; i++) p(22 - i, 10 - Math.round(i * 0.8), '#2a4a5a');
    p(lx + 4, 3, '#fff8a0'); p(lx + 5, 3, '#fff8a0'); p(lx + 4, 4, '#ffd040'); p(lx + 5, 4, '#ffd040');
    p(lx + 3, 3, 'rgba(255,240,160,.5)'); p(lx + 6, 4, 'rgba(255,240,160,.5)');
    s = { c: outline(c), ax: 26, ay: H + 1 };
    cache.set(key, s);
    return s;
  };

  // ---------- BOSS：白衣主任（放大的人形） ----------
  P.doctor = function (f, pose) {
    const key = 'doc:' + f + ':' + pose;
    let s = cache.get(key);
    if (s) return s;
    const b = P.char(ZLOOK.doctor[0], pose || 'idle', f, 'doctor');
    s = { c: scaled(b.c, 2), ax: b.ax * 2, ay: b.ay * 2 };
    cache.set(key, s);
    return s;
  };

  // ---------- 野狼 ----------
  P.wolf = function (f, pose) {
    const key = 'wolf:' + (f % 2) + ':' + pose;
    let s = cache.get(key);
    if (s) return s;
    const c = mk(18, 12), x = c.getContext('2d');
    const r = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    const fur = '#5a5a62', dark = '#2a2a30', eye = '#70ff40';
    const lift = pose === 'attack' ? -1 : 0;
    r(2, 5 + lift, 10, 4, fur); r(3, 7 + lift, 8, 1, dark);
    r(11, 2 + lift, 5, 5, fur); r(14, 4 + lift, 3, 2, dark);
    r(15, 3 + lift, 1, 1, eye); r(13, 3 + lift, 1, 1, '#101010');
    r(16, 5 + lift, 2, 1, '#d0d0d0');
    if (pose === 'attack') r(15, 5 + lift, 3, 2, '#3a1010');
    r(10, 1 + lift, 1, 3, fur); r(11, 0 + lift, 1, 2, dark);
    const leg = f % 2;
    r(4 + leg, 9, 2, 2, fur); r(9 - leg, 9, 2, 2, fur);
    r(1, 6 + lift, 2, 1, fur);
    s = { c: outline(c), ax: 9, ay: 13 };
    cache.set(key, s);
    return s;
  };

  // ---------- 星之彩（漂浮异色团） ----------
  P.color = function (f) {
    const key = 'color:' + (f % 4);
    let s = cache.get(key);
    if (s) return s;
    const c = mk(16, 14), x = c.getContext('2d');
    const cols = ['#c060ff', '#40e0c0', '#ffe060', '#ff60a0', '#60a0ff'];
    const p = (px, py, col) => { x.fillStyle = col; x.fillRect(px, py, 1, 1); };
    for (let yy = 0; yy < 14; yy++) for (let xx = 0; xx < 16; xx++) {
      const dx = (xx - 8) / 6, dy = (yy - 7) / 5;
      const d = dx * dx + dy * dy;
      if (d < 1) {
        const idx = (xx * 3 + yy * 5 + f * 2) % cols.length;
        p(xx, yy, d > 0.7 ? cols[(idx + 1) % cols.length] : cols[idx]);
      }
    }
    p(6 + (f % 2), 6, '#ffffff'); p(10, 7, '#ffffff');
    s = { c: outline(c), ax: 8, ay: 16 };
    cache.set(key, s);
    return s;
  };

  // ---------- BOSS：败军司令 ----------
  P.colonel = function (f, pose) {
    const key = 'col:' + f + ':' + pose;
    let s = cache.get(key);
    if (s) return s;
    const b = P.char(ZLOOK.soldier[0], pose || 'idle', f, 'soldier');
    const big = scaled(b.c, 2);
    const x = big.getContext('2d');
    x.fillStyle = '#8a3030'; x.fillRect(2, 0, 3, 12); x.fillRect(0, 0, 7, 2);
    x.fillStyle = '#c0a040'; x.fillRect(22, 10, 5, 2); x.fillRect(25, 8, 2, 2);
    s = { c: big, ax: b.ax * 2, ay: b.ay * 2 };
    cache.set(key, s);
    return s;
  };

  // ---------- BOSS：祭坛树心 ----------
  P.root = function (f) {
    const key = 'root:' + (f % 4);
    let s = cache.get(key);
    if (s) return s;
    const W = 48, H = 44, c = mk(W, H), x = c.getContext('2d');
    const p = (px, py, col) => { x.fillStyle = col; x.fillRect(px, py, 1, 1); };
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      const dx = (xx - 24) / 14, dy = (yy - 26) / 16;
      if (dx * dx + dy * dy < 1) {
        let col = yy > 30 ? '#3a2a18' : '#2a4a20';
        if (((xx + yy + f) % 9) === 0) col = '#1a3010';
        if (((xx * 5 + yy) % 13) === 0) col = '#5a8030';
        p(xx, yy, col);
      }
    }
    for (let t = 0; t < 6; t++) {
      const bx = 6 + t * 7;
      for (let i = 0; i < 10; i++) {
        const wx = Math.round(Math.sin((i + f + t) * 0.8) * 2);
        p(bx + wx, 34 + i, i > 7 ? '#1a3010' : '#3a6020');
      }
    }
    [[14, 14], [28, 16], [20, 22]].forEach(([ex, ey], i) => {
      const open = (f + i) % 3 !== 0;
      p(ex, ey, open ? '#ffe040' : '#102010'); p(ex + 1, ey, open ? '#ff4030' : '#102010');
      for (let k = 0; k < 4; k++) p(ex - 1 + k, ey + 3, '#200810');
    });
    p(22, 10, '#c0e070'); p(23, 9, '#a0d050'); p(24, 10, '#c0e070');
    s = { c: outline(c), ax: 24, ay: H + 1 };
    cache.set(key, s);
    return s;
  };

  // ---------- BOSS：不可名状者（克苏鲁） ----------
  P.cthulhu = function (f) {
    const key = 'cth:' + (f % 4);
    let s = cache.get(key);
    if (s) return s;
    const W = 52, H = 44, c = mk(W, H), x = c.getContext('2d');
    const p = (px, py, col) => { x.fillStyle = col; x.fillRect(px, py, 1, 1); };
    const pulse = f % 2;
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      const dx = (xx - 26) / (18 + pulse), dy = (yy - 22) / (14 + pulse);
      if (dx * dx + dy * dy < 1) {
        let col = '#1a3a4a';
        if (dx * dx + dy * dy > 0.75) col = '#0e2430';
        if (((xx * 7 + yy * 3 + f) % 11) === 0) col = '#3a2060';
        if (((xx + yy * 2) % 17) === 0) col = '#40c0a0';
        p(xx, yy, col);
      }
    }
    for (let t = 0; t < 7; t++) {
      const bx = 4 + t * 7;
      for (let i = 0; i < 12; i++) {
        const wx = Math.round(Math.sin((i + f * 1.2 + t) * 0.65) * 2.5);
        p(bx + wx, 30 + i, i > 8 ? '#102028' : '#1a4050');
        p(bx + wx + 1, 30 + i, '#2a1838');
      }
    }
    p(20, 14, '#ffe040'); p(21, 14, '#ffe040'); p(30, 14, '#ffe040'); p(31, 14, '#ffe040');
    p(20, 15, '#ff60a0'); p(30, 15, '#60ffe0');
    for (let i = 0; i < 5; i++) {
      const tx = 18 + i * 3, wy = Math.round(Math.sin(f + i) * 2);
      for (let k = 0; k < 6; k++) p(tx + (k % 2), 20 + k + wy, '#102028');
    }
    s = { c: outline(c), ax: 26, ay: H + 1 };
    cache.set(key, s);
    return s;
  };

  // 统一的敌人精灵入口（场景用）
  P.enemy = function (kind, pose, f, i) {
    if (kind === 'boss') return P.boss(f);
    if (kind === 'maw') return P.maw(f);
    if (kind === 'doctor') return P.doctor(f % 2, pose);
    if (kind === 'colonel') return P.colonel(f % 2, pose);
    if (kind === 'root') return P.root(f);
    if (kind === 'cthulhu') return P.cthulhu(f);
    if (kind === 'crow') return P.crow(f);
    if (kind === 'wolf') return P.wolf(f, pose);
    if (kind === 'color') return P.color(f);
    return P.char(P.zlook(kind, i), pose, f, kind);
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
      const o = L.outfit;
      if (o) {
        const O = OUTFIT[o] || {};
        if (O.cloth) r(2, 9, 8, 3, O.cloth);
        if (o === 'school') { p(5, 10, '#d03030'); p(6, 10, '#d03030'); p(6, 11, '#b02020'); r(2, 9, 3, 1, '#2a3a6a'); r(7, 9, 3, 1, '#2a3a6a'); }
        if (o === 'hoodie') { r(2, 1, 8, 2, '#7a8aa0'); r(2, 3, 1, 6, '#7a8aa0'); r(9, 3, 1, 6, '#7a8aa0'); }
        if (o === 'raincoat') { r(2, 1, 8, 2, '#f0c830'); r(2, 3, 1, 6, '#f0c830'); r(9, 3, 1, 6, '#f0c830'); }
        if (o === 'camo') { r(2, 1, 8, 2, '#4a5a30'); r(1, 3, 10, 1, '#3a4a28'); p(4, 10, '#3a4a2a'); p(8, 11, '#3a4a2a'); }
        if (o === 'lab') { r(5, 9, 2, 3, '#b8b8b8'); p(8, 10, '#3060c0'); }
        if (o === 'scholar') { r(1, 1, 10, 1, '#151518'); r(3, 2, 6, 1, '#151518'); p(10, 2, '#e0c040'); p(10, 3, '#e0c040'); }
        if (o === 'hanfu') { p(5, 9, '#c06070'); p(6, 10, '#c06070'); p(7, 11, '#c06070'); p(3, 1, '#e0c040'); p(2, 0, '#d03050'); }
        if (o === 'crown') { r(4, 0, 4, 1, '#f0c040'); p(4, 0, '#f0c040'); p(6, 0, '#e03050'); r(0, 9, 2, 3, '#a02030'); r(10, 9, 2, 3, '#a02030'); }
        if (o === 'astro') { r(2, 2, 8, 1, '#d0d8e0'); r(2, 2, 1, 8, '#d0d8e0'); r(9, 2, 1, 8, '#d0d8e0'); r(4, 4, 4, 3, 'rgba(120,180,255,.4)'); p(7, 4, '#ffffff'); }
      }
      return c.toDataURL();
    });
  };

  P.charURL = function (L, pose, f, scale) {
    return toURL('cu:' + lookKey(L) + pose + f + scale, () => scaled(P.char(L, pose || 'idle', f || 0).c, scale || 4).toDataURL());
  };
  P.zombieURL = function (kind, scale) {
    return toURL('zu:' + kind + scale, () => {
      if (kind === 'boss') return scaled(P.boss(0).c, Math.max(1, (scale || 3) - 2)).toDataURL();
      if (kind === 'maw') return scaled(P.maw(0).c, Math.max(1, (scale || 3) - 2)).toDataURL();
      if (kind === 'root') return scaled(P.root(0).c, Math.max(1, (scale || 3) - 2)).toDataURL();
      if (kind === 'cthulhu') return scaled(P.cthulhu(0).c, Math.max(1, (scale || 3) - 2)).toDataURL();
      if (kind === 'doctor') return scaled(P.char(ZLOOK.doctor[0], 'idle', 0, 'doctor').c, Math.max(1, (scale || 3) - 1)).toDataURL();
      if (kind === 'colonel') return scaled(P.colonel(0, 'idle').c, Math.max(1, (scale || 3) - 2)).toDataURL();
      if (kind === 'crow') return scaled(P.crow(0).c, scale || 3).toDataURL();
      if (kind === 'wolf') return scaled(P.wolf(0, 'idle').c, scale || 3).toDataURL();
      if (kind === 'color') return scaled(P.color(0).c, scale || 3).toDataURL();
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
