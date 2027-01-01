// 游戏内“超级 AI”：规则驱动，能读存档、答疑并直接代为操作
import { CITIES, VISAS } from "./world";
import { GOODS, MARKET, VIPS } from "./catalog";
import { canEnter, Fail, fare, fmt, hasVip, here, netWorth, serverIncome, State } from "./state";
import type { Args, Result } from "./actions";

type Run = (s: State, type: string, args?: Args) => Result;

const CN: Record<string, number> = { 一: 1, 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
function amountOf(q: string): number | null {
  const m = q.match(/(\d+(?:\.\d+)?)\s*(亿|万|千|k|w)?/i) || q.match(/([一两二三四五六七八九十])\s*(亿|万|千)/);
  if (!m) return null;
  const base = CN[m[1]] ?? Number(m[1]);
  const u = (m[2] || "").toLowerCase();
  return base * (u === "亿" ? 1e8 : u === "万" || u === "w" ? 1e4 : u === "千" || u === "k" ? 1e3 : 1);
}
const STOCK_ALIAS: Record<string, string> = { 比特币: "BTC", btc: "BTC", 大饼: "BTC", 以太: "ETH", eth: "ETH", sol: "SOL", 狗狗: "DOGE", 苹果: "AAPL", 英伟达: "NVDA", 特斯拉: "TSLA", 腾讯: "700", 茅台: "600519", 比亚迪: "BYD", 标普: "SPY", 黄金: "GOLD" };
const GOOD_ALIAS: [RegExp, string][] = [[/超算|集群/, "cluster"], [/机柜/, "rack"], [/(8|八).*(卡|gpu)|AI服务器/i, "gpu8"], [/gpu|显卡/i, "gpu4"], [/服务器/, "tower"], [/游戏电脑|主机|电脑/, "gamingpc"], [/手机/, "phone"], [/奶茶/, "milktea"], [/买菜|生鲜|吃的/, "groceries"], [/超跑|跑车/, "supercar"]];

function advise(s: State) {
  const tips: string[] = [];
  const stuck = s.cases.find((c) => c.stuck);
  if (stuck) tips.push("有办事卡住了 → 对我说“解决卡住”。");
  else if (s.cases.length) tips.push("有事项在办理中 → 对我说“继续办理”。");
  if (s.health < 50) tips.push("健康偏低 → “看病”或“休息”。");
  if (s.happiness < 40) tips.push("心情一般 → 去“玩乐”页，或找朋友聊天。");
  if (s.balance > 20_000_000 && !Object.keys(s.hold).length) tips.push("现金很多没理财 → “买100万标普”（模拟行情，有风险）。");
  if (!s.owned.length) tips.push("还没有资产 → 先买套房收租（“办事”里走流程）。");
  if (!serverIncome(s).compute) tips.push("想要被动收入 → 开宽带 + “买服务器”。");
  else if (!s.plans.fiber && !s.plans.dedicated) tips.push("服务器没联网，开通光纤宽带才有收益！");
  if (!s.company) tips.push("可以注册公司，做大后上市。");
  if (!s.islands.length) tips.push("终极目标：买私人岛屿，建立自己的微型国家。");
  return tips.slice(0, 4).map((t, i) => `${i + 1}. ${t}`).join("\n") || "你已经很圆满了，去狩猎、写书、逛逛世界吧。";
}

function handle(s: State, q: string, run: Run): string {
  const amt = amountOf(q);
  if (/红包找关系|行贿|贿赂|走后门|塞钱|洗钱|偷税|走私/.test(q))
    return "这个我不帮：行贿、洗钱、走私在游戏规则里都走不通。卡住时的正路是：经办人 → 主管 → 持牌专业人士 → 投诉/复议/仲裁。";
  if (/发帖|发推|发个|发条|发朋友圈|发抖音/.test(q)) {
    const app = /抖音/.test(q) ? "douyin" : /快手/.test(q) ? "kuaishou" : /b站|哔哩/i.test(q) ? "bili" : /朋友圈/.test(q) ? "moments" : "x";
    const text = q.replace(/^.*?(发帖|发推|发个帖子|发个|发条|发朋友圈|发抖音)[:：\s]*/, "").trim();
    return text ? run(s, "post", { app, text }).msg : "内容是什么？例如“发帖 今天心情不错”。";
  }
  // 提问只回答，不动钱
  const asking = /怎么|如何|能不能|可不可以|吗[?？]?$/.test(q);
  if (asking && /房/.test(q)) return `${here(s).name}购房提示：${here(s).home[2]}。\n想办的话直接说“买房”，我带你一步步走。`;
  if (asking && !/卡|解决|做什么|赚钱|枪|猎|建国|岛|国家|书|画|能/.test(q)) return "想让我办事就直接下指令，例如“买房”“买10万黄金”“带我去东京”。现在的建议：\n" + advise(s);
  if (/解决|卡住|卡了/.test(q)) {
    const c = s.cases.find((x) => x.stuck);
    if (!c) return "目前没有卡住的事。";
    if (hasVip(s, "aivip")) return run(s, "auto", { id: c.id }).msg;
    return run(s, "ask", { id: c.id }).msg + "\n\n对我说“继续办理”，我就按这个方案替你跑腿付款。";
  }
  if (/继续办|办理|一键|办妥/.test(q)) {
    const c = s.cases[0];
    if (!c) return "现在没有待办事项。想办什么？比如“办美国签证”。";
    if (hasVip(s, "aivip")) return run(s, "auto", { id: c.id }).msg;
    return run(s, c.stuck ? "solve" : "step", { id: c.id }).msg + "\n（开通“超级 AI 尊享版”后，我能一次办到底）";
  }
  if (/签证|办.*签/.test(q)) {
    const map: [RegExp, string][] = [[/日本/, "jp"], [/英/, "uk"], [/申根|法|意|瑞士|捷克|欧/, "eu"], [/美/, "us"], [/澳/, "au"], [/新西兰/, "nz"], [/纳米比亚|非洲/, "na"]];
    const v = map.find(([r]) => r.test(q))?.[1];
    if (v) return run(s, "visa", { item: v }).msg + `（${VISAS[v][0]}）`;
    return "要办哪国签证？日本 / 英国 / 申根 / 美国 / 澳洲 / 新西兰 / 纳米比亚。";
  }
  const city = Object.entries(CITIES).find(([, c]) => q.includes(c.name) || q.includes(c.name.replace("新西兰", "")));
  if (city && !asking && /去|飞|到/.test(q)) {
    const [id, c] = city;
    if (!canEnter(s, id)) { run(s, "visa", { item: c.visa }); return `去${c.name}要先办${VISAS[c.visa!][0]}，我已经替你立案了。对我说“继续办理”。`; }
    const price = fare(s, id);
    return `${run(s, "travel", { city: id }).msg}，机票 ${fmt(price)}`;
  }
  const sym = /手机|电脑|平板/.test(q) ? undefined : Object.entries(STOCK_ALIAS).find(([k]) => q.toLowerCase().includes(k))?.[1] ?? MARKET.find((m) => q.toUpperCase().includes(m.sym) && m.sym !== "700")?.sym;
  if (sym && /卖|抛|清仓/.test(q)) return run(s, "sellStock", { sym, pct: /一半|半仓/.test(q) ? 50 : 100 }).msg;
  if (sym && /买|投|梭哈|加仓/.test(q)) {
    const a = /梭哈|全部|all/i.test(q) ? s.balance : amt;
    if (!a) return "买多少钱的？例如“买10万比特币”。";
    return run(s, "buyStock", { sym, amount: a }).msg;
  }
  if (sym) { const m = MARKET.find((x) => x.sym === sym)!; return `${m.name} 模拟价 ${fmt(s.prices[sym])}，你持有市值 ${fmt((s.hold[sym]?.qty || 0) * s.prices[sym])}。说“买10万${m.name}”或“卖掉${m.name}”。`; }
  const vip = /开通|充/.test(q) && VIPS.find((v) => q.includes(v.name.split(" ")[0]));
  if (vip) return run(s, "vip", { id: vip.id }).msg;
  if (/宽带|光纤|开网|联网/.test(q) && /开|装|办/.test(q)) return s.plans.fiber ? "宽带已经开着了。" : run(s, "plan", { id: "fiber" }).msg;
  if (/买|来个|来一|购置/.test(q)) {
    const id = GOOD_ALIAS.find(([r]) => r.test(q))?.[1] ?? GOODS.find((g) => q.includes(g.name))?.id;
    if (id) return run(s, "buyGood", { id, qty: 1 }).msg;
    const asset: [RegExp, string][] = [[/房/, "house"], [/车/, "car"], [/表/, "watch"], [/画/, "painting"], [/古董/, "antique"], [/飞机|公务机/, "plane"], [/游艇|船/, "yacht"]];
    const t = asset.find(([r]) => r.test(q))?.[1];
    if (t) return run(s, "buyAsset", { type: t }).msg + `（${here(s).name}）。对我说“继续办理”。`;
    return "想买什么？可以说“买服务器 / 买手机 / 买房 / 买10万黄金”。";
  }
  if (/看病|医院|生病/.test(q)) return run(s, "hospital").msg;
  if (/休息|睡/.test(q)) return run(s, "rest").msg;
  if (/存/.test(q) && amt) return run(s, "bank", { op: "deposit", amount: amt }).msg;
  if (/贷|借/.test(q) && amt) return run(s, "bank", { op: "borrow", amount: amt }).msg;
  if (/身家|资产|多少钱|余额|财务/.test(q)) {
    const inv = serverIncome(s);
    return `现金 ${fmt(s.balance)}\n存款 ${fmt(s.deposit)} / 贷款 ${fmt(s.loan)}\n身家 ${fmt(netWorth(s))}\n固定资产 ${s.owned.length} 件\n服务器月净收益 ${fmt(inv.net)}`;
  }
  if (/做什么|干嘛|建议|攻略|怎么玩|下一步|赚钱/.test(q)) return "根据你现在的情况：\n" + advise(s);
  if (/枪|狩猎|打猎/.test(q)) return "合法路线：到休斯敦/阿拉斯加/皇后镇（访客+执照），或在苏黎世/布拉格取得居留后办许可 → “户外”页申请 → 购枪/狩猎。纳米比亚可在职业猎人陪同下租枪狩猎。各地枪支不可跨境携带。";
  if (/建国|国家|领土|岛/.test(q)) return "现实路线：买私人岛屿（拿到的是土地产权，不是主权）→ 可自称微型国家并搞建设，但几乎不会被承认。想继续外交和联合国剧情，到“建国”页打开“架空模式”。";
  if (/书|画|创作/.test(q)) return "到“创作”页：写书上架后每月有版税；画作原件可挂拍卖。粉丝越多卖得越好，所以记得发视频涨粉。";
  if (/你是谁|你能|帮助|help/i.test(q)) return "我能直接替你：出行、办签证、买卖股票和币、购物、发帖、存贷款、开通会员、解决办事卡点，还能分析下一步。直接说人话就行。";
  const calc = q.replace(/[=＝？?多少等于算一下\s]/g, "").replace(/[×x]/g, "*").replace(/÷/g, "/");
  const cm = calc.match(/^(\d+(?:\.\d+)?)([+\-*/])(\d+(?:\.\d+)?)$/);
  if (cm) { const [a, b] = [Number(cm[1]), Number(cm[3])]; return `= ${cm[2] === "+" ? a + b : cm[2] === "-" ? a - b : cm[2] === "*" ? a * b : a / b}`; }
  return `这个问题超出了游戏世界（我是游戏内的模拟 AI，不联网）。\n不过结合你的情况，可以这样：\n${advise(s)}`;
}

export function askAI(s: State, q: string, run: Run): Result {
  let answer: string;
  const backup = structuredClone(s);
  try { answer = handle(s, q, run); }
  catch (e) {
    if (!(e instanceof Fail)) throw e;
    Object.assign(s, backup); // 回滚执行了一半的操作
    answer = `办不了：${e.message}`;
  }
  s.ai = [...s.ai, { me: true, who: "我", text: q }, { me: false, who: "超级AI", text: answer }].slice(-40);
  return { msg: "" };
}
