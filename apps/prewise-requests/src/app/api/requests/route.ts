import { errorResponse, json, parse, readJson, requireActor, service } from "@/lib/http";
import { createRequestSchema, listQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const actor = requireActor(req);
    const query = parse(listQuerySchema, Object.fromEntries(new URL(req.url).searchParams));
    return json(await service().list(actor, query.status));
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const actor = requireActor(req);
    const input = parse(createRequestSchema, await readJson(req));
    return json(await service().create(input, actor), 201);
  } catch (err) {
    return errorResponse(err);
  }
}
