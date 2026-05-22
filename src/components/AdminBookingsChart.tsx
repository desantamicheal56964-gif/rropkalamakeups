import React, { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";
import { Booking } from "../types";
import { Calendar, Sparkles, Database } from "lucide-react";

interface AdminBookingsChartProps {
  bookings: Booking[];
}

export default function AdminBookingsChart({ bookings }: AdminBookingsChartProps) {
  const [chartType, setChartType] = useState<"scheduled" | "created">("scheduled");

  // Calculate last 7 days including today (May 22, 2026 based on workspace time)
  const chartData = useMemo(() => {
    const today = new Date("2026-05-22");
    
    // In case there are dates further down or if we fall back to system time, let's use a dynamic reference date
    const referenceDate = bookings.length > 0
      ? new Date(Math.max(...bookings.map(b => new Date(b.date).getTime()), today.getTime()))
      : today;

    // Generate last 7 days array
    const days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(referenceDate);
      d.setDate(referenceDate.getDate() - i);
      return d.toISOString().split("T")[0]; // YYYY-MM-DD
    }).reverse();

    return days.map(dayStr => {
      // Bookings scheduled for this specific date
      const scheduledCount = bookings.filter(b => b.date === dayStr).length;

      // Bookings submitted on this date
      const createdCount = bookings.filter(b => {
        if (!b.createdAt) return false;
        return b.createdAt.startsWith(dayStr);
      }).length;

      const dateObj = new Date(dayStr);
      const displayDate = dateObj.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
      });
      const weekday = dateObj.toLocaleDateString("en-US", { weekday: "short" });

      return {
        dateStr: dayStr,
        display: `${weekday}, ${displayDate}`,
        "Scheduled Appointments": scheduledCount,
        "Bookings Submitted": createdCount
      };
    });
  }, [bookings]);

  // Aggregate stats
  const totalVolume = useMemo(() => {
    return chartData.reduce((sum, item) => sum + (chartType === "scheduled" ? item["Scheduled Appointments"] : item["Bookings Submitted"]), 0);
  }, [chartData, chartType]);

  const peakDay = useMemo(() => {
    let max = -1;
    let dayLabel = "N/A";
    chartData.forEach(item => {
      const count = chartType === "scheduled" ? item["Scheduled Appointments"] : item["Bookings Submitted"];
      if (count > max) {
        max = count;
        dayLabel = item.display;
      }
    });
    return { label: dayLabel, count: max };
  }, [chartData, chartType]);

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 rounded-3xl shadow-sm space-y-4">
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-100 dark:border-stone-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1 px-2 rounded-full bg-rose-50 dark:bg-rose-950/30 text-rose-700 text-[9px] font-bold font-mono tracking-wider inline-flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 animate-pulse" />
              INTELLIGENT INSIGHTS
            </span>
          </div>
          <h3 className="font-display text-2xl text-rose-800 dark:text-rose-400 mt-1 font-semibold italic">
            Appointment Activity Trends
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 font-sans">
            Operational workload distribution plotting active client bookings over a 7-day period.
          </p>
        </div>

        {/* Filter Slider Toggle */}
        <div className="inline-flex rounded-xl bg-stone-100 dark:bg-stone-800 p-1 border border-stone-200/50 dark:border-stone-800">
          <button
            onClick={() => setChartType("scheduled")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono tracking-tight transition-all duration-200 cursor-pointer ${
              chartType === "scheduled"
                ? "bg-rose-700 text-white shadow-sm"
                : "text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100"
            }`}
          >
            Scheduled Date
          </button>
          <button
            onClick={() => setChartType("created")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono tracking-tight transition-all duration-200 cursor-pointer ${
              chartType === "created"
                ? "bg-[#B76E79] text-white shadow-sm"
                : "text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100"
            }`}
          >
            Created Date
          </button>
        </div>
      </div>

      {/* Mini stats dashboard */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-1">
        <div className="p-3 bg-stone-50 dark:bg-stone-800/40 rounded-2xl border border-stone-100 dark:border-stone-800/60">
          <span className="text-[10px] uppercase font-mono tracking-wider text-stone-400 block">Total Volume</span>
          <span className="text-xl font-bold text-stone-800 dark:text-stone-100 font-display mt-0.5 block">
            {totalVolume} clients
          </span>
        </div>
        <div className="p-3 bg-stone-50 dark:bg-stone-800/40 rounded-2xl border border-stone-100 dark:border-stone-800/60">
          <span className="text-[10px] uppercase font-mono tracking-wider text-stone-400 block">Peak Load Day</span>
          <span className="text-xl font-bold text-rose-700 dark:text-rose-400 mt-0.5 block font-display truncate">
            {peakDay.count > 0 ? peakDay.label : "None"}
          </span>
        </div>
        <div className="p-3 bg-stone-50 dark:bg-stone-800/40 rounded-2xl border border-stone-100 dark:border-stone-800/60">
          <span className="text-[10px] uppercase font-mono tracking-wider text-stone-400 block">Peak Slot Count</span>
          <span className="text-xl font-bold text-stone-800 dark:text-stone-100 font-display mt-0.5 block">
            {peakDay.count > 0 ? `${peakDay.count} active` : "0 active"}
          </span>
        </div>
        <div className="p-3 bg-stone-50 dark:bg-stone-800/40 rounded-2xl border border-stone-100 dark:border-stone-800/60">
          <span className="text-[10px] uppercase font-mono tracking-wider text-stone-400 block">Database Hub</span>
          <span className="text-xl font-bold text-rose-800 dark:text-rose-405 mt-0.5 block font-display flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
            Cloud Safe
          </span>
        </div>
      </div>

      {/* Recharts Container */}
      <div className="h-72 w-full pt-4">
        {bookings.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center border-2 border-dashed border-stone-100 dark:border-stone-800 rounded-3xl p-8 text-center bg-stone-50/50 dark:bg-stone-900/10">
            <Calendar className="w-8 h-8 text-stone-300 dark:text-stone-700 animate-bounce mb-2" />
            <span className="text-xs font-semibold text-stone-600 dark:text-stone-400 block">No Booking Data Available</span>
            <span className="text-[10px] text-stone-400 max-w-xs mt-1 block">Logs will populate automatically once users secure bookings.</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorScheduled" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#BE123C" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#BE123C" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#B76E79" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#B76E79" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5DCD3" className="opacity-30" />
              <XAxis
                dataKey="display"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#78716C", fontSize: 10, fontFamily: "monospace" }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#78716C", fontSize: 10, fontFamily: "monospace" }}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(255, 255, 255, 0.95)",
                  border: "1px solid #E5DCD3",
                  borderRadius: "16px",
                  fontSize: "11px",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
                  color: "#1C1917"
                }}
                labelStyle={{ fontWeight: "700", marginBottom: "4px", color: "#1C1917" }}
              />
              <Legend 
                verticalAlign="top" 
                height={36} 
                iconType="circle" 
                wrapperStyle={{ fontSize: "11px", fontFamily: "monospace" }} 
              />
              {chartType === "scheduled" ? (
                <Area
                  type="monotone"
                  dataKey="Scheduled Appointments"
                  stroke="#BE123C"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorScheduled)"
                  activeDot={{ r: 5 }}
                />
              ) : (
                <Area
                  type="monotone"
                  dataKey="Bookings Submitted"
                  stroke="#B76E79"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorCreated)"
                  activeDot={{ r: 5 }}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
