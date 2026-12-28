import { TRPCError } from '@trpc/server';
import { middleware } from "../trpc";

export const isLoggedIn = middleware(async (opts) => {
    const { ctx } = opts;
    if (!ctx.userId) {
      throw new TRPCError({ code: 'UNAUTHORIZED' });
    }
    // the token carries the user's _id, not the username
    let user = await ctx.db.User.findById(ctx.userId)
    return opts.next({
      ctx: {
        user
      },
    });
  });
