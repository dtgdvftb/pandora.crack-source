"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CITIES } from "@/game/world";
import { fmt, netWorth, State } from "@/game/state";
import type { Args } from "@/game/actions";
import { GameCtx, H, useGame } from "./ui";
import { Fun, Outdoor, Travel, Work } from "./world";
import { Cases, Invest, Shop } from "./money";
import { Create, Phone } from "./media";
import { Casino, Computer } from "./play";
import { Assistant, Life, Nation, Settings, Vip } from "./empire";

const PAGES: Record<string, { name: string; icon: string; C: () => React.ReactNode }> = {
  home: { name: "首页", icon: "🏠", C: Home },
  ai: { name: "超级AI", icon: "🤖", C: Assistant },
  cases: { name: "办事", icon: "🗂️", C: Cases },
  phone: { name: "手机", icon: "📱", C: Phone },
  computer: { name: "电脑", icon: "🖥️", C: Computer },
  travel: { name: "环球出行", icon: "✈️", C: Travel },
  fun: { name: "吃喝玩乐", icon: "🍜", C: Fun },
  shop: { name: "商城与资产", icon: "🛍️", C: Shop },
  invest: { name: "投资理财", icon: "📈", C: Invest },
  work: { name: "打工", icon: "💼", C: Work },
  create: { name: "写书画画", icon: "🎨", C: Create },
  outdoor: { name: "射击狩猎", icon: "🎯", C: Outdoor },
  nation: { name: "买岛建国", icon: "🏝️", C: Nation },
  vip: { name: "VIP中心", icon: "👑", C: Vip },
  life: { name: "人生·富豪榜", icon: "❤️", C: Life },
  casino: { name: "百家乐", icon: "🃏", C: Casino },
  settings: { name: "修改器", icon: "🔧", C: Settings },
};
const NAV = ["home", "ai", "cases", "phone", "computer"];

function Home() {
  const { s, go } = useGame();
  return (
    <>
      <div className="card mt-3 bg-linear-to-br from-amber-900/40 to-black/40">
        <div className="sub">总身家</div>
        <div className="text-3xl font-black text-amber-300">{fmt(netWorth(s))}</div>
        <div className="sub">{s.name} · 身在{CITIES[s.city].name} · 资产 {s.owned.length} 件</div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {Object.entries(PAGES).filter(([id]) => id !== "home").map(([id, p]) => (
          <button key={id} className="card flex cursor-pointer flex-col items-center gap-1 px-1 active:scale-95" onClick={() => go(id)}>
            <span className="text-3xl">{p.icon}</span><span className="text-xs">{p.name}</span>
          </button>
        ))}
      </div>
      <H>📰 动态</H>
      <div className="card space-y-1">{s.news.slice(0, 8).map((n, i) => <div key={i} className="sub">{n}</div>)}</div>
    </>
  );
}

function playerId() {
  let id = localStorage.getItem("rich-player");
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem("rich-player", id);
  }
  return id;
}

export default function Game() {
  const [s, setS] = useState<State | null>(null);
  const [page, setPage] = useState("home");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const id = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify = (m: string) => {
    setToast(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 3200);
  };

  const load = useCallback(async () => {
    try {
      try { id.current = playerId(); }
      catch { id.current ||= Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join(""); }
      const res = await fetch("/api/game", { headers: { "x-player": id.current }, cache: "no-store" });
      if (!res.ok) throw new Error();
      setS((await res.json()).state);
      setError("");
    } catch { setError("连接失败"); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = useCallback(async (type: string, args: Args = {}, quiet = false) => {
    if (lock.current) return null;
    lock.current = true; setBusy(true);
    try {
      const res = await fetch("/api/game", { method: "POST", headers: { "Content-Type": "application/json", "x-player": id.current }, body: JSON.stringify({ type, args }) });
      const out = await res.json();
      if (!res.ok) { notify(out.error || "操作失败"); return null; }
      // 百家乐等开牌动画结束后再刷新余额
      if (type === "baccarat") setTimeout(() => setS(out.state), 600); else setS(out.state);
      if (out.msg && !quiet) notify(out.msg);
      return out as { state: State; data?: unknown };
    } catch { notify("网络错误，请重试"); return null; }
    finally { lock.current = false; setBusy(false); }
  }, []);

  const go = useCallback((p: string) => { setPage(p); window.scrollTo(0, 0); }, []);

  if (!s) return (
    <main className="grid min-h-screen place-items-center text-center">
      <div><div className="text-5xl">🌍</div><p className="mt-2">{error || "正在进入世界…"}</p>{error && <button className="btn mt-2" onClick={load}>重试</button>}</div>
    </main>
  );
  const Page = PAGES[page].C;
  const stuck = s.cases.some((c) => c.stuck);
  return (
    <GameCtx.Provider value={{ s, act, busy, go }}>
      <div className="mx-auto max-w-2xl px-2.5 pb-24">
        <header className="sticky top-0 z-10 -mx-2.5 border-b-2 border-yellow-700 bg-[#14190f]/95 px-2.5 py-2 backdrop-blur">
          <div className="flex justify-between font-bold text-amber-300"><span>🌍 世界生活模拟器 · 富豪版</span><span className="text-sm">第 {s.day + 1} 天</span></div>
          <div className="mt-1.5 grid grid-cols-[2fr_1fr_1fr_1.4fr] gap-1.5 text-[11px] text-stone-400">
            {[["💰 现金", fmt(s.balance)], ["😊 快乐", s.happiness], ["❤️ 健康", s.health], ["📍 位置", CITIES[s.city].name]].map(([k, v]) => (
              <div key={k} className="min-w-0 rounded-xl bg-black/50 px-2 py-1">{k}<b className="block truncate text-sm text-emerald-300">{v}</b></div>
            ))}
          </div>
        </header>
        <main>
          {page !== "home" && !NAV.includes(page) && <button className="btn mt-3" onClick={() => go("home")}>‹ 首页</button>}
          <Page />
        </main>
        {toast && <div role="status" className="fixed bottom-20 left-1/2 z-30 w-max max-w-[92vw] -translate-x-1/2 rounded-2xl border border-yellow-700 bg-black/95 px-4 py-2 text-sm whitespace-pre-line">{toast}</div>}
        <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto grid max-w-2xl grid-cols-5 border-t border-yellow-700 bg-[#0b100b] p-1">
          {NAV.map((p) => (
            <button key={p} onClick={() => go(p)} className={`relative cursor-pointer rounded-xl py-1 text-[11px] ${page === p ? "bg-amber-300/15 text-amber-300" : "text-stone-400"}`}>
              <div className="text-xl">{PAGES[p].icon}</div>{PAGES[p].name}
              {p === "cases" && stuck && <span className="absolute top-1 right-1/4 h-2 w-2 rounded-full bg-red-500" />}
            </button>
          ))}
        </nav>
      </div>
    </GameCtx.Provider>
  );
}
