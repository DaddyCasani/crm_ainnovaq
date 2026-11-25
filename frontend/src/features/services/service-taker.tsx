"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { alertKeys } from "@/features/alerts/services/alerts.api";
import { useAuth } from "@/features/auth/auth-provider";
import { AssignServiceMenu } from "@/features/services/assign-service-menu";
import { serviceFileHref } from "@/features/services/ownership";
import { serviceKeys, takeService } from "@/features/services/services/services.api";
import { ApiError, errorMessage } from "@/lib/api";
import type { ContractedService } from "@/lib/types";

// Who is responsible for a service: "Tomar este servicio" if nobody has taken it, otherwise
// "Tomado por: {email}". Any logged-in user can take a free service (the backend takes it for
// the authenticated user and never lets you steal it). An ADMIN can also assign it to someone
// else, or move it from one person to another.
//
// `goToFileAfterTake`: taking from a list leads straight to where the work is done (the
// customer's file, Services tab, on that service). Pass false when you are already there.
export function ServiceTaker({
  service,
  goToFileAfterTake = true,
}: {
  service: ContractedService;
  goToFileAfterTake?: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  // The at-risk alerts carry their own copy of each service, so they refresh together with it.
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: serviceKeys.all }),
      queryClient.invalidateQueries({ queryKey: alertKeys.all }),
    ]);

  const isClosed = service.status === "DELIVERED" || service.status === "CANCELLED";

  const takeMutation = useMutation({
    mutationFn: () => takeService(service.id),
    onSuccess: async () => {
      await refresh();
      if (goToFileAfterTake) {
        router.push(serviceFileHref(service));
      }
    },
    // Also on error: if someone else got there first (409), refresh so the row
    // shows who took it instead of leaving a button that can no longer work.
    onError: refresh,
  });

  if (isClosed) {
    return (
      <span className="text-sm text-muted-foreground">
        {service.takenByEmail ? `Tomado por: ${service.takenByEmail}` : "Sin responsable"}
      </span>
    );
  }

  if (service.takenByUserId !== null) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-sm">
          <span className="text-muted-foreground">Tomado por: </span>
          {service.takenByEmail ?? "—"}
        </span>
        {isAdmin ? <AssignServiceMenu service={service} /> : null}
      </div>
    );
  }

  // The backend's 409 message is in English; the only conflict possible when
  // taking a service is that another user already took it.
  const error = takeMutation.error;
  const errorText =
    error instanceof ApiError && error.status === 409
      ? "Este servicio ya fue tomado por otra persona."
      : errorMessage(error, "No se pudo tomar el servicio.");

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={takeMutation.isPending}
          onClick={() => takeMutation.mutate()}
        >
          {takeMutation.isPending ? "Tomando..." : "Tomar este servicio"}
        </Button>
        {isAdmin ? <AssignServiceMenu service={service} /> : null}
      </div>
      {takeMutation.isError ? (
        <p className="text-xs text-destructive" role="alert">
          {errorText}
        </p>
      ) : null}
    </div>
  );
}
