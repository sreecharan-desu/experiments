import { Router, Request, Response } from "express";
import crypto from "crypto";
import { NotifySchema } from "../utils/schema";
import { publishNotification } from "../redis/publisher";

const router = Router();

// Helper to extract identifier (e.g. domain or slug)
// For now, we assume websiteUrl is valid and use the hostname as ID.
// Ideally, this should be an API Key or Store ID, but requirement says "extract from websiteUrl".
function getIdentifierFromUrl(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/[^a-zA-Z0-9.-]/g, "_");
  } catch (e) {
    return "default";
  }
}

router.post("/notify", async (req: Request, res: Response) => {
  try {
    const result = NotifySchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: "Validation failed",
        details: result.error.errors,
      });
    }

    const payload = result.data;
    const identifier = getIdentifierFromUrl(payload.websiteUrl);

    const eventId = await publishNotification(identifier, payload);

    // Get audience size (real-time active connections)
    const channelKey = `rt:notifications:${identifier}`;
    const activeSubscribers = await redis
      .pubsub("NUMSUB", channelKey)
      .then((res) => res[1] || 0);

    // Get WebPush subscriber count
    const pushSubKey = `subscriptions:${identifier}`;
    const pushSubscribers = await redis.scard(pushSubKey);

    return res.json({
      success: true,
      meta: {
        timestamp: new Date().toISOString(),
        requestId: crypto.randomUUID(),
        service: "notification-service-v1",
      },
      data: {
        id: eventId,
        identifier: identifier,
        status: "distributed",
        delivery: {
          realtime_connections: activeSubscribers,
          push_subscribers: pushSubscribers,
          channels: ["sse", "web-push"],
        },
        payload_summary: {
          title: payload.title,
          target_url: payload.websiteUrl,
        },
      },
    });
  } catch (err) {
    console.error("Notify Error:", err);
    return res.status(500).json({
      success: false,
      error: "Internal Server Error",
    });
  }
});

// NEW: Get VAPID Public Key
router.get("/vapid-key", (req, res) => {
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
});

// NEW: Subscribe for Web Push
import { redis } from "../redis/client";
router.post("/subscribe", async (req, res) => {
  try {
    const { subscription, websiteUrl } = req.body;
    if (!subscription || !websiteUrl) {
      return res
        .status(400)
        .json({ error: "Missing subscription or websiteUrl" });
    }

    const identifier = getIdentifierFromUrl(websiteUrl);
    const subKey = `subscriptions:${identifier}`;

    console.log(`[INFO] Received subscription for identifier: ${identifier}`);
    console.log(
      `[DEBUG] Subscription payload:`,
      JSON.stringify(subscription).substring(0, 100) + "...",
    );

    // Store subscription in a Redis Set (unique)
    await redis.sadd(subKey, JSON.stringify(subscription));

    res.json({ success: true, message: "Subscribed to push notifications" });
  } catch (err) {
    console.error("Subscribe Error:", err);
    res.status(500).json({ error: "Subscribe failed" });
  }
});

export default router;
