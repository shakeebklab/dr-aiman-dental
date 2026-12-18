"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CalendarOff,
  CheckCircle2,
  Clock,
  Database,
  DollarSign,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CLINIC_DATA_EVENT,
  deleteAppointment,
  fetchBlockedDates,
  fetchDynamicServices,
  fetchUnavailableSlots,
  isSupabaseConfigured,
  listAllAppointments,
  toggleBlockedDate,
  toggleBlockedSlot,
  updateAppointmentStatus,
  updateServicePricing,
  type AppointmentRecord,
  type AppointmentStatus,
  type BlockedDateItem,
  type DynamicServiceItem,
  type SlotUnavailableReason,
} from "@/lib/clinic-store";
import { CLINIC_CONFIG, TIME_SLOTS } from "@/lib/data";
import { getSupabaseClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type AdminTab = "appointments" | "pricing" | "availability";

const STATUS_BADGE: Record<AppointmentStatus, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-sky-50 text-[#1E84B5] border-sky-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-500 border-slate-200",
};

function todayISOString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function AdminDashboard() {
  const supabaseReady = isSupabaseConfigured();

  const [authChecked, setAuthChecked] = useState(!supabaseReady);
  const [authenticated, setAuthenticated] = useState(false);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>("appointments");
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [servicesList, setServicesList] = useState<DynamicServiceItem[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDateItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<"all" | AppointmentStatus>("all");
  const [search, setSearch] = useState("");

  // Pricing edits
  const [priceDrafts, setPriceDrafts] = useState<
    Record<string, { priceRange: string; duration: string }>
  >({});
  const [savingSlug, setSavingSlug] = useState<string | null>(null);

  // Availability management
  const [newBlockedDate, setNewBlockedDate] = useState(todayISOString);
  const [newBlockedReason, setNewBlockedReason] = useState("Doctor unavailable");
  const [slotInspectDate, setSlotInspectDate] = useState(todayISOString);
  const [slotStatusMap, setSlotStatusMap] = useState<Record<string, SlotUnavailableReason>>({});

  useEffect(() => {
    if (!supabaseReady) {
      const saved =
        typeof window !== "undefined" &&
        window.sessionStorage.getItem("clinic_admin_demo_auth") === "1";
      setAuthenticated(saved);
      setAuthChecked(true);
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setAuthenticated(Boolean(data.session));
      setAuthChecked(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthenticated(Boolean(session));
    });

    return () => listener.subscription.unsubscribe();
  }, [supabaseReady]);

  const loadAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [appts, svcs, blocked, slotsMap] = await Promise.all([
        listAllAppointments(),
        fetchDynamicServices(),
        fetchBlockedDates(),
        fetchUnavailableSlots(slotInspectDate),
      ]);
      setAppointments(appts);
      setServicesList(svcs);
      setBlockedDates(blocked);
      setSlotStatusMap(slotsMap);
      setPriceDrafts(
        Object.fromEntries(
          svcs.map((s) => [s.slug, { priceRange: s.priceRange, duration: s.duration }]),
        ),
      );
    } finally {
      setLoadingData(false);
    }
  }, [slotInspectDate]);

  useEffect(() => {
    if (!authenticated) return;
    loadAllData();
    const onUpdated = () => loadAllData();
    window.addEventListener(CLINIC_DATA_EVENT, onUpdated);
    window.addEventListener("storage", onUpdated);
    return () => {
      window.removeEventListener(CLINIC_DATA_EVENT, onUpdated);
      window.removeEventListener("storage", onUpdated);
    };
  }, [authenticated, loadAllData]);

  useEffect(() => {
    if (!authenticated || !slotInspectDate) return;
    fetchUnavailableSlots(slotInspectDate).then(setSlotStatusMap).catch(() => {});
  }, [authenticated, slotInspectDate]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);
    setAuthBusy(true);

    try {
      if (supabaseReady) {
        const supabase = getSupabaseClient();
        if (!supabase) throw new Error("Supabase client unavailable.");
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw new Error(error.message);
        setAuthenticated(true);
      } else {
        if (passcode.trim() !== CLINIC_CONFIG.doctorDemoPasscode) {
          throw new Error("Incorrect doctor passcode. Use the demo passcode shown below.");
        }
        window.sessionStorage.setItem("clinic_admin_demo_auth", "1");
        setAuthenticated(true);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    if (supabaseReady) {
      const supabase = getSupabaseClient();
      await supabase?.auth.signOut();
    } else if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("clinic_admin_demo_auth");
    }
    setAuthenticated(false);
  }

  function flashNotice(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  }

  async function handleStatusChange(id: string, status: AppointmentStatus) {
    await updateAppointmentStatus(id, status);
    await loadAllData();
    flashNotice(
      status === "cancelled"
        ? "Appointment cancelled and time slot reopened."
        : `Appointment marked as ${status}.`,
    );
  }

  async function handleDelete(id: string) {
    await deleteAppointment(id);
    await loadAllData();
    flashNotice("Appointment removed.");
  }

  async function handleSaveService(slug: string) {
    const draft = priceDrafts[slug];
    if (!draft) return;
    setSavingSlug(slug);
    try {
      await updateServicePricing(slug, {
        priceRange: draft.priceRange.trim(),
        duration: draft.duration.trim(),
      });
      await loadAllData();
      flashNotice("Service pricing updated across the booking form and AI Receptionist.");
    } finally {
      setSavingSlug(null);
    }
  }

  async function handleBlockDate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newBlockedDate) return;
    const isNowBlocked = await toggleBlockedDate(
      newBlockedDate,
      newBlockedReason.trim() || "Doctor unavailable",
    );
    await loadAllData();
    flashNotice(isNowBlocked ? `Blocked ${newBlockedDate}.` : `Reopened ${newBlockedDate}.`);
  }

  async function handleToggleSlot(slotTime: string) {
    if (!slotInspectDate) return;
    const nowBlocked = await toggleBlockedSlot(slotInspectDate, slotTime);
    await loadAllData();
    flashNotice(
      nowBlocked
        ? `Locked ${slotTime} on ${slotInspectDate}.`
        : `Reopened ${slotTime} on ${slotInspectDate}.`,
    );
  }

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.preferredDate.includes(q)
      );
    });
  }, [appointments, search, statusFilter]);

  const counts = useMemo(
    () => ({
      total: appointments.length,
      pending: appointments.filter((a) => a.status === "pending").length,
      confirmed: appointments.filter((a) => a.status === "confirmed").length,
      blocked: blockedDates.length,
    }),
    [appointments, blockedDates.length],
  );

  if (!authChecked) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#EFF8FF] p-6 text-[#0E384C]">
        <p className="text-sm font-semibold">Loading Doctor Portal...</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#EFF8FF] px-4 py-12">
        <div className="w-full max-w-[440px] rounded-[28px] border border-[#0E384C]/10 bg-white p-7 shadow-[0_24px_60px_rgba(14,56,76,0.12)] sm:p-9">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EFF8FF] px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-[#1E84B5]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Doctor Portal
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#527282] hover:text-[#1E84B5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Site
            </Link>
          </div>

          <h1 className="mt-5 text-2xl font-bold text-[#0E384C] sm:text-3xl">
            {CLINIC_CONFIG.clinicName}
          </h1>
          <p className="mt-2 text-sm text-[#527282]">
            {supabaseReady
              ? "Sign in with your Supabase doctor account to manage bookings, prices, and open dates."
              : "Sign in to view patient appointments, adjust treatment prices, and block dates or time slots."}
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {supabaseReady ? (
              <>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-[#0E384C]">
                    Doctor Email
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor@clinic.com"
                    className="form-field"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-[#0E384C]">Password</span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="form-field"
                  />
                </label>
              </>
            ) : (
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[#0E384C]">
                  Doctor Passcode
                </span>
                <input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter passcode"
                  className="form-field"
                />
                <span className="mt-2 block text-xs text-[#527282]">
                  Demo passcode:{" "}
                  <code className="rounded bg-[#EFF8FF] px-1.5 py-0.5 font-semibold text-[#0E384C]">
                    {CLINIC_CONFIG.doctorDemoPasscode}
                  </code>
                </span>
              </label>
            )}

            {authError && (
              <p className="rounded-[14px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full cursor-pointer rounded-full bg-[#1E84B5] px-6 py-3.5 text-sm font-bold text-white shadow-[0_14px_28px_rgba(30,132,181,0.25)] hover:bg-[#0E384C] disabled:opacity-60"
            >
              {authBusy ? "Signing In..." : "Access Doctor Portal"}
            </button>
          </form>

          {!supabaseReady && (
            <div className="mt-6 rounded-[16px] bg-[#EFF8FF] p-4 text-xs text-[#527282]">
              <p className="font-semibold text-[#0E384C]">Local Demo Mode Active</p>
              <p className="mt-1">
                To share bookings across all visitors globally, run{" "}
                <code className="text-[#0E384C]">supabase/schema.sql</code> in Supabase and add{" "}
                <code className="text-[#0E384C]">NEXT_PUBLIC_SUPABASE_URL</code> &amp;{" "}
                <code className="text-[#0E384C]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
              </p>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#EFF8FF] pb-16">
      {/* Top Bar */}
      <header className="border-b border-[#0E384C]/10 bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1E84B5] text-base font-bold text-white">
              {CLINIC_CONFIG.brandInitial}
            </span>
            <div>
              <h1 className="text-lg font-bold text-[#0E384C] sm:text-xl">
                {CLINIC_CONFIG.clinicName} · Doctor Portal
              </h1>
              <p className="flex items-center gap-1.5 text-xs text-[#527282]">
                <Database className="h-3.5 w-3.5 text-[#1E84B5]" />
                {supabaseReady
                  ? "Connected to Supabase Postgres"
                  : "Local Demo Store (Browser-synced)"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadAllData}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0E384C]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#0E384C] hover:bg-[#EFF8FF]"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loadingData && "animate-spin")} />
              Refresh
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0E384C]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#0E384C] hover:bg-[#EFF8FF]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              View Clinic Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0E384C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E84B5]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 pt-8 sm:px-6">
        {/* Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[20px] border border-[#0E384C]/8 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#527282]">
              Total Bookings
            </p>
            <p className="mt-2 text-3xl font-bold text-[#0E384C]">{counts.total}</p>
          </div>
          <div className="rounded-[20px] border border-[#0E384C]/8 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-amber-700">
              Pending Review
            </p>
            <p className="mt-2 text-3xl font-bold text-[#0E384C]">{counts.pending}</p>
          </div>
          <div className="rounded-[20px] border border-[#0E384C]/8 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#1E84B5]">
              Confirmed Visits
            </p>
            <p className="mt-2 text-3xl font-bold text-[#0E384C]">{counts.confirmed}</p>
          </div>
          <div className="rounded-[20px] border border-[#0E384C]/8 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#527282]">
              Closed Dates
            </p>
            <p className="mt-2 text-3xl font-bold text-[#0E384C]">{counts.blocked}</p>
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2 rounded-[16px] border border-[#1E84B5]/25 bg-white px-4 py-3 text-sm font-medium text-[#0E384C] shadow-xs"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1E84B5]" />
            <span>{notice}</span>
          </div>
        )}

        {/* Section Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: "appointments" as const, label: "Appointments", icon: Calendar },
            { id: "pricing" as const, label: "Services & Pricing", icon: DollarSign },
            { id: "availability" as const, label: "Dates & Time Slots", icon: CalendarOff },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all",
                tab === item.id
                  ? "bg-[#0E384C] text-white shadow-[0_10px_24px_rgba(14,56,76,0.2)]"
                  : "bg-white text-[#0E384C] hover:bg-white/80",
              )}
            >
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: Appointments */}
        {tab === "appointments" && (
          <section className="mt-6 rounded-[24px] border border-[#0E384C]/8 bg-white p-5 sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(["all", "pending", "confirmed", "completed", "cancelled"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={cn(
                        "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors",
                        statusFilter === st
                          ? "bg-[#1E84B5] text-white"
                          : "bg-[#EFF8FF] text-[#0E384C] hover:bg-[#1E84B5]/15",
                      )}
                    >
                      {st}
                    </button>
                  ),
                )}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#527282]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search patient, service, date..."
                  className="h-10 w-full rounded-full border border-[#0E384C]/12 bg-[#EFF8FF]/50 pl-9 pr-4 text-sm text-[#0E384C] outline-none focus:border-[#1E84B5] focus:bg-white"
                />
              </div>
            </div>

            {filteredAppointments.length === 0 ? (
              <div className="mt-8 rounded-[18px] border border-dashed border-[#0E384C]/15 bg-[#EFF8FF]/40 px-6 py-12 text-center">
                <Calendar className="mx-auto h-9 w-9 text-[#1E84B5]/60" />
                <p className="mt-3 text-base font-semibold text-[#0E384C]">
                  No appointments found
                </p>
                <p className="mt-1 text-sm text-[#527282]">
                  New bookings submitted on the clinic website will appear here immediately.
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {filteredAppointments.map((appt) => (
                  <article
                    key={appt.id}
                    className="rounded-[20px] border border-[#0E384C]/10 bg-[#EFF8FF]/40 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-lg font-bold text-[#0E384C]">{appt.fullName}</h3>
                          <span
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase",
                              STATUS_BADGE[appt.status],
                            )}
                          >
                            {appt.status}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#527282]">
                          {appt.email}
                          {appt.phone ? ` · ${appt.phone}` : ""}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-sm font-bold text-[#0E384C]">
                          {appt.preferredDate} · {appt.preferredTime}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-[#1E84B5]">
                          {appt.service}
                          {appt.servicePrice ? ` (${appt.servicePrice})` : ""}
                        </p>
                      </div>
                    </div>

                    {appt.message && (
                      <p className="mt-3 rounded-[12px] bg-white px-3.5 py-2.5 text-sm text-[#527282]">
                        {appt.message}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {appt.status !== "confirmed" && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(appt.id, "confirmed")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1E84B5] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0E384C]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirm
                        </button>
                      )}
                      {appt.status !== "completed" && appt.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(appt.id, "completed")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Mark Completed
                        </button>
                      )}
                      {appt.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(appt.id, "cancelled")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel &amp; Reopen Slot
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(appt.id)}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Services & Pricing */}
        {tab === "pricing" && (
          <section className="mt-6 rounded-[24px] border border-[#0E384C]/8 bg-white p-5 sm:p-7">
            <h2 className="text-xl font-bold text-[#0E384C]">Treatment Pricing &amp; Durations</h2>
            <p className="mt-1 text-sm text-[#527282]">
              Changes saved here update the booking form and AI Receptionist quotes automatically.
            </p>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {servicesList.map((svc) => {
                const draft = priceDrafts[svc.slug] ?? {
                  priceRange: svc.priceRange,
                  duration: svc.duration,
                };
                return (
                  <div
                    key={svc.slug}
                    className="rounded-[20px] border border-[#0E384C]/10 bg-[#EFF8FF]/45 p-5"
                  >
                    <h3 className="text-lg font-bold capitalize text-[#0E384C]">{svc.title}</h3>
                    <p className="mt-1 text-xs text-[#527282]">{svc.description}</p>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-[#0E384C]">
                          Price / Range
                        </span>
                        <input
                          type="text"
                          value={draft.priceRange}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [svc.slug]: { ...draft, priceRange: e.target.value },
                            }))
                          }
                          className="form-field h-11!"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-[#0E384C]">
                          Duration
                        </span>
                        <input
                          type="text"
                          value={draft.duration}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [svc.slug]: { ...draft, duration: e.target.value },
                            }))
                          }
                          className="form-field h-11!"
                        />
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={savingSlug === svc.slug}
                      onClick={() => handleSaveService(svc.slug)}
                      className="mt-4 cursor-pointer rounded-full bg-[#1E84B5] px-5 py-2 text-xs font-bold text-white hover:bg-[#0E384C] disabled:opacity-60"
                    >
                      {savingSlug === svc.slug ? "Saving..." : "Save Price"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Tab 3: Dates & Time Slots */}
        {tab === "availability" && (
          <section className="mt-6 grid gap-6 lg:grid-cols-2">
            {/* Block Whole Dates */}
            <div className="rounded-[24px] border border-[#0E384C]/8 bg-white p-5 sm:p-7">
              <h2 className="text-xl font-bold text-[#0E384C]">Block Clinic Dates</h2>
              <p className="mt-1 text-sm text-[#527282]">
                Mark holidays or days off so patients cannot pick those dates. (Sundays are closed
                automatically.)
              </p>

              <form onSubmit={handleBlockDate} className="mt-5 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-[#0E384C]">Date</span>
                    <input
                      type="date"
                      required
                      min={todayISOString()}
                      value={newBlockedDate}
                      onChange={(e) => setNewBlockedDate(e.target.value)}
                      className="form-field h-11!"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-[#0E384C]">Reason</span>
                    <input
                      type="text"
                      value={newBlockedReason}
                      onChange={(e) => setNewBlockedReason(e.target.value)}
                      placeholder="Holiday / Conference"
                      className="form-field h-11!"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="cursor-pointer rounded-full bg-[#0E384C] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E84B5]"
                >
                  Block / Toggle Date
                </button>
              </form>

              <div className="mt-6 space-y-2.5">
                {blockedDates.length === 0 ? (
                  <p className="rounded-[14px] bg-[#EFF8FF]/60 px-4 py-3 text-xs text-[#527282]">
                    No custom closed dates set.
                  </p>
                ) : (
                  blockedDates.map((item) => (
                    <div
                      key={item.blockedDate}
                      className="flex items-center justify-between gap-3 rounded-[14px] border border-[#0E384C]/10 bg-[#EFF8FF]/50 px-4 py-2.5 text-sm"
                    >
                      <div>
                        <span className="font-bold text-[#0E384C]">{item.blockedDate}</span>
                        <span className="ml-2 text-xs text-[#527282]">({item.reason})</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await toggleBlockedDate(item.blockedDate);
                          await loadAllData();
                          flashNotice(`Reopened ${item.blockedDate}.`);
                        }}
                        className="cursor-pointer text-xs font-semibold text-[#1E84B5] hover:underline"
                      >
                        Reopen
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Manage Specific Time Slots */}
            <div className="rounded-[24px] border border-[#0E384C]/8 bg-white p-5 sm:p-7">
              <h2 className="text-xl font-bold text-[#0E384C]">Manage Time Slots by Date</h2>
              <p className="mt-1 text-sm text-[#527282]">
                Inspect booked slots or lock individual hours for breaks or procedures.
              </p>

              <label className="mt-5 block">
                <span className="mb-1 block text-xs font-semibold text-[#0E384C]">
                  Inspect Date
                </span>
                <input
                  type="date"
                  value={slotInspectDate}
                  onChange={(e) => setSlotInspectDate(e.target.value)}
                  className="form-field h-11!"
                />
              </label>

              <div className="mt-5 space-y-2.5">
                {TIME_SLOTS.map((slot) => {
                  const reason = slotStatusMap[slot];
                  const isBooked = reason === "booked";
                  const isBlocked = reason === "blocked";
                  return (
                    <div
                      key={slot}
                      className="flex items-center justify-between gap-3 rounded-[14px] border border-[#0E384C]/10 bg-[#EFF8FF]/40 px-4 py-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className="h-4 w-4 text-[#1E84B5]" />
                        <span className="text-sm font-semibold text-[#0E384C]">{slot}</span>
                      </div>

                      {isBooked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-[#1E84B5]">
                          <Lock className="h-3 w-3" />
                          Booked by Patient
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleSlot(slot)}
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors",
                            isBlocked
                              ? "bg-amber-100 text-amber-900 hover:bg-amber-200"
                              : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200",
                          )}
                        >
                          {isBlocked ? (
                            <>
                              <Lock className="h-3 w-3" />
                              Blocked (Click to Open)
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3 w-3" />
                              Open (Click to Block)
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
