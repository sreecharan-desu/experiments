import { json } from "@/lib/http";
import { USERS } from "@/lib/users";

export function GET() {
  return json(USERS);
}
