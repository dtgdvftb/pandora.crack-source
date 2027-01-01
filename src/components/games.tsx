"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Props = { onScore: (n: number) => void };
type Dir = "up" | "down" | "left" | "right";
const KEYS: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

function useArrows(fn: (d: Dir) => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { const d = KEYS[e.key]; if (d) { e.preventDefault(); fn(d); } };
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  }, [fn]);
}

function Pad({ onDir }: { onDir: (d: Dir) => void }) {
  const b = (d: Dir, t: string) => <button className="btn h-12 w-16 text-lg" onClick={() => onDir(d)}>{t}</button>;
  return <div className="mt-2 flex flex-col items-center gap-1">{b("up", "↑")}<div className="flex gap-1">{b("left", "←")}{b("down", "↓")}{b("right", "→")}</div></div>;
}

const N = 15;
export function Snake({ onScore }: Props) {
  const [view, setView] = useState({ body: [112], food: 40, score: 0, running: false, over: false });
  const game = useRef({ body: [112], food: 40, dir: "right" as Dir, next: "right" as Dir, score: 0 });
  const report = useRef(onScore);
  useEffect(() => { report.current = onScore; });
  const turn = useCallback((d: Dir) => {
    const opposite = { up: "down", down: "up", left: "right", right: "left" };
    if (opposite[d] !== game.current.dir) game.current.next = d;
  }, []);
  useArrows(turn);
  const start = () => {
    game.current = { body: [112], food: 40, dir: "right", next: "right", score: 0 };
    setView({ body: [112], food: 40, score: 0, running: true, over: false });
  };
  useEffect(() => {
    if (!view.running) return;
    const t = setInterval(() => {
      const g = game.current;
      g.dir = g.next;
      const head = g.body[0], x = head % N + (g.dir === "left" ? -1 : g.dir === "right" ? 1 : 0), y = Math.floor(head / N) + (g.dir === "up" ? -1 : g.dir === "down" ? 1 : 0);
      const nh = y * N + x, eat = nh === g.food;
      if (x < 0 || x >= N || y < 0 || y >= N || (eat ? g.body : g.body.slice(0, -1)).includes(nh)) {
        clearInterval(t);
        setView((v) => ({ ...v, running: false, over: true }));
        report.current(g.score);
        return;
      }
      g.body = [nh, ...g.body];
      if (eat) {
        g.score++;
        do g.food = Math.floor(Math.random() * N * N); while (g.body.includes(g.food));
      } else g.body.pop();
      setView({ body: g.body, food: g.food, score: g.score, running: true, over: false });
    }, 170);
    return () => clearInterval(t);
  }, [view.running]);
  return (
    <div className="text-center">
      <div className="mb-2">🍎 {view.score} {view.over && "· 游戏结束"}</div>
      <div className="mx-auto grid aspect-square max-w-xs gap-px rounded-lg bg-stone-900 p-1" style={{ gridTemplateColumns: `repeat(${N},1fr)` }}>
        {Array.from({ length: N * N }, (_, i) => <div key={i} className={`rounded-xs ${view.body[0] === i ? "bg-lime-300" : view.body.includes(i) ? "bg-lime-600" : view.food === i ? "bg-red-500" : "bg-stone-800"}`} />)}
      </div>
      {!view.running && <button className="btn btn-gold mt-2" onClick={start}>开始</button>}
      <Pad onDir={turn} />
    </div>
  );
}

const spawn = (g: number[]) => {
  const empty = g.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (empty.length) g[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
  return g;
};
function slide(g: number[], d: Dir) {
  const out = [...g];
  let gain = 0;
  for (let k = 0; k < 4; k++) {
    const idx = [0, 1, 2, 3].map((j) => (d === "left" ? k * 4 + j : d === "right" ? k * 4 + 3 - j : d === "up" ? j * 4 + k : (3 - j) * 4 + k));
    const vals = idx.map((i) => g[i]).filter(Boolean), res: number[] = [];
    for (let j = 0; j < vals.length; j++) {
      if (vals[j] === vals[j + 1]) { res.push(vals[j] * 2); gain += vals[j] * 2; j++; } else res.push(vals[j]);
    }
    idx.forEach((i, j) => (out[i] = res[j] || 0));
  }
  return { out, gain, moved: out.some((v, i) => v !== g[i]) };
}
const stuck = (g: number[]) => (["up", "down", "left", "right"] as Dir[]).every((d) => !slide(g, d).moved);

export function G2048({ onScore }: Props) {
  const [st, setSt] = useState(() => ({ g: spawn(spawn(Array(16).fill(0))), score: 0, done: false }));
  const move = useCallback((d: Dir) => {
    setSt((s) => {
      if (s.done) return s;
      const r = slide(s.g, d);
      if (!r.moved) return s;
      const g = spawn(r.out);
      return { g, score: s.score + r.gain, done: stuck(g) };
    });
  }, []);
  useArrows(move);
  const reported = useRef(false);
  useEffect(() => { if (st.done && !reported.current) { reported.current = true; onScore(st.score); } }, [st, onScore]);
  return (
    <div className="text-center">
      <div className="mb-2">分数 {st.score} {st.done && "· 结束"}</div>
      <div className="mx-auto grid max-w-xs grid-cols-4 gap-1.5 rounded-xl bg-stone-900 p-2">
        {st.g.map((v, i) => <div key={i} className="grid aspect-square place-items-center rounded-lg text-xl font-bold text-white" style={{ background: v ? `hsl(${40 - Math.log2(v) * 12} 75% ${55 - Math.log2(v) * 2}%)` : "#292524" }}>{v || ""}</div>)}
      </div>
      <Pad onDir={move} />
      <div className="mt-2 flex justify-center gap-2">
        <button className="btn btn-gold" disabled={st.done || !st.score} onClick={() => setSt((s) => ({ ...s, done: true }))}>结算奖励</button>
        <button className="btn" onClick={() => { reported.current = false; setSt({ g: spawn(spawn(Array(16).fill(0))), score: 0, done: false }); }}>新一局</button>
      </div>
    </div>
  );
}

const around = (i: number) => {
  const x = i % 8, y = Math.floor(i / 8), out: number[] = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const a = x + dx, b = y + dy;
    if ((dx || dy) && a >= 0 && a < 8 && b >= 0 && b < 8) out.push(b * 8 + a);
  }
  return out;
};
function plant(safe: number) {
  const set = new Set<number>();
  while (set.size < 10) { const m = Math.floor(Math.random() * 64); if (m !== safe) set.add(m); }
  return [...set];
}
const emptyMines = () => ({ mines: [] as number[], open: [] as number[], flags: [] as number[], status: "" });

export function Mines({ onScore }: Props) {
  const [st, setSt] = useState(emptyMines);
  const [flag, setFlag] = useState(false);
  const click = (i: number) => {
    if (st.status || st.open.includes(i)) return;
    if (flag) return setSt({ ...st, flags: st.flags.includes(i) ? st.flags.filter((f) => f !== i) : [...st.flags, i] });
    if (st.flags.includes(i)) return;
    const mines = st.mines.length ? st.mines : plant(i);
    if (mines.includes(i)) { setSt({ ...st, mines, status: "💥 踩雷了" }); return onScore(0); }
    const open = new Set(st.open), queue = [i];
    while (queue.length) {
      const c = queue.pop()!;
      if (open.has(c)) continue;
      open.add(c);
      if (!around(c).some((n) => mines.includes(n))) queue.push(...around(c));
    }
    const win = open.size === 54;
    setSt({ ...st, mines, open: [...open], status: win ? "🎉 胜利" : "" });
    if (win) onScore(1);
  };
  return (
    <div className="text-center">
      <div className="mb-2">💣 10 颗雷 {st.status}</div>
      <div className="mx-auto grid max-w-xs grid-cols-8 gap-0.5">
        {Array.from({ length: 64 }, (_, i) => {
          const open = st.open.includes(i), boom = !!st.status && st.mines.includes(i);
          const n = open ? around(i).filter((x) => st.mines.includes(x)).length : 0;
          return <button key={i} className={`aspect-square rounded text-sm font-bold ${open ? "bg-stone-800 text-sky-300" : "bg-stone-500"}`} onClick={() => click(i)}>{boom ? "💣" : st.flags.includes(i) ? "🚩" : n || ""}</button>;
        })}
      </div>
      <div className="mt-2 flex justify-center gap-2">
        <button className={`btn ${flag ? "btn-gold" : ""}`} onClick={() => setFlag(!flag)}>🚩 插旗模式</button>
        <button className="btn" onClick={() => setSt(emptyMines())}>新一局</button>
      </div>
    </div>
  );
}

const ICONS = ["🚀", "💎", "🐉", "🏝️", "🚗", "👑", "🎸", "🦊"];
const deck = () => [...ICONS, ...ICONS].map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export function Memory({ onScore }: Props) {
  const [cards, setCards] = useState(deck);
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const click = (i: number) => {
    if (open.length >= 2 || open.includes(i) || done.includes(i)) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    setMoves(moves + 1);
    if (cards[next[0]] === cards[next[1]]) {
      const d = [...done, ...next];
      setDone(d); setOpen([]);
      if (d.length === 16) onScore(Math.max(5, 40 - moves));
    } else setTimeout(() => setOpen([]), 700);
  };
  return (
    <div className="text-center">
      <div className="mb-2">步数 {moves} {done.length === 16 && "· 🎉 完成"}</div>
      <div className="mx-auto grid max-w-xs grid-cols-4 gap-1.5">
        {cards.map((c, i) => <button key={i} className="aspect-square rounded-xl bg-indigo-900 text-3xl" onClick={() => click(i)}>{open.includes(i) || done.includes(i) ? c : "❔"}</button>)}
      </div>
      <button className="btn mt-2" onClick={() => { setCards(deck()); setOpen([]); setDone([]); setMoves(0); }}>新一局</button>
    </div>
  );
}
