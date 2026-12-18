"use client";

import { ArrowRight, SearchCheck } from "lucide-react";
import { useBooking } from "@/components/BookingProvider";
import { ContactForm } from "@/components/ContactForm";
import { Container } from "@/components/Container";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { contactDetails } from "@/lib/data";
import { cn } from "@/lib/utils";

export function Consultation() {
  const { jumpToBooking } = useBooking();

  return (
    <section id="contact" className="page-section section-soft section-spacing">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:items-start lg:gap-10">
          <Reveal variant="left">
            <div className="rounded-[28px] bg-[#0B2A38] p-7 text-white shadow-[0_24px_60px_rgba(11,42,56,0.14)] sm:p-9">
              <SectionHeading
                tone="dark"
                title="Book Your Dental Consultation"
                description="Choose an open date and time directly from our live clinic schedule, or track an existing booking anytime."
              />

              <div className="mt-8 divide-y divide-white/12 border-t border-white/12">
                {contactDetails.map((detail) => {
                  const content = (
                    <>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-[#5FD3F3] transition-colors group-hover:bg-[#1574A3] group-hover:text-white">
                        <detail.icon className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-white/65">
                          {detail.label}
                        </p>
                        <p className="mt-1 break-words text-[15.5px] font-medium text-white">
                          {detail.value}
                        </p>
                      </div>
                    </>
                  );
                  const className = "group flex items-start gap-4 py-4.5 transition-colors";

                  return detail.href ? (
                    <a
                      key={detail.label}
                      href={detail.href}
                      className={cn(className, "hover:text-[#5FD3F3]")}
                    >
                      {content}
                    </a>
                  ) : (
                    <div key={detail.label} className={className}>
                      {content}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => jumpToBooking({ tab: "track" })}
                className="group mt-6 flex w-full cursor-pointer items-center justify-between gap-3 rounded-[16px] border border-white/14 bg-white/8 px-4 py-3.5 text-left text-sm font-semibold text-white transition-colors hover:border-[#5FD3F3]/45 hover:bg-white/12"
              >
                <span className="flex items-center gap-2.5">
                  <SearchCheck className="h-4 w-4 shrink-0 text-[#5FD3F3]" />
                  <span>Already booked? Check your live appointment status</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#5FD3F3] transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </Reveal>

          <Reveal variant="right">
            <ContactForm />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
