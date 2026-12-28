import { errorResponse, json, parse, readJson, requireActor, service } from "@/lib/http";
import { idSchema, transitionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  try {
    const actor = requireActor(req);
    const id = parse(idSchema, (await ctx.params).id);
    const { action } = parse(transitionSchema, await readJson(req));
    return json(await service().transition(id, action, actor));
  } catch (err) {
    return errorResponse(err);
  }
}
