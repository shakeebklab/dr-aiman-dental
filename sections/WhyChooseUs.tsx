import Image from "next/image";
import { Star } from "lucide-react";
import { Container } from "@/components/Container";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { reasons } from "@/lib/data";

export function WhyChooseUs() {
  return (
    <section id="why-us" className="page-section section-soft section-spacing">
      <Container className="grid items-start gap-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-16">
        <div>
          <Reveal>
            <SectionHeading
              title="Diagnosis of Dental Diseases"
              description="Accurate diagnosis is the foundation of great dental care. Here is what sets our clinic apart."
            />
          </Reveal>

          <Reveal delay={0.1}>
            <div className="mt-10 grid border-t border-[#0B2A38]/12 sm:grid-cols-2 sm:gap-x-8">
              {reasons.map((reason) => (
                <article
                  key={reason.title}
                  className="group border-b border-[#0B2A38]/12 py-6 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[#1574A3] shadow-[0_4px_14px_rgba(11,42,56,0.06)] transition-colors duration-300 group-hover:bg-[#0B2A38] group-hover:text-white">
                      <reason.icon className="h-5 w-5" strokeWidth={1.8} />
                    </span>
                    <div>
                      <h3 className="text-[17.5px] font-bold text-[#0B2A38]">{reason.title}</h3>
                      <p className="mt-1.5 text-[14.5px] leading-[1.65] text-[#4A6572]">
                        {reason.description}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </Reveal>
        </div>

        <Reveal variant="right" className="lg:sticky lg:top-24">
          <div className="group relative overflow-hidden rounded-[28px] border border-[#0B2A38]/10 bg-[#E5EFF4] shadow-[0_24px_60px_rgba(11,42,56,0.1)] sm:rounded-[32px]">
            <div className="relative min-h-[340px] sm:min-h-[460px] lg:min-h-[600px]">
              <Image
                src="/photos/clinic-room.jpg"
                alt="Modern dental clinic treatment room"
                fill
                sizes="(min-width: 1024px) 44vw, 100vw"
                className="object-cover transition-transform duration-[1.1s] ease-out group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0B2A38]/82 via-[#0B2A38]/30 to-transparent"
              />
            </div>

            <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-4 rounded-[18px] border border-white/18 bg-[#0B2A38]/82 px-5 py-4 text-white backdrop-blur-xs sm:inset-x-6 sm:bottom-6">
              <div>
                <p className="font-display text-lg font-medium leading-tight text-white">
                  Guided treatment in a calm room
                </p>
                <p className="mt-0.5 text-xs text-white/75">
                  Digital diagnostics and comfort-first care
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display tabular-nums text-2xl font-semibold leading-none text-white">
                  5.0
                </p>
                <div className="mt-1 flex items-center justify-end gap-0.5 text-[#C89B54]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3 w-3 fill-current" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
