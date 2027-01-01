// ===== 商城 =====
export type Good = {
  id: string; cat: string; name: string; price: number; joy?: number; health?: number;
  consume?: boolean; resale?: number; note?: string; compute?: number; power?: number;
};
const g = (cat: string, id: string, name: string, price: number, extra: Partial<Good> = {}): Good => ({ id, cat, name, price, ...extra });
const eat = { consume: true } as const;

export const GOODS: Good[] = [
  g("食品日用", "groceries", "一周生鲜采购", 500, { ...eat, health: 6, joy: 2 }),
  g("食品日用", "organic", "有机食材月箱", 3000, { ...eat, health: 15, joy: 4 }),
  g("食品日用", "milktea", "奶茶", 25, { ...eat, joy: 2, health: -1 }),
  g("食品日用", "toiletries", "日用品大礼包", 300, { ...eat, joy: 1, health: 1 }),
  g("食品日用", "maotai", "陈年佳酿", 3500, { resale: 1.1, note: "可收藏转卖" }),
  g("服饰", "tshirt", "基本款衣服", 200, { joy: 2, resale: .2 }),
  g("服饰", "suit", "高定西装/礼服", 60000, { joy: 8, resale: .35 }),
  g("服饰", "sneaker", "限量球鞋", 3000, { joy: 5, resale: 1.3 }),
  g("服饰", "bag", "爱马仕风格手袋", 120000, { joy: 9, resale: 1.15 }),
  g("数码", "phone", "旗舰手机", 9999, { joy: 6, resale: .55 }),
  g("数码", "laptop", "笔记本电脑", 14999, { joy: 6, resale: .55, note: "可玩电脑游戏" }),
  g("数码", "gamingpc", "顶配水冷游戏主机", 45000, { joy: 12, resale: .6, note: "可玩电脑游戏" }),
  g("数码", "camera", "专业相机", 30000, { joy: 6, resale: .6, note: "短视频播放量 +20%" }),
  g("数码", "drone", "航拍无人机", 12000, { joy: 7, resale: .5, note: "短视频播放量 +10%" }),
  g("数码", "vr", "VR 头显", 6000, { joy: 8, resale: .5 }),
  g("网络", "router", "万兆软路由 + Mesh", 5000, { resale: .5, note: "服务器收益 +5%" }),
  g("网络", "starlink", "卫星互联网终端", 2900, { resale: .6, note: "可联网（中国大陆不提供服务）" }),
  g("网络", "nas", "家庭 NAS 存储", 8000, { resale: .55, joy: 3 }),
  g("服务器", "vps", "云服务器(年付)", 2000, { resale: 0, compute: 250, power: 0, note: "建站接单" }),
  g("服务器", "tower", "塔式服务器 双路CPU", 60000, { resale: .6, compute: 3500, power: 500 }),
  g("服务器", "gpu4", "4×GPU 工作站", 350000, { resale: .65, compute: 22000, power: 2500 }),
  g("服务器", "gpu8", "8×H200 级 AI 服务器", 2800000, { resale: .7, compute: 160000, power: 12000 }),
  g("服务器", "rack", "NVL72 级整机柜", 28000000, { resale: .7, compute: 1500000, power: 130000 }),
  g("服务器", "cluster", "万卡超算集群", 1500000000, { resale: .65, compute: 70000000, power: 8000000, note: "富豪专属" }),
  g("家居电器", "sofa", "真皮沙发", 18000, { joy: 6, resale: .35 }),
  g("家居电器", "bed", "智能床垫", 25000, { joy: 7, health: 10, resale: .3 }),
  g("家居电器", "tv", "100 寸电视 + 影院音响", 40000, { joy: 10, resale: .4 }),
  g("家居电器", "appliance", "全屋家电套装", 60000, { joy: 8, resale: .35 }),
  g("家居电器", "piano", "三角钢琴", 280000, { joy: 10, resale: .7 }),
  g("出行运动", "bike", "碳纤维公路车", 30000, { joy: 6, health: 8, resale: .5 }),
  g("出行运动", "moped", "电动车", 4000, { joy: 3, resale: .5 }),
  g("出行运动", "supercar", "超级跑车(赛道版)", 5800000, { joy: 20, resale: .8 }),
  g("出行运动", "fishing", "海钓装备", 8000, { joy: 5, resale: .5, note: "可钓鱼" }),
  g("出行运动", "ski", "滑雪装备", 12000, { joy: 6, resale: .4 }),
  g("出行运动", "camping", "露营/狩猎营具", 6000, { joy: 5, resale: .45 }),
  g("健康学习", "medkit", "家庭医药箱", 400, { ...eat, health: 5 }),
  g("健康学习", "vitamin", "营养补剂", 800, { ...eat, health: 8 }),
  g("健康学习", "books", "书籍一批", 600, { ...eat, joy: 5 }),
  g("健康学习", "artkit", "专业画具", 3000, { resale: .4, note: "画作品质 +10" }),
];

export const PLANS = [
  { id: "sim", name: "手机流量套餐", monthly: 128, note: "手机上网" },
  { id: "fiber", name: "千兆光纤宽带", monthly: 299, note: "电脑与服务器联网" },
  { id: "dedicated", name: "企业专线 10G", monthly: 20000, note: "服务器收益 +15%" },
  { id: "streaming", name: "影音会员合集", monthly: 150, note: "每月快乐 +5" },
  { id: "insurance", name: "高端全球医疗险", monthly: 3000, note: "就医费用减 90%" },
  { id: "butler", name: "私人管家团队", monthly: 80000, note: "每月健康、快乐 +15" },
];

export const VIPS = [
  { id: "black", name: "黑金管家卡", price: 2000000, days: 365, perk: "所有办事流程耗时减半、卡住概率减半" },
  { id: "lounge", name: "全球航空尊享", price: 50000, days: 365, perk: "机票 6 折" },
  { id: "xprem", name: "X Premium+", price: 3000, days: 365, perk: "X 曝光与涨粉 ×3，蓝标" },
  { id: "qqsvip", name: "QQ 超级会员", price: 300, days: 365, perk: "QQ 尊贵标识，好友回复更热情" },
  { id: "wxpro", name: "微信商业认证", price: 1000, days: 365, perk: "朋友圈带货收入 ×2" },
  { id: "tgprem", name: "Telegram Premium", price: 400, days: 365, perk: "专属标识" },
  { id: "douyin", name: "抖音 / 快手 流量包", price: 100000, days: 90, perk: "抖音快手播放 ×3" },
  { id: "bili", name: "B站年度大会员", price: 233, days: 365, perk: "B站播放 ×1.5" },
  { id: "gamevip", name: "游戏至尊 VIP", price: 6480, days: 365, perk: "小游戏奖励 ×2" },
  { id: "aivip", name: "超级 AI 尊享版", price: 200000, days: 365, perk: "AI 可“一键办妥”任何待办事项" },
];

// ===== 投资：模拟行情（不是真实价格） =====
export const MARKET = [
  { sym: "AAPL", name: "苹果", kind: "美股", base: 1900, vol: .025, drift: .0003 },
  { sym: "NVDA", name: "英伟达", kind: "美股", base: 1300, vol: .04, drift: .0006 },
  { sym: "TSLA", name: "特斯拉", kind: "美股", base: 2200, vol: .05, drift: .0002 },
  { sym: "700", name: "腾讯控股", kind: "港股", base: 450, vol: .025, drift: .0003 },
  { sym: "600519", name: "贵州茅台", kind: "A股", base: 1500, vol: .018, drift: .0002 },
  { sym: "BYD", name: "比亚迪", kind: "A股", base: 300, vol: .028, drift: .0004 },
  { sym: "SPY", name: "标普500 ETF", kind: "基金", base: 4200, vol: .011, drift: .0004 },
  { sym: "GOLD", name: "黄金(克)", kind: "商品", base: 750, vol: .01, drift: .00025 },
  { sym: "BTC", name: "比特币", kind: "加密", base: 650000, vol: .045, drift: .0006 },
  { sym: "ETH", name: "以太坊", kind: "加密", base: 24000, vol: .055, drift: .0004 },
  { sym: "SOL", name: "Solana", kind: "加密", base: 1100, vol: .07, drift: .0003 },
  { sym: "DOGE", name: "狗狗币", kind: "加密", base: 1.4, vol: .1, drift: -.0003 },
];

// ===== 游戏道具（可自由买卖） =====
export const LOOT = [
  { id: "potion", name: "回血药水", icon: "🧪", base: 20, rarity: "普通" },
  { id: "sword", name: "寒铁长剑", icon: "🗡️", base: 120, rarity: "普通" },
  { id: "shield", name: "龙鳞盾", icon: "🛡️", base: 600, rarity: "稀有" },
  { id: "skin", name: "星空皮肤", icon: "✨", base: 1500, rarity: "稀有" },
  { id: "mount", name: "机甲坐骑", icon: "🦾", base: 6000, rarity: "史诗" },
  { id: "pet", name: "幼年神龙", icon: "🐉", base: 20000, rarity: "传说" },
  { id: "crown", name: "创世王冠", icon: "👑", base: 100000, rarity: "神话" },
];

// ===== 枪械与狩猎（游戏内简化的合法流程） =====
export const GUN_CITIES: Record<string, { law: string; steps: [string, string, number, number, number][]; }> = {
  houston: { law: "外国非移民一般禁止持枪，持有效狩猎执照是法定例外；还需州内住所与联邦背景审查(NICS)。游戏内只对访客开放长枪。",
    steps: [["办理德州狩猎执照", "州公园与野生动物部", 2300, 2, 0], ["提供州内住所证明", "房东/酒店与律师", 500, 5, .15], ["联邦背景审查 NICS", "持牌枪店(FFL)", 300, 3, .15]] },
  anchorage: { law: "同美国联邦法：访客需狩猎执照 + 背景审查。", steps: [["办理阿拉斯加狩猎执照", "渔猎局", 2500, 2, 0], ["提供州内住所证明", "房东与律师", 500, 5, .15], ["联邦背景审查 NICS", "持牌枪店(FFL)", 300, 3, .15]] },
  zurich: { law: "需瑞士居留资格，向州警察局申请武器购买许可(WES)。", steps: [["犯罪记录证明", "司法部门", 300, 14, .1], ["武器购买许可 WES", "州警察局", 500, 30, .2], ["安全培训", "射击协会", 3000, 7, .1]] },
  prague: { law: "需捷克居留，体检、考试后取得持枪执照。", steps: [["持枪体检与心理评估", "指定医生", 600, 7, .1], ["理论与实操考试", "考官", 1200, 30, .3], ["警察局核发执照", "辖区警察局", 500, 30, .15]] },
  queenstown: { law: "访客可为狩猎申请 Visitor Firearms Licence；2019 年起大多数半自动枪被禁。", steps: [["预约持牌猎场/枪会邀请信", "猎场向导", 1000, 5, .1], ["访客持枪执照", "枪械安全局", 400, 30, .25]] },
};
export const GUN_RESIDENT = ["zurich", "prague"];
export const GUNS = [
  { id: "bolt", name: "栓动猎步枪", price: 12000, handgun: false },
  { id: "shotgun", name: "双管猎枪", price: 18000, handgun: false },
  { id: "premium", name: "手工雕花收藏猎枪", price: 480000, handgun: false },
  { id: "sport", name: "运动手枪(仅居民)", price: 9000, handgun: true },
];

export const HUNTS: Record<string, { id: string; name: string; fee: number; rate: number; loot: number; note: string }[]> = {
  houston: [{ id: "hog", name: "野猪清除狩猎", fee: 2500, rate: .75, loot: 1200, note: "入侵物种" }, { id: "deer", name: "白尾鹿季", fee: 9000, rate: .55, loot: 6000, note: "按标签限额" }],
  anchorage: [{ id: "caribou", name: "驯鹿荒野狩猎", fee: 30000, rate: .5, loot: 18000, note: "抽签/限额" }, { id: "blacktail", name: "锡特卡黑尾鹿", fee: 15000, rate: .6, loot: 8000, note: "限额" }],
  queenstown: [{ id: "reddeer", name: "红鹿向导狩猎", fee: 35000, rate: .65, loot: 25000, note: "专业向导" }, { id: "tahr", name: "高山塔尔羊", fee: 25000, rate: .5, loot: 15000, note: "生态控制物种" }],
  windhoek: [{ id: "warthog", name: "疣猪追踪", fee: 6000, rate: .8, loot: 3000, note: "须职业猎人陪同" }, { id: "kudu", name: "大羚羊配额狩猎", fee: 28000, rate: .6, loot: 16000, note: "持配额与职业猎人" }],
};

// ===== 岛屿与建国 =====
export const ISLANDS = [
  { id: "canada", name: "加拿大新斯科舍小岛", price: 2600000, size: 40000 },
  { id: "panama", name: "巴拿马珍珠群岛私人岛", price: 18000000, size: 150000 },
  { id: "bahamas", name: "巴哈马私人岛", price: 90000000, size: 600000 },
  { id: "fiji", name: "斐济永久产权岛", price: 160000000, size: 1500000 },
  { id: "greek", name: "希腊爱奥尼亚海岛", price: 60000000, size: 800000 },
];
export const BUILDINGS = [
  { id: "power", name: "太阳能电站", cost: 8000000, pop: 20, income: 60000 },
  { id: "water", name: "海水淡化厂", cost: 6000000, pop: 50, income: 20000 },
  { id: "port", name: "深水码头", cost: 30000000, pop: 100, income: 500000 },
  { id: "resort", name: "度假村", cost: 80000000, pop: 300, income: 2200000 },
  { id: "school", name: "学校与医院", cost: 25000000, pop: 400, income: 50000 },
  { id: "dc", name: "海岛数据中心", cost: 120000000, pop: 100, income: 2800000 },
  { id: "airport", name: "小型机场", cost: 200000000, pop: 500, income: 3000000 },
];
export const HISTORY: [string, string, string][] = [
  ["1803", "路易斯安那购地", "美国以约 1500 万美元向法国购得约 214 万平方公里。国与国条约。"],
  ["1819", "佛罗里达", "《亚当斯—奥尼斯条约》：西班牙割让佛罗里达，美国承担约 500 万美元索赔。"],
  ["1853", "加兹登购地", "美国以 1000 万美元向墨西哥购买约 7.7 万平方公里。"],
  ["1867", "阿拉斯加", "美国以 720 万美元向俄国购买约 150 万平方公里。"],
  ["1917", "丹属西印度群岛", "美国以 2500 万美元金币向丹麦购得，今美属维尔京群岛。"],
  ["1958", "瓜达尔", "巴基斯坦向阿曼购回瓜达尔飞地。"],
  ["1967", "西兰公国", "在英国外海废弃平台上自称建国，未获任何联合国会员国正式承认。"],
  ["2015", "利伯兰", "在克罗地亚与塞尔维亚争议河岸自称建国，未获承认。"],
];
export const ALLIES = ["珊瑚群岛共和国(虚构)", "北风联邦(虚构)", "金沙酋长国(虚构)", "翡翠王国(虚构)", "云顶公国(虚构)", "蓝湾合众国(虚构)"];

// ===== 社交 =====
export const FEEDS = [
  { id: "x", name: "X", icon: "𝕏", video: false },
  { id: "moments", name: "朋友圈", icon: "🌿", video: false },
  { id: "douyin", name: "抖音", icon: "🎵", video: true },
  { id: "kuaishou", name: "快手", icon: "📹", video: true },
  { id: "bili", name: "哔哩哔哩", icon: "📺", video: true },
];
export type Contact = { id: string; app: "wechat" | "qq" | "tg"; name: string; icon: string; style: string; tail: string[] };
export const CONTACTS: Contact[] = [
  { id: "mom", app: "wechat", name: "妈妈", icon: "👩", style: "关心", tail: ["记得按时吃饭！", "钱够不够花？", "啥时候回家呀？"] },
  { id: "boss", app: "wechat", name: "王总", icon: "👔", style: "生意", tail: ["回头一起喝茶聊聊项目。", "这个可以投。", "把方案发我。"] },
  { id: "group", app: "wechat", name: "相亲相爱一家人(群)", icon: "👨‍👩‍👧", style: "群", tail: ["🌹🌹🌹", "转发：震惊！早起的好处", "抢到红包了哈哈"] },
  { id: "qqbro", app: "qq", name: "网吧老铁", icon: "🎮", style: "兄弟", tail: ["上号上号！", "6 啊", "带带我！"] },
  { id: "qqgirl", app: "qq", name: "初中同桌", icon: "🎀", style: "怀旧", tail: ["好久不见呀～", "你还记得那时候吗", "哈哈哈哈"] },
  { id: "tgdev", app: "tg", name: "Alex (开发者群)", icon: "🧑‍💻", style: "技术", tail: ["先看日志。", "服务器加内存。", "LGTM 🚀"] },
  { id: "tgcoin", app: "tg", name: "币圈神秘人", icon: "🕶️", style: "可疑", tail: ["稳赚 100 倍，先打 1 BTC 给我", "内部消息，懂的都懂", "私聊给你地址"] },
];

export const GENRES = ["小说", "玄幻", "科幻", "商业传记", "诗集", "旅行随笔", "菜谱"];
export const DEGREES = [
  { id: "cook", name: "厨艺证书", price: 30000, days: 90, exp: 3 },
  { id: "pilot", name: "私人飞行执照", price: 400000, days: 180, exp: 6 },
  { id: "mba", name: "MBA", price: 600000, days: 365, exp: 24 },
  { id: "phd", name: "计算机博士", price: 300000, days: 1095, exp: 48 },
];
export const PETS = [["🐕", "金毛犬", 5000], ["🐈", "布偶猫", 8000], ["🐎", "纯血赛马", 800000], ["🐠", "海水鱼缸", 50000]] as const;
export const NPC_RICH: [string, number][] = [["硅谷火箭人", 2.6e12], ["云商老爸", 1.8e12], ["奢侈品教父", 1.4e12], ["股神爷爷", 1e12], ["矿泉水大王", 4.5e11], ["港岛地产叔", 2.4e11], ["游戏公司老板", 8e10], ["楼下包租婆", 8e8]];
