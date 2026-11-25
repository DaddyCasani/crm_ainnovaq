import { ShieldCheck, UserCheck, UserX, Users, type LucideIcon } from "lucide-react";
import { TONE_CLASS, type StatTone } from "@/features/dashboard/stat-cards";
import type { User } from "@/lib/types";

type UserStat = {
  label: string;
  value: number | undefined;
  icon: LucideIcon;
  tone: StatTone;
};

// `users` is undefined while loading (or on error): cards show "—" instead of
// a misleading 0.
export function UsersStats({ users }: { users: User[] | undefined }) {
  const stats: UserStat[] = [
    { label: "Total", value: users?.length, icon: Users, tone: "blue" },
    {
      label: "Admin",
      value: users?.filter((u) => u.role === "ADMIN").length,
      icon: ShieldCheck,
      tone: "amber",
    },
    {
      label: "Empleados",
      value: users?.filter((u) => u.role === "EMPLOYEE").length,
      icon: UserCheck,
      tone: "green",
    },
    {
      label: "Inactivos",
      value: users?.filter((u) => !u.active).length,
      icon: UserX,
      tone: "red",
    },
  ];

  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {stats.map((stat) => {
        const tone = TONE_CLASS[stat.tone];
        const Icon = stat.icon;
        return (
          <li
            key={stat.label}
            className={`flex items-start justify-between rounded-2xl p-4 sm:p-5 ${tone.card}`}
          >
            <div>
              <p className={`text-sm font-medium ${tone.label}`}>{stat.label}</p>
              <p className={`mt-2 text-3xl font-semibold tracking-tight ${tone.value}`}>
                {stat.value ?? "—"}
              </p>
            </div>
            <Icon className={`mt-0.5 size-5 shrink-0 ${tone.icon}`} aria-hidden />
          </li>
        );
      })}
    </ul>
  );
}
