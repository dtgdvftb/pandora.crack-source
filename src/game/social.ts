// 虚拟社交：帖子、视频、聊天。回复由规则生成
import { CONTACTS, FEEDS } from "./catalog";
import { addHappy, clamp, fail, hasVip, here, news, online, pass, pay, pick, Post, rand, State, fmt, netWorth } from "./state";

const NICKS = ["小草莓🍓", "打工人阿强", "风中追风", "momo", "奶茶续命", "北漂小王", "Crypto老猫", "吃瓜群众", "深夜emo", "理工直男", "Luna", "老股民张叔", "是个大美女", "用户9527"];
const TOPICS: [RegExp, string[]][] = [
  [/钱|富|买了|豪|亿|房|车|游艇|飞机/, ["老板还缺挂件吗？", "酸了酸了🍋", "求带！V我50", "这就是有钱人的朴实无华", "理性发言：别露富"]],
  [/吃|饭|美食|火锅|奶茶|菜/, ["看饿了！", "求店名📍", "深夜放毒是吧", "这家我去过，确实香"]],
  [/股|币|比特|BTC|投资|涨|跌/i, ["我刚上车就跌了😭", "别喊单，谨慎点", "梭哈是一种智慧（不是）", "抄底抄在半山腰"]],
  [/旅|玩|海|山|猎|钓|岛/, ["风景绝了！", "带上我！", "机票多少钱？", "想辞职去旅行了"]],
  [/累|难过|伤心|烦|哭|失眠/, ["抱抱🫂", "早点休息，明天会好的", "要不要出来吃个饭？", "我也是，一起加油"]],
  [/？|\?|怎么|吗|求/, ["同问！", "蹲一个答案", "问问超级AI呗", "我觉得可以试试"]],
  [/书|画|作品|写/, ["已下单支持！", "画得好有感觉", "催更催更📚", "大师！"]],
];
const GENERIC = ["哈哈哈哈哈", "第一！", "说得好👍", "路过帮顶", "真的假的？", "笑死", "支持一下", "关注了", "这个角度很新鲜", "不太认同，但尊重"];

export function comments(text: string, n: number) {
  const hit = TOPICS.filter(([r]) => r.test(text)).flatMap(([, a]) => a);
  const pool = [...hit, ...hit, ...GENERIC];
  const out: { who: string; text: string }[] = [], used = new Set<string>();
  for (let i = 0; i < n * 3 && out.length < n; i++) {
    const t = pick(pool);
    if (!used.has(t)) { used.add(t); out.push({ who: pick(NICKS), text: t }); }
  }
  return out;
}

export function publish(s: State, app: string, text: string) {
  const feed = FEEDS.find((f) => f.id === app) ?? fail("没有这个平台");
  if (!online(s)) fail("没网啦！需要手机 + 流量套餐（商城 → 网络）");
  if (!text) fail("写点什么吧");
  const today = s.posts.filter((p) => p.day === s.day && p.app === app).length;
  const fans = s.followers[app] || 0;
  let mult = 1 / (1 + today);
  if (app === "x" && hasVip(s, "xprem")) mult *= 3;
  if ((app === "douyin" || app === "kuaishou") && hasVip(s, "douyin")) mult *= 3;
  if (app === "bili" && hasVip(s, "bili")) mult *= 1.5;
  if (feed.video) mult *= 1 + (s.inv.camera ? 0.2 : 0) + (s.inv.drone ? 0.1 : 0);
  const viral = Math.random() < 0.06;
  const views = Math.round((feed.video ? 800 + fans * 2.5 : 100 + fans * 1.2) * (0.3 + Math.random() * 1.7) * mult * (viral ? 40 : 1));
  const likes = Math.round(views * (0.03 + Math.random() * 0.1));
  let income = 0;
  if (app === "douyin" || app === "kuaishou") income = Math.round(views * 0.012);
  if (app === "bili") income = Math.round(views * 0.018);
  if (app === "x" && fans > 5000) income = Math.round(views * 0.006);
  if (app === "moments" && /卖|代购|链接|下单/.test(text)) income = Math.round(likes * 20 * (hasVip(s, "wxpro") ? 2 : 1));
  const gain = app === "moments" ? rand(3) : Math.round(views * (viral ? 0.02 : 0.006));
  s.followers[app] = fans + gain;
  s.balance += income;
  const post: Post = { id: s.nextId++, app, text, day: s.day, likes, views, income, comments: comments(text, Math.min(8, 2 + Math.floor(Math.log10(views + 1)))) };
  s.posts = [post, ...s.posts].slice(0, 60);
  addHappy(s, today ? 0 : 3);
  if (viral) news(s, `你在${feed.name}的内容爆火，播放/浏览 ${views.toLocaleString()}`);
  if (feed.video) pass(s, 1);
  return `${viral ? "🔥 爆了！" : "已发布"} 浏览 ${views.toLocaleString()} · 涨粉 ${gain}${income ? ` · 收益 ${fmt(income)}` : ""}`;
}

export function replyPost(s: State, id: number, text: string) {
  const p = s.posts.find((x) => x.id === id) ?? fail("帖子不见了");
  if (!online(s)) fail("没网啦");
  if (!text) fail("写点什么吧");
  p.comments.push({ who: "我", text });
  const back = comments(text, 1)[0];
  p.comments.push({ who: back.who, text: `回复 我：${back.text}` });
  p.comments = p.comments.slice(-24);
  return "已回复";
}

export function chat(s: State, id: string, text: string) {
  const c = CONTACTS.find((x) => x.id === id) ?? fail("找不到联系人");
  if (!online(s)) fail("没网啦！需要手机 + 流量套餐");
  if (!text) fail("写点什么吧");
  const log = s.chats[id] || [];
  log.push({ me: true, who: "我", text });
  const r: string[] = [];
  if (/借钱|借我|打钱|转账|没钱/.test(text)) r.push(c.id === "mom" ? "妈妈这里有点私房钱，省着花啊" : c.id === "tgcoin" ? "没钱？那更要投我这个项目了！" : "最近手头紧啊兄弟……");
  else if (/你好|在吗|哈喽|hi|hello/i.test(text)) r.push(pick(["在呢在呢！", "你好呀～", "哟，稀客！"]));
  else if (/吃/.test(text)) r.push(pick(["走，撸串去！", "我刚吃完，好撑", "你请客我就去"]));
  else if (/游戏|上号|开黑/.test(text)) r.push(pick(["上号！", "等我五分钟", "今晚通宵？"]));
  else if (/股|币|投资|基金/.test(text)) r.push(c.id === "tgcoin" ? "现在不上车就晚了！！" : pick(["投资有风险，别全押", "我上次亏惨了", "分散一点比较稳"]));
  else if (/买|房|车|岛/.test(text)) r.push(pick(["这么豪？！", "看好合同再签", "记得请我去玩"]));
  else if (/爱|想你|喜欢/.test(text)) r.push(c.id === "mom" ? "妈妈也想你❤️" : pick(["哎呀😳", "突然这么肉麻", "嘿嘿"]));
  else if (/？|\?|吗|怎么/.test(text)) r.push(pick(["我想想……应该可以", "这个你问超级AI最快", "看情况吧"]));
  else r.push(pick(["嗯嗯", "原来如此", "哈哈真的啊", "然后呢？", `“${text.slice(0, 12)}”？展开说说`]));
  r.push(pick(c.tail));
  if (hasVip(s, "qqsvip") && c.app === "qq") r.push("哇你超级会员，大佬！");
  for (const t of r.slice(0, c.style === "群" ? 3 : 2)) log.push({ me: false, who: c.style === "群" ? pick(["二舅", "表姐", "三姨", "堂哥"]) : c.name, text: t });
  s.chats[id] = log.slice(-40);
  addHappy(s, c.id === "mom" ? 2 : 1);
  return "";
}

export function redPacket(s: State, id: string, amount: number) {
  const c = CONTACTS.find((x) => x.id === id) ?? fail("找不到联系人");
  if (!online(s)) fail("没网啦");
  if (!(amount >= 1 && amount <= 1e7)) fail("金额需在 1 到 1000 万");
  pay(s, amount);
  const log = s.chats[id] || [];
  log.push({ me: true, who: "我", text: `🧧 红包 ${fmt(amount)}` });
  if (c.id === "tgcoin") { log.push({ me: false, who: c.name, text: "收到！（然后他把你拉黑了）" }); news(s, `被“币圈神秘人”骗走 ${fmt(amount)}，高回报私下转账基本都是诈骗`); }
  else log.push({ me: false, who: c.name, text: pick(["谢谢老板！！🎉", "太客气了吧！", "老板大气！"]) });
  s.chats[id] = log.slice(-40);
  addHappy(s, clamp(Math.log10(amount) * 1.5, 1, 8));
  return "红包已发出";
}

export const rankNote = (s: State) => `当前身家 ${fmt(netWorth(s))}，在 ${here(s).name}`;
