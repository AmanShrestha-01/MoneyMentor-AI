import { useId } from "react";

// Small shared building blocks for the glass theme. Swap for shadcn/ui equivalents when
// it is adopted (D-010). Colors come from the tokens in app/globals.css only.

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-[transform,box-shadow,background-color] duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60";

export const buttonStyles = {
  primary: `${buttonBase} bg-primary text-primary-foreground shadow-[0_8px_20px_rgb(21_128_61/0.28)] hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-[0_12px_26px_rgb(21_128_61/0.34)]`,
  secondary: `${buttonBase} glass text-foreground hover:-translate-y-0.5 hover:bg-surface`,
  outline: `${buttonBase} border border-primary bg-surface/70 text-primary hover:-translate-y-0.5 hover:bg-primary-soft`,
  danger: `${buttonBase} glass text-danger hover:-translate-y-0.5 hover:bg-surface`,
  dark: `${buttonBase} bg-ink text-primary-foreground hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgb(0_0_0/0.25)]`,
};

export function pillStyle(selected: boolean) {
  return `min-h-10 rounded-full px-4 text-sm font-semibold transition-[transform,background-color,box-shadow] duration-200 active:scale-[0.97] ${
    selected
      ? "bg-primary text-primary-foreground shadow-[0_6px_16px_rgb(21_128_61/0.28)]"
      : "glass text-foreground hover:-translate-y-0.5 hover:bg-surface"
  }`;
}

/** Page title with a glossy orb, matching the home hero. */
export function PageHeader({
  title,
  children,
  orb = "orb-green",
  icon,
}: {
  title: string;
  children?: React.ReactNode;
  orb?: string;
  icon?: React.ReactNode;
}) {
  return (
    <header className="rise flex items-start gap-4 sm:gap-5">
      <span aria-hidden="true" className={`icon-tile bob size-14 rounded-[1.25rem] sm:size-16 ${orb}`}>
        {icon}
      </span>
      <div className="flex min-w-0 flex-col gap-1.5 pt-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[32px] sm:leading-tight">{title}</h1>
        {children && <p className="max-w-2xl leading-relaxed text-muted-foreground">{children}</p>}
      </div>
    </header>
  );
}

export function Card({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={`glass flex flex-col gap-4 rounded-card p-5 sm:p-6 ${className}`}
    >
      {title && (
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id={headingId} className="text-base font-semibold">
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Note({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "notice" | "success" }) {
  const toneClass = {
    info: "bg-accent/80 text-accent-foreground",
    notice: "bg-notice/90 text-notice-foreground",
    success: "bg-primary-soft text-primary-ink",
  }[tone];
  return <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${toneClass}`}>{children}</div>;
}

export function Chip({ children, tone = "green" }: { children: React.ReactNode; tone?: "green" | "orange" | "grey" | "blue" }) {
  const toneClass = {
    green: "bg-primary-soft text-primary-ink",
    orange: "bg-notice text-notice-foreground",
    grey: "bg-muted text-muted-foreground",
    blue: "bg-accent text-accent-foreground",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${toneClass}`}>{children}</span>;
}

export function CheckIcon({ className = "text-primary" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={`mt-0.5 size-[18px] flex-none ${className}`}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function CrossIcon({ className = "text-muted-foreground" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className={`mt-0.5 size-[18px] flex-none ${className}`}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
