"use client";
import { useState } from "react";
import { CITIES, ICONS, SNAGS, TYPES, UPKEEP } from "@/game/world";
import { GOODS, ISLANDS, MARKET, PLANS } from "@/game/catalog";
import { fmt, netWorth, serverIncome } from "@/game/state";
import { blocked, helperFor, plan } from "@/game/cases";
import { Btn, Card, Grid, H, Note, useGame, useTabs } from "./ui";

export function Shop() {
  const { s, go } = useGame();
  const cats = [...new Set(GOODS.map((g) => g.cat)), "会员套餐"];
  const [tab, tabs] = useTabs([...cats, "房车奢品", "我的物品"]);
  const city = CITIES[s.city];
  return (
    <>
      {tabs}
      {cats.includes(tab) && tab !== "会员套餐" && (
        <div className="mt-2"><Grid>
          {GOODS.filter((g) => g.cat === tab).map((g) => (
            <Card key={g.id} title={g.name} sub={<>
              {fmt(g.price)}{g.joy ? ` · 快乐+${g.joy}` : ""}{g.health ? ` · 健康${g.health > 0 ? "+" : ""}${g.health}` : ""}
              {g.compute ? <><br />月收入约 {fmt(g.compute)} · 电费 {fmt((g.power! * 24 * 30 / 1000) * 0.8)}</> : null}
              {g.note ? <><br />{g.note}</> : null}
              {s.inv[g.id] ? <><br />已拥有 ×{s.inv[g.id]}</> : null}
            </>}>
              <Btn type="buyGood" args={{ id: g.id, qty: 1 }} gold>购买</Btn>
              {!g.consume && g.cat === "服务器" && <Btn type="buyGood" args={{ id: g.id, qty: 10 }}>×10</Btn>}
            </Card>
          ))}
        </Grid></div>
      )}
      {(tab === "网络" || tab === "会员套餐" || tab === "服务器") && (
        <>
          <H>📶 月付套餐与服务</H>
          <Grid>{PLANS.map((p) => (
            <Card key={p.id} title={p.name} sub={`${fmt(p.monthly)}/月 · ${p.note}`}>
              <Btn type="plan" args={{ id: p.id }} gold={!s.plans[p.id]}>{s.plans[p.id] ? "退订" : "开通"}</Btn>
            </Card>
          ))}</Grid>
        </>
      )}
      {tab === "服务器" && (() => { const i = serverIncome(s); return <Note>当前算力月收入 {fmt(i.gross)} − 电费 {fmt(i.power)} = {fmt(i.net)}。需开通宽带或专线才有收益。</Note>; })()}
      {tab === "房车奢品" && (
        <>
          <H>🏙️ {city.name}大宗资产</H>
          <Grid>{TYPES.map((type, i) => {
            const [name, price] = city.goods[i];
            const active = s.cases.some((c) => c.id === `${type}:${s.city}`);
            return (
              <Card key={type} title={`${ICONS[type]} ${name}`} sub={`参考价 ${fmt(price)}（税费另计）`}>
                {active ? <Btn onClick={() => go("cases")}>查看进度</Btn> : <Btn type="buyAsset" args={{ type }} onClick={() => go("cases")} gold>开始办理</Btn>}
              </Card>
            );
          })}</Grid>
          <Note>{city.home[2]}</Note>
        </>
      )}
      {tab === "我的物品" && <Assets />}
    </>
  );
}

export function Assets() {
  const { s } = useGame();
  const items = GOODS.filter((g) => s.inv[g.id]);
  return (
    <>
      <H>🏘️ 固定资产（{s.owned.length}）</H>
      <Grid>{s.owned.map((a) => {
        const m = Math.round(a.value * (UPKEEP[a.type] || 0));
        return (
          <Card key={a.id} title={`${ICONS[a.type]} ${a.name}`} sub={<>{CITIES[a.city].name}<br />买价 {fmt(a.price)} · 现值 {fmt(a.value)}{m ? <><br />每月{m > 0 ? "租金 +" : "养护 -"}{fmt(Math.abs(m))}</> : null}</>}>
            <Btn type="sellAsset" args={{ id: a.id }}>出售</Btn>
          </Card>
        );
      })}</Grid>
      {!s.owned.length && <Note>暂无。房车、名表、字画、飞机游艇都在“房车奢品”里买。</Note>}
      {s.islands.length > 0 && <Note>🏝️ 岛屿：{s.islands.map((id) => ISLANDS.find((i) => i.id === id)?.name).join("、")}</Note>}
      <H>📦 物品（可二手转卖）</H>
      <Grid>{items.map((g) => (
        <Card key={g.id} title={`${g.name} ×${s.inv[g.id]}`} sub={g.resale ? `二手价 ${fmt(g.price * g.resale)}` : "不可转卖"}>
          {!!g.resale && <Btn type="sellGood" args={{ id: g.id, qty: 1 }}>卖 1 件</Btn>}
        </Card>
      ))}</Grid>
    </>
  );
}

export function Cases() {
  const { s } = useGame();
  return (
    <>
      <H>🗂️ 进行中的事</H>
      {!s.cases.length && <Note>暂无。签证、许可、买房买车、买岛都在这里一步步推进。放弃时已付费用不退。</Note>}
      <div className="space-y-2">
        {s.cases.map((c) => {
          const { name, steps } = plan(c, s), step = steps[c.i], why = blocked(c, s);
          const h = c.stuck ? helperFor(c) : null;
          return (
            <div key={c.id} className={`card ${c.stuck ? "border-red-400/70" : ""}`}>
              <b className="text-amber-200">{ICONS[c.type]} {name}</b>
              <div className="sub">{CITIES[c.city].name} · 第 {c.i + 1}/{steps.length} 步：{step.title}</div>
              <div className="my-1 h-1.5 overflow-hidden rounded bg-white/10"><div className="h-full bg-amber-400" style={{ width: `${(c.i / steps.length) * 100}%` }} /></div>
              <div className="text-sm">{c.stuck ? `⚠️ ${SNAGS[c.stuck][0]}` : `找：${step.who} · ${step.fee ? fmt(step.fee) : "免费"} · 约 ${step.days} 天`}</div>
              {h && c.asked && <div className="sub mt-1 rounded-lg bg-white/5 p-2">👉 找{h[0]}：{h[1]}（{h[2] ? fmt(h[2]) : "免费"}，约 {h[3]} 天）</div>}
              {why && <div className="sub">🔒 {why}</div>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {!c.stuck ? <Btn type="step" args={{ id: c.id }} gold disabled={!!why}>办理</Btn>
                  : c.asked ? <Btn type="solve" args={{ id: c.id }} gold disabled={!!why}>找{h![0]}</Btn>
                    : <Btn type="ask" args={{ id: c.id }} gold>🤖 问 AI 找谁</Btn>}
                <Btn type="auto" args={{ id: c.id }}>⚡AI 一键办妥</Btn>
                <Btn type="drop" args={{ id: c.id }}>放弃</Btn>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Spark({ data }: { data: number[] }) {
  const min = Math.min(...data), max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${28 - ((v - min) / (max - min || 1)) * 26}`).join(" ");
  return <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-8 w-full"><polyline points={pts} fill="none" stroke={data[data.length - 1] >= data[0] ? "#f87171" : "#34d399"} strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></svg>;
}

export function Invest() {
  const { s } = useGame();
  const [tab, tabs] = useTabs(["行情", "银行", "公司"]);
  const [amt, setAmt] = useState("1000000");
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("AI 科技");
  const c = s.company;
  return (
    <>
      {tabs}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input className="input w-40" type="number" value={amt} onChange={(e) => setAmt(e.target.value)} aria-label="金额" />
        {[10000, 1000000, 10000000].map((v) => <button key={v} className="btn" onClick={() => setAmt(String(v))}>{fmt(v)}</button>)}
      </div>
      {tab === "行情" && (
        <>
          <Note>模拟行情（非真实价格，不构成投资建议）。涨红跌绿，时间推进才会波动。</Note>
          <div className="mb-2 flex gap-2"><Btn type="wait" args={{ days: 1 }}>下一天</Btn><Btn type="wait" args={{ days: 30 }}>过一个月</Btn></div>
          <div className="grid gap-2 sm:grid-cols-2">
            {MARKET.map((m) => {
              const p = s.prices[m.sym], hist = s.history[m.sym], h = s.hold[m.sym];
              const chg = (p / hist[hist.length - 2] - 1) * 100;
              const val = (h?.qty || 0) * p;
              return (
                <div key={m.sym} className="card">
                  <div className="flex justify-between gap-2"><b className="text-amber-200">{m.name} <span className="sub">{m.kind}</span></b><span className={chg >= 0 ? "text-red-400" : "text-emerald-400"}>{fmt(p)} {chg >= 0 ? "+" : ""}{chg.toFixed(1)}%</span></div>
                  <Spark data={hist} />
                  {h && <div className="sub">持仓 {fmt(val)} · 盈亏 <span className={val >= h.cost ? "text-red-400" : "text-emerald-400"}>{fmt(val - h.cost)}</span></div>}
                  <div className="mt-1 flex gap-1.5">
                    <Btn type="buyStock" args={{ sym: m.sym, amount: Number(amt) }} gold>买入</Btn>
                    <Btn type="sellStock" args={{ sym: m.sym, pct: 50 }} disabled={!h}>卖一半</Btn>
                    <Btn type="sellStock" args={{ sym: m.sym, pct: 100 }} disabled={!h}>清仓</Btn>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
      {tab === "银行" && (
        <div className="mt-3">
          <Card title="🏦 私人银行" sub={<>活期现金 {fmt(s.balance)} · 定存 {fmt(s.deposit)}（月息 0.18%）<br />贷款 {fmt(s.loan)}（月息 0.4%） · 可借 {fmt(Math.max(0, netWorth(s) * 0.5 - s.loan))}</>}>
            <Btn type="bank" args={{ op: "deposit", amount: Number(amt) }}>存入</Btn>
            <Btn type="bank" args={{ op: "withdraw", amount: Number(amt) }}>取出</Btn>
            <Btn type="bank" args={{ op: "borrow", amount: Number(amt) }}>贷款</Btn>
            <Btn type="bank" args={{ op: "repay", amount: Number(amt) }}>还款</Btn>
          </Card>
        </div>
      )}
      {tab === "公司" && (!c ? (
        <div className="card mt-3 flex flex-col gap-2">
          <b className="text-amber-200">🏢 注册公司（上方金额为注册资本，至少 10 万）</b>
          <input className="input" placeholder="公司名" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />
          <select className="input" value={industry} onChange={(e) => setIndustry(e.target.value)}>{["AI 科技", "餐饮连锁", "游戏", "新能源", "传媒", "房地产"].map((x) => <option key={x}>{x}</option>)}</select>
          <Btn type="found" args={{ name, industry, capital: Number(amt) }} gold>注册</Btn>
        </div>
      ) : (
        <div className="mt-3">
          <Card title={`🏢 ${c.name} ${c.listed ? "（已上市）" : ""}`} sub={<>{c.industry} · 员工 {c.staff} 人<br />估值 {fmt(c.value)} · 上月利润 {fmt(c.last)}<br />经营有盈有亏。上市门槛：估值≥5000万、员工≥50</>}>
            <Btn type="hire" args={{ n: 10 }}>招 10 人</Btn>
            <Btn type="hire" args={{ n: -10 }}>裁 10 人</Btn>
            <Btn type="fund" args={{ amount: Number(amt) }}>增资</Btn>
            <Btn type="wait" args={{ days: 30 }}>经营一个月</Btn>
            {!c.listed && <Btn type="ipo" gold>IPO 上市</Btn>}
            <Btn type="sellCompany">卖掉公司</Btn>
          </Card>
        </div>
      ))}
    </>
  );
}
