import {
  Bell,
  Briefcase,
  ClipboardList,
  Kanban,
  LayoutDashboard,
  Send,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/types";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  requiredRole?: Role;
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "PRINCIPAL",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/alertas", label: "Alertas", icon: Bell },
    ],
  },
  {
    label: "CLIENTES",
    items: [
      { href: "/clientes", label: "Clientes", icon: Users },
    ],
  },
  {
    label: "SERVICIOS Y OPERACIONES",
    items: [
      { href: "/servicios", label: "Servicios", icon: Briefcase },
      { href: "/servicios/sin-asignar", label: "Sin asignar", icon: ClipboardList },
      { href: "/entregables", label: "Entregables", icon: Kanban },
      { href: "/despachos", label: "Despachos", icon: Send },
    ],
  },
  {
    label: "ADMINISTRACIÓN",
    items: [
      { href: "/usuarios", label: "Usuarios", icon: UserCog, requiredRole: "ADMIN" },
    ],
  },
];

// Menu visible to a given role: hides items that require another role and any
// section left empty. UX only; the backend enforces the real permissions.
export function navSectionsFor(role: string | undefined): NavSection[] {
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => !item.requiredRole || item.requiredRole === role
    ),
  })).filter((section) => section.items.length > 0);
}

// The nav item that owns a path. When several match (/servicios and
// /servicios/sin-asignar both match /servicios/sin-asignar) the most specific
// one, i.e. the longest href, wins.
function matchingNavItem(pathname: string): NavItem | undefined {
  let best: NavItem | undefined;
  for (const section of NAV_SECTIONS) {
    for (const item of section.items) {
      const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (matches && (!best || item.href.length > best.href.length)) {
        best = item;
      }
    }
  }
  return best;
}

export function activeNavHref(pathname: string): string | undefined {
  return matchingNavItem(pathname)?.href;
}

export function pageTitleFromPath(pathname: string): string {
  return matchingNavItem(pathname)?.label ?? "Dashboard";
}
