'use strict';
(function (G) {
  const D = {};

  D.SKINS = ['#f0c8a0', '#e0b890', '#c99a70', '#a07450'];
  D.HAIRS = ['#201810', '#3a2a20', '#5a4030', '#7a5a30', '#b07040', '#c8c0b0', '#d86080', '#4060a0'];
  D.CLOTHS = ['#3a6a4a', '#4a5a7a', '#7a4a3a', '#5a5a3a', '#3a5a6a', '#6a4a6a', '#a03838', '#d8d8d0', '#c88a30', '#2a2a2a', '#e090b0', '#60a0c0'];
  D.HAIR_STYLES = ['短发', '长发', '马尾', '丸子头', '刺猬头', '寸头'];
  D.ACCS = ['无', '眼镜', '发带', '帽子', '小花发卡', '胡子'];

  // role: gunner 用子弹射击 / hunter 弓箭不耗弹 / medic 治疗 / brawler 近战连击 / tank 嘲讽 / engineer 战后修墙 / support 给知识技能充能
  D.HEROES = [
    { id: 'ajie', name: '阿杰', title: '退伍军人', role: 'gunner', hp: 44, atk: 8, def: 2, spd: 10, crit: 0.1, rank: 0,
      perk: { key: 'bossDmg', val: 0.2 }, perkName: '枪法精准', perkDesc: '全队对 BOSS 伤害 +20%',
      quote: '「给我一把枪，我能守住这道门。」',
      look: { skin: '#e0b890', hair: '#201810', hs: 5, cloth: '#4a5a2a', pants: '#3a3a2a', acc: 3, accColor: '#3a4a2a', wpn: 'rifle' } },
    { id: 'xiaoman', name: '小满', title: '医学生', role: 'medic', hp: 32, atk: 5, def: 1, spd: 11, crit: 0.05, rank: 0,
      perk: { key: 'partyHeal', val: 0.15 }, perkName: '战地医疗', perkDesc: '战斗胜利后全队回复 15% 生命',
      quote: '「我还没执照，但缝伤口我熟。」',
      look: { skin: '#f0c8a0', hair: '#3a2a20', hs: 1, cloth: '#d8d8d0', pants: '#4a5a7a', acc: 1, wpn: 'med' } },
    { id: 'laochen', name: '老陈', title: '猎户', role: 'hunter', hp: 38, atk: 7, def: 1, spd: 9, crit: 0.3, rank: 0,
      perk: { key: 'searchFood', val: 0.3 }, perkName: '野外生存', perkDesc: '搜刮获得食物 +30%',
      quote: '「什么能吃，我一眼就知道。」',
      look: { skin: '#c99a70', hair: '#c8c0b0', hs: 0, cloth: '#5a4a2a', pants: '#3a3020', acc: 5, wpn: 'bow' } },
    { id: 'lili', name: '莉莉', title: '拳击手', role: 'brawler', hp: 40, atk: 7, def: 1, spd: 14, crit: 0.12, rank: 0,
      perk: { key: 'combo', val: 0.15 }, perkName: '近身格斗', perkDesc: '全队近战连击率 +15%',
      quote: '「靠近了，我保证它们站不起来。」',
      look: { skin: '#e0b890', hair: '#d86080', hs: 2, cloth: '#a03838', pants: '#2a2a2a', acc: 2, accColor: '#f0f0f0', wpn: 'fist' } },
    { id: 'dazhuang', name: '大壮', title: '搬运工', role: 'tank', hp: 70, atk: 6, def: 3, spd: 6, crit: 0.05, rank: 0,
      perk: { key: 'fortify', val: 25 }, perkName: '天生神力', perkDesc: '围墙生命上限 +25',
      quote: '「给我一小时，我能垒三堵墙。」',
      look: { skin: '#c99a70', hair: '#201810', hs: 5, cloth: '#c88a30', pants: '#4a4a5a', acc: 0, wpn: 'fist' } },
    { id: 'laozhou', name: '老周', title: '厨师', role: 'brawler', hp: 46, atk: 6, def: 2, spd: 8, crit: 0.08, rank: 0,
      perk: { key: 'ration', val: 2 }, perkName: '精打细算', perkDesc: '每钟口粮消耗 -2（最少 1）',
      quote: '「一罐头分成三顿，我学了三十年。」',
      look: { skin: '#e0b890', hair: '#c8c0b0', hs: 5, cloth: '#d8d8d0', pants: '#3a3a3a', acc: 5, wpn: 'pan' } },
    { id: 'aming', name: '阿明', title: '修车工', role: 'engineer', hp: 42, atk: 6, def: 2, spd: 8, crit: 0.08, rank: 1,
      perk: { key: 'scrapBonus', val: 0.3 }, perkName: '机械维修', perkDesc: '获得材料 +30%；击退尸潮后修补围墙',
      quote: '「废铁在我手里也能变成防线。」',
      look: { skin: '#e0b890', hair: '#5a4030', hs: 4, cloth: '#3a5a6a', pants: '#2a3a4a', acc: 0, wpn: 'wrench' } },
    { id: 'xiaowen', name: '晓雯', title: '前警察', role: 'gunner', hp: 40, atk: 7, def: 2, spd: 11, crit: 0.12, rank: 2,
      perk: { key: 'ammoSave', val: 0.25 }, perkName: '射击训练', perkDesc: '全队射击 25% 不消耗子弹',
      quote: '「我以前配枪，现在也一样。」',
      look: { skin: '#f0c8a0', hair: '#201810', hs: 3, cloth: '#2a3a5a', pants: '#1a2a3a', acc: 3, accColor: '#1a2a4a', wpn: 'pistol' } },
    { id: 'tiezhu', name: '铁柱', title: '保安', role: 'tank', hp: 64, atk: 5, def: 4, spd: 7, crit: 0.05, rank: 3,
      perk: { key: 'capacity', val: 1 }, perkName: '守护本能', perkDesc: '小队容量 +1',
      quote: '「我守过夜班，知道怎么熬到天亮。」',
      look: { skin: '#c99a70', hair: '#3a2a20', hs: 0, cloth: '#2a2a2a', pants: '#2a2a2a', acc: 3, accColor: '#2a2a3a', wpn: 'bat' } },
    { id: 'xiaoya', name: '小雅', title: '研究生', role: 'support', hp: 30, atk: 4, def: 1, spd: 12, crit: 0.08, rank: 4,
      perk: { key: 'spBonus', val: 4 }, perkName: '快速学习', perkDesc: '每次专注 SP +4，知识技能充能更快',
      quote: '「给我时间，什么都能学明白。」',
      look: { skin: '#f0c8a0', hair: '#201810', hs: 1, cloth: '#6a4a6a', pants: '#3a3a5a', acc: 1, wpn: 'book' } },
    { id: 'linls', name: '林老师', title: '中学老师', role: 'support', hp: 34, atk: 5, def: 1, spd: 10, crit: 0.08, rank: 5,
      perk: { key: 'skillPower', val: 0.3 }, perkName: '因材施教', perkDesc: '知识技能威力 +30%',
      quote: '「题不会不要紧，会了就是你的。」',
      look: { skin: '#e0b890', hair: '#5a4030', hs: 3, cloth: '#3a6a4a', pants: '#3a3a3a', acc: 1, wpn: 'book' } },
    { id: 'axiu', name: '阿秀', title: '外卖骑手', role: 'brawler', hp: 38, atk: 6, def: 1, spd: 15, crit: 0.15, rank: 6,
      perk: { key: 'mapPlus', val: 1 }, perkName: '熟门熟路', perkDesc: '远征多出现 1 个目的地',
      quote: '「这片的路，闭着眼我都能骑。」',
      look: { skin: '#e0b890', hair: '#201810', hs: 0, cloth: '#e0b020', pants: '#3a3a4a', acc: 3, accColor: '#e0b020', wpn: 'knife' } },
    { id: 'ayao', name: '阿瑶', title: '消防员', role: 'tank', hp: 72, atk: 6, def: 3, spd: 7, crit: 0.06, rank: 7,
      perk: { key: 'waveDef', val: 0.2 }, perkName: '火场经验', perkDesc: '尸潮中全队受到伤害 -20%',
      quote: '「往火里冲的事，我干过很多次。」',
      look: { skin: '#f0c8a0', hair: '#7a5a30', hs: 2, cloth: '#c05030', pants: '#3a3a3a', acc: 3, accColor: '#e0c040', wpn: 'wrench' } },
  ];

  D.ROLE_NAMES = { gunner: '枪手', hunter: '弓手', medic: '医疗', brawler: '格斗', tank: '坦克', engineer: '工程', support: '辅助', you: '主角' };

  D.ENEMIES = {
    walker: { name: '游荡者', hp: 18, atk: 4, def: 0, spd: 7, cost: 8, from: 0 },
    runner: { name: '奔跑者', hp: 12, atk: 5, def: 0, spd: 14, cost: 9, from: 1 },
    spitter: { name: '吐酸者', hp: 14, atk: 5, def: 0, spd: 9, cost: 11, from: 2, ranged: true },
    bloater: { name: '胖子', hp: 32, atk: 3, def: 0, spd: 5, cost: 12, from: 3, explode: 6 },
    brute: { name: '屠夫', hp: 60, atk: 9, def: 2, spd: 6, cost: 22, from: 4 },
    nurse: { name: '护士', hp: 16, atk: 3, def: 0, spd: 10, cost: 12, from: 1, healer: true },
    riot: { name: '防暴丧尸', hp: 30, atk: 5, def: 4, spd: 6, cost: 16, from: 2 },
    crow: { name: '乌鸦', hp: 9, atk: 4, def: 0, spd: 17, cost: 7, from: 0, fly: true },
    diver: { name: '水鬼', hp: 38, atk: 7, def: 1, spd: 7, cost: 18, from: 3, drain: 0.4 },
    soldier: { name: '败军残兵', hp: 28, atk: 6, def: 3, spd: 8, cost: 15, from: 1 },
    wolf: { name: '野狼', hp: 20, atk: 7, def: 0, spd: 16, cost: 12, from: 1 },
    plant: { name: '藤蔓尸', hp: 26, atk: 5, def: 1, spd: 6, cost: 14, from: 2, healer: true },
    color: { name: '星之彩', hp: 22, atk: 6, def: 0, spd: 11, cost: 16, from: 2, ranged: true, fly: true, drain: 0.35 },
    boss: { name: '变异母体', hp: 380, atk: 13, def: 3, spd: 8, cost: 999, from: 99, boss: { every: 3, aoe: 0.55, summon: ['walker', 'runner'] } },
    doctor: { name: '白衣主任', hp: 360, atk: 12, def: 4, spd: 9, cost: 999, from: 99, boss: { every: 3, aoe: 0.45, selfHeal: 0.05, summon: ['nurse', 'nurse'] } },
    maw: { name: '深海巨口', hp: 420, atk: 14, def: 3, spd: 7, cost: 999, from: 99, boss: { every: 3, aoe: 0.6, summon: ['crow', 'crow', 'diver'] } },
    colonel: { name: '败军司令', hp: 400, atk: 14, def: 5, spd: 8, cost: 999, from: 99, boss: { every: 3, aoe: 0.5, summon: ['soldier', 'soldier'] } },
    root: { name: '祭坛树心', hp: 440, atk: 13, def: 4, spd: 6, cost: 999, from: 99, boss: { every: 3, aoe: 0.55, selfHeal: 0.04, summon: ['plant', 'wolf'] } },
    cthulhu: { name: '不可名状者', hp: 480, atk: 15, def: 4, spd: 7, cost: 999, from: 99, boss: { every: 3, aoe: 0.65, summon: ['color', 'color', 'diver'] } },
  };

  D.RELICS = {
    tomato: { icon: '🍅', name: '番茄发条', rar: 'c', desc: '每次专注额外 +6 SP' },
    notebook: { icon: '📓', name: '学霸笔记本', rar: 'c', desc: '写下学习笔记时额外 +8 SP' },
    highlighter: { icon: '🖍️', name: '荧光笔', rar: 'r', desc: '知识技能威力 +50%' },
    canteen: { icon: '🧴', name: '军用水壶', rar: 'c', desc: '每次休息时全队回复 15% 生命' },
    manual: { icon: '📘', name: '战术手册', rar: 'r', desc: '全队攻击 +2' },
    vest: { icon: '🦺', name: '防弹背心', rar: 'r', desc: '全队防御 +1' },
    silencer: { icon: '🔇', name: '消音器', rar: 'c', desc: '射击 20% 不消耗子弹' },
    belt: { icon: '🎗️', name: '子弹带', rar: 'c', desc: '每完成一钟 +6 子弹' },
    opener: { icon: '🥫', name: '开罐器', rar: 'c', desc: '搜刮获得食物 +50%' },
    toolbox: { icon: '🧰', name: '工具箱', rar: 'c', desc: '获得材料 +50%' },
    coin: { icon: '🪙', name: '幸运硬币', rar: 'r', desc: '系统奖励更容易出现稀有遗物' },
    compass: { icon: '🧭', name: '指南针', rar: 'c', desc: '远征多出现 1 个目的地' },
    radio: { icon: '📻', name: '收音机', rar: 'r', desc: '尸潮来袭时敌人生命 -15%' },
    coffee: { icon: '☕', name: '速溶咖啡', rar: 'c', desc: '专注评价「心流」时额外 +10 SP' },
    syringe: { icon: '💉', name: '急救针', rar: 'c', desc: '战斗胜利后全队回复 10% 生命' },
    alarm: { icon: '⏰', name: '老式闹钟', rar: 'c', desc: '专注全程没按暂停，额外 +8 SP' },
    photo: { icon: '🖼️', name: '旧照片', rar: 'e', desc: '希望上限 +1，并立刻回复 1 点希望' },
    goggles: { icon: '🥽', name: '夜视仪', rar: 'r', desc: '全队暴击率 +10%' },
    guitar: { icon: '🎸', name: '吉他', rar: 'r', desc: '队员获得经验 +50%' },
    battery: { icon: '🔋', name: '备用电池', rar: 'e', desc: '每场战斗开始时知识技能充能 40%' },
    dog: { icon: '🐕', name: '豆包', rar: 'e', desc: '一只跟着你的小土狗，战斗中会冲上去咬丧尸', noPool: true },
  };
  D.RAR_NAMES = { c: '普通', r: '稀有', e: '史诗' };

  D.BUILDINGS = {
    tent: { name: '帐篷', icon: '⛺', desc: lv => '小队容量 +1（当前 +' + lv + '）', cost: [{ scrap: 10, food: 10 }, { scrap: 20, food: 15 }, { scrap: 35, food: 20 }] },
    wall: { name: '围墙', icon: '🧱', desc: lv => '围墙生命上限 +40（尸潮时先挡伤害）', cost: [{ scrap: 15 }, { scrap: 30 }, { scrap: 50 }] },
    garden: { name: '菜园', icon: '🥬', desc: lv => '每完成一钟 +' + 4 * Math.max(1, lv) + ' 食物', cost: [{ scrap: 12 }, { scrap: 24 }, { scrap: 40 }] },
    bench: { name: '工作台', icon: '🔧', desc: lv => '每完成一钟 +' + 4 * Math.max(1, lv) + ' 子弹', cost: [{ scrap: 18 }, { scrap: 30 }, { scrap: 45 }] },
    clinic: { name: '医务室', icon: '🏥', desc: lv => '每完成一钟全队回复 ' + 10 * Math.max(1, lv) + '%', cost: [{ scrap: 15, food: 10 }, { scrap: 30, food: 15 }, { scrap: 45, food: 20 }] },
    tower: { name: '瞭望塔', icon: '🗼', desc: lv => '尸潮敌人生命 -' + 8 * Math.max(1, lv) + '%', cost: [{ scrap: 25 }, { scrap: 40 }, { scrap: 60 }] },
  };

  D.SHOP = [
    { key: 'food', name: '压缩食物包', desc: '食物 +30', price: 10 },
    { key: 'ammo', name: '子弹箱', desc: '子弹 +25', price: 12 },
    { key: 'scrap', name: '建材包', desc: '材料 +20', price: 15 },
    { key: 'medkit', name: '急救箱', desc: '全队回复 50%，重伤者归队', price: 15 },
    { key: 'weapon', name: '武器改良', desc: '全队攻击 +1（可叠加，越来越贵）', price: 30 },
    { key: 'hope', name: '系统祝福', desc: '希望 +1（不超过上限）', price: 60 },
  ];

  // 军衔：累计专注分钟
  D.RANKS = [
    { min: 0, name: '拾荒者', desc: '刚在废墟里醒来。' },
    { min: 50, name: '幸存者', desc: '你活过了第一天。' },
    { min: 150, name: '守夜人', desc: '营地的灯，因你而亮。' },
    { min: 300, name: '侦察兵', desc: '你开始看清这个世界的规则。' },
    { min: 500, name: '战术员', desc: '每一步都有计划。' },
    { min: 800, name: '指挥官', desc: '大家愿意跟着你走。' },
    { min: 1200, name: '避难所之光', desc: '你的专注，成了别人的希望。' },
    { min: 1800, name: '文明火种', desc: '知识在你手里延续。' },
    { min: 2700, name: '新世界建筑师', desc: '废墟之上，你在建造新的东西。' },
    { min: 4000, name: '传奇学者', desc: '末日也挡不住一个认真学习的人。' },
  ];
  D.MEDAL_COLORS = ['#8a6a4a', '#a07a50', '#b08850', '#a0a8b0', '#c0c8d0', '#e0b040', '#f0d060', '#60c0a0', '#a080e0', '#f080b0'];

  D.SUBJ_TITLES = ['入门', '学徒', '熟练', '精通', '专家', '大师', '宗师'];
  // 学科岗位：学科升到 Lv.3 开张，之后每升一级效果 +1 档（最多 5 档）
  D.POST_LV = 3;
  D.SUBJ_POSTS = [
    { icon: '📻', name: '电台', flavor: '你能听懂外面的广播了，系统顺着信号送来补给', give: n => ({ sp: 3 * n }) },
    { icon: '🔧', name: '工坊', flavor: '照着书上的图纸，废铁也能变成材料', give: n => ({ scrap: 3 * n }) },
    { icon: '🌱', name: '温室', flavor: '算清了光照和水量，菜长得更快', give: n => ({ food: 4 * n }) },
    { icon: '🎯', name: '靶场', flavor: '弹道和角度都算明白了，复装子弹不再浪费', give: n => ({ ammo: 4 * n }) },
    { icon: '🩺', name: '诊所', flavor: '读懂了药品说明书，伤员恢复得更快', give: n => ({ heal: 5 * n }) },
    { icon: '🗺️', name: '地图室', flavor: '把城市的路线整理成了地图，搜刮效率更高', give: n => ({ food: 2 * n, scrap: 2 * n }) },
  ];
  D.RES_NAMES = { sp: 'SP', food: '食物', ammo: '子弹', scrap: '材料' };
  // 物资箱
  D.CRATES = {
    c: { icon: '📦', name: '木箱', w: 75 },
    r: { icon: '🧰', name: '军用箱', w: 22 },
    e: { icon: '🎁', name: '系统空投', w: 3 },
  };
  // 学习纪念册：累计小时数
  D.ALBUM_HOURS = [10, 25, 50, 100, 200, 350, 500];
  // 天气夜：只改氛围与少量结算，不打断专注
  D.WEATHER = [
    { id: 'clear', name: '晴夜', icon: '🌙', w: 48, flavor: '星空很干净，信号也好。' },
    { id: 'rain', name: '雨夜', icon: '🌧', w: 22, flavor: '雨声盖住脚步声，也盖住广播。', ambient: 'rain', postMul: 0.5 },
    { id: 'fog', name: '浓雾', icon: '🌫', w: 18, flavor: '雾里什么都看不清，围墙外的影子晃来晃去。', pressure: 0.2 },
    { id: 'hunt', name: '猎夜', icon: '👁', w: 12, flavor: '远处有不成调的哼鸣——尸潮前夜。', pressure: 0.4 },
  ];
  // 今日广播任务（每天一换）
  D.DAILY = [
    { id: 'min50', icon: '⏱', text: '今天专注满 50 分钟', check: s => s.todayMin >= 50 },
    { id: 'subj25', icon: '📚', text: '同一学科学满 25 分钟', check: s => Object.values(s.bySubj).some(v => v >= 25) },
    { id: 'goal2', icon: '🎯', text: '完成 2 次小目标', check: s => s.goals >= 2 },
    { id: 'note2', icon: '✏️', text: '写下 2 条学习笔记', check: s => s.notes >= 2 },
    { id: 'nohit1', icon: '🛡', text: '完成 1 次完美守夜', check: s => s.nohit >= 1 },
    { id: 'card3', icon: '🃏', text: '复习知识卡满 3 次', check: s => s.reviews >= 3 },
  ];
  // 文明火种：从废墟里救回来的知识碎片
  D.SPARK_KINDS = {
    tape: { icon: '📼', name: '记忆磁带' },
    page: { icon: '📄', name: '未损坏残页' },
    chip: { icon: '💠', name: '系统芯片' },
    lamp: { icon: '🔦', name: '应急灯芯' },
  };
  D.SPARK_LABELS = ['求生手册第 3 页', '德语动词表残片', '数学公式便签', '英语单词卡', '抗生素说明书', '城市手绘地图', '电台频率条', '未烧焦的课本页'];
  // 队友委托
  D.COMMISSIONS = [
    { id: 'xm_med', hero: 'xiaoman', icon: '💊', title: '小满的药学课', text: '「抗生素说明书我看不懂英文……你能不能讲清楚？」', need: 'min', n: 25, subjHint: '任意', reward: { bond: 2, sp: 12 } },
    { id: 'aj_map', hero: 'ajie', icon: '🗺️', title: '阿杰要路线图', text: '「市中心那条路，你把方位算明白再告诉我。」', need: 'min', n: 25, reward: { scrap: 8, sp: 10 } },
    { id: 'lz_cook', hero: 'laozhou', icon: '🥫', title: '老周的配给账', text: '「口粮怎么分，得算清楚。你来记一笔。」', need: 'goal', n: 1, reward: { food: 10, sp: 8 } },
    { id: 'll_drill', hero: 'lili', icon: '🥊', title: '莉莉的特训笔记', text: '「动作要领写下来，我好对照着练。」', need: 'note', n: 1, reward: { ammo: 8, sp: 8 } },
    { id: 'dc_hunt', hero: 'laochen', icon: '🏹', title: '老陈认路', text: '「野地里的记号，你帮我整理成卡片。」', need: 'card', n: 2, reward: { food: 6, scrap: 4, sp: 10 } },
    { id: 'dz_build', hero: 'dazhuang', icon: '🧱', title: '大壮要图纸', text: '「围墙怎么加固，照着书上的图画。」', need: 'min', n: 30, reward: { scrap: 12, sp: 10 } },
  ];
  D.SUBJ_COLORS = ['#8fd46f', '#6aa8d8', '#e8b860', '#e06a55', '#c080e0', '#60c0b0', '#f090b0', '#d0d060'];

  D.TALENTS = {
    food: { name: '储备粮', desc: '每局起始食物 +15', max: 3, cost: l => 8 * (l + 1) },
    ammo: { name: '军火库', desc: '每局起始子弹 +15', max: 3, cost: l => 8 * (l + 1) },
    scrap: { name: '拾荒本能', desc: '每局起始材料 +10', max: 3, cost: l => 8 * (l + 1) },
    sp: { name: '系统亲和', desc: '每次专注 SP +3', max: 3, cost: l => 12 * (l + 1) },
    hope: { name: '坚韧意志', desc: '希望上限 +1', max: 2, cost: l => 30 * (l + 1) },
    insight: { name: '慧眼', desc: '系统奖励多 1 个选项', max: 1, cost: () => 40 },
    wall: { name: '预制围墙', desc: '每局开局围墙 Lv.1', max: 1, cost: () => 30 },
  };

  D.FOCUS_LINES = [
    '系统提示：专注值稳定，营地外的丧尸失去了目标。',
    '每一分钟的专注，都在加固你的围墙。',
    '别看手机。丧尸就是被屏幕的光吸引来的。',
    '幸存者们压低了声音——他们知道你在学习。',
    '系统正在记录你的知识，它会变成你的战斗力。',
    '外面很危险，但书桌前很安全。',
    '如果走神了，没关系，把注意力拉回来就好。',
    '你学会的东西，末日也拿不走。',
    '小队在擦枪、修墙、做饭。你只需要做好眼前这一件事。',
    '再坚持一下，奖励就在钟声后面。',
  ];
  D.REST_LINES = [
    '站起来伸个懒腰，看看远处，眼睛也要休息。',
    '喝口水。幸存者也需要补水。',
    '休息不是偷懒，是给下一钟充电。',
    '小队在外面跑腿，你在里面放松。',
  ];

  // 营地日记：沿用原版剧情文字，按已完成的番茄钟数展示
  D.STORY = [
    { title: '序章 · 系统觉醒', text: '你在公寓楼的地板上醒来，后脑勺贴着冰凉的水泥地。广播里只有沙沙的电流声，夹杂着主持人断裂的半句话：「请不要外出……重复，请不要……」\n\n窗外没有车声，没有鸟叫。只有远处隐约的、不像人类的嘶吼。\n\n手机屏幕自己亮了，一行冷白色的字浮出来：\n\n「生存系统已激活。」\n「规则一：每完成一次专注，获得生存点（SP）。」\n「规则二：你学会的东西，会变成你的战斗力。」\n「规则三：休息时，小队会去废墟远征。」\n\n你不知道是谁在做这一切。但你决定，先照做。' },
    { title: '商城开放', text: '系统界面像水印一样浮在视网膜上：食物、子弹、建材，明码标价。\n\n楼下便利店早空了。货架被刮得干干净净，收银机大敞着，里面的钱一分没动——这年头，钱已经没用了。\n\n你撕下一页报纸，背面写着歪歪扭扭的字：「别去市中心。」' },
    { title: '营地成形', text: '营地终于有了营地的样子。\n\n几顶帐篷挤在楼道里，中间空出一块地摆着折叠桌。应急灯忽明忽暗。\n\n有人把半块巧克力递给你，没说话。有人蹲在角落擦拭捡来的砍刀。有人在墙上画地图，用红笔圈出三个大大的叉——那是不能去的地方。\n\n夜里，你听见有人小声打呼噜。在这栋楼里，打呼噜比任何音乐都好听。' },
    { title: '亮着灯的药房', text: '药房还亮着灯——不是电灯，是应急灯在闪。\n\n{队1}翻过一个药盒，眼睛亮了一下：「阿莫西林，还没过期。」\n\n你突然意识到，那些在课本上读过的东西，现在每一样都能救命。' },
    { title: '指挥中心', text: '系统解锁了楼顶的配电室作为指挥中心。\n\n你推开门，配电箱上的红灯闪了两下，整栋楼的应急灯同时亮起。地图上，附近街道、建筑、障碍物的轮廓一点点浮现，尸群密度用深浅不一的红色标出。\n\n{队1}趴在地图前看了很久：「如果你再多学一点，这东西应该能标得更细。」' },
    { title: '地铁口', text: '地铁口涌出零星丧尸，它们被声音吸引，正在往这边聚。\n\n远处传来低沉的、不成调的哼鸣声。\n\n{队1}把两块钢板扛上肩：「这次得多垒点。」' },
    { title: '武装起来', text: '你把手里的枪检查了第三遍。枪管有划痕，弹匣磨损严重，但它还能用。弹药箱整齐码在墙角。\n\n系统提示：最终目标已标出——市中心的变异母体。\n\n在那之前，你还要经历更多的夜晚。' },
    { title: '黎明之前', text: '通往市中心的路上全是废墟。\n\n汽车叠在一起，路边散落着行李箱和照片。{队2}小声问：「我们真的要上去吗？」没人回答。\n\n你回头看了一眼——远处的营地还亮着灯，探照灯在晨雾里扫出一道白光。\n\n那是你建起来的东西。' },
  ];

  D.BUILTIN_CARDS = [
    // 学习方法 / 常识
    { q: '「艾宾浩斯遗忘曲线」说明了什么？', a: '遗忘先快后慢，及时复习能大幅减少遗忘' },
    { q: '番茄工作法标准一轮是多久？', a: '25 分钟专注 + 5 分钟休息' },
    { q: '主动回忆（retrieval practice）为什么比反复阅读更有效？', a: '逼自己提取记忆，比被动看更能加深印象' },
    { q: '间隔重复（spaced repetition）的核心做法是什么？', a: '快忘的时候再复习，间隔逐渐拉长' },
    // 英语
    { q: '英语 "persevere" 是什么意思？', a: '坚持不懈' },
    { q: '英语 "resilient" 是什么意思？', a: '有韧性的；能快速恢复的' },
    { q: '英语 "scarce" 是什么意思？', a: '稀缺的；不足的' },
    { q: '英语 "shelter" 作名词是什么意思？', a: '避难所；庇护' },
    { q: '英语 "ration" 是什么意思？', a: '配给；定量口粮' },
    { q: '英语 "abandon" 是什么意思？', a: '放弃；遗弃' },
    { q: 'There is / There are 后面跟什么？', a: '存在句：跟着要说的人或物（单数用 is，复数用 are）' },
    { q: '现在完成时的基本结构？', a: 'have/has + 过去分词' },
    // 德语入门
    { q: '德语 "Guten Tag" 是什么意思？', a: '你好 / 日安' },
    { q: '德语定冠词 der / die / das 分别对应什么？', a: '阳性 / 阴性 / 中性' },
    { q: '德语 "Ich lerne Deutsch" 是什么意思？', a: '我在学德语' },
    { q: '德语数字 eins、zwei、drei？', a: '一、二、三' },
    { q: '德语 "Danke" 和 "Bitte"？', a: '谢谢；不客气 / 请' },
    { q: '德语动词 sein 的 ich / du / er 形式？', a: 'bin / bist / ist（是）' },
    // 数学
    { q: '勾股定理：直角三角形三边 a、b、c 的关系？', a: 'a² + b² = c²（c 为斜边）' },
    { q: '一次函数 y = kx + b 中，k 表示什么？', a: '斜率（倾斜程度）' },
    { q: '圆的面积公式？', a: 'πr²' },
    { q: '等差数列通项公式？', a: 'aₙ = a₁ + (n − 1)d' },
    { q: '概率：独立事件 A、B 同时发生？', a: 'P(A)×P(B)' },
    // 科学 / 人文
    { q: '光在真空中的速度约为多少？', a: '约 30 万公里/秒' },
    { q: '水在标准大气压下的沸点？', a: '100 °C' },
    { q: '地球上最大的器官是哪个人体器官？', a: '皮肤' },
    { q: 'DNA 的双螺旋结构由谁提出？', a: '沃森和克里克（1953）' },
    { q: '「温故而知新」出自哪部书？', a: '《论语》' },
    { q: '人体最主要的供能物质是什么？', a: '糖类（葡萄糖）' },
    { q: '光合作用的主要产物是什么？', a: '葡萄糖（有机物）和氧气' },
    { q: '中国四大发明不包括下列哪类？纸、印刷、火药、还有？', a: '指南针' },
    // 末日求生小知识（贴题材，也能当趣味卡）
    { q: '净水时，把水烧开至少建议多久？', a: '沸腾后继续 1 分钟左右（高原更久）' },
    { q: '止血时优先按压哪里？', a: '伤口本身（直接加压），四肢大出血可配合止血带' },
    { q: '营地夜间为什么要留人守夜？', a: '及时发现危险、照看火源、轮换休息' },
  ];

  G.D = D;
})(window.G);
