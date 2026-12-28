import { json } from "@/lib/http";
import { storageKind } from "@/lib/store";

export function GET() {
  return json({ ok: true, storage: storageKind() });
}
