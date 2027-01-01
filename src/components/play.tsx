"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LOOT } from "@/game/catalog";
import { fmt, hasPC, lootPrice } from "@/game/state";
import { Btn, Card, Grid, H, Note, useGame, useTabs } from "./ui";
import { G2048, Memory, Mines, Snake } from "./games";

const GAMES = [
  { id: "snake", name: "🐍 贪吃蛇", C: Snake },
  { id: "2048", name: "🔢 2048", C: G2048 },
  { id: "mines", name: "💣 扫雷", C: Mines },
  { id: "memory", name: "🃏 记忆翻牌", C: Memory },
];

export function Computer() {
  const { s, go, act } = useGame();
  const [tab, tabs] = useTabs(["小游戏", "道具交易所"]);
  const [game, setGame] = useState("snake");
  const [amt, setAmt] = useState("1000");
  const actRef = useRef(act);
  useEffect(() => { actRef.current = act; });
  const onScore = useCallback((score: number) => { actRef.current("score", { game, score }); }, [game]);
  if (!hasPC(s)) return <div className="mt-4"><Card title="🖥️ 你还没有电脑" sub="买一台笔记本或游戏主机就能玩小游戏、交易道具。"><Btn type="buyGood" args={{ id: "gamingpc", qty: 1 }} gold>买顶配主机 ¥45,000</Btn><Btn onClick={() => go("shop")}>去商城看看</Btn></Card></div>;
  const G = GAMES.find((g) => g.id === game)!.C;
  return (
    <>
      {tabs}
      <div className="sub mt-2">🪙 游戏币 {s.coins.toLocaleString()}</div>
      {tab === "小游戏" ? (
        <>
          <div className="my-2 flex gap-1.5 overflow-x-auto">{GAMES.map((g) => <button key={g.id} className={`btn shrink-0 ${game === g.id ? "btn-gold" : ""}`} onClick={() => setGame(g.id)}>{g.name}</button>)}</div>
          <div className="card"><G key={game} onScore={onScore} /></div>
          <Note>最高分 {s.scores[game] || 0} · 赢游戏拿游戏币，还有概率掉落道具。</Note>
        </>
      ) : (
        <>
          <H>🎒 背包 & 市场（价格随时间浮动）</H>
          <Grid>{LOOT.map((l) => (
            <Card key={l.id} title={`${l.icon} ${l.name}`} sub={`${l.rarity} · 市价 ${Math.round(lootPrice(s, l.id))} 币 · 持有 ${s.loot[l.id] || 0}`}>
              <Btn type="lootBuy" args={{ id: l.id }} disabled={s.coins < lootPrice(s, l.id)}>买</Btn>
              <Btn type="lootSell" args={{ id: l.id }} gold disabled={!s.loot[l.id]}>卖</Btn>
            </Card>
          ))}</Grid>
          <div className="mt-2 flex flex-wrap gap-2"><Btn type="lootBox" gold>📦 开宝箱 800 币</Btn><Btn type="wait" args={{ days: 1 }}>刷新行情(过1天)</Btn></div>
          <H>💱 游戏币兑换</H>
          <div className="card flex flex-wrap items-center gap-2">
            <input className="input w-32" type="number" value={amt} onChange={(e) => setAmt(e.target.value)} />
            <Btn type="coins" args={{ op: "buy", amount: Number(amt) }}>充值（1元=1币）</Btn>
            <Btn type="coins" args={{ op: "sell", amount: Number(amt) }}>提现（9折）</Btn>
          </div>
        </>
      )}
    </>
  );
}

type Card_ = { suit: string; rank: string };
type Round = { player: Card_[]; banker: Card_[]; p: number; b: number; winner: string; net: number };
const NAMES: Record<string, string> = { banker: "庄", player: "闲", tie: "和" };

export function Casino() {
  const { s, act, busy } = useGame();
  const [side, setSide] = useState("banker");
  const [bet, setBet] = useState(10000);
  const [round, setRound] = useState<Round | null>(null);
  const [dealing, setDealing] = useState(false);
  const deal = async () => {
    setDealing(true); setRound(null);
    const out = await act("baccarat", { side, bet }, true);
    if (out) await new Promise((r) => setTimeout(r, 600));
    if (out) setRound(out.data as Round);
    setDealing(false);
  };
  const hand = (cards?: Card_[]) => (
    <div className="mt-1 flex min-h-16 justify-center gap-1">
      {cards ? cards.map((c, i) => <div key={i} className={`grid h-16 w-11 place-items-center rounded-md bg-stone-50 font-bold ${"♥♦".includes(c.suit) ? "text-red-600" : "text-stone-900"}`}>{c.rank}{c.suit}</div>)
        : [0, 1].map((i) => <div key={i} className="h-16 w-11 rounded-md border border-amber-400 bg-blue-900" />)}
    </div>
  );
  return (
    <>
      <H>🃏 百家乐（虚拟货币）</H>
      <div className="card">
        <div className="grid grid-cols-2 text-center">
          <div>🏛 庄 {round?.b ?? "-"}{hand(round?.banker)}</div>
          <div>👤 闲 {round?.p ?? "-"}{hand(round?.player)}</div>
        </div>
        <div className={`my-2 text-center text-lg font-bold ${!round ? "" : round.net > 0 ? "text-emerald-400" : round.net < 0 ? "text-red-400" : "text-amber-300"}`}>
          {dealing ? "开牌中…" : !round ? "请下注" : `${round.winner === "tie" ? "和局" : NAMES[round.winner] + "胜"}！${round.net > 0 ? "赢 " + fmt(round.net) : round.net < 0 ? "输 " + fmt(-round.net) : "退还本金"}`}
        </div>
        <div className="grid grid-cols-3 gap-1.5">{[["banker", "庄 1:0.95"], ["tie", "和 1:8"], ["player", "闲 1:1"]].map(([k, t]) => <button key={k} className={`btn ${side === k ? "btn-gold" : ""}`} onClick={() => setSide(k)}>{t}</button>)}</div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">{[100, 1000, 10000, 100000, 1000000, 10000000, 100000000].map((v) => <button key={v} className={`btn ${bet === v ? "btn-gold" : ""}`} onClick={() => setBet(v)}>{v >= 1e8 ? "1亿" : v >= 1e4 ? `${v / 1e4}万` : v}</button>)}
          <button className="btn" onClick={() => setBet(Math.floor(s.balance))}>🔥梭哈</button></div>
        <button className="btn btn-gold mt-2 w-full" disabled={busy || dealing || bet < 1 || bet > s.balance} onClick={deal}>发牌（下注 {fmt(bet)}）</button>
      </div>
      <Note>百家乐长期必然是亏的。现实中赌博在很多地区违法，这里只是虚拟货币小游戏。</Note>
    </>
  );
}
