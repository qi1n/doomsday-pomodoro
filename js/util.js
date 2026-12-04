'use strict';
window.G = window.G || {};

(function (G) {
  const U = {};
  U.rnd = (a, b) => a + Math.random() * (b - a);
  U.ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  U.pick = arr => arr[Math.floor(Math.random() * arr.length)];
  U.chance = p => Math.random() < p;
  U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  U.shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  U.weighted = list => {
    const total = list.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * total;
    for (const x of list) { r -= x.w; if (r <= 0) return x; }
    return list[list.length - 1];
  };
  U.pad = n => String(n).padStart(2, '0');
  U.fmtMin = min => { min = Math.round(min || 0); return min < 60 ? min + ' 分' : Math.floor(min / 60) + 'h' + (min % 60 ? ' ' + (min % 60) + 'm' : ''); };
  U.fmt = sec => { sec = Math.max(0, Math.ceil(sec)); return U.pad(Math.floor(sec / 60)) + ':' + U.pad(sec % 60); };
  U.dayKey = (d = new Date()) => { d = new Date(d); return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()); };
  U.dayOffset = (n, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return U.dayKey(x); };
  U.hhmm = ts => { const d = new Date(ts); return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };
  U.dateLabel = ts => { const d = new Date(ts); return (d.getMonth() + 1) + '月' + d.getDate() + '日'; };
  U.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  U.hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  U.shade = (hex, amt) => {
    const n = parseInt(hex.slice(1), 16);
    const f = c => U.clamp(Math.round(c + (amt < 0 ? c * amt : (255 - c) * amt)), 0, 255);
    const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  };
  G.U = U;

  // ---------- 芯片音效 ----------
  const SFX = {};
  let ctx = null;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(c, freq, dur, type, vol, when, slide) {
    const t = c.currentTime + (when || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.07, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(c, dur, vol, when, freq) {
    const t = c.currentTime + (when || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq || 1200;
    g.gain.value = vol || 0.12;
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(t);
  }
  const SOUNDS = {
    click: c => tone(c, 660, 0.05, 'square', 0.04),
    shoot: c => { noise(c, 0.09, 0.14, 0, 2400); tone(c, 220, 0.06, 'square', 0.04, 0, -120); },
    arrow: c => tone(c, 900, 0.1, 'triangle', 0.05, 0, -500),
    hit: c => { noise(c, 0.07, 0.12, 0, 600); tone(c, 140, 0.08, 'square', 0.05, 0, -60); },
    thud: c => { noise(c, 0.14, 0.2, 0, 160); tone(c, 62, 0.16, 'sine', 0.09, 0, -28); },
    crit: c => { noise(c, 0.12, 0.18, 0, 900); tone(c, 330, 0.12, 'sawtooth', 0.06, 0, -200); },
    heal: c => { tone(c, 660, 0.1, 'triangle', 0.06); tone(c, 880, 0.14, 'triangle', 0.06, 0.08); },
    hurt: c => tone(c, 200, 0.15, 'sawtooth', 0.06, 0, -120),
    die: c => { tone(c, 300, 0.3, 'square', 0.05, 0, -250); },
    boom: c => { noise(c, 0.35, 0.25, 0, 300); tone(c, 90, 0.3, 'sawtooth', 0.08, 0, -60); },
    coin: c => { tone(c, 988, 0.07, 'square', 0.05); tone(c, 1319, 0.16, 'square', 0.05, 0.07); },
    tick: c => tone(c, 440, 0.07, 'triangle', 0.07),
    lamp: c => { tone(c, 660, 0.12, 'triangle', 0.06); tone(c, 990, 0.3, 'triangle', 0.05, 0.1); },
    bell: c => { tone(c, 880, 0.9, 'sine', 0.09); tone(c, 1320, 0.7, 'sine', 0.05, 0.12); },
    pick: c => { tone(c, 523, 0.08, 'square', 0.05); tone(c, 784, 0.12, 'square', 0.05, 0.08); },
    skill: c => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, f, 0.18, 'square', 0.06, i * 0.05)); noise(c, 0.4, 0.1, 0.25, 3000); },
    win: c => { [523, 659, 784, 1047].forEach((f, i) => tone(c, f, 0.22, 'square', 0.06, i * 0.12)); },
    lose: c => { [392, 330, 262, 196].forEach((f, i) => tone(c, f, 0.28, 'triangle', 0.07, i * 0.16)); },
    chime: c => { [[0, 523.25], [0.18, 659.25], [0.36, 783.99]].forEach(n => tone(c, n[1], 0.42, 'square', 0.1, n[0])); },
    fanfare: c => { [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(c, f, 0.2, 'square', 0.07, [0, .12, .24, .36, .6, .84, .96, 1.1][i])); },
    alarm: c => { for (let i = 0; i < 3; i++) { tone(c, 880, 0.18, 'square', 0.05, i * 0.4); tone(c, 660, 0.18, 'square', 0.05, i * 0.4 + 0.2); } },
  };
  SFX.play = name => {
    if (!G.S || !G.S.meta.settings.sound) return;
    const c = ac(); if (!c || !SOUNDS[name]) return;
    try { SOUNDS[name](c); } catch (e) { /* 忽略音频错误 */ }
  };
  SFX.speak = text => {
    if (!G.S || !G.S.meta.settings.voice || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN'; u.rate = 0.95; u.volume = 0.9;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { /* 忽略 */ }
  };
  G.SFX = SFX;

  // ---------- 专注环境音：全部实时合成，不需要音频文件 ----------
  const Amb = { kind: null };
  let ambNodes = [], ambTimer = null, master = null;
  function loopNoise(c, color) {
    const len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (color === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else if (color === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11; }
      else d[i] = w;
    }
    const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
    return s;
  }
  function chain(c, src, filters, vol) {
    let n = src;
    filters.forEach(([type, f, q]) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; n.connect(b); n = b; });
    const g = c.createGain(); g.gain.value = vol; n.connect(g); g.connect(master);
    src.start(); ambNodes.push(src);
    return g;
  }
  function sway(c, param, rate, depth) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); ambNodes.push(o);
  }
  // 雨点：柔和起音的低通噪声，避免咔哒声
  function patter(c, vol, freq) {
    const t = c.currentTime, dur = 0.03 + Math.random() * 0.05, len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    const att = Math.floor(c.sampleRate * 0.004);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.min(1, i / att) * Math.pow(1 - i / len, 2);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  // 屋檐滴水：短促下滑的正弦
  function plop(c, vol) {
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f0 = 700 + Math.random() * 500;
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.45, t + 0.07);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.14);
  }
  function blip(c, vol, freq, dur) {
    const t = c.currentTime, len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 2; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  Amb.KINDS = { fire: '🔥 篝火', rain: '🌧 雨声', white: '〰 白噪音', off: '🔇 静音' };
  Amb.play = function (kind, level) {
    Amb.stop();
    if (!kind || kind === 'off') return;
    const c = ac(); if (!c) return;
    master = c.createGain(); master.gain.value = [0, 0.35, 0.7, 1.1][level || 2]; master.connect(c.destination);
    if (kind === 'fire') {
      chain(c, loopNoise(c, 'brown'), [['lowpass', 420]], 0.5);
      const crackle = () => { blip(c, 0.05 + Math.random() * 0.12, 1800 + Math.random() * 2600, 0.02 + Math.random() * 0.05); ambTimer = setTimeout(crackle, 60 + Math.random() * (Math.random() < 0.2 ? 900 : 260)); };
      crackle();
    } else if (kind === 'rain') {
      const body = chain(c, loopNoise(c, 'pink'), [['highpass', 180], ['lowpass', 2200]], 0.5);
      sway(c, body.gain, 0.07, 0.12);
      chain(c, loopNoise(c, 'brown'), [['lowpass', 160]], 0.35);
      const drip = () => {
        patter(c, 0.03 + Math.random() * 0.05, 900 + Math.random() * 1600);
        if (Math.random() < 0.025) plop(c, 0.05 + Math.random() * 0.04);
        ambTimer = setTimeout(drip, 25 + Math.random() * 70);
      };
      drip();
    } else if (kind === 'white') {
      chain(c, loopNoise(c, 'white'), [['lowpass', 7000]], 0.07);
    }
    Amb.kind = kind;
  };
  Amb.stop = function () {
    clearTimeout(ambTimer); ambTimer = null;
    ambNodes.forEach(n => { try { n.stop(); } catch (e) { /* 已停止 */ } });
    ambNodes = [];
    if (master) { try { master.disconnect(); } catch (e) { /* 忽略 */ } master = null; }
    Amb.kind = null;
  };
  G.Ambient = Amb;
})(window.G);
