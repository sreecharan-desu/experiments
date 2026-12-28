import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

export default function useLadderMeta() {
  const [meta, setMeta] = useState({
    ladderFormats: [],
    eventFormats: [],
    regions: [],
    upcomingTimeFilters: [],
    pastTimeFilters: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      setError("Sign in required");
      return;
    }

    fetch(`${API_URL}/api/ladders/meta`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data?.success) {
          throw new Error(data?.message || "Failed to load ladder settings");
        }
        const formats = data.ladderFormats || data.eventFormats || [];
        setMeta({
          ladderFormats: formats,
          eventFormats: formats,
          regions: data.regions || [],
          upcomingTimeFilters: data.upcomingTimeFilters || [],
          pastTimeFilters: data.pastTimeFilters || [],
        });
      })
      .catch((err) => {
        setError(err.message || "Failed to load settings");
      })
      .finally(() => setLoading(false));
  }, []);

  return { meta, loading, error };
}
