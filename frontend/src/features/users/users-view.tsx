"use client";

import { useState } from "react";
import { Search, Users } from "lucide-react";
import { cn } from "cn";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/empty-state";
import { TableSkeleton } from "@/components/table-skeleton";
import { CreateUserDialog } from "@/features/users/create-user-dialog";
import { UsersStats } from "@/features/users/users-stats";
import { UsersTable } from "@/features/users/users-table";
import { useUsers } from "@/features/users/use-users";
import type { Role } from "@/lib/types";

type RoleFilter = "ALL" | Role;

const ROLE_FILTERS: { value: RoleFilter; label: string }[] = [
  { value: "ALL", label: "Todos" },
  { value: "ADMIN", label: "Admin" },
  { value: "EMPLOYEE", label: "Empleado" },
];

export function UsersView() {
  const { data, isPending, isError } = useUsers();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");

  const users = data?.content;
  const term = search.trim().toLowerCase();
  const rows = (users ?? []).filter(
    (user) =>
      (roleFilter === "ALL" || user.role === roleFilter) &&
      (term === "" || user.email.toLowerCase().includes(term))
  );

  const hasData = !isPending && !isError;

  return (
    <div className="space-y-5">
      <UsersStats users={users} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por correo…"
            aria-label="Buscar usuarios por correo"
            className="h-9 pl-8"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-2" role="group" aria-label="Filtrar por rol">
            {ROLE_FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                aria-pressed={roleFilter === filter.value}
                onClick={() => setRoleFilter(filter.value)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm transition-colors",
                  roleFilter === filter.value
                    ? "bg-foreground font-medium text-background"
                    : "bg-muted text-muted-foreground hover:bg-muted/70"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <CreateUserDialog />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {isPending ? <TableSkeleton /> : null}
        {isError ? (
          <p className="px-6 py-10 text-center text-sm text-destructive">
            No se pudieron cargar los usuarios.
          </p>
        ) : null}
        {hasData && rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title={
              users && users.length > 0
                ? "Ningún usuario coincide con tu búsqueda"
                : "Aún no hay usuarios registrados"
            }
          />
        ) : null}
        {hasData && rows.length > 0 ? <UsersTable rows={rows} /> : null}
      </div>
    </div>
  );
}
