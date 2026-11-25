import { UnassignedServices } from "@/features/services/unassigned-services";

export default function SinAsignarPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Servicios sin asignar</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Servicios en progreso que todavía nadie ha tomado.
        </p>
      </div>
      <UnassignedServices />
    </div>
  );
}
