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
  Eye,
  EyeOff,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  X,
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
  confirmed: "bg-sky-50 text-[#1574A3] border-sky-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

const TAB_META: Record<AdminTab, { title: string; subtitle: string }> = {
  appointments: {
    title: "Appointments",
    subtitle: "Review incoming patient requests, confirm visits, or cancel to reopen slots.",
  },
  pricing: {
    title: "Services & Pricing",
    subtitle: "Edits sync live with the clinic website services table and Aria AI Receptionist.",
  },
  availability: {
    title: "Dates & Time Slots",
    subtitle: "Close full clinic days or lock individual hours across the booking flow.",
  },
};

function todayISOString(offsetDays = 0) {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function AdminDashboard() {
  const supabaseReady = isSupabaseConfigured();

  const [authChecked, setAuthChecked] = useState(!supabaseReady);
  const [authenticated, setAuthenticated] = useState(false);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<"all" | AppointmentStatus>("all");
  const [search, setSearch] = useState("");

  // Pricing edits
  const [priceDrafts, setPriceDrafts] = useState<
    Record<string, { priceRange: string; duration: string }>
  >({});
  const [savingSlug, setSavingSlug] = useState<string | null>(null);

  // Availability management
  const [newBlockedDate, setNewBlockedDate] = useState(() => todayISOString(0));
  const [newBlockedReason, setNewBlockedReason] = useState("Doctor unavailable");
  const [slotInspectDate, setSlotInspectDate] = useState(() => todayISOString(0));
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
    setConfirmDeleteId(null);
    await updateAppointmentStatus(id, status);
    await loadAllData();
    flashNotice(
      status === "cancelled"
        ? "Appointment cancelled and time slot reopened."
        : `Appointment marked as ${status}.`,
    );
  }

  async function handleDelete(id: string) {
    setConfirmDeleteId(null);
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
      flashNotice("Service pricing updated across the booking form, Services section, and Aria.");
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
      completed: appointments.filter((a) => a.status === "completed").length,
      cancelled: appointments.filter((a) => a.status === "cancelled").length,
      blocked: blockedDates.length,
    }),
    [appointments, blockedDates.length],
  );

  const navItems = useMemo(
    () => [
      { id: "appointments" as const, label: "Appointments", icon: Calendar, badge: counts.pending },
      { id: "pricing" as const, label: "Services & Pricing", icon: DollarSign, badge: 0 },
      { id: "availability" as const, label: "Dates & Time Slots", icon: CalendarOff, badge: counts.blocked },
    ],
    [counts.blocked, counts.pending],
  );

  if (!authChecked) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F4F7FA] p-6">
        <div className="flex flex-col items-center gap-3 text-sm font-medium text-[#4A6572]">
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-[#0B2A38]/15 border-t-[#1574A3]" />
          <span>Loading Doctor Portal...</span>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F4F7FA] px-4 py-10">
        <div className="grid w-full max-w-[880px] overflow-hidden rounded-[24px] border border-[#0B2A38]/10 bg-white shadow-[0_24px_64px_rgba(11,42,56,0.1)] lg:grid-cols-[0.9fr_1.1fr]">
          {/* Left brand panel */}
          <div className="flex flex-col justify-between bg-[#0B2A38] p-8 text-white sm:p-10">
            <div>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1574A3] text-base font-bold text-white">
                  {CLINIC_CONFIG.brandInitial}
                </span>
                <div className="leading-tight">
                  <p className="text-base font-bold text-white">{CLINIC_CONFIG.clinicName}</p>
                  <p className="text-xs font-medium text-white/65">Doctor Portal</p>
                </div>
              </div>

              <h1 className="mt-8 text-2xl font-bold leading-snug tracking-[-0.02em] text-white">
                Clinic operations, all in one console.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                {supabaseReady
                  ? "Authenticated via Supabase Auth and protected by Row Level Security policies."
                  : "Running in local browser demo mode until Supabase environment keys are connected."}
              </p>

              <ul className="mt-7 space-y-3 text-sm text-white/85">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5FD3F3]" />
                  <span>Confirm, complete, or cancel &amp; reopen slots</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5FD3F3]" />
                  <span>Update service pricing synced to / &amp; Aria</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5FD3F3]" />
                  <span>Block full clinic dates or individual hours</span>
                </li>
              </ul>
            </div>

            <div className="mt-10 flex items-center justify-between border-t border-white/12 pt-5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-white/80">
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                {supabaseReady ? "Supabase Postgres" : "Local Demo Store"}
              </span>
              <Link
                href="/"
                className="inline-flex items-center gap-1 font-semibold text-[#5FD3F3] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Site
              </Link>
            </div>
          </div>

          {/* Right sign-in form */}
          <div className="flex flex-col justify-center p-8 sm:p-10">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#1574A3]/20 bg-[#E7F4FA] px-3 py-1 text-xs font-semibold text-[#1574A3]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Authorized Staff Access
            </span>

            <h2 className="mt-4 text-2xl font-bold tracking-[-0.02em] text-[#0B2A38]">
              Sign in to Doctor Portal
            </h2>
            <p className="mt-1.5 text-sm text-[#4A6572]">
              {supabaseReady
                ? "Enter your doctor account email and password to continue."
                : "Enter the demo passcode below to preview the portal."}
            </p>

            <form onSubmit={handleLogin} className="mt-7 space-y-4">
              {supabaseReady ? (
                <>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-[#0B2A38]">
                      Doctor Email
                    </span>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="dr@gmail.com"
                      className="form-field"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-[#0B2A38]">
                      Password
                    </span>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="form-field pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#4A6572] hover:text-[#0B2A38]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </label>
                </>
              ) : (
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-[#0B2A38]">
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
                  <span className="mt-2 block text-xs text-[#4A6572]">
                    Demo passcode:{" "}
                    <code className="rounded bg-[#F1F6F9] px-1.5 py-0.5 font-semibold text-[#0B2A38]">
                      {CLINIC_CONFIG.doctorDemoPasscode}
                    </code>
                  </span>
                </label>
              )}

              {authError && (
                <p
                  role="alert"
                  className="rounded-[12px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="mt-2 h-12 w-full cursor-pointer rounded-[12px] bg-[#1574A3] px-6 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(21,116,163,0.22)] hover:bg-[#0B2A38] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {authBusy ? "Signing In..." : "Access Doctor Portal"}
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  const activeMeta = TAB_META[tab];

  return (
    <div className="min-h-screen bg-[#F4F7FA]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#0B2A38] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#1574A3] text-sm font-bold text-white">
            {CLINIC_CONFIG.brandInitial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{CLINIC_CONFIG.clinicName}</p>
            <p className="text-[11.5px] text-white/65">Doctor Portal</p>
          </div>
        </div>

        <nav aria-label="Doctor Portal sections" className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                  active
                    ? "bg-[#1574A3] text-white shadow-[0_6px_16px_rgba(21,116,163,0.3)]"
                    : "text-white/75 hover:bg-white/8 hover:text-white",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span
                    className={cn(
                      "tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold",
                      item.id === "appointments"
                        ? active
                          ? "bg-white text-[#0B2A38]"
                          : "bg-amber-400/20 text-amber-200"
                        : active
                          ? "bg-white/20 text-white"
                          : "bg-white/10 text-white/75",
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-white">
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              {supabaseReady ? "Supabase Connected" : "Local Demo Store"}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/65">
              <Database className="h-3 w-3" />
              {supabaseReady ? "RLS & slot locking active" : "Browser-synced state"}
            </p>
          </div>

          <Link
            href="/"
            className="flex w-full items-center gap-2 rounded-xl border border-white/12 px-3.5 py-2 text-xs font-semibold text-white/85 hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            View Clinic Site
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-white/75 hover:bg-red-500/15 hover:text-red-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 border-b border-[#0B2A38]/10 bg-[#0B2A38] text-white lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#1574A3] text-sm font-bold text-white">
              {CLINIC_CONFIG.brandInitial}
            </span>
            <div className="leading-tight">
              <p className="text-sm font-bold text-white">Doctor Portal</p>
              <p className="text-[11px] text-white/70">{CLINIC_CONFIG.brandPrimary}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAllData}
              aria-label="Refresh data"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg border border-white/15 text-white hover:bg-white/10"
            >
              <RefreshCw className={cn("h-4 w-4", loadingData && "animate-spin")} />
            </button>
            <Link
              href="/"
              aria-label="View clinic site"
              className="grid h-9 w-9 place-items-center rounded-lg border border-white/15 text-white hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg bg-white/10 text-white hover:bg-red-500/30"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto bg-white px-3 py-2 text-[#0B2A38]">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  active ? "bg-[#0B2A38] text-white" : "text-[#4A6572] hover:bg-[#F1F6F9]",
                )}
              >
                <item.icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Desktop Sticky Top Bar */}
        <div className="sticky top-0 z-20 hidden items-center justify-between gap-4 border-b border-[#0B2A38]/10 bg-white px-8 py-4 lg:flex">
          <div>
            <h1 className="text-xl font-bold tracking-[-0.02em] text-[#0B2A38]">
              {activeMeta.title}
            </h1>
            <p className="mt-0.5 text-xs text-[#4A6572]">{activeMeta.subtitle}</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadAllData}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#0B2A38]/14 bg-white px-3.5 text-xs font-semibold text-[#0B2A38] hover:bg-[#F4F7FA]"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loadingData && "animate-spin")} />
              Refresh
            </button>
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0B2A38] px-3.5 text-xs font-semibold text-white hover:bg-[#1574A3]"
            >
              View Clinic Site
            </Link>
          </div>
        </div>

        <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* KPI Metric Strip */}
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
            <div className="rounded-[16px] border border-[#0B2A38]/10 bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#4A6572]">Total Bookings</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#F1F6F9] text-[#0B2A38]">
                  <Calendar className="h-4 w-4" />
                </span>
              </div>
              <p className="tabular-nums mt-2.5 text-3xl font-bold tracking-[-0.02em] text-[#0B2A38]">
                {counts.total}
              </p>
            </div>

            <div className="rounded-[16px] border border-amber-200/80 bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-amber-800">Pending Review</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-50 text-amber-700">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <p className="tabular-nums mt-2.5 text-3xl font-bold tracking-[-0.02em] text-[#0B2A38]">
                {counts.pending}
              </p>
            </div>

            <div className="rounded-[16px] border border-sky-200/80 bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#1574A3]">Confirmed Visits</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E7F4FA] text-[#1574A3]">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <p className="tabular-nums mt-2.5 text-3xl font-bold tracking-[-0.02em] text-[#0B2A38]">
                {counts.confirmed}
              </p>
            </div>

            <div className="rounded-[16px] border border-[#0B2A38]/10 bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#4A6572]">Closed Dates</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#F1F6F9] text-[#4A6572]">
                  <CalendarOff className="h-4 w-4" />
                </span>
              </div>
              <p className="tabular-nums mt-2.5 text-3xl font-bold tracking-[-0.02em] text-[#0B2A38]">
                {counts.blocked}
              </p>
            </div>
          </div>

          {/* Notice Banner */}
          {notice && (
            <div
              role="status"
              className="mt-5 flex items-center justify-between gap-3 rounded-[12px] border border-[#1574A3]/30 bg-[#E7F4FA] px-4 py-3 text-sm font-medium text-[#0B2A38]"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1574A3]" />
                {notice}
              </span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notification"
                className="cursor-pointer text-[#4A6572] hover:text-[#0B2A38]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Tab 1: Appointments */}
          {tab === "appointments" && (
            <section className="mt-6 overflow-hidden rounded-[18px] border border-[#0B2A38]/10 bg-white">
              {/* Toolbar */}
              <div className="flex flex-col gap-3 border-b border-[#0B2A38]/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "all", label: "All", count: counts.total },
                      { id: "pending", label: "Pending", count: counts.pending },
                      { id: "confirmed", label: "Confirmed", count: counts.confirmed },
                      { id: "completed", label: "Completed", count: counts.completed },
                      { id: "cancelled", label: "Cancelled", count: counts.cancelled },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusFilter(st.id)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                        statusFilter === st.id
                          ? "bg-[#0B2A38] text-white"
                          : "bg-[#F4F7FA] text-[#4A6572] hover:bg-[#E7F4FA] hover:text-[#0B2A38]",
                      )}
                    >
                      <span>{st.label}</span>
                      <span
                        className={cn(
                          "tabular-nums rounded px-1.5 py-0.2 text-[10.5px]",
                          statusFilter === st.id
                            ? "bg-white/20 text-white"
                            : "bg-white text-[#4A6572]",
                        )}
                      >
                        {st.count}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8490]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search patient, service, date..."
                    aria-label="Search appointments"
                    className="h-9 w-full rounded-lg border border-[#0B2A38]/14 bg-[#F4F7FA] pl-9 pr-8 text-sm text-[#0B2A38] outline-none placeholder:text-[#6B8490] focus:border-[#1574A3] focus:bg-white"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#6B8490] hover:text-[#0B2A38]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {loadingData && appointments.length === 0 ? (
                <div className="divide-y divide-[#0B2A38]/8 p-5">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className="flex items-center gap-4 py-4">
                      <div className="h-10 w-10 animate-pulse rounded-full bg-[#F1F6F9]" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-44 animate-pulse rounded bg-[#F1F6F9]" />
                        <div className="h-3 w-64 animate-pulse rounded bg-[#F1F6F9]" />
                      </div>
                      <div className="hidden h-6 w-24 animate-pulse rounded-full bg-[#F1F6F9] sm:block" />
                    </div>
                  ))}
                </div>
              ) : filteredAppointments.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <Calendar className="mx-auto h-9 w-9 text-[#1574A3]/50" />
                  <p className="mt-3 text-base font-bold text-[#0B2A38]">No appointments found</p>
                  <p className="mx-auto mt-1 max-w-md text-sm text-[#4A6572]">
                    {search || statusFilter !== "all"
                      ? "Try clearing your search or status filter."
                      : "Submit a test booking on the clinic website and it will appear here right away."}
                  </p>
                  <div className="mt-5 flex items-center justify-center gap-2.5">
                    {(search || statusFilter !== "all") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setStatusFilter("all");
                        }}
                        className="cursor-pointer rounded-lg border border-[#0B2A38]/14 px-4 py-2 text-xs font-semibold text-[#0B2A38] hover:bg-[#F4F7FA]"
                      >
                        Reset Filters
                      </button>
                    )}
                    <Link
                      href="/#contact"
                      className="rounded-lg bg-[#1574A3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B2A38]"
                    >
                      Open Booking Form
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[#0B2A38]/8">
                  {filteredAppointments.map((appt) => {
                    const awaitingConfirmDelete = confirmDeleteId === appt.id;
                    return (
                      <article
                        key={appt.id}
                        className="p-5 transition-colors hover:bg-[#F8FBFD]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex min-w-0 items-start gap-3.5">
                            <span
                              aria-hidden="true"
                              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E7F4FA] text-xs font-bold text-[#1574A3]"
                            >
                              {getInitials(appt.fullName)}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-[15.5px] font-bold text-[#0B2A38]">
                                  {appt.fullName}
                                </h3>
                                <span
                                  className={cn(
                                    "rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.04em]",
                                    STATUS_BADGE[appt.status],
                                  )}
                                >
                                  {appt.status}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-xs text-[#4A6572]">
                                {appt.email}
                                {appt.phone ? ` · ${appt.phone}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="text-left sm:text-right">
                            <p className="tabular-nums text-sm font-bold text-[#0B2A38]">
                              {appt.preferredDate} · {appt.preferredTime}
                            </p>
                            <p className="mt-0.5 text-xs font-semibold text-[#1574A3]">
                              {appt.service}
                              {appt.servicePrice ? ` (${appt.servicePrice})` : ""}
                            </p>
                          </div>
                        </div>

                        {appt.message && (
                          <p className="mt-3 rounded-lg border border-[#0B2A38]/8 bg-[#F4F7FA] px-3.5 py-2.5 text-xs leading-relaxed text-[#4A6572]">
                            {appt.message}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          {appt.status !== "confirmed" && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(appt.id, "confirmed")}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1574A3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B2A38]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Confirm
                            </button>
                          )}
                          {appt.status !== "completed" && appt.status !== "cancelled" && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(appt.id, "completed")}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Mark Completed
                            </button>
                          )}
                          {appt.status !== "cancelled" && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(appt.id, "cancelled")}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel &amp; Reopen Slot
                            </button>
                          )}

                          <div className="ml-auto flex items-center gap-1.5">
                            {awaitingConfirmDelete ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(appt.id)}
                                  className="cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="cursor-pointer rounded-lg border border-[#0B2A38]/14 px-2.5 py-1.5 text-xs font-semibold text-[#4A6572] hover:bg-[#F4F7FA]"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(appt.id)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Tab 2: Services & Pricing */}
          {tab === "pricing" && (
            <section className="mt-6 grid gap-4 md:grid-cols-2">
              {servicesList.map((svc) => {
                const draft = priceDrafts[svc.slug] ?? {
                  priceRange: svc.priceRange,
                  duration: svc.duration,
                };
                const isDirty =
                  draft.priceRange !== svc.priceRange || draft.duration !== svc.duration;
                return (
                  <div
                    key={svc.slug}
                    className="flex flex-col rounded-[16px] border border-[#0B2A38]/10 bg-white p-5 sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base font-bold capitalize text-[#0B2A38]">{svc.title}</h2>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          isDirty
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-[#E7F4FA] text-[#1574A3]",
                        )}
                      >
                        {isDirty ? "Unsaved changes" : "Synced with / & Aria"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4A6572]">
                      {svc.description}
                    </p>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-[#0B2A38]">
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
                          className="form-field tabular-nums h-10! rounded-lg!"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-[#0B2A38]">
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
                          className="form-field h-10! rounded-lg!"
                        />
                      </label>
                    </div>

                    <div className="mt-5 flex items-center justify-end gap-2 border-t border-[#0B2A38]/8 pt-4">
                      {isDirty && (
                        <button
                          type="button"
                          onClick={() =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [svc.slug]: {
                                priceRange: svc.priceRange,
                                duration: svc.duration,
                              },
                            }))
                          }
                          className="cursor-pointer rounded-lg border border-[#0B2A38]/14 px-3.5 py-2 text-xs font-semibold text-[#4A6572] hover:bg-[#F4F7FA]"
                        >
                          Revert
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={savingSlug === svc.slug || !isDirty}
                        onClick={() => handleSaveService(svc.slug)}
                        className="cursor-pointer rounded-lg bg-[#1574A3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B2A38] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {savingSlug === svc.slug ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Tab 3: Dates & Time Slots */}
          {tab === "availability" && (
            <section className="mt-6 grid gap-6 xl:grid-cols-2">
              {/* Block Whole Dates */}
              <div className="rounded-[18px] border border-[#0B2A38]/10 bg-white p-5 sm:p-6">
                <h2 className="text-base font-bold text-[#0B2A38]">Closed Clinic Dates</h2>
                <p className="mt-1 text-xs text-[#4A6572]">
                  Block holidays or days off so visitors cannot select them. Sundays are closed
                  automatically.
                </p>

                <form onSubmit={handleBlockDate} className="mt-5 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold text-[#0B2A38]">Date</span>
                      <input
                        type="date"
                        required
                        min={todayISOString(0)}
                        value={newBlockedDate}
                        onChange={(e) => setNewBlockedDate(e.target.value)}
                        className="form-field tabular-nums h-10! rounded-lg!"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-semibold text-[#0B2A38]">
                        Reason
                      </span>
                      <input
                        type="text"
                        value={newBlockedReason}
                        onChange={(e) => setNewBlockedReason(e.target.value)}
                        placeholder="Holiday / Conference"
                        className="form-field h-10! rounded-lg!"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-lg bg-[#0B2A38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1574A3]"
                  >
                    Block / Toggle Date
                  </button>
                </form>

                <div className="mt-6 divide-y divide-[#0B2A38]/8 border-t border-[#0B2A38]/10">
                  {blockedDates.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#4A6572]">
                      No custom closed dates set.
                    </p>
                  ) : (
                    blockedDates.map((item) => (
                      <div
                        key={item.blockedDate}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div>
                          <span className="tabular-nums font-bold text-[#0B2A38]">
                            {item.blockedDate}
                          </span>
                          <span className="ml-2 text-xs text-[#4A6572]">{item.reason}</span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await toggleBlockedDate(item.blockedDate);
                            await loadAllData();
                            flashNotice(`Reopened ${item.blockedDate}.`);
                          }}
                          className="cursor-pointer rounded-lg border border-[#1574A3]/25 bg-[#E7F4FA] px-3 py-1 text-xs font-semibold text-[#1574A3] hover:bg-[#1574A3] hover:text-white"
                        >
                          Reopen
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Manage Specific Time Slots */}
              <div className="rounded-[18px] border border-[#0B2A38]/10 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#0B2A38]">Daily Slot Control</h2>
                    <p className="mt-1 text-xs text-[#4A6572]">
                      Inspect patient bookings or lock individual hours.
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSlotInspectDate(todayISOString(0))}
                      className={cn(
                        "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold",
                        slotInspectDate === todayISOString(0)
                          ? "bg-[#0B2A38] text-white"
                          : "bg-[#F4F7FA] text-[#4A6572] hover:text-[#0B2A38]",
                      )}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlotInspectDate(todayISOString(1))}
                      className={cn(
                        "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold",
                        slotInspectDate === todayISOString(1)
                          ? "bg-[#0B2A38] text-white"
                          : "bg-[#F4F7FA] text-[#4A6572] hover:text-[#0B2A38]",
                      )}
                    >
                      Tomorrow
                    </button>
                  </div>
                </div>

                <label className="mt-4 block">
                  <span className="mb-1 block text-xs font-semibold text-[#0B2A38]">
                    Inspect Date
                  </span>
                  <input
                    type="date"
                    value={slotInspectDate}
                    onChange={(e) => setSlotInspectDate(e.target.value)}
                    className="form-field tabular-nums h-10! rounded-lg!"
                  />
                </label>

                <div className="mt-5 divide-y divide-[#0B2A38]/8 border-t border-[#0B2A38]/10">
                  {TIME_SLOTS.map((slot) => {
                    const reason = slotStatusMap[slot];
                    const isBooked = reason === "booked";
                    const isBlocked = reason === "blocked";
                    return (
                      <div
                        key={slot}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <Clock className="h-4 w-4 text-[#1574A3]" />
                          <span className="tabular-nums text-sm font-semibold text-[#0B2A38]">
                            {slot}
                          </span>
                        </div>

                        {isBooked ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-[#1574A3]">
                            <Lock className="h-3 w-3" />
                            Booked by Patient
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleSlot(slot)}
                            className={cn(
                              "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                              isBlocked
                                ? "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"
                                : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
                            )}
                          >
                            {isBlocked ? (
                              <>
                                <Lock className="h-3 w-3" />
                                Blocked · Click to Open
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3 w-3" />
                                Open · Click to Block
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
    </div>
  );
}
