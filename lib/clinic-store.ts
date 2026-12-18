"use client";

import { CLINIC_CONFIG, TIME_SLOTS, services as defaultServices } from "@/lib/data";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type SlotUnavailableReason = "booked" | "blocked";

export interface AppointmentRecord {
  id: string;
  bookingCode: string;
  fullName: string;
  email: string;
  phone: string;
  service: string;
  servicePrice: string;
  preferredDate: string;
  preferredTime: string;
  message: string;
  status: AppointmentStatus;
  createdAt: string;
}

export interface TrackedAppointment {
  bookingCode: string;
  fullName: string;
  service: string;
  servicePrice: string;
  preferredDate: string;
  preferredTime: string;
  status: AppointmentStatus;
  createdAt: string;
}

export interface RecentPatientBooking {
  bookingCode: string;
  email: string;
  service: string;
  preferredDate: string;
  preferredTime: string;
}

export interface DynamicServiceItem {
  slug: string;
  title: string;
  description: string;
  priceRange: string;
  duration: string;
  sortOrder?: number;
}

export interface ClinicTimeSlot {
  id: string;
  slotLabel: string;
  sortOrder: number;
  isActive: boolean;
}

export interface BlockedDateItem {
  blockedDate: string;
  reason: string;
}

export interface BlockedSlotItem {
  slotDate: string;
  slotTime: string;
}

export interface CreateAppointmentInput {
  fullName: string;
  email: string;
  phone: string;
  service: string;
  servicePrice: string;
  preferredDate: string;
  preferredTime: string;
  message: string;
}

const DEMO_STORAGE_KEY = "clinic_demo_backend_v1";
const RECENT_BOOKINGS_KEY = "clinic_patient_recent_bookings_v1";
export const CLINIC_DATA_EVENT = "clinic:data-updated";

interface DemoStoreState {
  appointments: AppointmentRecord[];
  services: DynamicServiceItem[];
  timeSlots: ClinicTimeSlot[];
  blockedDates: BlockedDateItem[];
  blockedSlots: BlockedSlotItem[];
}

function getDefaultTimeSlots(): ClinicTimeSlot[] {
  return TIME_SLOTS.map((label, index) => ({
    id: `default-slot-${index + 1}`,
    slotLabel: label,
    sortOrder: index + 1,
    isActive: true,
  }));
}

function getDefaultDemoState(): DemoStoreState {
  return {
    appointments: [],
    services: defaultServices.map((s, index) => ({
      slug: s.slug,
      title: s.title,
      description: s.description,
      priceRange: s.priceRange,
      duration: s.duration,
      sortOrder: index + 1,
    })),
    timeSlots: getDefaultTimeSlots(),
    blockedDates: [],
    blockedSlots: [],
  };
}

function readDemoState(): DemoStoreState {
  if (typeof window === "undefined") return getDefaultDemoState();
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return getDefaultDemoState();
    const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
    const fallback = getDefaultDemoState();
    return {
      appointments: Array.isArray(parsed.appointments)
        ? parsed.appointments.map((a) => ({
            ...a,
            bookingCode: a.bookingCode || deriveFallbackCode(a.id),
          }))
        : fallback.appointments,
      services: Array.isArray(parsed.services) ? parsed.services : fallback.services,
      timeSlots:
        Array.isArray(parsed.timeSlots) && parsed.timeSlots.length > 0
          ? parsed.timeSlots
          : fallback.timeSlots,
      blockedDates: Array.isArray(parsed.blockedDates)
        ? parsed.blockedDates
        : fallback.blockedDates,
      blockedSlots: Array.isArray(parsed.blockedSlots)
        ? parsed.blockedSlots
        : fallback.blockedSlots,
    };
  } catch {
    return getDefaultDemoState();
  }
}

function writeDemoState(next: DemoStoreState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
  notifyClinicDataChanged();
}

export function notifyClinicDataChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(CLINIC_DATA_EVENT));
}

export function isSundayISO(dateISO: string): boolean {
  if (!dateISO) return false;
  const [y, m, d] = dateISO.split("-").map(Number);
  if (!y || !m || !d) return false;
  return new Date(y, m - 1, d).getDay() === 0;
}

function deriveFallbackCode(id: string): string {
  const clean = (id || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `VNC-${(clean.slice(0, 6) || "000000").padEnd(6, "0")}`;
}

export function generateBookingCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i += 1) {
      code += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `VNC-${code}`;
}

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `service-${Date.now().toString(36)}`;
}

export function parseEstimatedPrice(priceRange: string): number {
  if (!priceRange) return 0;
  const matches = priceRange.match(/\d[\d,]*(?:\.\d+)?/g);
  if (!matches || matches.length === 0) return 0;
  const nums = matches
    .map((m) => Number(m.replace(/,/g, "")))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length === 0) return 0;
  if (nums.length === 1) return Math.round(nums[0]);
  return Math.round((nums[0] + nums[1]) / 2);
}

// ============================================================================
// Recent Patient Bookings (localStorage convenience for quick status tracking)
// ============================================================================

export function getRecentPatientBookings(): RecentPatientBooking[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_BOOKINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecentPatientBooking(entry: RecentPatientBooking) {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentPatientBookings().filter(
      (item) => item.bookingCode.toUpperCase() !== entry.bookingCode.toUpperCase(),
    );
    const next = [entry, ...existing].slice(0, 10);
    window.localStorage.setItem(RECENT_BOOKINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

// ============================================================================
// Public Reads (Services, Time Slots, Closed Dates, Slot Availability)
// ============================================================================

export async function fetchDynamicServices(): Promise<DynamicServiceItem[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("clinic_services")
      .select("slug, title, description, price_range, duration, sort_order")
      .order("sort_order", { ascending: true })
      .order("slug", { ascending: true });

    if (!error && data) {
      return data.map((row) => ({
        slug: row.slug,
        title: row.title,
        description: row.description,
        priceRange: row.price_range,
        duration: row.duration,
        sortOrder: row.sort_order ?? 100,
      }));
    }
  }
  return readDemoState().services;
}

export async function fetchClinicTimeSlots(options?: {
  activeOnly?: boolean;
}): Promise<ClinicTimeSlot[]> {
  const activeOnly = options?.activeOnly ?? false;
  const supabase = getSupabaseClient();
  if (supabase) {
    let query = supabase
      .from("clinic_time_slots")
      .select("id, slot_label, sort_order, is_active")
      .order("sort_order", { ascending: true })
      .order("slot_label", { ascending: true });

    if (activeOnly) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      if (data.length === 0 && activeOnly) return [];
      if (data.length > 0) {
        return data.map((row) => ({
          id: row.id,
          slotLabel: row.slot_label,
          sortOrder: row.sort_order ?? 0,
          isActive: Boolean(row.is_active),
        }));
      }
    }
  }

  const demoSlots = readDemoState().timeSlots;
  const sorted = [...demoSlots].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.slotLabel.localeCompare(b.slotLabel),
  );
  return activeOnly ? sorted.filter((s) => s.isActive) : sorted;
}

export async function fetchBlockedDates(): Promise<BlockedDateItem[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("blocked_dates")
      .select("blocked_date, reason")
      .order("blocked_date");
    if (!error && data) {
      return data.map((row) => ({
        blockedDate: row.blocked_date,
        reason: row.reason ?? "Clinic closed",
      }));
    }
  }
  return readDemoState().blockedDates;
}

export async function fetchUnavailableSlots(
  dateISO: string,
): Promise<Record<string, SlotUnavailableReason>> {
  if (!dateISO) return {};
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.rpc("get_unavailable_slots", {
      target_date: dateISO,
    });
    if (!error && Array.isArray(data)) {
      const map: Record<string, SlotUnavailableReason> = {};
      for (const row of data as Array<{ slot_time: string; reason: SlotUnavailableReason }>) {
        map[row.slot_time] = row.reason;
      }
      return map;
    }
  }

  const state = readDemoState();
  const map: Record<string, SlotUnavailableReason> = {};
  for (const appt of state.appointments) {
    if (appt.preferredDate === dateISO && appt.status !== "cancelled") {
      map[appt.preferredTime] = "booked";
    }
  }
  for (const blocked of state.blockedSlots) {
    if (blocked.slotDate === dateISO && !map[blocked.slotTime]) {
      map[blocked.slotTime] = "blocked";
    }
  }
  return map;
}

export async function trackAppointmentStatus(
  bookingCode: string,
  email: string,
): Promise<TrackedAppointment | null> {
  const cleanCode = bookingCode.trim().toUpperCase();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanCode || !cleanEmail) return null;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.rpc("track_appointment", {
      p_booking_code: cleanCode,
      p_email: cleanEmail,
    });
    if (error) {
      throw new Error(error.message || "Could not look up appointment status right now.");
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return null;
    return {
      bookingCode: row.booking_code,
      fullName: row.full_name,
      service: row.service,
      servicePrice: row.service_price ?? "",
      preferredDate: row.preferred_date,
      preferredTime: row.preferred_time,
      status: row.status as AppointmentStatus,
      createdAt: row.created_at,
    };
  }

  const state = readDemoState();
  const found = state.appointments.find(
    (a) =>
      a.bookingCode.toUpperCase() === cleanCode && a.email.trim().toLowerCase() === cleanEmail,
  );
  if (!found) return null;
  return {
    bookingCode: found.bookingCode,
    fullName: found.fullName,
    service: found.service,
    servicePrice: found.servicePrice,
    preferredDate: found.preferredDate,
    preferredTime: found.preferredTime,
    status: found.status,
    createdAt: found.createdAt,
  };
}

// ============================================================================
// Booking Creation
// ============================================================================

export async function createAppointment(input: CreateAppointmentInput): Promise<{
  appointment: AppointmentRecord;
  backendMode: "supabase" | "demo";
  webhookSent: boolean;
}> {
  if (isSundayISO(input.preferredDate)) {
    throw new Error(
      "Our clinic is closed on Sundays. Please select a date from Monday to Saturday.",
    );
  }

  const blockedDates = await fetchBlockedDates();
  const blockedEntry = blockedDates.find((d) => d.blockedDate === input.preferredDate);
  if (blockedEntry) {
    throw new Error(
      `This date is unavailable (${blockedEntry.reason}). Please choose another date.`,
    );
  }

  const unavailable = await fetchUnavailableSlots(input.preferredDate);
  if (unavailable[input.preferredTime]) {
    const reasonText =
      unavailable[input.preferredTime] === "booked"
        ? "already booked by another patient"
        : "marked unavailable by the clinic";
    throw new Error(`That time slot is ${reasonText}. Please select another open time.`);
  }

  const bookingCode = generateBookingCode();
  let appointment: AppointmentRecord;
  let backendMode: "supabase" | "demo" = "demo";

  const supabase = getSupabaseClient();
  if (supabase) {
    const generatedId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `appt-${Date.now()}`;

    const { error } = await supabase.from("appointments").insert({
      id: generatedId,
      booking_code: bookingCode,
      full_name: input.fullName,
      email: input.email,
      phone: input.phone,
      service: input.service,
      service_price: input.servicePrice,
      preferred_date: input.preferredDate,
      preferred_time: input.preferredTime,
      message: input.message,
      status: "pending",
    });

    if (error) {
      if (error.code === "23505") {
        throw new Error(
          "This time slot was just booked by another patient. Please pick another available time.",
        );
      }
      throw new Error(error.message || "Could not save appointment to the clinic database.");
    }

    appointment = {
      id: generatedId,
      bookingCode,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      service: input.service,
      servicePrice: input.servicePrice,
      preferredDate: input.preferredDate,
      preferredTime: input.preferredTime,
      message: input.message,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    backendMode = "supabase";
  } else {
    const state = readDemoState();
    appointment = {
      id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      bookingCode,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      service: input.service,
      servicePrice: input.servicePrice,
      preferredDate: input.preferredDate,
      preferredTime: input.preferredTime,
      message: input.message,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    writeDemoState({
      ...state,
      appointments: [appointment, ...state.appointments],
    });
  }

  saveRecentPatientBooking({
    bookingCode: appointment.bookingCode,
    email: appointment.email,
    service: appointment.service,
    preferredDate: appointment.preferredDate,
    preferredTime: appointment.preferredTime,
  });

  let webhookSent = false;
  const webhookUrl = CLINIC_CONFIG.makeWebhookUrl.trim();
  if (webhookUrl) {
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinic: CLINIC_CONFIG.clinicName,
          appointmentId: appointment.id,
          bookingCode: appointment.bookingCode,
          fullName: appointment.fullName,
          email: appointment.email,
          phone: appointment.phone || "Not provided",
          service: appointment.service,
          servicePrice: appointment.servicePrice,
          preferredDate: appointment.preferredDate,
          preferredTime: appointment.preferredTime,
          message: appointment.message || "Requested appointment via clinic website.",
          source: "website-booking-form",
          submittedAt: appointment.createdAt,
        }),
      });
      webhookSent = response.ok;
    } catch {
      webhookSent = false;
    }
  }

  notifyClinicDataChanged();
  return { appointment, backendMode, webhookSent };
}

// ============================================================================
// Doctor Admin Operations — Appointments
// ============================================================================

export async function listAllAppointments(): Promise<AppointmentRecord[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("appointments")
      .select("*")
      .order("preferred_date", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return (data ?? []).map((row) => ({
      id: row.id,
      bookingCode: row.booking_code || deriveFallbackCode(row.id),
      fullName: row.full_name,
      email: row.email,
      phone: row.phone ?? "",
      service: row.service,
      servicePrice: row.service_price ?? "",
      preferredDate: row.preferred_date,
      preferredTime: row.preferred_time,
      message: row.message ?? "",
      status: row.status as AppointmentStatus,
      createdAt: row.created_at,
    }));
  }

  return readDemoState().appointments;
}

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus,
): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
    if (error) throw new Error(error.message);
    notifyClinicDataChanged();
    return;
  }

  const state = readDemoState();
  writeDemoState({
    ...state,
    appointments: state.appointments.map((item) =>
      item.id === id ? { ...item, status } : item,
    ),
  });
}

export async function deleteAppointment(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("appointments").delete().eq("id", id);
    if (error) throw new Error(error.message);
    notifyClinicDataChanged();
    return;
  }

  const state = readDemoState();
  writeDemoState({
    ...state,
    appointments: state.appointments.filter((item) => item.id !== id),
  });
}

// ============================================================================
// Doctor Admin Operations — Full Services CRUD
// ============================================================================

export async function createClinicService(input: {
  title: string;
  priceRange: string;
  duration: string;
  description: string;
}): Promise<DynamicServiceItem> {
  const cleanTitle = input.title.trim();
  const cleanPrice = input.priceRange.trim();
  const cleanDuration = input.duration.trim();
  const cleanDesc = input.description.trim();

  if (cleanTitle.length < 2) throw new Error("Service title must be at least 2 characters.");
  if (!cleanPrice) throw new Error("Please enter a price or price range.");
  if (!cleanDuration) throw new Error("Please enter a duration (e.g. 45 min).");

  const existing = await fetchDynamicServices();
  const baseSlug = slugifyTitle(cleanTitle);
  let slug = baseSlug;
  let counter = 2;
  const taken = new Set(existing.map((s) => s.slug));
  while (taken.has(slug)) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }
  const sortOrder =
    existing.reduce((max, s) => Math.max(max, s.sortOrder ?? 0), 0) + 1;

  const newService: DynamicServiceItem = {
    slug,
    title: cleanTitle,
    priceRange: cleanPrice,
    duration: cleanDuration,
    description: cleanDesc || `${cleanTitle} performed by our dental care specialists.`,
    sortOrder,
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("clinic_services").insert({
      slug: newService.slug,
      title: newService.title,
      price_range: newService.priceRange,
      duration: newService.duration,
      description: newService.description,
      sort_order: sortOrder,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    notifyClinicDataChanged();
    return newService;
  }

  const state = readDemoState();
  writeDemoState({
    ...state,
    services: [...state.services, newService],
  });
  return newService;
}

export async function updateClinicService(
  slug: string,
  updates: { title: string; priceRange: string; duration: string; description: string },
): Promise<void> {
  const cleanTitle = updates.title.trim();
  const cleanPrice = updates.priceRange.trim();
  const cleanDuration = updates.duration.trim();
  const cleanDesc = updates.description.trim();

  if (cleanTitle.length < 2) throw new Error("Service title must be at least 2 characters.");

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase
      .from("clinic_services")
      .update({
        title: cleanTitle,
        price_range: cleanPrice,
        duration: cleanDuration,
        description: cleanDesc,
        updated_at: new Date().toISOString(),
      })
      .eq("slug", slug);

    if (error) throw new Error(error.message);
    notifyClinicDataChanged();
    return;
  }

  const state = readDemoState();
  writeDemoState({
    ...state,
    services: state.services.map((svc) =>
      svc.slug === slug
        ? {
            ...svc,
            title: cleanTitle,
            priceRange: cleanPrice,
            duration: cleanDuration,
            description: cleanDesc,
          }
        : svc,
    ),
  });
}

export async function updateServicePricing(
  slug: string,
  updates: { priceRange: string; duration: string },
): Promise<void> {
  const servicesList = await fetchDynamicServices();
  const existing = servicesList.find((s) => s.slug === slug);
  if (!existing) throw new Error("Service not found.");
  await updateClinicService(slug, {
    title: existing.title,
    description: existing.description,
    priceRange: updates.priceRange,
    duration: updates.duration,
  });
}

export async function deleteClinicService(slug: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("clinic_services").delete().eq("slug", slug);
    if (error) throw new Error(error.message);
    notifyClinicDataChanged();
    return;
  }

  const state = readDemoState();
  writeDemoState({
    ...state,
    services: state.services.filter((svc) => svc.slug !== slug),
  });
}

// ============================================================================
// Doctor Admin Operations — Full Time Slots CRUD
// ============================================================================

export async function createClinicTimeSlot(slotLabel: string): Promise<ClinicTimeSlot> {
  const clean = slotLabel.trim();
  if (clean.length < 3) {
    throw new Error("Please enter a valid time slot label (e.g. 06:30 PM – 07:30 PM).");
  }

  const existing = await fetchClinicTimeSlots();
  if (existing.some((s) => s.slotLabel.toLowerCase() === clean.toLowerCase())) {
    throw new Error("This time slot already exists.");
  }
  const sortOrder = existing.reduce((max, s) => Math.max(max, s.sortOrder), 0) + 1;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("clinic_time_slots")
      .insert({
        slot_label: clean,
        sort_order: sortOrder,
        is_active: true,
      })
      .select("id, slot_label, sort_order, is_active")
      .single();

    if (error) {
      if (error.code === "23505") throw new Error("This time slot already exists.");
      throw new Error(error.message);
    }
    notifyClinicDataChanged();
    return {
      id: data.id,
      slotLabel: data.slot_label,
      sortOrder: data.sort_order ?? sortOrder,
      isActive: Boolean(data.is_active),
    };
  }

  const created: ClinicTimeSlot = {
    id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    slotLabel: clean,
    sortOrder,
    isActive: true,
  };
  const state = readDemoState();
  writeDemoState({
    ...state,
    timeSlots: [...state.timeSlots, created],
  });
  return created;
}

export async function updateClinicTimeSlot(
  id: string,
  updates: { slotLabel?: string; isActive?: boolean; sortOrder?: number },
): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (updates.slotLabel !== undefined) {
    const clean = updates.slotLabel.trim();
    if (clean.length < 3) throw new Error("Time slot label must be at least 3 characters.");
    payload.slot_label = clean;
  }
  if (updates.isActive !== undefined) payload.is_active = updates.isActive;
  if (updates.sortOrder !== undefined) payload.sort_order = updates.sortOrder;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase
      .from("clinic_time_slots")
      .update(payload)
      .eq("id", id);
    if (error) {
      if (error.code === "23505") throw new Error("Another slot already uses that label.");
      throw new Error(error.message);
    }
    notifyClinicDataChanged();
    return;
  }

  const state = readDemoState();
  writeDemoState({
    ...state,
    timeSlots: state.timeSlots.map((slot) =>
      slot.id === id
        ? {
            ...slot,
            ...(updates.slotLabel !== undefined ? { slotLabel: updates.slotLabel.trim() } : {}),
            ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
            ...(updates.sortOrder !== undefined ? { sortOrder: updates.sortOrder } : {}),
          }
        : slot,
    ),
  });
}

export async function deleteClinicTimeSlot(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("clinic_time_slots").delete().eq("id", id);
    if (error) throw new Error(error.message);
    notifyClinicDataChanged();
    return;
  }

  const state = readDemoState();
  writeDemoState({
    ...state,
    timeSlots: state.timeSlots.filter((slot) => slot.id !== id),
  });
}

// ============================================================================
// Doctor Admin Operations — Blocked Dates & Per-Date Slot Overrides
// ============================================================================

export async function toggleBlockedDate(
  dateISO: string,
  reason = "Doctor unavailable",
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: existing } = await supabase
      .from("blocked_dates")
      .select("blocked_date")
      .eq("blocked_date", dateISO)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("blocked_dates")
        .delete()
        .eq("blocked_date", dateISO);
      if (error) throw new Error(error.message);
      notifyClinicDataChanged();
      return false;
    }

    const { error } = await supabase
      .from("blocked_dates")
      .insert({ blocked_date: dateISO, reason });
    if (error) throw new Error(error.message);
    notifyClinicDataChanged();
    return true;
  }

  const state = readDemoState();
  const exists = state.blockedDates.some((d) => d.blockedDate === dateISO);
  writeDemoState({
    ...state,
    blockedDates: exists
      ? state.blockedDates.filter((d) => d.blockedDate !== dateISO)
      : [...state.blockedDates, { blockedDate: dateISO, reason }],
  });
  return !exists;
}

export async function toggleBlockedSlot(dateISO: string, slotTime: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: existing } = await supabase
      .from("blocked_slots")
      .select("id")
      .eq("slot_date", dateISO)
      .eq("slot_time", slotTime)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase.from("blocked_slots").delete().eq("id", existing.id);
      if (error) throw new Error(error.message);
      notifyClinicDataChanged();
      return false;
    }

    const { error } = await supabase
      .from("blocked_slots")
      .insert({ slot_date: dateISO, slot_time: slotTime });
    if (error) throw new Error(error.message);
    notifyClinicDataChanged();
    return true;
  }

  const state = readDemoState();
  const exists = state.blockedSlots.some(
    (s) => s.slotDate === dateISO && s.slotTime === slotTime,
  );
  writeDemoState({
    ...state,
    blockedSlots: exists
      ? state.blockedSlots.filter((s) => !(s.slotDate === dateISO && s.slotTime === slotTime))
      : [...state.blockedSlots, { slotDate: dateISO, slotTime }],
  });
  return !exists;
}

export { isSupabaseConfigured };
