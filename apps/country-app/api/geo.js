// Vercel sets this from the visitor's IP at the edge (no third-party API).
export default function handler(req, res) {
  const code = String(req.headers["x-vercel-ip-country"] || "").toUpperCase();
  res.setHeader("Cache-Control", "s-maxage=3600");
  res.status(200).json({ country_code: code });
}
