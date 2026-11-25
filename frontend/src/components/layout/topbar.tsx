"use client";

import { usePathname } from "next/navigation";
import { Menu, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageTitleFromPath } from "@/components/layout/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { AlertsBell } from "@/features/alerts/alerts-bell";

export function Topbar({ onMenuClick }: { onMenuClick?: () => void }) {
  const pathname = usePathname();
  const title = pageTitleFromPath(pathname);

  return (
    <header className="flex min-h-14 shrink-0 items-center justify-between border-b border-border bg-background px-3 pt-[env(safe-area-inset-top)] sm:px-4">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          className="md:hidden"
          onClick={onMenuClick}
          aria-label="Abrir menú"
        >
          <Menu className="size-5" />
        </Button>
        <p className="text-sm font-medium text-foreground">{title}</p>
      </div>

      <div className="flex items-center gap-1">
        <AlertsBell />
        <ThemeToggle />
        <Button type="button" variant="ghost" size="icon" aria-label="Cuenta">
          <UserRound className="size-4" />
        </Button>
      </div>
    </header>
  );
}
