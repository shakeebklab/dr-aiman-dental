import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  className?: string;
};

export function SectionHeading({
  title,
  description,
  align = "left",
  tone = "light",
  className,
}: SectionHeadingProps) {
  const isDark = tone === "dark";
  return (
    <div className={cn(align === "center" && "mx-auto text-center", className)}>
      <h2 className={cn("section-title", isDark && "text-white")}>{title}</h2>
      <p
        className={cn(
          "section-copy mt-4",
          align === "center" && "mx-auto max-w-[60ch]",
          isDark && "text-white/75",
        )}
      >
        {description}
      </p>
    </div>
  );
}
