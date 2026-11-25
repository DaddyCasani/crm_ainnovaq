"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { alertKeys } from "@/features/alerts/services/alerts.api";
import { assignService, serviceKeys } from "@/features/services/services/services.api";
import { listUsers, userKeys } from "@/features/users/services/users.api";
import { roleLabel } from "@/components/status-badge";
import { errorMessage } from "@/lib/api";
import type { ContractedService } from "@/lib/types";

// 100 is the backend's maximum page size; the team is far smaller than that.
const USERS_PAGE_SIZE = 100;

/**
 * ADMIN only (the caller decides who sees it): pick who becomes responsible for a service.
 * Works for a service nobody has taken ("Asignar a…") and to move it ("Reasignar").
 */
export function AssignServiceMenu({ service }: { service: ContractedService }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  // Only loaded when the menu is opened (GET /users is ADMIN-only and not needed before).
  const usersQuery = useQuery({
    queryKey: userKeys.list({ size: USERS_PAGE_SIZE }),
    queryFn: () => listUsers({ size: USERS_PAGE_SIZE }),
    enabled: open,
  });

  const assignMutation = useMutation({
    mutationFn: (userId: number) => assignService(service.id, userId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: serviceKeys.all }),
        queryClient.invalidateQueries({ queryKey: alertKeys.all }),
      ]),
  });

  // A deactivated user can no longer log in: the backend refuses them, so don't offer them.
  const candidates = (usersQuery.data?.content ?? []).filter((user) => user.active);

  return (
    <div className="space-y-1">
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <Button type="button" size="sm" variant="outline" disabled={assignMutation.isPending}>
            {assignMutation.isPending
              ? "Asignando..."
              : service.takenByUserId === null
                ? "Asignar a…"
                : "Reasignar"}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-72 w-64 overflow-y-auto">
          <DropdownMenuLabel>Asignar {service.code} a</DropdownMenuLabel>
          {usersQuery.isPending ? (
            <p className="px-2 py-1.5 text-sm text-muted-foreground">Cargando usuarios...</p>
          ) : null}
          {usersQuery.isError ? (
            <p className="px-2 py-1.5 text-sm text-destructive">No se pudieron cargar los usuarios.</p>
          ) : null}
          {candidates.map((user) => (
            <DropdownMenuItem
              key={user.id}
              disabled={user.id === service.takenByUserId}
              onSelect={() => assignMutation.mutate(user.id)}
            >
              <span className="min-w-0 flex-1 truncate">{user.email}</span>
              <span className="text-xs text-muted-foreground">{roleLabel(user.role)}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {assignMutation.isError ? (
        <p className="text-xs text-destructive" role="alert">
          {errorMessage(assignMutation.error, "No se pudo asignar el servicio.")}
        </p>
      ) : null}
    </div>
  );
}
