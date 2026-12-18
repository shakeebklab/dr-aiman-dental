"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  Check,
  CircleCheck,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  RefreshCw,
  SearchCheck,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useBooking } from "@/components/BookingProvider";
import { Button } from "@/components/Button";
import {
  CLINIC_DATA_EVENT,
  createAppointment,
  fetchBlockedDates,
  fetchClinicTimeSlots,
  fetchDynamicServices,
  fetchUnavailableSlots,
  getRecentPatientBookings,
  isSundayISO,
  trackAppointmentStatus,
  type BlockedDateItem,
  type ClinicTimeSlot,
  type DynamicServiceItem,
  type RecentPatientBooking,
  type SlotUnavailableReason,
  type TrackedAppointment,
} from "@/lib/clinic-store";
import { CLINIC_CONFIG, TIME_SLOTS, services as defaultServices } from "@/lib/data";
import { cn } from "@/lib/utils";

function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getUpcomingClinicDays(count = 6) {
  const days: Array<{ iso: string; dayName: string; shortDate: string }> = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);

  while (days.length < count) {
    if (cursor.getDay() !== 0) {
      days.push({
        iso: toISODate(cursor),
        dayName: cursor.toLocaleDateString("en-US", { weekday: "short" }),
        shortDate: cursor.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function formatReadableDate(iso: string): string {
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  const parsed = new Date(year, month - 1, day);
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatServiceLabel(title: string): string {
  return title.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

interface ConfirmedBooking {
  bookingCode: string;
  fullName: string;
  email: string;
  service: string;
  servicePrice: string;
  preferredDate: string;
  preferredTime: string;
  backendMode: "supabase" | "demo";
  webhookSent: boolean;
}

const TRACK_STAGES = [
  { label: "Request Received", note: "Pending clinic confirmation" },
  { label: "Confirmed", note: "Visit locked with doctor" },
  { label: "Completed", note: "Thank you for visiting" },
] as const;

export function ContactForm() {
  const {
    selectedService,
    setSelectedService,
    activeTab,
    setActiveTab,
    preferredDate,
    setPreferredDate,
    preferredTime,
    setPreferredTime,
    trackingCode,
    setTrackingCode,
    trackingEmail,
    setTrackingEmail,
  } = useBooking();

  const upcomingDays = useMemo(() => getUpcomingClinicDays(6), []);
  const todayISO = useMemo(() => toISODate(new Date()), []);

  const [dynamicServices, setDynamicServices] = useState<DynamicServiceItem[]>(() =>
    defaultServices.map((s, idx) => ({
      slug: s.slug,
      title: s.title,
      description: s.description,
      priceRange: s.priceRange,
      duration: s.duration,
      sortOrder: idx + 1,
    })),
  );
  const [clinicSlots, setClinicSlots] = useState<ClinicTimeSlot[]>(() =>
    TIME_SLOTS.map((label, idx) => ({
      id: `init-${idx}`,
      slotLabel: label,
      sortOrder: idx + 1,
      isActive: true,
    })),
  );
  const [blockedDates, setBlockedDates] = useState<BlockedDateItem[]>([]);
  const [unavailableSlots, setUnavailableSlots] = useState<
    Record<string, SlotUnavailableReason>
  >({});
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Booking form fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmedBooking | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Tracking tab state
  const [recentBookings, setRecentBookings] = useState<RecentPatientBooking[]>([]);
  const [trackedResult, setTrackedResult] = useState<TrackedAppointment | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackingBusy, setTrackingBusy] = useState(false);

  const loadClinicMeta = useCallback(async () => {
    const [svcs, slots, blocked] = await Promise.all([
      fetchDynamicServices(),
      fetchClinicTimeSlots({ activeOnly: true }),
      fetchBlockedDates(),
    ]);
    if (svcs.length > 0) setDynamicServices(svcs);
    setClinicSlots(slots);
    setBlockedDates(blocked);
  }, []);

  const loadSlotsForDate = useCallback(async (dateISO: string) => {
    if (!dateISO) return;
    setLoadingSlots(true);
    try {
      const map = await fetchUnavailableSlots(dateISO);
      setUnavailableSlots(map);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    setRecentBookings(getRecentPatientBookings());
  }, [confirmation, activeTab]);

  useEffect(() => {
    if (!preferredDate && upcomingDays.length > 0) {
      setPreferredDate(upcomingDays[0].iso);
    }
  }, [preferredDate, setPreferredDate, upcomingDays]);

  useEffect(() => {
    loadClinicMeta();
    const onUpdated = () => {
      loadClinicMeta();
      if (preferredDate) loadSlotsForDate(preferredDate);
    };
    window.addEventListener(CLINIC_DATA_EVENT, onUpdated);
    window.addEventListener("storage", onUpdated);
    return () => {
      window.removeEventListener(CLINIC_DATA_EVENT, onUpdated);
      window.removeEventListener("storage", onUpdated);
    };
  }, [loadClinicMeta, loadSlotsForDate, preferredDate]);

  useEffect(() => {
    if (preferredDate) {
      loadSlotsForDate(preferredDate);
    }
  }, [preferredDate, loadSlotsForDate]);

  // Keep selected service synced if a service was added/deleted
  useEffect(() => {
    if (dynamicServices.length === 0) return;
    const exists = dynamicServices.some(
      (s) => s.title.toLowerCase() === selectedService.toLowerCase(),
    );
    if (!exists) {
      setSelectedService(dynamicServices[0].title);
    }
  }, [dynamicServices, selectedService, setSelectedService]);

  const blockedDateReason = useMemo(() => {
    if (!preferredDate) return null;
    if (isSundayISO(preferredDate)) {
      return "Clinic is closed on Sundays. Please pick a Monday–Saturday date.";
    }
    const found = blockedDates.find((d) => d.blockedDate === preferredDate);
    return found ? `Unavailable: ${found.reason}` : null;
  }, [blockedDates, preferredDate]);

  const activeSlotLabels = useMemo(
    () => clinicSlots.map((s) => s.slotLabel),
    [clinicSlots],
  );

  // Auto-select the first open slot when date or availability changes
  useEffect(() => {
    if (blockedDateReason || activeSlotLabels.length === 0) return;
    const currentValid =
      activeSlotLabels.includes(preferredTime) && !unavailableSlots[preferredTime];
    if (!currentValid) {
      const firstOpen = activeSlotLabels.find((slot) => !unavailableSlots[slot]);
      if (firstOpen) {
        setPreferredTime(firstOpen);
      } else {
        setPreferredTime("");
      }
    }
  }, [activeSlotLabels, blockedDateReason, preferredTime, setPreferredTime, unavailableSlots]);

  const availableSlotCount = useMemo(() => {
    if (blockedDateReason) return 0;
    return activeSlotLabels.filter((slot) => !unavailableSlots[slot]).length;
  }, [activeSlotLabels, blockedDateReason, unavailableSlots]);

  const selectedServiceObj = useMemo(
    () =>
      dynamicServices.find(
        (s) => s.title.toLowerCase() === selectedService.toLowerCase(),
      ) ?? dynamicServices[0],
    [dynamicServices, selectedService],
  );

  const calUrl = CLINIC_CONFIG.calBookingUrl.trim();
  const calEmbedUrl = useMemo(() => {
    if (!calUrl) return "";
    return calUrl.includes("?") ? `${calUrl}&embed=true` : `${calUrl}?embed=true`;
  }, [calUrl]);

  async function runTrackingLookup(code: string, mail: string) {
    setTrackError(null);
    const cleanCode = code.trim().toUpperCase();
    const cleanEmail = mail.trim().toLowerCase();

    if (!cleanCode || !cleanEmail) {
      setTrackError("Please enter both your Booking Reference Code and Email address.");
      return;
    }

    setTrackingBusy(true);
    try {
      const found = await trackAppointmentStatus(cleanCode, cleanEmail);
      if (!found) {
        setTrackedResult(null);
        setTrackError(
          "No appointment found matching that reference code and email. Please double-check both fields.",
        );
      } else {
        setTrackedResult(found);
      }
    } catch (err) {
      setTrackedResult(null);
      setTrackError(
        err instanceof Error ? err.message : "Could not check appointment status right now.",
      );
    } finally {
      setTrackingBusy(false);
    }
  }

  async function handleTrackSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runTrackingLookup(trackingCode, trackingEmail);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg("Please enter a valid email address so we can track your appointment.");
      return;
    }

    if (!preferredDate) {
      setErrorMsg("Please select an appointment date.");
      return;
    }

    if (blockedDateReason) {
      setErrorMsg(blockedDateReason);
      return;
    }

    if (!preferredTime || unavailableSlots[preferredTime]) {
      setErrorMsg("Please pick an available open time slot.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await createAppointment({
        fullName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        service: formatServiceLabel(selectedServiceObj?.title ?? selectedService),
        servicePrice: selectedServiceObj?.priceRange ?? "",
        preferredDate,
        preferredTime,
        message: trimmedMessage,
      });

      setConfirmation({
        bookingCode: result.appointment.bookingCode,
        fullName: trimmedName,
        email: trimmedEmail,
        service: result.appointment.service,
        servicePrice: result.appointment.servicePrice,
        preferredDate,
        preferredTime,
        backendMode: result.backendMode,
        webhookSent: result.webhookSent,
      });

      setTrackingCode(result.appointment.bookingCode);
      setTrackingEmail(trimmedEmail);
      setFullName("");
      setEmail("");
      setPhone("");
      setMessage("");
      await loadSlotsForDate(preferredDate);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : `We couldn't submit your booking right now. Please try again or call ${CLINIC_CONFIG.phone}.`,
      );
      await loadSlotsForDate(preferredDate);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  }

  return (
    <div className="rounded-[28px] border border-[#0B2A38]/10 bg-white p-6 shadow-[0_22px_60px_rgba(11,42,56,0.08)] sm:p-9">
      {/* Unmistakable 2-tab mode switch */}
      <div
        role="tablist"
        aria-label="Appointment options"
        className="mb-7 grid grid-cols-2 gap-1.5 rounded-[16px] border border-[#0B2A38]/8 bg-[#F1F6F9] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "book"}
          onClick={() => setActiveTab("book")}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-2 rounded-[12px] px-3 py-2.5 text-sm font-semibold transition-all duration-200",
            activeTab === "book"
              ? "bg-[#0B2A38] text-white shadow-[0_6px_16px_rgba(11,42,56,0.18)]"
              : "text-[#0B2A38] hover:bg-white/70",
          )}
        >
          <CalendarCheck2 className="h-4 w-4 shrink-0" />
          <span>Book Appointment</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "track"}
          onClick={() => setActiveTab("track")}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-2 rounded-[12px] px-3 py-2.5 text-sm font-semibold transition-all duration-200",
            activeTab === "track"
              ? "bg-[#1574A3] text-white shadow-[0_6px_16px_rgba(21,116,163,0.24)]"
              : "text-[#0B2A38] hover:bg-white/70",
          )}
        >
          <SearchCheck className="h-4 w-4 shrink-0" />
          <span>Track Status</span>
        </button>
      </div>

      {activeTab === "track" ? (
        <div role="tabpanel" aria-label="Track Appointment Status" className="space-y-6">
          <div className="border-b border-[#0B2A38]/10 pb-4">
            <h3 className="font-display text-xl font-semibold text-[#0B2A38] sm:text-2xl">
              Check Your Appointment Status
            </h3>
            <p className="mt-1 text-sm text-[#4A6572]">
              Enter your Booking Reference Code (shown after booking) and email address to see
              live confirmation status from the clinic.
            </p>
          </div>

          <form onSubmit={handleTrackSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#0B2A38]">
                  Booking Reference Code *
                </span>
                <input
                  type="text"
                  required
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value.toUpperCase())}
                  placeholder="VNC-7K3P9A"
                  className="form-field tabular-nums uppercase tracking-[0.06em]"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#0B2A38]">
                  Email Address *
                </span>
                <input
                  type="email"
                  required
                  value={trackingEmail}
                  onChange={(e) => setTrackingEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="form-field"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={trackingBusy}>
                {trackingBusy ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking Status...
                  </span>
                ) : (
                  "Check Status"
                )}
              </Button>
            </div>
          </form>

          {/* Recent bookings saved on this device */}
          {recentBookings.length > 0 && (
            <div className="rounded-[16px] border border-[#0B2A38]/8 bg-[#FAFBFD] p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#4A6572]">
                Recent Bookings on This Device
              </p>
              <div className="mt-3 space-y-2">
                {recentBookings.slice(0, 4).map((item) => (
                  <button
                    key={item.bookingCode}
                    type="button"
                    onClick={() => {
                      setTrackingCode(item.bookingCode);
                      setTrackingEmail(item.email);
                      runTrackingLookup(item.bookingCode, item.email);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border border-[#0B2A38]/10 bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#1574A3]/60 hover:bg-[#E7F4FA]/50"
                  >
                    <div className="min-w-0">
                      <span className="tabular-nums text-xs font-bold text-[#1574A3]">
                        {item.bookingCode}
                      </span>
                      <p className="truncate text-xs font-semibold text-[#0B2A38]">
                        {item.service} · {item.preferredDate}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#4A6572]">
                      Check →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence>
            {trackError && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-start gap-2.5 rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{trackError}</span>
              </motion.p>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {trackedResult && (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-[20px] border border-[#0B2A38]/12 bg-[#FAFBFD] p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#0B2A38]/10 pb-4">
                  <div>
                    <p className="tabular-nums text-xs font-bold uppercase tracking-[0.08em] text-[#1574A3]">
                      {trackedResult.bookingCode}
                    </p>
                    <h4 className="mt-1 text-lg font-bold text-[#0B2A38]">
                      {trackedResult.fullName}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.04em]",
                        trackedResult.status === "pending" &&
                          "border-amber-200 bg-amber-50 text-amber-800",
                        trackedResult.status === "confirmed" &&
                          "border-sky-200 bg-sky-50 text-[#1574A3]",
                        trackedResult.status === "completed" &&
                          "border-emerald-200 bg-emerald-50 text-emerald-700",
                        trackedResult.status === "cancelled" &&
                          "border-red-200 bg-red-50 text-red-700",
                      )}
                    >
                      {trackedResult.status}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        runTrackingLookup(trackedResult.bookingCode, trackingEmail)
                      }
                      aria-label="Refresh appointment status"
                      className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-[#0B2A38]/14 bg-white text-[#0B2A38] hover:border-[#1574A3] hover:text-[#1574A3]"
                    >
                      <RefreshCw className={cn("h-3.5 w-3.5", trackingBusy && "animate-spin")} />
                    </button>
                  </div>
                </div>

                {/* Visual Status Timeline */}
                {trackedResult.status === "cancelled" ? (
                  <div className="mt-5 flex flex-col gap-3 rounded-[14px] border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5 text-sm text-red-900">
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                      <div>
                        <p className="font-bold">Appointment Cancelled</p>
                        <p className="mt-0.5 text-xs text-red-800">
                          Your time slot has been reopened. You can book a new visit anytime.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedService(trackedResult.service);
                        setActiveTab("book");
                      }}
                      className="shrink-0 cursor-pointer rounded-full bg-[#0B2A38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1574A3]"
                    >
                      Book New Slot
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    {TRACK_STAGES.map((stage, idx) => {
                      const activeIndex =
                        trackedResult.status === "completed"
                          ? 2
                          : trackedResult.status === "confirmed"
                            ? 1
                            : 0;
                      const done = idx <= activeIndex;
                      const current = idx === activeIndex;
                      return (
                        <div
                          key={stage.label}
                          className={cn(
                            "rounded-[14px] border p-3.5 transition-colors",
                            done
                              ? current
                                ? "border-[#1574A3] bg-[#E7F4FA]"
                                : "border-emerald-200 bg-emerald-50/70"
                              : "border-[#0B2A38]/8 bg-white opacity-60",
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                                done
                                  ? current
                                    ? "bg-[#1574A3] text-white"
                                    : "bg-emerald-600 text-white"
                                  : "bg-slate-200 text-slate-600",
                              )}
                            >
                              {done && !current ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                            </span>
                            <span className="text-xs font-bold text-[#0B2A38]">{stage.label}</span>
                          </div>
                          <p className="mt-1.5 text-[11.5px] text-[#4A6572]">{stage.note}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <dl className="mt-5 grid gap-3 border-t border-[#0B2A38]/10 pt-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#4A6572]">
                      Treatment
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#0B2A38]">
                      {trackedResult.service}
                      {trackedResult.servicePrice ? ` (${trackedResult.servicePrice})` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#4A6572]">
                      Date
                    </dt>
                    <dd className="tabular-nums mt-0.5 font-semibold text-[#0B2A38]">
                      {formatReadableDate(trackedResult.preferredDate)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#4A6572]">
                      Time Slot
                    </dt>
                    <dd className="tabular-nums mt-0.5 font-semibold text-[#0B2A38]">
                      {trackedResult.preferredTime}
                    </dd>
                  </div>
                </dl>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : calUrl ? (
        <div role="tabpanel" aria-label="Book Appointment" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#0B2A38]/8 bg-[#F1F6F9] px-4 py-3 text-sm text-[#0B2A38]">
            <span className="font-semibold">Live Calendar · Real-time clinic availability</span>
            <a
              href={calUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#1574A3] hover:underline"
            >
              Open in new tab
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="overflow-hidden rounded-[18px] border border-[#0B2A38]/10 bg-[#F1F6F9]/40">
            <iframe
              src={calEmbedUrl}
              title={`Book an appointment at ${CLINIC_CONFIG.clinicName}`}
              className="h-[520px] w-full border-0"
              loading="lazy"
            />
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          role="tabpanel"
          aria-label="Book Appointment"
          className="space-y-6"
        >
          {/* Step 1: Treatment */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0B2A38]">
              1. Choose Treatment &amp; Fee
            </label>
            <select
              name="service"
              value={selectedService}
              onChange={(event) => setSelectedService(event.target.value)}
              className="form-field"
            >
              {dynamicServices.map((service) => (
                <option key={service.slug} value={service.title}>
                  {formatServiceLabel(service.title)} — {service.priceRange} ({service.duration})
                </option>
              ))}
            </select>
          </div>

          {/* Step 2: Date & Live Open Time Slots */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0B2A38]">
                2. Pick Date &amp; Live Open Slot
              </span>
              <input
                name="preferredDate"
                type="date"
                required
                min={todayISO}
                value={preferredDate}
                onChange={(event) => setPreferredDate(event.target.value)}
                aria-label="Pick a custom appointment date"
                className="tabular-nums inline-flex h-9 items-center rounded-lg border border-[#0B2A38]/14 bg-[#FAFBFD] px-3 text-xs font-semibold leading-none text-[#0B2A38] outline-none focus:border-[#1574A3]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {upcomingDays.map((day) => {
                const active = preferredDate === day.iso;
                const isBlocked = blockedDates.some((b) => b.blockedDate === day.iso);
                return (
                  <button
                    key={day.iso}
                    type="button"
                    disabled={isBlocked}
                    onClick={() => setPreferredDate(day.iso)}
                    className={cn(
                      "tabular-nums rounded-[12px] border px-2 py-2 text-center transition-all",
                      isBlocked
                        ? "cursor-not-allowed border-[#0B2A38]/8 bg-slate-100 text-slate-400 opacity-75"
                        : active
                          ? "cursor-pointer border-[#1574A3] bg-[#1574A3] text-white shadow-[0_6px_14px_rgba(21,116,163,0.22)]"
                          : "cursor-pointer border-[#0B2A38]/12 bg-[#FAFBFD] text-[#0B2A38] hover:border-[#1574A3]/55 hover:bg-[#E7F4FA]",
                    )}
                  >
                    <span className="block text-[10.5px] font-semibold uppercase opacity-80">
                      {day.dayName}
                    </span>
                    <span className="mt-0.5 block text-xs font-bold">
                      {isBlocked ? "Closed" : day.shortDate}
                    </span>
                  </button>
                );
              })}
            </div>

            {blockedDateReason ? (
              <div className="flex items-center gap-2 rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>{blockedDateReason}</span>
              </div>
            ) : (
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-[#4A6572]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Clock className="h-3.5 w-3.5 text-[#1574A3]" />
                    Live availability for {formatReadableDate(preferredDate)}
                  </span>
                  <span className="tabular-nums font-semibold">
                    {loadingSlots
                      ? "Checking..."
                      : `${availableSlotCount} of ${activeSlotLabels.length} open`}
                  </span>
                </div>

                {activeSlotLabels.length === 0 ? (
                  <p className="rounded-[12px] border border-dashed border-[#0B2A38]/15 bg-[#FAFBFD] px-4 py-4 text-center text-xs text-[#4A6572]">
                    No active clinic time slots configured right now. Please call{" "}
                    {CLINIC_CONFIG.phone}.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeSlotLabels.map((slot) => {
                      const reason = unavailableSlots[slot];
                      const isDisabled = Boolean(reason);
                      const active = !isDisabled && preferredTime === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => setPreferredTime(slot)}
                          className={cn(
                            "tabular-nums flex items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-[13px]",
                            isDisabled
                              ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                              : active
                                ? "cursor-pointer border-[#0B2A38] bg-[#0B2A38] text-white shadow-[0_6px_14px_rgba(11,42,56,0.18)]"
                                : "cursor-pointer border-[#0B2A38]/12 bg-white text-[#0B2A38] hover:border-[#1574A3]/60 hover:bg-[#E7F4FA]/70",
                          )}
                        >
                          <span className={cn(isDisabled && "line-through")}>{slot}</span>
                          {reason ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                              <Lock className="h-2.5 w-2.5" />
                              {reason === "booked" ? "Booked" : "Closed"}
                            </span>
                          ) : active ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#5FD3F3]" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step 3: Patient Details */}
          <div className="space-y-4 border-t border-[#0B2A38]/10 pt-5">
            <span className="block text-sm font-semibold text-[#0B2A38]">
              3. Your Contact Details
            </span>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#4A6572]">
                  Full Name *
                </span>
                <input
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Your Full Name"
                  className="form-field"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#4A6572]">
                  Email * (used to track status)
                </span>
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="form-field"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-[#4A6572]">
                  Phone (Optional)
                </span>
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="(512) 555-0140"
                  className="form-field"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-[#4A6572]">
                  Notes or Symptoms (Optional)
                </span>
                <textarea
                  name="message"
                  rows={3}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Share any dental goals, sensitivity, or insurance questions..."
                  className="form-field"
                />
              </label>
            </div>
          </div>

          <AnimatePresence>
            {errorMsg && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-start gap-2.5 rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </motion.p>
            )}
          </AnimatePresence>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Button
              type="submit"
              disabled={isSubmitting || Boolean(blockedDateReason) || availableSlotCount === 0}
            >
              {isSubmitting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Reserving Slot...
                </span>
              ) : (
                "Confirm Appointment"
              )}
            </Button>
          </div>

          {/* Confirmation Receipt with Reference Code */}
          <AnimatePresence>
            {confirmation && (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-[20px] border border-[#1574A3]/30 bg-[#E7F4FA]/75 p-5 text-sm text-[#0B2A38]"
              >
                <div className="flex items-start gap-3">
                  <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1574A3]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold text-[#0B2A38]">
                      Slot Reserved for {confirmation.fullName}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A6572]">
                      Your slot is locked so no one else can double-book it. Save your reference
                      code below to track live clinic confirmation anytime.
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#1574A3]/25 bg-white px-4 py-3">
                      <div>
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#4A6572]">
                          Booking Reference Code
                        </p>
                        <p className="tabular-nums mt-0.5 text-lg font-extrabold tracking-[0.06em] text-[#1574A3]">
                          {confirmation.bookingCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(confirmation.bookingCode)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0B2A38]/14 bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#0B2A38] hover:border-[#1574A3] hover:text-[#1574A3]"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Code
                          </>
                        )}
                      </button>
                    </div>

                    <dl className="mt-3 grid gap-3 border-t border-[#1574A3]/15 pt-3 sm:grid-cols-3">
                      <div>
                        <dt className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#1574A3]">
                          Service
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#0B2A38]">
                          {confirmation.service}
                          {confirmation.servicePrice ? ` (${confirmation.servicePrice})` : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#1574A3]">
                          Date
                        </dt>
                        <dd className="tabular-nums mt-0.5 font-semibold text-[#0B2A38]">
                          {formatReadableDate(confirmation.preferredDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#1574A3]">
                          Time Slot
                        </dt>
                        <dd className="tabular-nums mt-0.5 font-semibold text-[#0B2A38]">
                          {confirmation.preferredTime}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setTrackingCode(confirmation.bookingCode);
                          setTrackingEmail(confirmation.email);
                          setActiveTab("track");
                          runTrackingLookup(confirmation.bookingCode, confirmation.email);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#1574A3] hover:text-[#0B2A38]"
                      >
                        Track Status Live
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmation(null)}
                        className="cursor-pointer font-semibold text-[#4A6572] hover:underline"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      )}
    </div>
  );
}
