import { Container } from "@/components/Container";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { processSteps } from "@/lib/data";

export function Process() {
  return (
    <section id="process" className="page-section section-spacing bg-[#FAFBFD]">
      <Container>
        <Reveal>
          <SectionHeading
            title="What We Do for Your Teeth"
            description="Getting started is simple. Book a visit, get a thorough checkup, and receive a care plan built around you."
            align="center"
          />
        </Reveal>

        <div className="relative mt-12 grid gap-8 lg:grid-cols-3 lg:gap-10">
          {/* Subtle horizontal connector rail on desktop */}
          <div
            aria-hidden="true"
            className="absolute left-[10%] right-[10%] top-[28px] hidden h-px bg-[#0B2A38]/12 lg:block"
          />
          {processSteps.map((step, index) => (
            <Reveal key={step.title} delay={index * 0.08} className="h-full">
              <article className="relative flex h-full flex-col">
                <div className="relative z-10 flex items-center gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#0B2A38]/10 bg-white text-[#1574A3] shadow-[0_8px_22px_rgba(11,42,56,0.06)]">
                    <step.icon className="h-6 w-6" strokeWidth={1.8} />
                  </span>
                  <span className="rounded-full bg-[#E7F4FA] px-3 py-1 text-xs font-bold tracking-[0.06em] text-[#1574A3]">
                    Step {index + 1}
                  </span>
                </div>

                <h3 className="font-display mt-6 text-[24px] font-semibold leading-[1.18] tracking-[-0.02em] text-[#0B2A38] sm:text-[26px]">
                  {step.title}
                </h3>
                <p className="mt-3 max-w-[38ch] text-[15.5px] leading-[1.68] text-[#4A6572]">
                  {step.description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
