import type { JWT } from "next-auth/jwt";

declare module "next-auth/jwt" {
  interface JWT {
    sid?: string;
  }
}

export type SessionJwt = JWT;
