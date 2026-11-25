import Link from "next/link";
import { X } from "lucide-react";

/**
 * Shows which filter is applied and removes it by linking to the page without parameters.
 * It is a link (not a button with state) because the filter lives in the URL.
 */
export function FilterChip({ label, clearHref }: { label: string; clearHref: string }) {
  return (
    <Link
      href={clearHref}
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-sm text-foreground transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span>
        Filtro: <span className="font-medium">{label}</span>
      </span>
      <X className="size-3.5 text-muted-foreground" aria-hidden />
      <span className="sr-only">Quitar filtro</span>
    </Link>
  );
}
