"use client";

import { ArrowRight, Clock3 } from "lucide-react";
import { useEffect, useState } from "react";
import { useBooking } from "@/components/BookingProvider";
import { Button } from "@/components/Button";
import { Container } from "@/components/Container";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import {
  CLINIC_DATA_EVENT,
  fetchDynamicServices,
  type DynamicServiceItem,
} from "@/lib/clinic-store";
import { services as defaultServices } from "@/lib/data";
import { cn } from "@/lib/utils";

const iconBySlug = Object.fromEntries(defaultServices.map((s) => [s.slug, s.icon]));

export function Services() {
  const { jumpToBooking } = useBooking();
  const [liveServices, setLiveServices] = useState<DynamicServiceItem[]>(() =>
    defaultServices.map((s) => ({
      slug: s.slug,
      title: s.title,
      description: s.description,
      priceRange: s.priceRange,
      duration: s.duration,
    })),
  );

  useEffect(() => {
    const sync = () => {
      fetchDynamicServices().then(setLiveServices).catch(() => {});
    };
    sync();
    window.addEventListener(CLINIC_DATA_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CLINIC_DATA_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <section id="services" className="page-section section-soft section-spacing">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              title="High Quality Services for You"
              description="Preventive, restorative, and cosmetic treatments delivered with modern tools, transparent live pricing, and a gentle, personal touch."
            />
            <Button href="#contact" variant="ghost" className="self-start lg:self-auto">
              Book a Consultation
            </Button>
          </div>
        </Reveal>

        {/* Architectural 2x2 hairline-divided treatment ledger */}
        <Reveal delay={0.12}>
          <div className="mt-10 grid overflow-hidden rounded-[28px] border border-[#0B2A38]/10 bg-white shadow-[0_20px_54px_rgba(11,42,56,0.06)] sm:mt-12 md:grid-cols-2">
            {liveServices.map((service, index) => {
              const Icon = iconBySlug[service.slug] ?? defaultServices[0].icon;
              return (
                <article
                  key={service.slug}
                  className={cn(
                    "group flex h-full flex-col p-7 transition-colors duration-300 hover:bg-[#F7FBFD] sm:p-9",
                    index >= 1 && "border-t border-[#0B2A38]/10",
                    index === 1 && "md:border-t-0 md:border-l",
                    index === 3 && "md:border-l",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#E7F4FA] text-[#1574A3] transition-colors duration-300 group-hover:bg-[#0B2A38] group-hover:text-white">
                      <Icon className="h-6 w-6" strokeWidth={1.75} />
                    </span>

                    <div className="text-right">
                      <p className="tabular-nums text-lg font-bold tracking-[-0.015em] text-[#0B2A38]">
                        {service.priceRange}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#4A6572]">
                        <Clock3 className="h-3.5 w-3.5 text-[#1574A3]" />
                        {service.duration}
                      </p>
                    </div>
                  </div>

                  <h3 className="font-display mt-6 text-[24px] font-semibold capitalize leading-[1.18] tracking-[-0.02em] text-[#0B2A38] sm:text-[26px]">
                    {service.title}
                  </h3>
                  <p className="mt-3 max-w-[46ch] flex-1 text-[15.5px] leading-[1.68] text-[#4A6572]">
                    {service.description}
                  </p>

                  <div className="mt-7 flex items-center justify-between gap-4 border-t border-[#0B2A38]/8 pt-5">
                    <a
                      href="#contact"
                      onClick={(event) => {
                        event.preventDefault();
                        jumpToBooking({ service: service.title, tab: "request" });
                      }}
                      className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-[#1574A3] hover:text-[#0B2A38]"
                    >
                      Book This Service
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </a>
                    <button
                      type="button"
                      onClick={() => jumpToBooking({ service: service.title, tab: "live" })}
                      className="cursor-pointer text-xs font-semibold text-[#4A6572] underline decoration-[#0B2A38]/20 underline-offset-4 hover:text-[#0B2A38] hover:decoration-[#0B2A38]"
                    >
                      Live Slots
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
