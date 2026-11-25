"use client";

import Link from "next/link";
import {
  Briefcase,
  Send,
  TriangleAlert,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardStats, type DashboardStats, type StatState } from "./use-dashboard-stats";

export type StatTone = "blue" | "green" | "amber" | "red";

type StatCard = {
  key: keyof DashboardStats;
  label: string;
  icon: LucideIcon;
  tone: StatTone;
  href: string;
};

export const TONE_CLASS: Record<
  StatTone,
  { card: string; label: string; value: string; icon: string }
> = {
  blue: {
    card: "bg-stat-blue",
    label: "text-stat-blue-foreground/80",
    value: "text-stat-blue-foreground",
    icon: "text-stat-blue-foreground/70",
  },
  green: {
    card: "bg-stat-green",
    label: "text-stat-green-foreground/80",
    value: "text-stat-green-foreground",
    icon: "text-stat-green-foreground/70",
  },
  amber: {
    card: "bg-stat-amber",
    label: "text-stat-amber-foreground/80",
    value: "text-stat-amber-foreground",
    icon: "text-stat-amber-foreground/70",
  },
  red: {
    card: "bg-stat-red",
    label: "text-stat-red-foreground/80",
    value: "text-stat-red-foreground",
    icon: "text-stat-red-foreground/70",
  },
};

const STATS: StatCard[] = [
  {
    key: "activeCustomers",
    label: "Clientes Activos",
    icon: Users,
    tone: "blue",
    href: "/clientes?active=true",
  },
  {
    key: "inProgressServices",
    label: "Servicios en Proceso",
    icon: Briefcase,
    tone: "green",
    href: "/servicios?status=IN_PROGRESS",
  },
  {
    key: "readyServices",
    label: "Por Despachar",
    icon: Send,
    tone: "amber",
    href: "/servicios?status=READY_FOR_DELIVERY",
  },
  {
    key: "atRisk",
    label: "Alertas de Riesgo",
    icon: TriangleAlert,
    tone: "red",
    href: "/alertas",
  },
];

function StatValue({ state, valueClass }: { state: StatState; valueClass: string }) {
  if (state.status === "loading") {
    // `bg-current` borrows the card's text colour, so the skeleton fits both themes.
    return <Skeleton className={`mt-2 h-9 w-16 bg-current/15 ${valueClass}`} />;
  }
  if (state.status === "error") {
    return (
      <p className={`mt-2 text-lg font-medium leading-9 ${valueClass}`}>No disponible</p>
    );
  }
  return (
    <p className={`mt-2 text-3xl font-semibold tracking-tight ${valueClass}`}>{state.value}</p>
  );
}

export function StatCards() {
  const stats = useDashboardStats();

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      {STATS.map((stat) => {
        const tone = TONE_CLASS[stat.tone];
        const Icon = stat.icon;
        const state = stats[stat.key];
        return (
          <li key={stat.key}>
            <Link
              href={stat.href}
              aria-busy={state.status === "loading"}
              className={`flex items-start justify-between rounded-2xl p-4 transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:p-5 ${tone.card}`}
            >
              <div>
                <p className={`text-sm font-medium ${tone.label}`}>{stat.label}</p>
                <StatValue state={state} valueClass={tone.value} />
              </div>
              <Icon className={`mt-0.5 size-5 shrink-0 ${tone.icon}`} aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
