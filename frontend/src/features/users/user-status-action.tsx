"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/auth-provider";
import { changeUserStatus, userKeys } from "@/features/users/services/users.api";
import { ApiError, errorMessage } from "@/lib/api";
import type { User } from "@/lib/types";

// "Dar de baja" / "Reactivar" button for one row, with a confirmation dialog.
// Renders nothing for non-admins (UX only: PATCH /users/{id}/status is also
// ADMIN-only in the backend) and "Tu cuenta" on the logged-in user's own row
// (the backend rejects deactivating yourself with a 409).
export function UserStatusAction({ user }: { user: User }) {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const nextActive = !user.active;

  const statusMutation = useMutation({
    mutationFn: () => changeUserStatus(user.id, nextActive),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: userKeys.all });
      setOpen(false);
    },
  });

  if (currentUser?.role !== "ADMIN") {
    return null;
  }

  if (currentUser.email === user.email) {
    return <span className="text-xs text-muted-foreground">Tu cuenta</span>;
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      statusMutation.reset();
    }
  }

  // The backend's 409 message is in English; the only conflict possible here
  // is deactivating your own account.
  const error = statusMutation.error;
  const errorText =
    error instanceof ApiError && error.status === 409
      ? "No puedes dar de baja tu propia cuenta."
      : errorMessage(error, "No se pudo cambiar el estado del usuario.");

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={user.active ? "destructive" : "outline"}
        onClick={() => setOpen(true)}
      >
        {user.active ? "Dar de baja" : "Reactivar"}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {user.active ? "¿Dar de baja a este usuario?" : "¿Reactivar a este usuario?"}
            </DialogTitle>
            <DialogDescription>
              {user.active
                ? `${user.email} no podrá iniciar sesión mientras esté inactivo. Su historial se conserva y puedes reactivarlo cuando quieras.`
                : `${user.email} podrá volver a iniciar sesión con su contraseña actual.`}
            </DialogDescription>
          </DialogHeader>
          {statusMutation.isError ? (
            <p className="text-sm text-destructive" role="alert">
              {errorText}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant={user.active ? "destructive" : "default"}
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate()}
            >
              {statusMutation.isPending
                ? "Guardando..."
                : user.active
                  ? "Dar de baja"
                  : "Reactivar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
