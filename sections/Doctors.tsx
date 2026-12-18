import Image from "next/image";
import { Container } from "@/components/Container";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { doctors } from "@/lib/data";

export function Doctors() {
  return (
    <section id="team" className="page-section section-soft section-spacing">
      <Container>
        <Reveal>
          <SectionHeading
            title="Our Friendly Dentists Team"
            description="Meet the experienced, caring specialists who will look after your smile at every visit."
            align="center"
          />
        </Reveal>

        <div className="mx-auto mt-12 grid max-w-[420px] gap-7 md:max-w-none md:grid-cols-3 lg:gap-8">
          {doctors.map((doctor, index) => (
            <Reveal key={doctor.name} delay={index * 0.08}>
              <article className="group">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] border border-[#0B2A38]/10 bg-[#E5EFF4] shadow-[0_18px_46px_rgba(11,42,56,0.08)]">
                  <Image
                    src={doctor.image}
                    alt={doctor.name}
                    fill
                    sizes="(min-width: 768px) 380px, 100vw"
                    className="object-cover object-top transition-transform duration-[1.1s] ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="mt-5 border-t border-[#0B2A38]/12 pt-4">
                  <h3 className="font-display text-[23px] font-semibold tracking-[-0.02em] text-[#0B2A38] sm:text-[25px]">
                    {doctor.name}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-[#1574A3]">{doctor.role}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
