"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { roleLabel } from "@/components/status-badge";
import { useAuth } from "@/features/auth/auth-provider";
import { createUser, userKeys } from "@/features/users/services/users.api";
import { ApiError, errorMessage } from "@/lib/api";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["EMPLOYEE", "ADMIN"];
const DEFAULT_ROLE: Role = "EMPLOYEE";

// Button + dialog to create a user. It renders nothing unless the logged-in
// user is an ADMIN (UX only: POST /users is also ADMIN-only in the backend).
export function CreateUserDialog() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>(DEFAULT_ROLE);

  const createMutation = useMutation({
    mutationFn: createUser,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: userKeys.all });
      handleOpenChange(false);
    },
  });

  if (user?.role !== "ADMIN") {
    return null;
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setEmail("");
      setPassword("");
      setRole(DEFAULT_ROLE);
      createMutation.reset();
    }
  }

  // The backend's 409 message is in English; the only conflict possible when
  // creating a user is a duplicated email.
  const error = createMutation.error;
  const errorText =
    error instanceof ApiError && error.status === 409
      ? "Ya existe un usuario con ese correo."
      : errorMessage(error, "No se pudo crear el usuario.");

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <UserPlus className="size-4" aria-hidden />
        Nuevo Usuario
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nuevo usuario</DialogTitle>
            <DialogDescription>
              Crea una cuenta con una contraseña temporal para que pueda ingresar al CRM.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              createMutation.mutate({ email: email.trim(), password, role });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="new-user-email">Correo</Label>
              <Input
                id="new-user-email"
                type="email"
                required
                autoComplete="off"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-user-password">Contraseña temporal</Label>
              <Input
                id="new-user-password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">Mínimo 6 caracteres.</p>
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Rol</legend>
              <div className="flex gap-2">
                {ROLES.map((item) => (
                  <label key={item} className="cursor-pointer">
                    <input
                      type="radio"
                      name="new-user-role"
                      value={item}
                      checked={role === item}
                      onChange={() => setRole(item)}
                      className="peer sr-only"
                    />
                    <span className="block rounded-full bg-muted px-3.5 py-1.5 text-sm text-muted-foreground transition-colors peer-checked:bg-foreground peer-checked:font-medium peer-checked:text-background peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
                      {roleLabel(item)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {createMutation.isError ? (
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
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Creando..." : "Crear usuario"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
