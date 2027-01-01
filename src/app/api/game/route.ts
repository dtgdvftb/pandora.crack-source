import { eq } from "drizzle-orm";
import { db } from "@/db";
import { saves } from "@/db/schema";
import { run } from "@/game/actions";
import { Fail, fresh, State } from "@/game/state";

export const dynamic = "force-dynamic";

const playerId = (req: Request) => {
  const id = req.headers.get("x-player") || "";
  return /^[a-zA-Z0-9-]{16,64}$/.test(id) ? id : null;
};

export async function GET(req: Request) {
  const id = playerId(req);
  if (!id) return Response.json({ error: "缺少玩家标识" }, { status: 400 });
  await db.insert(saves).values({ id, state: fresh() }).onConflictDoNothing();
  const [row] = await db.select().from(saves).where(eq(saves.id, id));
  return Response.json({ state: row.state });
}

export async function POST(req: Request) {
  const id = playerId(req);
  if (!id) return Response.json({ error: "缺少玩家标识" }, { status: 400 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.type !== "string") return Response.json({ error: "请求格式错误" }, { status: 400 });
  try {
    const out = await db.transaction(async (tx) => {
      await tx.insert(saves).values({ id, state: fresh() }).onConflictDoNothing();
      const [row] = await tx.select().from(saves).where(eq(saves.id, id)).for("update");
      const state = { ...fresh(), ...(row.state as State) };
      const result = run(state, body.type, body.args && typeof body.args === "object" ? body.args : {});
      await tx.update(saves).set({ state, updatedAt: new Date() }).where(eq(saves.id, id));
      return { state, ...result };
    });
    return Response.json(out);
  } catch (e) {
    if (e instanceof Fail) return Response.json({ error: e.message }, { status: 422 });
    console.error(e);
    return Response.json({ error: "服务器开小差了，请重试" }, { status: 500 });
  }
}
