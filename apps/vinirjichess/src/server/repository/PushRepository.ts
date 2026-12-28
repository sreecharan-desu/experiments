import { createHash } from "crypto";
import { DynamoService } from "../aws/dynamoService";
import type { PushDispatch, StoredPushSubscription } from "../types/Push";

const SUBS_TABLE = process.env.DDB_PUSH_SUBSCRIPTIONS_TABLE || "PushSubscriptions";
const DISPATCH_TABLE = process.env.DDB_PUSH_DISPATCHES_TABLE || "PushDispatches";

export function endpointIdOf(endpoint: string) {
  return createHash("sha256").update(endpoint).digest("hex").slice(0, 32);
}

export const PushRepository = {
  async upsert(sub: StoredPushSubscription) {
    await DynamoService.putItem(SUBS_TABLE, sub);
    return sub;
  },

  async remove(userId: string, endpoint: string) {
    await DynamoService.deleteItem(SUBS_TABLE, {
      userId,
      endpointId: endpointIdOf(endpoint),
    });
  },

  async removeByKeys(userId: string, endpointId: string) {
    await DynamoService.deleteItem(SUBS_TABLE, { userId, endpointId });
  },

  async listForUser(userId: string): Promise<StoredPushSubscription[]> {
    return DynamoService.queryTable<StoredPushSubscription>(
      SUBS_TABLE,
      "userId = :u",
      { ":u": userId },
    );
  },

  async listAll(): Promise<StoredPushSubscription[]> {
    return DynamoService.scanAll<StoredPushSubscription>(SUBS_TABLE);
  },

  /**
   * Returns true when this job has not run before. Concurrent ticks lose the
   * race via the condition check, so a reminder cannot double-send.
   */
  async claimDispatch(dispatchId: string, kind: string): Promise<boolean> {
    try {
      await DynamoService.putItemIfNotExists(
        DISPATCH_TABLE,
        {
          dispatchId,
          kind,
          createdAt: new Date().toISOString(),
        } satisfies PushDispatch,
        "dispatchId",
      );
      return true;
    } catch (err) {
      const name = err && typeof err === "object" && "name" in err ? String(err.name) : "";
      if (name === "ConditionalCheckFailedException") return false;
      throw err;
    }
  },
};
