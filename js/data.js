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
    walker: { name: '游荡者', hp: 48, atk: 5, def: 1, spd: 7, cost: 8, from: 0 },
    runner: { name: '奔跑者', hp: 36, atk: 6, def: 0, spd: 14, cost: 9, from: 1 },
    spitter: { name: '吐酸者', hp: 38, atk: 6, def: 0, spd: 9, cost: 11, from: 2, ranged: true },
    bloater: { name: '胖子', hp: 72, atk: 4, def: 2, spd: 5, cost: 12, from: 3, explode: 10 },
    brute: { name: '屠夫', hp: 115, atk: 11, def: 3, spd: 6, cost: 22, from: 4 },
    nurse: { name: '护士', hp: 42, atk: 4, def: 0, spd: 10, cost: 12, from: 1, healer: true },
    riot: { name: '防暴丧尸', hp: 68, atk: 6, def: 6, spd: 6, cost: 16, from: 2 },
    crow: { name: '乌鸦', hp: 28, atk: 5, def: 0, spd: 17, cost: 7, from: 0, fly: true },
    diver: { name: '水鬼', hp: 74, atk: 8, def: 2, spd: 7, cost: 18, from: 3, drain: 0.45 },
    soldier: { name: '败军残兵', hp: 60, atk: 7, def: 3, spd: 8, cost: 15, from: 1 },
    wolf: { name: '野狼', hp: 44, atk: 8, def: 0, spd: 16, cost: 12, from: 1 },
    plant: { name: '藤蔓尸', hp: 56, atk: 6, def: 2, spd: 6, cost: 14, from: 2, healer: true },
    color: { name: '星之彩', hp: 52, atk: 7, def: 0, spd: 11, cost: 16, from: 2, ranged: true, fly: true, drain: 0.4 },
    boss: { name: '变异母体', hp: 460, atk: 15, def: 3, spd: 8, cost: 999, from: 99, boss: { every: 3, aoe: 0.55, summon: ['walker', 'runner'] } },
    doctor: { name: '白衣主任', hp: 440, atk: 14, def: 4, spd: 9, cost: 999, from: 99, boss: { every: 3, aoe: 0.45, selfHeal: 0.05, summon: ['nurse', 'nurse'] } },
    maw: { name: '深海巨口', hp: 520, atk: 16, def: 3, spd: 7, cost: 999, from: 99, boss: { every: 3, aoe: 0.6, summon: ['crow', 'crow', 'diver'] } },
    colonel: { name: '败军司令', hp: 500, atk: 16, def: 5, spd: 8, cost: 999, from: 99, boss: { every: 3, aoe: 0.5, summon: ['soldier', 'soldier'] } },
    root: { name: '祭坛树心', hp: 540, atk: 15, def: 4, spd: 6, cost: 999, from: 99, boss: { every: 3, aoe: 0.55, selfHeal: 0.04, summon: ['plant', 'wolf'] } },
    cthulhu: { name: '不可名状者', hp: 600, atk: 17, def: 4, spd: 7, cost: 999, from: 99, boss: { every: 3, aoe: 0.65, summon: ['color', 'color', 'diver'] } },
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

  // 家务、当晚活、科技、建造。kind 与 id 写在同一行，方便 tools/check_catalog.py 核对。
  // 数值与原先分表时相同。fx 由 run.js 按条目执行，不再按 id 写分支。
  D.CATALOG = [
    { kind: 'chore', id: 'scrap', icon: '🔩', name: '收集素材', hot: 'crates', desc: '翻箱子、拆木板。这一钟结束时材料 +2。', give: { scrap: 2 } },
    { kind: 'chore', id: 'water', icon: '💧', name: '雨水过滤', hot: 'bucket', desc: '在水房接雨、滤一桶。结束时水 +2；有过滤装置再多 +1。夜里没水会多吃一份食物。', give: { water: 2 } },
    { kind: 'chore', id: 'weapon', icon: '🗡', name: '制作武器', hot: 'tools', desc: '把材料改成能打的子弹。结束时消耗 1 材料，弹药 +3。', cost: { scrap: 1 }, give: { ammo: 3 } },
    { kind: 'chore', id: 'study', icon: '📚', name: '攀科技', hot: 'desk', desc: '趴在书桌研读图纸。结束时庇护所学习进度 +8 分钟。', studyMin: 8 },
    { kind: 'chore', id: 'wall', icon: '🧱', name: '维修围墙', hot: 'wall', desc: '钉板、堆沙袋。结束时围墙 +6。', wall: 6 },
    { kind: 'chore', id: 'cook', icon: '🍲', name: '做简略食物', hot: 'stove', desc: '炉边凑合煮一锅。结束时食物 +2。', give: { food: 2 } },
    { kind: 'chore', id: 'garden', icon: '🌱', name: '打理菜园', hot: 'garden', desc: '浇水拔草，顺手摘一点。结束时食物 +1。', give: { food: 1 } },
    { kind: 'chore', id: 'clinic', icon: '🩹', name: '包扎护理', hot: 'clinic', desc: '换药、包扎。结束时全队回复 8%。', heal: 0.08 },

    { kind: 'job', id: 'bags', icon: '🛡', name: '徒手堆沙袋', hot: 'wall', desc: '不花材料。墙补一点，人歇一口气。', cost: {}, fx: [{ wall: [0.08, 4] }, { heal: 0.05 }], text: o => '大家用空手把沙袋垒高了一截。\n\n围墙 +' + o.wall + '。全队回复 5%。\n\n没有新物资。活下去有时就是把洞堵上。' },
    { kind: 'job', id: 'patch', icon: '🧱', name: '钉补围墙', hot: 'wall', desc: '把缺口钉上。尸潮前最值的一件事。', need: 'wall', broke: '材料不够', cost: () => ({ scrap: (G.Run && G.Run.hasTech('tools')) ? 4 : 5 }), fx: [{ wall: [0.22, 8] }], text: o => '锤子声在屋里响了很久。\n\n围墙 +' + o.wall + '。' },
    { kind: 'job', id: 'boards', icon: '🪟', name: '再钉一层窗板', hot: 'win', desc: '漏风的缝堵上，顺手劈一点柴。', tech: 'boards', broke: '材料不够', cost: { scrap: 2 }, fx: [{ give: { fuel: 1 } }, { wall: [0.06, 4] }], text: o => '窗缝不再灌风。剩下的板边劈成了柴。\n\n围墙 +' + o.wall + '。燃料 +1。' },
    { kind: 'job', id: 'door', icon: '🚪', name: '闩死铁门', hot: 'door', desc: '门后的墙会稳很多。', tech: 'door', need: 'wall', broke: '材料不够', cost: { scrap: 3 }, fx: [{ wall: [0.28, 12] }], text: o => '门闩扣死，撞门声闷了一些。\n\n围墙 +' + o.wall + '。' },
    { kind: 'job', id: 'hearth', icon: '🍲', name: '壁炉炖汤', hot: 'stove', desc: '一顿热的，比干啃罐头顶用。', tech: 'hearth', broke: '食物或燃料不够', cost: { food: 1, fuel: 1 }, fx: [{ give: { food: 5 } }], text: () => '炉上咕嘟了一锅。比冷罐头好咽。\n\n扣掉柴和一份食材后，食物净 +4。' },
    { kind: 'job', id: 'cabinet', icon: '🗄', name: '柜里分装', hot: 'upcabinet', desc: '把散粮封起来，少烂掉一点。', tech: 'cabinet', broke: '没有能分装的食物', cost: { food: 1 }, fx: [{ give: { food: 3 } }], text: () => '散粮分进罐子。少浪费一点，就多活一夜。\n\n食物净 +2。' },
    { kind: 'job', id: 'bunk', icon: '🛏', name: '上楼轮休', hot: 'bunk', desc: '床架比水泥地强。全队回一截血。', tech: 'bunk', cost: {}, fx: [{ heal: 0.12 }], text: () => '轮流上了二楼。毯子还是潮的，但人躺平了。\n\n全队回复 12%。' },
    { kind: 'job', id: 'tools', icon: '🔧', name: '工作台压弹', hot: 'tools', desc: '钉子和弹壳一起收拾。墙也补一点。', tech: 'tools', broke: '材料不够', cost: { scrap: 2 }, fx: [{ give: { ammo: 5 } }, { wall: [0.08, 4] }], text: o => '工作台上慢慢压出几发，钉子也没浪费。\n\n弹药 +5。围墙 +' + o.wall + '。' },
    { kind: 'job', id: 'shelf', icon: '📚', name: '把笔记订成册', hot: 'shelf', desc: '学过的东西，收到阁楼才算数。', tech: 'shelf', cost: {}, fx: [{ give: { sp: 10 } }], text: () => '笔记订成一册，搁上阁楼。下次学的时候用得上。\n\nSP +10。' },
    { kind: 'job', id: 'watch', icon: '👁', name: '阁楼放哨', hot: 'watch', desc: '看清外面，人会稳一点，尸群也会退开。', tech: 'watch', cost: {}, fx: [{ pressure: -0.4 }, { hopeOrSp: [1, 6] }], text: o => o.hope ? '从阁楼看了一圈。外面的东西退远了一点。\n\n希望 +1。' : '从阁楼看了一圈。心里有数。\n\nSP +6。' },
    { kind: 'job', id: 'garden', icon: '🥬', name: '给菜园浇水', hot: 'garden', desc: '土里能抠出一点吃的。', build: 'garden', cost: {}, fx: [{ giveLv: { key: 'food', n: 2, build: 'garden' } }], text: o => '叶子不多，但能吃。\n\n食物 +' + o.n + '。' },
    { kind: 'job', id: 'bench', icon: '🔩', name: '工作台复装', hot: 'tools', desc: '手工压几发，很慢。', build: 'bench', hideTech: 'tools', broke: '材料不够', cost: { scrap: 2 }, fx: [{ giveLv: { key: 'ammo', n: 2, build: 'bench' } }], text: o => '一发一发压出来的。\n\n弹药 +' + o.n + '。' },
    { kind: 'job', id: 'clinic', icon: '🏥', name: '医务室包扎', hot: 'clinic', desc: '花一瓶药，让伤员撑过下一夜。', build: 'clinic', broke: '没有药品', cost: { meds: 1 }, fx: [{ heal: 0.28 }, { clearInjury: 1 }], text: () => '药不多，先用在最撑不住的人身上。\n\n全队回复 28%，重伤归队。' },

    { kind: 'tech', id: 'boards', icon: '🪟', name: '封窗', hot: 'win', floor: '一楼', min: 30, cost: { scrap: 5 }, desc: '木板钉上破窗。寒夜少烧 1 份燃料。', craft: { name: '木柴', cost: { scrap: 1 }, give: { fuel: 2 }, text: '把拆下的板边劈成柴。' } },
    { kind: 'tech', id: 'cabinet', icon: '🗄', name: '木柜', hot: 'upcabinet', floor: '二楼', min: 70, cost: { scrap: 7 }, desc: '口粮上锁。每钟少吃 1（至少仍吃 1），立刻食物 +4。', onInstall: [{ give: { food: 4 } }], craft: { name: '密封口粮', cost: { food: 1 }, give: { food: 3 }, text: '柜里分装好，少浪费一点。' } },
    { kind: 'tech', id: 'door', icon: '🚪', name: '铁门', hot: 'door', floor: '一楼', min: 120, cost: { scrap: 10 }, desc: '门能从里面闩死。每钟围墙多回一点，门外的东西更难贴上来。', onInstall: [{ wallFlat: 12 }], craft: { name: '门闩', cost: { scrap: 2 }, give: { scrap: 0 }, heal: 0, wall: 8, text: '把闩重新楔紧。' } },
    { kind: 'tech', id: 'bunk', icon: '🛏', name: '床架', hot: 'bunk', floor: '二楼', min: 180, cost: { scrap: 10 }, desc: '二楼换成真正的床。每钟全队额外回复 4%。', craft: { name: '厚毯子', cost: { scrap: 1 }, give: {}, heal: 0.08, text: '学习间隙把毯子补好，人暖和一点。' } },
    { kind: 'tech', id: 'hearth', icon: '🔥', name: '壁炉', hot: 'stove', floor: '一楼', min: 260, cost: { scrap: 12 }, desc: '一楼砌出炉膛。燃料需求再 -1，立刻燃料 +2。', onInstall: [{ give: { fuel: 2 } }], craft: { name: '一锅汤', cost: { food: 1, fuel: 1 }, give: { food: 4 }, text: '炉上炖着，比干啃强。' } },
    { kind: 'tech', id: 'shelf', icon: '📚', name: '书架', hot: 'shelf', floor: '阁楼', min: 340, cost: { scrap: 8 }, desc: '阁楼放得下笔记。每次专注额外 +3 SP。', craft: { name: '手抄笔记', cost: {}, give: { sp: 8 }, text: '边学边抄一页，比只看记得住。' } },
    { kind: 'tech', id: 'tools', icon: '🔧', name: '工具墙', hot: 'tools', floor: '一楼', min: 420, cost: { scrap: 14 }, desc: '锤子钉子挂上墙。每钟 +1 材料，修墙更省。', craft: { name: '复装弹', cost: { scrap: 2 }, give: { ammo: 4 }, text: '工作台上慢慢压了几发。' } },
    { kind: 'tech', id: 'watch', icon: '👁', name: '瞭望窗', hot: 'watch', floor: '阁楼', min: 560, cost: { scrap: 12 }, desc: '阁楼留一条能观察的窗。尸群被挡在更外面。', craft: { name: '夜巡记录', cost: {}, give: { sp: 4 }, hope: 1, text: '从阁楼看了一圈，心里有数一点。' } },

    { kind: 'build', id: 'tent', icon: '⛺', name: '帐篷', hot: 'tent', desc: lv => '小队容量 +1（当前 +' + lv + '）', levels: [{ scrap: 12, food: 12 }, { scrap: 24, food: 18 }, { scrap: 40, food: 24 }] },
    { kind: 'build', id: 'bed', icon: '🛏', name: '通铺', hot: 'bed', desc: lv => '休息质量提升；每钟全队回复 ' + (3 * Math.max(1, lv)) + '%', levels: [{ scrap: 10, food: 6 }, { scrap: 18, food: 10 }, { scrap: 28, food: 14 }] },
    { kind: 'build', id: 'wall', icon: '🧱', name: '围墙', hot: 'wall', desc: lv => '围墙生命上限 +40（尸潮时先挡伤害）', levels: [{ scrap: 18 }, { scrap: 36 }, { scrap: 55 }] },
    { kind: 'build', id: 'stove', icon: '🔥', name: '铁皮炉', hot: 'stove', desc: lv => '每钟燃料需求 -' + Math.max(1, lv) + '；有火时减轻寒冷伤害', levels: [{ scrap: 10, fuel: 2 }, { scrap: 18, fuel: 4 }, { scrap: 28, fuel: 6 }], req: { tent: 1 } },
    { kind: 'build', id: 'garden', icon: '🥬', name: '菜园', hot: 'garden', desc: lv => '每完成一钟 +' + Math.max(1, lv) + ' 食物（靠土吃饭，很少）', levels: [{ scrap: 14, food: 4 }, { scrap: 28, food: 8 }, { scrap: 42, food: 12 }], req: { tent: 1 } },
    { kind: 'build', id: 'filter', icon: '💧', name: '雨水收集', hot: 'filter', desc: lv => '口粮消耗 -' + Math.max(1, lv) + '（至少吃 1）', levels: [{ scrap: 12 }, { scrap: 22 }, { scrap: 34 }], req: { tent: 1 } },
    { kind: 'build', id: 'bench', icon: '🔧', name: '工作台', hot: 'tools', desc: lv => '每完成一钟 +' + Math.max(1, lv) + ' 弹药（手工复装，很慢）', levels: [{ scrap: 20 }, { scrap: 34 }, { scrap: 50 }], req: { wall: 1 } },
    { kind: 'build', id: 'clinic', icon: '🏥', name: '医务室', hot: 'clinic', desc: lv => '每完成一钟全队回复 ' + 6 * Math.max(1, lv) + '%（有药才稳）', levels: [{ scrap: 16, food: 8, meds: 1 }, { scrap: 28, food: 12, meds: 2 }, { scrap: 42, food: 16, meds: 3 }], req: { bed: 1 } },
    { kind: 'build', id: 'tower', icon: '🗼', name: '瞭望塔', hot: 'tower', desc: lv => '尸潮敌人生命 -' + 6 * Math.max(1, lv) + '%', levels: [{ scrap: 28 }, { scrap: 44 }, { scrap: 65 }], req: { wall: 2 } },
    { kind: 'build', id: 'radio', icon: '📡', name: '短波电台', hot: 'radio', desc: lv => '早晨坏消息略少；尸潮生命再 -' + (4 * Math.max(1, lv)) + '%', levels: [{ scrap: 22, ammo: 4 }, { scrap: 36, ammo: 6 }, { scrap: 52, ammo: 8 }], req: { bench: 1 } },
  ];

  D.BUILDINGS = {};
  D.SHELTER_TECH = [];
  D.CATALOG.forEach(a => {
    if (a.kind === 'build') D.BUILDINGS[a.id] = { name: a.name, icon: a.icon, desc: a.desc, cost: a.levels, req: a.req, hot: a.hot };
    if (a.kind === 'tech') D.SHELTER_TECH.push({ id: a.id, icon: a.icon, name: a.name, floor: a.floor, min: a.min, cost: a.cost, desc: a.desc, craft: a.craft, onInstall: a.onInstall, hot: a.hot });
  });

  D.SHOP = [
    { key: 'food', name: '压缩食物包', desc: '食物 +8', price: 30 },
    { key: 'fuel', name: '一捆柴火', desc: '燃料 +5', price: 26 },
    { key: 'ammo', name: '弹药箱', desc: '弹药 +6', price: 34 },
    { key: 'scrap', name: '建材包', desc: '材料 +6', price: 34 },
    { key: 'meds', name: '药品箱', desc: '药品 +2', price: 38 },
    { key: 'medkit', name: '急救箱', desc: '消耗 2 药品：全队回复 50%，重伤归队', price: 30 },
    { key: 'weapon', name: '武器改良', desc: '全队攻击 +1（可叠加，越来越贵）', price: 70 },
    { key: 'hope', name: '系统祝福', desc: '希望 +1（不超过上限）', price: 140 },
  ];

  // 探索分区：风险越高，搜刮越好，也越容易打起来
  D.ZONES = [
    { id: 'flat', name: '居民楼', icon: '🏠', risk: 1, riskName: '相对安全', w: 24, fightChance: 0.32, loot: { food: [1, 4], scrap: [1, 2], ammo: [0, 1], meds: [0, 0], fuel: [0, 1] }, places: ['单元楼走廊', '被撬的防盗门', '天台水箱旁'] },
    { id: 'mart', name: '超市废墟', icon: '🛒', risk: 2, riskName: '有风险', w: 20, fightChance: 0.55, loot: { food: [3, 7], scrap: [1, 2], ammo: [0, 2], meds: [0, 1], fuel: [0, 1] }, places: ['生鲜冷柜', '收银台后仓', '停车场入口'] },
    { id: 'site', name: '工地', icon: '🚧', risk: 2, riskName: '有风险', w: 16, fightChance: 0.5, loot: { food: [0, 2], scrap: [3, 7], ammo: [0, 1], meds: [0, 0], fuel: [1, 4] }, places: ['脚手架底下', '材料堆', '工棚'] },
    { id: 'clinic', name: '社区诊所', icon: '🏥', risk: 3, riskName: '危险', w: 14, fightChance: 0.65, loot: { food: [1, 2], scrap: [0, 2], ammo: [0, 1], meds: [1, 2], fuel: [0, 1] }, places: ['药房铁柜', '输液室', '值班室'] },
    { id: 'depot', name: '军需外围', icon: '🪖', risk: 3, riskName: '危险', w: 12, fightChance: 0.72, loot: { food: [1, 2], scrap: [2, 5], ammo: [2, 5], meds: [0, 1], fuel: [1, 2] }, places: ['铁丝网缺口', '弹药箱残壳', '哨所'] },
    { id: 'dark', name: '封锁巷弄', icon: '🌑', risk: 4, riskName: '极度危险', w: 10, fightChance: 0.85, loot: { food: [2, 5], scrap: [2, 5], ammo: [1, 4], meds: [0, 1], fuel: [1, 2] }, places: ['无灯巷口', '封死的地下通道', '涂鸦墙后'] },
    { id: 'schoolyard', name: '学校操场', icon: '🏫', risk: 2, riskName: '有风险', w: 12, fightChance: 0.48, loot: { food: [1, 3], scrap: [1, 4], ammo: [0, 2], meds: [0, 1], fuel: [0, 2] }, places: ['升旗台下', '体育馆侧门', '自行车棚'] },
    { id: 'plant', name: '废弃厂房', icon: '🏭', risk: 3, riskName: '危险', w: 10, fightChance: 0.68, loot: { food: [0, 2], scrap: [4, 8], ammo: [1, 3], meds: [0, 0], fuel: [2, 5] }, places: ['传送带旁', '锅炉房', '装卸月台'] },
  ];

  // 早晨事件：与昨日学习状态挂钩（忽视学习 → 世界变残酷）
  D.MORNING = [
    { id: 'calm', icon: '🌤', title: '难得的安静早晨', text: '夜里没有撞门声。有人把昨晚的笔记翻了翻，说「你学的那些，好像真的有用。」', w: 22, when: s => s.yMin >= 40, apply: r => { r.sp += 6; return '士气回升，SP +6'; } },
    { id: 'notes', icon: '📓', title: '笔记还在桌上', text: '墨迹没干透。队友说：「你昨天撑住了。今天我们跟着撑。」', w: 18, when: s => s.yGoals >= 1, apply: r => { r.ammo += 3; return '有人按你的步骤复装了几发：弹药 +3'; } },
    { id: 'radio_good', icon: '📻', title: '短波里有人念单词', text: '信号里一个陌生声音在背清单。你听着，忽然不那么冷了。', w: 12, when: s => s.yMin >= 25 && s.gap <= 1, apply: r => { r.meds = (r.meds || 0) + 1; return '有人把一盒过期药塞进门缝：药品 +1'; } },
    { id: 'tired', icon: '😮‍💨', title: '大家眼圈发黑', text: '你昨天学得少，夜里轮班的人更累。锅里的粥也稀了。', w: 20, when: s => s.yMin > 0 && s.yMin < 25, apply: r => { r.food = Math.max(0, r.food - 3); return '口粮紧张：食物 -3'; } },
    { id: 'rust', icon: '🧱', title: '围墙又松了', text: '你太久没坐到桌前。门外的东西好像闻得到懈怠。', w: 16, when: s => s.gap >= 2, apply: r => { const lost = Math.round(G.Run.wallMax() * 0.2); r.wallHp = Math.max(0, r.wallHp - lost); return '夜里被撞：围墙 -' + lost; } },
    { id: 'sick', icon: '🤒', title: '有人发起烧来', text: '没有正经医药知识撑场的夜晚，病来得很快。', w: 14, when: s => s.gap >= 1 && s.yMin < 20, apply: (r, s) => {
      const h = r.team.find(x => x.id !== 'you' && !x.injured) || r.team[0];
      if (!h) return '虚惊一场。';
      h.hp = Math.max(1, Math.round(h.hp * 0.7));
      if ((r.meds || 0) > 0) { r.meds--; return G.Run.heroDef(h.id).name + '发烧了，用掉 1 药品压住；生命仍受损。'; }
      return (h.id === 'you' ? '你' : G.Run.heroDef(h.id).name) + '发烧了，没药，硬扛（生命下降）。';
    } },
    { id: 'theft', icon: '🐀', title: '粮袋被咬穿', text: '不是人偷的——是饿坏了的东西从墙缝钻进来。', w: 14, when: s => s.yMin < 15, apply: r => { const n = Math.min(r.food, 5 + (s.gap > 1 ? 3 : 0)); r.food -= n; return '食物 -' + n; } },
    { id: 'grey', icon: '🌫', title: '普通的一天', text: '没有喜讯，也没有噩耗。在战争里，这就算运气。', w: 18, when: () => true, apply: () => '你把水壶灌满，继续活下去。' },
    { id: 'siren', icon: '🚨', title: '远处又拉警报', text: '警笛断断续续。有人说那是诱饵，有人说真有活人在呼救。你们谁也没出门——但精神多耗了一截。', w: 14, when: s => s.gap >= 1, apply: (r, s) => { r.hope = Math.max(0, (r.hope || 0) - (s.gap >= 2 ? 1 : 0)); r.sp = Math.max(0, r.sp - 4); return s.gap >= 2 ? '希望 -1 · SP -4（听了一夜警报）' : 'SP -4（精神紧绷）'; } },
    { id: 'leak', icon: '💧', title: '屋顶又漏了', text: '水滴在笔记本上。你拿盆去接，顺手把湿透的柴拨到一边。', w: 13, when: s => s.yMin < 30, apply: r => { r.fuel = Math.max(0, (r.fuel || 0) - 1); r.water = (r.water || 0) + 1; return '湿柴报废：燃料 -1，接了点雨水：水 +1'; } },
    { id: 'quarrel', icon: '🗣', title: '屋里起了争执', text: '为了罐头怎么分，有人嗓门抬高了。你把昨天算过的配给账摊开——数字比嗓门管用。', w: 12, when: s => s.yMin >= 20 && s.gap <= 1, apply: r => { r.sp += 4; return '用账本压住火气：SP +4'; } },
    { id: 'footprints', icon: '👣', title: '墙外有新脚印', text: '不是你们的尺码。围墙脚下泥里一串新鲜印子，到拐角就断了。', w: 12, when: s => s.gap >= 2, apply: r => { const lost = Math.max(4, Math.round(G.Run.wallMax() * 0.12)); r.wallHp = Math.max(0, r.wallHp - lost); return '夜里有人试探围墙：围墙 -' + lost; } },
    { id: 'share_note', icon: '📎', title: '有人抄了你的笔记', text: '书桌多了一页工整的抄写。「你睡着了，我怕忘。」——署名是队友的字。', w: 10, when: s => s.yMin >= 35 || s.streak >= 2, apply: r => { r.ammo += 2; r.sp += 3; return '按笔记复装了两发：弹药 +2 · SP +3'; } },
  ];

  // 全屏奇遇：隔较久才触发；学得多→好事，荒废几天→坏事（This War of Mine 写实壁纸）
  D.ENCOUNTERS = [
    { id: 'neighbor', tone: 'good', img: 'img/enc/enc-neighbor.jpg', title: '门口有人敲门',
      text: '不是丧尸的撞法。是短促的、还懂礼貌的两下。\n\n邻居把一篮菜塞进来，自己先退了半步：「我家孩子说……你们夜里还在看书。这些，分一点。」',
      w: 24, when: s => s.gap <= 1 && s.yMin >= 40,
      apply: r => { r.food += 8; return '邻居送来的菜：食物 +8'; } },
    { id: 'biscuit', tone: 'good', img: 'img/enc/enc-biscuit.jpg', title: '快过期的饼干',
      text: '废墟货架底层压着一盒饼干，日期模糊，但铝箔还密封。\n\n有人说「别吃」，有人说「过期也比饿强」。你想起昨天背过的保质与储存——至少知道怎么判断它还能不能碰。',
      w: 20, when: s => s.gap <= 1 && (s.yMin >= 25 || s.yGoals >= 1),
      apply: r => { r.food += 5; r.sp += 4; return '饼干入袋：食物 +5 · SP +4'; } },
    { id: 'warmth', tone: 'good', img: 'img/enc/enc-neighbor.jpg', title: '有人把火拨旺了',
      text: '你趴桌睡着前，有人把毯子盖到你肩上。早晨锅里多了一勺粥。\n\n「你学，我们守。」——就这一句。',
      w: 14, when: s => s.streak >= 3 || s.yMin >= 60,
      apply: r => { G.Run.healAll(0.12); r.sp += 5; return '士气回升：全队回复 12% · SP +5'; } },
    { id: 'sick', tone: 'bad', img: 'img/enc/enc-sick.jpg', title: '有人烧得起不来',
      text: '床板吱呀一声。那个人脸色发白，额头烫得吓人。\n\n战争里生病，往往不是因为病毒——是因为太久没人把该做的事做完：轮班、清洁、读懂药瓶上的字。',
      w: 22, when: s => s.gap >= 2,
      apply: r => {
        const h = r.team.find(x => x.id !== 'you' && !x.injured) || r.team[0];
        if (!h) return '虚惊一场。';
        h.hp = Math.max(1, Math.round(h.hp * 0.55));
        if ((r.meds || 0) > 0) { r.meds--; return (h.id === 'you' ? '你' : G.Run.heroDef(h.id).name) + '高烧，耗 1 药品压住，生命仍大减。'; }
        return (h.id === 'you' ? '你' : G.Run.heroDef(h.id).name) + '高烧，没药，硬扛。';
      } },
    { id: 'mold', tone: 'bad', img: 'img/enc/enc-mold.jpg', title: '菜发霉了',
      text: '木箱里那点青菜已经长出灰绿的毛。气味先到，画面后到。\n\n你本来可以更早处理它们——如果那天不是把时间耗在别的地方。',
      w: 18, when: s => s.gap >= 2 || s.yMin < 10,
      apply: r => { const lost = Math.min(r.food, 6 + Math.min(6, G.Meta.studyPulse().gap)); r.food -= lost; return '霉掉的口粮：食物 -' + lost; } },
    { id: 'rats', tone: 'bad', img: 'img/enc/enc-rats.jpg', title: '老鼠先到了',
      text: '夜里有细碎的声音。天亮时，粮袋破了，地面全是爪印。\n\n老鼠不怕空屋子——它们怕的是有人一直守着、一直收拾、一直在。',
      w: 18, when: s => s.gap >= 2,
      apply: r => { const lost = Math.min(r.food, 8); r.food -= lost; return '被啃的储备：食物 -' + lost; } },
    { id: 'empty', tone: 'bad', img: 'img/enc/enc-empty.jpg', title: '空了一张床',
      text: '毯子还在，人却不在了。门半敞着，雾往里灌。\n\n地上有拖痕。有人没能等到你把该学的学完、把该守的守住。',
      w: 12, when: (s, r) => s.gap >= 3 && r.team.filter(h => h.id !== 'you' && !h.injured).length >= 1 && !r.abducted,
      apply: r => {
        const mate = G.U.pick(r.team.filter(h => h.id !== 'you' && !h.injured));
        const d = G.Run.heroDef(mate.id);
        r.abducted = { id: mate.id, uid: mate.uid, lv: mate.lv, xp: mate.xp, name: d.name };
        r.team = r.team.filter(h => h.uid !== mate.uid);
        r.hope = Math.max(0, r.hope - 1);
        return d.name + ' 失踪了。希望 -1。远征可追踪踪迹。';
      } },

    // —— 扩写：更多全屏奇遇（学得多偏好运，荒废偏厄运）——
    { id: 'cans', tone: 'good', img: 'img/enc/enc-cans.jpg', title: '凹陷的罐头',
      text: '废墟货架最底层压着几罐瘪了的肉酱。标签褪色，口子还封着。\n\n有人教过你：鼓罐别碰，瘪罐若密封仍可赌一把。',
      w: 18, when: s => s.gap <= 1 && s.yMin >= 20,
      apply: r => { r.food += 6; return '罐头入囤：食物 +6'; } },
    { id: 'radio', tone: 'good', img: 'img/enc/enc-radio.jpg', title: '收音机里有人说话',
      text: '静电里忽然挤进一句人话——不是警报，是邻区临时广播：安全走廊、换药点、还有「别放弃」。\n\n你把频率记在本子上，像记下一条定理。',
      w: 16, when: s => s.gap <= 1 && (s.yMin >= 30 || s.streak >= 2),
      apply: r => { r.hope = Math.min(G.Run.hopeMax(), (r.hope || 0) + 1); r.sp += 6; return '希望 +1 · SP +6'; } },
    { id: 'bag', tone: 'good', img: 'img/enc/enc-bag.jpg', title: '走廊里的空背包',
      text: '不知是谁扔下的。拉链半开，里面还有绷带卷和几发还能用的子弹。\n\n你蹲下来时先听了半分钟——门外没有拖行声。',
      w: 16, when: s => s.gap <= 1 && s.yMin >= 25,
      apply: r => { r.meds = (r.meds || 0) + 1; r.ammo += 12; return '绷带与子弹：药品 +1 · 弹药 +12'; } },
    { id: 'medkit', tone: 'good', img: 'img/enc/enc-medkit.jpg', title: '过期药箱',
      text: '铁皮药箱锈住了。撬开后碘酒还剩半瓶，纱布发黄但干燥。\n\n你对照说明书上的日期——过期不等于全废，至少比空手强。',
      w: 15, when: s => s.gap <= 1 && (s.yMin >= 35 || s.yGoals >= 1),
      apply: r => { r.meds = (r.meds || 0) + 2; G.Run.healAll(0.08); return '药品 +2 · 全队轻伤回了点血'; } },
    { id: 'sprout', tone: 'good', img: 'img/enc/enc-sprout.jpg', title: '窗台上的芽',
      text: '谁种的已经记不清了。裂缝花盆里竟冒出两点绿。\n\n战争里看见活物往上长，比看见弹药箱更让人想活下去。',
      w: 12, when: s => s.streak >= 2 || s.yMin >= 45,
      apply: r => { r.hope = Math.min(G.Run.hopeMax(), (r.hope || 0) + 1); r.sp += 4; return '希望 +1 · SP +4'; } },
    { id: 'rain', tone: 'good', img: 'img/enc/enc-rain.jpg', title: '干净的雨水',
      text: '暴雨砸在破檐上。桶和盆摆了一夜，早晨水面清得能照见脸。\n\n你煮开一壶，把剩下的封好——这比城里那些浑水可信。',
      w: 14, when: s => s.gap <= 1,
      apply: r => { r.food += 3; G.Run.healAll(0.06); return '净水与稀粥：食物 +3 · 全队回复 6%'; } },
    { id: 'books', tone: 'good', img: 'img/enc/enc-books.jpg', title: '一摞还能翻的书',
      text: '塌楼夹层里压着旧课本和笔记。纸潮了，字还在。\n\n有人笑：「这时候还看书？」你没笑——你知道知识有时比罐头更能救命。',
      w: 14, when: s => s.gap <= 1 && (s.yMin >= 40 || s.yGoals >= 1),
      apply: r => { r.sp += 10; return '挑灯夜读：SP +10'; } },
    { id: 'cat', tone: 'good', img: 'img/enc/enc-cat.jpg', title: '炉边的瘦猫',
      text: '它自己找进来的，蜷在将灭的炉灰旁。不叫，只看着你们。\n\n有人分了半块饼干渣。夜里多了一点活物的声音——不像丧尸。',
      w: 12, when: s => s.gap <= 1 && s.streak >= 2,
      apply: r => { r.hope = Math.min(G.Run.hopeMax(), (r.hope || 0) + 1); r.sp += 3; return '一点陪伴：希望 +1 · SP +3'; } },
    { id: 'scrap', tone: 'good', img: 'img/enc/enc-scrap.jpg', title: '棚屋塌了正好',
      text: '后院那间烂棚被风掀翻。泥里露出钢管、钉子和还能钉的木板。\n\n你本来嫌它碍事——现在它成了免费建材。',
      w: 15, when: s => s.gap <= 1 && s.yMin >= 15,
      apply: r => { r.scrap += 14; return '可用废料：废料 +14'; } },
    { id: 'gift', tone: 'good', img: 'img/enc/enc-gift.jpg', title: '门口的小包裹',
      text: '晨雾里有小脚印。台阶上搁着一包饼干，纸条被雨洇糊了。\n\n你只看清最后几个字像「谢谢你们夜里还亮着灯」。',
      w: 16, when: s => s.gap <= 1 && (s.yMin >= 50 || s.streak >= 3),
      apply: r => { r.food += 7; r.sp += 5; return '陌生人的饼干：食物 +7 · SP +5'; } },
    { id: 'stew', tone: 'good', img: 'img/enc/enc-stew.jpg', title: '分一锅热汤',
      text: '邻屋的人端来半锅炖菜，说他们多挖到了些根茎。\n\n「你们教孩子识字那晚，我们听见了。」汤不烫，但够暖。',
      w: 14, when: s => s.gap <= 1 && s.yMin >= 35,
      apply: r => { r.food += 5; G.Run.healAll(0.1); return '热汤：食物 +5 · 全队回复 10%'; } },

    { id: 'drip', tone: 'bad', img: 'img/enc/enc-drip.jpg', title: '屋顶在漏',
      text: '一夜雨声。天亮时毯子湿透，桶满得溢出来。\n\n本该上周补的裂缝，被你拖到了「以后」。以后到了。',
      w: 16, when: s => s.gap >= 2 || s.yMin < 12,
      apply: r => {
        const lost = Math.min(r.scrap || 0, 8);
        r.scrap = Math.max(0, (r.scrap || 0) - lost);
        const h = r.team.find(x => !x.injured) || r.team[0];
        if (h) h.hp = Math.max(1, Math.round(h.hp * 0.9));
        return '被褥受潮：废料 -' + lost + ' · 有人着凉掉血';
      } },
    { id: 'frost', tone: 'bad', img: 'img/enc/enc-frost.jpg', title: '窗子结了霜',
      text: '玻璃上全是冰花。屋里哈气成雾，有人怎么裹毯子都停不了抖。\n\n燃料本该盘点过——荒了几天，火就只剩脾气。',
      w: 16, when: s => s.gap >= 2,
      apply: r => {
        const h = r.team.find(x => x.id !== 'you' && !x.injured) || r.team[0];
        if (h) h.hp = Math.max(1, Math.round(h.hp * 0.7));
        r.hope = Math.max(0, (r.hope || 0) - (G.Meta.studyPulse().gap >= 3 ? 1 : 0));
        return (h && h.id === 'you' ? '你' : (h ? G.Run.heroDef(h.id).name : '有人')) + '冻伤了' + (G.Meta.studyPulse().gap >= 3 ? ' · 希望 -1' : '');
      } },
    { id: 'wetammo', tone: 'bad', img: 'img/enc/enc-wetammo.jpg', title: '弹药箱进水',
      text: '管道裂了，水漫过弹药箱底。纸壳湿透，火药结块。\n\n你数得出还能用的——越数越少。',
      w: 15, when: s => s.gap >= 2,
      apply: r => { const lost = Math.min(r.ammo || 0, 18); r.ammo = Math.max(0, (r.ammo || 0) - lost); return '受潮报废：弹药 -' + lost; } },
    { id: 'bullet', tone: 'bad', img: 'img/enc/enc-bullet.jpg', title: '墙上多了一个洞',
      text: '夜里一声脆响。天亮才看见水泥墙上的弹孔，裂纹像蛛网。\n\n不知是流弹还是试探。反正你们被看见了。',
      w: 14, when: s => s.gap >= 2,
      apply: r => {
        r.hope = Math.max(0, (r.hope || 0) - 1);
        const lost = Math.min(r.scrap || 0, 6);
        r.scrap = Math.max(0, (r.scrap || 0) - lost);
        return '惊吓与修补：希望 -1 · 废料 -' + lost;
      } },
    { id: 'door', tone: 'bad', img: 'img/enc/enc-door.jpg', title: '门被撞开过',
      text: '闩断了，门框歪着。泥脚印进到半廊又折返——像有人进来翻过，又嫌穷走了。\n\n还是丢了能丢的。',
      w: 15, when: s => s.gap >= 2,
      apply: r => {
        const f = Math.min(r.food || 0, 5); r.food -= f;
        const a = Math.min(r.ammo || 0, 8); r.ammo -= a;
        return '被翻过：食物 -' + f + ' · 弹药 -' + a;
      } },
    { id: 'foulwater', tone: 'bad', img: 'img/enc/enc-foulwater.jpg', title: '水桶坏了',
      text: '揭开盖子先闻到的是腐味。浮渣、死虫，还有一层说不清的膜。\n\n喝过的人开始捂肚子。你把整桶倒进沟里，手还在抖。',
      w: 14, when: s => s.gap >= 2 || s.yMin < 8,
      apply: r => {
        const h = r.team.find(x => !x.injured) || r.team[0];
        if (h) h.hp = Math.max(1, Math.round(h.hp * 0.75));
        if ((r.meds || 0) > 0) { r.meds--; return '腹泻与脱水：耗 1 药品，生命仍下降'; }
        return '脏水害人：有人生命大减，没药可压';
      } },
    { id: 'quarrel', tone: 'bad', img: 'img/enc/enc-quarrel.jpg', title: '为一口饭吵起来',
      text: '碗太浅，声音却很大。有人摔了勺子，有人把门砸上。\n\n不是恨——是饿和怕叠在一起，把话磨成刀。',
      w: 13, when: s => s.gap >= 2,
      apply: r => {
        r.hope = Math.max(0, (r.hope || 0) - 1);
        r.sp = Math.max(0, (r.sp || 0) - 4);
        return '气氛降到冰点：希望 -1 · SP -4';
      } },
    { id: 'dark', tone: 'bad', img: 'img/enc/enc-dark.jpg', title: '最后一根蜡烛灭了',
      text: '火柴盒空了。屋子只剩窗缝那点光。有人开始轻声哭，又强迫自己停住。\n\n黑暗里，门外任何声响都像有人在算你们还有几条命。',
      w: 13, when: s => s.gap >= 2,
      apply: r => {
        r.hope = Math.max(0, (r.hope || 0) - 1);
        const lost = Math.min(r.scrap || 0, 4);
        r.scrap = Math.max(0, (r.scrap || 0) - lost);
        return '恐惧漫上来：希望 -1 · 废料 -' + lost + '（摸黑弄丢的）';
      } },
    { id: 'fleas', tone: 'bad', img: 'img/enc/enc-fleas.jpg', title: '褥子里有东西',
      text: '痒。抓破皮也不停。翻开褥面，细小的黑点在跳。\n\n太久没晒被、没清扫——空营地最欢迎寄生的客人。',
      w: 14, when: s => s.gap >= 2 || s.yMin < 10,
      apply: r => {
        r.team.forEach(h => { if (!h.injured) h.hp = Math.max(1, Math.round(h.hp * 0.92)); });
        return '虱蚤肆虐：全队轻微掉血，整夜没睡好';
      } },

    { id: 'lesson', tone: 'good', img: 'img/enc/enc-books.jpg', title: '废墟里的小课堂',
      text: '两个孩子蹲在水泥地上，用树枝写拼音。看见你，他们把本子往你手里一塞。\n\n「老师说……你会讲。」你讲了二十分钟。走时他们塞给你半块饼干。',
      w: 13, when: s => s.gap <= 1 && (s.yMin >= 30 || s.yGoals >= 1),
      apply: r => {
        r.food += 3; r.sp += 8;
        const hop = G.U.chance(0.4);
        if (hop) r.hope = Math.min(G.Run.hopeMax(), (r.hope || 0) + 1);
        return '小课堂：食物 +3 · SP +8' + (hop ? ' · 希望 +1' : '');
      } },
    { id: 'battery', tone: 'good', img: 'img/enc/enc-radio.jpg', title: '还能用的电芯',
      text: '报废对讲机里抠出两节电芯。电压不稳，但够电台再吱一声。\n\n你把参数记在便签上——像整理一道计算题。',
      w: 12, when: s => s.gap <= 1 && s.yMin >= 25,
      apply: r => { r.scrap += 4; r.sp += 5; return '电芯与零件：材料 +4 · SP +5'; } },
    { id: 'patrol', tone: 'good', img: 'img/enc/enc-scrap.jpg', title: '联合巡夜',
      text: '邻营派人来约：今晚一起守街口，各出一人。\n\n你把轮班表算清楚，换来半箱钉子和一句「下次喊你们」。',
      w: 11, when: s => s.gap <= 1 && s.streak >= 2,
      apply: r => { r.scrap += 6; r.ammo += 4; return '联防报酬：材料 +6 · 弹药 +4'; } },

    { id: 'siege_probe', tone: 'bad', img: 'img/enc/enc-door.jpg', title: '试探性的撞击',
      text: '不是尸潮，是有节奏的撞门。一下，停，再一下。像在量你们的墙还剩多厚。\n\n天亮时门闩歪了，沙袋少了两袋。',
      w: 16, when: s => s.gap >= 1,
      apply: r => {
        const lost = Math.max(6, Math.round(G.Run.wallMax() * 0.18));
        r.wallHp = Math.max(0, r.wallHp - lost);
        r.ammo = Math.max(0, (r.ammo || 0) - 3);
        return '试探撞击：围墙 -' + lost + ' · 弹药 -3（吓退用的）';
      } },
    { id: 'blacklist', tone: 'bad', img: 'img/enc/enc-quarrel.jpg', title: '交易被拒',
      text: '流浪商人把秤一收：「你们营地名声不好听——有人说你们不学、不守、爱抢。」\n\n无论真假，价已经翻上去了。',
      w: 12, when: s => s.gap >= 2 || s.yMin < 10,
      apply: r => { r.sp = Math.max(0, (r.sp || 0) - 8); return '被抬价与白眼：SP -8'; } },
    { id: 'ash_rain', tone: 'bad', img: 'img/enc/enc-frost.jpg', title: '灰雨落了一夜',
      text: '天空像烧过。落下来的不是雪，是细灰，糊住窗缝，呛得人咳嗽。\n\n滤布不够用。有人把唯一干净的纱布也盖上了桶口。',
      w: 13, when: s => s.gap >= 2,
      apply: r => {
        r.water = Math.max(0, (r.water || 0) - 1);
        r.meds = Math.max(0, (r.meds || 0) - ((r.meds || 0) > 0 && G.U.chance(0.5) ? 1 : 0));
        r.team.forEach(h => { if (!h.injured) h.hp = Math.max(1, Math.round(h.hp * 0.9)); });
        return '灰雨：水 -1 · 全队呛咳掉血';
      } },
    { id: 'false_hope', tone: 'bad', img: 'img/enc/enc-empty.jpg', title: '广播里的假消息',
      text: '短波说东城通了，车队在发口粮。你们空欢喜跑了一趟——只有空街和笑声一样的风。\n\n回来时鞋底磨穿，希望也薄了一层。',
      w: 12, when: s => s.gap >= 1,
      apply: r => {
        r.hope = Math.max(0, (r.hope || 0) - 1);
        r.food = Math.max(0, (r.food || 0) - 2);
        return '空跑一趟：希望 -1 · 食物 -2（路上垫肚子）';
      } },
  ];

  D.MOOD = {
    content: { icon: '🙂', name: '还撑得住', lines: ['「有你在学，我好像也能再撑一晚。」', '「把火再拨旺一点。」'] },
    tired: { icon: '😪', name: '疲惫', lines: ['「眼皮在打架……」', '「让我靠一会儿。」'] },
    hungry: { icon: '🍽️', name: '饥饿', lines: ['「胃在响，比门外还响。」', '「有没有剩的饼干渣？」'] },
    cold: { icon: '🥶', name: '寒冷', lines: ['「手指不听使唤……」', '「再没有柴火，我们就和外面的尸体一样冷了。」'] },
    guilt: { icon: '😔', name: '愧疚', lines: ['「我们不该那样对别人……」', '「夜里总能听见自己的呼吸，太响了。」'] },
    fear: { icon: '😰', name: '恐惧', lines: ['「别关灯。」', '「我听见拖行的声音了。」'] },
    grief: { icon: '💔', name: '痛心', lines: ['「空床还留着他的味道。」', '「我们会把人找回来的，对吧？」'] },
    hurt: { icon: '🩹', name: '重伤', lines: ['「别……别丢下我。」', '「药……如果还有的话。」'] },
    hopeful: { icon: '✨', name: '有盼头', lines: ['「你昨天学的，今天用上了。」', '「我们也许真能活过这周。」'] },
  };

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
    { icon: '📻', name: '电台', flavor: '听懂广播后，偶有人愿意用知识换一点点人情', give: n => ({ sp: 2 * n }) },
    { icon: '🔧', name: '工坊', flavor: '图纸只能省材料，废铁还得自己去捡', give: n => ({ scrap: n >= 3 ? 1 : 0, sp: 1 * n, fuel: n >= 2 ? 1 : 0 }) },
    { icon: '🌱', name: '温室', flavor: '算清光照也喂不饱全队——只能多结几颗', give: n => ({ food: Math.max(1, Math.floor(n / 2)) }) },
    { icon: '🎯', name: '靶场', flavor: '弹道懂了，复装仍慢，且费零件', give: n => ({ ammo: Math.max(1, Math.floor(n / 2)) }) },
    { icon: '🩺', name: '诊所', flavor: '说明书读懂了，药还是得去找', give: n => ({ heal: 3 * n, meds: n >= 4 ? 1 : 0 }) },
    { icon: '🗺️', name: '地图室', flavor: '路线清楚了，出门仍要赌命', give: n => ({ scrap: n >= 3 ? 1 : 0, sp: 1 * n }) },
  ];
  D.RES_NAMES = { sp: 'SP', food: '食物', ammo: '弹药', scrap: '材料', meds: '药品', fuel: '燃料' };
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
    { id: 'clear', name: '晴夜', icon: '🌙', w: 36, flavor: '星空很干净，信号也好。', cold: 0 },
    { id: 'rain', name: '雨夜', icon: '🌧', w: 20, flavor: '雨声盖住脚步声，也盖住广播。', ambient: 'rain', postMul: 0.5, cold: 1 },
    { id: 'fog', name: '浓雾', icon: '🌫', w: 14, flavor: '雾里什么都看不清，围墙外的影子晃来晃去。', pressure: 0.2, cold: 1 },
    { id: 'frost', name: '寒潮', icon: '❄', w: 18, flavor: '哈气成冰。没有燃料的夜晚，比丧尸更先带走人。', cold: 2, postMul: 0.6 },
    { id: 'hunt', name: '猎夜', icon: '👁', w: 12, flavor: '远处有不成调的哼鸣——尸潮前夜。', pressure: 0.4, cold: 1 },
  ];
  // 今日广播任务（每天一换）
  D.DAILY = [
    { id: 'min50', icon: '⏱', title: '电台点名', text: '今天专注满 50 分钟', how: '点书桌开始专注，今天累计学满 50 分钟。', check: s => s.todayMin >= 50, progress: s => Math.min(50, s.todayMin) + '/50 分钟' },
    { id: 'subj25', icon: '📚', title: '单科深挖', text: '同一学科学满 25 分钟', how: '选一个学科，连续或分几钟学满 25 分钟。', check: s => Object.values(s.bySubj).some(v => v >= 25), progress: s => { const m = Math.max(0, ...Object.values(s.bySubj || { 0: 0 })); return Math.min(25, m) + '/25 分钟'; } },
    { id: 'goal2', icon: '🎯', title: '小目标两次', text: '完成 2 次小目标', how: '开钟前写下小目标，结束时勾选「完成」。', check: s => s.goals >= 2, progress: s => Math.min(2, s.goals) + '/2 次' },
    { id: 'note2', icon: '✏️', title: '笔记留痕', text: '写下 2 条学习笔记', how: '专注结算时在笔记框写几句再提交。', check: s => s.notes >= 2, progress: s => Math.min(2, s.notes) + '/2 条' },
    { id: 'nohit1', icon: '🛡', title: '完美守夜', text: '完成 1 次完美守夜', how: '专注全程不走神、不长时间离开，撑完一钟。', check: s => s.nohit >= 1, progress: s => Math.min(1, s.nohit) + '/1 次' },
    { id: 'card3', icon: '🃏', title: '知识卡复习', text: '复习知识卡满 3 次', how: '打开知识卡，把到期的卡片答对 3 次。', check: s => s.reviews >= 3, progress: s => Math.min(3, s.reviews) + '/3 次' },
    { id: 'min80', icon: '📡', title: '长波守听', text: '今天专注满 80 分钟', how: '多坐几钟，累计学满 80 分钟换空投。', check: s => s.todayMin >= 80, progress: s => Math.min(80, s.todayMin) + '/80 分钟' },
    { id: 'goal1note1', icon: '📋', title: '有目标有笔记', text: '完成 1 次小目标并写 1 条笔记', how: '同一天里：完成小目标至少一次，并提交过笔记。', check: s => s.goals >= 1 && s.notes >= 1, progress: s => '目标 ' + Math.min(1, s.goals) + '/1 · 笔记 ' + Math.min(1, s.notes) + '/1' },
  ];
  // 文明火种：从废墟里救回来的知识碎片
  D.SPARK_KINDS = {
    tape: { icon: '📼', name: '记忆磁带' },
    page: { icon: '📄', name: '未损坏残页' },
    chip: { icon: '💠', name: '系统芯片' },
    lamp: { icon: '🔦', name: '应急灯芯' },
  };
  D.SPARK_LABELS = ['求生手册第 3 页', '德语动词表残片', '数学公式便签', '英语单词卡', '抗生素说明书', '城市手绘地图', '电台频率条', '未烧焦的课本页'];
  // 队友委托：need = min/goal/note/card/focus/chore/scavenge/fortify/wave
  D.COMMISSIONS = [
    { id: 'xm_med', hero: 'xiaoman', icon: '💊', title: '小满的药学课', text: '「抗生素说明书我看不懂英文……你能不能讲清楚？」', how: '去书桌专注累计 25 分钟（任意学科）。', need: 'min', n: 25, reward: { bond: 2, sp: 12 } },
    { id: 'aj_map', hero: 'ajie', icon: '🗺️', title: '阿杰要路线图', text: '「市中心那条路，你把方位算明白再告诉我。」', how: '去书桌专注累计 25 分钟。', need: 'min', n: 25, reward: { scrap: 8, sp: 10 } },
    { id: 'lz_cook', hero: 'laozhou', icon: '🥫', title: '老周的配给账', text: '「口粮怎么分，得算清楚。你来记一笔。」', how: '开钟写小目标，结算时勾选「完成」。', need: 'goal', n: 1, reward: { food: 10, sp: 8 } },
    { id: 'll_drill', hero: 'lili', icon: '🥊', title: '莉莉的特训笔记', text: '「动作要领写下来，我好对照着练。」', how: '专注结算时在笔记框写几句再提交。', need: 'note', n: 1, reward: { ammo: 8, sp: 8 } },
    { id: 'dc_hunt', hero: 'laochen', icon: '🏹', title: '老陈认路', text: '「野地里的记号，你帮我整理成卡片。」', how: '做或复习知识卡，累计有效 2 次。', need: 'card', n: 2, reward: { food: 6, scrap: 4, sp: 10 } },
    { id: 'dz_build', hero: 'dazhuang', icon: '🧱', title: '大壮要图纸', text: '「围墙怎么加固，照着书上的图画。」', how: '去书桌专注累计 30 分钟。', need: 'min', n: 30, reward: { scrap: 12, sp: 10 } },
    { id: 'xm_dose', hero: 'xiaoman', icon: '🧪', title: '剂量别算错', text: '「孩子的退烧药……按体重怎么算？你帮我验算一遍。」', how: '开钟写小目标并完成 1 次。', need: 'goal', n: 1, reward: { meds: 1, bond: 1, sp: 10 } },
    { id: 'aj_watch', hero: 'ajie', icon: '🔭', title: '夜巡班表', text: '「三点到五点那段最危险。你把班表排明白。」', how: '专注结算时写一条笔记。', need: 'note', n: 1, reward: { ammo: 6, scrap: 4, sp: 8 } },
    { id: 'lz_fuel', hero: 'laozhou', icon: '🪵', title: '柴火账', text: '「今夜能烧几捆？你按天气算，别拍脑袋。」', how: '去书桌专注累计 20 分钟。', need: 'min', n: 20, reward: { fuel: 3, sp: 8 } },
    { id: 'll_form', hero: 'lili', icon: '🥋', title: '防守站位图', text: '「尸潮来时谁守门、谁补枪，画给我。」', how: '做或复习 1 张知识卡。', need: 'card', n: 1, reward: { ammo: 10, sp: 8 } },
    { id: 'dc_trap', hero: 'laochen', icon: '🪤', title: '陷阱笔记', text: '「我在林子里埋的记号，你整理成能教别人的卡片。」', how: '做或复习知识卡 2 次。', need: 'card', n: 2, reward: { food: 4, scrap: 6, sp: 10 } },
    { id: 'dz_gate', hero: 'dazhuang', icon: '🚪', title: '门闩受力', text: '「这闩能抗几下撞击？你按力学估一下，别吹。」', how: '去书桌专注累计 35 分钟。', need: 'min', n: 35, reward: { scrap: 10, sp: 12 } },
    { id: 'any_water', hero: null, icon: '💧', title: '水房别停', text: '「桶又空了。学习的时候记得派人滤水。」', how: '专注时点左下「水桶/滤水」，安排雨水过滤岗位，撑完一钟。', need: 'chore', chore: 'water', n: 1, reward: { water: 2, sp: 6 } },
    { id: 'any_wall', hero: null, icon: '🧱', title: '墙要有人钉', text: '「沙袋松了。学习时让人去围墙那边。」', how: '专注时点围墙，安排维修岗位，撑完一钟。', need: 'chore', chore: 'wall', n: 1, reward: { scrap: 4, sp: 6 } },
    { id: 'any_cook', hero: null, icon: '🍲', title: '炉边凑合一锅', text: '「别只啃冷的。学习时有人看炉子。」', how: '专注时点炉火/壁炉，安排做简略食物，撑完一钟。', need: 'chore', chore: 'cook', n: 1, reward: { food: 4, sp: 6 } },
    { id: 'any_scrap', hero: null, icon: '🔩', title: '翻箱倒柜', text: '「材料堆还能抠。学习时派人拆箱子。」', how: '专注时点物资箱，安排收集素材，撑完一钟。', need: 'chore', chore: 'scrap', n: 1, reward: { scrap: 5, sp: 6 } },
    { id: 'any_out', hero: null, icon: '🔦', title: '必须出门一趟', text: '「屋里坐不住了——休息时选外出搜刮。」', how: '专注结算后，休息阶段选「外出搜刮」。', need: 'scavenge', n: 1, reward: { food: 4, scrap: 4, sp: 8 } },
    { id: 'any_fort', hero: null, icon: '🛡', title: '今晚只干一件', text: '「墙、汤、弹，今晚必须加固一件。」', how: '休息阶段选「加固阵地」，再在工坊里做完一件。', need: 'fortify', n: 1, reward: { scrap: 3, fuel: 1, sp: 8 } },
    { id: 'any_wave', hero: null, icon: '☠', title: '撑过这一夜', text: '「尸潮要来。别想着跑——打退它。」', how: '下一波尸潮战斗胜利即可。', need: 'wave', n: 1, reward: { ammo: 6, sp: 10 } },
    { id: 'any_two', hero: null, icon: '📚', title: '连坐两钟', text: '「别只学一截就歇。连着完成两钟专注。」', how: '再完成 2 次专注结算（不论长短）。', need: 'focus', n: 2, reward: { sp: 14, scrap: 3 } },
    { id: 'xm_clinic', hero: 'xiaoman', icon: '🩹', title: '换药别手抖', text: '「纱布怎么缠，你边学边让人在药箱练。」', how: '专注时点药箱，安排包扎护理岗位。', need: 'chore', chore: 'clinic', n: 1, reward: { meds: 1, bond: 1, sp: 8 } },
    { id: 'dz_study', hero: 'dazhuang', icon: '📐', title: '图纸要读懂', text: '「别只会抡锤子。你先把结构图画明白。」', how: '专注时点书桌，安排攀科技岗位，完成一钟。', need: 'chore', chore: 'study', n: 1, reward: { scrap: 8, sp: 10 } },
  ];
  D.SUBJ_COLORS = ['#8fd46f', '#6aa8d8', '#e8b860', '#e06a55', '#c080e0', '#60c0b0', '#f090b0', '#d0d060'];

  D.TALENTS = {};

  // 营地外观：与主线章节分开，开局或设置里可选
  D.SHELTERS = [
    { id: 'city', name: '大楼避难所', icon: '🏢', desc: '居民楼剖面，窗外是城市废墟。' },
    { id: 'school', name: '废弃学校', icon: '🏫', desc: '教室改成营地，操场旗杆还在。' },
    { id: 'factory', name: '破败工厂', icon: '🏭', desc: '锈蚀车间与烟囱，管道从墙上穿过。' },
    { id: 'hospital', name: '白色医院', icon: '🏥', desc: '红十字还亮着，雨打在急救棚上。' },
    { id: 'harbor', name: '雾港货栈', icon: '⚓', desc: '吊车与集装箱，潮气和雾一起涌进来。' },
    { id: 'war', name: '军垒残骸', icon: '🪖', desc: '焦土、铁丝网，旗杆只剩半截。' },
    { id: 'forest', name: '老村密林', icon: '🌲', desc: '盘山小路与村屋，孢子在树荫里飘。' },
    { id: 'cosmic', name: '星落之谷', icon: '☄️', desc: '异色天幕与陨坑，屋里也会泛紫光。' },
    { id: 'metro', name: '地铁站台', icon: '🚇', desc: '瓷砖与铁轨，闸机半开着。' },
    { id: 'church', name: '破损礼拜堂', icon: '⛪', desc: '尖顶歪了，彩窗只剩碎光。' },
    { id: 'market', name: '露天市集', icon: '🧺', desc: '遮阳棚和摊位骨架，夜里还有人换罐头。' },
    { id: 'library', name: '市立图书馆', icon: '📖', desc: '柱廊与书架，灯还想亮一盏。' },
    { id: 'chapter', name: '跟随章节', icon: '🧭', desc: '窗外景致跟当前主线章节走。' },
  ];

  D.FOCUS_LINES = [
    '战争里没有主角光环。你能给营地的，只有这一段不被打断的认真。',
    '每一分钟的专注，都在换今晚少死一个人的机会。',
    '别看手机。光会引来东西——门外的，和心里的。',
    '他们把脚步放得很轻。他们知道：你在学，才有人能活。',
    '系统在记你的知识。它不会凭空变出罐头，但会让你少走错一步。',
    '外面很危险。书桌前也不安全——只是暂时还轮不到你。',
    '走神了就拉回来。在这城里，分心的人先消失。',
    '你学会的东西，炮火和尸潮都拿不走。',
    '有人在补墙，有人在煮稀粥。你的工作是把下一页读懂。',
    '再撑这一钟。物资不会自己长出来——但你会变得配得上活下去。',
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
