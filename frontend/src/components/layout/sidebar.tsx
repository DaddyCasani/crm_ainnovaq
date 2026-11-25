"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { activeNavHref, navSectionsFor } from "@/components/layout/nav";
import { useAuth } from "@/features/auth/auth-provider";

const LOGO_SRC = "/ainnnovaqlogof.png";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const displayName = user?.email ?? "Usuario";
  const role = user?.role ?? "";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 px-4 py-5">
        <Image
          src={LOGO_SRC}
          alt="AINNOVAQ"
          width={40}
          height={40}
          sizes="40px"
          className="size-10 rounded-full object-cover"
          priority
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight">AINNOVAQ</p>
          <p className="truncate text-xs text-muted-foreground">CRM / Saneamiento</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        {navSectionsFor(user?.role).map((section) => (
          <div key={section.label}>
            <p className="px-3 text-[11px] font-medium tracking-wider text-muted-foreground">
              {section.label}
            </p>
            <ul className="mt-2 space-y-1">
              {section.items.map((item) => {
                const active = item.href === activeNavHref(pathname);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-center gap-2.5 rounded-full px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-sm"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60"
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-auto space-y-3 border-t border-sidebar-border px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3 px-1">
          <Avatar size="sm">
            <AvatarFallback className="bg-foreground text-xs text-background">
              {initial}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{displayName}</p>
            <p className="truncate text-[11px] uppercase tracking-wide text-muted-foreground">
              {role}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            logout();
          }}
          className="w-full rounded-full bg-sidebar-accent px-3 py-2 text-left text-sm text-destructive shadow-sm"
        >
          Cerrar Sesión
        </button>
      </div>
    </div>
  );
}
