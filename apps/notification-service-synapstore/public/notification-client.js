/**
 * Notification Client Script
 * Include this in your website to receive real-time notifications.
 * Supports: SSE (In-App) and Web Push (Background)
 */

class SynapNotificationClient {
  constructor(targetId, serviceUrl = "http://localhost:4000") {
    this.targetId = targetId;
    this.serviceUrl = serviceUrl;
    this.connected = false;
    this.callbacks = [];
    
    // Auto-connect SSE
    this.connectSSE();
  }

  // --- SSE (In-App) ---
  connectSSE() {
    console.log(`Connecting to SSE for target: ${this.targetId}`);
    this.eventSource = new EventSource(`${this.serviceUrl}/events?target=${this.targetId}`);

    this.eventSource.onopen = () => {
      this.connected = true;
      console.log("Notification stream connected.");
    };

    this.eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "connected") return; // ignore handshake
        
        this.callbacks.forEach(cb => cb(data));
      } catch (e) {
        console.error("Error parsing notification:", e);
      }
    };

    this.eventSource.onerror = (err) => {
      // console.error("Notification stream error. Reconnecting...");
      this.connected = false;
    };
  }

  onNotification(callback) {
    this.callbacks.push(callback);
  }

  // --- Web Push (Background) ---
  
  async enablePushNotifications() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      console.warn("Push messaging is not supported");
      return;
    }

    // 1. Register Service Worker
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      console.log("Service Worker registered");

      // 2. Request Permission
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        throw new Error("Permission denied");
      }

      // 3. Get VAPID Key from Server
      const keyRes = await fetch(`${this.serviceUrl}/vapid-key`);
      const { publicKey } = await keyRes.json();

      // 4. Subscribe
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(publicKey)
      });

      // 5. Send Subscription to Server
      await fetch(`${this.serviceUrl}/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription,
          websiteUrl: window.location.href // used server-side to derive identifier
        })
      });

      console.log("Push Notification Subscribed!");

    } catch (err) {
      console.error("Push Registration Error:", err);
    }
  }

  // Utility to convert VAPID key
  urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, "+")
      .replace(/_/g, "/");

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  disconnect() {
    if (this.eventSource) {
      this.eventSource.close();
      this.connected = false;
    }
  }
}

// Attach to window
window.SynapNotificationClient = SynapNotificationClient;
