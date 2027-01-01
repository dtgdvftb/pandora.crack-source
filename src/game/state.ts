import { CITIES, UPKEEP } from "./world";
import { BUILDINGS, GOODS, LOOT, MARKET, PLANS } from "./catalog";

export type Asset = { id: number; type: string; city: string; name: string; price: number; value: number };
export type Case = { id: string; type: string; city: string; item: string; i: number; lv: number; stuck: string; asked: boolean };
export type Work = { id: number; kind: "book" | "art"; title: string; genre: string; content: string; price: number; listed: boolean; sold: number; earned: number; quality: number };
export type Post = { id: number; app: string; text: string; day: number; likes: number; views: number; income: number; comments: { who: string; text: string }[] };
export type Msg = { me: boolean; who: string; text: string };

export type State = {
  name: string; balance: number; happiness: number; health: number; city: string; day: number; exp: number; social: number; nextId: number;
  visas: Record<string, boolean>; permits: Record<string, boolean>; owned: Asset[]; cases: Case[];
  inv: Record<string, number>; plans: Record<string, boolean>; vip: Record<string, number>;
  prices: Record<string, number>; history: Record<string, number[]>; hold: Record<string, { qty: number; cost: number }>;
  deposit: number; loan: number;
  company: null | { name: string; industry: string; staff: number; value: number; listed: boolean; last: number };
  works: Work[]; posts: Post[]; followers: Record<string, number>; chats: Record<string, Msg[]>;
  loot: Record<string, number>; lootPrices: Record<string, number>; coins: number; scores: Record<string, number>;
  guns: string[]; licenses: Record<string, boolean>; trophies: string[];
  islands: string[]; nation: null | { name: string; flag: string; gov: string; island: string; buildings: string[]; pop: number; recog: string[]; un: boolean };
  fiction: boolean; cheat: boolean;
  love: null | { name: string; stage: number; affinity: number }; kids: number; pets: string[]; degrees: string[]; donated: number;
  ai: Msg[]; news: string[];
};

export class Fail extends Error {}
export const fail = (m: string): never => { throw new Fail(m); };
export const fmt = (n: number) => {
  const a = Math.abs(n), s = n < 0 ? "-" : "";
  if (a >= 1e12) return `${s}¥${(a / 1e12).toFixed(2)}万亿`;
  if (a >= 1e8) return `${s}¥${(a / 1e8).toFixed(2)}亿`;
  return `${s}¥${a < 100 && a % 1 ? a.toFixed(2) : Math.round(a).toLocaleString("zh-CN")}`;
};
export const rand = (n: number) => Math.floor(Math.random() * n);
export const pick = <T,>(a: readonly T[]) => a[rand(a.length)];
export const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));
export const here = (s: State) => CITIES[s.city];
export const hasVip = (s: State, id: string) => (s.vip[id] ?? -1) > s.day;
export const addHappy = (s: State, n: number) => { s.happiness = clamp(s.happiness + n); };
export const addHealth = (s: State, n: number) => { s.health = clamp(s.health + n); };
export const news = (s: State, t: string) => { s.news = [`第${s.day + 1}天 · ${t}`, ...s.news].slice(0, 30); };
export const pay = (s: State, n: number) => {
  if (!(n >= 0) || !Number.isFinite(n)) fail("金额无效");
  if (n > s.balance) fail(`余额不足，需要 ${fmt(n)}`);
  s.balance -= n;
};
export const online = (s: State) => !!s.inv.phone && (s.plans.sim || s.plans.fiber || (s.inv.starlink && s.city !== "shanghai" && s.city !== "sanya"));
export const hasPC = (s: State) => !!(s.inv.laptop || s.inv.gamingpc);

export function serverIncome(s: State) {
  let compute = 0, watts = 0;
  for (const g of GOODS) {
    const q = s.inv[g.id] || 0;
    if (g.compute && q) { compute += g.compute * q; watts += (g.power || 0) * q; }
  }
  if (!s.plans.fiber && !s.plans.dedicated) return { compute, gross: 0, power: 0, net: 0 };
  const bonus = 1 + (s.inv.router ? 0.05 : 0) + (s.plans.dedicated ? 0.15 : 0);
  const gross = Math.round(compute * bonus);
  const power = Math.round((watts * 24 * 30 / 1000) * 0.8);
  return { compute, gross, power, net: gross - power };
}
export function lootPrice(s: State, id: string) { return s.lootPrices[id] ?? LOOT.find((l) => l.id === id)!.base; }

export function netWorth(s: State) {
  let n = s.balance + s.deposit - s.loan;
  for (const a of s.owned) n += a.value;
  for (const m of MARKET) n += (s.hold[m.sym]?.qty || 0) * s.prices[m.sym];
  for (const g of GOODS) n += (s.inv[g.id] || 0) * g.price * (g.resale || 0);
  if (s.company) n += s.company.value;
  return Math.round(n);
}

export function fresh(): State {
  const prices: State["prices"] = {}, history: State["history"] = {};
  for (const m of MARKET) {
    let p = m.base;
    const h = [p];
    for (let i = 0; i < 29; i++) { p = p / (1 + (Math.random() - 0.5) * m.vol * 2); h.unshift(p); }
    prices[m.sym] = m.base; history[m.sym] = h;
  }
  return {
    name: "大富豪", balance: 100_000_000, happiness: 70, health: 90, city: "hongkong", day: 0, exp: 0, social: 0, nextId: 1,
    visas: {}, permits: {}, owned: [], cases: [],
    inv: { phone: 1 }, plans: { sim: true }, vip: {},
    prices, history, hold: {}, deposit: 0, loan: 0, company: null,
    works: [], posts: [], followers: { x: 12, moments: 88, douyin: 0, kuaishou: 0, bili: 0 }, chats: {},
    loot: { potion: 3, sword: 1 }, lootPrices: {}, coins: 500, scores: {},
    guns: [], licenses: {}, trophies: [], islands: [], nation: null, fiction: false, cheat: false,
    love: null, kids: 0, pets: [], degrees: [], donated: 0,
    ai: [{ me: false, who: "超级AI", text: "老板好！我是超级 AI。直接用大白话下指令就行，例如：\n“买10万比特币”“带我去东京”“发帖 今天心情不错”“买服务器”“我现在该做什么”" }],
    news: ["第1天 · 你带着 1 亿元来到香港，富豪生活开始了。"],
  };
}

function walkPrices(s: State, step: number) {
  for (const m of MARKET) {
    const shock = (Math.random() + Math.random() + Math.random() - 1.5) * 2 * m.vol * Math.sqrt(step);
    let p = s.prices[m.sym] * Math.max(0.4, 1 + m.drift * step + shock);
    // 轻度均值回归，防止价格跑飞
    p *= Math.pow(m.base / p, 0.004 * step);
    s.prices[m.sym] = p;
    s.history[m.sym] = [...s.history[m.sym], p].slice(-30);
    if (s.hold[m.sym]?.qty && Math.abs(shock) > m.vol * 2.2 * Math.sqrt(step))
      news(s, `${m.name}${shock > 0 ? "暴涨" : "暴跌"}，幅度约 ${Math.round(Math.abs(shock) * 100)}%`);
  }
  for (const l of LOOT) {
    const p = lootPrice(s, l.id) * (1 + (Math.random() - 0.5) * 0.12 * Math.sqrt(step));
    s.lootPrices[l.id] = Math.max(l.base * 0.4, Math.min(l.base * 4, p));
  }
}

function monthly(s: State) {
  let delta = 0;
  for (const a of s.owned) {
    const drift = a.type === "house" ? 0.003 : a.type === "painting" || a.type === "antique" ? 0.006 : a.type === "watch" ? 0.002 : -0.008;
    a.value = Math.max(a.price * 0.2, a.value * (1 + drift + (Math.random() - 0.5) * 0.02));
    delta += a.value * (UPKEEP[a.type] || 0);
  }
  for (const p of PLANS) if (s.plans[p.id]) delta -= p.monthly;
  if (s.plans.streaming) addHappy(s, 5);
  if (s.plans.butler) { addHappy(s, 15); addHealth(s, 15); }
  delta += serverIncome(s).net;
  delta += s.deposit * 0.0018;
  s.loan *= 1.004;
  if (s.company) {
    const c = s.company;
    const profit = Math.round(c.value * (Math.random() * 0.09 - 0.025) + c.staff * (Math.random() * 16000 - 4000));
    c.last = profit;
    c.value = Math.max(0, c.value + profit * 3);
    delta += c.listed ? profit * 0.4 : profit;
  }
  for (const w of s.works) {
    if (w.kind !== "book" || !w.listed) continue;
    const fans = Object.values(s.followers).reduce((a, b) => a + b, 0);
    const heat = (w.quality / 100) ** 2 * (50 + Math.sqrt(fans) * 20) * (w.price > 80 ? 80 / w.price : 1);
    const n = Math.round(heat * (0.5 + Math.random()));
    const got = Math.round(n * w.price * 0.6);
    w.sold += n; w.earned += got; delta += got;
  }
  if (s.nation) {
    const income = s.nation.buildings.reduce((a, id) => a + (BUILDINGS.find((b) => b.id === id)?.income || 0), 0);
    delta += income * (1 + s.nation.recog.length * 0.1) + s.nation.pop * 800;
    s.nation.pop += Math.round(s.nation.buildings.length * (2 + Math.random() * 8));
  }
  if (s.kids) delta -= s.kids * 15000;
  delta -= s.pets.length * 2000;
  s.balance += Math.round(delta);
  if (s.balance < 0) { s.loan -= s.balance; s.balance = 0; news(s, "现金不足，缺口已自动记为银行贷款"); }
}

export function pass(s: State, days: number) {
  let left = Math.min(Math.max(0, Math.round(days)), 1500);
  while (left > 0) {
    const step = left > 90 ? 7 : 1;
    const before = Math.floor(s.day / 30);
    s.day += step; left -= step;
    walkPrices(s, step);
    if (Math.floor(s.day / 30) > before) monthly(s);
  }
}

export const fare = (s: State, to: string) => {
  const rad = Math.PI / 180, [a, b] = here(s).at, [c, d] = CITIES[to].at;
  const h = Math.sin((c - a) * rad / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin((d - b) * rad / 2) ** 2;
  const base = Math.round((600 + 12742 * Math.asin(Math.sqrt(h)) * 0.42) / 10) * 10;
  return hasVip(s, "lounge") ? Math.round(base * 0.6) : base;
};
export const canEnter = (s: State, id: string) => {
  const v = CITIES[id].visa;
  return !v || !!s.visas[v] || !!s.permits[id];
};
