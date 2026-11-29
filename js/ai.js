'use strict';
(function (G) {
  const KEY = 'doomsday-ai';
  const AI = {};

  AI.PRESETS = [
    { id: 'deepseek', name: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat', site: 'https://platform.deepseek.com/api_keys' },
    { id: 'qwen', name: '通义千问', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus', site: 'https://bailian.console.aliyun.com/' },
    { id: 'kimi', name: 'Kimi', base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k', site: 'https://platform.moonshot.cn/console/api-keys' },
    { id: 'zhipu', name: '智谱 GLM', base: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash', site: 'https://open.bigmodel.cn/usercenter/apikeys' },
    { id: 'openai', name: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini', site: 'https://platform.openai.com/api-keys' },
    { id: 'ollama', name: 'Ollama（本地）', base: 'http://localhost:11434/v1', model: 'qwen2.5:7b', site: 'https://ollama.com/' },
    { id: 'custom', name: '自定义', base: '', model: '' },
  ];

  // 配置单独存放，不随存档导出（避免把 API Key 发给别人）
  AI.cfg = function () {
    try { return Object.assign({ preset: 'deepseek', base: AI.PRESETS[0].base, model: AI.PRESETS[0].model, key: '' }, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return { preset: 'deepseek', base: AI.PRESETS[0].base, model: AI.PRESETS[0].model, key: '' }; }
  };
  AI.setCfg = function (patch) {
    const c = Object.assign(AI.cfg(), patch);
    localStorage.setItem(KEY, JSON.stringify(c));
    return c;
  };
  AI.usePreset = function (id) {
    const p = AI.PRESETS.find(x => x.id === id); if (!p) return AI.cfg();
    return AI.setCfg(p.id === 'custom' ? { preset: id } : { preset: id, base: p.base, model: p.model });
  };
  AI.ready = () => { const c = AI.cfg(); return !!(c.base && c.model && (c.key || /localhost|127\.0\.0\.1/.test(c.base))); };

  // 有本地服务器（server.py）时走代理，绕开浏览器跨域限制
  let proxyOk = null;
  async function hasProxy() {
    if (proxyOk != null) return proxyOk;
    if (!/^https?:/.test(location.protocol)) return (proxyOk = false);
    try { const r = await fetch('/api/ping', { cache: 'no-store' }); proxyOk = r.ok && (await r.json()).ok === true; }
    catch (e) { proxyOk = false; }
    return proxyOk;
  }

  AI.chat = async function (messages, opts) {
    opts = opts || {};
    const c = AI.cfg();
    if (!c.base || !c.model) throw new Error('还没有配置 AI（去「设置 → AI 学习助手」）');
    const url = c.base.replace(/\/+$/, '') + '/chat/completions';
    const body = { model: c.model, messages, temperature: opts.temperature == null ? 0.4 : opts.temperature, stream: false };
    const headers = { 'Content-Type': 'application/json' };
    if (c.key) headers.Authorization = 'Bearer ' + c.key;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opts.timeout || 90000);
    let res;
    try {
      if (await hasProxy()) res = await fetch('/api/proxy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url, headers, body }), signal: ctl.signal });
      else res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: ctl.signal });
    } catch (e) {
      clearTimeout(timer);
      if (e.name === 'AbortError') throw new Error('请求超时了，稍后再试');
      throw new Error(proxyOk ? '网络错误：' + e.message : '连不上 AI 服务。浏览器可能拦截了跨域请求——用「启动游戏.bat」打开游戏再试');
    }
    clearTimeout(timer);
    const txt = await res.text();
    let data = null;
    try { data = JSON.parse(txt); } catch (e) { /* 非 JSON 响应 */ }
    if (!res.ok) {
      const msg = data && data.error ? (data.error.message || data.error) : txt.slice(0, 160);
      throw new Error((res.status === 401 ? 'API Key 不对或已失效' : 'AI 服务返回错误 ' + res.status) + (msg ? '：' + msg : ''));
    }
    const out = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!out) throw new Error('AI 没有返回内容');
    return String(out).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  };

  AI.test = async function () {
    const t = await AI.chat([{ role: 'user', content: '用不超过 10 个字回复：你好' }], { timeout: 30000 });
    return t.slice(0, 60);
  };

  // ---------- 生成知识卡 ----------
  function clean(list, n) {
    const seen = new Set();
    return (list || []).map(x => ({ q: String((x && (x.q || x.question || x.Q)) || '').trim().slice(0, 200), a: String((x && (x.a || x.answer || x.A)) || '').trim().slice(0, 200) }))
      .filter(x => x.q && x.a && !seen.has(x.q) && seen.add(x.q)).slice(0, n || 30);
  }
  AI.parseCards = function (text, n) {
    let s = String(text || '').replace(/```(?:json)?/gi, '').trim();
    const i = s.indexOf('['), j = s.lastIndexOf(']');
    if (i >= 0 && j > i) {
      try { return clean(JSON.parse(s.slice(i, j + 1)), n); } catch (e) { /* 继续尝试其它格式 */ }
    }
    const out = [];
    let q = null;
    s.split(/\n+/).forEach(line => {
      line = line.trim().replace(/^[-*\d.、)\s]+/, '');
      const mq = line.match(/^(?:Q|问|问题)\s*[:：]\s*(.+)/i), ma = line.match(/^(?:A|答|答案)\s*[:：]\s*(.+)/i);
      if (mq) q = mq[1];
      else if (ma && q) { out.push({ q, a: ma[1] }); q = null; }
      else if (line.includes('|')) { const [a, b] = line.split('|'); out.push({ q: a, a: b }); }
    });
    return clean(out, n);
  };

  // 不用 AI 的兜底：按「术语：解释」「X 是 Y」「word 释义」拆
  AI.offlineSplit = function (text, n) {
    const out = [];
    String(text || '').split(/\n+|。|；|;/).forEach(raw => {
      const line = raw.trim().replace(/^[-*\d.、)\s]+/, '');
      if (line.length < 3) return;
      let m = line.match(/^(.{1,40}?)\s*(?:[:：=|]|——|--|->|→)\s*(.{1,200})$/);
      if (m) { out.push({ q: m[1].trim() + (/[\u4e00-\u9fa5]/.test(m[1]) ? ' 是什么？' : ''), a: m[2].trim() }); return; }
      m = line.match(/^([a-zA-Z][a-zA-Z\- ]{0,30}?)\s+((?:[a-z]{1,5}\.\s*)?[\u4e00-\u9fa5].{0,120})$/);
      if (m) { out.push({ q: m[1].trim(), a: m[2].trim() }); return; }
      m = line.match(/^(.{2,30}?)(?:是指|指的是|是)(.{2,200})$/);
      if (m) { out.push({ q: m[1].trim() + ' 是什么？', a: m[2].trim() }); }
    });
    return clean(out, n);
  };

  AI.genCards = async function (o) {
    const n = o.n || 8;
    const sys = '你是一位耐心的学习教练，擅长把学习笔记整理成适合间隔重复的问答式知识卡。\n' +
      '规则：\n1. 只输出一个 JSON 数组，不要任何解释或 Markdown，例如 [{"q":"问题","a":"答案"}]。\n' +
      '2. 每张卡只考一个知识点；问题要具体、能明确作答，避免「请简述」这类开放题。\n' +
      '3. 答案简短（不超过 60 字），可以加一个帮助记忆的小提示。\n' +
      '4. 使用与笔记相同的语言；外语单词卡用「单词 → 中文释义」的形式。\n' +
      '5. 笔记里没有的内容不要编造；如果笔记很短，可以围绕其中的概念出题，但要保证正确。';
    const user = '学科：' + (o.subject || '未分类') + '\n需要 ' + n + ' 张卡。\n\n学习笔记：\n' + String(o.text || '').slice(0, 6000);
    const reply = await AI.chat([{ role: 'system', content: sys }, { role: 'user', content: user }]);
    const cards = AI.parseCards(reply, n);
    if (!cards.length) throw new Error('AI 的回复里没有识别到卡片，换个说法再试一次');
    return cards;
  };

  G.AI = AI;
})(window.G);
