import { redisSubscriber } from "./client";

type EventHandler = (id: string, message: any) => void;

/**
 * Listens to a Redis Stream for new messages and triggers a callback.
 * Used by the SSE server to push updates to connected clients.
 *
 * Note: For SSE, we usually poll or use blocking XREAD.
 * Since we have potentially thousands of dynamic streams (one per website),
 * a single blocking loop for ALL streams is hard.
 *
 * Strategy:
 * - We actually don't run a global consumer loop here.
 * - The SSE endpoint itself checks for new data or uses a pub/sub trigger for low latency.
 * - To scale, we combine Pub/Sub (for "wake up/instant") + Stream (for persistence).
 *
 * HYBRID APPROACH:
 * 1. Publisher does XADD (persist) AND PUBLISH (realtime trigger).
 * 2. Subscriber listens to PUBSUB channel `rt:notifications:{identifier}`.
 */
export async function subscribeToRealtime(
  identifier: string,
  callback: EventHandler,
) {
  const subClient = redisSubscriber.duplicate();
  const channel = `rt:notifications:${identifier}`;

  try {
    await subClient.subscribe(channel);
  } catch (err) {
    // Don't leave the duplicated connection open if the subscribe fails.
    subClient.disconnect();
    throw err;
  }

  subClient.on("message", (_chan, message) => {
    // For simplicity, the minimal payload is passed on PubSub,
    // or we fetch the latest from stream if needed.
    // Here we assume the PubSub carries the full data for immediate delivery.
    try {
      const data = JSON.parse(message);
      // XADD returns an ID, but PubSub doesn't have one native. We can include it in the payload.
      callback(data.id || Date.now().toString(), data.payload);
    } catch (e) {
      console.error("Error parsing PubSub message", e);
    }
  });

  return () => {
    subClient.unsubscribe(channel);
    subClient.quit();
  };
}
