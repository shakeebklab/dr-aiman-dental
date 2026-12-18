# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary audience:** Dental clinic owners and prospective agency clients evaluating the site as a live, interactive agency demo and white-label template.
- **Simulated roles demonstrated during evaluation:**
  - Prospective dental patients exploring treatments, asking the AI receptionist questions, and booking a real appointment slot on `/`.
  - Clinic doctors and staff signing into `/admin` to confirm, complete, or cancel appointments, update treatment pricing, and block dates or time slots.

## Product Purpose

Prove to dental clinic owners that they can deploy a live, operational clinic website and booking workflow—not just a static marketing brochure—where prospects can test real slot booking, AI receptionist triage, and back-office schedule management firsthand before adopting it for their own practice.

Success means a prospect evaluating the demo can book a live slot, observe double-booking prevention in real time, see dynamic prices synced across the site and chat widget, and manage those bookings immediately inside `/admin`.

## Positioning

A working end-to-end dental booking system—combining an interactive AI dental receptionist ("Aria"), race-condition-safe Supabase slot locking, and a role-gated Doctor Portal—running cleanly as a static export with zero custom backend servers, rather than a non-functional agency mockup.

## Operating Context

- **Live demo deployment:** Netlify static hosting (`https://heroic-duckanoo-344aa6.netlify.app/` and `/admin`) auto-deploying from `main`, backed by Supabase project `dental-clinic-booking` (`mnzorvtfbqkjvnfgyofc`).
- **Evaluation workflow:** Viewed in desktop and mobile browsers by clinic owners during live sales walkthroughs or self-guided review.
- **Rebrand & integration workflow:** Core clinic details live in `lib/data.ts` (`CLINIC_CONFIG`), with optional drop-in configuration hooks in code for Cal.com (`calBookingUrl`), Make.com webhooks (`makeWebhookUrl`), walkthrough video (`videoUrl`), and third-party chat embeds (Botpress/Chatbase in `app/layout.tsx`).

## Capabilities and Constraints

- **Confirmed capabilities:**
  - **Public site (`/`):** Clinic overview, 4 database-backed services (`clinic_services`) with live pricing, virtual clinic tour modal (or external video URL), team & testimonials, dual-mode consultation booking (`Request Form` and `Book Live Slot` with Sunday exclusion, closed dates, blocked slots, and taken-slot disabling), and built-in rule-based AI receptionist ("Aria") with quick replies and booking pre-fill.
  - **Doctor Portal (`/admin`):** Supabase email/password authentication gated by `public.is_doctor()` (`app_metadata.role = 'doctor'`, active doctor account `dr@gmail.com`), plus a `localStorage` fallback (`doctorDemoPasscode: "2026"`) when Supabase is unconfigured. Supports appointment filtering/search, status transitions (`pending`, `confirmed`, `completed`, `cancelled` which reopens the slot), deletion, live service price/duration/description edits, and date/slot blocking.
- **Hard technical constraints:**
  - Must preserve Next.js 15 static export (`output: "export"`, `images: { unoptimized: true }` in `next.config.ts`) published from `out/` on Netlify—no Next.js SSR, Server Actions, or API routes.
  - Must preserve the Supabase Row Level Security model and `SECURITY DEFINER` `public.get_unavailable_slots(target_date)` RPC: anonymous visitors may only insert `pending` appointments and query unavailable slot times with zero patient PII exposed; only `public.is_doctor()` may read, update, or delete appointments or modify services and blocked dates/slots.
  - Must preserve database-level double-booking prevention via partial unique index `unique_active_appointment_slot` on `(preferred_date, preferred_time) where status <> 'cancelled'`.
- **Explicitly open / undecided facts:**
  - Whether optional integrations (`calBookingUrl`, `makeWebhookUrl`, `videoUrl`, Botpress/Chatbase) will be connected live for the demo or kept as optional hooks.
  - Whether strict WCAG AA compliance targets or an explicit demo / non-PHI booking disclaimer are required.

## Brand Commitments

- **Current demo clinic identity (`lib/data.ts` `CLINIC_CONFIG`):** **Dr. Vance Dental Care** (Austin, TX — `420 Congress Ave, Suite 310, Austin, TX 78701`, `(512) 555-0194`, `care@vancedentalstudio.com`, `Mon to Sat · 9:00 AM – 7:00 PM`), featuring **Dr. Elena Vance** (Lead Dental Surgeon), Dr. Julian Mercer (Implant Specialist), and Dr. Claire Bennett (Orthodontist), plus AI receptionist **Aria**.
- **Rebrandability:** Clinic identity strings and integration links are centralized in `CLINIC_CONFIG` (`lib/data.ts`).

## Evidence on Hand

- **Live working systems:** Netlify production demo, Supabase schema (`supabase/schema.sql`) with seeded services, live slot availability lookup, and active Doctor Portal (`dr@gmail.com`).
- **Visual/media assets in repo:** Compressed doctor and clinic photography in `public/photos/` (`doctor-lead.jpg`, `doctor-2.jpg`, `doctor-3.jpg`, `about-patient.jpg`, `clinic-room.jpg`, `visit-treatment.jpg`).
- **Demo / illustrative content (not verified clinical claims—do not fabricate additional medical credentials, reviews, or benchmarks):** Clinic address/contact details, headline metrics (`75+` insurance plans, `2K` smiles restored, `22K` happy patients, `18+` doctors), testimonials (`Daniel Kim`, `Hannah Brooks`, `Marcus Alvarez`), and article entries in `lib/data.ts` are placeholder showcase copy for Dr. Vance Dental Care. No clinic walkthrough video (`videoUrl` is empty) or real client case studies exist in the repo yet.

## Product Principles

- **Prove it live, never fake a flow:** Every interactive workflow (live slot locking, double-booking rejection, Aria pricing sync, Doctor Portal updates) must reflect real backend state so prospects trust the system works end to end.
- **Protect patient privacy by architecture:** Never expose patient PII to anonymous visitors; keep all privileged reads and writes behind Supabase RLS and `is_doctor()`.
- **Stay static-export simple:** Keep the full experience running as a static Netlify export talking directly to Supabase from the client, with zero server maintenance or SSR dependencies.
- **Keep demo evidence honest:** Preserve the Dr. Vance Dental Care showcase copy as clearly illustrative demo content rather than inventing unverified clinical proof, ratings, or compliance claims.
- **Keep client handoff clean:** Keep clinic-specific identity and optional integration URLs cleanly separated so the demo remains easy to white-label for a real practice.
