"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import type { CSSProperties } from "react";
import Image from "next/image";
import { ArrowUpRight, Clock3, PhoneCall, SearchCheck, Star } from "lucide-react";
import { useBooking } from "@/components/BookingProvider";
import { Button } from "@/components/Button";
import { Container } from "@/components/Container";
import { Reveal } from "@/components/Reveal";
import { CLINIC_CONFIG, clinic } from "@/lib/data";

const ease = [0.16, 1, 0.3, 1] as const;

const headline = [
  <>
    Experience{" "}
    <em className="font-display italic font-medium text-[#1574A3]">Dental</em>
  </>,
  "Excellence with a",
  "Gentle Touch",
];

export function Hero() {
  const { jumpToBooking } = useBooking();
  const { scrollY } = useScroll();
  const parallax = useTransform(scrollY, [0, 600], ["0px", "36px"]);

  return (
    <section id="home" className="page-section hero-gradient pt-8 md:pt-12">
      <Container className="grid items-center gap-10 pb-10 pt-4 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14 lg:pb-12 lg:pt-10">
        <div className="max-w-[660px]">
          <h1 className="font-display max-w-[700px] text-[clamp(2.45rem,4.6vw,4.35rem)] font-semibold leading-[1.03] tracking-[-0.03em] text-[#0B2A38]">
            {headline.map((line, index) => (
              <span key={index} className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
                <motion.span
                  className="block"
                  initial={{ y: "108%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.85, ease, delay: 0.08 + index * 0.1 }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <Reveal delay={0.35}>
            <p className="mt-6 max-w-[54ch] text-[16px] leading-[1.72] text-[#4A6572] sm:text-[17.5px]">
              From routine checkups to complete smile makeovers, our team pairs modern technology
              with a calm, caring approach—so every visit feels comfortable and every result lasts.
            </p>
          </Reveal>

          <Reveal delay={0.45}>
            <div className="mt-8 flex flex-col gap-3.5 sm:mt-9 sm:flex-row sm:items-center sm:gap-5">
              <Button type="button" onClick={() => jumpToBooking({ tab: "book" })}>
                Make An Appointment
              </Button>
              <button
                type="button"
                onClick={() => jumpToBooking({ tab: "track" })}
                className="group inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-3 text-[15px] font-semibold text-[#0B2A38] underline decoration-[#1574A3]/45 decoration-[1.5px] underline-offset-[6px] hover:text-[#1574A3] hover:decoration-[#1574A3] sm:justify-start"
              >
                <SearchCheck className="h-4 w-4 text-[#1574A3]" />
                <span>Track Booking Status</span>
              </button>
            </div>
          </Reveal>

          <Reveal delay={0.55}>
            <div className="mt-9 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-[#0B2A38]/12 pt-6 text-sm font-medium text-[#0B2A38] sm:mt-11">
              <span>Google Rating</span>
              <span className="tabular-nums font-bold text-[#0B2A38]">5.0</span>
              <div
                className="flex items-center gap-0.5 text-[#C89B54]"
                role="img"
                aria-label="5 out of 5 stars"
              >
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star key={index} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <span className="text-[#4A6572]">Based on 492 Reviews</span>
            </div>
          </Reveal>
        </div>

        <motion.div
          style={{ "--parallax": parallax } as CSSProperties}
          className="relative lg:translate-y-(--parallax)"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.9, ease, delay: 0.14 }}
            className="hero-portrait"
          >
            <Image
              src={CLINIC_CONFIG.leadDoctorImage}
              alt={`${CLINIC_CONFIG.leadDoctorName}, ${CLINIC_CONFIG.leadDoctorTitle}`}
              fill
              priority
              sizes="(min-width: 1320px) 580px, (min-width: 1024px) 46vw, 100vw"
              className="hero-portrait-image"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0B2A38]/80 via-[#0B2A38]/28 to-transparent"
            />
            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3 rounded-[20px] border border-white/18 bg-[#0B2A38]/82 px-5 py-4 text-white backdrop-blur-xs sm:inset-x-6 sm:bottom-6">
              <div>
                <p className="font-display text-lg font-semibold leading-tight text-white sm:text-xl">
                  {CLINIC_CONFIG.leadDoctorName}
                </p>
                <p className="mt-0.5 text-xs font-medium text-white/80 sm:text-[13px]">
                  {CLINIC_CONFIG.leadDoctorTitle}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/14 px-3 py-1 text-xs font-semibold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                Mon–Sat · {CLINIC_CONFIG.city}
              </span>
            </div>
          </motion.div>
        </motion.div>
      </Container>

      <Container className="pb-14 pt-2 lg:pb-16 lg:pt-6">
        <Reveal delay={0.12}>
          <div className="grid overflow-hidden rounded-[22px] border border-[#0B2A38]/10 bg-white shadow-[0_18px_48px_rgba(11,42,56,0.06)] lg:grid-cols-[1.08fr_1fr_1fr]">
            <a
              href={clinic.phoneHref}
              className="group flex items-center gap-4 bg-[#0B2A38] px-6 py-6 text-white transition-colors hover:bg-[#113C50] sm:px-7"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/12 text-[#5FD3F3] transition-colors group-hover:bg-[#1574A3] group-hover:text-white">
                <PhoneCall className="h-5 w-5 group-hover:animate-[ring_0.8s_ease-in-out]" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-white/70">
                  Direct Line
                </p>
                <p className="tabular-nums mt-0.5 text-lg font-bold text-white">{clinic.phone}</p>
              </div>
            </a>

            <div className="flex items-center gap-4 border-t border-[#0B2A38]/10 px-6 py-6 sm:px-7 lg:border-l lg:border-t-0">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#E7F4FA] text-[#1574A3]">
                <Clock3 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#4A6572]">
                  Opening Hours
                </p>
                <p className="mt-0.5 text-[15.5px] font-semibold text-[#0B2A38]">{clinic.hours}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => jumpToBooking({ tab: "book" })}
              className="group flex w-full cursor-pointer items-center justify-between gap-4 border-t border-[#0B2A38]/10 bg-[#FAFBFD] px-6 py-6 text-left transition-colors hover:bg-[#E7F4FA] sm:px-7 lg:border-l lg:border-t-0"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#1574A3]">
                  Instant Booking
                </p>
                <p className="mt-0.5 text-[16px] font-bold text-[#0B2A38]">
                  Book an Open Slot
                </p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#1574A3] text-white transition-transform duration-300 group-hover:rotate-45 group-hover:bg-[#0B2A38]">
                <ArrowUpRight className="h-4.5 w-4.5" strokeWidth={2.25} />
              </span>
            </button>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
