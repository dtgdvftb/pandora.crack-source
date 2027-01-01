// 所有可执行操作。服务端调用；抛出 Fail 时整个操作不落库
import { CITIES, TYPES, VISAS } from "./world";
import { ALLIES, BUILDINGS, DEGREES, GENRES, GOODS, GUN_CITIES, GUNS, HUNTS, ISLANDS, LOOT, MARKET, PETS, PLANS, VIPS } from "./catalog";
import {
  addHappy, addHealth, canEnter, clamp, fail, fare, fmt, fresh, hasPC, hasVip, here, lootPrice, netWorth,
  news, pass, pay, pick, rand, State, Work,
} from "./state";
import { advice, autoCase, openCase, solveCase, stepCase } from "./cases";
import { chat, publish, redPacket, replyPost } from "./social";
import { askAI } from "./ai";

export type Args = Record<string, unknown>;
export type Result = { msg: string; data?: unknown };

const str = (a: Args, k: string, max = 200) => (typeof a[k] === "string" ? (a[k] as string).trim().slice(0, max) : "");
const num = (a: Args, k: string) => {
  const v = Number(a[k]);
  return Number.isFinite(v) ? v : fail("请输入有效数字");
};
const int = (a: Args, k: string, lo = 1, hi = 1e6) => {
  const v = Math.floor(num(a, k));
  return v >= lo && v <= hi ? v : fail(`数量需在 ${lo}–${hi}`);
};
const money = (a: Args, k = "amount") => {
  const v = num(a, k);
  return v > 0 && v <= 1e15 ? v : fail("金额需大于 0");
};
const find = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id) ?? fail("找不到这个项目");

const SUITS = "♠♥♦♣", RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
type Card = { suit: string; rank: string };
const draw = (): Card => ({ suit: SUITS[rand(4)], rank: RANKS[rand(13)] });
const point = (c: Card[]) => c.reduce((s, x) => s + (x.rank === "A" ? 1 : Number(x.rank) % 10 || 0), 0) % 10;
function bankerDraws(b: number, t: number | null) {
  if (t === null) return b <= 5;
  if (b <= 2) return true;
  if (b === 3) return t !== 8;
  if (b === 4) return t >= 2 && t <= 7;
  if (b === 5) return t >= 4 && t <= 7;
  return b === 6 && (t === 6 || t === 7);
}
function round() {
  const player = [draw(), draw()], banker = [draw(), draw()];
  if (point(player) < 8 && point(banker) < 8) {
    let third: number | null = null;
    if (point(player) <= 5) { player.push(draw()); third = point([player[2]]); }
    if (bankerDraws(point(banker), third)) banker.push(draw());
  }
  const p = point(player), b = point(banker);
  return { player, banker, p, b, winner: p > b ? "player" : b > p ? "banker" : "tie" };
}

const inCity = (s: State, ids: string[]) => { if (!ids.includes(s.city)) fail(`这里不行。可以去：${ids.map((i) => CITIES[i].name).join("、")}`); };
const nation = (s: State) => s.nation ?? fail("你还没有建国");

const handlers: Record<string, (s: State, a: Args) => string | Result> = {
  // ---- 出行与办事 ----
  travel(s, a) {
    const id = str(a, "city");
    if (!Object.hasOwn(CITIES, id)) fail("没有这个地方");
    if (id === s.city) fail("你已经在这里了");
    if (!canEnter(s, id)) fail(`需要先办${VISAS[CITIES[id].visa!][0]}`);
    pay(s, fare(s, id));
    s.city = id; addHappy(s, 5); pass(s, 1);
    return `✈️ 已抵达${CITIES[id].name}`;
  },
  visa: (s, a) => { const v = str(a, "item"); if (!Object.hasOwn(VISAS, v)) fail("没有这种签证"); openCase(s, "visa", v); return "已立案，去“办事”里一步步推进"; },
  permit: (s) => { openCase(s, "permit", "permit"); return "已立案，去“办事”里推进"; },
  gunLicense: (s) => { inCity(s, Object.keys(GUN_CITIES)); openCase(s, "gun", "gun"); return "持枪许可申请已立案"; },
  buyIsland: (s, a) => { const i = find(ISLANDS, str(a, "id")); openCase(s, "island", i.id); return "购岛流程已立案"; },
  buyAsset(s, a) {
    const type = str(a, "type");
    if (!TYPES.includes(type)) fail("没有这类资产");
    openCase(s, type, type);
    return "已立案，去“办事”里推进";
  },
  step: (s, a) => stepCase(s, str(a, "id")),
  solve: (s, a) => solveCase(s, str(a, "id")),
  auto: (s, a) => autoCase(s, str(a, "id")),
  ask(s, a) {
    const c = s.cases.find((x) => x.id === str(a, "id") && x.stuck) ?? fail("没有卡住的事");
    return advice(s, c);
  },
  drop(s, a) { s.cases = s.cases.filter((c) => c.id !== str(a, "id")); return "已放弃，已付费用不退"; },
  help(s) { if (netWorth(s) >= 3000) fail("你还没穷到要向家里伸手"); s.balance += 5000; addHappy(s, -10); return "家里转来了 ¥5,000"; },

  // ---- 吃喝玩乐与工作 ----
  food(s, a) {
    const f = here(s).food[int(a, "i", 0, 10)] ?? fail("没有这道菜");
    pay(s, f[1]); addHappy(s, f[2]); addHealth(s, 2);
    return `${f[0]}，快乐 +${f[2]}`;
  },
  act(s, a) {
    const f = here(s).act[int(a, "i", 0, 10)] ?? fail("没有这个活动");
    pay(s, f[1]); addHappy(s, f[2]); pass(s, 1);
    return `${f[0]}，快乐 +${f[2]}`;
  },
  play(s) {
    const [name, price, joy, rate, prize] = here(s).play;
    pay(s, price); addHappy(s, joy);
    const win = Math.random() < rate;
    if (win) s.balance += prize;
    return !rate ? `${name}，许了个愿 ✨` : win ? `🎊 中了 ${fmt(prize)}！` : `${name}：没中`;
  },
  rest(s) { addHealth(s, 8); addHappy(s, 3); pass(s, 1); return "好好睡了一天 😴"; },
  wait(s, a) { const d = int(a, "days", 1, 365); pass(s, d); return `过了 ${d} 天`; },
  job(s, a) {
    const c = here(s), [name, salary, need] = c.jobs[int(a, "i", 0, 10)] ?? fail("没有这个职位");
    const want = int(a, "months", 1, 12);
    if (!["shanghai", "sanya"].includes(s.city) && !s.permits[s.city]) fail("游客身份不能打工，先办工作许可");
    if (s.exp < need) fail(`需要 ${need} 个月经验`);
    if (s.happiness < 10 || s.health < 10) fail("太累了，先休息恢复一下");
    let m = 0, got = 0;
    while (m < want && s.happiness >= 3 && s.health >= 3) {
      const net = Math.round(salary * (1 - c.tax) - c.live);
      s.balance = Math.max(0, s.balance + net); got += net;
      s.exp++; if (s.city === "shanghai") s.social++;
      addHappy(s, -3); addHealth(s, -2); pass(s, 30); m++;
    }
    return `当了 ${m} 个月${name}，结余 ${fmt(got)}`;
  },

  // ---- 商城与资产买卖 ----
  buyGood(s, a) {
    const g = find(GOODS, str(a, "id")), q = int(a, "qty", 1, 1000);
    pay(s, g.price * q);
    if (g.consume) {
      addHappy(s, (g.joy || 0) * Math.min(q, 3)); addHealth(s, (g.health || 0) * Math.min(q, 3));
      return `已享用 ${g.name}${q > 1 ? ` ×${q}` : ""}`;
    }
    if (!s.inv[g.id]) { addHappy(s, g.joy || 0); addHealth(s, g.health || 0); }
    s.inv[g.id] = (s.inv[g.id] || 0) + q;
    return `🛒 买到 ${g.name} ×${q}`;
  },
  sellGood(s, a) {
    const g = find(GOODS, str(a, "id")), q = int(a, "qty", 1, 100000);
    if ((s.inv[g.id] || 0) < q) fail("库存不足");
    if (!g.resale) fail("这个不能转卖");
    const got = Math.round(g.price * g.resale! * q);
    s.inv[g.id] -= q; if (!s.inv[g.id]) delete s.inv[g.id];
    s.balance += got;
    return `二手卖出 ${g.name} ×${q}，到账 ${fmt(got)}`;
  },
  sellAsset(s, a) {
    const asset = s.owned.find((x) => x.id === num(a, "id")) ?? fail("你没有这项资产");
    const rate = asset.type === "house" ? 0.05 : asset.type === "painting" || asset.type === "antique" ? 0.15 : 0.08;
    const got = Math.round(asset.value * (1 - rate));
    const days = asset.type === "house" ? 60 : 14;
    s.owned = s.owned.filter((x) => x !== asset);
    pass(s, days); s.balance += got;
    news(s, `出售 ${asset.name}，到账 ${fmt(got)}（盈亏 ${fmt(got - asset.price)}，未计买入税费）`);
    return `💰 ${days} 天成交，扣除 ${rate * 100}% 税费佣金后到账 ${fmt(got)}`;
  },
  plan(s, a) {
    const p = find(PLANS, str(a, "id"));
    if (s.plans[p.id]) { delete s.plans[p.id]; return `已退订 ${p.name}`; }
    pay(s, p.monthly); s.plans[p.id] = true;
    return `已开通 ${p.name}，之后每月自动扣费`;
  },
  vip(s, a) {
    const v = find(VIPS, str(a, "id"));
    pay(s, v.price);
    s.vip[v.id] = Math.max(s.day, s.vip[v.id] ?? 0) + v.days;
    addHappy(s, 5);
    return `👑 已开通 ${v.name}`;
  },

  // ---- 投资与银行 ----
  buyStock(s, a) {
    const sym = str(a, "sym"), m = MARKET.find((x) => x.sym === sym) ?? fail("没有这个标的");
    const amt = money(a);
    pay(s, amt);
    const qty = amt * 0.999 / s.prices[sym];
    const h = s.hold[sym] || { qty: 0, cost: 0 };
    s.hold[sym] = { qty: h.qty + qty, cost: h.cost + amt };
    return `📈 买入 ${m.name} ${fmt(amt)}`;
  },
  sellStock(s, a) {
    const sym = str(a, "sym"), m = MARKET.find((x) => x.sym === sym) ?? fail("没有这个标的");
    const h = s.hold[sym];
    if (!h?.qty) fail(`没有持有${m.name}`);
    const pct = Math.min(100, Math.max(1, num(a, "pct"))) / 100;
    const got = h.qty * pct * s.prices[sym] * 0.999, cost = h.cost * pct;
    s.balance += got;
    if (pct >= 1) delete s.hold[sym]; else s.hold[sym] = { qty: h.qty * (1 - pct), cost: h.cost - cost };
    return `📉 卖出 ${m.name}，到账 ${fmt(got)}（盈亏 ${fmt(got - cost)}）`;
  },
  bank(s, a) {
    const op = str(a, "op"), amt = money(a);
    if (op === "deposit") { pay(s, amt); s.deposit += amt; return `已存入 ${fmt(amt)}`; }
    if (op === "withdraw") { if (amt > s.deposit) fail("存款不足"); s.deposit -= amt; s.balance += amt; return `已取出 ${fmt(amt)}`; }
    if (op === "borrow") {
      const limit = Math.max(0, netWorth(s) * 0.5 - s.loan);
      if (amt > limit) fail(`授信额度不足，最多可借 ${fmt(limit)}`);
      s.loan += amt; s.balance += amt; return `贷款到账 ${fmt(amt)}（月息 0.4%）`;
    }
    if (op === "repay") { const x = Math.min(amt, s.loan); pay(s, x); s.loan -= x; if (s.loan < 1) s.loan = 0; return `已还款 ${fmt(x)}`; }
    return fail("未知操作");
  },

  // ---- 公司 ----
  found(s, a) {
    if (s.company) fail("你已经有公司了");
    const name = str(a, "name", 20) || fail("起个公司名");
    const capital = money(a, "capital");
    if (capital < 100000) fail("注册资本至少 10 万");
    pay(s, capital + 5000); pass(s, 14);
    s.company = { name, industry: str(a, "industry", 10) || "科技", staff: 3, value: capital, listed: false, last: 0 };
    return `🏢 ${name} 注册成立`;
  },
  hire(s, a) {
    const c = s.company ?? fail("先注册公司");
    const n = int(a, "n", -10000, 10000);
    if (n > 0) pay(s, n * 10000);
    c.staff = Math.max(0, c.staff + n);
    return n > 0 ? `招聘 ${n} 人` : `优化 ${-n} 人`;
  },
  fund(s, a) {
    const c = s.company ?? fail("先注册公司");
    const amt = money(a);
    pay(s, amt); c.value += amt;
    return `向公司增资 ${fmt(amt)}`;
  },
  ipo(s) {
    const c = s.company ?? fail("先注册公司");
    if (c.listed) fail("已经上市了");
    if (c.value < 50_000_000 || c.staff < 50) fail("上市门槛：估值 ≥5000 万且员工 ≥50");
    pay(s, 8_000_000); pass(s, 365);
    const raise = Math.round(c.value * 0.6);
    c.listed = true; c.value *= 2.2; s.balance += raise;
    news(s, `🔔 ${c.name} 敲钟上市，套现 ${fmt(raise)}`);
    return `🔔 上市成功！套现 ${fmt(raise)}`;
  },
  sellCompany(s) {
    const c = s.company ?? fail("你没有公司");
    const got = Math.round(c.value * (c.listed ? 0.4 : 0.85));
    s.balance += got; s.company = null; pass(s, 30);
    return `公司已出售，到账 ${fmt(got)}`;
  },

  // ---- 创作与售卖 ----
  create(s, a) {
    const kind = str(a, "kind") === "art" ? "art" : "book";
    const title = str(a, "title", 30) || fail("起个名字");
    const content = kind === "art" ? (typeof a.content === "string" ? a.content : "") : str(a, "content", 3000);
    if (kind === "art" && (!content.startsWith("data:image/") || content.length > 90000)) fail("先画点什么");
    if (kind === "book" && content.length < 20) fail("内容太短啦，至少写 20 个字");
    if (s.works.length >= 24) fail("作品柜满了，先删掉一些");
    const genre = GENRES.includes(str(a, "genre")) ? str(a, "genre") : GENRES[0];
    const variety = kind === "book" ? new Set(content).size / 6 : Math.min(30, content.length / 900);
    const quality = clamp(25 + variety + Math.sqrt(content.length) * (kind === "book" ? 0.8 : 0.05) + rand(25) + (kind === "art" && s.inv.artkit ? 10 : 0), 5, 100);
    const price = Math.max(1, Math.min(1e8, num(a, "price") || (kind === "book" ? 39 : 3000)));
    const w: Work = { id: s.nextId++, kind, title, genre: kind === "art" ? "画作" : genre, content, price, listed: false, sold: 0, earned: 0, quality };
    s.works.unshift(w);
    pass(s, kind === "book" ? 30 : 3); addHappy(s, 6);
    return `${kind === "book" ? "📖" : "🎨"} 《${title}》完成，评分 ${quality}`;
  },
  listWork(s, a) {
    const w = s.works.find((x) => x.id === num(a, "id")) ?? fail("作品不存在");
    if (w.kind === "art") {
      if (w.sold) fail("原作已经卖出");
      const fans = Object.values(s.followers).reduce((x, y) => x + y, 0);
      const fair = (w.quality ** 2) * (0.3 + Math.log10(fans + 10) / 4);
      const chance = Math.max(0.05, Math.min(0.9, fair / w.price));
      pass(s, 7);
      if (Math.random() > chance) return `展出一周没人出价（行情约 ${fmt(fair)}），可以降价或先涨粉`;
      const got = Math.round(w.price * 0.88);
      w.sold = 1; w.earned = got; s.balance += got;
      news(s, `画作《${w.title}》以 ${fmt(w.price)} 成交`);
      return `🖼️ 成交！扣佣金后到账 ${fmt(got)}`;
    }
    w.listed = !w.listed;
    return w.listed ? "已上架，每月自动结算版税" : "已下架";
  },
  deleteWork(s, a) { s.works = s.works.filter((x) => x.id !== num(a, "id")); return "已删除"; },

  // ---- 社交 ----
  post: (s, a) => publish(s, str(a, "app"), str(a, "text", 280)),
  reply: (s, a) => replyPost(s, num(a, "id"), str(a, "text", 140)),
  chat: (s, a) => chat(s, str(a, "contact"), str(a, "text", 200)),
  redPacket: (s, a) => redPacket(s, str(a, "contact"), money(a)),

  // ---- 小游戏与道具 ----
  score(s, a) {
    const game = str(a, "game");
    if (!["snake", "2048", "mines", "memory"].includes(game)) fail("未知游戏");
    if (!hasPC(s)) fail("你需要一台电脑（商城 → 数码）");
    const score = int(a, "score", 0, 1_000_000);
    const norm = game === "snake" ? score * 10 : game === "2048" ? score / 10 : game === "mines" ? score * 300 : score * 20;
    const coins = Math.min(3000, Math.round(norm)) * (hasVip(s, "gamevip") ? 2 : 1);
    s.coins += coins;
    s.scores[game] = Math.max(s.scores[game] || 0, score);
    addHappy(s, coins ? 4 : 1);
    let drop = "";
    if (coins >= 50 && Math.random() < 0.5) {
      const l = LOOT[Math.random() < 0.6 ? rand(2) : Math.random() < 0.8 ? 2 + rand(2) : 4];
      s.loot[l.id] = (s.loot[l.id] || 0) + 1; drop = `，掉落 ${l.icon}${l.name}`;
    }
    return `🎮 获得 ${coins} 游戏币${drop}`;
  },
  lootBuy(s, a) {
    const l = find(LOOT, str(a, "id")), cost = Math.round(lootPrice(s, l.id));
    if (s.coins < cost) fail("游戏币不足");
    s.coins -= cost; s.loot[l.id] = (s.loot[l.id] || 0) + 1;
    return `买到 ${l.icon}${l.name}`;
  },
  lootSell(s, a) {
    const l = find(LOOT, str(a, "id"));
    if (!s.loot[l.id]) fail("背包里没有");
    const got = Math.round(lootPrice(s, l.id) * 0.95);
    s.loot[l.id]--; s.coins += got;
    return `卖出 ${l.name}，+${got} 游戏币`;
  },
  lootBox(s) {
    if (s.coins < 800) fail("开箱需要 800 游戏币");
    s.coins -= 800;
    const r = Math.random();
    const l = LOOT[r < 0.3 ? 0 : r < 0.6 ? 1 : r < 0.8 ? 2 : r < 0.92 ? 3 : r < 0.975 ? 4 : r < 0.996 ? 5 : 6];
    s.loot[l.id] = (s.loot[l.id] || 0) + 1;
    return `📦 开出 [${l.rarity}] ${l.icon}${l.name}`;
  },
  coins(s, a) {
    const amt = Math.floor(money(a));
    if (str(a, "op") === "buy") { pay(s, amt); s.coins += amt; return `充值 ${amt} 游戏币`; }
    if (amt > s.coins) fail("游戏币不足");
    s.coins -= amt; s.balance += Math.floor(amt * 0.9);
    return `提现 ${fmt(Math.floor(amt * 0.9))}（手续费 10%）`;
  },

  // ---- 射击与狩猎 ----
  gunBuy(s, a) {
    const g = find(GUNS, str(a, "id"));
    inCity(s, Object.keys(GUN_CITIES));
    if (!s.licenses[s.city]) fail("先办当地持枪许可");
    if (g.handgun && !s.permits[s.city]) fail("手枪仅限当地居民（先办居留许可）");
    if (s.guns.includes(`${s.city}:${g.id}`)) fail("已经有一支了");
    pay(s, g.price); s.guns.push(`${s.city}:${g.id}`);
    return `已购入${g.name}，登记存放于${here(s).name}（不可跨境携带）`;
  },
  gunSell(s, a) {
    const key = str(a, "key");
    if (!s.guns.includes(key)) fail("没有这支");
    const [city, id] = key.split(":");
    if (city !== s.city) fail(`需到${CITIES[city].name}通过持牌枪店转让`);
    const got = Math.round(find(GUNS, id).price * 0.65);
    s.guns = s.guns.filter((k) => k !== key); s.balance += got;
    return `经持牌枪店合法转让，到账 ${fmt(got)}`;
  },
  range(s) {
    inCity(s, [...Object.keys(GUN_CITIES), "windhoek"]);
    pay(s, 600); addHappy(s, 10); pass(s, 1);
    return `🎯 靶场打了 20 发，命中 ${8 + rand(13)} 发（有教练陪同）`;
  },
  hunt(s, a) {
    const h = HUNTS[s.city]?.find((x) => x.id === str(a, "id")) ?? fail("这里没有这种狩猎");
    const own = s.guns.some((k) => k.startsWith(s.city + ":")) && s.licenses[s.city];
    pay(s, h.fee + (own ? 0 : 3000));
    pass(s, 4); addHappy(s, 12); addHealth(s, 3);
    if (Math.random() > h.rate + (s.inv.camping ? 0.08 : 0)) return "🌲 这次空手而归，风景不错";
    const t = `${h.name}纪念@${Math.round(h.loot * (0.4 + Math.random() * 0.5))}`;
    s.trophies.push(t); s.trophies = s.trophies.slice(-30);
    return `🦌 狩猎成功！带回纪念品，可以出售（估值 ${fmt(Number(t.split("@")[1]))}）`;
  },
  fish(s) {
    inCity(s, ["sanya", "anchorage", "queenstown", "windhoek", "sydney", "hongkong", "tokyo", "dubai"]);
    if (!s.inv.fishing) fail("先买海钓装备");
    pay(s, 500); pass(s, 1); addHappy(s, 9);
    const catchName = pick(["石斑鱼", "金枪鱼", "三文鱼", "旗鱼(拍照放生)", "一只旧靴子"]);
    if (catchName.includes("靴") || catchName.includes("放生")) return `🎣 钓到${catchName}`;
    const v = 200 + rand(catchName === "金枪鱼" ? 20000 : 1500);
    s.trophies.push(`${catchName}@${v}`);
    return `🎣 钓到${catchName}，可卖 ${fmt(v)}`;
  },
  sellTrophy(s, a) {
    const i = int(a, "i", 0, 100), t = s.trophies[i] ?? fail("没有这件");
    const v = Number(t.split("@")[1]);
    s.trophies.splice(i, 1); s.balance += v;
    return `卖出，到账 ${fmt(v)}`;
  },

  // ---- 建国 ----
  found_nation(s, a) {
    if (s.nation) fail("你已经建国了");
    const island = str(a, "island");
    if (!s.islands.includes(island)) fail("建国前先要有一块自己的土地（买岛）");
    const name = str(a, "name", 20) || fail("给国家起名");
    pay(s, 2_000_000); pass(s, 30);
    s.nation = { name, flag: str(a, "flag", 4) || "🏴", gov: str(a, "gov", 10) || "共和制", island, buildings: [], pop: 5, recog: [], un: false };
    news(s, `你宣布「${name}」成立（目前是未获承认的微型国家，岛屿法律上仍属原主权国）`);
    return `${s.nation.flag} ${name} 宣告成立！`;
  },
  build(s, a) {
    const n = nation(s), b = find(BUILDINGS, str(a, "id"));
    if (n.buildings.includes(b.id)) fail("已经建好了");
    pay(s, b.cost); pass(s, 180);
    n.buildings.push(b.id); n.pop += b.pop;
    return `🏗️ ${b.name}建成`;
  },
  diplomacy(s, a) {
    const n = nation(s), ally = str(a, "ally");
    if (!ALLIES.includes(ally)) fail("没有这个国家");
    if (n.recog.includes(ally)) fail("已经建交");
    if (!s.fiction) fail("现实规则：私人买地不转移主权，没有政府会承认。可开启“架空模式”继续外交剧情");
    pay(s, 5_000_000); pass(s, 60);
    if (Math.random() > 0.35 + n.buildings.length * 0.08) return `${ally}暂时婉拒了，多建设再来`;
    n.recog.push(ally);
    return `🤝 与${ally}建交！`;
  },
  joinUN(s) {
    const n = nation(s);
    if (!s.fiction) fail("现实中：需安理会推荐（五常均可否决）+ 联大 2/3 多数。仅靠买岛自立几乎不可能通过。");
    if (n.recog.length < 4 || n.pop < 1000) fail("架空剧情门槛：至少 4 国承认、人口 1000");
    if (n.un) fail("已经是会员国");
    pay(s, 20_000_000); pass(s, 365); n.un = true;
    news(s, `（架空剧情）${n.name}加入联合国！`);
    return "🇺🇳 架空剧情达成：加入联合国！";
  },
  passport(s) {
    const n = nation(s);
    pay(s, 100000); n.pop += 200; addHappy(s, 3); pass(s, 30);
    return "招募了 200 位新居民";
  },
  fiction(s) { s.fiction = !s.fiction; return s.fiction ? "已开启架空模式（剧情虚构，不代表现实）" : "已回到现实规则"; },

  // ---- 生活 ----
  hospital(s) { const cost = s.plans.insurance ? 300 : 3000; pay(s, cost); pass(s, 2); addHealth(s, 40); return `🏥 看病完成（${fmt(cost)}）`; },
  gym(s) { pay(s, 200); addHealth(s, 5); addHappy(s, 2); pass(s, 1); return "💪 练了一天"; },
  degree(s, a) {
    const d = find(DEGREES, str(a, "id"));
    if (s.degrees.includes(d.id)) fail("已经拿到了");
    pay(s, d.price); pass(s, d.days); s.degrees.push(d.id); s.exp += d.exp;
    return `🎓 取得${d.name}，经验 +${d.exp} 个月`;
  },
  date(s) {
    if (!s.love) {
      pay(s, 2000); pass(s, 7);
      s.love = { name: pick(["小雨", "子涵", "Emma", "阿杰", "晓月", "浩然", "Yuki"]), stage: 0, affinity: 20 };
      return `💘 认识了 ${s.love.name}`;
    }
    pay(s, 5000); pass(s, 1);
    s.love.affinity = clamp(s.love.affinity + 8 + rand(12));
    addHappy(s, 8);
    return `和${s.love.name}约会很开心，好感 ${s.love.affinity}`;
  },
  propose(s) {
    const l = s.love ?? fail("先认识一个人");
    if (l.stage >= 2) fail("已经结婚啦");
    if (l.affinity < (l.stage ? 85 : 55)) fail(`好感不够（需要 ${l.stage ? 85 : 55}），多约会。感情用钱买不来`);
    if (l.stage === 0) { l.stage = 1; addHappy(s, 15); return `${l.name}答应和你在一起了 💕`; }
    pay(s, 500000); pass(s, 30); l.stage = 2; addHappy(s, 30);
    return `💒 和${l.name}结婚了！`;
  },
  kid(s) {
    if (s.love?.stage !== 2) fail("先结婚");
    if (s.kids >= 3) fail("已经很热闹了");
    pay(s, 100000); pass(s, 300); s.kids++; addHappy(s, 25);
    return "👶 家里添了新成员";
  },
  pet(s, a) {
    const [icon, name, price] = PETS[int(a, "i", 0, PETS.length - 1)];
    pay(s, price); s.pets.push(icon); addHappy(s, 10);
    return `${icon} 领回了${name}`;
  },
  donate(s, a) {
    const amt = money(a);
    pay(s, amt); s.donated += amt; addHappy(s, Math.min(25, Math.log10(amt + 1) * 3));
    if (amt >= 1e6) news(s, `你向公益机构捐赠 ${fmt(amt)}`);
    return `❤️ 捐出 ${fmt(amt)}`;
  },

  // ---- 百家乐（虚拟货币） ----
  baccarat(s, a) {
    const side = str(a, "side");
    const mult = ({ banker: 1.95, player: 2, tie: 9 } as Record<string, number>)[side] ?? fail("请选择庄/闲/和");
    const bet = Math.floor(money(a, "bet"));
    pay(s, bet);
    let r = round();
    while (s.cheat && r.winner !== side) r = round();
    const payout = r.winner === side ? Math.floor(bet * mult) : r.winner === "tie" ? bet : 0;
    s.balance += payout;
    return { msg: "", data: { ...r, net: payout - bet } };
  },

  // ---- 修改器 ----
  setBalance(s, a) { const v = num(a, "amount"); if (v < 0 || v > 1e15) fail("超出范围"); s.balance = Math.floor(v); return "余额已修改"; },
  maxStats(s) { s.happiness = 100; s.health = 100; return "状态全满"; },
  cheat(s) { s.cheat = !s.cheat; return s.cheat ? "🎯 百家乐压啥中啥：开" : "压啥中啥：关"; },
  rename(s, a) { s.name = str(a, "name", 16) || s.name; return "改好啦"; },
  reset(s) { for (const k of Object.keys(s)) delete (s as Record<string, unknown>)[k]; Object.assign(s, fresh()); return "已重新开始"; },

  // ---- 超级 AI ----
  ai: (s, a) => askAI(s, str(a, "text", 200) || fail("说点什么"), run),
};

export function run(s: State, type: string, args: Args = {}): Result {
  const h = Object.hasOwn(handlers, type) ? handlers[type] : fail("未知操作");
  const r = h(s, args);
  return typeof r === "string" ? { msg: r } : r;
}
