'use strict';
(function (G) {
  const U = G.U, P = G.P;
  const W = 320, H = 168, HORIZON = 118, GY = 134;
  const S = { mode: 'camp', ctx: null, canvas: null, t: 0, last: 0, nums: [], parts: [], projs: [], shake: 0, flash: 0, bt: null, campZ: [], bg: null, sparkT: 0, pressure: 0, ritual: null };

  // ---------- 像素数字 ----------
  const FONT = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001001001001', '8': '111101111101111', '9': '111101111001111', '+': '000010111010000', '-': '000000111000000', '!': '010010010000010', 'z': '000111001010111', 'Z': '111001010100111' };
  function glyphs(str, x, y, col, sc) {
    const c = S.ctx;
    [...str].forEach((ch, i) => {
      const g = FONT[ch]; if (!g) return;
      for (let k = 0; k < 15; k++) if (g[k] === '1') c.fillRect(x + (i * 4 + (k % 3)) * sc, y + Math.floor(k / 3) * sc, sc, sc);
    });
    void col;
  }
  function text(str, x, y, col, sc) {
    sc = sc || 1;
    const w = str.length * 4 * sc;
    x = Math.round(x - w / 2); y = Math.round(y);
    S.ctx.fillStyle = '#0a0f0b';
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => glyphs(str, x + dx, y + dy, null, sc));
    S.ctx.fillStyle = col;
    glyphs(str, x, y, col, sc);
  }

  // ---------- 预生成背景 ----------
  function precompute() {
    const bg = { stars: [], far: [], near: [], ground: [], props: [] };
    for (let i = 0; i < 70; i++) bg.stars.push({ x: U.ri(0, W), y: U.ri(0, 80), p: Math.random() * 6 });
    let x = 0;
    while (x < W * 2) { const w = U.ri(14, 30), h = U.ri(26, 62); const wins = []; for (let k = 0; k < 6; k++) if (U.chance(0.5)) wins.push({ x: U.ri(2, w - 4), y: U.ri(4, h - 6), p: Math.random() * 10 }); bg.far.push({ x, w, h, wins }); x += w + U.ri(0, 6); }
    x = 0;
    while (x < W * 2) { const w = U.ri(20, 46), h = U.ri(34, 74); const jag = []; for (let k = 0; k < w; k += 3) jag.push(U.ri(0, 8)); bg.near.push({ x, w, h, jag }); x += w + U.ri(10, 40); }
    for (let i = 0; i < 220; i++) bg.ground.push({ x: U.ri(0, W * 2), y: U.ri(HORIZON + 2, H), c: U.pick(['#352c1e', '#2a2218', '#3a3122', '#30291c']) });
    x = 20;
    while (x < W * 2) { bg.props.push({ x, k: U.pick(['car', 'sign', 'trash', 'barrel', 'cone']), c: U.pick(['#6a3a3a', '#3a4a6a', '#5a5a5a', '#6a6a3a']) }); x += U.ri(60, 130); }
    S.bg = bg;
  }

  function rect(x, y, w, h, col) { S.ctx.fillStyle = col; S.ctx.fillRect(Math.round(x), Math.round(y), w, h); }

  function sky(t, mood) {
    const bands = mood === 'alarm' ? ['#1a0e12', '#24121a', '#2e161c', '#3a1a1e', '#46201e']
      : mood === 'dawn' ? ['#2a2a4a', '#4a3a5a', '#7a4a5a', '#c06a50', '#e8a060']
        : ['#0a1018', '#0e1620', '#121c24', '#162226', '#1a2a26'];
    const bh = Math.ceil(HORIZON / bands.length);
    bands.forEach((c, i) => rect(0, i * bh, W, bh, c));
    if (mood !== 'dawn') {
      S.bg.stars.forEach(s => { const on = Math.sin(t / 700 + s.p) > -0.3; if (on) rect(s.x, s.y, 1, 1, Math.sin(t / 400 + s.p) > 0.6 ? '#f0f0d0' : '#8a9a90'); });
      const mx = 262, my = 22;
      for (let yy = -7; yy <= 7; yy++) for (let xx = -7; xx <= 7; xx++) if (xx * xx + yy * yy <= 49) rect(mx + xx, my + yy, 1, 1, xx * xx + yy * yy > 36 ? '#c8c4a8' : '#e8e4c8');
      rect(mx - 3, my - 2, 2, 2, '#c8c4a8'); rect(mx + 2, my + 2, 2, 1, '#c8c4a8');
    } else {
      for (let yy = -10; yy <= 0; yy++) for (let xx = -14; xx <= 14; xx++) if (xx * xx + yy * yy * 2 <= 200) rect(160 + xx, HORIZON - 4 + yy, 1, 1, '#ffd890');
    }
  }
  function city(off, mood) {
    const bg = S.bg, base = HORIZON;
    bg.far.forEach(b => {
      const x = ((b.x - off) % (W * 2) + W * 2) % (W * 2) - 20;
      if (x > W) return;
      rect(x, base - b.h, b.w, b.h, mood === 'dawn' ? '#2a2630' : '#141e1a');
      b.wins.forEach(w => { if (Math.sin(S.t / 3000 + w.p) > -0.2) rect(x + w.x, base - b.h + w.y, 2, 2, mood === 'alarm' ? '#a04030' : '#c09040'); });
    });
  }
  const chapScene = () => { const c = G.Run.chapter && G.Run.chapter(); return c ? c.scene : 'city'; };

  // 第二章：医院（楼体 + 红十字 + 雨）
  function hospital(off, mood) {
    const x = Math.round(150 - off * 0.3), base = HORIZON, h = 78, w = 92;
    if (x + w < 0 || x > W) return;
    rect(x, base - h, w, h, mood === 'dawn' ? '#3a3a44' : '#1e2628');
    rect(x, base - h, w, 2, '#2c3638');
    rect(x + w / 2 - 14, base - h - 12, 28, 12, '#1e2628');
    rect(x + w / 2 - 2, base - h - 10, 4, 9, '#c03030'); rect(x + w / 2 - 5, base - h - 7, 10, 3, '#c03030');
    for (let yy = 8; yy < h - 14; yy += 10) for (let xx = 6; xx < w - 6; xx += 9) {
      const lit = Math.sin(xx * 3.1 + yy * 1.7 + S.t / 2600) > 0.55;
      rect(x + xx, base - h + yy, 4, 5, lit ? (mood === 'alarm' ? '#b04838' : '#a8c0b0') : '#121a1a');
    }
    rect(x + w / 2 - 8, base - 14, 16, 14, '#0e1414'); rect(x + w / 2 - 10, base - 16, 20, 2, '#3a4a4a');
  }
  function rain(t, n) {
    S.ctx.save(); S.ctx.globalAlpha = 0.35; S.ctx.fillStyle = '#8ab0c8';
    for (let i = 0; i < n; i++) {
      const sx = (i * 73 + Math.floor(t / 4) * (1 + (i % 3))) % (W + 40) - 20;
      const sy = (i * 41 + t / 2.2 * (1 + (i % 2) * 0.3)) % H;
      S.ctx.fillRect(Math.round(W - sx), Math.round(sy), 1, 4);
    }
    S.ctx.restore();
  }
  // 第三章：港口（海面 + 吊车 + 集装箱 + 雾）
  function harbor(off, mood) {
    const base = HORIZON;
    rect(0, base - 14, W, 14, mood === 'dawn' ? '#3a4a6a' : '#0e1a26');
    for (let i = 0; i < 26; i++) { const wx = ((i * 37 - S.t / 90 - off * 0.2) % W + W) % W; rect(wx, base - 12 + (i % 5) * 2, 4, 1, '#2a4058'); }
    [40, 170, 250].forEach((cx, k) => {
      const x = Math.round(((cx - off * 0.35) % (W + 80) + W + 80) % (W + 80) - 40), hh = 64 + k * 6;
      rect(x, base - hh, 3, hh - 14, '#3a3020'); rect(x + 12, base - hh + 8, 3, hh - 22, '#3a3020');
      rect(x - 18, base - hh, 54, 3, '#8a5a20'); rect(x + 30, base - hh + 3, 1, 18, '#4a4a4a'); rect(x + 28, base - hh + 21, 5, 3, '#5a5a5a');
      for (let j = 0; j < 4; j++) rect(x + 1, base - hh + 10 + j * 12, 13, 1, '#2a2418');
    });
    const cols = ['#8a3a2a', '#2a5a7a', '#6a7a3a', '#7a6a3a'];
    for (let i = 0; i < 7; i++) {
      const x = Math.round(((i * 52 - off * 0.6) % (W + 60) + W + 60) % (W + 60) - 30);
      const c = cols[i % 4], st = i % 3 === 0 ? 2 : 1;
      for (let s = 0; s < st; s++) { rect(x, base - 10 - s * 10, 26, 10, c); for (let k = 2; k < 26; k += 3) rect(x + k, base - 9 - s * 10, 1, 8, U.shade(c, -0.25)); }
    }
  }
  function fog(t) {
    const c = S.ctx;
    c.save();
    c.fillStyle = '#c8d8e0';
    for (let i = 0; i < 5; i++) {
      const span = W + 220, fx = ((t / (70 + i * 23) + i * 131) % span) - 220;
      const fy = HORIZON - 34 + i * 7, len = 140 + (i % 3) * 30;
      for (let k = 0; k < 4; k++) {
        c.globalAlpha = 0.025 + k * 0.012;
        c.fillRect(Math.round(fx + k * 12), fy + k, len - k * 24, 6 - k);
      }
    }
    c.restore();
  }
  // 第四章：军垒残骸（焦土、坦克、铁丝网）
  function war(off, mood) {
    const base = HORIZON;
    [[30, 36], [120, 28], [210, 40], [280, 24]].forEach(([cx, hh], i) => {
      const x = Math.round(((cx - off * 0.35) % (W + 90) + W + 90) % (W + 90) - 40);
      rect(x, base - hh, 34 + (i % 2) * 10, hh, mood === 'dawn' ? '#3a3028' : '#1a1814');
      for (let k = 0; k < 4; k++) rect(x + 4 + k * 8, base - hh + 6, 3, 4, '#0e100e');
      if (i % 2 === 0) { rect(x - 6, base - 10, 22, 8, '#2a3020'); rect(x - 2, base - 14, 6, 4, '#3a3a28'); rect(x + 14, base - 18, 3, 12, '#4a4a38'); }
    });
    for (let i = 0; i < 18; i++) {
      const x = Math.round(((i * 22 - off * 0.7) % (W + 40) + W + 40) % (W + 40) - 20);
      rect(x, base - 6, 1, 6, '#6a6a60'); rect(x + 4, base - 6, 1, 6, '#6a6a60');
      rect(x, base - 7, 5, 1, '#8a8a80');
    }
    rect(Math.round(200 - off * 0.2), base - 42, 2, 42, '#5a4a30');
    rect(Math.round(202 - off * 0.2), base - 40, 10, 6, mood === 'alarm' ? '#8a2020' : '#4a3030');
  }
  // 第五章：老村密林（树、村屋、盘山公路）
  function forest(off, mood) {
    const base = HORIZON;
    for (let i = 0; i < 14; i++) {
      const x = Math.round(((i * 28 - off * 0.25) % (W + 60) + W + 60) % (W + 60) - 30);
      const th = 28 + (i % 5) * 6;
      rect(x + 4, base - th, 3, th, '#2a1a10');
      rect(x, base - th - 8, 12, 10, mood === 'dawn' ? '#3a5a30' : '#1a3020');
      rect(x - 2, base - th - 2, 16, 6, mood === 'dawn' ? '#4a6a38' : '#243828');
    }
    [[70, 22], [180, 18], [250, 20]].forEach(([cx, hh]) => {
      const x = Math.round(cx - off * 0.4);
      rect(x, base - hh, 28, hh, '#3a2a20');
      rect(x - 2, base - hh - 6, 32, 6, '#5a3030');
      rect(x + 11, base - 8, 6, 8, '#1a1410');
      rect(x + 4, base - hh + 4, 4, 3, Math.sin(S.t / 2000 + cx) > 0 ? '#c09040' : '#0e100e');
    });
    for (let i = 0; i < 10; i++) {
      const x = Math.round(((i * 36 - off * 0.8) % (W + 50) + W + 50) % (W + 50) - 20);
      rect(x, base - 2, 20, 2, '#3a3a32'); rect(x + 2, base - 3, 6, 1, '#4a4a40');
    }
  }
  // 第六章：星落之谷（异色天空残影、陨坑）
  function cosmic(off, mood) {
    const base = HORIZON;
    const c = S.ctx;
    c.save();
    for (let i = 0; i < 8; i++) {
      const x = Math.round(((i * 50 + S.t / 40 - off * 0.15) % (W + 80) + W + 80) % (W + 80) - 40);
      const y = 18 + (i % 4) * 10;
      c.globalAlpha = 0.12 + (i % 3) * 0.04;
      c.fillStyle = ['#c060ff', '#40e0c0', '#ffe060', '#ff60a0'][i % 4];
      c.fillRect(x, y, 28 + (i % 3) * 10, 5);
    }
    c.restore();
    const pit = Math.round(160 - off * 0.2);
    for (let yy = 0; yy < 16; yy++) for (let xx = -22; xx <= 22; xx++) {
      if (xx * xx + yy * yy * 2 < 420) rect(pit + xx, base - 2 - yy, 1, 1, yy > 10 ? '#1a1028' : '#2a1840');
    }
    rect(pit - 2, base - 18, 5, 5, '#c060ff'); rect(pit + 4, base - 14, 3, 3, '#40e0c0');
    [[40, 30], [240, 34], [290, 26]].forEach(([cx, hh], i) => {
      const x = Math.round(((cx - off * 0.3) % (W + 70) + W + 70) % (W + 70) - 30);
      rect(x, base - hh, 4, hh, '#1a2830');
      for (let k = 0; k < 5; k++) rect(x - 6 + k * 2, base - hh - 4 + (k % 3), 2, 8, i % 2 ? '#3a2060' : '#1a4050');
    });
  }
  function spores(t) {
    S.ctx.save(); S.ctx.globalAlpha = 0.4;
    for (let i = 0; i < 40; i++) {
      const x = (i * 47 + Math.floor(t / 30) * (1 + i % 2)) % W;
      const y = (i * 29 + t / 50) % (HORIZON + 10);
      S.ctx.fillStyle = i % 3 ? '#90c070' : '#c0e090';
      S.ctx.fillRect(x, y, 1, 1);
    }
    S.ctx.restore();
  }
  function colorDust(t) {
    S.ctx.save();
    for (let i = 0; i < 30; i++) {
      const x = (i * 53 + Math.floor(t / 20)) % W;
      const y = (i * 37 + Math.floor(t / 35)) % H;
      S.ctx.globalAlpha = 0.25;
      S.ctx.fillStyle = ['#c060ff', '#40e0c0', '#ffe060', '#ff60a0'][i % 4];
      S.ctx.fillRect(x, y, 2, 2);
    }
    S.ctx.restore();
  }
  function backdrop(off, mood) {
    const sc = chapScene();
    if (sc === 'forest' || sc === 'cosmic') { /* 远景不用城市剪影 */ }
    else city(off * 0.2, mood);
    if (sc === 'hospital') hospital(off, mood);
    else if (sc === 'harbor') harbor(off, mood);
    else if (sc === 'war') war(off, mood);
    else if (sc === 'forest') forest(off, mood);
    else if (sc === 'cosmic') cosmic(off, mood);
  }

  // 营地栖身之所：让画面像「我们住在这里」，而不只是路边帐篷
  function campShelter(sc, mood, t) {
    const base = HORIZON, lit = mood !== 'alarm';
    if (sc === 'hospital') {
      rect(8, base - 52, 118, 52, mood === 'dawn' ? '#3a4048' : '#1a2226');
      rect(8, base - 54, 118, 3, '#2a3238');
      rect(55, base - 66, 24, 12, '#1a2226');
      rect(64, base - 62, 4, 8, '#c03030'); rect(60, base - 58, 12, 3, '#c03030');
      for (let yy = 8; yy < 42; yy += 11) for (let xx = 10; xx < 110; xx += 14) {
        const on = lit && Math.sin(xx + yy + t / 2000) > 0.4;
        rect(8 + xx, base - 52 + yy, 6, 5, on ? '#a8c0b0' : '#0e1414');
      }
      rect(48, base - 16, 18, 16, '#0e1410');
      rect(20, base - 8, 22, 4, '#d0d0d8'); rect(78, base - 8, 22, 4, '#d0d0d8');
      rect(100, base - 22, 2, 18, '#8a8a90'); rect(98, base - 24, 6, 3, '#c0c0c8');
    } else if (sc === 'forest') {
      for (let i = 0; i < 5; i++) {
        const x = 14 + i * 18, th = 36 + (i % 3) * 8;
        rect(x + 3, base - th, 3, th, '#2a1a10');
        rect(x - 2, base - th - 6, 14, 9, '#1a3020');
      }
      // 靠树的油布棚
      for (let i = 0; i < 16; i++) rect(22 + i, base - 28 + Math.floor(i * 0.4), 1, 2, i % 3 ? '#4a5a30' : '#3a4a28');
      rect(20, base - 12, 36, 8, '#3a2a18');
      rect(24, base - 10, 8, 6, '#141410');
    } else if (sc === 'war') {
      rect(10, base - 36, 100, 20, '#2a2820');
      for (let i = 0; i < 8; i++) {
        rect(12 + i * 12, base - 18, 10, 8, '#5a5038');
        rect(14 + i * 12, base - 22, 8, 5, '#6a6048');
      }
      rect(40, base - 48, 4, 30, '#3a3a30'); rect(42, base - 50, 28, 4, '#8a3030');
      rect(70, base - 28, 30, 12, '#1a1814');
    } else if (sc === 'harbor') {
      rect(0, base - 40, 130, 40, '#1a2430');
      for (let i = 0; i < 5; i++) rect(10 + i * 24, base - 38, 20, 16, ['#8a3a2a', '#2a5a7a', '#6a7a3a'][i % 3]);
      rect(50, base - 14, 24, 14, '#0e1418');
    } else if (sc === 'cosmic') {
      rect(16, base - 34, 90, 34, '#1a1428');
      for (let i = 0; i < 6; i++) {
        rect(20 + i * 14, base - 36 - (i % 2) * 4, 12, 4, ['#3a2060', '#1a4050', '#402040'][i % 3]);
      }
      rect(48, base - 14, 20, 14, '#100818');
      rect(30, base - 28, 4, 4, '#c060ff'); rect(70, base - 22, 3, 3, '#40e0c0');
    } else {
      // 城市：废弃大楼一层，当成避难所外壳
      rect(4, base - 58, 128, 58, mood === 'dawn' ? '#2a2630' : '#141a1c');
      rect(4, base - 60, 128, 3, '#2a3234');
      // 垮掉的上层
      for (let i = 0; i < 8; i++) rect(8 + i * 15, base - 60 - (i % 3) * 3, 12, 4 + (i % 2) * 2, '#1a2224');
      for (let yy = 10; yy < 48; yy += 12) for (let xx = 8; xx < 120; xx += 16) {
        const board = (xx + yy) % 32 === 0;
        const on = lit && !board && Math.sin(xx * 0.2 + t / 1800) > 0.55;
        rect(4 + xx, base - 58 + yy, 8, 7, board ? '#3a2a18' : on ? '#c09040' : '#0a1010');
        if (board) { rect(6 + xx, base - 56 + yy, 4, 1, '#5a4a28'); rect(6 + xx, base - 53 + yy, 4, 1, '#5a4a28'); }
      }
      rect(52, base - 18, 22, 18, '#0a0e0c');
      rect(14, base - 10, 16, 6, '#3a3428'); rect(90, base - 12, 20, 8, '#2a3028');
    }
  }
  function campProps(sc, t) {
    const y = GY + 18;
    // 沙袋 / 箱笼 / 晾衣绳 —— 营地生活痕迹
    [[58, 0], [72, 1], [220, 0], [232, 1]].forEach(([x, k]) => {
      rect(x, y - 4 - k, 10, 5, '#6a5a40'); rect(x + 1, y - 5 - k, 8, 2, '#7a6a48');
    });
    rect(88, y - 2, 12, 8, '#4a3a28'); rect(90, y - 6, 8, 4, '#5a4a30');
    rect(200, y - 3, 10, 7, '#3a4a3a'); rect(202, y - 5, 6, 2, '#2a3a2a');
    rect(100, GY - 22, 1, 14, '#5a5a5a'); rect(180, GY - 22, 1, 14, '#5a5a5a');
    rect(100, GY - 22, 80, 1, '#8a8a80');
    for (let i = 0; i < 4; i++) {
      const sx = 110 + i * 16, sway = Math.round(Math.sin(t / 600 + i) * 1);
      rect(sx, GY - 20 + sway, 5, 7, i % 2 ? '#4a6a8a' : '#6a4a3a');
    }
    if (sc === 'forest') {
      rect(40, GY + 20, 14, 3, '#3a2a18');
      rect(42, GY + 16, 4, 4, '#5a4030');
    }
  }
  function weather(t) {
    const sc = chapScene();
    if (sc === 'hospital') rain(t, 70);
    else if (sc === 'harbor') fog(t);
    else if (sc === 'war') rain(t, 35);
    else if (sc === 'forest') spores(t);
    else if (sc === 'cosmic') colorDust(t);
  }

  function ruins(off) {
    S.bg.near.forEach(b => {
      const x = ((b.x - off) % (W * 2) + W * 2) % (W * 2) - 50;
      if (x > W) return;
      rect(x, HORIZON - b.h, b.w, b.h, '#1c2820');
      b.jag.forEach((j, k) => rect(x + k * 3, HORIZON - b.h, 3, j, '#162026'));
      for (let yy = HORIZON - b.h + 10; yy < HORIZON - 6; yy += 9) for (let xx = x + 4; xx < x + b.w - 4; xx += 7) rect(xx, yy, 3, 4, '#0e1612');
    });
  }
  function ground(off, mood) {
    const sc = chapScene();
    const gc = mood === 'dawn' ? '#3a3024'
      : sc === 'hospital' ? '#22272a' : sc === 'harbor' ? '#2a2a28'
      : sc === 'war' ? '#2a2418' : sc === 'forest' ? '#1e2a18' : sc === 'cosmic' ? '#1a1428' : '#2a2418';
    if (S.ground !== gc) { S.ground = gc; document.documentElement.style.setProperty('--ground', gc); }
    rect(0, HORIZON, W, H - HORIZON, gc);
    rect(0, HORIZON, W, 1, '#3a3022');
    S.bg.ground.forEach(g => { const x = ((g.x - off) % (W * 2) + W * 2) % (W * 2); if (x < W) rect(x, g.y, 2, 1, g.c); });
  }
  function prop(p, x) {
    const y = HORIZON + 10;
    if (p.k === 'car') { rect(x, y - 8, 28, 7, p.c); rect(x + 5, y - 13, 15, 5, U.shade(p.c, -0.2)); rect(x + 7, y - 12, 5, 3, '#1a2a2a'); rect(x + 13, y - 12, 5, 3, '#1a2a2a'); rect(x + 3, y - 2, 5, 3, '#151515'); rect(x + 20, y - 2, 5, 3, '#151515'); }
    if (p.k === 'sign') { rect(x + 2, y - 22, 2, 22, '#5a5a5a'); rect(x - 4, y - 26, 14, 7, '#3a6a4a'); rect(x - 2, y - 24, 10, 1, '#c0d0c0'); }
    if (p.k === 'trash') { rect(x, y - 6, 8, 6, '#3a4a3a'); rect(x - 1, y - 7, 10, 2, '#2a3a2a'); }
    if (p.k === 'barrel') { rect(x, y - 9, 7, 9, '#8a3a2a'); rect(x, y - 6, 7, 1, '#5a2a1a'); }
    if (p.k === 'cone') { rect(x + 2, y - 6, 3, 6, '#e07030'); rect(x + 1, y - 3, 5, 1, '#f0f0f0'); rect(x, y, 7, 1, '#e07030'); }
  }

  // ---------- 营地组件 ----------
  function tent(x, y, col, lit) {
    for (let i = 0; i < 14; i++) rect(x + 13 - i, y - 14 + i, i * 2 + 1, 1, i % 4 === 0 ? U.shade(col, -0.2) : col);
    rect(x + 11, y - 6, 5, 6, '#141410');
    rect(x + 13, y - 18, 1, 5, '#6a5a4a');
    if (lit) {
      rect(x + 8, y - 10, 3, 2, '#ffe8a0');
      S.ctx.save(); S.ctx.globalAlpha = 0.15; S.ctx.fillStyle = '#ffe070';
      S.ctx.fillRect(x + 6, y - 12, 7, 5); S.ctx.restore();
    }
  }
  function radioSignal(x, y, p, t) {
    // 书桌旁的破旧终端：专注进度把信号格点亮
    rect(x, y - 6, 8, 5, '#2a3230'); rect(x + 1, y - 5, 6, 3, '#0e1412');
    const n = Math.max(0, Math.min(4, Math.ceil(p * 4)));
    for (let i = 0; i < 4; i++) {
      const on = i < n, h = 1 + i;
      rect(x + 10 + i * 2, y - h, 1, h, on ? (i >= 3 ? '#8fd46f' : '#e8b860') : '#1a221c');
    }
    if (p > 0.98 && (t % 800) < 400) rect(x + 2, y - 4, 2, 1, '#8fd46f');
  }
  function weatherFX(t, w) {
    if (!w || w.id === 'clear') return;
    const c = S.ctx;
    if (w.id === 'rain') {
      c.strokeStyle = 'rgba(160,190,220,0.35)'; c.lineWidth = 1;
      for (let i = 0; i < 40; i++) {
        const x = ((i * 47 + t / 8) % (W + 20)) - 10, y = ((i * 31 + t / 3) % (H + 20));
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1, y + 6); c.stroke();
      }
    } else if (w.id === 'fog') {
      c.save(); c.globalAlpha = 0.18; c.fillStyle = '#9aaba8';
      for (let i = 0; i < 5; i++) c.fillRect(0, HORIZON - 20 + i * 8 + Math.sin(t / 900 + i) * 2, W, 10);
      c.restore();
    } else if (w.id === 'hunt') {
      c.save(); c.globalAlpha = 0.12 + Math.sin(t / 400) * 0.04; c.fillStyle = '#4a1010';
      c.fillRect(0, 0, W, H); c.restore();
    }
  }
  function sparkCabinet(x, y, n) {
    // 营地角落的铁皮火种柜
    rect(x, y - 14, 16, 14, '#3a4240'); rect(x + 1, y - 13, 14, 12, '#1a201c');
    rect(x + 6, y - 8, 4, 2, '#5a6058');
    const show = Math.min(6, n || 0);
    for (let i = 0; i < show; i++) {
      const px = x + 2 + (i % 3) * 4, py = y - 11 + Math.floor(i / 3) * 4;
      rect(px, py, 3, 2, i % 2 ? '#c0a060' : '#6aa8d8');
    }
  }
  function fire(x, y, t, big) {
    rect(x - 6, y, 12, 2, '#5a3a20'); rect(x - 4, y - 1, 8, 2, '#6a4a2a');
    const n = big ? 22 : 14;
    for (let i = 0; i < n; i++) {
      const s = Math.sin(t / 90 + i * 1.7), h = Math.abs(Math.sin(t / 130 + i)) * (big ? 9 : 7);
      const fx = x - 4 + (i % 8) + Math.round(s), fy = y - 1 - Math.round(h * Math.random());
      rect(fx, fy, 1, 1, h > 5 ? '#ffe070' : h > 3 ? '#f0a030' : '#d05020');
    }
    S.ctx.save(); S.ctx.globalAlpha = 0.08 + Math.sin(t / 150) * 0.02; S.ctx.fillStyle = '#ffb040';
    S.ctx.beginPath(); S.ctx.arc(x, y - 3, big ? 34 : 26, 0, Math.PI * 2); S.ctx.fill(); S.ctx.restore();
  }
  function desk(x, y, t, lamp) {
    lamp = lamp == null ? 1 : lamp;
    rect(x, y - 9, 22, 2, '#7a5430'); rect(x + 1, y - 7, 2, 7, '#5a3a20'); rect(x + 19, y - 7, 2, 7, '#5a3a20');
    rect(x + 4, y - 11, 8, 2, '#e8dcb0'); rect(x + 8, y - 11, 1, 2, '#a09070');
    rect(x + 16, y - 20, 1, 11, '#3a3a3a'); rect(x + 13, y - 21, 5, 2, '#5a6a5a');
    if (lamp <= 0) return;
    rect(x + 14, y - 19, 3, 1, '#fff0b0');
    S.ctx.save(); S.ctx.globalAlpha = (0.12 + Math.sin(t / 500) * 0.02) * lamp; S.ctx.fillStyle = '#ffe8a0';
    S.ctx.beginPath(); S.ctx.moveTo(x + 13, y - 19); S.ctx.lineTo(x + 18, y - 19); S.ctx.lineTo(x + 24, y - 8); S.ctx.lineTo(x + 2, y - 8); S.ctx.fill(); S.ctx.restore();
  }
  function wallSprite(x, y, lv, hpPct) {
    const hgt = [12, 18, 24, 30][lv] || 12;
    if (lv === 0) {
      for (let i = 0; i < 3; i++) rect(x + i * 5, y - hgt, 1, hgt, '#6a5a4a');
      for (let k = 0; k < 3; k++) rect(x, y - hgt + 2 + k * 4, 11, 1, '#8a8a8a');
    } else if (lv === 1) {
      for (let i = 0; i < 3; i++) { rect(x + i * 4, y - hgt + (i % 2), 3, hgt, '#7a5a34'); rect(x + i * 4, y - hgt + 4, 3, 1, '#5a3a20'); }
    } else if (lv === 2) {
      rect(x, y - hgt, 12, hgt, '#5a6470'); rect(x, y - hgt, 12, 1, '#8a94a0');
      for (let k = 0; k < 4; k++) { rect(x + 2, y - hgt + 3 + k * 6, 1, 1, '#2a3038'); rect(x + 9, y - hgt + 3 + k * 6, 1, 1, '#2a3038'); }
    } else {
      rect(x, y - hgt, 13, hgt, '#7a7a72'); rect(x, y - hgt, 13, 2, '#9a9a90');
      for (let i = 0; i < 4; i++) rect(x + 1 + i * 3, y - hgt - 3, 1, 3, '#b0b0b8');
      rect(x + 3, y - hgt + 10, 7, 1, '#5a5a52'); rect(x + 2, y - hgt + 20, 8, 1, '#5a5a52');
    }
    if (hpPct != null && hpPct < 0.5) { rect(x + 3, y - hgt + 4, 1, 4, '#1a1a1a'); rect(x + 4, y - hgt + 8, 1, 3, '#1a1a1a'); if (hpPct <= 0) rect(x, y - 4, 13, 4, '#3a3030'); }
    return hgt;
  }
  function tower(x, y, lv, t) {
    const h = 30 + lv * 8;
    rect(x, y - h, 2, h, '#5a4028'); rect(x + 10, y - h, 2, h, '#5a4028');
    for (let k = 8; k < h; k += 10) { rect(x, y - k, 12, 1, '#4a3420'); }
    rect(x - 2, y - h - 2, 16, 3, '#6a4a2a'); rect(x - 1, y - h - 10, 1, 8, '#5a4028'); rect(x + 12, y - h - 10, 1, 8, '#5a4028'); rect(x - 2, y - h - 11, 16, 2, '#4a3a2a');
    const a = Math.sin(t / 1600) * 0.6;
    S.ctx.save(); S.ctx.globalAlpha = 0.08; S.ctx.fillStyle = '#f0f0c0';
    S.ctx.beginPath(); S.ctx.moveTo(x + 6, y - h - 6); S.ctx.lineTo(x + 6 + Math.cos(a - 0.12) * 140, y - h - 6 + Math.sin(a - 0.12) * 140 - 60); S.ctx.lineTo(x + 6 + Math.cos(a + 0.12) * 140, y - h - 6 + Math.sin(a + 0.12) * 140 - 60); S.ctx.fill(); S.ctx.restore();
    rect(x + 4, y - h - 8, 4, 3, '#e0e0b0');
  }
  function garden(x, y, lv, t) {
    for (let i = 0; i < lv * 3; i++) {
      const gx = x + i * 7;
      rect(gx, y, 5, 2, '#4a3420');
      const sw = Math.round(Math.sin(t / 700 + i));
      rect(gx + 2 + sw * 0, y - 3, 1, 3, '#4a8a3a'); rect(gx + 1, y - 4 + (i % 2), 1, 1, '#6ab04a'); rect(gx + 3, y - 4, 1, 1, '#6ab04a');
      if (i % 3 === 0) rect(gx + 2, y - 5, 1, 1, '#e05040');
    }
  }

  // ---------- 精灵绘制 ----------
  const whiteCache = new WeakMap();
  function whiteOf(c) {
    let w = whiteCache.get(c);
    if (!w) { w = document.createElement('canvas'); w.width = c.width; w.height = c.height; const x = w.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, w.width, w.height); whiteCache.set(c, w); }
    return w;
  }
  function spr(s, x, y, o) {
    o = o || {};
    const c = S.ctx, sc = o.scale || 1;
    c.save();
    c.globalAlpha = o.alpha == null ? 1 : o.alpha;
    c.translate(Math.round(x), Math.round(y));
    if (o.rot) c.rotate(o.rot);
    if (o.flip) c.scale(-1, 1);
    c.drawImage(o.white ? whiteOf(s.c) : s.c, -Math.round(s.ax * sc), -Math.round(s.ay * sc), Math.round(s.c.width * sc), Math.round(s.c.height * sc));
    c.restore();
  }
  const frame = (t, ms, n, ph) => Math.floor(t / ms + (ph || 0)) % n;

  function heroSprite(h, pose, f) {
    if (h.id === 'dog') return P.dog(f, pose);
    return P.char(G.Run.heroStats(h).look, pose, f);
  }

  // ---------- 营地 ----------
  function campScene(t, mood) {
    const run = G.S.run;
    const b = run ? run.buildings : { tent: 0, wall: 0, garden: 0, tower: 0 };
    const focusing = S.mode === 'focus';
    const sc = chapScene();
    sky(t, mood);
    if (focusing) dawn(focusPct());
    backdrop(0, mood);
    campShelter(sc, mood, t);
    ground(0, mood);
    campProps(sc, t);
    const list = [];
    const tents = 1 + (b.tent || 0);
    const cols = ['#5a6a3a', '#6a5a3a', '#3a5a6a', '#7a4a3a'];
    const lights = run ? (run.lights || 0) : 0;
    // 帐篷靠栖身建筑一侧，火堆在中央空地
    for (let i = 0; i < tents; i++) list.push({ y: GY - 6, d: () => tent(10 + i * 26, GY - 2, cols[i % 4], lights > i) });
    if (b.garden) list.push({ y: GY + 22, d: () => garden(10, GY + 22, b.garden, t) });
    if (b.tower) list.push({ y: GY - 2, d: () => tower(236, GY, b.tower, t) });
    if (b.bed) list.push({ y: GY + 16, d: () => { rect(34, GY + 14, 18, 4, '#4a3a28'); rect(36, GY + 12, 14, 3, '#6a5a48'); rect(38, GY + 11, 6, 2, '#c0b090'); } });
    if (b.radio) list.push({ y: GY - 4, d: () => { rect(214, GY - 8, 10, 6, '#3a3a40'); rect(216, GY - 14, 1, 6, '#8a8a90'); rect(215, GY - 15, 3, 2, '#c0c0a0'); } });
    const hp = run ? run.wallHp / G.Run.wallMax() : 1;
    list.push({ y: GY + 1, d: () => wallSprite(262, GY + 4, b.wall || 0, hp) });
    list.push({ y: GY + 8, d: () => fire(168, GY + 8, t, mood === 'alarm') });
    // 文明火种柜 + 额外应急灯（学得越多营地越亮）
    list.push({ y: GY + 20, d: () => sparkCabinet(48, GY + 22, (G.S.meta.sparks || []).length) });
    for (let i = 0; i < Math.min(4, Math.max(0, lights - tents)); i++) {
      list.push({ y: GY + 6, d: () => {
        const lx = 90 + i * 18;
        rect(lx, GY - 16, 1, 10, '#4a4a4a'); rect(lx - 1, GY - 17, 3, 2, lights ? '#ffe070' : '#3a3a3a');
        if (lights) { S.ctx.save(); S.ctx.globalAlpha = 0.1; S.ctx.fillStyle = '#ffe070'; S.ctx.beginPath(); S.ctx.arc(lx, GY - 16, 8, 0, Math.PI * 2); S.ctx.fill(); S.ctx.restore(); }
      } });
    }

    const youLook = G.Run.youLook();
    const rit = S.ritual ? t - S.ritual : -1;
    if (rit >= 0 && !focusing) {
      // 进入仪式：走到书桌前 → 坐下 → 点灯
      const walk = Math.min(1, rit / 1300);
      const lamp = rit < 2650 ? 0 : Math.min(1, (rit - 2650) / 400);
      list.push({ y: GY + 1, d: () => desk(116, GY + 2, t, lamp) });
      if (walk < 1) list.push({ y: GY + 4, d: () => spr(P.char(youLook, 'walk', frame(t, 140, 4)), 140 - 30 * walk, GY + 4 - 2 * walk, { flip: true }) });
      else list.push({ y: GY, d: () => spr(P.char(youLook, rit < 2200 ? 'stretch' : 'study', 0), 110, GY + 2) });
      if (rit > 2650 && !S.litOnce) { S.litOnce = true; for (let i = 0; i < 10; i++) S.parts.push({ x: 131 + U.ri(-2, 2), y: GY - 17, vx: U.rnd(-0.06, 0.06), vy: U.rnd(-0.08, -0.02), life: 700, max: 700, col: U.pick(['#fff0b0', '#ffe070']) }); }
    } else if (focusing) {
      const paused = G.S.timer.paused;
      const st = paused ? { pose: (Date.now() - (G.S.timer.pausedAt || Date.now())) > 120000 ? 'doze' : 'sip' } : studyPose(t);
      list.push({ y: GY + 1, d: () => {
        desk(116, GY + 2, t, paused ? 0.4 : 1);
        radioSignal(138, GY - 2, paused ? 0 : focusPct(), t);
      } });
      list.push({ y: GY, d: () => {
        spr(P.char(youLook, st.pose, frame(t, st.pose === 'write' ? 180 : 420, 2)), 110, GY + 2);
        if (st.icon) bubble(116, GY - 26, st.icon, t);
        if (st.pose === 'doze') text('z', 122, GY - 22 - frame(t, 600, 3) * 3, '#c0d0e0');
      } });
      S.sparkT -= 16;
      if (!paused && S.sparkT <= 0) { S.sparkT = 900; S.parts.push({ x: 124 + U.ri(0, 4), y: GY - 12, vx: U.rnd(-0.05, 0.05), vy: -0.12, life: 1400, max: 1400, col: U.pick(['#8fd46f', '#e8b860', '#6aa8d8']) }); }
    } else {
      list.push({ y: GY + 4, d: () => spr(P.char(youLook, mood === 'alarm' ? 'attack' : 'idle', frame(t, 500, 2)), 140, GY + 4) });
    }
    const spots = [[186, GY + 2], [152, GY + 14], [202, GY + 12], [184, GY + 20], [128, GY + 16], [218, GY + 4], [166, GY + 22], [100, GY + 20]];
    const mates = run ? run.team.filter(h => h.id !== 'you') : [];
    mates.forEach((h, i) => {
      const [sx, sy] = spots[i % spots.length];
      if (h.injured) {
        list.push({ y: sy, d: () => { spr(heroSprite(h, 'idle', 0), 20 + i * 18, GY + 22, { rot: -Math.PI / 2 }); text('z', 30 + i * 18, GY + 4 - (frame(t, 600, 3)) * 2, '#c0d0e0'); } });
        return;
      }
      const working = focusing && i % 2 === 0;
      const em = mood === 'night' && !focusing ? emoteOf(t, i) : null;
      const pose = mood === 'alarm' ? 'attack' : working ? 'work' : focusing ? 'read' : em ? em.pose : 'idle';
      list.push({ y: sy, d: () => {
        spr(heroSprite(h, pose, frame(t, working ? 380 : em ? 260 : 520, 2, i * 0.37)), sx, sy, { flip: sx > 168 && mood !== 'alarm' && i % 2 === 1 });
        if (em) bubble(sx, sy - 28, em.icon, t);
      } });
    });
    if (G.Run.hasRelic && run && G.Run.hasRelic('dog')) {
      const dx = 150 + Math.sin(t / 2200) * 30;
      list.push({ y: GY + 18, d: () => spr(P.dog(frame(t, 200, 2), 'idle'), dx, GY + 18, { flip: Math.cos(t / 2200) < 0 }) });
    }
    // 围墙外的丧尸
    const pr = S.pressure;
    const want = mood === 'alarm' ? 7 : (focusing ? 1 : 2) + Math.round(pr * 5);
    const ch = G.Run.chapter && G.Run.chapter();
    const zpool = ch ? ch.pool.filter(k => k !== 'spitter') : ['walker', 'runner', 'bloater'];
    while (S.campZ.length < want) S.campZ.push({ x: U.ri(290, 340), y: GY + U.ri(-2, 16), dir: -1, kind: U.pick(['walker'].concat(zpool)), zi: U.ri(0, 2), spd: U.rnd(0.006, 0.014), ph: Math.random() * 4 });
    if (S.campZ.length > want) S.campZ.length = want;
    S.campZ.forEach(z => {
      z.x += z.dir * z.spd * 16;
      const press = mood === 'alarm' || pr > 0.25;
      const minX = mood === 'alarm' ? 280 : 288 - Math.round(pr * 14);
      if (z.x < minX) { z.x = minX; z.dir = press ? 0 : 1; }
      if (z.dir === 0 && !press) z.dir = 1;
      if (z.x > 330) z.dir = -1;
      const pose = z.dir === 0 ? (frame(t, 300, 2, z.ph) ? 'attack' : 'idle') : 'walk';
      const fy = (z.kind === 'crow' || z.kind === 'color') ? 26 + Math.round(Math.sin(t / 300 + z.ph) * 3) : 0;
      list.push({ y: z.y, d: () => spr(P.enemy(z.kind, pose, frame(t, 220, 4, z.ph), z.zi), z.x, z.y - fy, { flip: z.dir <= 0 }) });
    });
    list.sort((a, c) => a.y - c.y).forEach(o => o.d());
    weatherFX(t, run && run.weather);
    if (pr > 0.02) {
      const g = S.ctx.createLinearGradient(W, 0, W * 0.55, 0);
      g.addColorStop(0, 'rgba(150,20,20,' + (pr * 0.45) + ')'); g.addColorStop(1, 'rgba(150,20,20,0)');
      S.ctx.fillStyle = g; S.ctx.fillRect(0, 0, W, H);
    }
  }

  // 专注进度：天色从深夜慢慢转向黎明
  function focusPct() {
    const tm = G.S.timer;
    return tm.mode === 'focus' && tm.total ? Math.max(0, Math.min(1, 1 - G.Timer.remaining() / tm.total)) : 0;
  }
  function dawn(p) {
    if (p <= 0) return;
    const c = S.ctx;
    c.save();
    c.globalAlpha = p * 0.3; c.fillStyle = '#5a6a9a'; c.fillRect(0, 0, W, HORIZON);
    const g = c.createLinearGradient(0, HORIZON, 0, HORIZON - 70);
    g.addColorStop(0, 'rgba(240,150,90,' + (p * 0.55) + ')'); g.addColorStop(1, 'rgba(240,150,90,0)');
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, HORIZON - 70, W, 70);
    c.restore();
  }

  // 学习时的小动作：大部分时间在写和看，偶尔翻页、思考、喝水、伸懒腰，快结束时会打哈欠
  const STUDY = [['study', 30], ['write', 30], ['flip', 10], ['think', 12, 'dots'], ['sip', 6], ['stretch', 5], ['think', 7, 'bulb']];
  function studyPose(t) {
    const seg = Math.floor(t / 3800), h = (seg * 2654435761 >>> 0) % 100;
    if (focusPct() > 0.8 && h % 11 === 0) return { pose: 'yawn' };
    let acc = 0;
    for (const [pose, w, icon] of STUDY) { acc += w; if (h < acc) return { pose, icon: icon && (t % 3800) > 900 ? icon : null }; }
    return { pose: 'study' };
  }

  // ---------- 队友的小表情 ----------
  const EMOTES = [
    { pose: 'wave', icon: 'heart' }, { pose: 'cheer', icon: 'note' }, { pose: 'read', icon: 'book' },
    { pose: 'idle', icon: 'dots' }, { pose: 'cheer', icon: 'star' }, { pose: 'wave', icon: 'bang' },
  ];
  function emoteOf(t, i) {
    const per = 7000, k = Math.floor((t + i * 2300) / per);
    if ((t + i * 2300) % per > 2600) return null;
    const hsh = (k * 2654435761 + i * 97) >>> 0;
    if (hsh % 3 === 0) return null;
    return EMOTES[hsh % EMOTES.length];
  }
  function bubble(x, y, icon, t) {
    y = Math.round(y - Math.abs(Math.sin(t / 260)) * 1);
    rect(x - 5, y - 6, 11, 8, '#0a0f0b'); rect(x - 4, y - 5, 9, 6, '#f0ecd8'); rect(x - 1, y + 2, 2, 1, '#0a0f0b'); rect(x - 1, y + 1, 2, 1, '#f0ecd8');
    const c = S.ctx;
    const px = (a, b, col) => { c.fillStyle = col; c.fillRect(x - 3 + a, y - 4 + b, 1, 1); };
    const shape = { bulb: ['0110', '1111', '0110', '0110'], heart: ['0101', '1111', '1111', '0110'], note: ['0011', '0010', '0010', '1110'], book: ['1111', '1011', '1011', '1111'], dots: ['0000', '0000', '1010', '0000'], star: ['0010', '1111', '0110', '1001'], bang: ['0010', '0010', '0000', '0010'] }[icon];
    const col = { bulb: '#e0b020', heart: '#e04060', note: '#3a6ad0', book: '#8a4a2a', dots: '#404040', star: '#e0a020', bang: '#d03030' }[icon];
    shape.forEach((row, b) => [...row].forEach((v, a) => { if (v === '1') { px(a + 1, b, col); if (icon === 'dots') px(a + 3, b, col); } }));
  }

  // ---------- 远征行军 ----------
  function walkScene(t) {
    const off = t * 0.02;
    sky(t, 'night'); backdrop(off, 'night'); if (chapScene() === 'city') ruins(off * 0.5); ground(off);
    S.bg.props.forEach(p => { const x = ((p.x - off) % (W * 2) + W * 2) % (W * 2) - 30; if (x < W) prop(p, x); });
    const run = G.S.run;
    const team = run ? run.team.filter(h => !h.injured) : [];
    team.forEach((h, i) => {
      const x = 180 - i * 20, y = GY + 6 + (i % 2) * 8;
      spr(heroSprite(h, 'walk', frame(t, 140, 4, i * 0.5)), x, y);
    });
    if (run && G.Run.hasRelic('dog')) spr(P.dog(frame(t, 120, 2), 'idle'), 200, GY + 16);
  }

  // ---------- 休息篝火 ----------
  function restScene(t) {
    sky(t, 'night'); backdrop(0, 'night'); if (chapScene() === 'city') ruins(80); ground(30);
    fire(160, GY + 10, t, false);
    const run = G.S.run;
    const team = run ? run.team.filter(h => !h.injured) : [];
    const pos = [[136, GY + 8, false], [184, GY + 8, true], [124, GY + 18, false], [196, GY + 18, true], [146, GY + 22, false], [174, GY + 22, true], [110, GY + 12, false]];
    team.forEach((h, i) => {
      const [x, y, flip] = pos[i % pos.length];
      spr(heroSprite(h, 'study', frame(t, 900, 2, i * 0.3)), x, y, { flip });
      if (i % 3 === 2) text(frame(t, 700, 2) ? 'z' : 'Z', x + (flip ? -6 : 6), y - 26 - frame(t, 700, 3) * 2, '#a0b8d0');
    });
    if (run && G.Run.hasRelic('dog')) spr(P.dog(0, 'idle'), 160, GY + 22);
  }

  // ---------- 战斗 ----------
  function unitSprite(d, t) {
    const u = d.u;
    if (u.isWall) return null;
    if (u.side === 'E') {
      if (u.kind === 'boss' || u.kind === 'maw' || u.kind === 'root' || u.kind === 'cthulhu') return P.enemy(u.kind, 'idle', frame(t, 260, 4));
      const pose = d.pose === 'attack' ? 'attack' : d.pose === 'hurt' ? 'hurt' : (u.kind === 'doctor' || u.kind === 'colonel') ? 'idle' : 'walk';
      const anim = pose === 'walk' || u.kind === 'crow' || u.kind === 'color' || u.kind === 'wolf' || u.kind === 'doctor' || u.kind === 'colonel';
      return P.enemy(u.kind, pose, anim ? frame(t, (u.kind === 'crow' || u.kind === 'color') ? 140 : 260, 4, d.ph) : 0, u.zi);
    }
    if (u.pet) return P.dog(frame(t, 180, 2), d.pose === 'cheer' ? 'attack' : d.pose);
    const pose = d.pose || 'idle';
    return P.char(u.look, pose, pose === 'idle' || pose === 'cheer' ? frame(t, pose === 'cheer' ? 200 : 480, 2, d.ph) : 0);
  }

  function layout(b) {
    const disp = {};
    const rank = { tank: 0, brawler: 1, engineer: 1, dog: 1, you: 3, gunner: 2, hunter: 3, support: 3, medic: 4 };
    const allies = b.units.filter(u => u.side === 'A' && !u.isWall).sort((a, c) => (rank[a.role] || 2) - (rank[c.role] || 2));
    allies.forEach((u, i) => { const x = 128 - i * 17, y = GY + (i % 2 ? 16 : 4); disp[u.uid] = mkDisp(u, Math.max(14, x), y); });
    const wall = b.units.find(u => u.isWall);
    if (wall) disp[wall.uid] = mkDisp(wall, 144, GY + 12);
    let ei = 0;
    b.units.filter(u => u.side === 'E').forEach(u => { placeEnemy(disp, u, ei++); });
    S.bt.ei = ei;
    return disp;
  }
  function placeEnemy(disp, u, i) {
    if (u.isBoss) { disp[u.uid] = mkDisp(u, 262, GY + 14); return; }
    const x = 176 + i * 17, y = GY + (i % 2 ? 16 : 4);
    disp[u.uid] = mkDisp(u, x > 306 ? 190 + (i % 7) * 16 : x, x > 306 ? y + 6 : y);
  }
  function mkDisp(u, x, y) { return { u, x, y, hx: x, ox: 0, oy: 0, flash: 0, hp: u.hp, dying: 0, alpha: 1, pose: 'idle', poseT: 0, ph: Math.random() * 3, kb: 0, fy: u.fly ? 18 : 0 }; }

  S.playBattle = function (b, opts) {
    S.mode = 'battle';
    S.bt = { b, opts, cur: null, wait: 700, paused: false, done: false, pending: null };
    S.bt.disp = layout(b);
    S.nums = []; S.projs = []; S.parts = [];
  };
  S.stopBattle = function () { S.bt = null; };
  S.queueSkill = function (ev) { if (S.bt) S.bt.pending = ev; };
  S.pauseBattle = function (p) { if (S.bt) S.bt.paused = p; };

  function num(x, y, txt, col, big) { S.nums.push({ x, y, txt, col, t: 0, big }); }
  function burst(x, y, col, n, spd) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: U.rnd(-1, 1) * (spd || 0.06), vy: U.rnd(-1.2, 0.2) * (spd || 0.06), life: 500, max: 500, col, g: 0.0002 }); }

  function applyHits(hits, heal) {
    const disp = S.bt.disp;
    (hits || []).forEach(h => {
      const d = disp[h.uid]; if (!d) return;
      d.hp = h.hp;
      const top = d.y - spriteH(d) - 2;
      if (heal) { num(d.x, top - 4, '+' + h.amt, '#8fd46f'); burst(d.x, d.y - 10, '#8fd46f', 6); return; }
      d.flash = 120; d.kb = d.u.side === 'A' ? -3 : 3; d.pose = 'hurt'; d.poseT = 220;
      num(d.x + U.ri(-3, 3), top - 4, String(h.dmg) + (h.crit ? '!' : ''), h.crit ? '#ffe040' : d.u.side === 'A' ? '#ff7060' : '#ffffff', h.crit);
      burst(d.x, d.y - 10, d.u.side === 'E' ? '#6a2020' : '#c03030', h.crit ? 8 : 4);
      if (h.crit) S.shake = Math.max(S.shake, 3);
      if (h.kill && !d.u.isWall) { d.dying = 0.001; G.SFX.play('die'); }
    });
    if (!heal && hits && hits.length) G.SFX.play(hits.some(h => h.crit) ? 'crit' : 'hit');
    if (heal) G.SFX.play('heal');
  }
  const SH = { boss: 42, maw: 40, doctor: 44, colonel: 44, root: 44, cthulhu: 44, brute: 32, crow: 28, wolf: 14, color: 28 };
  function spriteH(d) { return d.u.isWall ? 26 : SH[d.u.kind] || (d.u.pet ? 10 : 22); }

  function makeAnim(ev) {
    const disp = S.bt.disp;
    const src = disp[ev.src], tgt = ev.tgt && disp[ev.tgt];
    const steps = [];
    let dur = 300, upd = null;
    if (ev.t === 'atk' && src && tgt) {
      const ranged = ev.kind === 'bullet' || ev.kind === 'arrow' || ev.kind === 'acid' || ev.kind === 'color';
      if (ranged) {
        dur = 520;
        steps.push({ at: 0, fn: () => { src.pose = 'attack'; src.poseT = 380; G.SFX.play(ev.kind === 'bullet' ? 'shoot' : 'arrow'); if (ev.kind === 'bullet') src.muzzle = 70; } });
        steps.push({ at: 60, fn: () => S.projs.push({ x0: src.x + (src.u.side === 'A' ? 8 : -8), y0: src.y - 12, x1: tgt.x, y1: tgt.y - spriteH(tgt) / 2, t: 0, dur: ev.kind === 'bullet' ? 110 : 220, kind: ev.kind }) });
        steps.push({ at: ev.kind === 'bullet' ? 180 : 290, fn: () => applyHits(ev.hits) });
      } else {
        dur = 560;
        const dir = src.u.side === 'A' ? 1 : -1;
        const dist = (tgt.x - src.hx) - dir * (tgt.u.isWall ? 10 : 14);
        upd = p => { src.ox = p < 0.4 ? dist * (p / 0.4) : dist * (1 - (p - 0.4) / 0.6); src.oy = p < 0.4 ? -Math.sin(p / 0.4 * Math.PI) * 4 : 0; };
        steps.push({ at: 170, fn: () => { src.pose = 'attack'; src.poseT = 260; } });
        steps.push({ at: 230, fn: () => applyHits(ev.hits) });
        if (ev.hits.length > 1) steps.push({ at: 330, fn: () => applyHits([]) });
        if (ev.drain) steps.push({ at: 340, fn: () => applyHits([ev.drain], true) });
      }
      if (ev.boom) steps.push({ at: dur - 60, fn: () => { S.shake = 6; G.SFX.play('boom'); burst(tgt.x, tgt.y - 10, '#9ab060', 16, 0.1); applyHits(ev.boom); } });
      if (ev.boom) dur += 250;
    } else if (ev.t === 'heal' && src) {
      dur = 520;
      steps.push({ at: 0, fn: () => { src.pose = 'attack'; src.poseT = 300; } });
      steps.push({ at: 240, fn: () => applyHits(ev.hits, true) });
    } else if (ev.t === 'aoe' && src) {
      dur = 860;
      upd = p => { src.oy = p < 0.45 ? -Math.sin(p / 0.45 * Math.PI) * 14 : 0; };
      steps.push({ at: 380, fn: () => { S.shake = 9; G.SFX.play('boom'); burst(src.x, GY + 10, '#6a3a2a', 20, 0.12); applyHits(ev.hits); } });
    } else if (ev.t === 'summon') {
      dur = 700;
      steps.push({ at: 100, fn: () => { ev.units.forEach(uid => { const u = S.bt.b.units.find(x => x.uid === uid); if (u) { placeEnemy(disp, u, S.bt.ei++); disp[uid].alpha = 0; disp[uid].fade = true; } }); G.SFX.play('hurt'); } });
    } else if (ev.t === 'skill') {
      dur = 1400;
      steps.push({ at: 0, fn: () => { S.flash = 1; G.SFX.play('skill'); } });
      steps.push({ at: 400, fn: () => { ev.hits.forEach(h => { const d = disp[h.uid]; if (d) for (let i = 0; i < 6; i++) S.parts.push({ x: d.x + U.ri(-8, 8), y: d.y - 50 - U.ri(0, 20), vx: 0, vy: 0.18, life: 260, max: 260, col: U.pick(['#ffe070', '#ffffff', '#8fd46f']) }); }); } });
      steps.push({ at: 680, fn: () => { S.shake = 6; applyHits(ev.hits); if (ev.heals.length) applyHits(ev.heals, true); } });
    }
    return { el: 0, dur, steps, upd };
  }

  function battleUpdate(dt) {
    const bt = S.bt; if (!bt) return;
    const sp = bt.speed || G.S.meta.settings.speed || 1;
    Object.values(bt.disp).forEach(d => {
      if (d.flash > 0) d.flash -= dt * sp;
      if (d.poseT > 0) { d.poseT -= dt * sp; if (d.poseT <= 0) d.pose = 'idle'; }
      if (d.muzzle > 0) d.muzzle -= dt * sp;
      d.kb *= 0.85;
      if (d.dying > 0 && d.dying < 1) d.dying = Math.min(1, d.dying + dt * sp / 600);
      if (d.fade) { d.alpha = Math.min(1, d.alpha + dt / 400); if (d.alpha >= 1) d.fade = false; }
    });
    if (bt.cur) {
      bt.cur.el += dt * sp;
      bt.cur.steps.forEach(s => { if (!s.done && bt.cur.el >= s.at) { s.done = true; s.fn(); } });
      if (bt.cur.upd) bt.cur.upd(Math.min(1, bt.cur.el / bt.cur.dur));
      if (bt.cur.el >= bt.cur.dur) { bt.cur.steps.forEach(s => { if (!s.done) { s.done = true; s.fn(); } }); bt.cur = null; bt.wait = 140; }
      return;
    }
    if (bt.done) return;
    if (bt.paused) return;
    if (bt.wait > 0) { bt.wait -= dt * sp; return; }
    let ev;
    if (bt.pending) { ev = bt.pending; bt.pending = null; }
    else ev = G.Combat.step(bt.b);
    if (!ev) return;
    if (ev.t === 'end') {
      bt.done = true;
      if (ev.win) { Object.values(bt.disp).forEach(d => { if (d.u.side === 'A' && !d.dying && !d.u.isWall) { d.pose = 'cheer'; d.poseT = 99999; } }); }
      setTimeout(() => { if (S.bt === bt) { bt.opts.onEnd(ev.win); } }, 900);
      return;
    }
    bt.cur = makeAnim(ev);
    if (bt.opts.onEvent) bt.opts.onEvent(ev);
  }

  function battleScene(t) {
    const bt = S.bt, b = bt.b;
    const mood = b.type === 'fight' ? 'night' : 'alarm';
    sky(t, mood); backdrop(0, mood);
    if (b.type === 'fight' && chapScene() === 'city') ruins(40);
    ground(0, mood);
    if (b.type !== 'fight') { tent(10, GY - 4, '#5a6a3a'); tent(40, GY - 4, '#6a5a3a'); fire(80, GY + 8, t, true); }
    const ds = Object.values(bt.disp).sort((a, c) => a.y - c.y);
    ds.forEach(d => {
      const u = d.u;
      const x = d.x + d.ox + d.kb, y = d.y + d.oy - (d.fy ? d.fy + Math.round(Math.sin(t / 260 + d.ph) * 2) : 0);
      if (u.isWall) {
        const lv = G.S.run.buildings.wall || 0;
        wallSprite(x - 6, y, lv, d.hp / u.maxHp);
        bar(x, y - ([12, 18, 24, 30][lv] || 12) - 4, d.hp, u.maxHp, '#c0c0a0', 16);
        return;
      }
      const s = unitSprite(d, t); if (!s) return;
      const scale = u.kind === 'brute' ? 1.5 : 1;
      if (d.dying > 0) {
        spr(s, x, y, { flip: u.side === 'E', scale, rot: (u.side === 'E' ? 1 : -1) * Math.min(1, d.dying * 2) * Math.PI / 2, alpha: 1 - Math.max(0, d.dying - 0.5) * 1.6 });
        return;
      }
      spr(s, x, y, { flip: u.side === 'E', scale, alpha: d.alpha });
      if (d.flash > 0) spr(s, x, y, { flip: u.side === 'E', scale, white: true, alpha: 0.85 });
      if (d.muzzle > 0) { rect(x + 9, y - 13, 3, 2, '#fff0a0'); rect(x + 12, y - 12, 2, 1, '#ffb040'); }
      if (!u.isBoss) bar(x, y - (u.fly ? 10 : spriteH(d)) - 2, d.hp, u.maxHp, u.side === 'A' ? '#8fd46f' : '#e06a55', 14);
    });
    const boss = ds.find(d => d.u.isBoss);
    if (boss) { rect(80, 6, 160, 5, '#0a0f0b'); rect(81, 7, Math.max(0, Math.round(158 * boss.hp / boss.u.maxHp)), 3, '#c03050'); }
    S.projs = S.projs.filter(p => {
      p.t += 16; const k = Math.min(1, p.t / p.dur);
      const x = p.x0 + (p.x1 - p.x0) * k, y = p.y0 + (p.y1 - p.y0) * k - (p.kind === 'acid' || p.kind === 'color' ? Math.sin(k * Math.PI) * 14 : 0);
      if (p.kind === 'bullet') { rect(x - 4, y, 5, 1, '#fff0a0'); rect(x, y, 1, 1, '#ffffff'); }
      else if (p.kind === 'arrow') { rect(x - 5, y, 6, 1, '#a07040'); rect(x, y - 1, 1, 3, '#d0d0d0'); }
      else if (p.kind === 'color') { rect(x - 2, y - 2, 4, 4, '#c060ff'); rect(x - 1, y - 1, 2, 2, '#40e0c0'); rect(x, y, 1, 1, '#ffe060'); }
      else { rect(x - 1, y - 1, 3, 3, '#9ad040'); rect(x, y, 1, 1, '#e0ff80'); }
      return k < 1;
    });
  }
  function bar(x, y, v, max, col, w) {
    w = w || 14;
    rect(x - w / 2 - 1, y - 1, w + 2, 4, '#0a0f0b');
    rect(x - w / 2, y, Math.max(0, Math.round(w * v / max)), 2, col);
  }

  // ---------- 主循环 ----------
  function loop(now) {
    const dt = Math.min(64, now - (S.last || now));
    S.last = now; S.t = now;
    if (S.pressure > 0 && !document.hidden) S.pressure = Math.max(0, S.pressure - dt / 45000);
    const c = S.ctx;
    c.save();
    if (S.shake > 0.2) { c.translate(U.ri(-1, 1) * Math.ceil(S.shake / 3), U.ri(-1, 1) * Math.ceil(S.shake / 3)); S.shake *= 0.86; }
    try {
      if (S.mode === 'battle' && S.bt) { battleUpdate(dt); battleScene(now); }
      else if (S.mode === 'walk') walkScene(now);
      else if (S.mode === 'rest') restScene(now);
      else campScene(now, S.mode === 'alarm' ? 'alarm' : S.mode === 'dawn' ? 'dawn' : 'night');
      weather(now);
    } catch (e) { console.error(e); }
    S.parts = S.parts.filter(p => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; c.globalAlpha = Math.max(0, p.life / p.max); rect(p.x, p.y, 1, 1, p.col); c.globalAlpha = 1; return p.life > 0; });
    S.nums = S.nums.filter(n => { n.t += dt; const k = n.t / 800; c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; text(n.txt, n.x, n.y - k * 12, n.col, n.big ? 2 : 1); c.globalAlpha = 1; return k < 1; });
    c.restore();
    if (S.flash > 0) { c.globalAlpha = S.flash; c.fillStyle = '#fffbe0'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; S.flash = Math.max(0, S.flash - dt / 500); }
    requestAnimationFrame(loop);
  }

  S.init = function (canvas) {
    S.canvas = canvas; canvas.width = W; canvas.height = H;
    S.ctx = canvas.getContext('2d');
    S.ctx.imageSmoothingEnabled = false;
    precompute();
    S.fit();
    window.addEventListener('resize', S.fit);
    requestAnimationFrame(loop);
  };

  // 画面铺满屏幕：优先填满，但左右最多裁掉 14%，剩下的高度交给下方地面延伸
  S.fit = function () {
    const c = S.canvas, fill = document.getElementById('groundFill');
    const vw = window.innerWidth, vh = window.innerHeight;
    if (vw <= 860) { c.removeAttribute('style'); if (fill) fill.removeAttribute('style'); return; }
    const s = Math.min(Math.max(vw / W, vh / H), vw / (W * 0.86));
    const w = Math.round(W * s), h = Math.round(H * s);
    // 矮屏把画面上移（裁掉一点天空），给底部操作栏让出地面，别挡住人物和篝火
    const dock = document.getElementById('main'), dh = dock && dock.offsetHeight ? dock.offsetHeight + 16 : 150;
    const k = Math.max(0, Math.min(Math.round((GY + 10) * s - (vh - dh - 10)), Math.round(h * 0.2)));
    Object.assign(c.style, { width: w + 'px', height: h + 'px', left: Math.round((vw - w) / 2) + 'px', top: -k + 'px' });
    if (fill) fill.style.top = (h - k) + 'px';
    // 日记框的底边要停在人物头顶（含气泡）之上
    const headY = Math.round((GY - 34) * s - k);
    document.documentElement.style.setProperty('--story-max', Math.max(120, headY - 64 - 10) + 'px');
  };

  // 离开、漏掉抽查时，围墙外的丧尸会逼近；人回来后慢慢退去
  S.addPressure = v => { S.pressure = Math.min(1, S.pressure + v); };

  S.sync = function () {
    const r = G.S.run;
    if (S.bt && r && r.phase === 'battle') { S.mode = 'battle'; return; }
    if (S.bt && (!r || r.phase !== 'battle')) S.bt = null;
    if (!r) { S.mode = 'camp'; return; }
    S.mode = ({ focus: 'focus', map: 'walk', node: 'walk', resting: 'rest', threat: 'alarm', over: r.result && r.result.win ? 'dawn' : 'camp' })[r.phase] || 'camp';
  };

  G.Scene = S;
})(window.G);
