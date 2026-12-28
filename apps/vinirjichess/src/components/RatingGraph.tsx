"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { EmptyState } from "./ui/EmptyState";
import { cn } from "@/lib/cn";

type RatingDataPoint = {
  date: string;
  rating: number;
  displayDate: string;
};

type ChartPoint = RatingDataPoint & {
  /** Unique ascending index — Recharts categorical X with duplicate labels drops the path. */
  i: number;
  ts: number;
};

export default function RatingGraph({
  data,
  className,
}: {
  data: RatingDataPoint[];
  className?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;

    const sync = () => {
      setReady(el.clientWidth > 0 && el.clientHeight > 0);
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const chartData = useMemo<ChartPoint[]>(
    () =>
      data.map((d, i) => ({
        ...d,
        i,
        ts: new Date(d.date).getTime() || i,
      })),
    [data],
  );

  if (data.length === 0) {
    return (
      <EmptyState
        icon={<TrendingUp className="h-5 w-5" />}
        title="No rating history yet"
        description="Play a few rated games and your progress will be charted here."
      />
    );
  }

  const ratings = chartData.map((d) => d.rating);
  const min = Math.min(...ratings);
  const max = Math.max(...ratings);
  const pad = Math.max((max - min) * 0.1, 25);

  // Show ~6–8 date ticks; always unique by index so the line never stalls.
  const tickIndexes = (() => {
    const n = chartData.length;
    if (n <= 8) return chartData.map((_, i) => i);
    const step = (n - 1) / 7;
    const idxs = Array.from({ length: 8 }, (_, k) => Math.round(k * step));
    return [...new Set(idxs)];
  })();

  return (
    <div
      ref={boxRef}
      className={cn(
        "h-[clamp(12rem,34dvh,22rem)] w-full min-w-0 sm:h-[clamp(14rem,40dvh,26rem)]",
        className,
      )}
    >
      {ready ? (
        <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={50}>
          <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: -12 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="rgba(23,23,23,0.08)" vertical={false} />
            <XAxis
              dataKey="i"
              type="number"
              domain={[0, Math.max(chartData.length - 1, 0)]}
              ticks={tickIndexes}
              tickFormatter={(i) => chartData[i as number]?.displayDate ?? ""}
              tick={{ fontSize: 11, fill: "#616875" }}
              tickLine={false}
              axisLine={{ stroke: "rgba(23,23,23,0.12)", strokeWidth: 1 }}
              allowDecimals={false}
            />
            <YAxis
              domain={[Math.floor((min - pad) / 25) * 25, Math.ceil((max + pad) / 25) * 25]}
              tick={{ fontSize: 11, fill: "#616875" }}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip
              cursor={{ stroke: "#171717", strokeWidth: 1, strokeDasharray: "4 4" }}
              contentStyle={{
                backgroundColor: "#fffce8",
                border: "1px solid rgba(217,209,11,0.45)",
                borderRadius: "7px",
                fontSize: "12px",
                boxShadow: "0 8px 24px rgba(23,23,23,0.08)",
              }}
              labelFormatter={(_, payload) => {
                const point = payload?.[0]?.payload as ChartPoint | undefined;
                if (!point) return "";
                const full = new Date(point.date);
                if (Number.isNaN(full.getTime())) return point.displayDate;
                return full.toLocaleString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                });
              }}
              labelStyle={{ color: "#171717", fontWeight: 500 }}
              formatter={(value) => [value as number, "Rating"]}
            />
            <Line
              type="linear"
              dataKey="rating"
              stroke="#171717"
              strokeWidth={2}
              connectNulls
              isAnimationActive={false}
              dot={{ fill: "#d9d10b", stroke: "#171717", strokeWidth: 1.5, r: 3 }}
              activeDot={{ r: 5, fill: "#d9d10b", stroke: "#171717", strokeWidth: 1.5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      ) : null}
    </div>
  );
}
