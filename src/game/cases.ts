// 多步办事流程：签证、工作许可、购房购车购物、持枪许可、买岛
import { CITIES, SNAGS, TYPES, VISAS } from "./world";
import { GUN_CITIES, GUN_RESIDENT, ISLANDS } from "./catalog";
import { addHappy, Case, fail, fmt, hasVip, news, pass, pay, State } from "./state";

type Step = { title: string; who: string; fee: number; days: number; risk: number; snag: string };
const S = (title: string, who: string, fee: number, days: number, risk = 0, snag = "docs"): Step => ({ title, who, fee, days, risk, snag });

export function plan(c: Case, s: State): { name: string; steps: Step[] } {
  const city = CITIES[c.city];
  if (c.type === "visa") {
    const [name, fee, days] = VISAS[c.item];
    return { name, steps: [
      S("准备护照、流水、在职证明", "自己 + 银行柜台", 100, 3, .15),
      S("递交申请、录指纹", "签证中心窗口", fee, 2, .15),
      S(c.item === "us" ? "领事面签" : "使领馆审核", c.item === "us" ? "签证官" : "审核官", 0, days, c.item === "us" ? .2 : .08, "refused"),
      S("领取护照签证", "快递/自取", 30, 2)] };
  }
  if (c.type === "permit") {
    return { name: `${city.name}工作/居留许可`, steps: [
      S("投简历、面试拿聘书", "招聘顾问", 0, 30, .25),
      S("雇主担保递交", "公司 HR", 2000, 10, .2),
      S("移民部门审批", "移民局审批官", 3000, c.city === "newyork" ? 180 : 40, c.city === "newyork" ? .65 : .15, "refused"),
      S("体检、领取居留/工作证", "移民局窗口", 800, 7)] };
  }
  if (c.type === "gun") {
    return { name: `${city.name}持枪许可`, steps: GUN_CITIES[c.city].steps.map(([t, who, fee, days, risk]) => S(t, who, fee, days, risk, "docs")) };
  }
  if (c.type === "island") {
    const is = ISLANDS.find((i) => i.id === c.item)!;
    return { name: `购买${is.name}`, steps: [
      S("聘请岛屿经纪、实地考察", "私人岛屿经纪", 200000, 20, .1, "seller"),
      S("产权尽职调查", "当地律师", 300000, 30, .25, "eligibility"),
      S("外国投资与环评审批", "政府主管部门", 100000, 90, .25, "docs"),
      S("资金来源审查", "银行合规", 5000, 10, .2, "funds"),
      S("付款过户（取得土地产权，不等于主权）", "律师监管账户", Math.round(is.price * 1.05), 7)] };
  }
  const i = TYPES.indexOf(c.type), [name, price] = city.goods[i];
  const done = (who: string, rate = 0) => S(`付清全款${rate ? "及税费佣金" : ""}，交割`, who, Math.round(price * (1 + rate)), 3);
  let steps: Step[];
  if (c.type === "house") {
    let [tax] = city.home;
    const agent = city.home[1];
    if (c.city === "london" && s.owned.some((a) => a.type === "house")) tax += .05;
    steps = [
      S("核查购房资格", c.city === "shanghai" ? "房地产交易中心" : c.city === "sydney" ? "外国投资审批(FIRB)" : "过户律师", c.city === "sydney" ? 70000 : 0, 7, .15, "eligibility"),
      S("看房、议价、下意向", "持牌房产经纪", 0, 14, .25, "seller"),
      S("签约", c.city === "paris" || c.city === "rome" ? "公证人" : "签约律师", 15000, 7, .1),
      S("资金来源与汇款审查", "银行合规", 500, 10, c.city === "shanghai" ? .15 : .4, "funds"),
      done("过户登记处", tax + agent)];
  } else if (c.type === "car") {
    steps = [S("选车、试驾、订车", "4S 店销售", 0, 5, .1, "seller"), S("驾照换领与身份登记", "车管部门", 500, 10, .2)];
    if (c.city === "shanghai") steps.push(S("沪牌拍卖（含牌费）", "拍卖中心", 95000, 30, .85, "bid"));
    if (c.city === "singapore") steps.push(S("竞投拥车证 COE（10 年）", "陆交局投标", 620000, 14, .35, "bid"));
    if (c.city === "tokyo") steps.push(S("办车库证明", "辖区警察署", 200, 7, .2));
    steps.push(done("经销商财务", c.city === "hongkong" ? .6 : .1));
  } else if (c.type === "watch") {
    steps = [S("到店登记选款", "专柜销售", 0, 1, .55, "queue"), S("验货付款，带走保卡", "专柜收银", Math.round(price), 1)];
  } else if (c.type === "painting" || c.type === "antique") {
    steps = [
      S("注册竞买、交手续费", "拍卖行客服", 2000, 3, .1),
      S("预展看货与鉴定", "鉴定专家", 3000, 7, .35, "fake"),
      S("竞拍落槌", "拍卖官", 0, 1, .35, "seller"),
      ...(c.type === "antique" ? [S("文物来源与出境许可", "文物主管部门", 1000, 20, .25)] : []),
      done("拍卖行结算部", .25)];
  } else {
    const plane = c.type === "plane";
    steps = [
      S("聘请经纪、锁定标的", plane ? "公务机经纪" : "游艇经纪", 50000, 14, .15, "seller"),
      S(plane ? "适航与记录检查" : "上排验船与试航", plane ? "适航工程师" : "验船师", 80000, 14, .35, "survey"),
      S(plane ? "注册国籍、签托管运营" : "办船籍、租泊位", plane ? "航空管理局与托管公司" : "海事处与游艇会", 100000, 30, .25),
      S("资金合规审查", "银行合规", 2000, 10, .3, "funds"),
      done("律师监管账户", .05)];
  }
  return { name, steps };
}

export function blocked(c: Case, s: State): string {
  if (c.type === "visa") return s.balance < VISAS[c.item][3] && c.i < 2 ? `流水不足：存款需达到 ${fmt(VISAS[c.item][3])}` : "";
  if (c.city !== state_city(s)) return `需本人到场，请先前往${CITIES[c.city].name}`;
  if (c.type === "house" && c.city === "shanghai" && s.social < 12) return `上海社保仅 ${s.social}/12 个月，先在上海工作`;
  if (c.type === "car" && c.city === "shanghai" && s.social < 36) return `非沪籍拍沪牌需连续社保 36 个月（现 ${s.social}）`;
  if (c.type === "car" && !["shanghai", "hongkong", "sanya"].includes(c.city) && !s.permits[c.city]) return "游客无法上牌：先办好当地工作/居留许可";
  if (c.type === "gun" && GUN_RESIDENT.includes(c.city) && !s.permits[c.city]) return "需要当地居留许可（到“工作”里办理）";
  return "";
}
const state_city = (s: State) => s.city;

export function openCase(s: State, type: string, item: string) {
  const id = type === "visa" ? `visa:${item}` : type === "island" ? `island:${item}` : `${type}:${s.city}`;
  if (type === "visa" && s.visas[item]) fail("你已经有这个签证了");
  if (type === "permit" && s.permits[s.city]) fail("已经有当地许可了");
  if (type === "gun" && s.licenses[s.city]) fail("已经有当地持枪许可了");
  if (type === "island" && s.islands.includes(item)) fail("这座岛已经是你的了");
  if (s.cases.some((c) => c.id === id)) return id;
  s.cases.push({ id, type, city: s.city, item, i: 0, lv: 0, stuck: "", asked: false });
  return id;
}

function finish(s: State, c: Case) {
  const { name } = plan(c, s);
  if (c.type === "visa") s.visas[c.item] = true;
  else if (c.type === "permit") s.permits[c.city] = true;
  else if (c.type === "gun") s.licenses[c.city] = true;
  else if (c.type === "island") s.islands.push(c.item);
  else {
    const price = CITIES[c.city].goods[TYPES.indexOf(c.type)][1];
    s.owned.push({ id: s.nextId++, type: c.type, city: c.city, name, price, value: price });
  }
  s.cases = s.cases.filter((x) => x !== c);
  addHappy(s, ["visa", "permit", "gun"].includes(c.type) ? 8 : 20);
  news(s, `🎉 办成了：${name}`);
  return `🎉 办成了：${name}`;
}

const helper = (c: Case) => SNAGS[c.stuck][1][c.lv];
export const helperFor = helper;

export function advice(s: State, c: Case) {
  const [who, what, fee, days, rate] = helper(c);
  c.asked = true;
  return `【${plan(c, s).name}】${SNAGS[c.stuck][0]}。\n👉 找：${who}\n怎么做：${what}\n费用 ${fee ? fmt(fee) : "免费"}，约 ${days} 天，把握${rate >= .9 ? "很大" : rate >= .6 ? "较大" : "一般"}。`;
}

const find = (s: State, id: string) => s.cases.find((c) => c.id === id) ?? fail("这件事不存在了");
const speed = (s: State, d: number) => (hasVip(s, "black") ? Math.ceil(d / 2) : d);

export function stepCase(s: State, id: string): string {
  const c = find(s, id);
  if (c.stuck) fail("这一步卡住了，先解决问题");
  const why = blocked(c, s);
  if (why) fail(why);
  const { steps } = plan(c, s), step = steps[c.i];
  pay(s, step.fee);
  pass(s, speed(s, step.days));
  const risk = hasVip(s, "black") ? step.risk / 2 : step.risk;
  if (Math.random() < risk) {
    c.stuck = step.snag; c.lv = 0; c.asked = false;
    return `⚠️ ${SNAGS[step.snag][0]}`;
  }
  c.i++;
  return c.i >= steps.length ? finish(s, c) : `✅ ${step.title} 完成`;
}

export function solveCase(s: State, id: string): string {
  const c = find(s, id);
  if (!c.stuck) fail("没有卡住");
  const why = blocked(c, s);
  if (why) fail(why);
  const [who, , fee, days, rate] = helper(c);
  pay(s, fee);
  pass(s, speed(s, days));
  if (Math.random() < rate) {
    c.stuck = ""; c.i++;
    return c.i >= plan(c, s).steps.length ? finish(s, c) : "✅ 问题解决，进入下一步";
  }
  c.lv = Math.min(c.lv + 1, SNAGS[c.stuck][1].length - 1);
  c.asked = false;
  return `❌ ${who}没能解决，换下一层帮手`;
}

/** 超级 AI 尊享版：自动推进到办成为止 */
export function autoCase(s: State, id: string): string {
  if (!hasVip(s, "aivip")) fail("一键办妥需要开通「超级 AI 尊享版」（VIP 页）");
  for (let n = 0; n < 60; n++) {
    const c = s.cases.find((x) => x.id === id);
    if (!c) return "🤖 已全部办妥！";
    if (c.stuck) solveCase(s, id); else stepCase(s, id);
  }
  return "🤖 推进了很多步，还剩一点，再点一次";
}
