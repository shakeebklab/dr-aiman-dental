"use client";

import { CLINIC_CONFIG, services as defaultServices } from "@/lib/data";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type SlotUnavailableReason = "booked" | "blocked";

export interface AppointmentRecord {
  id: string;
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

export interface DynamicServiceItem {
  slug: string;
  title: string;
  description: string;
  priceRange: string;
  duration: string;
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
export const CLINIC_DATA_EVENT = "clinic:data-updated";

interface DemoStoreState {
  appointments: AppointmentRecord[];
  services: DynamicServiceItem[];
  blockedDates: BlockedDateItem[];
  blockedSlots: BlockedSlotItem[];
}

function getDefaultDemoState(): DemoStoreState {
  return {
    appointments: [],
    services: defaultServices.map((s) => ({
      slug: s.slug,
      title: s.title,
      description: s.description,
      priceRange: s.priceRange,
      duration: s.duration,
    })),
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
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : fallback.appointments,
      services:
        Array.isArray(parsed.services) && parsed.services.length > 0
          ? parsed.services
          : fallback.services,
      blockedDates: Array.isArray(parsed.blockedDates) ? parsed.blockedDates : fallback.blockedDates,
      blockedSlots: Array.isArray(parsed.blockedSlots) ? parsed.blockedSlots : fallback.blockedSlots,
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

export async function fetchDynamicServices(): Promise<DynamicServiceItem[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("clinic_services")
      .select("slug, title, description, price_range, duration")
      .order("slug");

    if (!error && data && data.length > 0) {
      // Preserve canonical ordering from defaultServices
      const bySlug = new Map(
        data.map((row) => [
          row.slug,
          {
            slug: row.slug,
            title: row.title,
            description: row.description,
            priceRange: row.price_range,
            duration: row.duration,
          },
        ]),
      );
      return defaultServices.map((s) => bySlug.get(s.slug) ?? {
        slug: s.slug,
        title: s.title,
        description: s.description,
        priceRange: s.priceRange,
        duration: s.duration,
      });
    }
  }
  return readDemoState().services;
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

export async function createAppointment(input: CreateAppointmentInput): Promise<{
  appointment: AppointmentRecord;
  backendMode: "supabase" | "demo";
  webhookSent: boolean;
}> {
  if (isSundayISO(input.preferredDate)) {
    throw new Error("Our clinic is closed on Sundays. Please select a date from Monday to Saturday.");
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
// Doctor Admin Operations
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

export async function updateServicePricing(
  slug: string,
  updates: { priceRange: string; duration: string },
): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase
      .from("clinic_services")
      .update({
        price_range: updates.priceRange,
        duration: updates.duration,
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
        ? { ...svc, priceRange: updates.priceRange, duration: updates.duration }
        : svc,
    ),
  });
}

export async function toggleBlockedDate(dateISO: string, reason = "Doctor unavailable"): Promise<boolean> {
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
