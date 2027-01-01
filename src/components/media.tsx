"use client";
import { PointerEvent, useEffect, useRef, useState } from "react";
import { CONTACTS, FEEDS, GENRES } from "@/game/catalog";
import { fmt, hasVip, online } from "@/game/state";
import { Btn, Card, Grid, H, Note, useGame } from "./ui";

const APPS = [
  { id: "x", name: "X", icon: "𝕏", bg: "bg-black" },
  { id: "moments", name: "朋友圈", icon: "🌿", bg: "bg-emerald-700" },
  { id: "wechat", name: "微信", icon: "💬", bg: "bg-green-600" },
  { id: "qq", name: "QQ", icon: "🐧", bg: "bg-sky-600" },
  { id: "tg", name: "Telegram", icon: "✈️", bg: "bg-cyan-600" },
  { id: "douyin", name: "抖音", icon: "🎵", bg: "bg-neutral-900" },
  { id: "kuaishou", name: "快手", icon: "📹", bg: "bg-orange-600" },
  { id: "bili", name: "哔哩哔哩", icon: "📺", bg: "bg-pink-600" },
];

export function Phone() {
  const { s, go } = useGame();
  const [app, setApp] = useState("");
  if (!online(s)) return <div className="mt-4"><Card title="📵 没有网络" sub="需要一部手机，并开通手机流量套餐或宽带。"><Btn onClick={() => go("shop")} gold>去商城 → 网络</Btn></Card></div>;
  if (!app) return (
    <>
      <H>📱 我的手机</H>
      <div className="grid grid-cols-4 gap-3">
        {APPS.map((a) => (
          <button key={a.id} className="flex cursor-pointer flex-col items-center gap-1 text-xs" onClick={() => setApp(a.id)}>
            <span className={`grid h-16 w-16 place-items-center rounded-2xl text-3xl text-white ring-1 ring-white/20 ${a.bg}`}>{a.icon}</span>{a.name}
          </button>
        ))}
      </div>
      <Note>这些是游戏内的模拟应用，与现实平台无关；联系人和评论都是虚拟角色。</Note>
    </>
  );
  const meta = APPS.find((a) => a.id === app)!;
  return (
    <>
      <div className="mt-3 flex items-center gap-2"><button className="btn" onClick={() => setApp("")}>‹ 返回</button><b className="text-lg">{meta.icon} {meta.name}</b></div>
      {FEEDS.some((f) => f.id === app) ? <Feed key={app} app={app} /> : <Chat key={app} app={app} />}
    </>
  );
}

function Feed({ app }: { app: string }) {
  const { s, act, busy } = useGame();
  const feed = FEEDS.find((f) => f.id === app)!;
  const [text, setText] = useState("");
  const [replies, setReplies] = useState<Record<number, string>>({});
  const posts = s.posts.filter((p) => p.app === app);
  const blue = app === "x" && hasVip(s, "xprem");
  return (
    <>
      <div className="sub my-2">@{s.name} {blue && "☑️"} · 粉丝 {(s.followers[app] || 0).toLocaleString()}</div>
      <form className="card flex flex-col gap-2" onSubmit={async (e) => { e.preventDefault(); if (await act("post", { app, text })) setText(""); }}>
        <textarea className="input" rows={3} maxLength={280} value={text} onChange={(e) => setText(e.target.value)} placeholder={feed.video ? "写视频标题/内容，拍一条（耗时 1 天）" : "想说什么就说什么…"} />
        <button className="btn btn-gold" disabled={busy || !text.trim()}>{feed.video ? "🎬 拍摄并发布" : "发布"}</button>
      </form>
      <div className="mt-2 space-y-2">
        {posts.map((p) => (
          <div key={p.id} className="card">
            <div className="text-sm"><b>{s.name}</b> {blue && "☑️"} <span className="sub">第{p.day + 1}天</span></div>
            {feed.video && <div className="my-1 grid h-28 place-items-center rounded-xl bg-linear-to-br from-slate-800 to-fuchsia-950 text-4xl">▶️</div>}
            <p className="my-1 break-words whitespace-pre-wrap">{p.text}</p>
            <div className="sub">👁 {p.views.toLocaleString()} · ❤️ {p.likes.toLocaleString()}{p.income ? ` · 💰 ${fmt(p.income)}` : ""}</div>
            <div className="mt-2 space-y-1 border-t border-white/10 pt-2 text-sm">
              {p.comments.slice(-8).map((c, i) => <div key={i}><span className="text-sky-300">{c.who}</span>：{c.text}</div>)}
            </div>
            <form className="mt-2 flex gap-1.5" onSubmit={async (e) => { e.preventDefault(); if (await act("reply", { id: p.id, text: replies[p.id] }, true)) setReplies({ ...replies, [p.id]: "" }); }}>
              <input className="input flex-1 text-sm" placeholder="回复评论…" value={replies[p.id] || ""} maxLength={140} onChange={(e) => setReplies({ ...replies, [p.id]: e.target.value })} />
              <button className="btn" disabled={busy || !replies[p.id]?.trim()}>发送</button>
            </form>
          </div>
        ))}
        {!posts.length && <Note>还没有内容，发第一条吧！</Note>}
      </div>
    </>
  );
}

function Chat({ app }: { app: string }) {
  const { s, act, busy } = useGame();
  const list = CONTACTS.filter((c) => c.app === app);
  const [id, setId] = useState(list[0].id);
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const log = s.chats[id] || [];
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [log.length, id]);
  return (
    <>
      <div className="my-2 flex gap-1.5 overflow-x-auto">{list.map((c) => <button key={c.id} className={`btn shrink-0 ${id === c.id ? "btn-gold" : ""}`} onClick={() => setId(c.id)}>{c.icon} {c.name}</button>)}</div>
      {app === "qq" && hasVip(s, "qqsvip") && <div className="sub">👑 超级会员</div>}
      <div ref={box} className="card flex h-80 flex-col gap-2 overflow-y-auto">
        {!log.length && <div className="sub m-auto">打个招呼吧～</div>}
        {log.map((m, i) => (
          <div key={i} className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm break-words ${m.me ? "self-end bg-green-700" : "self-start bg-white/10"}`}>
            {!m.me && <div className="text-[10px] text-sky-300">{m.who}</div>}{m.text}
          </div>
        ))}
      </div>
      <form className="mt-2 flex gap-1.5" onSubmit={async (e) => { e.preventDefault(); if (await act("chat", { contact: id, text }, true)) setText(""); }}>
        <input className="input flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder="发消息…" maxLength={200} />
        <button className="btn btn-gold" disabled={busy || !text.trim()}>发送</button>
      </form>
      <div className="mt-2 flex gap-1.5">{[88, 888, 66666].map((v) => <Btn key={v} type="redPacket" args={{ contact: id, amount: v }}>🧧 {v}</Btn>)}</div>
    </>
  );
}

const COLORS = ["#111111", "#dc2626", "#ea580c", "#facc15", "#16a34a", "#2563eb", "#7c3aed", "#db2777", "#92400e", "#ffffff"];
const STARTERS = ["那天的风从海上吹来，", "我从来没想过，一个普通的决定会改变一切：", "公元2099年，最后一座灯塔仍然亮着。", "赚到第一个一亿之后，我发现", "少年握紧了那把生锈的剑，"];
const MIDDLES = ["街角的灯忽明忽暗，像在提醒我什么。", "所有人都说这不可能，可我偏要试一试。", "她笑了笑，把一张泛黄的地图推到我面前。", "钱能买到游艇，却买不回那个夏天。", "远处传来钟声，命运的齿轮开始转动。", "我深吸一口气，推开了那扇门。", "直到多年以后我才明白，答案一直在身边。"];

export function Create() {
  const { s, act, busy } = useGame();
  const [kind, setKind] = useState<"book" | "art">("book");
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState(GENRES[0]);
  const [content, setContent] = useState("");
  const [price, setPrice] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(6);
  const [strokes, setStrokes] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  const clear = () => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 360, 270); setStrokes(0);
  };
  useEffect(() => { if (kind === "art") clear(); }, [kind]);

  const pos = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) * (360 / r.width), (e.clientY - r.top) * (270 / r.height)] as const;
  };
  const line = (e: PointerEvent<HTMLCanvasElement>, start: boolean) => {
    const ctx = canvas.current!.getContext("2d")!;
    const [x, y] = pos(e);
    ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (start) { ctx.beginPath(); ctx.moveTo(x, y); }
    ctx.lineTo(x, y); ctx.stroke();
  };
  const submit = async () => {
    const body = kind === "art" ? (strokes ? canvas.current!.toDataURL("image/jpeg", 0.75) : "") : content;
    if (await act("create", { kind, title, genre, content: body, price: Number(price) })) { setTitle(""); setContent(""); setPrice(""); clear(); }
  };

  return (
    <>
      <H>✍️ 创作工坊</H>
      <div className="mb-2 flex gap-1.5">
        <button className={`btn ${kind === "book" ? "btn-gold" : ""}`} onClick={() => setKind("book")}>📖 写书</button>
        <button className={`btn ${kind === "art" ? "btn-gold" : ""}`} onClick={() => setKind("art")}>🎨 画画</button>
      </div>
      <div className="card flex flex-col gap-2">
        <input className="input" placeholder="作品名" value={title} maxLength={30} onChange={(e) => setTitle(e.target.value)} />
        {kind === "book" ? (
          <>
            <select className="input" value={genre} onChange={(e) => setGenre(e.target.value)}>{GENRES.map((g) => <option key={g}>{g}</option>)}</select>
            <textarea className="input" rows={8} maxLength={3000} placeholder="开始写你的书（至少 20 字）…" value={content} onChange={(e) => setContent(e.target.value)} />
            <button className="btn" onClick={() => {
              const r = (a: string[]) => a[Math.floor(Math.random() * a.length)];
              setContent((c) => (c + (c ? r(MIDDLES) : r(STARTERS)) + r(MIDDLES)).slice(0, 3000));
            }}>🤖 AI 帮我续写一段</button>
            <div className="sub">{content.length}/3000 字 · 写得越丰富评分越高</div>
          </>
        ) : (
          <>
            <canvas ref={canvas} width={360} height={270} className="w-full touch-none rounded-xl bg-white"
              onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); line(e, true); setStrokes((n) => n + 1); }}
              onPointerMove={(e) => drawing.current && line(e, false)}
              onPointerUp={() => (drawing.current = false)} onPointerCancel={() => (drawing.current = false)} />
            <div className="flex flex-wrap items-center gap-1.5">
              {COLORS.map((c) => <button key={c} aria-label={c} className={`h-8 w-8 rounded-full ${color === c ? "ring-3 ring-amber-400" : "ring-1 ring-white/30"}`} style={{ background: c }} onClick={() => setColor(c)} />)}
              {[2, 6, 16].map((v) => <button key={v} className={`btn ${size === v ? "btn-gold" : ""}`} onClick={() => setSize(v)}>{v === 2 ? "细" : v === 6 ? "中" : "粗"}</button>)}
              <button className="btn" onClick={clear}>清空</button>
            </div>
          </>
        )}
        <input className="input" type="number" placeholder={kind === "book" ? "单本定价（默认 39）" : "原作标价（默认 3000）"} value={price} onChange={(e) => setPrice(e.target.value)} />
        <button className="btn btn-gold" disabled={busy} onClick={submit}>完成作品</button>
      </div>
      <H>📚 我的作品（{s.works.length}）</H>
      <Grid>
        {s.works.map((w) => (
          <div key={w.id} className="card flex flex-col gap-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {w.kind === "art" && <img src={w.content} alt={w.title} className="aspect-[4/3] w-full rounded-lg object-cover" />}
            <b className="text-amber-200">《{w.title}》</b>
            <div className="sub">{w.genre} · 评分 {w.quality} · 定价 {fmt(w.price)}<br />{w.kind === "book" ? `销量 ${w.sold.toLocaleString()} 本` : w.sold ? "原作已售出" : "待售"} · 收入 {fmt(w.earned)}</div>
            {w.kind === "book" && <details className="sub"><summary>阅读</summary><p className="max-h-40 overflow-y-auto whitespace-pre-wrap">{w.content}</p></details>}
            <div className="mt-auto flex gap-1.5">
              <Btn type="listWork" args={{ id: w.id }} gold disabled={w.kind === "art" && !!w.sold}>{w.kind === "art" ? "拍卖" : w.listed ? "下架" : "出版上架"}</Btn>
              <Btn type="deleteWork" args={{ id: w.id }}>删</Btn>
            </div>
          </div>
        ))}
      </Grid>
    </>
  );
}
