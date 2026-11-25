"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/features/auth/auth-provider";
import type { Role } from "@/lib/types";

// Role check for a route segment. It assumes AuthGuard (in the (app) layout)
// already ran, so by the time this renders the session is resolved.
// UX only: real authorization is enforced by the backend (403).
export function RoleGuard({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const { user } = useAuth();

  if (user?.role !== role) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-6 py-24 text-center">
        <ShieldAlert className="size-8 text-muted-foreground" aria-hidden />
        <p className="text-base font-medium">No tienes permiso para ver esta página</p>
        <p className="text-sm text-muted-foreground">
          Esta sección es solo para administradores.
        </p>
        <Link href="/dashboard" className="text-sm underline underline-offset-4">
          Volver al Dashboard
        </Link>
      </div>
    );
  }

  return children;
}
