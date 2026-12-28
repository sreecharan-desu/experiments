import { redis } from "./client";
import { NotifyPayload } from "../utils/schema";
import webpush from "../utils/webPush";

/**
 * Publishes a notification to the Redis Stream.
 * Stream Key: `notifications:{identifier}`
 */
export async function publishNotification(
  identifier: string,
  payload: NotifyPayload,
) {
  const streamKey = `notifications:${identifier}`;
  const channelKey = `rt:notifications:${identifier}`;

  const eventId = await redis.xadd(
    streamKey,
    "*", // auto-generate ID
    "data",
    JSON.stringify(payload),
    "timestamp",
    Date.now().toString(),
  );

  // 1. Broadcast via PubSub for connected SSE clients (In-App)
  const pubSubPayload = JSON.stringify({ id: eventId, payload });
  await redis.publish(channelKey, pubSubPayload);

  // 2. Broadcast via Web Push (Service Worker / Background)
  try {
    const subKey = `subscriptions:${identifier}`;
    // Get all subscriptions (SMEMBERS)
    const subscriptions = await redis.smembers(subKey);

    if (subscriptions.length > 0) {
      console.log(
        `[DEBUG] Found ${subscriptions.length} subscriptions for ${identifier}`,
      );

      const notificationPayload = JSON.stringify({
        title: payload.title,
        body: payload.message,
        icon: payload.image || "/logo.svg",
        actions:
          payload.buttons?.map((b) => ({
            action: b.link || "open",
            title: b.label,
          })) || [],
        data: {
          url: payload.websiteUrl,
          ...payload.metadata,
        },
      });

      const promises = subscriptions.map(async (subStr) => {
        try {
          const sub = JSON.parse(subStr);
          console.log(`[DEBUG] Sending push to endpoint: ${sub.endpoint}`);
          await webpush.sendNotification(sub, notificationPayload);
          console.log(`[SUCCESS] Web Push Sent to ${sub.endpoint}`);
        } catch (err: any) {
          console.error(
            `[ERROR] Web Push Failed for ${subStr.substring(0, 50)}...`,
            err.statusCode,
            err.body || err.message,
          );
          if (err.statusCode === 410 || err.statusCode === 404) {
            console.log(`[INFO] Removing expired subscription`);
            // Subscription expired/invalid, remove it
            await redis.srem(subKey, subStr);
          }
        }
      });

      await Promise.all(promises);
    }
  } catch (err) {
    console.error("Failed to process Web Push:", err);
  }

  // Optional: Trim stream to keep it manageable (e.g., last 1000 events)
  await redis.xtrim(streamKey, "MAXLEN", "~", 1000);

  return eventId;
}
