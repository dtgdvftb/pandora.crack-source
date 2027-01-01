"use client";
import { useEffect, useRef, useState } from "react";
import { ALLIES, BUILDINGS, DEGREES, HISTORY, ISLANDS, NPC_RICH, PETS, VIPS } from "@/game/catalog";
import { fmt, hasVip, netWorth } from "@/game/state";
import { Btn, Card, Grid, H, Note, useGame, useTabs } from "./ui";

export function Nation() {
  const { s, go } = useGame();
  const [tab, tabs] = useTabs(["我的国家", "买岛买地", "历史上的领土交易"]);
  const [name, setName] = useState("");
  const [flag, setFlag] = useState("🦅");
  const [gov, setGov] = useState("共和制");
  const [island, setIsland] = useState("");
  const n = s.nation;
  return (
    <>
      {tabs}
      {tab === "买岛买地" && (
        <>
          <Note>现实规则：个人可以在允许外资的国家购买私人岛屿，得到的是土地产权；主权仍属原国家，法律照样适用。个人无法向国家购买领土主权。</Note>
          <Grid>{ISLANDS.map((i) => (
            <Card key={i.id} title={`🏝️ ${i.name}`} sub={`${fmt(i.price)} · 约 ${(i.size / 10000).toLocaleString()} 公顷`}>
              {s.islands.includes(i.id) ? <Btn disabled>✅ 已拥有</Btn> : <Btn type="buyIsland" args={{ id: i.id }} gold onClick={() => go("cases")}>开始收购</Btn>}
            </Card>
          ))}</Grid>
        </>
      )}
      {tab === "历史上的领土交易" && (
        <div className="mt-2 space-y-2">
          {HISTORY.map(([y, t, d]) => <div key={t} className="card"><b className="text-amber-200">{y} · {t}</b><div className="sub">{d}</div></div>)}
          <Note>历史上的成功交割都发生在主权国家之间。</Note>
        </div>
      )}
      {tab === "我的国家" && (!n ? (
        <div className="card mt-3 flex flex-col gap-2">
          <b className="text-amber-200">🏳️ 独立建国（建国费 ¥200 万）</b>
          {!s.islands.length ? <div className="sub">先到“买岛买地”拥有一座岛。</div> : (
            <>
              <input className="input" placeholder="国名" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
              <div className="flex gap-2">
                <select className="input" value={flag} onChange={(e) => setFlag(e.target.value)}>{["🦅", "🐉", "🌊", "⭐", "🌴", "👑", "🦁"].map((f) => <option key={f}>{f}</option>)}</select>
                <select className="input flex-1" value={gov} onChange={(e) => setGov(e.target.value)}>{["共和制", "君主立宪", "直接民主", "公司城邦"].map((f) => <option key={f}>{f}</option>)}</select>
              </div>
              <select className="input" value={island} onChange={(e) => setIsland(e.target.value)}>
                <option value="">选择首都岛屿</option>
                {s.islands.map((id) => <option key={id} value={id}>{ISLANDS.find((i) => i.id === id)?.name}</option>)}
              </select>
              <Btn type="found_nation" args={{ name, flag, gov, island }} gold>宣告成立</Btn>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="card mt-3 text-center">
            <div className="text-5xl">{n.flag}</div>
            <b className="text-xl text-amber-200">{n.name}</b>
            <div className="sub">{n.gov} · 人口 {n.pop.toLocaleString()} · 获承认 {n.recog.length} 国 · {n.un ? "联合国会员（架空）" : "非联合国会员"}</div>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Btn type="passport">招募居民 ¥10万</Btn>
              <Btn type="fiction" gold={s.fiction}>{s.fiction ? "架空模式：开" : "架空模式：关"}</Btn>
              <Btn type="joinUN">申请加入联合国</Btn>
            </div>
          </div>
          <H>🏗️ 国家建设（每月产生收入）</H>
          <Grid>{BUILDINGS.map((b) => (
            <Card key={b.id} title={b.name} sub={`${fmt(b.cost)} · 月收入 ${fmt(b.income)} · 人口+${b.pop}`}>
              <Btn type="build" args={{ id: b.id }} disabled={n.buildings.includes(b.id)}>{n.buildings.includes(b.id) ? "✅ 已建" : "建设"}</Btn>
            </Card>
          ))}</Grid>
          <H>🤝 外交（仅架空模式，对象均为虚构国家）</H>
          <Grid>{ALLIES.map((a) => <Card key={a} title={a} sub={n.recog.includes(a) ? "已建交" : "访问费 ¥500万"}><Btn type="diplomacy" args={{ ally: a }} disabled={n.recog.includes(a)}>建交谈判</Btn></Card>)}</Grid>
        </>
      ))}
    </>
  );
}

export function Vip() {
  const { s } = useGame();
  return (
    <>
      <H>👑 VIP 中心</H>
      <Grid>{VIPS.map((v) => {
        const on = hasVip(s, v.id);
        return (
          <Card key={v.id} title={v.name} sub={<>{fmt(v.price)} / {v.days} 天<br />{v.perk}{on && <><br /><span className="text-emerald-400">剩余 {s.vip[v.id] - s.day} 天</span></>}</>}>
            <Btn type="vip" args={{ id: v.id }} gold={!on}>{on ? "续费" : "开通"}</Btn>
          </Card>
        );
      })}</Grid>
    </>
  );
}

export function Life() {
  const { s } = useGame();
  const [donate, setDonate] = useState("100000");
  const me = netWorth(s);
  const rank = [...NPC_RICH, [`${s.name}（你）`, me] as [string, number]].sort((a, b) => b[1] - a[1]);
  const achievements = [
    ["🏠 有房一族", s.owned.some((a) => a.type === "house")], ["🛫 私人飞机", s.owned.some((a) => a.type === "plane")],
    ["🛥️ 游艇玩家", s.owned.some((a) => a.type === "yacht")], ["🌏 环球签证", Object.keys(s.visas).length >= 4],
    ["🏢 上市公司", !!s.company?.listed], ["🏝️ 岛主", s.islands.length > 0], ["🏳️ 开国元首", !!s.nation],
    ["📖 畅销作家", s.works.some((w) => w.sold >= 10000)], ["📣 百万粉丝", Object.values(s.followers).some((v) => v >= 1e6)],
    ["❤️ 大慈善家", s.donated >= 1e7], ["💍 成家", s.love?.stage === 2], ["💰 十亿身家", me >= 1e9],
  ] as const;
  return (
    <>
      <H>❤️ 健康与生活</H>
      <Grid>
        <Card title="休息一天" sub="健康+8 快乐+3"><Btn type="rest">睡觉</Btn></Card>
        <Card title="健身房" sub="¥200 · 健康+5"><Btn type="gym">锻炼</Btn></Card>
        <Card title="医院" sub={s.plans.insurance ? "有医疗险 · ¥300" : "¥3,000 · 健康+40"}><Btn type="hospital">就诊</Btn></Card>
      </Grid>
      <H>💕 感情与家庭</H>
      <Card title={s.love ? `${s.love.name} · ${["暧昧中", "恋人", "配偶"][s.love.stage]} · 好感 ${s.love.affinity}` : "单身"} sub={`孩子 ${s.kids} 个（每月养育 ¥1.5万/个）`}>
        <Btn type="date">{s.love ? "约会 ¥5000" : "去社交 ¥2000"}</Btn>
        {s.love && s.love.stage < 2 && <Btn type="propose" gold>{s.love.stage ? "求婚（婚礼¥50万）" : "表白"}</Btn>}
        {s.love?.stage === 2 && <Btn type="kid">生育/领养</Btn>}
      </Card>
      <H>🐾 宠物 {s.pets.join("")}</H>
      <Grid>{PETS.map(([icon, name, price], i) => <Card key={name} title={`${icon} ${name}`} sub={`${fmt(price)} · 每月 ¥2000`}><Btn type="pet" args={{ i }}>带回家</Btn></Card>)}</Grid>
      <H>🎓 进修</H>
      <Grid>{DEGREES.map((d) => <Card key={d.id} title={d.name} sub={`${fmt(d.price)} · ${d.days} 天 · 经验+${d.exp}月`}><Btn type="degree" args={{ id: d.id }} disabled={s.degrees.includes(d.id)}>{s.degrees.includes(d.id) ? "✅" : "报读"}</Btn></Card>)}</Grid>
      <H>🎗️ 慈善（累计 {fmt(s.donated)}）</H>
      <div className="card flex gap-2"><input className="input flex-1" type="number" value={donate} onChange={(e) => setDonate(e.target.value)} /><Btn type="donate" args={{ amount: Number(donate) }} gold>捐款</Btn></div>
      <H>🏆 富豪榜（虚构人物）</H>
      <div className="card space-y-1 text-sm">{rank.map(([n, v], i) => <div key={n} className={`flex justify-between ${n.endsWith("（你）") ? "font-bold text-amber-300" : ""}`}><span>{i + 1}. {n}</span><span>{fmt(v)}</span></div>)}</div>
      <H>🎖️ 成就</H>
      <div className="flex flex-wrap gap-1.5">{achievements.map(([t, ok]) => <span key={t} className={`rounded-full border px-3 py-1 text-sm ${ok ? "border-amber-400 bg-amber-400/20" : "border-white/10 opacity-40"}`}>{t}</span>)}</div>
    </>
  );
}

export function Assistant() {
  const { s, act, busy } = useGame();
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [s.ai]);
  const send = async (text: string) => { if (await act("ai", { text }, true)) setQ(""); };
  return (
    <>
      <H>🤖 超级 AI</H>
      <Note>游戏内模拟 AI：按规则理解指令并直接替你操作，不联网。</Note>
      <div ref={box} className="card flex h-[46vh] flex-col gap-2 overflow-y-auto">
        {s.ai.map((m, i) => <div key={i} className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${m.me ? "self-end bg-amber-700/60" : "self-start bg-white/10"}`}>{m.text}</div>)}
      </div>
      <div className="my-2 flex flex-wrap gap-1.5">{["我现在该做什么", "我有多少钱", "买100万比特币", "买服务器", "解决卡住", "继续办理", "带我去东京", "发帖 今天又是富有的一天"].map((t) => <button key={t} className="btn text-xs" disabled={busy} onClick={() => send(t)}>{t}</button>)}</div>
      <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); if (q.trim()) send(q); }}>
        <input className="input flex-1" value={q} maxLength={200} onChange={(e) => setQ(e.target.value)} placeholder="对 AI 下指令或提问…" />
        <button className="btn btn-gold" disabled={busy || !q.trim()}>发送</button>
      </form>
    </>
  );
}

export function Settings() {
  const { s } = useGame();
  const [bal, setBal] = useState("1000000000");
  const [name, setName] = useState(s.name);
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <H>🔧 修改器 & 存档</H>
      <Note>进度自动保存在服务器数据库（本浏览器的玩家编号对应一份存档）。</Note>
      <div className="card space-y-3">
        <div className="flex flex-wrap gap-2"><input className="input" type="number" value={bal} onChange={(e) => setBal(e.target.value)} /><Btn type="setBalance" args={{ amount: Number(bal) }}>设置余额</Btn></div>
        <div className="flex flex-wrap gap-2"><input className="input" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} /><Btn type="rename" args={{ name }}>改昵称</Btn></div>
        <div className="flex flex-wrap gap-2">
          <Btn type="maxStats">快乐健康全满</Btn>
          <Btn type="cheat" gold={s.cheat}>百家乐压啥中啥：{s.cheat ? "开" : "关"}</Btn>
          <Btn type="help">向家里求助</Btn>
          {confirm ? <Btn type="reset" gold onClick={() => setConfirm(false)}>确认清空重来！</Btn> : <Btn onClick={() => setConfirm(true)}>🗑️ 重新开始</Btn>}
        </div>
      </div>
      <Note>价格、税费与规则参考现实并大幅简化，行情为模拟数据，仅供游戏，不构成任何办理或投资建议。现实办事请以官方为准。</Note>
    </>
  );
}
