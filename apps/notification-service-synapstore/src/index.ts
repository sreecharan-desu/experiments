import "dotenv/config"; // Ensure env vars are loaded before any other imports
import express from "express";
import cors from "cors";
import notifyRouter from "./api/notifyRoute";
import { sseHandler } from "./realtime/sseServer";

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors({ origin: process.env.ORIGIN_WHITELIST?.split(",") || "*" }));
app.use(express.json());
app.use("/public", express.static("public"));

// API Routes
app.use("/", notifyRouter);

app.get("/", (req, res) => {
  res.send("Notification Service is running.");
});
// Realtime SSE Route
app.get("/events", sseHandler);

// Health Check
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "notification-service" });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Notification Service running on port ${PORT}`);
});
