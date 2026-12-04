'use strict';
(function (G) {
  const U = G.U, P = G.P;
  const W = 320, H = 168, HORIZON = 118, GY = 134;
  const S = { mode: 'camp', ctx: null, canvas: null, t: 0, last: 0, nums: [], parts: [], projs: [], shake: 0, flash: 0, bt: null, campZ: [], bg: null, sparkT: 0, pressure: 0, ritual: null, hotspots: [], hover: null, tip: null, camX: 0, camY: 0 };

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
  // 中文徽记（像素字库只有数字符号）；画在整数格上减少发糊
  function tag(str, x, y, col) {
    const c = S.ctx;
    x = Math.round(x); y = Math.round(y);
    c.save();
    c.imageSmoothingEnabled = false;
    c.font = 'bold 11px "Microsoft YaHei UI", "PingFang SC", sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillStyle = '#0a0f0b';
    c.fillText(str, x + 1, y + 1);
    c.fillStyle = col || '#e8d8a0';
    c.fillText(str, x, y);
    c.restore();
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
  // 描边块 + 顶边高光，家具统一用这一套
  function box(x, y, w, h, fill, edge) {
    edge = edge || '#070a08';
    rect(x, y, w, h, edge);
    if (w > 2 && h > 2) rect(x + 1, y + 1, w - 2, h - 2, fill);
  }
  function lift(x, y, w, h, fill, edge, top) {
    box(x, y, w, h, fill, edge);
    if (w > 3 && h > 3) rect(x + 1, y + 1, w - 2, 1, top || '#c8b898');
  }
  function foot(x, y, w) { rect(x + 1, y, Math.max(2, w - 2), 1, '#050705'); }

  function sky(t, mood, tall) {
    // 夜色略提亮；落脚场景换天色，一眼能分出大楼/学校/工厂
    const sc = tall ? shelterScene() : null;
    let bands = mood === 'alarm' ? ['#1a0e12', '#24121a', '#2e161c', '#3a1a1e', '#46201e']
      : mood === 'dawn' ? ['#2a2a4a', '#4a3a5a', '#7a4a5a', '#c06a50', '#e8a060']
      : ['#101820', '#141e28', '#182430', '#1c2a34', '#223038'];
    if (mood !== 'alarm' && mood !== 'dawn' && sc) {
      const skies = {
        school: ['#0c1a22', '#102430', '#143040', '#1a3848', '#204050'],
        factory: ['#1a100c', '#221610', '#2a1c12', '#322218', '#3a2a1c'],
        hospital: ['#0e181c', '#142024', '#1a2a30', '#203038', '#283840'],
        harbor: ['#0a1420', '#101c2c', '#162438', '#1c2c44', '#243450'],
        war: ['#18140e', '#201810', '#281c12', '#302214', '#382818'],
        forest: ['#0c1810', '#122018', '#182820', '#1e3028', '#243830'],
        cosmic: ['#100818', '#180c28', '#201038', '#2a1448', '#341858'],
        metro: ['#0c1014', '#12181c', '#182024', '#1e282c', '#243034'],
        church: ['#101018', '#16141e', '#1c1a26', '#22202e', '#2a2636'],
        market: ['#14100c', '#1c1610', '#241c14', '#2c2218', '#34281c'],
        library: ['#10141c', '#161a24', '#1c202c', '#242834', '#2c3040'],
      };
      if (skies[sc]) bands = skies[sc];
    }
    const y0 = tall ? CAM_TOP - 8 : 0;
    const bh = Math.ceil((HORIZON - y0) / bands.length);
    bands.forEach((c, i) => {
      const y = y0 + i * bh;
      const h = Math.min(bh, HORIZON - y);
      if (h > 0) rect(0, y, W, h, c);
    });
    if (mood !== 'dawn') {
      S.bg.stars.forEach(s => { const on = Math.sin(t / 700 + s.p) > -0.3; if (on) rect(s.x, s.y, 1, 1, Math.sin(t / 400 + s.p) > 0.6 ? '#f0f0d0' : '#8a9a90'); });
      if (tall) S.bg.stars.forEach(s => {
        const sy = y0 + 8 + ((s.y * 5 + Math.floor(s.p * 20)) % Math.max(12, -y0 - 16));
        const on = Math.sin(t / 700 + s.p + 1.7) > -0.15;
        if (on) rect((s.x * 3 + 11) % W, sy, 1, 1, Math.sin(t / 400 + s.p) > 0.5 ? '#f0f0d0' : '#8a9a90');
      });
      const mx = 224, my = 18;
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
  // 营地外观：优先本局/设置里选的避难所，选「跟随章节」则用章节场景
  function shelterScene() {
    const list = (G.D && G.D.SHELTERS) || [];
    const pick = (G.S.run && G.S.run.shelter) || (G.S.meta && G.S.meta.settings && G.S.meta.settings.shelter);
    if (pick === 'chapter' || !pick) return chapScene();
    if (list.some(s => s.id === pick)) return pick;
    return chapScene();
  }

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
  // 可选避难所：废弃学校（教学楼 + 操场旗杆）
  // 学校远景：教学楼抬高，保证营地右上角能看见整排窗和旗杆
  function school(off, mood) {
    const base = HORIZON;
    const x = IN_W + 4, w = W - IN_W - 6, h = 96;
    rect(x, base - h, w, h, mood === 'dawn' ? '#5a5860' : '#2a3840');
    rect(x, base - h, w, 5, '#8a4840');
    rect(x + 2, base - h - 12, w - 4, 12, '#4a5048');
    rect(x + w / 2 - 20, base - h - 26, 40, 14, '#3a4038');
    rect(x + w / 2 - 2, base - h - 42, 4, 18, '#7a6048');
    for (let row = 0; row < 5; row++) for (let col = 0; col < 3; col++) {
      const wx = x + 6 + col * 20, wy = base - h + 10 + row * 16;
      const lit = Math.sin(col * 2.2 + row + S.t / 2200) > 0.3;
      rect(wx, wy, 14, 11, lit ? (mood === 'alarm' ? '#8a4030' : '#e8d888') : '#0a1418');
      rect(wx + 6, wy, 1, 11, '#2a3a40');
      rect(wx, wy + 5, 14, 1, '#2a3a40');
    }
    rect(x + w / 2 - 8, base - 18, 16, 18, '#0a1014');
    rect(x + 6, base - h + 8, 12, 5, '#d03030');
    rect(x + 9, base - h + 4, 6, 12, '#d03030');
    tag('校', x + 8, base - h + 16, '#e0c070');
  }
  // 工厂远景：烟囱顶出楼顶，锈车间占满右侧天际
  function factory(off, mood) {
    const base = HORIZON;
    const x = IN_W + 4, w = W - IN_W - 6, h = 70;
    rect(IN_W + 8, base - 110, 14, 110, mood === 'dawn' ? '#6a6058' : '#2a2620');
    rect(IN_W + 5, base - 116, 20, 8, '#4a4440');
    for (let k = 0; k < 8; k++) {
      const puff = IN_W + 10 + Math.round(Math.sin(S.t / 480 + k) * 4);
      rect(puff, base - 120 - k * 7, 10 - Math.min(6, k), 5, '#6a6860');
    }
    rect(x + 22, base - h, w - 24, h, mood === 'dawn' ? '#5a4a40' : '#2e2218');
    rect(x + 22, base - h, w - 24, 4, '#a05028');
    for (let yy = 8; yy < h - 6; yy += 12) for (let xx = 28; xx < w - 8; xx += 14) {
      rect(x + xx, base - h + yy, 10, 8, Math.sin(xx + yy + S.t / 1600) > 0.15 ? '#7a4020' : '#0a0c0c');
    }
    rect(x + 30, base - h - 20, 3, 20, '#5a5a50');
    rect(x + 28, base - h - 22, 52, 3, '#b08840');
    rect(x + 76, base - h - 20, 2, 28, '#6a6a60');
    tag('厂', x + 36, base - h + 12, '#c08050');
  }
  // 地铁站：入口亭 + 铁轨
  function metro(off, mood) {
    const base = HORIZON;
    const x = IN_W + 6, w = W - IN_W - 8;
    rect(x, base - 52, w, 52, mood === 'dawn' ? '#3a4448' : '#1a2428');
    rect(x + 10, base - 64, w - 20, 14, '#2a3438');
    rect(x + 18, base - 72, 8, 10, '#c0a040');
    for (let i = 0; i < 4; i++) rect(x + 12 + i * 22, base - 44, 14, 18, '#0a1014');
    rect(x + 8, base - 18, w - 16, 4, '#8a8a80');
    for (let i = 0; i < 8; i++) {
      const rx = Math.round(((i * 28 - off * 0.5) % (W + 40) + W + 40) % (W + 40) - 20);
      rect(rx, base - 4, 22, 2, '#4a4a48'); rect(rx + 2, base - 2, 2, 2, '#6a6a60'); rect(rx + 16, base - 2, 2, 2, '#6a6a60');
    }
    tag('站', x + 14, base - 56, '#a0c0c8');
  }
  // 礼拜堂：歪尖顶 + 碎彩窗
  function church(off, mood) {
    const base = HORIZON;
    const x = IN_W + 10, w = 88, h = 78;
    rect(x, base - h, w, h, mood === 'dawn' ? '#4a4850' : '#242830');
    rect(x + w / 2 - 10, base - h - 28, 20, 28, '#2a2c34');
    rect(x + w / 2 - 2, base - h - 40, 4, 14, '#8a8a80');
    rect(x + w / 2 - 14, base - h - 8, 28, 8, '#5a3030');
    const glass = ['#c04060', '#40a0c0', '#e0c040', '#60c080'];
    for (let i = 0; i < 4; i++) {
      rect(x + 10 + i * 18, base - h + 16, 12, 22, glass[i]);
      rect(x + 15 + i * 18, base - h + 16, 1, 22, '#1a1c20');
      rect(x + 10 + i * 18, base - h + 26, 12, 1, '#1a1c20');
    }
    rect(x + w / 2 - 8, base - 16, 16, 16, '#0a0c10');
    tag('堂', x + 14, base - h + 8, '#c0a070');
  }
  // 露天市集：遮阳棚与摊架
  function market(off, mood) {
    const base = HORIZON;
    const awn = ['#8a3030', '#3a5a7a', '#6a7a30', '#7a5a30'];
    for (let i = 0; i < 5; i++) {
      const x = Math.round(IN_W + 8 + i * 22 - (off * 0.15) % 8);
      const h = 28 + (i % 3) * 6;
      rect(x, base - h, 20, h, mood === 'dawn' ? '#4a3a30' : '#2a2218');
      rect(x - 2, base - h - 6, 24, 6, awn[i % 4]);
      for (let k = 0; k < 3; k++) rect(x + 2 + k * 5, base - h + 4, 3, 4, Math.sin(tSkin(i + k)) > 0 ? '#c09040' : '#1a1410');
    }
    rect(IN_W + 4, base - 8, W - IN_W - 6, 3, '#5a4030');
    tag('市', IN_W + 12, base - 40, '#d0a060');
  }
  function tSkin(n) { return S.t / 1600 + n; }
  // 图书馆：柱廊与大窗
  function library(off, mood) {
    const base = HORIZON;
    const x = IN_W + 6, w = W - IN_W - 8, h = 86;
    rect(x, base - h, w, h, mood === 'dawn' ? '#4a4850' : '#2a2c38');
    rect(x, base - h, w, 6, '#6a5a40');
    for (let i = 0; i < 5; i++) {
      rect(x + 8 + i * 18, base - h + 10, 6, h - 18, '#3a3c48');
      rect(x + 8 + i * 18, base - h + 8, 6, 3, '#8a7a58');
    }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const lit = Math.sin(c + r + S.t / 2100) > 0.2;
      rect(x + 16 + c * 28, base - h + 22 + r * 18, 18, 12, lit ? '#e0c878' : '#0c1018');
    }
    rect(x + w / 2 - 10, base - 20, 20, 20, '#0a0e14');
    tag('图', x + 20, base - h + 14, '#c0b080');
  }
  // 营地门前街 + 楼上窗外远景（随楼层加高，右侧景色贯穿）
  function yardSkin(sc, mood, t) {
    const x0 = IN_W + 4;
    const street = FLOOR_Y + 8;
    const far = sc === 'school' ? '#142028' : sc === 'factory' ? '#18100c' : sc === 'hospital' ? '#141c20'
      : sc === 'harbor' ? '#0e1824' : sc === 'war' ? '#181410' : sc === 'forest' ? '#101810'
      : sc === 'cosmic' ? '#100818' : sc === 'metro' ? '#101418' : sc === 'church' ? '#14141c'
      : sc === 'market' ? '#18140e' : sc === 'library' ? '#12141c' : '#12181a';
    const sil = sc === 'school' ? '#1a2830' : sc === 'factory' ? '#221810' : sc === 'hospital' ? '#1a2428'
      : sc === 'harbor' ? '#1a2838' : sc === 'war' ? '#221c14' : sc === 'forest' ? '#1a2818'
      : sc === 'cosmic' ? '#1a1028' : sc === 'metro' ? '#1a2228' : sc === 'church' ? '#1c1c28'
      : sc === 'market' ? '#221810' : sc === 'library' ? '#1a1c28' : '#1a221c';
    rect(x0, CAM_TOP + 4, W - x0 - 2, street - (CAM_TOP + 4), far);
    for (let i = 0; i < 6; i++) {
      const bx = x0 + 4 + i * 18;
      const bh = 28 + (i * 17) % 40;
      rect(bx, FLOOR3 - bh, 14 + (i % 3) * 4, bh, sil);
    }
    if (sc === 'school') {
      rect(x0 + 6, FLOOR2 - 50, 72, 58, mood === 'dawn' ? '#4a5058' : '#243038');
      rect(x0 + 6, FLOOR2 - 50, 72, 3, '#8a4840');
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
        const lit = Math.sin(c + r + t / 2000) > 0.25;
        rect(x0 + 12 + c * 22, FLOOR2 - 42 + r * 12, 16, 8, lit ? '#e0d070' : '#0c1418');
      }
      rect(x0 + 10, FLOOR2 - 46, 10, 4, '#d03030');
      rect(x0 + 12, FLOOR2 - 50, 6, 10, '#d03030');
      const pole = x0 + 88;
      rect(pole, FLOOR3 - 20, 2, street - (FLOOR3 - 20), '#9a9a98');
      const flap = Math.round(Math.sin(t / 480) * 2);
      rect(pole + 2, FLOOR3 - 18 + flap, 22, 12, mood === 'alarm' ? '#6a2030' : '#3a5888');
      rect(pole + 2, FLOOR3 - 14 + flap, 16, 1, '#e0c060');
      rect(x0, street - 4, W - x0, 3, '#6a5040');
      for (let i = 0; i < 6; i++) rect(x0 + 6 + i * 16, street - 5, 10, 1, '#d0b060');
      rect(x0 + 4, street + 6, 36, 5, '#3a4a38');
      rect(x0 + 50, street + 4, 20, 8, '#2a3428');
      tag('操', pole + 4, FLOOR3, '#8ab0c0');
    } else if (sc === 'factory') {
      rect(x0 + 4, ATTIC - 10, 14, street - (ATTIC - 10), mood === 'dawn' ? '#5a5048' : '#2a2620');
      rect(x0 + 1, ATTIC - 14, 20, 6, '#4a4440');
      for (let k = 0; k < 6; k++) {
        const puff = x0 + 6 + Math.round(Math.sin(t / 500 + k) * 3);
        rect(puff, ATTIC - 18 - k * 6, 9 - Math.min(5, k), 4, '#6a6860');
      }
      rect(x0 + 22, FLOOR2 - 36, W - x0 - 26, street - (FLOOR2 - 36), '#2e2218');
      rect(x0 + 22, FLOOR2 - 36, W - x0 - 26, 3, '#a05028');
      for (let yy = FLOOR2 - 26; yy < street - 8; yy += 10) for (let xx = x0 + 28; xx < W - 8; xx += 14) {
        rect(xx, yy, 10, 6, Math.sin(xx + yy + t / 1400) > 0.2 ? '#7a4020' : '#0a0c0c');
      }
      rect(x0 + 26, FLOOR2 - 48, 3, 14, '#5a5a50');
      rect(x0 + 24, FLOOR2 - 50, 48, 3, '#b08840');
      [[x0 + 28, 18], [x0 + 52, 14], [x0 + 76, 16]].forEach(([tx, th], i) => {
        rect(tx, street - th, 14, th, i % 2 ? '#8a3a28' : '#3a4a4a');
        rect(tx + 2, street - th + 3, 10, 1, '#2a2018');
      });
      rect(x0, street - 2, W - x0, 3, '#4a3020');
      tag('烟', x0 + 2, ATTIC, '#a09080');
    } else if (sc === 'hospital') {
      rect(x0 + 8, FLOOR2 - 44, 70, 54, mood === 'dawn' ? '#4a5058' : '#2a3438');
      rect(x0 + 8, FLOOR2 - 44, 70, 3, '#c8d0d0');
      rect(x0 + 34, FLOOR2 - 56, 18, 12, '#2a3438');
      rect(x0 + 40, FLOOR2 - 54, 3, 9, '#c03030'); rect(x0 + 37, FLOOR2 - 51, 9, 3, '#c03030');
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        rect(x0 + 14 + c * 20, FLOOR2 - 36 + r * 12, 14, 8, Math.sin(c + r + t / 1800) > 0.3 ? '#a8c0b0' : '#121a1a');
      }
      rect(x0 + 84, street - 22, 28, 14, '#3a4048');
      rect(x0 + 88, street - 26, 18, 6, '#2a3038');
      rect(x0, street - 3, W - x0, 3, '#4a5058');
      tag('医', x0 + 12, FLOOR2 - 40, '#c06060');
    } else if (sc === 'harbor') {
      rect(x0, street - 18, W - x0, 18, mood === 'dawn' ? '#3a4a6a' : '#0e1a26');
      for (let i = 0; i < 10; i++) rect(x0 + i * 12, street - 14 + (i % 4), 8, 1, '#2a4058');
      rect(x0 + 10, FLOOR3 - 30, 4, street - (FLOOR3 - 30) - 14, '#3a3020');
      rect(x0 + 4, FLOOR3 - 32, 40, 3, '#8a5a20');
      [[x0 + 50, 16, '#8a3a2a'], [x0 + 74, 12, '#2a5a7a'], [x0 + 96, 14, '#6a7a3a']].forEach(([tx, th, c]) => {
        rect(tx, street - th - 16, 20, th, c);
      });
      tag('港', x0 + 16, FLOOR3 - 20, '#8ab0c8');
    } else if (sc === 'war') {
      [[x0 + 8, 36], [x0 + 50, 28], [x0 + 86, 32]].forEach(([bx, bh], i) => {
        rect(bx, street - bh, 28, bh, mood === 'dawn' ? '#3a3028' : '#1a1814');
        for (let k = 0; k < 3; k++) rect(bx + 4 + k * 7, street - bh + 6, 4, 4, '#0e100e');
        if (i === 0) { rect(bx - 4, street - 12, 18, 8, '#2a3020'); rect(bx + 16, street - 20, 3, 12, '#4a4a38'); }
      });
      for (let i = 0; i < 10; i++) {
        rect(x0 + 4 + i * 11, street - 7, 1, 6, '#6a6a60');
        rect(x0 + 4 + i * 11, street - 8, 5, 1, '#8a8a80');
      }
      rect(x0 + 100, street - 34, 2, 34, '#5a4a30');
      rect(x0 + 102, street - 32, 10, 5, mood === 'alarm' ? '#8a2020' : '#4a3030');
      tag('垒', x0 + 12, street - 40, '#a08060');
    } else if (sc === 'forest') {
      for (let i = 0; i < 7; i++) {
        const tx = x0 + 6 + i * 16, th = 34 + (i % 4) * 8;
        rect(tx + 3, street - th, 3, th, '#2a1a10');
        rect(tx, street - th - 8, 10, 10, mood === 'dawn' ? '#3a5a30' : '#1a3020');
      }
      [[x0 + 20, 20], [x0 + 70, 16]].forEach(([hx, hh]) => {
        rect(hx, street - hh, 24, hh, '#3a2a20');
        rect(hx - 2, street - hh - 5, 28, 5, '#5a3030');
        rect(hx + 9, street - 8, 6, 8, '#1a1410');
      });
      tag('林', x0 + 24, street - 48, '#6a9060');
    } else if (sc === 'cosmic') {
      for (let i = 0; i < 5; i++) {
        const bx = x0 + 8 + i * 20;
        rect(bx, FLOOR3 - 20 - i * 4, 14, 40 + i * 4, '#1a1428');
        if (Math.sin(t / 900 + i) > 0) rect(bx + 4, FLOOR3 - 10, 4, 4, ['#c060ff', '#40e0c0', '#ffe060'][i % 3]);
      }
      const pit = x0 + 48;
      for (let yy = 0; yy < 12; yy++) for (let xx = -14; xx <= 14; xx++) {
        if (xx * xx + yy * yy * 2 < 200) rect(pit + xx, street - 2 - yy, 1, 1, yy > 7 ? '#1a1028' : '#2a1840');
      }
      rect(pit - 2, street - 14, 4, 4, '#c060ff');
      tag('星', x0 + 10, FLOOR3 - 24, '#c080ff');
    } else if (sc === 'metro') {
      rect(x0 + 6, FLOOR2 - 40, 90, 50, '#1a2428');
      rect(x0 + 16, FLOOR2 - 52, 70, 14, '#2a3438');
      for (let i = 0; i < 3; i++) rect(x0 + 22 + i * 24, FLOOR2 - 34, 16, 22, '#0a1014');
      rect(x0 + 10, street - 10, W - x0 - 14, 3, '#8a8a80');
      for (let i = 0; i < 6; i++) rect(x0 + 12 + i * 18, street - 6, 14, 2, '#4a4a48');
      tag('轨', x0 + 20, FLOOR2 - 46, '#a0c0c8');
    } else if (sc === 'church') {
      rect(x0 + 16, FLOOR2 - 48, 64, 58, mood === 'dawn' ? '#4a4850' : '#242830');
      rect(x0 + 40, FLOOR2 - 72, 16, 24, '#2a2c34');
      rect(x0 + 46, FLOOR2 - 84, 3, 14, '#8a8a80');
      const glass = ['#c04060', '#40a0c0', '#e0c040'];
      for (let i = 0; i < 3; i++) {
        rect(x0 + 24 + i * 18, FLOOR2 - 36, 12, 20, glass[i]);
        rect(x0 + 29 + i * 18, FLOOR2 - 36, 1, 20, '#1a1c20');
      }
      rect(x0 + 40, street - 16, 14, 16, '#0a0c10');
      tag('堂', x0 + 22, FLOOR2 - 44, '#c0a070');
    } else if (sc === 'market') {
      const awn = ['#8a3030', '#3a5a7a', '#6a7a30', '#7a5a30'];
      for (let i = 0; i < 4; i++) {
        const sx = x0 + 8 + i * 26, sh = 30 + (i % 2) * 8;
        rect(sx, street - sh, 22, sh, '#2a2218');
        rect(sx - 2, street - sh - 6, 26, 6, awn[i]);
        rect(sx + 4, street - sh + 6, 6, 5, Math.sin(t / 1400 + i) > 0 ? '#c09040' : '#1a1410');
      }
      rect(x0, street - 3, W - x0, 3, '#5a4030');
      tag('市', x0 + 14, street - 48, '#d0a060');
    } else if (sc === 'library') {
      rect(x0 + 8, FLOOR2 - 50, 96, 60, mood === 'dawn' ? '#4a4850' : '#2a2c38');
      rect(x0 + 8, FLOOR2 - 50, 96, 4, '#6a5a40');
      for (let i = 0; i < 4; i++) {
        rect(x0 + 16 + i * 22, FLOOR2 - 46, 5, 46, '#3a3c48');
        rect(x0 + 16 + i * 22, FLOOR2 - 48, 5, 3, '#8a7a58');
      }
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
        rect(x0 + 24 + c * 26, FLOOR2 - 30 + r * 16, 16, 10, Math.sin(c + r + t / 2000) > 0.2 ? '#e0c878' : '#0c1018');
      }
      tag('图', x0 + 28, FLOOR2 - 44, '#c0b080');
    } else {
      rect(x0 + 8, FLOOR3 - 40, 40, 56, '#1a221c');
      rect(x0 + 12, FLOOR3 - 32, 10, 8, Math.sin(t / 1800) > 0 ? '#c09040' : '#0e1612');
      rect(x0 + 28, FLOOR3 - 18, 10, 8, '#0e1612');
      rect(x0 + 56, FLOOR2 - 20, 34, 48, '#16201a');
      for (let k = 0; k < 10; k++) rect(x0 + 56 + k * 3, FLOOR2 - 28, 3, 6 + (k % 4) * 4, '#121a16');
      rect(x0 + 20, ATTIC + 10, 28, 36, '#141c18');
      for (let k = 0; k < 5; k++) if (Math.sin(t / 1600 + k) > 0.3) rect(x0 + 24 + (k % 3) * 8, ATTIC + 16 + Math.floor(k / 3) * 12, 4, 5, '#a08040');
      rect(286, FLOOR_Y + 16, 28, 8, '#1a1412');
      rect(292, FLOOR_Y + 10, 14, 6, '#100e0c');
      rect(x0 + 4, street + 8, 22, 6, '#2a2418');
      rect(x0 + 40, street + 10, 16, 4, '#1a1612');
    }
  }
  function ash(t) {
    S.ctx.save(); S.ctx.globalAlpha = 0.35;
    for (let i = 0; i < 36; i++) {
      const x = (i * 51 + Math.floor(t / 28) * (1 + i % 2)) % W;
      const y = (i * 33 + t / 40) % (HORIZON + 8);
      S.ctx.fillStyle = i % 3 ? '#8a8078' : '#c0b8b0';
      S.ctx.fillRect(x, y, 1, 1);
    }
    S.ctx.restore();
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
    const sc = shelterScene();
    const skipCity = { forest: 1, cosmic: 1, school: 1, factory: 1, metro: 1, church: 1, market: 1, library: 1, harbor: 1, war: 1 };
    if (!skipCity[sc]) city(off * 0.2, mood);
    if (sc === 'hospital') hospital(off, mood);
    else if (sc === 'harbor') harbor(off, mood);
    else if (sc === 'war') war(off, mood);
    else if (sc === 'forest') forest(off, mood);
    else if (sc === 'cosmic') cosmic(off, mood);
    else if (sc === 'school') school(off, mood);
    else if (sc === 'factory') factory(off, mood);
    else if (sc === 'metro') metro(off, mood);
    else if (sc === 'church') church(off, mood);
    else if (sc === 'market') market(off, mood);
    else if (sc === 'library') library(off, mood);
  }


  // 营地栖身之所：剖面庇护所（按落脚场景换墙面与装饰）
  function campShelter(sc, mood, t) {
    const top = WALL_TOP, floor = FLOOR_Y, lit = mood !== 'alarm';
    const run = G.S.run, b = (run && run.buildings) || {};
    const cold = run && run.weather ? (run.weather.cold || 0) : 0;
    const school = sc === 'school', factory = sc === 'factory';
    const walls = {
      school: mood === 'dawn' ? '#4a5040' : '#2a3428',
      factory: mood === 'dawn' ? '#4a3a32' : '#2a1e18',
      hospital: mood === 'dawn' ? '#4a5458' : '#2a3438',
      harbor: mood === 'dawn' ? '#3a4a58' : '#1a2834',
      war: mood === 'dawn' ? '#4a4030' : '#2a2418',
      forest: mood === 'dawn' ? '#3a4a38' : '#1e2a1c',
      cosmic: mood === 'dawn' ? '#3a2a4a' : '#1a1428',
      metro: mood === 'dawn' ? '#3a4448' : '#1a2228',
      church: mood === 'dawn' ? '#4a4850' : '#242830',
      market: mood === 'dawn' ? '#4a3a30' : '#2a2218',
      library: mood === 'dawn' ? '#4a4858' : '#2a2c38',
    };
    const wall = walls[sc] || (mood === 'dawn' ? '#322e36' : '#1a1e1c');
    rect(0, top, IN_W, floor - top, wall);
    // 学校：墙裙 + 黑板；工厂：铁皮管道；其它场景各自室内装饰
    if (school) {
      rect(0, floor - 14, IN_W, 14, '#3a4a38');
      for (let i = 0; i < 8; i++) rect(6 + i * 24, floor - 12, 14, 1, '#6a7a58');
      const boardY = top + Math.floor((floor - top) * 0.22);
      rect(36, boardY, 110, 40, '#14241c');
      rect(40, boardY + 3, 102, 34, '#1e3228');
      for (let i = 0; i < 6; i++) rect(46 + i * 15, boardY + 8, 11, 1, '#4a6a58');
      for (let i = 0; i < 5; i++) rect(48 + i * 18, boardY + 18, 12, 1, '#3a5a48');
      rect(80, boardY + 38, 20, 3, '#c0a060');
      rect(40, boardY + 40, 8, 3, '#d0c8a0');
      tag('教', 78, boardY + 16, '#8aba90');
      rect(8, boardY + 8, 16, 20, '#3a2a18');
      rect(10, boardY + 10, 12, 16, '#5a4030');
      rect(160, boardY + 6, 14, 18, '#2a3a48');
      for (let i = 0; i < 3; i++) rect(20 + i * 28, floor - 28, 8, 10, '#4a5a40');
    } else if (factory) {
      for (let y = top; y < floor; y += 5) {
        rect(0, y, IN_W, 2, y % 10 ? '#241810' : '#32241c');
        rect(0, y + 2, IN_W, 1, '#1a120e');
      }
      rect(0, top, IN_W, 4, '#5a4030');
      rect(6, top + 10, IN_W - 18, 4, '#7a6a50');
      rect(18, top + 10, 4, 40, '#5a4a3a');
      rect(86, top + 8, 4, 48, '#5a4a3a');
      rect(148, top + 14, 4, 36, '#5a4a3a');
      rect(6, top + 36, 50, 4, '#8a4a28');
      rect(60, top + 48, 90, 3, '#6a5a48');
      rect(70, top + 48, 3, floor - (top + 48) - 14, '#5a4a3a');
      rect(100, top + 22, 12, 12, '#4a5058');
      rect(103, top + 25, 6, 6, '#c0a060');
      rect(130, top + 28, 16, 10, '#3a4038');
      tag('厂', 26, top + 22, '#c89060');
    } else if (sc === 'hospital') {
      rect(0, floor - 12, IN_W, 12, '#3a484c');
      for (let i = 0; i < 10; i++) rect(4 + i * 19, floor - 10, 12, 1, '#c8d0d0');
      rect(40, top + 16, 80, 28, '#e8eef0');
      rect(70, top + 20, 4, 20, '#c03030'); rect(62, top + 28, 20, 4, '#c03030');
      rect(10, top + 20, 18, 24, '#4a5a60');
      rect(150, top + 18, 22, 30, '#3a4a50');
      tag('护', 48, top + 22, '#c06060');
    } else if (sc === 'harbor') {
      for (let y = top; y < floor; y += 6) rect(0, y, IN_W, 1, '#2a3848');
      rect(20, top + 14, 60, 8, '#8a5a20');
      rect(100, top + 20, 50, 6, '#3a3020');
      [[30, 14], [70, 10], [120, 12]].forEach(([cx, ch], i) => {
        rect(cx, floor - ch - 8, 18, ch, ['#8a3a2a', '#2a5a7a', '#6a7a3a'][i]);
      });
      tag('仓', 24, top + 18, '#8ab0c8');
    } else if (sc === 'war') {
      for (let i = 0; i < 6; i++) rect(10 + i * 30, top + 12, 22, 14, '#2a2418');
      rect(0, floor - 10, IN_W, 10, '#3a3428');
      for (let i = 0; i < 12; i++) { rect(6 + i * 16, floor - 16, 10, 6, '#4a5040'); rect(8 + i * 16, floor - 18, 6, 2, '#5a6050'); }
      rect(140, top + 20, 30, 4, '#8a3030');
      tag('防', 20, top + 18, '#a08060');
    } else if (sc === 'forest') {
      for (let i = 0; i < 4; i++) {
        rect(16 + i * 44, top + 10, 4, floor - top - 24, '#2a1a10');
        rect(12 + i * 44, top + 6, 12, 8, '#1a3020');
      }
      rect(0, floor - 10, IN_W, 10, '#2a3420');
      tag('木', 40, top + 22, '#6a9060');
    } else if (sc === 'cosmic') {
      for (let i = 0; i < 8; i++) {
        const col = ['#c060ff', '#40e0c0', '#ffe060', '#ff60a0'][i % 4];
        if (Math.sin(t / 700 + i) > 0.1) rect(12 + i * 22, top + 14 + (i % 3) * 10, 6, 6, col);
      }
      rect(40, top + 30, 90, 20, '#1a1028');
      tag('落', 70, top + 34, '#c080ff');
    } else if (sc === 'metro') {
      for (let y = top; y < floor; y += 8) {
        for (let x = 0; x < IN_W; x += 12) rect(x, y, 11, 7, ((x + y) / 8 | 0) % 2 ? '#2a3438' : '#1e282c');
      }
      rect(20, top + 16, 40, 20, '#0a1014');
      rect(80, top + 16, 40, 20, '#0a1014');
      rect(0, floor - 8, IN_W, 3, '#8a8a80');
      tag('站', 28, top + 20, '#a0c0c8');
    } else if (sc === 'church') {
      const glass = ['#c04060', '#40a0c0', '#e0c040', '#60c080'];
      for (let i = 0; i < 4; i++) {
        rect(20 + i * 40, top + 10, 24, 36, glass[i]);
        rect(31 + i * 40, top + 10, 1, 36, '#1a1c20');
        rect(20 + i * 40, top + 27, 24, 1, '#1a1c20');
      }
      rect(70, floor - 28, 40, 4, '#5a4a30');
      tag('祷', 80, top + 22, '#c0a070');
    } else if (sc === 'market') {
      const awn = ['#8a3030', '#3a5a7a', '#6a7a30'];
      for (let i = 0; i < 3; i++) {
        rect(16 + i * 56, top + 8, 48, 6, awn[i]);
        rect(20 + i * 56, top + 16, 40, 28, '#3a2a20');
        rect(28 + i * 56, top + 22, 10, 8, Math.sin(t / 1200 + i) > 0 ? '#c09040' : '#1a1410');
      }
      tag('摊', 24, top + 20, '#d0a060');
    } else if (sc === 'library') {
      for (let i = 0; i < 5; i++) {
        rect(12 + i * 36, top + 8, 28, floor - top - 20, '#3a2a1c');
        for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
          rect(15 + i * 36 + c * 8, top + 12 + r * 12, 6, 9, ['#8a3030', '#2a4a6a', '#6a5a30', '#4a3a58'][(i + r + c) % 4]);
        }
      }
      tag('书', 50, top + 18, '#c0b080');
    } else {
      for (let i = 0; i < 5; i++) {
        rect(16 + i * 34, top + 18 + (i % 2) * 10, 22, 16, '#242820');
        rect(18 + i * 34, top + 20 + (i % 2) * 10, 18, 2, '#1a1e1a');
      }
      rect(8, top + 8, 3, floor - top - 20, '#2a2a28');
      rect(4, top + 40, 40, 2, '#3a3a38');
      rect(150, top + 28, 28, 18, '#2a2420');
      rect(154, top + 32, 20, 2, '#1a1614');
    }
    const winMap = {
      school: [[10, 40], [100, 40]],
      factory: [[14, 24], [70, 24], [126, 24]],
      hospital: [[16, 36], [90, 36]],
      church: [[18, 28], [70, 28], [122, 28]],
      library: [[14, 30], [80, 34], [140, 28]],
      metro: [[20, 36], [100, 36]],
    };
    const wins = winMap[sc] || [[12, 32], [58, 36], [112, 30]];
    wins.forEach(([wx, ww], i) => {
      const wy = top + (school || sc === 'church' ? 12 : 8);
      const wh = school ? 26 : sc === 'church' ? 30 : 22;
      const boarded = G.Run.hasTech && (G.Run.hasTech('boards') || G.Run.hasTech('watch'));
      const board = boarded ? (i !== wins.length - 1 || !G.Run.hasTech('watch')) : (!school && !factory && sc !== 'church' && (i === 1 || (cold >= 2 && i === 0)));
      rect(wx, wy, ww, wh, factory ? '#0a0806' : '#0a1014');
      if (board) {
        for (let k = 0; k < 4; k++) rect(wx + 2 + k * Math.max(4, (ww - 8) / 4), wy + 2, 4, wh - 4, '#3a2a18');
        rect(wx + 4, wy + wh / 2, ww - 8, 1, '#5a4a28');
      } else {
        const glow = lit && Math.sin(t / 1600 + i) > 0.2;
        let glass = glow ? (mood === 'alarm' ? '#6a2820' : '#1a3040') : '#0e1820';
        if (school) glass = glow ? '#2a4a38' : '#102018';
        else if (factory) glass = glow ? '#4a2818' : '#120e0a';
        else if (sc === 'cosmic') glass = glow ? '#402060' : '#14081c';
        else if (sc === 'church') glass = ['#c04060', '#40a0c0', '#e0c040'][i % 3];
        else if (sc === 'library') glass = glow ? '#e0c878' : '#0c1018';
        else if (sc === 'hospital') glass = glow ? '#a8c0b0' : '#121a1a';
        rect(wx + 2, wy + 2, ww - 4, wh - 4, glass);
        if (school) {
          rect(wx + ww / 3, wy + 2, 1, wh - 4, '#2a3438');
          rect(wx + (ww * 2) / 3, wy + 2, 1, wh - 4, '#2a3438');
          rect(wx + 2, wy + wh / 2, ww - 4, 1, '#2a3438');
        } else if (factory) {
          for (let gx = 4; gx < ww - 4; gx += 6) rect(wx + gx, wy + 2, 1, wh - 4, '#2a2018');
          for (let gy = 4; gy < wh - 4; gy += 6) rect(wx + 2, wy + gy, ww - 4, 1, '#2a2018');
        } else if (sc !== 'church') {
          rect(wx + ww / 2 - 1, wy + 2, 1, wh - 4, '#2a3438');
          rect(wx + 2, wy + 11, ww - 4, 1, '#2a3438');
        }
        if (cold >= 1 && !factory && sc !== 'church') {
          S.ctx.save(); S.ctx.globalAlpha = 0.35 + cold * 0.1; S.ctx.fillStyle = '#d0e0e8';
          for (let fy = 0; fy < wh - 4; fy += 3) for (let fx = 0; fx < ww - 4; fx += 4) {
            if ((fx + fy + i) % 5 < 2) S.ctx.fillRect(wx + 2 + fx, wy + 2 + fy, 2, 2);
          }
          S.ctx.restore();
        }
      }
    });
    const iron = G.Run.hasTech && G.Run.hasTech('door');
    const doorY = floor - 36;
    const knock = (S.threat || 0) > 0.28 && ((t % 8000) < 420);
    const dx = knock && (Math.floor(t / 45) % 2) ? 1 : 0;
    if (iron) {
      rect(168 + dx, doorY, 22, 36, factory ? '#4a4038' : '#3a4048');
      rect(170 + dx, doorY + 2, 18, 32, factory ? '#2a241c' : '#2a3038');
      rect(172 + dx, doorY + 12, 4, 6, '#8a9098');
      rect(184 + dx, doorY + 18, 2, 3, '#c0a060');
      for (let k = 0; k < 3; k++) rect(172 + dx, doorY + 4 + k * 10, 14, 1, '#1a2024');
    } else {
      rect(168 + dx, doorY + 4, 22, 32, '#0a0e0c');
      rect(170 + dx, doorY + 6, 8, 14, school ? '#1a2818' : '#1a2218');
      rect(184 + dx, doorY + 16, 4, 3, '#c0a060');
    }
    const beams = { school: '#4a5a40', factory: '#5a4030', hospital: '#c8d0d0', harbor: '#8a5a20', war: '#5a4a30', forest: '#3a4a30', cosmic: '#4a3060', metro: '#8a8a80', church: '#5a4a30', market: '#6a4a30', library: '#6a5a40' };
    rect(0, top - 2, IN_W, 3, beams[sc] || '#2a2218');
    // 场景徽记（门外可见）
    if (sc === 'hospital') {
      rect(IN_W + 8, top + 6, 10, 8, '#c03030'); rect(IN_W + 11, top + 3, 4, 14, '#c03030');
    } else if (sc === 'forest') {
      rect(8, top + 2, 3, 8, '#2a1a10'); rect(5, top - 2, 10, 5, '#1a3020');
    } else if (sc === 'war') {
      rect(IN_W + 12, top + 8, 18, 4, '#8a3030');
    } else if (sc === 'cosmic') {
      rect(IN_W + 6, top + 10, 4, 4, '#c060ff'); rect(IN_W + 16, top + 16, 3, 3, '#40e0c0');
    } else if (school) {
      rect(4, top + 4, 22, 12, '#1a2820');
      tag('校', 8, top + 6, '#8ab090');
    } else if (factory) {
      rect(4, top + 4, 28, 10, '#3a2a20');
      tag('厂', 10, top + 5, '#c08050');
    } else if (sc === 'metro') {
      rect(4, top + 4, 24, 10, '#2a3438'); tag('轨', 8, top + 5, '#a0c0c8');
    } else if (sc === 'church') {
      rect(4, top + 4, 22, 10, '#2a2c34'); tag('堂', 8, top + 5, '#c0a070');
    } else if (sc === 'market') {
      rect(4, top + 4, 24, 10, '#3a2a20'); tag('市', 8, top + 5, '#d0a060');
    } else if (sc === 'library') {
      rect(4, top + 4, 24, 10, '#2a2c38'); tag('图', 8, top + 5, '#c0b080');
    } else if (sc === 'harbor') {
      rect(4, top + 4, 24, 10, '#1a2834'); tag('港', 8, top + 5, '#8ab0c8');
    }
    if (b.stove) rect(140, floor - 4, 22, 4, '#3a3a40');
    void run;
  }
  function yard(t) {
    const threat = S.threat || 0;
    const x0 = IN_W + 6;
    rect(x0, 46, 16, 26, '#101412');
    rect(x0 + 4, 52, 5, 7, Math.sin(t / 700) > 0.72 ? '#7a2818' : '#070a08');
    rect(300, FLOOR_Y + 22, 6, 3, '#0a0a0a');
    S.ctx.save();
    S.ctx.globalAlpha = 0.14 + threat * 0.12;
    S.ctx.fillStyle = '#1a2824';
    S.ctx.fillRect(IN_W, FLOOR_Y - 8, W - IN_W, 16);
    S.ctx.restore();
  }
  function campProps(sc, t, mood) {
    const run = G.S.run;
    const floors = {
      school: ['#2a3428', '#323c30', '#1a241c', '#1e2420'],
      factory: ['#2a1e16', '#32261c', '#1a120e', '#1a1410'],
      hospital: ['#2a3438', '#323c40', '#1a2224', '#1a2226'],
      harbor: ['#1a2830', '#223040', '#0e1820', '#121c28'],
      war: ['#2a2418', '#322c20', '#1a1610', '#1a1612'],
      forest: ['#1e2a1c', '#263428', '#121a12', '#141c14'],
      cosmic: ['#1a1428', '#221c30', '#100818', '#120a1a'],
      metro: ['#1a2228', '#222a30', '#101418', '#12161a'],
      church: ['#242830', '#2c3038', '#14141c', '#16161e'],
      market: ['#2a2218', '#322a20', '#1a1410', '#1a1410'],
      library: ['#2a2c38', '#323440', '#1a1c24', '#181a22'],
    };
    const f = floors[sc] || ['#241c16', '#2a221c', '#1a1612', '#141210'];
    for (let y = FLOOR_Y; y < H; y += 7) {
      const a = ((y / 7) | 0) % 2 ? f[0] : f[1];
      rect(0, y, IN_W, 6, a);
      rect(0, y, IN_W, 1, f[2]);
    }
    if (sc === 'school') {
      for (let x = 8; x < IN_W - 8; x += 36) rect(x, FLOOR_Y + 2, 22, 1, '#4a5a40');
    } else if (sc === 'factory') {
      for (let x = 4; x < IN_W; x += 8) rect(x, FLOOR_Y + 1, 3, H - FLOOR_Y - 2, x % 16 ? '#241810' : '#1a120e');
    } else if (sc === 'metro') {
      for (let x = 4; x < IN_W; x += 16) rect(x, FLOOR_Y + 2, 10, 1, '#8a8a80');
    } else if (sc === 'library') {
      for (let x = 10; x < IN_W - 10; x += 28) rect(x, FLOOR_Y + 1, 18, 1, '#6a5a40');
    }
    rect(IN_W, FLOOR_Y, W - IN_W, H - FLOOR_Y, f[3]);
    yard(t);
    yardSkin(sc, mood || 'night', t);
    if (run) {
      fuelPileSprite(138, FLOOR_Y + 36, Math.min(3, run.fuel || 0));
      if ((run.scrap || 0) >= 4) scrapPileSprite(92, 142, Math.min(2, Math.floor(run.scrap / 4)));
    }
    if (sc === 'forest') {
      lift(96, H - 12, 14, 5, '#3a2a18', '#120e0a', '#5a4030');
      box(98, H - 16, 4, 4, '#5a4030');
    } else if (sc === 'harbor') {
      rect(IN_W + 8, FLOOR_Y + 20, 40, 6, '#0e1a26');
    } else if (sc === 'market') {
      rect(IN_W + 10, FLOOR_Y + 14, 24, 4, '#8a3030');
    }
  }
  function clearHotspots() { S.hotspots = []; }
  function addHot(id, x, y, w, h, label) {
    S.hotspots.push({ id, x, y, w, h, label });
  }
  function stoveSprite(x, y, t, on) {
    const boost = fireBoost();
    foot(x, y, 22);
    lift(x, y - 18, 22, 18, '#4a5058', '#121418', '#8a949c');
    box(x + 2, y - 16, 18, 10, '#14181c');
    box(x + 4, y - 6, 14, 4, '#2a3038');
    box(x + 9, y - 23, 4, 6, '#5a646c');
    rect(x + 8, y - 24, 6, 2, '#8a949c');
    rect(x + 3, y - 14, 2, 2, '#1a1e22');
    rect(x + 17, y - 14, 2, 2, '#1a1e22');
    if (on || boost > 0) {
      const h = 4 + Math.round(Math.abs(Math.sin(t / 150)) * 3 + boost * 5);
      box(x + 7, y - 8 - h, 8, h + 2, '#e07030', '#5a1808');
      rect(x + 9, y - 9 - h, 4, 2, '#ffe070');
      rect(x + 8, y - 7 - h, 2, 2, '#ff9040');
      if (boost > 0.35) rect(x + 10, y - h - 10, 2, 2, '#fff8d0');
    } else {
      box(x + 7, y - 14, 8, 5, '#0a0c0e');
    }
  }
  function clinicKit(x, y) { clinicSprite(x, y - 12, true); }
  function filterBarrel(x, y, on) {
    foot(x, y, 14);
    lift(x, y - 16, 14, 16, on ? '#4a6a7a' : '#3a4448', '#0e1214', on ? '#9ab0b8' : '#6a7478');
    rect(x + 1, y - 10, 12, 1, on ? '#2a4a5a' : '#242c30');
    rect(x + 1, y - 6, 12, 1, on ? '#2a4a5a' : '#242c30');
    lift(x + 3, y - 19, 8, 4, on ? '#8a9aa0' : '#5a6468', '#101418', '#c0ccd0');
    if (on) rect(x + 5, y - 12, 4, 2, '#7ec0d8');
  }

  function weather(t) {
    const sc = shelterScene();
    if (sc === 'hospital') rain(t, 70);
    else if (sc === 'harbor') fog(t);
    else if (sc === 'war') { ash(t); rain(t, 20); }
    else if (sc === 'forest') spores(t);
    else if (sc === 'cosmic') colorDust(t);
    else if (sc === 'factory') ash(t);
    else if (sc === 'school') rain(t, 18);
    else if (sc === 'metro') { /* 地下无天象 */ }
    else if (sc === 'church') rain(t, 28);
    else if (sc === 'market') ash(t);
    else if (sc === 'library') fog(t);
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
    const sc = shelterScene();
    const grounds = {
      hospital: '#22272a', harbor: '#1a2830', war: '#2a2418', forest: '#1e2a18', cosmic: '#1a1428',
      school: '#2a2c28', factory: '#2a221c', metro: '#1a1e22', church: '#222028', market: '#2a2418', library: '#22262e',
    };
    const gc = mood === 'dawn' ? '#3a3024' : (grounds[sc] || '#2a2418');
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
    } else if (w.id === 'frost') {
      c.save(); c.globalAlpha = 0.14; c.fillStyle = '#a0c0d8';
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 0.45; c.fillStyle = '#e8f0f8';
      for (let i = 0; i < 50; i++) {
        const x = (i * 53 + Math.floor(t / 40)) % W, y = (i * 29) % HORIZON;
        if ((i + Math.floor(t / 800)) % 3 === 0) c.fillRect(x, y, 1, 1);
      }
      c.restore();
    } else if (w.id === 'hunt') {
      c.save(); c.globalAlpha = 0.12 + Math.sin(t / 400) * 0.04; c.fillStyle = '#4a1010';
      c.fillRect(0, 0, W, H); c.restore();
    }
  }
  function sparkCabinet(x, y, n) {
    foot(x, y, 20);
    lift(x, y - 20, 20, 20, '#2e3836', '#0a0e0c', '#6a7874');
    box(x + 2, y - 18, 16, 7, '#141a18');
    box(x + 2, y - 10, 16, 8, '#141a18');
    rect(x + 2, y - 11, 16, 1, '#3a4440');
    rect(x + 9, y - 7, 3, 2, '#8a9890');
    const show = Math.min(6, n || 0);
    for (let i = 0; i < show; i++) {
      const px = x + 4 + (i % 3) * 5, py = y - 17 + Math.floor(i / 3) * 5;
      lift(px, py, 4, 3, i % 2 ? '#d0b060' : '#6aa8d8', '#1a1810', i % 2 ? '#f0e0a0' : '#a8d8f0');
    }
  }
  function fireBoost() {
    const left = S.stoked != null ? (S.stoked + 6000) - (S.t || 0) : 0;
    return left > 0 ? Math.min(1, left / 6000) : 0;
  }
  function fire(x, y, t, big) {
    const boost = fireBoost();
    const roar = big || boost > 0.15;
    foot(x - 9, y, 18);
    lift(x - 9, y - 4, 18, 4, '#4a3018', '#1a1008', '#7a5030');
    box(x - 7, y - 6, 6, 3, '#5a3a20');
    box(x + 1, y - 6, 6, 3, '#6a4a28');
    const h = 6 + Math.round(Math.abs(Math.sin(t / 160)) * (roar ? 5 : 3) + boost * 5);
    box(x - 3, y - h - 2, 5, h, '#e06028', '#5a1808');
    box(x, y - h, 4, h - 1, '#ff9040', '#8a2810');
    rect(x - 1, y - h - 3, 3, 2, '#ffe070');
    if (roar) {
      rect(x + 2, y - h - 1, 2, 2, '#fff0a0');
      box(x - 5, y - Math.max(3, h - 2), 3, Math.max(3, h - 2), '#ff8040', '#8a2010');
      if (boost > 0.4) rect(x - 1, y - h - 5, 2, 2, '#fff8d0');
    }
    // 火光粒子：添柴后更密
    if (roar && Math.floor(t / 90) % 2 === 0 && U.chance(0.35 + boost * 0.4)) {
      S.parts.push({
        x: x + U.rnd(-3, 3), y: y - h - 2, vx: U.rnd(-0.05, 0.05), vy: U.rnd(-0.18, -0.06),
        life: 500 + boost * 400, max: 700, col: U.pick(['#ffb060', '#ffe070', '#ff8040', '#fff0a0']),
      });
    }
  }
  function desk(x, y, t, lamp) {
    lamp = lamp == null ? 1 : lamp;
    foot(x, y, 28);
    box(x + 2, y - 8, 3, 8, '#4a3018');
    box(x + 23, y - 8, 3, 8, '#4a3018');
    lift(x, y - 11, 28, 4, '#8a5a30', '#2a1810', '#c89858');
    box(x + 1, y - 8, 26, 1, '#5a3820');
    // 书本
    lift(x + 4, y - 14, 10, 4, '#e8dcb0', '#4a3a28', '#fff8e0');
    rect(x + 9, y - 13, 1, 3, '#a09070');
    rect(x + 5, y - 13, 3, 1, '#8a3030');
    // 台灯
    box(x + 18, y - 24, 3, 13, '#3a3a40');
    lift(x + 15, y - 27, 9, 4, '#5a6a5a', '#1a2018', '#9aaab0');
    if (lamp > 0) {
      rect(x + 16, y - 24, 7, 1, '#fff0b0');
      S.ctx.save();
      S.ctx.globalAlpha = (0.12 + Math.sin(t / 500) * 0.02) * lamp;
      S.ctx.fillStyle = '#ffe8a0';
      S.ctx.beginPath();
      S.ctx.moveTo(x + 16, y - 23); S.ctx.lineTo(x + 22, y - 23);
      S.ctx.lineTo(x + 28, y - 8); S.ctx.lineTo(x + 2, y - 8);
      S.ctx.fill(); S.ctx.restore();
    }
  }
  function bedSprite(x, y, wide) {
    const w = wide ? 40 : 30;
    foot(x, y, w);
    box(x + 1, y - 4, 3, 4, '#3a2a1c');
    box(x + w - 4, y - 4, 3, 4, '#3a2a1c');
    lift(x, y - 7, w, 5, '#4a3424', '#1a120c', '#6a5040');
    const half = Math.floor((w - 4) / 2);
    lift(x + 2, y - 11, half, 5, '#7a6a58', '#2a2218', '#b0a090');
    lift(x + 2 + half, y - 11, half, 5, '#6a5a48', '#2a2218', '#a09080');
    lift(x + 3, y - 14, 10, 4, '#d0c0a0', '#5a4a38', '#f0e8d0');
    if (wide) box(x + w - 8, y - 13, 5, 3, '#5a4a38');
  }
  function cabinetSprite(x, y, foodN) {
    foot(x, y, 20);
    lift(x, y - 22, 20, 22, '#5a4430', '#1a120c', '#8a6a48');
    box(x + 2, y - 20, 16, 8, '#2a2018');
    box(x + 2, y - 11, 16, 9, '#322418');
    rect(x + 2, y - 12, 16, 1, '#4a3828');
    rect(x + 9, y - 17, 2, 2, '#c0a060');
    rect(x + 9, y - 7, 2, 2, '#c0a060');
    const n = Math.min(4, foodN || 0);
    for (let i = 0; i < n; i++) {
      const px = x + 4 + (i % 2) * 7, py = y - 19 + Math.floor(i / 2) * 5;
      lift(px, py, 6, 4, i % 2 ? '#c4a060' : '#8aaa58', '#2a2010', i % 2 ? '#e8c880' : '#b0d070');
    }
  }
  function workbenchSprite(x, y) {
    foot(x, y, 28);
    box(x + 2, y - 10, 4, 10, '#3a2a1c');
    box(x + 22, y - 10, 4, 10, '#3a2a1c');
    lift(x, y - 13, 28, 5, '#6a4a30', '#1a1008', '#a07848');
    // 台面上的零件与锤子
    lift(x + 6, y - 18, 12, 6, '#6a7078', '#1a1c20', '#a8b0b8');
    rect(x + 8, y - 16, 3, 2, '#8a9098');
    rect(x + 14, y - 17, 2, 4, '#5a4030');
    box(x + 20, y - 17, 5, 3, '#4a5058');
  }
  function bucketSprite(x, y, water) {
    foot(x, y, 14);
    lift(x, y - 12, 14, 12, '#3a4e58', '#0e1418', '#7a9aa8');
    box(x + 1, y - 14, 12, 3, '#2a3a44');
    rect(x + 4, y - 15, 6, 2, '#5a6a74');
    if (water <= 0) box(x + 2, y - 10, 10, 8, '#101418');
    else {
      const wh = water >= 2 ? 7 : 3;
      box(x + 2, y - 2 - wh, 10, wh, water >= 2 ? '#3a88b0' : '#2a5a72');
      rect(x + 2, y - 2 - wh, 10, 1, '#a0d8f0');
    }
  }
  function radioSprite(x, y, on) {
    lift(x, y, 16, 10, on ? '#3a4048' : '#2a2824', '#0a0c0e', on ? '#7a848c' : '#4a4840');
    box(x + 6, y - 8, 3, 8, on ? '#8a9098' : '#4a4840');
    rect(x + 5, y - 9, 5, 2, on ? '#b0b8c0' : '#5a5850');
    box(x + 2, y + 3, 4, 3, on ? '#6a9a58' : '#2a2820');
    box(x + 10, y + 2, 4, 4, '#121416');
    if (on) rect(x + 3, y + 4, 2, 1, '#b0e080');
  }
  function clinicSprite(x, y, ready) {
    lift(x, y, 18, 12, ready ? '#e0e0e8' : '#4a4038', '#121014', ready ? '#ffffff' : '#7a6a58');
    box(x + 1, y + 1, 16, 3, ready ? '#f4f4f8' : '#5a4a40');
    rect(x + 8, y + 4, 2, 6, '#c03030');
    rect(x + 5, y + 6, 8, 2, '#c03030');
    if (!ready) rect(x + 2, y + 9, 6, 1, '#2a2018');
  }
  function gardenBox(x, y, lv, t) {
    lift(x, y, 22, 10, '#5a4030', '#1a120c', '#8a6848');
    box(x + 2, y + 2, 18, 6, '#2a2010');
    if (lv) garden(x + 3, y + 3, lv, t);
    else {
      rect(x + 5, y + 3, 2, 4, '#4a6030');
      rect(x + 10, y + 2, 2, 5, '#3a5028');
      rect(x + 15, y + 4, 2, 3, '#4a6030');
    }
  }
  function fuelPileSprite(x, y, n) {
    if (n <= 0) {
      lift(x, y - 4, 14, 4, '#3a2a18', '#120e0a', '#5a4030');
      return;
    }
    for (let i = 0; i < n; i++) {
      lift(x + (i % 2), y - 4 - i * 4, 14 - (i % 2) * 2, 4, i % 2 ? '#6a4a28' : '#5a3a20', '#1a1008', '#8a6a40');
    }
  }
  function scrapPileSprite(x, y, n) {
    for (let i = 0; i < n; i++) {
      lift(x + i * 7, y - 5, 6, 5, i % 2 ? '#6a7068' : '#5a6058', '#121410', '#9aa098');
    }
  }
  function crateSprite(x, y) {
    foot(x, y, 14);
    lift(x, y - 10, 14, 10, '#6a5038', '#1a120c', '#9a7850');
    rect(x + 1, y - 5, 12, 1, '#3a2a18');
    rect(x + 6, y - 9, 1, 8, '#3a2a18');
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
  // 旧料拼成的厚路障。血量掉了缺的是上沿的板，柱、铁皮和沙袋还撑着。
  function campWall(hpPct, lv, t) {
    const kick = S.wallKick && t - S.wallKick < 180;
    const x = IN_W - 12 + (kick ? 1 : 0);
    const top = FLOOR_Y + 2;
    const bot = H - 2;
    const solid = Math.max(0, Math.min(1, hpPct == null ? 1 : hpPct));
    const h = bot - top;
    const woods = ['#5a3c24', '#6a4a2c', '#3e2c1c', '#7a5840', '#4a3420', '#2e2418'];
    rect(x, top, 4, h, '#3a2a1c');
    rect(x + 1, top, 1, h, '#6a5040');
    rect(x + 18, top, 4, h, '#24180f');
    rect(x + 18, top, 1, h, '#4a3424');
    rect(x - 7, top + 24, 3, h - 32, '#3a2a18');
    rect(x - 8, bot - 7, 10, 4, '#4a3420');
    const rows = 12;
    const lost = solid >= 1 ? 0 : Math.min(rows - 4, Math.round((1 - solid) * (rows - 2)));
    for (let i = 0; i < rows; i++) {
      const y = top + Math.round(i * (h / rows));
      const bh = Math.ceil(h / rows) + 1;
      const wood = woods[i % woods.length];
      const slip = (i % 5) - 2;
      if (i < lost) {
        rect(x + 3, y + 1, 5, Math.max(2, bh - 2), wood);
        rect(x + 4, y + 2, 1, 1, '#c8b090');
        continue;
      }
      const len = 20 + (i % 3);
      rect(x + slip, y, len, bh, wood);
      rect(x + slip, y, len, 1, '#1a120c');
      rect(x + 3, y + 2, 1, 1, '#c8b090');
      rect(x + 15 + (i % 2), y + 1, 1, 1, '#a09070');
      if (i % 4 === 2) rect(x + 8, y + 2, 3, 1, '#2a1c12');
    }
    const plateY = top + Math.round(h * 0.42);
    rect(x - 2, plateY, 26, 18, '#3a4044');
    rect(x - 2, plateY, 26, 2, '#7a848c');
    rect(x - 2, plateY + 8, 26, 1, '#23282c');
    rect(x - 2, plateY + 16, 26, 2, '#5a646c');
    rect(x + 4, plateY + 5, 2, 2, '#121416');
    rect(x + 16, plateY + 11, 2, 2, '#121416');
    rect(x + 9, plateY + 3, 5, 3, '#6a4030');
    rect(x + 2, plateY + 12, 4, 2, '#5a3424');
    if (lv >= 2) {
      rect(x - 1, top + 8, 24, 10, '#4a5458');
      rect(x - 1, top + 8, 24, 1, '#9aa4a8');
      rect(x + 6, top + 12, 2, 2, '#1c2226');
      rect(x + 8, top + 10, 4, 2, '#6a4030');
    }
    rect(x + 1, top - 1, 20, 1, '#5a5850');
    rect(x + 5, top, 1, 3, '#5a5850');
    rect(x + 11, top + 1, 1, 2, '#5a5850');
    rect(x + 16, top, 1, 2, '#5a5850');
    if (lv >= 3 && solid > 0.4) {
      for (let i = 0; i < 4; i++) rect(x + 3 + i * 5, top - 4, 1, 4, '#b0b4b0');
    }
    rect(x + 20, bot - 26, 16, 8, '#5a4a38');
    rect(x + 22, bot - 19, 16, 8, '#6a5842');
    rect(x + 19, bot - 12, 18, 8, '#7a684c');
    rect(x + 21, bot - 25, 13, 1, '#8a7858');
    rect(x + 23, bot - 18, 13, 1, '#8a7858');
    rect(x + 20, bot - 11, 15, 1, '#8a7858');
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
    if (!o.noshadow && !o.rot) {
      c.save();
      c.globalAlpha = 0.45;
      c.fillStyle = '#050403';
      c.fillRect(Math.round(x) - 6, Math.round(y) - 1, 12, 2);
      c.restore();
    }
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

  // 每种东西自己的步态：速度、停顿、体型都不一样，不走同一条循环
  function gaitFor(kind) {
    if (kind === 'runner') return { gait: 'rush', spd: U.rnd(0.42, 0.75), anim: U.ri(80, 130), pause: [280, 900], move: [400, 1100], scale: U.rnd(0.9, 1.02) };
    if (kind === 'bloater' || kind === 'brute') return { gait: 'lumber', spd: U.rnd(0.05, 0.12), anim: U.ri(460, 700), pause: [1600, 4200], move: [1800, 4800], scale: U.rnd(1.12, 1.28) };
    if (kind === 'crow' || kind === 'color') return { gait: 'hover', spd: U.rnd(0.22, 0.5), anim: U.ri(140, 220), pause: [200, 700], move: [600, 1600], scale: U.rnd(0.85, 1) };
    if (kind === 'wolf') return { gait: 'prowl', spd: U.rnd(0.28, 0.48), anim: U.ri(120, 180), pause: [250, 800], move: [500, 1400], scale: U.rnd(0.95, 1.08) };
    if (kind === 'plant') return { gait: 'sway', spd: U.rnd(0.02, 0.06), anim: U.ri(520, 860), pause: [2200, 5200], move: [300, 900], scale: U.rnd(1, 1.15) };
    if (U.chance(0.28)) return { gait: 'drag', spd: U.rnd(0.04, 0.09), anim: U.ri(320, 520), pause: [900, 2600], move: [1400, 3200], scale: U.rnd(0.92, 1.05) };
    return { gait: 'shamble', spd: U.rnd(0.08, 0.22), anim: U.ri(220, 460), pause: [700, 2800], move: [900, 3400], scale: U.rnd(0.94, 1.08) };
  }
  function stepZombie(z, t, minX, press) {
    if (t >= (z.until || 0)) {
      if (z.state === 'move' || z.state === 'lunge') {
        z.state = 'pause';
        z.until = t + U.ri(z.pause[0], z.pause[1]);
        z.pose = z.x < minX + 18 && U.chance(0.55) ? 'attack' : 'idle';
      } else {
        const lunge = z.gait === 'rush' && U.chance(0.4);
        z.state = lunge ? 'lunge' : 'move';
        z.until = t + (lunge ? U.ri(280, 700) : U.ri(z.move[0], z.move[1]));
        z.tx = lunge ? minX + U.ri(0, 10) : U.ri(minX + 8, 334);
        z.pose = 'walk';
      }
    }
    if (press && z.x > minX + 6 && U.chance(0.04)) { z.state = 'lunge'; z.tx = minX; z.until = t + 900; z.pose = 'walk'; }
    if (z.state === 'move' || z.state === 'lunge') {
      const spd = (z.state === 'lunge' ? z.spd * (z.gait === 'lumber' ? 1.3 : 2.1) : z.spd) * (0.65 + 0.35 * Math.abs(Math.sin(t / (z.anim * 3) + z.ph)));
      z.dir = z.tx >= z.x ? 1 : -1;
      z.x += z.dir * spd;
      z.pose = z.state === 'lunge' && Math.abs(z.x - z.tx) < 8 ? 'attack' : 'walk';
      if ((z.dir > 0 && z.x >= z.tx) || (z.dir < 0 && z.x <= z.tx)) {
        z.x = z.tx; z.state = 'pause'; z.until = t + U.ri(z.pause[0], z.pause[1]); z.pose = 'idle';
      }
    }
    if (z.x < minX) { z.x = minX; z.dir = press ? 0 : 1; if (press) { z.state = 'pause'; z.pose = U.chance(0.5) ? 'attack' : 'idle'; z.until = t + U.ri(400, 1200); } }
    if (z.x > 338) { z.x = 338; z.dir = -1; z.tx = U.ri(minX + 10, 300); }
  }
  // 从街右边走进来，贴到墙/门再撞，撞完沿原路离开。
  function streetZombie(z, t, minX) {
    const spd = Math.max(0.045, (z.spd || 0.1) * 0.38);
    if (z.lane == null) z.lane = z.y;
    if (Math.abs(z.y - z.lane) > 0.3) z.y += Math.sign(z.lane - z.y) * 0.03;
    if (z.street === 'bump') {
      z.dir = -1;
      if (z.x > minX + 0.5) {
        z.pose = 'walk';
        z.x = Math.max(minX, z.x - spd * 1.55);
        return;
      }
      z.x = minX;
      z.pose = 'attack';
      if (!z.hitAt || t - z.hitAt > 520) {
        z.hitAt = t;
        z.hits = (z.hits || 0) + 1;
        S.wallKick = t;
        S.shake = Math.max(S.shake || 0, 1.8);
        if (!S.scareBeat || t - S.scareBeat > 9000) {
          S.scareBeat = t;
          S.startleUntil = t + 700;
          if (G.SFX) G.SFX.play('thud');
        }
        for (let n = 0; n < 3; n++) S.parts.push({ x: IN_W - 1, y: 112 + n * 10, vx: U.rnd(-0.05, 0.01), vy: U.rnd(-0.04, 0.02), life: 420, max: 420, col: '#6a5030' });
      }
      if ((z.hits || 0) >= 3 || t > (z.until || 0)) z.street = 'leave';
      return;
    }
    if (z.street === 'leave') {
      z.pose = 'walk'; z.dir = 1;
      z.x += spd;
      if (z.x > 310) z.gone = true;
      return;
    }
    if (z.street === 'watch') {
      z.pose = 'idle'; z.dir = -1;
      if (t > (z.until || 0)) {
        if (z.bump && !z.bumped) {
          z.bumped = 1; z.street = 'bump'; z.hits = 0; z.until = t + 2200;
        }
        else z.street = 'leave';
      }
      return;
    }
    z.pose = 'walk'; z.dir = -1;
    // 先走到墙外一两步，再决定要不要贴上去撞门
    const stop = minX + 6;
    if (z.x > stop + 1) z.x -= spd;
    else {
      z.x = stop;
      z.street = 'watch';
      z.pose = 'idle';
      z.until = t + U.ri(1800, 4200);
    }
  }
  function livingThreat(run, mood) {
    if (mood === 'alarm') return 1;
    if (!run) return 0.15;
    let v = 0.1;
    const max = G.Run.wallMax ? G.Run.wallMax() : 1;
    const hp = max ? (run.wallHp || 0) / max : 1;
    if (hp < 0.85) v += (0.85 - hp) * 0.8;
    if ((run.fuel || 0) <= 0) v += 0.2;
    v += Math.min(0.3, (S.pressure || 0) * 0.45);
    if (S.mode === 'focus') v += 0.1 + focusPct() * 0.22;
    return Math.max(0, Math.min(1, v));
  }
  const FOLK_LOOKS = [
    { skin: '#e8c0a0', hair: '#4a3020', cloth: '#5a6a48', pants: '#3a3a32' },
    { skin: '#d8a888', hair: '#2a2a2a', cloth: '#6a4a3a', pants: '#2a3038' },
    { skin: '#c89878', hair: '#c0a060', cloth: '#3a4a6a', pants: '#2a2a28' },
    { skin: '#e0b090', hair: '#6a3030', cloth: '#4a5a3a', pants: '#3a3028' },
  ];
  // 屋子中间是空的。人在这块地板上走，不挤在一条线上。
  const ROOM_SPOTS = [
    { x: 112, y: 140, pose: 'read' }, { x: 100, y: 156, pose: 'idle' },
    { x: 48, y: 120, pose: 'idle' }, { x: 132, y: 152, pose: 'sip' },
  ];
  function ensureFolk(n) {
    if (!S.folk) S.folk = [];
    while (S.folk.length < n) {
      const i = S.folk.length, spot = ROOM_SPOTS[i % ROOM_SPOTS.length];
      S.folk.push({ look: FOLK_LOOKS[i % FOLK_LOOKS.length], x: spot.x, y: spot.y, tx: spot.x, ty: spot.y, pose: spot.pose, flip: false, spd: 0.12 + U.rnd(0, 0.28), anim: U.ri(200, 520), ph: Math.random() * 5, state: 'stay', until: U.ri(400, 2400) });
    }
    if (S.folk.length > n) S.folk.length = n;
  }
  // y 与下方楼层常量对齐：ATTIC=-200 / FLOOR3=-120 / FLOOR2=-30 / FLOOR_Y=72
  const STAND = {
    desk: { x: 72, y: 118, pose: 'study' },
    crates: { x: 48, y: 150, pose: 'work' },
    bucket: { x: 18, y: 136, pose: 'sip' },
    filter: { x: 18, y: 136, pose: 'sip' },
    tools: { x: 150, y: -128, pose: 'work' },
    stove: { x: 130, y: 118, pose: 'work' },
    fire: { x: 130, y: 118, pose: 'work' },
    fuelpile: { x: 150, y: 126, pose: 'work' },
    bed: { x: 24, y: 116, pose: 'idle' },
    tent: { x: 24, y: 116, pose: 'idle' },
    door: { x: 168, y: 120, pose: 'idle' },
    wall: { x: 178, y: 142, pose: 'work' },
    shelf: { x: 48, y: -208, pose: 'read' },
    garden: { x: 86, y: -128, pose: 'work' },
    clinic: { x: 22, y: -128, pose: 'sip' },
    sparks: { x: 168, y: 150, pose: 'read' },
  };
  const DUTY_LOOP = {
    study: ['study', 'write', 'think', 'flip'],
    read: ['read', 'think', 'flip', 'read'],
    work: ['work', 'work', 'stretch', 'idle'],
    sip: ['sip', 'idle', 'sip', 'stretch'],
  };
  function dutyLoopPose(base, t, ph) {
    const arr = DUTY_LOOP[base];
    if (!arr) return base || 'idle';
    return arr[Math.floor((t + (ph || 0) * 180) / 700) % arr.length];
  }
  function standFor(choreId) {
    if (!G.D || !G.D.CATALOG) return null;
    let hot = null;
    const chore = G.D.CATALOG.find(a => a.kind === 'chore' && a.id === choreId);
    if (chore) hot = chore.hot;
    else if (String(choreId).indexOf('tech:') === 0) {
      const tech = G.D.CATALOG.find(a => a.kind === 'tech' && ('tech:' + a.id) === choreId);
      if (tech) hot = tech.hot;
    }
    return STAND[hot] || null;
  }
  function syncDuties() {
    const run = G.S.run;
    const crewAll = [];
    if (S.hero) crewAll.push(S.hero);
    Object.keys(S.walkers || {}).forEach(k => crewAll.push(S.walkers[k]));
    (S.folk || []).forEach(p => crewAll.push(p));
    if (!(run && run.phase === 'resting')) crewAll.forEach(p => { if (p.duty === 'rest') p.duty = null; });
    if (run && run.phase === 'resting') {
      const seats = [{ x: 40, y: 132, pose: 'doze' }, { x: 86, y: 150, pose: 'doze' }, { x: 128, y: 136, pose: 'idle' }, { x: 156, y: 154, pose: 'doze' }];
      crewAll.forEach((p, i) => {
        const s = seats[i % seats.length];
        p.duty = 'rest'; p.tx = s.x; p.ty = s.y; p.dutyPose = s.pose || 'doze';
        p.dutyUntil = (S.t || 0) + 999999;
      });
      return;
    }
    const focusing = S.mode === 'focus';
    const chores = (focusing && G.S.timer && G.S.timer.chores) || [];
    const posts = chores.map(standFor).filter(Boolean);
    const crew = [];
    if (focusing && S.hero) crew.push(S.hero);
    Object.keys(S.walkers || {}).forEach(k => crew.push(S.walkers[k]));
    (S.folk || []).forEach(p => crew.push(p));
    const used = new Set();
    posts.forEach(st => {
      const p = crew.find(x => !used.has(x));
      if (!p) return;
      used.add(p);
      p.duty = 'job'; p.tx = st.x; p.ty = st.y; p.dutyPose = st.pose;
      p.dutyUntil = (S.t || 0) + 999999;
    });
    crew.forEach(p => { if (!used.has(p) && p.duty === 'job') p.duty = null; });
  }
  function sendHero(standId) {
    if (!S.hero || !STAND[standId]) return;
    const s = STAND[standId];
    if (S.mode === 'focus') {
      S.hero.duty = 'job';
      S.hero.tx = s.x; S.hero.ty = s.y; S.hero.dutyPose = s.pose;
      S.hero.dutyUntil = (S.t || 0) + 999999;
      return;
    }
    S.hero.duty = standId;
    S.hero.tx = s.x; S.hero.ty = s.y; S.hero.dutyPose = s.pose;
    S.hero.dutyUntil = (S.t || 0) + 3600;
  }
  function closeMenu() {
    const el = document.getElementById('propMenu');
    if (el) el.classList.add('hidden');
  }
  function openMenu(title, rows, ev) {
    if (!rows || !rows.length) return;
    let el = document.getElementById('propMenu');
    if (!el) {
      el = document.createElement('div');
      el.id = 'propMenu';
      el.className = 'prop-menu';
      document.body.appendChild(el);
    }
    el.innerHTML = '<div class="pm-title">' + title + '</div>' + rows.map((row, i) => '<button type="button" data-i="' + i + '">' + row.t + '</button>').join('');
    el.classList.remove('hidden');
    const x = Math.max(8, Math.min(window.innerWidth - 188, (ev && ev.clientX) || 24));
    const y = Math.max(8, Math.min(window.innerHeight - 40 - rows.length * 32, (ev && ev.clientY) || 24));
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.onclick = e2 => {
      const b = e2.target.closest('button');
      if (!b) return;
      const row = rows[Number(b.dataset.i)];
      closeMenu();
      if (row && row.go) row.go();
    };
  }
  document.addEventListener('pointerdown', e => {
    const el = document.getElementById('propMenu');
    if (!el || el.classList.contains('hidden')) return;
    if (!el.contains(e.target)) closeMenu();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  function roomWalk(p, t, spots) {
    if (p.duty) {
      const dx = p.tx - p.x, dy = p.ty - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 2) {
        p.state = 'walk'; p.pose = 'walk'; p.flip = dx < -0.4;
        const step = Math.min(dist, (p.spd || 0.2) * (p.duty === 'post' ? 0.42 : 1.15));
        p.x += dx / dist * step; p.y += dy / dist * step;
      } else {
        p.x = p.tx; p.y = p.ty; p.state = 'stay';
        if (p.duty === 'job' || p.duty === 'rest') p.pose = dutyLoopPose(p.dutyPose || 'work', t, p.ph || 0);
        else p.pose = p.dutyPose || 'work';
        if (p.duty !== 'job' && p.duty !== 'rest' && t > (p.dutyUntil || 0)) p.duty = null;
      }
      return;
    }
    if (t >= p.until) {
      if (p.state === 'walk') {
        const spot = spots[(p.spotI || 0) % spots.length];
        p.pose = spot.pose; p.state = 'stay'; p.until = t + U.ri(1400, 4600);
      } else {
        const spot = U.pick(spots);
        if (Math.hypot(spot.x - p.x, spot.y - p.y) < 12) { p.until = t + U.ri(500, 1400); return; }
        p.tx = Math.max(36, Math.min(172, spot.x + U.ri(-6, 6)));
        p.ty = Math.max(102, Math.min(160, spot.y + U.ri(-4, 4)));
        p.state = 'walk'; p.pose = 'walk'; p.until = t + 9000;
      }
    }
    if (p.state === 'walk') {
      const dx = p.tx - p.x, dy = p.ty - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      const step = Math.min(dist, p.spd * (0.65 + 0.35 * Math.abs(Math.sin(t / p.anim + p.ph))));
      p.flip = dx < 0;
      p.x += dx / dist * step;
      p.y += dy / dist * step;
      if (dist < 1.5) { p.x = p.tx; p.y = p.ty; p.state = 'stay'; p.until = t + U.ri(1200, 4200); }
    }
  }

  // 三层住宅 + 阁楼。画面只容一截，上下拖 / 缩放才能看全。
  const CAM_TOP = -280;
  const ATTIC = -200;
  const FLOOR3 = -120;
  const FLOOR2 = -30;
  const WALL_TOP = -26;
  const FLOOR_Y = 72;
  const IN_W = 198;
  const ZOOM_STEPS = [0.75, 1, 1.25, 1.5, 2];
  function zoomFactor() {
    const z = G.S && G.S.meta && G.S.meta.settings && Number(G.S.meta.settings.zoom);
    return ZOOM_STEPS.indexOf(z) >= 0 ? z : 1;
  }
  function slab(y, sc) {
    const pairs = {
      school: ['#4a5a40', '#3a4a38'], factory: ['#4a3a28', '#3a2a1c'], hospital: ['#4a585c', '#3a484c'],
      harbor: ['#3a4a58', '#2a3a48'], war: ['#4a4030', '#3a3020'], forest: ['#3a4a38', '#2a3a28'],
      cosmic: ['#4a3060', '#3a2050'], metro: ['#4a5458', '#3a4448'], church: ['#4a4850', '#3a3840'],
      market: ['#4a3a28', '#3a2a1c'], library: ['#4a4a58', '#3a3a48'],
    };
    const p = pairs[sc] || ['#3e3428', '#2a241c'];
    rect(0, y, 78, 3, p[0]);
    rect(86, y + 1, 48, 2, p[1]);
    rect(142, y, 56, 3, p[0]);
    rect(78, y - 2, 8, 3, '#241c16');
  }
  function ladder(x, fromY, toY, factory) {
    const h = fromY - toY;
    box(x, toY, 3, h, factory ? '#4a4038' : '#3a3024');
    const steps = Math.max(4, Math.floor(h / 10));
    for (let i = 0; i < steps; i++) {
      if (i === 3) continue;
      lift(x + 1, fromY - 4 - i * Math.floor(h / steps), i === 2 ? 8 : 12, 3, i % 2 ? '#5a4634' : '#3a3024', '#140e0a', '#8a6a48');
    }
  }
  function dollhouse(t) {
    const tech = id => G.Run.hasTech && G.Run.hasTech(id);
    const sc = shelterScene();
    const school = sc === 'school', factory = sc === 'factory';
    const L = 0, Rw = IN_W;
    const tones = {
      school: { sky: '#0c1820', beam: '#3a4a38', a: '#1a2420', b: '#1c2a22', c: '#1e2a22' },
      factory: { sky: '#120e0a', beam: '#4a3020', a: '#1a1410', b: '#1c1612', c: '#1e1814' },
      hospital: { sky: '#0e181c', beam: '#4a585c', a: '#1a2428', b: '#1c282c', c: '#1e2a30' },
      harbor: { sky: '#0a1420', beam: '#3a4a58', a: '#121c28', b: '#142030', c: '#162438' },
      war: { sky: '#14100c', beam: '#4a4030', a: '#1a1610', b: '#1c1812', c: '#1e1a14' },
      forest: { sky: '#0c1810', beam: '#2a3a28', a: '#141c14', b: '#162016', c: '#182418' },
      cosmic: { sky: '#100818', beam: '#3a2060', a: '#140c20', b: '#161028', c: '#181430' },
      metro: { sky: '#0c1014', beam: '#4a5458', a: '#12161a', b: '#14181c', c: '#161a20' },
      church: { sky: '#101018', beam: '#4a4850', a: '#16161e', b: '#181820', c: '#1a1a24' },
      market: { sky: '#14100c', beam: '#4a3a28', a: '#1a1410', b: '#1c1612', c: '#1e1814' },
      library: { sky: '#10141c', beam: '#4a4a58', a: '#14161e', b: '#161820', c: '#181a24' },
    };
    const tone = tones[sc] || { sky: '#0a1018', beam: '#241c16', a: '#141816', b: '#161a18', c: '#121614' };
    const skyCut = tone.sky, beam = tone.beam, shellA = tone.a, shell3 = tone.b, shell2 = tone.c;
    rect(-4, CAM_TOP - 8, IN_W + 8, -CAM_TOP + 20, skyCut);
    for (let i = 0; i < 40; i++) {
      const sx = (i * 47) % (W - 4), sy = CAM_TOP + 8 + (i * 23) % 120;
      if ((i + Math.floor(t / 700)) % 4 !== 0) rect(sx, sy, 1, 1, sc === 'cosmic' ? ['#c060ff', '#40e0c0', '#ffe060'][i % 3] : (i % 3 ? '#8a9a90' : '#f0f0d0'));
    }
    // 屋顶
    const roofY = ATTIC - 28;
    if (school) {
      rect(0, roofY, Rw, 10, '#3a4038');
      rect(0, roofY - 2, Rw, 3, '#5a4840');
      rect(8, roofY - 14, 3, 14, '#8a8a80');
      rect(11, roofY - 12, 16, 9, '#3a5088');
      rect(0, roofY + 10, Rw, 8, '#2a342c');
    } else if (factory) {
      for (let i = 0; i < 5; i++) {
        const sx = i * 40, liftY = roofY + (i % 2) * 6;
        rect(sx, liftY, 40, 8, i % 2 ? '#4a3a30' : '#3a2e28');
        rect(sx, liftY + 8, 40, 3, '#6a4a30');
      }
      rect(170, roofY - 24, 10, 40, '#2e2a26');
      rect(168, roofY - 28, 14, 5, '#4a4440');
    } else if (sc === 'church') {
      rect(0, roofY + 4, Rw, 10, '#2a2c34');
      rect(70, roofY - 22, 40, 28, '#242830');
      rect(86, roofY - 36, 4, 16, '#8a8a80');
      rect(0, roofY + 14, Rw, 6, '#3a3840');
    } else if (sc === 'hospital') {
      rect(0, roofY, Rw, 12, '#3a4448');
      rect(0, roofY - 2, Rw, 3, '#c8d0d0');
      rect(88, roofY - 14, 16, 12, '#2a3438');
      rect(94, roofY - 12, 3, 9, '#c03030'); rect(91, roofY - 9, 9, 3, '#c03030');
    } else if (sc === 'metro') {
      rect(0, roofY + 2, Rw, 14, '#2a3438');
      rect(20, roofY - 8, Rw - 40, 10, '#1a2428');
      for (let i = 0; i < 6; i++) rect(30 + i * 24, roofY - 4, 12, 4, '#0a1014');
    } else if (sc === 'library') {
      rect(0, roofY, Rw, 10, '#3a3c48');
      rect(0, roofY - 4, Rw, 5, '#6a5a40');
      for (let i = 0; i < 5; i++) rect(16 + i * 36, roofY - 18, 6, 18, '#3a3c48');
    } else if (sc === 'harbor') {
      rect(0, roofY + 2, Rw, 12, '#1a2834');
      rect(10, roofY - 16, 4, 20, '#3a3020');
      rect(4, roofY - 18, 48, 3, '#8a5a20');
    } else if (sc === 'cosmic') {
      rect(0, roofY, Rw, 10, '#1a1428');
      for (let i = 0; i < 8; i++) if (Math.sin(t / 800 + i) > 0) rect(10 + i * 22, roofY - 6, 5, 5, ['#c060ff', '#40e0c0', '#ffe060'][i % 3]);
    } else if (sc === 'market') {
      for (let i = 0; i < 4; i++) {
        rect(i * 50, roofY + 2, 48, 10, '#2a2218');
        rect(i * 50 - 2, roofY - 4, 52, 6, ['#8a3030', '#3a5a7a', '#6a7a30', '#7a5a30'][i]);
      }
    } else if (sc === 'war' || sc === 'forest') {
      for (let i = 0; i < 11; i++) {
        rect(i * 16, roofY + 4 - Math.abs(5 - i) * 2, 48 - i * 2, 5, sc === 'forest' ? (i % 2 ? '#2a3a28' : '#1e2a1c') : (i % 2 ? '#3a3026' : '#2c241c'));
      }
      if (sc === 'war') { rect(160, roofY - 10, 2, 20, '#5a4a30'); rect(162, roofY - 8, 10, 5, '#4a3030'); }
    } else {
      for (let i = 0; i < 11; i++) {
        rect(i * 16, roofY + 4 - Math.abs(5 - i) * 3, 50 - i * 2, 5, i % 2 ? '#3a3026' : '#2c241c');
      }
      rect(116, roofY - 2, 22, 14, skyCut);
      rect(8, roofY + 8, 34, 7, '#243038');
      rect(16, roofY + 9, 10, 4, skyCut);
      rect(84, roofY - 8, 2, 28, '#241c14');
    }
    // 阁楼壳
    rect(L, ATTIC - 20, Rw, FLOOR3 - (ATTIC - 20), shellA);
    rect(0, ATTIC - 22, 64, 3, beam);
    rect(140, ATTIC - 22, 58, 3, beam);
    slab(ATTIC, sc);
    rect(64, ATTIC, 10, 4, '#0e1210');
    rect(L + 10, ATTIC - 48, 26, 18, tech('boards') ? '#3a2a18' : (school ? '#183028' : factory ? '#1a1008' : '#102028'));
    if (tech('boards')) { for (let k = 0; k < 4; k++) rect(L + 12 + k * 6, ATTIC - 46, 4, 14, '#4a3820'); }
    else { rect(L + 22, ATTIC - 48, 1, 18, '#2a3438'); rect(L + 10, ATTIC - 39, 26, 1, '#2a3438'); }
    rect(128, ATTIC - 52, 44, 24, tech('watch') ? '#163040' : (factory ? '#181410' : '#101418'));
    rect(149, ATTIC - 52, 1, 24, '#2a3438'); rect(128, ATTIC - 40, 44, 1, '#2a3438');
    if (tech('watch')) { rect(136, ATTIC - 48, 6, 4, '#c0d8e8'); rect(158, ATTIC - 46, 4, 3, '#e8b860'); }
    if (tech('shelf')) {
      lift(36, ATTIC - 34, 32, 32, '#4a3420', '#1a120c', '#7a5a38');
      for (let i = 0; i < 6; i++) lift(39 + (i % 3) * 9, ATTIC - 31 + Math.floor(i / 3) * 13, 7, 10, ['#8a3030', '#2a4a6a', '#6a5a30'][i % 3], '#101008', '#c0a060');
    } else {
      lift(40, ATTIC - 10, 22, 6, school ? '#3a4a38' : '#2a2824', '#0e0c0a', '#4a4840');
      rect(48, ATTIC - 18, 8, 8, '#3a2a18');
    }
    // 旧箱、破布——阁楼杂物
    lift(90, ATTIC - 10, 16, 8, '#5a4030', '#1a120c', '#8a6848');
    rect(112, ATTIC - 14, 10, 12, '#2a3a48');
    // ——— 三楼：医务 / 电台 / 菜园位 ———
    rect(L, ATTIC + 4, Rw, FLOOR3 - ATTIC - 4, shell3);
    slab(FLOOR3, sc);
    rect(14, FLOOR3 - 40, 24, 16, tech('boards') ? '#3a2a18' : (school ? '#183028' : '#102028'));
    rect(14, FLOOR3 - 40, 24, 1, '#2a3438'); rect(25, FLOOR3 - 40, 1, 16, '#2a3438');
    rect(150, FLOOR3 - 40, 24, 16, tech('boards') ? '#3a2a18' : (factory ? '#1a1008' : '#102028'));
    if (school) {
      rect(70, FLOOR3 - 48, 50, 22, '#243830');
      for (let i = 0; i < 4; i++) rect(76 + i * 10, FLOOR3 - 40, 7, 1, '#4a6a58');
      lift(60, FLOOR3 - 14, 18, 8, '#6a5a40', '#1a140c', '#9a8060');
      box(62, FLOOR3 - 8, 2, 6, '#3a2a1c'); box(72, FLOOR3 - 8, 2, 6, '#3a2a1c');
    } else if (factory) {
      rect(50, FLOOR3 - 52, 70, 3, '#6a5a48');
      rect(58, FLOOR3 - 52, 3, 28, '#5a4a3a');
      rect(100, FLOOR3 - 52, 3, 24, '#5a4a3a');
      lift(70, FLOOR3 - 16, 20, 10, '#4a5058', '#101418', '#7a848c');
    } else {
      rect(60, FLOOR3 - 44, 36, 18, '#2a2420');
      rect(62, FLOOR3 - 42, 32, 2, '#1a1614');
      rect(64, FLOOR3 - 36, 28, 1, '#1a1614');
      lift(88, FLOOR3 - 12, 14, 8, '#3a4a5a', '#101418', '#6a7a88');
    }
    // 挂画 / 破日历
    rect(120, FLOOR3 - 50, 18, 14, '#3a3028');
    rect(122, FLOOR3 - 48, 14, 10, '#6a5a40');
    rect(4, FLOOR3 - 36, 6, 20, '#2a342c');
    ladder(160, FLOOR3, ATTIC + 4, factory);
    // ——— 二楼：卧室 ———
    rect(L, FLOOR3 + 4, Rw, FLOOR2 - FLOOR3 - 4, shell2);
    slab(FLOOR2, sc);
    rect(18, FLOOR3 + 18, 22, 16, tech('boards') ? '#3a2a18' : (school ? '#183028' : '#102028'));
    rect(150, FLOOR3 + 18, 22, 16, tech('boards') ? '#3a2a18' : (factory ? '#1a1008' : '#102028'));
    if (tech('bunk')) {
      bedSprite(14, FLOOR2, true);
      box(14, FLOOR2 - 30, 3, 24, '#5a4030');
      box(50, FLOOR2 - 30, 3, 24, '#5a4030');
      text('z', 34, FLOOR2 - 34, '#c0d0e0');
    } else {
      bedSprite(16, FLOOR2, false);
    }
    {
      const locked = tech('cabinet') ? Math.min(4, Math.floor(((G.S.run && G.S.run.food) || 0) / 3)) : 0;
      cabinetSprite(112, FLOOR2, locked);
    }
    lift(78, FLOOR2 - 10, 14, 5, '#5a4030', '#1a120c', '#8a6848');
    box(80, FLOOR2 - 16, 2, 6, '#3a2a1c');
    box(88, FLOOR2 - 16, 2, 6, '#3a2a1c');
    // 衣架 / 破镜
    rect(96, FLOOR3 + 22, 1, 18, '#3a3a3a');
    lift(92, FLOOR3 + 24, 10, 12, '#3a4a5a', '#101418', '#6a7a88');
    rect(168, FLOOR3 + 20, 12, 16, '#2a3038');
    rect(170, FLOOR3 + 22, 8, 12, '#4a6070');
    ladder(160, FLOOR2, FLOOR3 + 4, factory);
    // 外墙与竖井
    rect(0, ATTIC + 8, 3, FLOOR2 - ATTIC - 10, school ? '#2a3a30' : factory ? '#3a2a20' : '#2a2420');
    rect(IN_W, ATTIC - 24, 3, FLOOR2 - (ATTIC - 24) + 4, factory ? '#3a3028' : '#2a3330');
    rect(IN_W - 2, ATTIC - 28, 7, 2, '#3a3028');
    ladder(160, FLOOR_Y - 2, FLOOR2 + 2, factory);
  }
  function dollhouseHot() {
    const tech = id => G.Run.hasTech && G.Run.hasTech(id);
    addHot('bunk', 14, FLOOR2 - 34, 44, 32, tech('bunk') ? '床架 · 每钟回复' : '垫子 · 点亮后每钟回复');
    addHot('upcabinet', 110, FLOOR2 - 26, 22, 24, tech('cabinet') ? '木柜 · 粮食锁在楼上' : '空柜 · 点亮后少吃一份');
    addHot('shelf', 34, ATTIC - 36, 36, 34, tech('shelf') ? '书架 · 每钟多一点战力' : '阁楼 · 点亮后多记笔记');
    addHot('watch', 124, ATTIC - 54, 52, 28, tech('watch') ? '瞭望 · 尸群离门更远' : '阁楼窗 · 点亮后看得更远');
  }

  // ---------- 营地 ----------
  function roomLight(t, fuelOn, fireX, fireY) {
    const threat = S.threat || 0;
    const boost = fireBoost();
    const c = S.ctx;
    const fx = fireX == null ? 128 : fireX;
    const fy = fireY == null ? FLOOR_Y + 30 : fireY;
    c.save();
    // 整体压暗减轻；没柴才明显发闷
    const veil = 0.06 + threat * 0.12 + (fuelOn ? 0 : 0.12) - boost * 0.04;
    c.fillStyle = 'rgba(4,6,8,' + Math.max(0.03, veil) + ')';
    c.fillRect(0, CAM_TOP, IN_W, H - CAM_TOP);
    if (fuelOn) {
      const rad = 36 + boost * 28;
      const g = c.createRadialGradient(fx, fy - 8, 2, fx, fy - 4, rad);
      g.addColorStop(0, 'rgba(255,170,70,' + (0.42 + boost * 0.28) + ')');
      g.addColorStop(0.35, 'rgba(220,100,30,' + (0.22 + boost * 0.18) + ')');
      g.addColorStop(1, 'rgba(80,30,16,0)');
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = g;
      c.fillRect(fx - rad - 4, fy - rad - 12, rad * 2 + 8, rad * 2 + 8);
      c.globalCompositeOperation = 'source-over';
    }
    if (S.mode === 'focus') {
      // 书桌台灯只作辅光，主光仍在篝火
      const dx = 72, dy = FLOOR_Y + 22;
      const g2 = c.createRadialGradient(dx + 18, dy - 20, 1, dx + 14, dy - 8, 22);
      g2.addColorStop(0, 'rgba(255,220,150,0.22)');
      g2.addColorStop(1, 'rgba(255,214,140,0)');
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = g2;
      c.fillRect(dx - 4, dy - 36, 48, 48);
      c.globalCompositeOperation = 'source-over';
    }
    const beat = Math.floor(t / 8000);
    if (threat > 0.28 && beat !== S.knockBeat && (t % 8000) < 90) {
      S.knockBeat = beat;
      S.shake = Math.max(S.shake || 0, 2);
    }
    if (threat > 0.28 && (t % 8000) < 420 && !(G.Run.hasTech && G.Run.hasTech('boards'))) {
      c.fillStyle = 'rgba(24,4,4,0.35)';
      c.fillRect(14, WALL_TOP + 10, 28, 16);
    }
    c.restore();
  }
  function pinPost(p, post, t) {
    if (!p || (p.duty && p.duty !== 'post')) return;
    p.duty = 'post';
    p.tx = post.x; p.ty = post.y; p.dutyPose = post.pose; p.face = post.face;
    p.dutyUntil = t + 999999;
  }
  function campScene(t, mood) {
    const run = G.S.run;
    S.threat = livingThreat(run, mood);
    const hop = (S.startleUntil && t < S.startleUntil) ? -3 : 0;
    const b = run ? run.buildings : { tent: 0, wall: 0, garden: 0, tower: 0 };
    const focusing = S.mode === 'focus';
    const sc = shelterScene();
    S.ctx.save();
    S.ctx.translate(-(S.camX || 0), -(S.camY || 0));
    sky(t, mood, true);
    if (focusing) dawn(focusPct());
    backdrop(0, mood);
    dollhouse(t);
    campShelter(sc, mood, t);
    ground(0, mood);
    campProps(sc, t, mood);
    clearHotspots();
    dollhouseHot();
    const list = [];
    const lights = run ? (run.lights || 0) : 0;
    const fuelOn = !run || (run.fuel || 0) > 0;
    const tech = id => G.Run.hasTech && G.Run.hasTech(id);
    // 一楼留空：床垫左、书桌中、炉火右；水房左前、火种右前。医务/菜园/电台上三楼。
    const back = FLOOR_Y + 34;
    const hasStove = !!(b.stove || tech('hearth'));
    const fireX = hasStove ? 132 : 130;
    const fireY = back - (hasStove ? 4 : 2);
    const waterY = FLOOR_Y + 58;
    const shopY = H - 12;
    addHot('win', 12, WALL_TOP + 10, 32, 24, tech('boards') ? '封好的窗' : '窗户');
    addHot('win2', 118, WALL_TOP + 10, 30, 24, '一楼窗');
    list.push({ y: back, d: () => {
      const w = b.bed ? 34 : 26;
      foot(10, back, w);
      lift(10, back - 4, w, 4, '#4a3a2c', '#1a120c', '#6a5648');
      lift(12, back - 7, w - 4, 3, b.bed ? '#8a7a68' : '#6a5a48', '#2a2218', '#b0a090');
    } });
    addHot(b.bed ? 'bed' : 'tent', 8, back - 12, b.bed ? 38 : 30, 14, b.bed ? '通铺' : '行军床');
    // 三楼生活区
    list.push({ y: FLOOR3, d: () => clinicSprite(16, FLOOR3 - 8, !!b.clinic) });
    addHot('clinic', 12, FLOOR3 - 22, 26, 22, b.clinic ? '医务室' : '药箱');
    list.push({ y: FLOOR3, d: () => gardenBox(78, FLOOR3 - 8, b.garden || 0, t) });
    addHot('garden', 74, FLOOR3 - 22, 30, 22, b.garden ? '菜园' : '窗台菜箱');
    list.push({ y: FLOOR3 - 8, d: () => radioSprite(148, FLOOR3 - 22, !!b.radio) });
    addHot('radio', 144, FLOOR3 - 36, 28, 28, b.radio ? '短波电台' : '坏电台');
    if (tech('tools')) {
      list.push({ y: FLOOR3 - 4, d: () => {
        lift(112, FLOOR3 - 28, 24, 18, '#2a2824', '#0a0c0e', '#5a5850');
        rect(115, FLOOR3 - 20, 14, 1, '#8a8a90');
        rect(118, FLOOR3 - 24, 1, 12, '#6a5a40');
        rect(126, FLOOR3 - 22, 1, 10, '#8a8a90');
        rect(132, FLOOR3 - 18, 4, 2, '#4a5058');
      } });
      addHot('tools', 110, FLOOR3 - 30, 28, 24, '工具墙');
    }
    const deskX = 64, deskY = back;
    if (!focusing && !(S.ritual && t - S.ritual >= 0)) {
      list.push({ y: deskY, d: () => desk(deskX, deskY, t, lights ? 0.55 : 0.25) });
    }
    addHot('desk', deskX - 2, deskY - 28, 34, 30, '书桌');
    if (hasStove) {
      list.push({ y: back, d: () => stoveSprite(122, back, t, fuelOn || mood === 'alarm' || fireBoost() > 0.2) });
      addHot('stove', 120, back - 24, 28, 26, tech('hearth') ? '壁炉' : '铁皮炉');
    } else {
      if (fuelOn || mood === 'alarm' || fireBoost() > 0) list.push({ y: back, d: () => fire(fireX, fireY, t, mood === 'alarm') });
      else list.push({ y: back, d: () => { foot(122, back, 18); lift(122, back - 4, 18, 4, '#3a2818', '#120e0a', '#5a4030'); box(125, back - 6, 5, 3, '#2a1c10'); box(132, back - 6, 5, 3, '#2a1c10'); } });
      addHot('fire', 120, back - 18, 28, 22, '篝火');
    }
    addHot('fuelpile', 148, FLOOR_Y + 28, 22, 22, '柴堆');
    list.push({ y: waterY, d: () => {
      if (b.filter) filterBarrel(14, waterY, true);
      else bucketSprite(16, waterY, run ? (run.water || 0) : 0);
    } });
    addHot('bucket', 10, waterY - 20, 24, 24, b.filter ? '雨水过滤' : '水桶');
    addHot('filter', 10, waterY - 20, 24, 24, b.filter ? '雨水收集' : '空桶架');
    list.push({ y: shopY - 4, d: () => crateSprite(42, shopY) });
    addHot('crates', 38, shopY - 18, 26, 20, '物资箱');
    if (!tech('tools')) {
      list.push({ y: shopY, d: () => workbenchSprite(118, shopY) });
      addHot('tools', 116, shopY - 24, 32, 26, '工作台');
    }
    list.push({ y: shopY - 2, d: () => sparkCabinet(164, shopY - 2, (G.S.meta.sparks || []).length) });
    addHot('sparks', 160, shopY - 24, 26, 24, '科技');
    if (b.tower) list.push({ y: 150, d: () => tower(IN_W + 40, 150, b.tower, t) });
    else list.push({ y: 150, d: () => { lift(IN_W + 40, 138, 14, 4, '#4a4030', '#14100c', '#7a6a50'); box(IN_W + 45, 140, 4, 16, '#3a3024'); } });
    addHot('tower', IN_W + 38, 124, 18, 28, b.tower ? '瞭望塔' : '塔基');
    const hp = run ? run.wallHp / G.Run.wallMax() : 1;
    list.push({ y: H - 6, d: () => campWall(hp, b.wall || 0, t) });
    addHot('wall', IN_W - 14, FLOOR_Y, 44, H - FLOOR_Y - 4, '围墙');
    addHot('door', 166, FLOOR_Y - 36, 26, 36, tech('door') ? '铁门' : '门');
    if (lights > 1) {
      list.push({ y: WALL_TOP + 10, d: () => {
        lift(48, WALL_TOP + 6, 5, 3, lights ? '#ffe070' : '#3a3a3a', '#1a1a14', '#fff8c0');
        rect(50, WALL_TOP + 9, 1, 10, '#4a4a4a');
      } });
    }
    if (run && (run.guilt || 0) >= 2) {
      list.push({ y: 999, d: () => { S.ctx.save(); S.ctx.globalAlpha = 0.1 + Math.min(0.12, run.guilt * 0.03); S.ctx.fillStyle = '#0a0610'; S.ctx.fillRect(0, CAM_TOP, IN_W, H - CAM_TOP); S.ctx.restore(); } });
    }

    const youLook = G.Run.youLook();
    const rit = S.ritual ? t - S.ritual : -1;
    if (!S.hero) S.hero = { x: 120, y: 136, tx: 120, ty: 136, pose: 'idle', flip: false, spd: 0.14, anim: 380, ph: 1, state: 'stay', until: 0 };
    if (rit >= 0 && !focusing) {
      const walk = Math.min(1, rit / 1300);
      const lamp = rit < 2650 ? 0 : Math.min(1, (rit - 2650) / 400);
      list.push({ y: deskY, d: () => desk(deskX, deskY, t, lamp) });
      if (walk < 1) list.push({ y: deskY + 8, d: () => spr(P.char(youLook, 'walk', frame(t, 140, 4)), 130 - 40 * walk, deskY + 16 - 12 * walk, { flip: true }) });
      else list.push({ y: deskY, d: () => spr(P.char(youLook, rit < 2200 ? 'stretch' : 'study', 0), deskX + 4, deskY) });
      if (rit > 2650 && !S.litOnce) { S.litOnce = true; for (let i = 0; i < 10; i++) S.parts.push({ x: deskX + 16, y: deskY - 18, vx: U.rnd(-0.06, 0.06), vy: U.rnd(-0.08, -0.02), life: 700, max: 700, col: U.pick(['#fff0b0', '#ffe070']) }); }
    } else if (focusing) {
      const paused = G.S.timer.paused;
      const st = paused ? { pose: (Date.now() - (G.S.timer.pausedAt || Date.now())) > 120000 ? 'doze' : 'sip' } : studyPose(t);
      syncDuties();
      if (!S.hero.duty) {
        S.hero.duty = 'job';
        S.hero.tx = STAND.desk.x; S.hero.ty = STAND.desk.y;
        S.hero.dutyPose = paused ? st.pose : 'study';
        S.hero.dutyUntil = t + 999999;
      }
      roomWalk(S.hero, t, ROOM_SPOTS);
      if (paused && S.hero.state === 'stay') S.hero.pose = st.pose;
      const atDesk = Math.hypot((S.hero.x || 0) - STAND.desk.x, (S.hero.y || 0) - STAND.desk.y) < 10;
      list.push({ y: deskY, d: () => {
        desk(deskX, deskY, t, paused ? 0.4 : (atDesk ? 1 : 0.55));
        radioSignal(deskX + 24, deskY - 4, paused ? 0 : focusPct(), t);
      } });
      list.push({ y: S.hero.y, d: () => {
        const pose = hop ? 'hurt' : S.hero.pose;
        spr(P.char(youLook, pose, frame(t, pose === 'write' || pose === 'work' ? 180 : 420, pose === 'walk' ? 4 : 2)), S.hero.x, S.hero.y + hop, { flip: S.hero.flip });
        if (hop) text('!', S.hero.x + 8, S.hero.y - 28, '#f0d8a0');
        if (atDesk && st.icon && !paused) bubble(S.hero.x + 10, S.hero.y - 28, st.icon, t);
        if (pose === 'doze') text('z', S.hero.x + 16, S.hero.y - 24 - frame(t, 600, 3) * 3, '#c0d0e0');
      } });
      S.sparkT -= 16;
      if (!paused && S.sparkT <= 0) {
        S.sparkT = 900;
        const sx = atDesk ? deskX + 12 : S.hero.x + 6, sy = atDesk ? deskY - 14 : S.hero.y - 18;
        S.parts.push({ x: sx, y: sy, vx: U.rnd(-0.05, 0.05), vy: -0.12, life: 1400, max: 1400, col: U.pick(['#8fd46f', '#e8b860', '#6aa8d8']) });
      }
    } else if (mood === 'alarm') {
      list.push({ y: 118, d: () => spr(P.char(youLook, 'attack', frame(t, 180, 2)), 160, 118, { flip: false }) });
    } else {
      syncDuties();
      pinPost(S.hero, { x: 98, y: 130, pose: 'read', face: true }, t);
      roomWalk(S.hero, t, ROOM_SPOTS);
      if (S.hero.duty === 'post' && S.hero.state !== 'walk') S.hero.flip = !!S.hero.face;
      list.push({ y: S.hero.y, d: () => {
        const pose = hop ? 'hurt' : S.hero.pose;
        spr(P.char(youLook, pose, frame(t, 420, pose === 'walk' ? 4 : 2)), S.hero.x, S.hero.y + hop, { flip: S.hero.flip });
        if (hop) text('!', S.hero.x + 4, S.hero.y - 26, '#f0d8a0');
        if (S.hero.pose === 'doze') text('z', S.hero.x + 12, S.hero.y - 22 - frame(t, 600, 3) * 2, '#c0d0e0');
      } });
    }
    if (!S.walkers) S.walkers = {};
    const mates = run ? run.team.filter(h => h.id !== 'you') : [];
    mates.forEach((h, i) => {
      if (h.injured) {
        if (G.Run.hasTech && G.Run.hasTech('bunk')) {
          list.push({ y: FLOOR2, d: () => { spr(heroSprite(h, 'idle', 0), 24 + i * 10, FLOOR2 - 2, { rot: -Math.PI / 2 }); text('z', 32, FLOOR2 - 34 - frame(t, 600, 3) * 2, '#c0d0e0'); } });
        } else {
          const lx = 18 + i * 16;
          list.push({ y: 158, d: () => { spr(heroSprite(h, 'idle', 0), lx, 158, { rot: -Math.PI / 2 }); text('z', lx + 8, 140 - frame(t, 600, 3) * 2, '#c0d0e0'); } });
        }
        return;
      }
      const seed = ((h.uid || 'm') + i).split('').reduce((a, c) => a + c.charCodeAt(0), 11);
      let p = S.walkers[h.uid];
      if (!p) {
        const spot = ROOM_SPOTS[(seed + i) % ROOM_SPOTS.length];
        p = S.walkers[h.uid] = { x: spot.x, y: spot.y, tx: spot.x, ty: spot.y, pose: 'idle', flip: false, spd: 0.1 + (seed % 20) / 80, anim: 180 + (seed % 340), ph: seed, state: 'stay', until: t + i * 400 };
      }
      syncDuties();
      const watchPose = mood === 'alarm' ? 'attack' : (hop ? 'hurt' : 'idle');
      const posts = [
        { x: 164, y: 120, pose: watchPose, face: false },
        { x: 108, y: 152, pose: S.threat > 0.55 ? 'idle' : 'sip', face: true },
        { x: 28, y: 124, pose: S.threat > 0.55 ? 'idle' : 'doze', face: false },
      ];
      pinPost(p, posts[i % posts.length], t);
      roomWalk(p, t, ROOM_SPOTS);
      if (p.duty === 'post' && p.state !== 'walk') p.flip = !!p.face;
      list.push({ y: p.y, d: () => {
        spr(heroSprite(h, p.pose, frame(t, p.anim, p.pose === 'walk' ? 4 : 2, seed)), p.x, p.y + hop, { flip: p.flip });
        if (hop) text('!', p.x + 4, p.y - 26, '#f0d8a0');
        if (p.pose === 'doze') text('z', p.x + 10, p.y - 22 - frame(t, 600, 3) * 2, '#c0d0e0');
      } });
    });
    const restingNow = run && run.phase === 'resting';
    const dwellN = 0;
    ensureFolk(dwellN);
    syncDuties();
    S.folk.forEach(p => roomWalk(p, t, ROOM_SPOTS));
    S.folk.forEach(p => {
      list.push({ y: p.y, d: () => spr(P.char(p.look, p.pose, frame(t, p.anim, p.pose === 'walk' ? 4 : 2, p.ph)), p.x, p.y, { flip: p.flip }) });
    });
    if (G.Run.hasRelic && run && G.Run.hasRelic('dog')) {
      if (!S.dog) S.dog = { x: 100, y: 150, tx: 100, ty: 150, pose: 'idle', flip: false, spd: 0.35, anim: 140, ph: 2, state: 'stay', until: 0 };
      if (restingNow) { S.dog.duty = 'rest'; S.dog.tx = 108; S.dog.ty = 156; S.dog.dutyPose = 'idle'; S.dog.dutyUntil = t + 999999; }
      else pinPost(S.dog, { x: 132, y: 154, pose: 'idle', face: false }, t);
      roomWalk(S.dog, t, ROOM_SPOTS);
      list.push({ y: S.dog.y + 6, d: () => spr(P.dog(frame(t, S.dog.spd > 0.3 ? 120 : 220, 2), S.dog.pose === 'walk' ? 'walk' : 'idle'), S.dog.x, S.dog.y + 6, { flip: S.dog.flip }) });
    }
    const pr = S.pressure;
    const watch = G.Run.hasTech && G.Run.hasTech('watch');
    const want = restingNow ? 0 : (mood === 'alarm' ? 4 : (S.threat > 0.55 ? 3 : 2));
    const ch = G.Run.chapter && G.Run.chapter();
    const zpool = ch ? ch.pool.filter(k => k !== 'spitter') : ['walker', 'runner', 'bloater'];
    const kinds = ['walker', 'walker', 'runner', 'bloater'].concat(zpool);
    // 贴着围墙/门线，瞭望科技只让它们稍远一点
    let minX = mood === 'alarm' ? IN_W - 2 : (watch ? IN_W + 10 : IN_W + 2);
    if (S.mode === 'focus') minX -= Math.round(focusPct() * 3);
    S.campZ = S.campZ.filter(z => !z.gone);
    while (S.campZ.length < want) {
      const kind = U.pick(kinds);
      const g = gaitFor(kind);
      const bump = mood !== 'alarm' && U.chance(0.4);
      const lane = 130 + (S.campZ.length % 2) * 18;
      S.campZ.push(Object.assign({
        x: U.ri(270, 318), y: lane, lane, dir: -1, kind, zi: U.ri(0, 3), ph: Math.random() * 8,
        street: 'in', bump: bump ? 1 : 0, tx: minX + 8, ty: lane,
      }, g));
    }
    if (S.campZ.length > want) S.campZ.length = want;
    S.campZ.forEach(z => {
      if (!z.gait) Object.assign(z, gaitFor(z.kind));
      if (mood === 'alarm') {
        stepZombie(z, t, minX, true);
        if (z.ty == null) z.ty = U.ri(108, 158);
        if (t > (z.yUntil || 0)) { z.ty = U.ri(108, 158); z.yUntil = t + U.ri(1800, 5000); }
        z.y += Math.sign(z.ty - z.y) * Math.min(0.12, Math.abs(z.ty - z.y));
      } else streetZombie(z, t, minX);
      const pose = z.pose || 'idle';
      const fy = (z.kind === 'crow' || z.kind === 'color') ? 18 + Math.round(Math.sin(t / (180 + z.anim) + z.ph) * (4 + z.ph)) : (z.gait === 'drag' ? -2 : 0);
      const bob = z.gait === 'lumber' ? Math.round(Math.sin(t / z.anim + z.ph) * 1) : 0;
      list.push({ y: z.y, d: () => spr(P.enemy(z.kind, pose, frame(t, z.anim, pose === 'walk' ? 4 : 2, z.ph), z.zi), z.x, z.y - fy + bob, { flip: z.dir <= 0, scale: z.scale }) });
    });
    if (S.mode === 'focus' && G.S.timer && G.S.timer.chores) {
      G.S.timer.chores.forEach(cid => {
        const st = standFor(cid);
        if (st) list.push({ y: st.y - 4, d: () => rect(st.x, st.y - 18, 3, 3, (Math.floor(t / 280) % 2) ? '#e8b860' : '#8fd46f') });
      });
    }
    list.sort((a, c) => a.y - c.y).forEach(o => o.d());
    roomLight(t, fuelOn, fireX, fireY);
    if (S.hover && (S.mode === 'camp' || S.mode === 'focus')) {
      const h = S.hover;
      S.ctx.save();
      S.ctx.strokeStyle = 'rgba(232, 184, 96, 0.7)';
      S.ctx.lineWidth = 1;
      S.ctx.setLineDash([2, 2]);
      S.ctx.strokeRect(h.x + 0.5, h.y + 0.5, h.w - 1, h.h - 1);
      S.ctx.restore();
    }
    S.ctx.restore();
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
    S.fit();
    const c = S.ctx;
    const dpr = S.dpr || 1;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#0a1018';
    c.fillRect(0, 0, W, S.viewH || H);
    c.save();
    if (S.shake > 0.2) { c.translate(U.ri(-1, 1) * Math.ceil(S.shake / 3), U.ri(-1, 1) * Math.ceil(S.shake / 3)); S.shake *= 0.86; }
    const house = S.mode === 'camp' || S.mode === 'focus' || S.mode === 'alarm' || S.mode === 'dawn';
    try {
      if (S.mode === 'battle' && S.bt) { battleUpdate(dt); battleScene(now); }
      else if (S.mode === 'walk') walkScene(now);
      else if (S.mode === 'rest') restScene(now);
      else campScene(now, S.mode === 'alarm' ? 'alarm' : S.mode === 'dawn' ? 'dawn' : 'night');
      weather(now);
    } catch (e) { console.error(e); }
    if (house) { c.save(); c.translate(0, -(S.camY || 0)); }
    S.parts = S.parts.filter(p => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; c.globalAlpha = Math.max(0, p.life / p.max); rect(p.x, p.y, 1, 1, p.col); c.globalAlpha = 1; return p.life > 0; });
    S.nums = S.nums.filter(n => { n.t += dt; const k = n.t / 800; c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; text(n.txt, n.x, n.y - k * 12, n.col, n.big ? 2 : 1); c.globalAlpha = 1; return k < 1; });
    if (house) c.restore();
    c.restore();
    if (S.flash > 0) { c.globalAlpha = S.flash; c.fillStyle = '#fffbe0'; c.fillRect(0, 0, W, S.viewH || H); c.globalAlpha = 1; S.flash = Math.max(0, S.flash - dt / 500); }
    requestAnimationFrame(loop);
  }

  S.init = function (canvas) {
    S.canvas = canvas; canvas.width = W; canvas.height = H;
    S.ctx = canvas.getContext('2d');
    S.ctx.imageSmoothingEnabled = false;
    precompute();
    S.fit();
    window.addEventListener('resize', S.fit);
    const houseMode = () => S.mode === 'camp' || S.mode === 'focus' || S.mode === 'alarm' || S.mode === 'dawn';
    canvas.addEventListener('pointerdown', e => {
      if (!houseMode()) return;
      S.ptr = { x: e.clientX, y: e.clientY, cam: S.camY || 0, moved: false, id: e.pointerId };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 旧浏览器没有 */ }
    });
    canvas.addEventListener('pointermove', e => {
      if (S.ptr && e.pointerId === S.ptr.id) {
        const dy = e.clientY - S.ptr.y;
        if (Math.abs(dy) > 5) S.ptr.moved = true;
        if (S.ptr.moved) {
          const box = canvas.getBoundingClientRect();
          const viewH = S.viewH || H;
          S.camY = Math.max(CAM_TOP, Math.min(H - viewH, S.ptr.cam - dy * (viewH / box.height)));
          canvas.style.cursor = 'grabbing';
          showHotLabel(null);
          return;
        }
      }
      if (!houseMode()) { S.hover = null; showHotLabel(null); canvas.style.cursor = ''; return; }
      const p = canvasXY(e), h = hitHot(p.x, p.y);
      S.hover = h;
      showHotLabel(h, e.clientX, e.clientY);
      canvas.style.cursor = h ? 'pointer' : 'grab';
      canvas.title = h ? '' : '上下拖看楼层 · Ctrl+滚轮缩放';
    });
    const endDrag = e => {
      if (!S.ptr || (e && e.pointerId !== S.ptr.id)) return;
      if (S.ptr.moved) S.suppressClick = true;
      S.ptr = null;
      canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('mouseleave', () => { if (!S.ptr) { S.hover = null; showHotLabel(null); canvas.title = ''; } });
    function showHotLabel(h, x, y) {
      let el = document.getElementById('hotLabel');
      if (!el) {
        el = document.createElement('div');
        el.id = 'hotLabel';
        el.className = 'hot-label hidden';
        document.body.appendChild(el);
      }
      if (!h || !h.label) { el.classList.add('hidden'); return; }
      el.textContent = h.label;
      el.classList.remove('hidden');
      const w = el.offsetWidth;
      el.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x + 14)) + 'px';
      el.style.top = Math.max(8, y - 36) + 'px';
    }
    canvas.addEventListener('wheel', e => {
      if (!houseMode()) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const cur = zoomFactor();
        let i = ZOOM_STEPS.indexOf(cur);
        if (i < 0) i = 1;
        i = Math.max(0, Math.min(ZOOM_STEPS.length - 1, i - Math.sign(e.deltaY)));
        if (G.S.meta && G.S.meta.settings) {
          G.S.meta.settings.zoom = ZOOM_STEPS[i];
          G.S.save && G.S.save();
        }
        S.fit();
        if (G.UI && G.UI.zoomBy) {
          /* 只刷新缩放读数：直接改 DOM */
          const lbl = document.querySelector('.zoom-lbl');
          if (lbl) lbl.textContent = Math.round(ZOOM_STEPS[i] * 100) + '%';
        }
        return;
      }
      const step = Math.sign(e.deltaY) * 28;
      const viewH = S.viewH || H;
      S.camY = Math.max(CAM_TOP, Math.min(H - viewH, (S.camY || 0) + step));
    }, { passive: false });
    canvas.addEventListener('click', e => {
      if (S.suppressClick) { S.suppressClick = false; return; }
      if (S.mode !== 'camp' && S.mode !== 'focus') return;
      if (e.target !== canvas) return;
      const p = canvasXY(e), h = hitHot(p.x, p.y);
      if (h) S.interact(h.id, e);
    });
    requestAnimationFrame(loop);
  };

  // 屋子占满画面。右边只留门边一条街；缩放优先贴整数倍，少发糊。
  const HOUSE_W = 252;
  S.fit = function () {
    const c = S.canvas;
    if (!c) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const house = S.mode === 'camp' || S.mode === 'focus' || S.mode === 'alarm' || S.mode === 'dawn';
    const frameW = house ? (vw < 860 ? W : HOUSE_W) : W;
    const z = house ? zoomFactor() : 1;
    const ideal = (vw / frameW) * z;
    // 整数倍缩放最清晰；不足 1 时才用 0.75
    let s = Math.max(1, Math.round(ideal));
    if (ideal < 0.9) s = 0.75;
    else if (ideal < 1.25) s = 1;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    S.dpr = dpr;
    S.scale = s;
    const span = H - CAM_TOP;
    let viewH = Math.round(vh / s);
    if (viewH < H) viewH = H;
    if (house) viewH = Math.min(span, viewH);
    else viewH = H;
    const bw = Math.round(W * dpr), bh = Math.round(viewH * dpr);
    if (c.width !== bw || c.height !== bh) {
      c.width = bw;
      c.height = bh;
    }
    S.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S.ctx.imageSmoothingEnabled = false;
    S.viewH = viewH;
    const w = Math.round(W * s), h = Math.round(viewH * s);
    const top = Math.round(vh - h);
    if (S._cssW !== w || S._cssH !== h || S._cssTop !== top) {
      Object.assign(c.style, { width: w + 'px', height: h + 'px', left: '0px', top: top + 'px' });
      S._cssW = w; S._cssH = h; S._cssTop = top;
    }
    const camMax = H - viewH;
    if ((S.camY || 0) > camMax) S.camY = camMax;
    if ((S.camY || 0) < CAM_TOP) S.camY = CAM_TOP;
    const headY = Math.round((GY - (S.camY || 0)) * s + top);
    document.documentElement.style.setProperty('--story-max', Math.max(120, headY - 64 - 10) + 'px');
  };

  // 离开、漏掉抽查时，围墙外的丧尸会逼近；人回来后慢慢退去
  S.addPressure = v => { S.pressure = Math.min(1, S.pressure + v); };

  S.sync = function () {
    const r = G.S.run;
    if (S.bt && r && r.phase === 'battle') { S.mode = 'battle'; return; }
    if (S.bt && (!r || r.phase !== 'battle')) S.bt = null;
    if (!r) { S.mode = 'camp'; return; }
    S.mode = ({ focus: 'focus', map: 'walk', node: 'walk', resting: 'camp', threat: 'alarm', over: r.result && r.result.win ? 'dawn' : 'camp' })[r.phase] || 'camp';
  };


  function canvasXY(e) {
    const r = S.canvas.getBoundingClientRect();
    const viewH = S.viewH || H;
    return {
      x: (e.clientX - r.left) / r.width * W + (S.camX || 0),
      y: (e.clientY - r.top) / r.height * viewH + (S.camY || 0),
    };
  }
  function hitHot(x, y) {
    for (let i = S.hotspots.length - 1; i >= 0; i--) {
      const h = S.hotspots[i];
      if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) return h;
    }
    return null;
  }
  function upgradeRows(ids) {
    const R = G.Run;
    const hots = [];
    ids.forEach(id => {
      if (id === 'bucket') hots.push('filter');
      else if (id === 'fire' || id === 'fuelpile') hots.push('stove');
      else if (id === 'tent') hots.push('tent', 'bed');
      else if (id === 'win2') hots.push('watch');
      else if (id === 'cabinet') hots.push('cabinet', 'upcabinet');
      else hots.push(id);
    });
    const rows = [];
    Object.keys(G.D.BUILDINGS || {}).forEach(k => {
      const b = G.D.BUILDINGS[k];
      if (hots.indexOf(b.hot) < 0 && hots.indexOf(k) < 0) return;
      const lv = (G.S.run.buildings && G.S.run.buildings[k]) || 0;
      const cost = R.buildCost(k);
      if (!cost) { rows.push({ t: b.icon + ' ' + b.name + ' Lv.' + lv + ' · 到顶了', go: () => {} }); return; }
      const req = !R.buildReqOk(k) ? ('先要有 ' + R.buildReqText(k)) : (!R.canPay(cost) ? '材料不够' : '可以升级');
      const use = typeof b.desc === 'function' ? b.desc(Math.max(1, lv + 1)) : '';
      rows.push({
        t: b.icon + ' ' + b.name + ' → Lv.' + (lv + 1) + '<span class="pm-sub">' + use + '</span><span class="pm-sub">' + req + ' · ' + R.costText(cost) + '</span>',
        go: () => {
          if (!R.buildReqOk(k)) G.UI.toast('先要有 ' + R.buildReqText(k));
          else if (!R.canPay(cost)) G.UI.toast('不够。学习时翻材料堆，或出门搜刮。');
          else R.build(k);
        },
      });
    });
    (G.D.SHELTER_TECH || []).forEach(tech => {
      if (hots.indexOf(tech.hot) < 0 || R.hasTech(tech.id)) return;
      const left = Math.max(0, tech.min - (G.S.meta.totalMin || 0));
      const use = typeof tech.desc === 'string' ? tech.desc : '';
      rows.push({
        t: tech.icon + ' 点亮' + tech.name + '<span class="pm-sub">' + use + '</span><span class="pm-sub">' + (left ? ('再学 ' + left + ' 分钟') : (R.costText(tech.cost) + ' · 1 火种')) + '</span>',
        go: () => { if (left) G.UI.toast('再学 ' + left + ' 分钟，才能点亮' + tech.name); else R.unlockTech(tech.id); },
      });
    });
    return rows;
  }
  S.interact = function (id, ev) {
    const r = G.S.run, R = G.Run, UI = G.UI;
    if (!r || (S.mode !== 'camp' && S.mode !== 'focus')) return;
    if (id === 'upcabinet') id = 'cabinet';
    if (!r.shelterUsed) r.shelterUsed = {};
    const key = id + ':' + (r.pomo || 0);
    const notice = (t, b) => UI && UI.notice ? UI.notice(t, b) : (UI && UI.toast && UI.toast(t));
    const toast = m => UI && UI.toast && UI.toast(m);
    const ui = G.S.ui || {};
    G.SFX && G.SFX.play && G.SFX.play('click');
    if (S.mode === 'focus') {
      const chore = {
        bucket: 'water', filter: 'water', crates: 'scrap', tools: 'weapon',
        desk: 'study', wall: 'wall', stove: 'cook', fire: 'cook',
        garden: 'garden', clinic: 'clinic',
      }[id];
      if (chore) {
        R.toggleChore(chore);
        const stand = id === 'filter' ? 'bucket' : id === 'fire' ? 'stove' : id;
        sendHero(stand);
        return;
      }
      const tech = G.D.CATALOG && G.D.CATALOG.find(a => a.kind === 'tech' && a.hot === id && a.craft && R.hasTech(a.id));
      if (tech) { R.toggleChore('tech:' + tech.id); sendHero(tech.hot || id); return; }
      toast('学习时点岗位：水房、书桌、围墙、炉子、菜园、药箱、材料堆或工作台');
      return;
    }
    if (id === 'desk') {
      if (r.phase === 'camp') { ui.studyOpen = !ui.studyOpen; UI.render(); sendHero('desk'); }
      else toast('现在先把眼前的事做完');
      return;
    }
    if (id === 'shelf') {
      const skey = r.chapter + ':' + r.pomo;
      ui.storyOpen = ui.storyOpen === skey ? '' : skey;
      UI.render();
      return;
    }
    if (id === 'door' && r.phase === 'plan') {
      sendHero('door');
      openMenu('门', [
        { t: '外出搜刮', go: () => R.choosePlan('scavenge') },
        { t: '留下加固', go: () => R.choosePlan('fortify') },
        { t: '上床休息', go: () => R.choosePlan('rest') },
      ], ev);
      return;
    }
    if ((id === 'bed' || id === 'tent') && r.phase === 'plan') { sendHero(id); R.choosePlan('rest'); return; }
    if (id === 'wall' && (r.phase === 'plan' || r.phase === 'workshop')) {
      sendHero('wall');
      if (r.phase === 'plan') R.choosePlan('fortify');
      const jobs = R.workshopJobs();
      openMenu('今晚只做一件', jobs.map(j => ({
        t: j.icon + ' ' + j.name + (j.ready ? '' : ' · ' + (j.why || '现在做不了')),
        go: () => { if (j.ready) R.doWorkshop(j.id); else toast(j.why || '现在做不了'); },
      })), ev);
      return;
    }
    if (id === 'fire' || id === 'stove' || id === 'fuelpile') {
      sendHero(id === 'fuelpile' ? 'fuelpile' : 'stove');
      const rows = [
        { t: '学习时做简略食物 · 结束食物 +2' },
        { t: '看看火（燃料 ' + (r.fuel || 0) + '）', go: () => toast('今晚大约烧掉 ' + (R.fuelNeed ? R.fuelNeed() : 1) + ' 份') },
        { t: '添柴拨旺', go: () => {
          S.stoked = S.t || 0;
          const fx = (r.buildings && (r.buildings.stove || R.hasTech('hearth'))) ? 129 : 128;
          const fy = FLOOR_Y + 30;
          for (let i = 0; i < 18; i++) S.parts.push({
            x: fx + U.rnd(-4, 4), y: fy - 6 + U.rnd(-2, 2),
            vx: U.rnd(-0.06, 0.06), vy: U.rnd(-0.22, -0.08),
            life: 800, max: 900, col: U.pick(['#ffb060', '#ffe070', '#ff8040', '#fff0a0', '#e07030']),
          });
          toast('火旺起来了');
        } },
      ];
      if (r.phase === 'workshop' && R.hasTech('hearth')) {
        rows.push({ t: '炖一锅汤', go: () => R.doWorkshop('hearth') });
      }
      upgradeRows([id]).forEach(row => rows.push(row));
      openMenu(id === 'stove' ? '炉子' : '火', rows, ev);
      return;
    }
    if (id === 'bucket' || id === 'filter') {
      sendHero('bucket');
      openMenu('水 ' + (r.water || 0), [{ t: '学习时雨水过滤 · 结束水 +2' }].concat(upgradeRows([id])), ev);
      return;
    }
    if (id === 'crates') {
      sendHero('crates');
      openMenu('材料 ' + r.scrap, [{ t: '学习时来翻 · 结束 +2' }, { t: '出门才能搜到更多', go: () => toast('休息时选外出。一次只去一处。') }], ev);
      return;
    }
    if (id === 'tools') {
      sendHero('tools');
      openMenu('弹药 ' + r.ammo, [{ t: '学习时来做武器' }].concat(upgradeRows(['tools'])), ev);
      return;
    }
    if (id === 'fire' || id === 'stove' || id === 'fuelpile') {
      const need = R.fuelNeed ? R.fuelNeed() : 1;
      const fuel = r.fuel || 0;
      if (fuel <= 0) notice('火快灭了', '没有燃料。寒夜里人会掉血、掉希望。\n\n去工地捡柴，或用 SP 换一捆柴火。');
      else notice(id === 'stove' ? '铁皮炉' : '篝火', '燃料还剩 ' + fuel + '。今晚大约要烧掉 ' + need + '。\n\n「火不能灭。」');
      return;
    }
    if (id === 'wall' && r.phase === 'camp') {
      const cost = R.hasTech('tools') ? 8 : 10;
      const rows = upgradeRows(['wall']);
      rows.unshift({ t: '学习时来维修 · 结束围墙 +6' });
      if (r.wallHp < R.wallMax()) rows.unshift({
        t: '补满围墙 · ' + cost + ' 材料',
        go: () => { if (r.scrap < cost) toast('材料不够。先去翻材料堆。'); else R.repairWall(); },
      });
      openMenu('围墙 ' + r.wallHp + '/' + R.wallMax(), rows, ev);
      return;
    }
    const station = ['garden', 'radio', 'clinic', 'door', 'win', 'win2', 'bunk', 'watch', 'shelf', 'cabinet', 'tower', 'bed', 'tent'];
    if (station.indexOf(id) >= 0 && r.phase === 'camp') {
      const rows = upgradeRows([id]);
      if (id === 'bed' || id === 'tent') {
        rows.unshift({ t: '眯一会儿', go: () => {
          if (r.shelterUsed[key]) { toast('已经眯过一会儿了'); return; }
          r.shelterUsed[key] = 1; R.healAll(0.03); G.S.save && G.S.save();
          toast('眯了一会儿。全队回复 3%');
        } });
      }
      if (rows.length) { openMenu('升级', rows, ev); return; }
    }
    if (id === 'bed' || id === 'tent') {
      if (r.phase !== 'camp' && r.phase !== 'plan') { notice('通铺', '现在不是睡觉的时候。'); return; }
      if (r.shelterUsed[key]) { notice('通铺', '已经眯过一会儿了。再睡下去，门外的东西不会等你。'); return; }
      r.shelterUsed[key] = 1;
      R.healAll(0.03);
      G.S.save && G.S.save();
      notice(id === 'bed' ? '通铺' : '帐篷', '眯了一会儿。毯子有潮味，但总比水泥地好。\n\n全队回复 3%。');
      return;
    }
    if (id === 'garden') {
      const lv = r.buildings.garden || 0;
      notice('菜园', lv ? ('泡沫箱里的芽长到了 Lv.' + lv + '。每完成一钟，勉强多 ' + lv + ' 份食物。\n\n「靠土吃饭，不会很多。」') : '还没开垦。建设里可以做一个菜园。');
      return;
    }
    if (id === 'wall') {
      notice('围墙', '生命 ' + r.wallHp + '/' + R.wallMax() + '。\n\n尸潮来时它挡在最前面。材料不够就只能用命补。');
      if (G.S.ui) { G.S.ui.drawer = true; G.S.ui.tab = 'camp'; G.S.ui.sub = 'build'; UI.render && UI.render(); }
      return;
    }
    if (id === 'door') {
      const iron = R.hasTech && R.hasTech('door');
      if (r.phase === 'plan') notice(iron ? '铁门' : '门', '外面不安全，但物资在废墟里。\n\n选「外出搜刮」——一次只能去一处，带不回多少。');
      else notice(iron ? '铁门' : '门', iron ? '门闩扣上了。撞门声闷了一些。' : '半掩着。风灌进来，带着锈和烟的味道。\n\n学够时间，可以在「科技·学习」里装铁门。');
      return;
    }
    if (id === 'win' || id === 'win2') {
      const boarded = R.hasTech && R.hasTech('boards');
      const watch = R.hasTech && R.hasTech('watch');
      if (id === 'win2' && watch) notice('瞭望窗', '留了一条缝。外面的尸群被挡得更远。');
      else if (boarded) notice('窗户', '木板钉死了。寒风进不来。');
      else notice('窗户', '玻璃碎了，外面有影子来回走。\n\n侧栏「科技·学习」：累计专注够了就能封窗。');
      return;
    }
    if (id === 'locker') {
      const on = R.hasTech && R.hasTech('cabinet');
      notice(on ? '上锁木柜' : '木柜', on ? ('干粮锁在里面，每钟少吃 1 份。\n\n食物 ' + r.food) : '空柜子，盖子盖不严。学够分钟可以装锁。');
      return;
    }
    if (id === 'bunk') {
      const on = R.hasTech && R.hasTech('bunk');
      notice(on ? '二楼床架' : '二楼空位', on ? '床架钉在二楼。每钟全队额外回复 4%。\n\n学习的时候可以在这里缝一条毯子。' : '楼板是空的。学够 140 分钟，在「科技·学习」里装上床架。');
      return;
    }
    if (id === 'watch') {
      const on = R.hasTech && R.hasTech('watch');
      notice(on ? '阁楼瞭望窗' : '阁楼窗', on ? '从阁楼能看见尸群被挡在更外面。\n\n学习时可以记一页夜巡。' : '窗还钉死着。学够很久，才能留一条缝往外看。');
      return;
    }
    if (id === 'shelf') {
      const on = R.hasTech && R.hasTech('shelf');
      notice(on ? '阁楼书架' : '阁楼空墙', on ? '笔记码在阁楼上。每次专注额外 +3 SP。\n\n学习时可以手抄一页。' : '墙还是空的。学够 280 分钟可以做书架。');
      return;
    }
    if (id === 'tools') { notice('工具墙', '锤子和钉子挂着。修墙更省材料，每钟多 1 材料。'); return; }
    if (id === 'radio') {
      const w = r.weather;
      notice('短波电台', (w ? (w.icon + ' ' + w.name + '——' + w.flavor) : '只有沙沙的电流声。') + '\n\n有时能听见邻区的人念单词。');
      return;
    }
    if (id === 'clinic') {
      notice('医务箱', '药品 ' + (r.meds || 0) + '。\n\n说明书你读得懂，药还是得去找。');
      return;
    }
    if (id === 'filter') {
      notice('雨水收集', '浑水煮开也能喝。每级减少 1 口粮消耗（至少吃 1）。');
      return;
    }
    if (id === 'sparks') {
      const tech = G.D.SHELTER_TECH || [];
      const have = G.S.meta.totalMin || 0;
      const sparks = (G.S.meta.sparks || []).length;
      const owned = tech.filter(t => R.hasTech(t.id)).length;
      const rows = tech.filter(t => !R.hasTech(t.id)).slice(0, 4).map(t => {
        const left = Math.max(0, t.min - have);
        return {
          t: t.icon + ' ' + t.name + (left ? (' · 再学 ' + left + ' 分钟') : (' · ' + R.costText(t.cost) + ' · 1 火种')),
          go: () => { if (left) toast('再学 ' + left + ' 分钟，才能在火种柜点亮' + t.name); else R.unlockTech(t.id); },
        };
      });
      if (!rows.length) rows.push({ t: '器材都点亮了', go: () => {} });
      openMenu('火种柜 · 科技 ' + owned + '/' + tech.length + ' · 火种 ' + sparks, rows, ev);
      return;
    }
    if (id === 'cabinet') {
      notice(G.Run.hasTech('cabinet') ? '木柜' : '空柜子', G.Run.hasTech('cabinet')
        ? '锁上了。口粮没那么容易被翻走，每钟少吃 1 份。\n\n食物 ' + r.food + '。'
        : '柜门关不严。学够 50 分钟，到右侧火种柜花 1 枚火种装锁。');
      return;
    }
    if (id === 'win' || id === 'win2') {
      const boarded = G.Run.hasTech('boards') || G.Run.hasTech('watch');
      notice(id === 'win2' && G.Run.hasTech('watch') ? '瞭望窗' : '窗户', boarded
        ? '木板钉死了大部分缝。外面有东西在走，但风小了，柴也好烧一些。'
        : '玻璃碎着。寒气和声音都从这里进来。\n\n学够一会儿，可以在科技里封窗。');
      return;
    }
    if (id === 'shelf') {
      notice('书架', '笔记和残页码在一起。每次专注额外 +3 SP。\n\n「知道的东西，比罐头还难被抢走。」');
      return;
    }
    if (id === 'tools') {
      notice('工具墙', '锤子、钉子、一段铁丝。每钟多 1 材料，修墙更省。');
      return;
    }
    if (id === 'tent') {
      notice('行军床', '就一张垫子。学够 140 分钟，可以换成真正的床架——人会好睡一点。');
      return;
    }
    if (id === 'crates') {
      notice('物资', '食物 ' + r.food + ' · 燃料 ' + (r.fuel || 0) + ' · 弹药 ' + r.ammo + ' · 材料 ' + r.scrap + ' · 药品 ' + (r.meds || 0) +
        ((r.guilt || 0) ? ('\n\n愧疚 ' + r.guilt + '——有些事，夜里会找上来。') : '\n\n就这些了。省着点。'));
      return;
    }
  };

  G.Scene = S;
})(window.G);
