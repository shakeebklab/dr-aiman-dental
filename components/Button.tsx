import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = {
  children: ReactNode;
  className?: string;
  variant?: "primary" | "light" | "ghost";
} & (
  | { href: string; type?: never; disabled?: never; onClick?: never }
  | { href?: never; type: "submit" | "button"; disabled?: boolean; onClick?: () => void }
);

export function Button({
  href,
  type,
  disabled,
  onClick,
  children,
  className,
  variant = "primary",
}: ButtonProps) {
  const classes = cn(
    "theme-button",
    variant === "light" && "theme-button--light",
    variant === "ghost" && "theme-button--ghost",
    className,
  );

  const content = (
    <>
      <span className="relative z-10">{children}</span>
      <span className="theme-button__icon" aria-hidden="true">
        <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
      </span>
    </>
  );

  if (href !== undefined) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} disabled={disabled} onClick={onClick} className={classes}>
      {content}
    </button>
  );
}
