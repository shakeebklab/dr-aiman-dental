"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  CalendarCheck2,
  CircleCheck,
  Clock,
  ExternalLink,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useBooking } from "@/components/BookingProvider";
import { Button } from "@/components/Button";
import { CLINIC_CONFIG, services } from "@/lib/data";
import { cn } from "@/lib/utils";

const TIME_SLOTS = [
  "09:00 AM – 10:00 AM",
  "10:30 AM – 11:30 AM",
  "12:00 PM – 01:00 PM",
  "02:00 PM – 03:00 PM",
  "03:30 PM – 04:30 PM",
  "05:00 PM – 06:00 PM",
];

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
    // Clinic is open Mon–Sat (skip Sunday = 0)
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
  fullName: string;
  email: string;
  service: string;
  preferredDate: string;
  preferredTime: string;
  mode: "webhook" | "demo";
}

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
  } = useBooking();

  const upcomingDays = useMemo(() => getUpcomingClinicDays(6), []);
  const todayISO = useMemo(() => toISODate(new Date()), []);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmedBooking | null>(null);

  // Initialize default date to the first upcoming clinic day if not already set.
  useEffect(() => {
    if (!preferredDate && upcomingDays.length > 0) {
      setPreferredDate(upcomingDays[0].iso);
    }
  }, [preferredDate, setPreferredDate, upcomingDays]);

  const calUrl = CLINIC_CONFIG.calBookingUrl.trim();
  const calEmbedUrl = useMemo(() => {
    if (!calUrl) return "";
    return calUrl.includes("?") ? `${calUrl}&embed=true` : `${calUrl}?embed=true`;
  }, [calUrl]);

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
      setErrorMsg("Please enter a valid email address so we can send your confirmation.");
      return;
    }

    if (!preferredDate) {
      setErrorMsg("Please select a preferred appointment date.");
      return;
    }

    if (!preferredTime) {
      setErrorMsg("Please choose a preferred time slot.");
      return;
    }

    setIsSubmitting(true);

    const payload = {
      clinic: CLINIC_CONFIG.clinicName,
      fullName: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone || "Not provided",
      service: formatServiceLabel(selectedService),
      preferredDate,
      preferredTime,
      message: trimmedMessage || "Requested appointment via clinic website.",
      source: "website-booking-form",
      submittedAt: new Date().toISOString(),
    };

    try {
      const webhookUrl = CLINIC_CONFIG.makeWebhookUrl.trim();
      if (webhookUrl) {
        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(`Webhook responded with status ${response.status}`);
        }

        setConfirmation({
          fullName: trimmedName,
          email: trimmedEmail,
          service: payload.service,
          preferredDate,
          preferredTime,
          mode: "webhook",
        });
      } else {
        // Smooth demo mode when MAKE_WEBHOOK_URL is not yet configured.
        await new Promise((resolve) => setTimeout(resolve, 550));
        setConfirmation({
          fullName: trimmedName,
          email: trimmedEmail,
          service: payload.service,
          preferredDate,
          preferredTime,
          mode: "demo",
        });
      }

      setFullName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch {
      setErrorMsg(
        `We couldn't submit your request right now. Please try again or call us directly at ${CLINIC_CONFIG.phone}.`,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="rounded-[24px] bg-white p-5 shadow-[0_24px_70px_rgba(14,56,76,0.1)] sm:rounded-[30px] sm:p-9">
      {/* Booking mode tabs */}
      <div
        role="tablist"
        aria-label="Booking options"
        className="mb-6 grid grid-cols-2 gap-2 rounded-[18px] bg-[#EFF8FF] p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "request"}
          onClick={() => setActiveTab("request")}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-2 rounded-[14px] px-3 py-2.5 text-sm font-semibold transition-all duration-300 sm:px-4 sm:text-[15px]",
            activeTab === "request"
              ? "bg-[#0E384C] text-white shadow-[0_8px_20px_rgba(14,56,76,0.18)]"
              : "text-[#0E384C] hover:bg-white/70",
          )}
        >
          <CalendarCheck2 className="h-4 w-4 shrink-0" />
          <span>Request Form</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "live"}
          onClick={() => setActiveTab("live")}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-2 rounded-[14px] px-3 py-2.5 text-sm font-semibold transition-all duration-300 sm:px-4 sm:text-[15px]",
            activeTab === "live"
              ? "bg-[#1E84B5] text-white shadow-[0_8px_20px_rgba(30,132,181,0.28)]"
              : "text-[#0E384C] hover:bg-white/70",
          )}
        >
          <span
            className={cn(
              "h-2 w-2 shrink-0 rounded-full",
              activeTab === "live" ? "bg-emerald-300" : "bg-emerald-500",
            )}
            aria-hidden="true"
          />
          <span>Book Live Slot</span>
        </button>
      </div>

      {activeTab === "live" ? (
        <div role="tabpanel" aria-label="Book Live Slot">
          {calUrl ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] bg-[#EFF8FF] px-4 py-3 text-sm text-[#0E384C]">
                <span className="font-medium">Live Calendar · Real-time clinic availability</span>
                <a
                  href={calUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#1E84B5] hover:underline"
                >
                  Open in new tab
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="overflow-hidden rounded-[20px] border border-[#0E384C14] bg-[#EFF8FF]/40">
                <iframe
                  src={calEmbedUrl}
                  title={`Book a live appointment at ${CLINIC_CONFIG.clinicName}`}
                  className="h-[520px] w-full border-0"
                  loading="lazy"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-[20px] border border-[#1E84B5]/20 bg-[#EFF8FF] p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#1E84B5]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Instant Slot Preview
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-[#0E384C] sm:text-xl">
                      Pick a Live Opening with {CLINIC_CONFIG.leadDoctorName}
                    </h3>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-[#527282] sm:text-sm">
                  Select your treatment, date, and open time below to lock in your slot.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#0E384C]">
                  1. Treatment Type
                </label>
                <select
                  value={selectedService}
                  onChange={(event) => setSelectedService(event.target.value)}
                  className="form-field"
                >
                  {services.map((service) => (
                    <option key={service.title} value={service.title}>
                      {formatServiceLabel(service.title)} ({service.priceRange})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="mb-2 block text-sm font-medium text-[#0E384C]">
                  2. Available Dates
                </span>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {upcomingDays.map((day) => {
                    const active = preferredDate === day.iso;
                    return (
                      <button
                        key={day.iso}
                        type="button"
                        onClick={() => setPreferredDate(day.iso)}
                        className={cn(
                          "cursor-pointer rounded-[14px] border px-2 py-2.5 text-center transition-all",
                          active
                            ? "border-[#1E84B5] bg-[#1E84B5] text-white shadow-[0_8px_18px_rgba(30,132,181,0.24)]"
                            : "border-[#0E384C14] bg-[#EFF8FF]/60 text-[#0E384C] hover:border-[#1E84B5]/50",
                        )}
                      >
                        <span className="block text-[11px] font-semibold uppercase opacity-80">
                          {day.dayName}
                        </span>
                        <span className="mt-0.5 block text-xs font-bold sm:text-sm">
                          {day.shortDate}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-sm font-medium text-[#0E384C]">
                  3. Open Time Slots
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {TIME_SLOTS.map((slot) => {
                    const active = preferredTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setPreferredTime(slot)}
                        className={cn(
                          "cursor-pointer rounded-[14px] border px-3 py-2.5 text-xs font-semibold transition-all sm:text-[13px]",
                          active
                            ? "border-[#0E384C] bg-[#0E384C] text-white shadow-[0_8px_18px_rgba(14,56,76,0.2)]"
                            : "border-[#0E384C14] bg-white text-[#0E384C] hover:border-[#1E84B5]/60 hover:bg-[#EFF8FF]",
                        )}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="button"
                  onClick={() => {
                    setConfirmation(null);
                    setActiveTab("request");
                  }}
                >
                  Continue with This Slot
                </Button>
              </div>

              <p className="text-xs text-[#527282]">
                Cal.com ready: add your <code className="rounded bg-[#EFF8FF] px-1.5 py-0.5 text-[#0E384C]">calBookingUrl</code> in{" "}
                <code className="rounded bg-[#EFF8FF] px-1.5 py-0.5 text-[#0E384C]">CLINIC_CONFIG</code> to embed your live calendar directly.
              </p>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate role="tabpanel" aria-label="Request Appointment">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-[#0E384C]">Full Name *</span>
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
              <span className="mb-2 block text-sm font-medium text-[#0E384C]">Email *</span>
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

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-[#0E384C]">Phone</span>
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

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-[#0E384C]">Service *</span>
              <select
                name="service"
                value={selectedService}
                onChange={(event) => setSelectedService(event.target.value)}
                className="form-field"
              >
                {services.map((service) => (
                  <option key={service.title} value={service.title}>
                    {formatServiceLabel(service.title)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[#0E384C]">
                <Calendar className="h-4 w-4 text-[#1E84B5]" />
                Preferred Date *
              </span>
              <input
                name="preferredDate"
                type="date"
                required
                min={todayISO}
                value={preferredDate}
                onChange={(event) => setPreferredDate(event.target.value)}
                className="form-field"
              />
            </label>

            <label className="block">
              <span className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[#0E384C]">
                <Clock className="h-4 w-4 text-[#1E84B5]" />
                Preferred Time Slot *
              </span>
              <select
                name="preferredTime"
                required
                value={preferredTime}
                onChange={(event) => setPreferredTime(event.target.value)}
                className="form-field"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-[#0E384C]">
                Notes or Symptoms (Optional)
              </span>
              <textarea
                name="message"
                rows={4}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Share any dental goals, sensitivity, or insurance questions..."
                className="form-field"
              />
            </label>
          </div>

          <AnimatePresence>
            {errorMsg && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-5 flex items-start gap-2.5 rounded-[16px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </motion.p>
            )}
          </AnimatePresence>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Confirming Appointment...
                </span>
              ) : (
                "Make An Appointment"
              )}
            </Button>
          </div>

          <AnimatePresence>
            {confirmation && (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-6 rounded-[20px] border border-[#1E84B5]/25 bg-[#EFF8FF] p-5 text-sm text-[#0E384C]"
              >
                <div className="flex items-start gap-3">
                  <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1E84B5]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold text-[#0E384C]">
                      Appointment Request Confirmed for {confirmation.fullName}
                    </p>
                    <p className="mt-1 text-[#527282]">
                      We&apos;ve logged your request and will send confirmation details to{" "}
                      <span className="font-semibold text-[#0E384C]">{confirmation.email}</span>.
                    </p>
                    <dl className="mt-3 grid gap-2 rounded-[14px] bg-white p-3 sm:grid-cols-3">
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1E84B5]">
                          Service
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#0E384C]">
                          {confirmation.service}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1E84B5]">
                          Preferred Date
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#0E384C]">
                          {formatReadableDate(confirmation.preferredDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1E84B5]">
                          Time Slot
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#0E384C]">
                          {confirmation.preferredTime}
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#527282]">
                      <span>
                        {confirmation.mode === "webhook"
                          ? "Synced via Make.com automation webhook."
                          : "Demo mode active · Need urgent help? Call "}
                        {confirmation.mode === "demo" && (
                          <a
                            href={CLINIC_CONFIG.phoneHref}
                            className="font-semibold text-[#1E84B5] hover:underline"
                          >
                            {CLINIC_CONFIG.phone}
                          </a>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmation(null)}
                        className="cursor-pointer font-semibold text-[#1E84B5] hover:underline"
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
