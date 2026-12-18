"use client";

import {
  ArrowRight,
  CalendarCheck2,
  Clock,
  DollarSign,
  TrendingUp,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  parseEstimatedPrice,
  type AppointmentRecord,
  type AppointmentStatus,
  type ClinicTimeSlot,
  type DynamicServiceItem,
} from "@/lib/clinic-store";
import { cn } from "@/lib/utils";

type Timeframe = "7d" | "30d" | "all";
type TrendMetric = "revenue" | "count";

const STATUS_META: Record<
  AppointmentStatus,
  { label: string; color: string; dotClass: string }
> = {
  confirmed: { label: "Confirmed", color: "#1574A3", dotClass: "bg-[#1574A3]" },
  pending: { label: "Pending", color: "#C89B54", dotClass: "bg-[#C89B54]" },
  completed: { label: "Completed", color: "#10B981", dotClass: "bg-emerald-500" },
  cancelled: { label: "Cancelled", color: "#94A3B8", dotClass: "bg-slate-400" },
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function toShortDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function toISODate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function AdminAnalytics({
  appointments,
  services,
  timeSlots,
  onOpenAppointments,
}: {
  appointments: AppointmentRecord[];
  services: DynamicServiceItem[];
  timeSlots: ClinicTimeSlot[];
  onOpenAppointments: () => void;
}) {
  const [timeframe, setTimeframe] = useState<Timeframe>("30d");
  const [trendMetric, setTrendMetric] = useState<TrendMetric>("revenue");
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);
  const [hoveredStatus, setHoveredStatus] = useState<AppointmentStatus | null>(null);

  const scopedAppointments = useMemo(() => {
    if (timeframe === "all") return appointments;
    const days = timeframe === "7d" ? 7 : 30;
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - days);
    return appointments.filter((appt) => {
      const refDate = appt.preferredDate || appt.createdAt.slice(0, 10);
      const parsed = new Date(`${refDate}T00:00:00`);
      if (Number.isNaN(parsed.getTime())) return true;
      return parsed >= cutoff;
    });
  }, [appointments, timeframe]);

  const kpis = useMemo(() => {
    const realized = scopedAppointments.filter(
      (a) => a.status === "confirmed" || a.status === "completed",
    );
    const pending = scopedAppointments.filter((a) => a.status === "pending");
    const nonCancelled = scopedAppointments.filter((a) => a.status !== "cancelled");
    const completed = scopedAppointments.filter((a) => a.status === "completed");

    const estRevenue = realized.reduce(
      (sum, a) => sum + parseEstimatedPrice(a.servicePrice),
      0,
    );
    const pendingPipeline = pending.reduce(
      (sum, a) => sum + parseEstimatedPrice(a.servicePrice),
      0,
    );
    const total = scopedAppointments.length;
    const confirmRate = total > 0 ? Math.round((realized.length / total) * 100) : 0;
    const avgValue =
      nonCancelled.length > 0
        ? Math.round(
            nonCancelled.reduce((sum, a) => sum + parseEstimatedPrice(a.servicePrice), 0) /
              nonCancelled.length,
          )
        : 0;

    return {
      estRevenue,
      pendingPipeline,
      total,
      pendingCount: pending.length,
      completedCount: completed.length,
      confirmRate,
      avgValue,
    };
  }, [scopedAppointments]);

  // Trend series grouped by preferredDate
  const trendSeries = useMemo(() => {
    const bucket = new Map<string, { label: string; count: number; revenue: number }>();

    if (timeframe === "7d") {
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const iso = toISODate(d);
        bucket.set(iso, { label: toShortDate(iso), count: 0, revenue: 0 });
      }
    } else if (timeframe === "30d") {
      // Group into 6 five-day bins ending today + future bookings up to +14d if any
      for (let i = 5; i >= 0; i -= 1) {
        const start = new Date();
        start.setDate(start.getDate() - i * 5);
        const key = toISODate(start);
        bucket.set(key, { label: toShortDate(key), count: 0, revenue: 0 });
      }
    }

    for (const appt of scopedAppointments) {
      const dateKey = appt.preferredDate || appt.createdAt.slice(0, 10);
      if (!dateKey) continue;
      const rev = appt.status === "cancelled" ? 0 : parseEstimatedPrice(appt.servicePrice);
      const existing = bucket.get(dateKey);
      if (existing) {
        existing.count += 1;
        existing.revenue += rev;
      } else {
        bucket.set(dateKey, { label: toShortDate(dateKey), count: 1, revenue: rev });
      }
    }

    return Array.from(bucket.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => ({ date, ...val }))
      .slice(-12);
  }, [scopedAppointments, timeframe]);

  // Status donut segments
  const statusBreakdown = useMemo(() => {
    const statuses: AppointmentStatus[] = ["confirmed", "pending", "completed", "cancelled"];
    const total = scopedAppointments.length;
    return statuses.map((status) => {
      const count = scopedAppointments.filter((a) => a.status === status).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return { status, count, pct, ...STATUS_META[status] };
    });
  }, [scopedAppointments]);

  // Revenue & count by service
  const serviceBreakdown = useMemo(() => {
    const map = new Map<string, { title: string; count: number; revenue: number }>();
    for (const svc of services) {
      map.set(svc.title.toLowerCase(), { title: svc.title, count: 0, revenue: 0 });
    }
    for (const appt of scopedAppointments) {
      if (appt.status === "cancelled") continue;
      const key = appt.service.toLowerCase();
      const existing = map.get(key) ?? { title: appt.service, count: 0, revenue: 0 };
      existing.count += 1;
      existing.revenue += parseEstimatedPrice(appt.servicePrice);
      map.set(key, existing);
    }
    const items = Array.from(map.values()).sort(
      (a, b) => b.revenue - a.revenue || b.count - a.count,
    );
    const maxRev = Math.max(1, ...items.map((i) => i.revenue));
    const totalRev = items.reduce((sum, i) => sum + i.revenue, 0);
    return { items, maxRev, totalRev };
  }, [scopedAppointments, services]);

  // Peak time slot demand
  const slotDemand = useMemo(() => {
    const map = new Map<string, number>();
    for (const slot of timeSlots) {
      map.set(slot.slotLabel, 0);
    }
    for (const appt of scopedAppointments) {
      if (appt.status === "cancelled") continue;
      map.set(appt.preferredTime, (map.get(appt.preferredTime) ?? 0) + 1);
    }
    const items = Array.from(map.entries()).map(([label, count]) => ({ label, count }));
    const maxCount = Math.max(1, ...items.map((i) => i.count));
    return { items, maxCount };
  }, [scopedAppointments, timeSlots]);

  const upcomingVisits = useMemo(() => {
    const today = toISODate(new Date());
    return appointments
      .filter(
        (a) =>
          (a.status === "pending" || a.status === "confirmed") && a.preferredDate >= today,
      )
      .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate))
      .slice(0, 5);
  }, [appointments]);

  // SVG Trend chart dimensions
  const chartW = 680;
  const chartH = 220;
  const padX = 42;
  const padY = 24;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;
  const maxTrendVal = Math.max(
    1,
    ...trendSeries.map((pt) => (trendMetric === "revenue" ? pt.revenue : pt.count)),
  );

  const trendPoints = trendSeries.map((pt, idx) => {
    const val = trendMetric === "revenue" ? pt.revenue : pt.count;
    const x =
      trendSeries.length <= 1
        ? chartW / 2
        : padX + (idx / (trendSeries.length - 1)) * innerW;
    const y = padY + innerH - (val / maxTrendVal) * innerH;
    return { ...pt, val, x, y };
  });

  const linePath = trendPoints
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    trendPoints.length > 0
      ? `${linePath} L ${trendPoints[trendPoints.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${trendPoints[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : "";

  // Donut SVG math
  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let cumulativeOffset = 0;
  const totalScoped = scopedAppointments.length;

  return (
    <div className="space-y-6">
      {/* Timeframe selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#0B2A38]">Practice Performance</p>
          <p className="text-xs text-[#4A6572]">
            Estimated sales are calculated from confirmed and completed treatment prices.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#0B2A38]/10 bg-white p-1">
          {(
            [
              { id: "7d", label: "Last 7 Days" },
              { id: "30d", label: "Last 30 Days" },
              { id: "all", label: "All Time" },
            ] as const
          ).map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setTimeframe(tf.id)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                timeframe === tf.id
                  ? "bg-[#0B2A38] text-white"
                  : "text-[#4A6572] hover:text-[#0B2A38]",
              )}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#0B2A38]/10 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4A6572]">Estimated Sales</span>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-2.5 text-2xl font-bold tracking-[-0.02em] text-[#0B2A38] sm:text-3xl">
            {formatCurrency(kpis.estRevenue)}
          </p>
          <p className="tabular-nums mt-1 text-[11.5px] text-[#4A6572]">
            {formatCurrency(kpis.pendingPipeline)} pending pipeline
          </p>
        </div>

        <div className="rounded-[16px] border border-[#0B2A38]/10 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4A6572]">Total Bookings</span>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E7F4FA] text-[#1574A3]">
              <CalendarCheck2 className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-2.5 text-2xl font-bold tracking-[-0.02em] text-[#0B2A38] sm:text-3xl">
            {kpis.total}
          </p>
          <p className="tabular-nums mt-1 text-[11.5px] text-amber-700">
            {kpis.pendingCount} awaiting confirmation
          </p>
        </div>

        <div className="rounded-[16px] border border-[#0B2A38]/10 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4A6572]">Confirmation Rate</span>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#F1F6F9] text-[#0B2A38]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-2.5 text-2xl font-bold tracking-[-0.02em] text-[#0B2A38] sm:text-3xl">
            {kpis.confirmRate}%
          </p>
          <p className="tabular-nums mt-1 text-[11.5px] text-[#4A6572]">
            {kpis.completedCount} visits completed
          </p>
        </div>

        <div className="rounded-[16px] border border-[#0B2A38]/10 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4A6572]">Avg. Booking Value</span>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-50 text-amber-700">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-2.5 text-2xl font-bold tracking-[-0.02em] text-[#0B2A38] sm:text-3xl">
            {formatCurrency(kpis.avgValue)}
          </p>
          <p className="mt-1 text-[11.5px] text-[#4A6572]">Per non-cancelled visit</p>
        </div>
      </div>

      {/* Row 1: Trend Chart + Status Donut */}
      <div className="grid gap-5 xl:grid-cols-[1.55fr_0.95fr]">
        {/* Sales & Appointments Trend Chart */}
        <div className="rounded-[18px] border border-[#0B2A38]/10 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0B2A38]">
                {trendMetric === "revenue" ? "Estimated Sales Trend" : "Appointments Trend"}
              </h2>
              <p className="mt-0.5 text-xs text-[#4A6572]">
                Hover points to inspect daily bookings and revenue
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-[#0B2A38]/10 bg-[#F4F7FA] p-0.5">
              <button
                type="button"
                onClick={() => setTrendMetric("revenue")}
                className={cn(
                  "cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                  trendMetric === "revenue"
                    ? "bg-white text-[#0B2A38] shadow-xs"
                    : "text-[#4A6572]",
                )}
              >
                Sales ($)
              </button>
              <button
                type="button"
                onClick={() => setTrendMetric("count")}
                className={cn(
                  "cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                  trendMetric === "count"
                    ? "bg-white text-[#0B2A38] shadow-xs"
                    : "text-[#4A6572]",
                )}
              >
                Appointments
              </button>
            </div>
          </div>

          <div className="relative mt-5">
            {trendPoints.length === 0 ? (
              <div className="grid h-[210px] place-items-center rounded-xl bg-[#F4F7FA] text-center text-xs text-[#4A6572]">
                No appointment data in this timeframe yet.
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-[220px] w-full overflow-visible"
                role="img"
                aria-label="Sales and appointments trend chart"
              >
                <defs>
                  <linearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1574A3" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#1574A3" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Horizontal gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = padY + innerH * (1 - frac);
                  const val = Math.round(maxTrendVal * frac);
                  return (
                    <g key={frac}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartW - padX}
                        y2={y}
                        stroke="rgba(11,42,56,0.08)"
                        strokeDasharray={frac === 0 ? undefined : "3 4"}
                      />
                      <text
                        x={padX - 8}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="10"
                        fill="#6B8490"
                      >
                        {trendMetric === "revenue" ? `$${val}` : val}
                      </text>
                    </g>
                  );
                })}

                {/* Area & line */}
                {areaPath && <path d={areaPath} fill="url(#trendAreaFill)" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#1574A3"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Points + X labels + hover targets */}
                {trendPoints.map((pt, idx) => {
                  const isHovered = hoveredTrendIdx === idx;
                  const showLabel =
                    trendPoints.length <= 7 || idx % 2 === 0 || idx === trendPoints.length - 1;
                  return (
                    <g
                      key={pt.date}
                      onMouseEnter={() => setHoveredTrendIdx(idx)}
                      onMouseLeave={() => setHoveredTrendIdx(null)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={pt.x - 18}
                        y={padY}
                        width={36}
                        height={innerH}
                        fill="transparent"
                      />
                      {isHovered && (
                        <line
                          x1={pt.x}
                          y1={padY}
                          x2={pt.x}
                          y2={padY + innerH}
                          stroke="#1574A3"
                          strokeOpacity="0.3"
                          strokeDasharray="3 3"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 5.5 : 3.5}
                        fill={isHovered ? "#0B2A38" : "#1574A3"}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      {showLabel && (
                        <text
                          x={pt.x}
                          y={chartH - 4}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#6B8490"
                        >
                          {pt.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            )}

            {hoveredTrendIdx !== null && trendPoints[hoveredTrendIdx] && (
              <div className="pointer-events-none mt-2 flex items-center justify-between rounded-xl border border-[#0B2A38]/10 bg-[#0B2A38] px-3.5 py-2 text-xs text-white sm:inline-flex sm:gap-4">
                <span className="font-semibold">{trendPoints[hoveredTrendIdx].label}</span>
                <span className="tabular-nums text-[#5FD3F3]">
                  {formatCurrency(trendPoints[hoveredTrendIdx].revenue)} est.
                </span>
                <span className="tabular-nums text-white/80">
                  {trendPoints[hoveredTrendIdx].count} bookings
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Appointment Status Donut */}
        <div className="rounded-[18px] border border-[#0B2A38]/10 bg-white p-5 sm:p-6">
          <h2 className="text-base font-bold text-[#0B2A38]">Status Breakdown</h2>
          <p className="mt-0.5 text-xs text-[#4A6572]">
            Share of appointments across workflow stages
          </p>

          <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:justify-around xl:flex-col">
            <div className="relative h-36 w-36 shrink-0">
              <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={donutRadius}
                  fill="none"
                  stroke="#EEF3F7"
                  strokeWidth="16"
                />
                {totalScoped > 0 &&
                  statusBreakdown.map((seg) => {
                    if (seg.count === 0) return null;
                    const segLen = (seg.count / totalScoped) * donutCircumference;
                    const dashOffset = -cumulativeOffset;
                    cumulativeOffset += segLen;
                    const active = hoveredStatus === seg.status;
                    return (
                      <circle
                        key={seg.status}
                        cx="70"
                        cy="70"
                        r={donutRadius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={active ? 19 : 16}
                        strokeDasharray={`${segLen} ${donutCircumference}`}
                        strokeDashoffset={dashOffset}
                        onMouseEnter={() => setHoveredStatus(seg.status)}
                        onMouseLeave={() => setHoveredStatus(null)}
                        className="cursor-pointer transition-all duration-200"
                      />
                    );
                  })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="tabular-nums text-2xl font-bold leading-none text-[#0B2A38]">
                  {hoveredStatus
                    ? statusBreakdown.find((s) => s.status === hoveredStatus)?.count ?? 0
                    : totalScoped}
                </span>
                <span className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#4A6572]">
                  {hoveredStatus ? STATUS_META[hoveredStatus].label : "Total"}
                </span>
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-2.5 text-xs">
              {statusBreakdown.map((seg) => (
                <div
                  key={seg.status}
                  onMouseEnter={() => setHoveredStatus(seg.status)}
                  onMouseLeave={() => setHoveredStatus(null)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 transition-colors",
                    hoveredStatus === seg.status
                      ? "border-[#1574A3]/40 bg-[#E7F4FA]/60"
                      : "border-[#0B2A38]/8 bg-[#FAFBFD]",
                  )}
                >
                  <span className="flex items-center gap-1.5 font-semibold text-[#0B2A38]">
                    <span className={cn("h-2 w-2 rounded-full", seg.dotClass)} />
                    {seg.label}
                  </span>
                  <span className="tabular-nums font-bold text-[#4A6572]">
                    {seg.count} ({seg.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Service Revenue Bars + Peak Slot Demand */}
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="rounded-[18px] border border-[#0B2A38]/10 bg-white p-5 sm:p-6">
          <h2 className="text-base font-bold text-[#0B2A38]">Sales &amp; Bookings by Service</h2>
          <p className="mt-0.5 text-xs text-[#4A6572]">
            Ranked by estimated revenue (non-cancelled bookings)
          </p>

          <div className="mt-5 space-y-4">
            {serviceBreakdown.items.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#4A6572]">No services configured.</p>
            ) : (
              serviceBreakdown.items.map((item) => {
                const widthPct = Math.round((item.revenue / serviceBreakdown.maxRev) * 100);
                const sharePct =
                  serviceBreakdown.totalRev > 0
                    ? Math.round((item.revenue / serviceBreakdown.totalRev) * 100)
                    : 0;
                return (
                  <div key={item.title}>
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-semibold capitalize text-[#0B2A38]">
                        {item.title}
                      </span>
                      <span className="tabular-nums font-bold text-[#0B2A38]">
                        {formatCurrency(item.revenue)}{" "}
                        <span className="font-medium text-[#4A6572]">
                          · {item.count} {item.count === 1 ? "visit" : "visits"} ({sharePct}%)
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#F1F6F9]">
                      <div
                        className="h-full rounded-full bg-[#1574A3] transition-all duration-500"
                        style={{ width: `${item.revenue > 0 ? Math.max(widthPct, 4) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-[18px] border border-[#0B2A38]/10 bg-white p-5 sm:p-6">
          <h2 className="text-base font-bold text-[#0B2A38]">Peak Time Slot Demand</h2>
          <p className="mt-0.5 text-xs text-[#4A6572]">
            Most requested clinic hours across active bookings
          </p>

          <div className="mt-5 space-y-3.5">
            {slotDemand.items.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#4A6572]">No time slots configured.</p>
            ) : (
              slotDemand.items.map((slot) => {
                const widthPct = Math.round((slot.count / slotDemand.maxCount) * 100);
                return (
                  <div key={slot.label} className="grid grid-cols-[140px_1fr_44px] items-center gap-3">
                    <span className="tabular-nums truncate text-xs font-semibold text-[#0B2A38]">
                      {slot.label}
                    </span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#F1F6F9]">
                      <div
                        className="h-full rounded-full bg-[#0B2A38] transition-all duration-500"
                        style={{ width: `${slot.count > 0 ? Math.max(widthPct, 6) : 0}%` }}
                      />
                    </div>
                    <span className="tabular-nums text-right text-xs font-bold text-[#4A6572]">
                      {slot.count}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Upcoming Visits Feed */}
      <div className="rounded-[18px] border border-[#0B2A38]/10 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0B2A38]">Upcoming Visits Queue</h2>
            <p className="mt-0.5 text-xs text-[#4A6572]">
              Next pending and confirmed appointments on the schedule
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAppointments}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#1574A3] hover:text-[#0B2A38]"
          >
            Manage All Appointments
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {upcomingVisits.length === 0 ? (
          <p className="mt-4 rounded-xl bg-[#F4F7FA] px-4 py-6 text-center text-xs text-[#4A6572]">
            No upcoming pending or confirmed visits scheduled yet.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#0B2A38]/8 border-t border-[#0B2A38]/8">
            {upcomingVisits.map((visit) => (
              <div
                key={visit.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#0B2A38]">{visit.fullName}</span>
                    <span className="tabular-nums rounded bg-[#F1F6F9] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#1574A3]">
                      {visit.bookingCode}
                    </span>
                  </div>
                  <p className="text-xs text-[#4A6572]">
                    {visit.service}
                    {visit.servicePrice ? ` (${visit.servicePrice})` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="tabular-nums inline-flex items-center gap-1 text-xs font-semibold text-[#0B2A38]">
                    <Clock className="h-3.5 w-3.5 text-[#1574A3]" />
                    {toShortDate(visit.preferredDate)} · {visit.preferredTime}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase",
                      visit.status === "confirmed"
                        ? "bg-sky-50 text-[#1574A3]"
                        : "bg-amber-50 text-amber-800",
                    )}
                  >
                    {visit.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
