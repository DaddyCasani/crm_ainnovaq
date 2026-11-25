import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export function AlertSection({
  icon: Icon,
  title,
  count,
  children,
}: {
  icon: LucideIcon;
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-border last:border-b-0">
      <h3 className="flex items-center gap-2 px-4 pt-3 pb-1 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
        <Icon className="size-3.5" aria-hidden />
        {title}
        <span className="ml-auto rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
          {count}
        </span>
      </h3>
      <ul className="pb-1">{children}</ul>
    </section>
  );
}

export function AlertItem({
  href,
  title,
  detail,
  description,
  urgent,
  onNavigate,
}: {
  href: string;
  title: string;
  detail: string;
  description?: string;
  urgent: boolean;
  onNavigate?: () => void;
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onNavigate}
        className="flex items-start gap-3 px-4 py-2.5 transition-colors hover:bg-muted"
      >
        <span
          className={`mt-1.5 size-2 shrink-0 rounded-full ${urgent ? "bg-destructive" : "bg-amber-400"}`}
          aria-hidden
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{title}</p>
          <p className={urgent ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
            {detail}
          </p>
          {description ? (
            <p className="mt-0.5 text-xs text-muted-foreground/70">{description}</p>
          ) : null}
        </div>
      </Link>
    </li>
  );
}
