import webpush from "web-push";

// Initialize Web Push
if (
  process.env.VAPID_PUBLIC_KEY &&
  process.env.VAPID_PRIVATE_KEY &&
  process.env.VAPID_GMAIL
) {
  webpush.setVapidDetails(
    process.env.VAPID_GMAIL,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY,
  );
  console.log("Web Push initialized");
} else {
  console.warn("Web Push is NOT initialized (missing env vars)");
}

export default webpush;
