import { errorResponse, json, parse, readJson, requireActor, service } from "@/lib/http";
import { idSchema, updateDraftSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  try {
    const actor = requireActor(req);
    const id = parse(idSchema, (await ctx.params).id);
    return json(await service().get(id, actor));
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const actor = requireActor(req);
    const id = parse(idSchema, (await ctx.params).id);
    const input = parse(updateDraftSchema, await readJson(req));
    return json(await service().updateDraft(id, input, actor));
  } catch (err) {
    return errorResponse(err);
  }
}
