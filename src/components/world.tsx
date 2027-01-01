"use client";
import { CITIES, VISAS } from "@/game/world";
import { GUN_CITIES, GUN_RESIDENT, GUNS, HUNTS } from "@/game/catalog";
import { canEnter, fare, fmt } from "@/game/state";
import { Btn, Card, Grid, H, Note, useGame } from "./ui";

export function Travel() {
  const { s } = useGame();
  return (
    <>
      <H>✈️ 世界各地</H>
      <Grid>
        {Object.entries(CITIES).map(([id, c]) => {
          const here = id === s.city, price = here ? 0 : fare(s, id), ok = canEnter(s, id);
          return (
            <Card key={id} title={c.name} sub={here ? `你在这里 · 月生活费 ${fmt(c.live)}` : <>机票约 {fmt(price)}<br />{c.visa ? `${VISAS[c.visa][0]} ${ok ? "✅" : "❗"}` : "可直接前往"}</>}>
              {here ? <Btn disabled>📍 当前位置</Btn>
                : ok ? <Btn type="travel" args={{ city: id }} gold>出发</Btn>
                  : <Btn type="visa" args={{ item: c.visa }}>办签证</Btn>}
            </Card>
          );
        })}
      </Grid>
    </>
  );
}

export function Fun() {
  const { s } = useGame();
  const c = CITIES[s.city];
  const [pn, pp, pj, rate, prize] = c.play;
  return (
    <>
      <H>🍽️ {c.name}美食</H>
      <Grid>{c.food.map(([n, p, j], i) => <Card key={n} title={n} sub={`${fmt(p)} · 快乐 +${j}`}><Btn type="food" args={{ i }}>品尝</Btn></Card>)}</Grid>
      <H>🎡 游玩（耗时 1 天）</H>
      <Grid>{c.act.map(([n, p, j], i) => <Card key={n} title={n} sub={`${p ? fmt(p) : "免费"} · 快乐 +${j}`}><Btn type="act" args={{ i }}>体验</Btn></Card>)}</Grid>
      <H>🎲 本地特色</H>
      <Grid><Card title={pn} sub={`${fmt(pp)} · 快乐 +${pj}${rate ? ` · ${+(rate * 100).toFixed(2)}% 中 ${fmt(prize)}` : ""}`}><Btn type="play">试一把</Btn></Card></Grid>
    </>
  );
}

export function Work() {
  const { s, go } = useGame();
  const c = CITIES[s.city];
  const legal = ["shanghai", "sanya"].includes(s.city) || s.permits[s.city];
  return (
    <>
      <H>💼 {c.name}的工作</H>
      <Note>累计经验 {s.exp} 个月 · 上海连续社保 {s.social} 个月 · 月生活费 {fmt(c.live)} · 综合税费约 {Math.round(c.tax * 100)}%</Note>
      {!legal ? (
        <Card title="游客身份不能打工（当老板、买房不受此限）" sub="需先由雇主担保办理工作/居留许可，这也是上车牌、买手枪的前提"><Btn type="permit" gold onClick={() => go("cases")}>办当地许可</Btn></Card>
      ) : (
        <Grid>
          {c.jobs.map(([name, pay, need], i) => (
            <Card key={name} title={name} sub={<>税前 {fmt(pay)}/月<br />结余 {fmt(pay * (1 - c.tax) - c.live)}<br />{s.exp < need ? `需经验 ${need} 个月` : "快乐 -3 健康 -2/月"}</>}>
              <Btn type="job" args={{ i, months: 1 }} disabled={s.exp < need}>1个月</Btn>
              <Btn type="job" args={{ i, months: 12 }} disabled={s.exp < need}>1年</Btn>
            </Card>
          ))}
        </Grid>
      )}
    </>
  );
}

export function Outdoor() {
  const { s, go } = useGame();
  const gunCity = GUN_CITIES[s.city];
  const hunts = HUNTS[s.city];
  return (
    <>
      <H>🎯 合法射击与持枪（{CITIES[s.city].name}）</H>
      {gunCity ? (
        <>
          <div className="card mb-2">
            <div className="sub">{gunCity.law}{GUN_RESIDENT.includes(s.city) ? "（需先取得当地居留许可）" : ""}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {s.licenses[s.city] ? <Btn disabled>✅ 已持证</Btn> : <Btn type="gunLicense" gold onClick={() => go("cases")}>申请许可/执照</Btn>}
              <Btn type="range">靶场体验 ¥600</Btn>
            </div>
          </div>
          <Grid>
            {GUNS.map((g) => (
              <Card key={g.id} title={g.name} sub={fmt(g.price)}>
                <Btn type="gunBuy" args={{ id: g.id }} disabled={!s.licenses[s.city] || s.guns.includes(`${s.city}:${g.id}`)}>持证购买</Btn>
              </Card>
            ))}
          </Grid>
        </>
      ) : (
        <Card title="这里平民不能买枪" sub="可合法购买的地方：休斯敦、阿拉斯加、苏黎世、布拉格、皇后镇（各自条件不同）">
          <Btn onClick={() => go("travel")}>去那边</Btn>
          {s.city === "windhoek" && <Btn type="range">靶场体验</Btn>}
        </Card>
      )}
      {s.guns.length > 0 && (
        <>
          <H>🔐 我的登记枪支</H>
          <Grid>
            {s.guns.map((k) => {
              const [city, id] = k.split(":");
              return <Card key={k} title={GUNS.find((g) => g.id === id)?.name} sub={`存放于${CITIES[city].name}`}><Btn type="gunSell" args={{ key: k }} disabled={city !== s.city}>合法转让</Btn></Card>;
            })}
          </Grid>
        </>
      )}
      <H>🦌 狩猎与钓鱼</H>
      <Grid>
        {hunts?.map((h) => <Card key={h.id} title={h.name} sub={`${fmt(h.fee)} · 成功率约 ${Math.round(h.rate * 100)}% · ${h.note}`}><Btn type="hunt" args={{ id: h.id }} gold>出发(4天)</Btn></Card>)}
        <Card title="海钓/溪钓" sub="需海钓装备 · 沿海城市 · ¥500"><Btn type="fish">抛竿</Btn></Card>
      </Grid>
      {!hunts && <Note>合法狩猎地：休斯敦、阿拉斯加、皇后镇、纳米比亚。没自带枪会由向导提供（+¥3,000）。只有合法配额物种。</Note>}
      {s.trophies.length > 0 && (
        <>
          <H>🏆 收获</H>
          <Grid>{s.trophies.map((t, i) => <Card key={i} title={t.split("@")[0]} sub={`估值 ${fmt(Number(t.split("@")[1]))}`}><Btn type="sellTrophy" args={{ i }}>卖出</Btn></Card>)}</Grid>
        </>
      )}
    </>
  );
}
