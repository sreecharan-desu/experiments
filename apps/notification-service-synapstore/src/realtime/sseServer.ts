import { Request, Response } from "express";
import { subscribeToRealtime } from "../redis/streamSubscriber";
import { redis } from "../redis/client"; // for XREAD fallback if needed

/**
 * Server-Sent Events (SSE) Handler
 * Endpoint: /events?target=uniqueKey
 */
export async function sseHandler(req: Request, res: Response) {
  const target = req.query.target as string;

  if (!target) {
    res.status(400).json({ error: "Missing 'target' query parameter" });
    return;
  }

  // Set headers for SSE
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*"); // Allow cross-origin for client script

  // Send initial handshake
  res.write(`data: ${JSON.stringify({ type: "connected", target })}\n\n`);

  console.log(`[SSE] Client connected: ${target}`);

  // Register the disconnect handler before subscribing, so a client that
  // leaves while the Redis subscription is still being set up is not leaked.
  let closed = false;
  let cleanup: (() => void) | null = null;
  req.on("close", () => {
    closed = true;
    console.log(`SSE Client disconnected: ${target}`);
    cleanup?.();
    res.end();
  });

  // Subscribe to Redis PubSub for this target
  try {
    const unsubscribe = await subscribeToRealtime(target, (id, payload) => {
      console.log(`[SSE] Broadcasting event ${id} to ${target}`);
      // Format as SSE event
      res.write(`id: ${id}\n`);
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    });
    if (closed) {
      unsubscribe();
      return;
    }
    cleanup = unsubscribe;
  } catch (err) {
    console.error(`[SSE] Failed to subscribe for ${target}:`, err);
    res.end();
  }
}
